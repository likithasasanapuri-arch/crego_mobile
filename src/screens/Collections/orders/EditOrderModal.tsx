import React, { useEffect, useState } from "react";
import {
  Modal,
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  Platform,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { axiosClient } from "../../../api/axios";
import { COLORS } from "../../../constants/colors";
import InformationCard from "./InformationCard";

interface Props {
  visible: boolean;
  onClose: () => void;
  order: any; // full order object from the list API (includes rawData)
  onSaved?: () => void;
}

interface EditableChequeRow {
  id?: string | number;
  amount: string;
  depositDate: string;
  invoiceNo: string;
  chequeNumber: string;
  ifscCode: string;
  accountNumber: string;
}

interface FeeStructure {
  cancel_fee: number;
  platform_fee: number;
  base_cheque_fee: number;
  additional_cheque_fee: number;
}

const DEFAULT_FEES: FeeStructure = {
  cancel_fee: 50,
  platform_fee: 5,
  base_cheque_fee: 130,
  additional_cheque_fee: 65,
};

function formatDateShort(dateStr?: string) {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

function formatCurrency(value: number | string) {
  const num = Number(value || 0);
  return `₹${num.toLocaleString("en-IN")}`;
}

function formatCurrency2(value: number | string) {
  const num = Number(value || 0);
  return `₹${num.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

const createEmptyEditableCheque = (): EditableChequeRow => ({
  id: undefined,
  amount: "",
  depositDate: "",
  invoiceNo: "",
  chequeNumber: "",
  ifscCode: "",
  accountNumber: "",
});

const createEditableCheque = (item?: any): EditableChequeRow => ({
  id: item?.id,
  amount: String(item?.amount || ""),
  depositDate: String(item?.deposit_date || ""),
  invoiceNo: String(item?.invoice_no || ""),
  chequeNumber: String(item?.cheque_number || ""),
  ifscCode: String(item?.ifsc_code || "").toUpperCase(),
  accountNumber: String(item?.account_number || ""),
});

const isDateInput = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(String(value || "").trim());

const parseAmountValue = (value: string) => {
  const amount = Number(String(value || "").replace(/,/g, ""));
  return Number.isFinite(amount) ? amount : 0;
};

function getEditValidationError(
  rows: EditableChequeRow[],
  pickupDate: string,
  pickupAddress: string,
  isGive: boolean
) {
  if (!pickupDate.trim()) return "Pickup date is required.";
  if (!isDateInput(pickupDate)) return "Pickup date must use YYYY-MM-DD format.";
  if (!pickupAddress.trim()) return "Pickup address is required.";
  if (rows.length === 0) return "At least one cheque is required.";

  const seenChequeNumbers = new Set<string>();
  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i];
    const label = `Cheque #${i + 1}`;
    const amount = Number(String(row.amount || "").replace(/,/g, ""));
    if (!Number.isFinite(amount) || amount <= 0) return `${label}: enter a valid amount.`;
    if (!row.depositDate.trim()) return `${label}: deposit date is required.`;
    if (!isDateInput(row.depositDate)) return `${label}: deposit date must use YYYY-MM-DD format.`;

    if (isGive) {
      const chequeNo = row.chequeNumber.trim();
      const ifsc = row.ifscCode.trim().toUpperCase();
      const accountNo = row.accountNumber.trim();
      if (!/^\d{6}$/.test(chequeNo)) return `${label}: enter a valid 6-digit cheque number.`;
      if (seenChequeNumbers.has(chequeNo)) return `${label}: duplicate cheque number.`;
      if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)) return `${label}: enter a valid IFSC code.`;
      if (!/^\d{6,18}$/.test(accountNo)) return `${label}: enter a valid account number.`;
      seenChequeNumbers.add(chequeNo);
    }
  }

  return "";
}

export default function EditOrderModal({ visible, onClose, order, onSaved }: Props) {
  const raw = order?.rawData || {};
  const payee = raw.payeeData || raw.payee_data || {};
  const account = raw.CregoAccount || {};
  const individual = account.IndividualProfile || {};
  const business = account.BusinessProfile || {};
  const phoneAccount = account.PhoneAccount || {};
  const isCollect = raw.payment_type === "collect";
  const chequeItems: any[] = Array.isArray(raw.ChequeItems) ? raw.ChequeItems : [];

  const [pickupDate, setPickupDate] = useState(raw.pickup_date || "");
  const [pickupAddressVal, setPickupAddressVal] = useState(
    raw.pickup_address || raw.warehouse_request?.address_attributes?.street_address || ""
  );
  const [chequeRows, setChequeRows] = useState<EditableChequeRow[]>(() =>
    chequeItems.map(createEditableCheque)
  );
  const [isSaving, setIsSaving] = useState(false);

  // The cheque count the order was originally created/last paid for — used to
  // work out extra fees owed or refund due when the count changes.
  const [originalChequeCount, setOriginalChequeCount] = useState(chequeItems.length || 1);

  // Fees, fetched fresh each time the modal opens (mirrors ChequePaymentTab)
  const [fees, setFees] = useState<FeeStructure>(DEFAULT_FEES);

  // Address selection state
  const [payeeAddresses, setPayeeAddresses] = useState<any[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string | number | null>(null);

  const [activeDatePicker, setActiveDatePicker] = useState<
    { type: "pickup" } | { type: "deposit"; index: number } | null
  >(null);
  const [tempDate, setTempDate] = useState<Date>(new Date());

  const [profileBanks, setProfileBanks] = useState<any[]>([]);
  const [openRowBankDropdown, setOpenRowBankDropdown] = useState<number | null>(null);

  // Re-sync form state every time a (possibly new) order is passed in and the
  // modal becomes visible, so reopening always shows fresh data.
  useEffect(() => {
    if (!visible || !order) return;
    setPickupDate(raw.pickup_date || "");
    setPickupAddressVal(
      raw.pickup_address || raw.warehouse_request?.address_attributes?.street_address || ""
    );
    const rows = chequeItems.map(createEditableCheque);
    setChequeRows(rows.length > 0 ? rows : [createEmptyEditableCheque()]);
    setOriginalChequeCount(chequeItems.length || 1);
    setPayeeAddresses([]);
    setSelectedAddressId(null);
    setActiveDatePicker(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, order]);

  // Fetch full order details (with payeeAddresses) + current fee structure
  // whenever the modal opens.
  useEffect(() => {
    if (!visible || !order) return;
    const orderId = order.orderId || order.orderNum || raw.id;

    (async () => {
      try {
        const [feesRes, profileRes] = await Promise.all([
          axiosClient.get("/constants/fees"),
          axiosClient.get("/auth/profile")
        ]);
        if (feesRes.data?.success) setFees({ ...DEFAULT_FEES, ...(feesRes.data?.data || {}) });
        if (profileRes.data?.success) {
           const profileData = profileRes.data.data;
           const account = profileData?.accounts?.[0] || {};
           setProfileBanks(profileData?.banks || account.banks || []);
        }
      } catch (err) {
        setFees(DEFAULT_FEES);
      }

      if (!orderId) return;
      try {
        const res = await axiosClient.get(`/orders/${orderId}`);
        const data = res.data?.data || {};
        const addrs = Array.isArray(data.payeeAddresses) ? data.payeeAddresses : [];
        setPayeeAddresses(addrs);
        if (data.registeredBanks && data.registeredBanks.length > 0) {
          setProfileBanks(data.registeredBanks);
        }
      } catch {
        // silent — addresses will just not appear
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, order]);

  // Build the unified address list (same pattern as ChequePaymentTab)
  const getDisplayAddresses = () => {
    const combined: Array<{ id: string | number; label: string; text: string; is_default: boolean }> = [];

    if (isCollect) {
      const primaryAddr = payee.address || "";
      if (primaryAddr) {
        const isBusiness = payee.type === "business" || payee.gstin;
        const label = isBusiness
          ? `${payee.legalName || payee.businessName || payee.tradeName || "Business"} Address`
          : "Default Address";
        combined.push({ id: "primary", label, text: primaryAddr, is_default: false });
      }
      payeeAddresses.forEach((a: any) => {
        const addrText = [a.flat, a.area, a.city, a.state ? `${a.state} - ${a.pincode}` : a.pincode]
          .filter(Boolean)
          .join(", ");
        combined.push({ id: a.id, label: a.label || "Address", text: addrText, is_default: a.is_default });
      });
    } else {
      const creatorAddr = raw.intakeContext?.createdBy?.address || raw.pickup_address || "";
      if (creatorAddr) {
        combined.push({ id: "primary", label: "My Address", text: creatorAddr, is_default: false });
      }
    }
    return combined;
  };

  // Pre-select the address matching the existing pickup_address
  useEffect(() => {
    if (!visible) return;
    const addresses = getDisplayAddresses();
    if (addresses.length === 0) return;
    const existingAddr = (pickupAddressVal || "").trim().toLowerCase();
    const matched = addresses.find((a) => a.text.trim().toLowerCase() === existingAddr);
    setSelectedAddressId(matched ? matched.id : addresses[0].id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, payeeAddresses]);

  if (!visible || !order) return null;

  // ─── Giver / Collector info for InformationCard (same mapping as OrderDetailsModal) ───
  const selfName = business?.legal_name || business?.trade_name || individual?.full_name || "You";
  const selfCregoId = account.crego_id || "-";
  const selfPhone = phoneAccount.phone_number || "-";
  const selfAadhaar = individual?.adhaar_no
    ? `${"*".repeat(Math.max(0, individual.adhaar_no.length - 3))}${individual.adhaar_no.slice(-3)}`
    : null;

  const counterpartyLegalName = payee.legalName || payee.ownerName || "-";
  const counterpartyTradeName = payee.tradeName || payee.businessName || "-";
  const counterpartyGstin = payee.gstin || "Not available";
  const counterpartyPhone = payee.mobileNumber || "-";
  const counterpartyCregoId = payee.cregoId || "-";

  const giver = isCollect
    ? { legalName: counterpartyLegalName, tradeName: counterpartyTradeName, gstin: counterpartyGstin, phone: counterpartyPhone, cregoId: counterpartyCregoId }
    : { legalName: selfName, tradeName: selfName, gstin: null, phone: selfPhone, cregoId: selfCregoId };

  const collector = isCollect
    ? { name: selfName, phone: selfPhone, aadhaar: selfAadhaar, cregoId: selfCregoId }
    : { name: counterpartyLegalName, phone: counterpartyPhone, aadhaar: null, cregoId: counterpartyCregoId };

  const originalPickupAddress: string =
    raw.pickup_address || raw.warehouse_request?.address_attributes?.street_address || "Not available";

  const isWeekendOrHoliday = (value: string) => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || "").trim());
    if (!match) return false;
    const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    if (Number.isNaN(date.getTime())) return false;
    const fixedNationalHolidays = new Set(["01-01", "01-26", "05-01", "08-15", "10-02", "12-25"]);
    const monthDay = value.slice(5, 10);
    return date.getDay() === 0 || date.getDay() === 6 || fixedNationalHolidays.has(monthDay);
  };

  const formatInputDate = (date: Date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

  const applyPickedDate = (date: Date, picker = activeDatePicker) => {
    if (!picker) return;
    const formatted = formatInputDate(date);

    if (picker.type === "pickup") {
      if (isWeekendOrHoliday(formatted)) {
        Alert.alert(
          "Invalid Date",
          "Pickup cannot be scheduled on Saturdays, Sundays, or national holidays. Please select a working day."
        );
        return;
      }
      setPickupDate(formatted);
    } else {
      const updated = [...chequeRows];
      updated[picker.index] = { ...updated[picker.index], depositDate: formatted };
      setChequeRows(updated);
    }
  };

  const openDatePicker = (picker: { type: "pickup" } | { type: "deposit"; index: number }) => {
    let initialDate = new Date();
    if (picker.type === "pickup") {
      const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(pickupDate);
      if (match) initialDate = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    } else {
      const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(chequeRows[picker.index]?.depositDate || "");
      if (match) initialDate = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    }
    setTempDate(Number.isNaN(initialDate.getTime()) ? new Date() : initialDate);
    setActiveDatePicker(picker);
  };

  const handleDatePickerChange = (event: any, selectedDate?: Date) => {
    if (Platform.OS === "android") {
      const picker = activeDatePicker;
      setActiveDatePicker(null);
      if (event.type !== "set" || !selectedDate) return;
      applyPickedDate(selectedDate, picker);
      return;
    }
    if (selectedDate) setTempDate(selectedDate);
  };

  const getPickupBounds = () => {
    const now = new Date();
    const min = new Date(now);
    min.setDate(min.getDate() + 1);
    const max = new Date(now.getFullYear(), now.getMonth() + 6, now.getDate());
    return { min, max };
  };

  const getDepositBounds = () => {
    const base = new Date(pickupDate || new Date());
    const min = new Date(base);
    min.setDate(min.getDate() + 7);
    const max = new Date(base);
    max.setMonth(max.getMonth() + 6);
    return { min, max };
  };

  // ─── Cheque count stepper — add/remove trailing rows, mirrors ChequePaymentTab ───
  const handleChequeCountChange = (newCount: number) => {
    if (newCount < 1 || newCount > 10) return;
    const diff = newCount - chequeRows.length;
    if (diff > 0) {
      const additions = Array.from({ length: diff }, () => createEmptyEditableCheque());
      setChequeRows([...chequeRows, ...additions]);
    } else if (diff < 0) {
      setChequeRows(chequeRows.slice(0, newCount));
    }
  };

  const handleDeleteChequeRow = (idx: number) => {
    if (chequeRows.length <= 1) {
      Alert.alert("Cannot Remove", "At least one cheque is required on this order.");
      return;
    }
    setChequeRows(chequeRows.filter((_, i) => i !== idx));
  };

  const handleSave = async () => {
    const isGive = !isCollect;
    const errorMsg = getEditValidationError(chequeRows, pickupDate, pickupAddressVal, isGive);
    if (errorMsg) {
      Alert.alert("Validation Error", errorMsg);
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        orderData: {
          pickup_date: pickupDate,
          pickup_address: pickupAddressVal.trim(),
          num_cheques: chequeRows.length,
        },
        cheques: chequeRows.map((row) => ({
          id: row.id,
          amount: Number(row.amount.replace(/,/g, "")),
          deposit_date: row.depositDate,
          invoice_no: row.invoiceNo,
          cheque_number: row.chequeNumber,
          ifsc_code: row.ifscCode,
          account_number: row.accountNumber,
        })),
      };

      const orderId = order.orderId || order.orderNum || raw.id;
      const response = await axiosClient.patch(`/orders/${orderId}`, payload);

      if (response.data?.success) {
        Alert.alert("Success", "Order updated successfully!");
        if (onSaved) onSaved();
        onClose();
      } else {
        Alert.alert("Error", response.data?.message || "Failed to update order.");
      }
    } catch (error: any) {
      Alert.alert("Error", error.response?.data?.message || error.message || "Something went wrong.");
    } finally {
      setIsSaving(false);
    }
  };

  // ─── Order Summary + fee math (mirrors the web edit view) ───
  const chequeCount = chequeRows.length;
  const totalChequeAmount = chequeRows.reduce((sum, row) => sum + parseAmountValue(row.amount), 0);
  const totalAmountDisplay = totalChequeAmount > 0 ? formatCurrency2(totalChequeAmount) : (order.totalAmount || formatCurrency(raw.total_amount));
  const depositDatesDisplay = chequeRows[0]?.depositDate ? formatDateShort(chequeRows[0].depositDate) : (order.depositDate || "-");

  const extraChequesAdded = Math.max(0, chequeCount - originalChequeCount);
  const chequesRemoved = Math.max(0, originalChequeCount - chequeCount);
  const extraAmountToPay = extraChequesAdded * Number(fees.additional_cheque_fee || 0);
  const refundAmount =
    chequesRemoved > 0
      ? Math.max(0, chequesRemoved * Number(fees.additional_cheque_fee || 0) - Number(fees.cancel_fee || 0))
      : 0;

  const handlingFee = Number(fees.base_cheque_fee || 0);
  const platformFee = Number(fees.platform_fee || 0);

  // "Paying to" — the counterparty on this order, regardless of collect/give
  const payingToName = counterpartyLegalName !== "-" ? counterpartyLegalName : counterpartyTradeName;

  if (!visible || !order) return null;

  return (
    <View style={styles.overlay}>
      <View style={styles.container}>
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.orderTitle}>Edit Order #{order.orderNum || order.orderId}</Text>
            <Text style={styles.createdText}>Edit pickup date, address and cheque details</Text>
          </View>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Text style={styles.closeBtnText}>✕</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
          {/* Party details — read-only, same InformationCard used in view mode */}
          <InformationCard
            showPayablesPartyCards={true}
            collectorInfoName={collector.name}
            giverInfoName={giver.legalName}
            gstinValue={giver.gstin || "Not available"}
            giverInfoAddress={originalPickupAddress}
            totalAmount={totalAmountDisplay}
            numCheques={chequeCount}
            depositDatesText={depositDatesDisplay}
            pickupDate={pickupDate}
            payeeData={payee}
            collectorType={collector.aadhaar ? "individual" : "business"}
            collectorLegalName={collector.name}
            collectorTradeName={collector.name}
            collectorPhone={collector.phone}
            collectorCregoId={collector.cregoId}
            collectorGstinValue=""
            collectorAadharNumber={collector.aadhaar || ""}
            giverType={giver.gstin ? "business" : "individual"}
            giverLegalName={giver.legalName}
            giverTradeName={giver.tradeName}
            giverPhone={giver.phone}
            giverCregoId={giver.cregoId}
            giverAadharNumber=""
          />

          {/* Pickup date */}
          <View style={styles.card}>
            <Text style={styles.sectionHeader}>Pickup & Address Details</Text>

            <Text style={styles.fieldLabel}>Select Pickup Date</Text>
            <TouchableOpacity
              style={styles.dateInputBtn}
              onPress={() => openDatePicker({ type: "pickup" })}
              activeOpacity={0.7}
            >
              <Text style={pickupDate ? styles.dateInputText : styles.dateInputPlaceholder}>
                {pickupDate ? formatDateShort(pickupDate) : "Select pickup date"}
              </Text>
              <Text style={styles.calendarIcon}>📅</Text>
            </TouchableOpacity>
          </View>

          {/* Cheque Payment Details — count stepper + rows, matches ChequePaymentTab */}
          <View style={styles.card}>
            <Text style={styles.sectionHeader}>Cheque Payment Details</Text>

            <View style={styles.counterRow}>
              <Text style={styles.counterLabel}>Enter Number of Cheques to be Collected :</Text>
              <View style={styles.counterControls}>
                <TouchableOpacity
                  style={styles.counterBtn}
                  onPress={() => handleChequeCountChange(chequeCount - 1)}
                >
                  <Text style={styles.counterBtnText}>-</Text>
                </TouchableOpacity>
                <Text style={styles.counterVal}>{String(chequeCount).padStart(2, "0")}</Text>
                <TouchableOpacity
                  style={styles.counterBtn}
                  onPress={() => handleChequeCountChange(chequeCount + 1)}
                >
                  <Text style={styles.counterBtnText}>+</Text>
                </TouchableOpacity>
              </View>
            </View>

            {chequeRows.map((row, idx) => (
              <View key={idx} style={styles.giveDetailsBlock}>
                <View style={styles.chequeRowHeader}>
                  <Text style={styles.giveDetailsTitle}>Cheque #{idx + 1}</Text>
                  {chequeRows.length > 1 && (
                    <TouchableOpacity onPress={() => handleDeleteChequeRow(idx)} style={styles.deleteRowBtn}>
                      <Text style={styles.deleteRowBtnText}>🗑️</Text>
                    </TouchableOpacity>
                  )}
                </View>

                <Text style={styles.fieldLabel}>Amount (₹)</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  value={row.amount}
                  onChangeText={(val) => {
                    const updated = [...chequeRows];
                    updated[idx] = { ...updated[idx], amount: val };
                    setChequeRows(updated);
                  }}
                  placeholder="Enter amount"
                  placeholderTextColor="#9CA3AF"
                />
                {parseAmountValue(row.amount) > 0 && (
                  <Text style={styles.amountWordsText}>{formatCurrency2(parseAmountValue(row.amount))}</Text>
                )}

                <Text style={styles.fieldLabel}>Deposit Date</Text>
                <TouchableOpacity
                  style={styles.dateInputBtn}
                  onPress={() => openDatePicker({ type: "deposit", index: idx })}
                  activeOpacity={0.7}
                >
                  <Text style={row.depositDate ? styles.dateInputText : styles.dateInputPlaceholder}>
                    {row.depositDate ? formatDateShort(row.depositDate) : "Select deposit date"}
                  </Text>
                  <Text style={styles.calendarIcon}>📅</Text>
                </TouchableOpacity>

                <Text style={styles.fieldLabel}>Invoice Number</Text>
                <TextInput
                  style={styles.input}
                  value={row.invoiceNo}
                  onChangeText={(val) => {
                    const updated = [...chequeRows];
                    updated[idx] = { ...updated[idx], invoiceNo: val };
                    setChequeRows(updated);
                  }}
                  placeholder="Enter invoice number"
                  placeholderTextColor="#9CA3AF"
                />

                {!isCollect && (
                  <>
                    <Text style={styles.fieldLabel}>Cheque Number</Text>
                    <TextInput
                      style={styles.input}
                      keyboardType="numeric"
                      value={row.chequeNumber}
                      onChangeText={(val) => {
                        const updated = [...chequeRows];
                        updated[idx] = { ...updated[idx], chequeNumber: val };
                        setChequeRows(updated);
                      }}
                      placeholder="6-digit cheque number"
                      placeholderTextColor="#9CA3AF"
                    />

                    <Text style={styles.fieldLabel}>IFSC Code</Text>
                    <TextInput
                      style={styles.input}
                      autoCapitalize="characters"
                      value={row.ifscCode}
                      onChangeText={(val) => {
                        const updated = [...chequeRows];
                        updated[idx] = { ...updated[idx], ifscCode: val.toUpperCase() };
                        setChequeRows(updated);
                      }}
                      placeholder="IFSC Code"
                      placeholderTextColor="#9CA3AF"
                    />

                    <Text style={styles.fieldLabel}>Account Number</Text>
                    <TouchableOpacity
                      style={[styles.input, { flexDirection: "row", justifyContent: "space-between", alignItems: "center" }]}
                      onPress={() => setOpenRowBankDropdown(openRowBankDropdown === idx ? null : idx)}
                      activeOpacity={0.7}
                    >
                      <Text style={{ color: row.accountNumber ? "#1F2937" : "#9CA3AF", fontSize: 14 }}>
                        {row.accountNumber || "Account number"}
                      </Text>
                      <Text style={{ color: "#64748B", transform: [{ rotate: openRowBankDropdown === idx ? "180deg" : "0deg" }] }}>▼</Text>
                    </TouchableOpacity>
                    {openRowBankDropdown === idx && (
                      <View style={{ marginTop: 4, marginBottom: 10, borderWidth: 1, borderColor: "#E5E7EB", borderRadius: 8, backgroundColor: "#FFF" }}>
                        {profileBanks.length === 0 ? (
                          <Text style={{ padding: 12, color: "#9CA3AF" }}>No bank accounts found</Text>
                        ) : (
                          profileBanks.map((bank: any) => {
                            const bankId = String(bank.id || bank.bank_account_id || "");
                            const accNo = String(bank?.account_no || bank?.accountNo || bank?.account_number || "");
                            const bankName = bank?.bank_name || bank?.bankName || "";
                            const ifsc = String(bank?.ifsc_code || bank?.ifscCode || "");
                            return (
                              <TouchableOpacity
                                key={bankId}
                                style={{ padding: 12, borderBottomWidth: 1, borderBottomColor: "#F3F4F6" }}
                                onPress={() => {
                                  const updated = [...chequeRows];
                                  updated[idx] = { ...updated[idx], accountNumber: accNo };
                                  if (ifsc) {
                                    updated[idx] = { ...updated[idx], ifscCode: ifsc.toUpperCase() };
                                  }
                                  setChequeRows(updated);
                                  setOpenRowBankDropdown(null);
                                }}
                              >
                                <Text style={{ fontSize: 13, color: "#1F2937", fontWeight: "600" }}>{`${bankName} • ${accNo}`}</Text>
                              </TouchableOpacity>
                            );
                          })
                        )}
                      </View>
                    )}
                  </>
                )}
              </View>
            ))}
          </View>

          {/* Pickup Address — selectable saved addresses */}
          <View style={styles.card}>
            <Text style={styles.sectionHeader}>Pickup Address</Text>
            <Text style={styles.addrSubtext}>Agent will pick up from this address</Text>

            {(() => {
              const displayAddresses = getDisplayAddresses();
              if (displayAddresses.length > 0) {
                return displayAddresses.map((addr) => {
                  const isSelected = selectedAddressId === addr.id;
                  return (
                    <TouchableOpacity
                      key={addr.id}
                      style={[styles.addrCard, isSelected && styles.addrCardSelected]}
                      onPress={() => {
                        setSelectedAddressId(addr.id);
                        setPickupAddressVal(addr.text);
                      }}
                      activeOpacity={0.8}
                    >
                      <View style={[styles.addrRadioOuter, isSelected && styles.addrRadioOuterActive]}>
                        {isSelected && <View style={styles.addrRadioInner} />}
                      </View>
                      <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 2 }}>
                          <Text style={[styles.addrHeaderLabel, isSelected && { color: "#6D28D9" }]}>
                            {addr.label}
                          </Text>
                          {addr.is_default && (
                            <View style={styles.addrDefaultBadge}>
                              <Text style={styles.addrDefaultBadgeText}>✓ Default</Text>
                            </View>
                          )}
                        </View>
                        <Text style={styles.addrText}>{addr.text}</Text>
                      </View>
                    </TouchableOpacity>
                  );
                });
              }

              return (
                <TextInput
                  style={[styles.input, { height: 80, textAlignVertical: "top" }]}
                  multiline
                  numberOfLines={3}
                  value={pickupAddressVal}
                  onChangeText={setPickupAddressVal}
                  placeholder="Enter pickup address"
                  placeholderTextColor="#9CA3AF"
                />
              );
            })()}
          </View>

          {/* Order Summary — mirrors the web edit view's right panel */}
          <View style={styles.card}>
            <Text style={styles.sectionHeader}>Order Summary</Text>

            <View style={styles.summaryRowItem}>
              <Text style={styles.summaryLabelText}>Paying to</Text>
              <Text style={styles.summaryValueText}>{payingToName}</Text>
            </View>
            <View style={styles.summaryRowItem}>
              <Text style={styles.summaryLabelText}>Total Payable Amt.</Text>
              <Text style={styles.summaryValueText}>{totalAmountDisplay}</Text>
            </View>
            <View style={styles.summaryRowItem}>
              <Text style={styles.summaryLabelText}>No. of Cheques</Text>
              <Text style={styles.summaryValueText}>{String(chequeCount).padStart(2, "0")}</Text>
            </View>

            <View style={styles.divider} />

            <Text style={styles.feeHeader}>Payment Information</Text>

            <View style={styles.feeRow}>
              <Text style={styles.feeLabel}>Cheque Handling Fee</Text>
              <Text style={styles.feeVal}>{formatCurrency2(handlingFee)}</Text>
            </View>

            {chequeCount > 1 && (
              <View style={styles.feeRow}>
                <Text style={styles.feeLabel}>
                  Additional Cheque Fee ({chequeCount - 1} extra cheque{chequeCount - 1 > 1 ? "s" : ""})
                </Text>
                <Text style={styles.feeVal}>
                  {formatCurrency2((chequeCount - 1) * Number(fees.additional_cheque_fee || 0))}
                </Text>
              </View>
            )}

            <View style={styles.feeRow}>
              <Text style={styles.feeLabel}>Platform Fee</Text>
              <Text style={styles.feeVal}>{formatCurrency2(platformFee)}</Text>
            </View>
          </View>

          {/* Wallet Re-balancing Summary — only shown once the cheque count changes */}
          {(extraAmountToPay > 0 || refundAmount > 0) && (
            <View style={styles.card}>
              <Text style={styles.sectionHeader}>Wallet Re-balancing Summary</Text>
              <Text style={styles.rebalanceExplainer}>
                Standard handling fee covers the first cheque at {formatCurrency2(handlingFee)}. Additional
                cheques are charged at {formatCurrency2(Number(fees.additional_cheque_fee || 0))} each. Removing
                cheques refunds the balance after a {formatCurrency2(Number(fees.cancel_fee || 0))} cancellation
                fee.
              </Text>

              {extraAmountToPay > 0 && (
                <View style={styles.rebalanceBox}>
                  <Text style={styles.rebalanceBoxLabel}>Extra Amount to Pay</Text>
                  <Text style={styles.rebalanceBoxValueOwe}>{formatCurrency2(extraAmountToPay)}</Text>
                </View>
              )}

              {refundAmount > 0 && (
                <View style={[styles.rebalanceBox, styles.rebalanceBoxRefund]}>
                  <Text style={styles.rebalanceBoxLabel}>Refund to Wallet</Text>
                  <Text style={styles.rebalanceBoxValueRefund}>{formatCurrency2(refundAmount)}</Text>
                </View>
              )}
            </View>
          )}

          <TouchableOpacity
            style={[styles.continueBtn, isSaving && styles.continueBtnDisabled]}
            onPress={handleSave}
            disabled={isSaving}
            activeOpacity={0.8}
          >
            {isSaving ? (
              <ActivityIndicator size="small" color="#166534" />
            ) : (
              <Text style={styles.continueBtnText}>
                {extraAmountToPay > 0 ? `Pay ${formatCurrency2(extraAmountToPay)} & Save` : "Save Changes"}
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity style={styles.backBtnWhite} onPress={onClose} disabled={isSaving} activeOpacity={0.8}>
            <Text style={styles.backBtnText}>Cancel</Text>
          </TouchableOpacity>

          <View style={{ height: 40 }} />
        </ScrollView>

        {activeDatePicker && Platform.OS === "android" && (
          <DateTimePicker
            value={tempDate}
            mode="date"
            display="default"
            minimumDate={activeDatePicker.type === "pickup" ? getPickupBounds().min : getDepositBounds().min}
            maximumDate={activeDatePicker.type === "pickup" ? getPickupBounds().max : getDepositBounds().max}
            onChange={handleDatePickerChange}
          />
        )}

        {activeDatePicker && Platform.OS === "ios" && (
          <Modal transparent animationType="slide" onRequestClose={() => setActiveDatePicker(null)}>
            <View style={styles.datePickerBackdrop}>
              <View style={styles.datePickerCard}>
                <DateTimePicker
                  value={tempDate}
                  mode="date"
                  display="spinner"
                  themeVariant="light"
                  style={styles.iosDatePicker}
                  minimumDate={activeDatePicker.type === "pickup" ? getPickupBounds().min : getDepositBounds().min}
                  maximumDate={activeDatePicker.type === "pickup" ? getPickupBounds().max : getDepositBounds().max}
                  onChange={handleDatePickerChange}
                />
                <View style={styles.datePickerActions}>
                  <TouchableOpacity style={styles.datePickerCancelBtn} onPress={() => setActiveDatePicker(null)}>
                    <Text style={styles.datePickerCancelText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.datePickerDoneBtn}
                    onPress={() => {
                      applyPickedDate(tempDate);
                      setActiveDatePicker(null);
                    }}
                  >
                    <Text style={styles.datePickerDoneText}>Done</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </Modal>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "#F3F4F6", zIndex: 100 },
  container: { flex: 1, backgroundColor: "#F3F4F6", paddingTop: 8 },
  headerRow: { flexDirection: "row", alignItems: "flex-start", paddingHorizontal: 16, paddingBottom: 10 },
  orderTitle: { fontSize: 17, fontWeight: "800", color: "#111827" },
  createdText: { fontSize: 12, color: "#6B7280", marginTop: 4 },
  closeBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: "#E5E7EB", alignItems: "center", justifyContent: "center" },
  closeBtnText: { fontSize: 15, color: "#374151", fontWeight: "700" },
  scroll: { flex: 1, paddingHorizontal: 16 },

  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
    elevation: 2,
  },
  sectionHeader: {
    fontSize: 14,
    fontWeight: "800",
    color: "#1F2937",
    marginBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
    paddingBottom: 6,
  },
  fieldLabel: { fontSize: 12, fontWeight: "600", color: "#374151", marginBottom: 6, marginTop: 10 },
  input: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: "#1F2937",
    backgroundColor: "#FFFFFF",
  },
  dateInputBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: "#FFFFFF",
  },
  dateInputText: { fontSize: 14, color: "#1F2937", fontWeight: "600" },
  dateInputPlaceholder: { fontSize: 14, color: "#9CA3AF" },
  calendarIcon: { fontSize: 16 },

  // Cheque count stepper
  counterRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  counterLabel: { flex: 1, fontSize: 12, fontWeight: "700", color: "#374151" },
  counterControls: { flexDirection: "row", alignItems: "center", gap: 12 },
  counterBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  counterBtnText: { fontSize: 16, fontWeight: "700", color: "#4B5563" },
  counterVal: { fontSize: 14, fontWeight: "700", color: "#1F2937" },

  giveDetailsBlock: {
    marginTop: 12,
    padding: 12,
    borderRadius: 10,
    backgroundColor: "#F9FAFB",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    gap: 4,
  },
  chequeRowHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  giveDetailsTitle: { fontSize: 12, fontWeight: "800", color: "#374151", marginBottom: 4 },
  deleteRowBtn: { padding: 4 },
  deleteRowBtnText: { fontSize: 15 },
  amountWordsText: { fontSize: 11, color: "#6B7280", fontWeight: "600", marginTop: 2 },

  continueBtn: {
    backgroundColor: COLORS.green,
    borderRadius: 10,
    height: 48,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 6,
    marginBottom: 12,
  },
  continueBtnDisabled: { backgroundColor: "#D1D5DB" },
  continueBtnText: { fontSize: 15, fontWeight: "800", color: "#166534" },
  backBtnWhite: {
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    height: 48,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#D1D5DB",
    marginBottom: 14,
  },
  backBtnText: { fontSize: 15, fontWeight: "800", color: "#4B5563" },

  // Address selection card styles
  addrSubtext: { fontSize: 11, color: "#9CA3AF", marginBottom: 8, marginTop: -8 },
  addrCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    backgroundColor: "#F9FAFB",
    borderWidth: 1.5,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
  },
  addrCardSelected: {
    borderColor: "#7C3AED",
    backgroundColor: "#F5F3FF",
  },
  addrRadioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#D1D5DB",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  addrRadioOuterActive: { borderColor: "#7C3AED" },
  addrRadioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: "#7C3AED" },
  addrHeaderLabel: { fontSize: 13, fontWeight: "800", color: "#374151" },
  addrDefaultBadge: { backgroundColor: "#D1FAE5", paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  addrDefaultBadgeText: { fontSize: 10, fontWeight: "700", color: "#059669" },
  addrText: { fontSize: 12, color: "#4B5563", lineHeight: 18, marginTop: 2 },

  // Order Summary
  summaryRowItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginVertical: 4,
  },
  summaryLabelText: { fontSize: 13, fontWeight: "700", color: "#4B5563" },
  summaryValueText: { fontSize: 14, fontWeight: "900", color: "#1F2937" },
  divider: { height: 1, backgroundColor: "#E5E7EB", marginVertical: 10 },
  feeHeader: { fontSize: 12, fontWeight: "800", color: "#374151", marginBottom: 8 },
  feeRow: { flexDirection: "row", justifyContent: "space-between", marginVertical: 3 },
  feeLabel: { fontSize: 12, color: "#6B7280", fontWeight: "600", flex: 1, marginRight: 8 },
  feeVal: { fontSize: 12, color: "#374151", fontWeight: "700" },

  // Wallet Re-balancing Summary
  rebalanceExplainer: { fontSize: 11.5, color: "#6B7280", lineHeight: 17, marginBottom: 12 },
  rebalanceBox: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#EFF6FF",
    borderWidth: 1,
    borderColor: "#BFDBFE",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginTop: 6,
  },
  rebalanceBoxRefund: { backgroundColor: "#ECFDF5", borderColor: "#A7F3D0" },
  rebalanceBoxLabel: { fontSize: 13, fontWeight: "700", color: "#1E3A8A" },
  rebalanceBoxValueOwe: { fontSize: 15, fontWeight: "900", color: "#1E3A8A" },
  rebalanceBoxValueRefund: { fontSize: 15, fontWeight: "900", color: "#059669" },

  datePickerBackdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(15,23,42,0.4)" },
  datePickerCard: { backgroundColor: "#FFFFFF", borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingBottom: 20 },
  iosDatePicker: { width: "100%", height: 216 },
  datePickerActions: { flexDirection: "row", justifyContent: "flex-end", gap: 10, paddingHorizontal: 16, paddingTop: 4 },
  datePickerCancelBtn: { borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 8, paddingHorizontal: 16, paddingVertical: 10 },
  datePickerCancelText: { fontSize: 13, fontWeight: "700", color: "#64748B" },
  datePickerDoneBtn: { backgroundColor: "#3B82F6", borderRadius: 8, paddingHorizontal: 16, paddingVertical: 10 },
  datePickerDoneText: { fontSize: 13, fontWeight: "700", color: "#FFFFFF" },
});