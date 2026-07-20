import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from "react-native";
import { axiosClient } from "../../api/axios";

type PaymentType = "collect" | "give";

interface Contact {
  id: string;
  name: string;
  cregoId: string;
  usedCount: number;
}

const INITIAL_CONTACTS: Contact[] = [
  { id: "1", name: "RAVI", cregoId: "CAA0001", usedCount: 8 },
  { id: "2", name: "IBACO SERVICES", cregoId: "CAA0002", usedCount: 3 },
  { id: "3", name: "SHARMA TRADERS", cregoId: "CAA0003", usedCount: 12 },
];

const THINGS_TO_REMEMBER = [
  {
    text: "Cheque deposit date cannot be ",
    highlight: "within 7 days of the pickup date.",
  },
  {
    text: "The cheque pickup request will be automatically cancelled if the other party doesn't approve the request ",
    highlight: "within 12 hours.",
  },
  {
    text: "Once approved, the user must ",
    highlight: "scan or take a clear picture of the cheque",
    after: " before the pickup date for the delivery team to arrive.",
  },
  {
    text: "Receiver must confirm ",
    highlight: "within 10 days",
    after: " whether the cheque is credited or bounced; otherwise, it will be auto-marked as cleared.",
  },
];

const BANKS = [
  "Punjab National Bank - 1234",
  "HDFC Bank - 5678",
  "State Bank of India - 9012",
  "ICICI Bank - 3456",
];

export default function ChequePaymentTab() {
  // Navigation / Workflow step: 1 (Search), 2 (Verify Party), 3 (Payment Details)
  const [step, setStep] = useState<number>(1);

  // Step 1 States
  const [type, setType] = useState<PaymentType>("collect");
  const [searchValue, setSearchValue] = useState("");
  const [contacts, setContacts] = useState<Contact[]>(INITIAL_CONTACTS);
  const [filteredContacts, setFilteredContacts] = useState<Contact[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [reminderExpanded, setReminderExpanded] = useState(true);
  const [step1Error, setStep1Error] = useState<string | null>(null);

  // Step 3 States
  const [selectedBank, setSelectedBank] = useState(BANKS[0]);
  const [showBankDropdown, setShowBankDropdown] = useState(false);
  const [pickupDate, setPickupDate] = useState("24-07-2026");
  const [chequeCount, setChequeCount] = useState(1);
  const [singleInvoice, setSingleInvoice] = useState<boolean>(false);
  const [chequesData, setChequesData] = useState<
    { amount: string; depositDate: string; chequeNo: string; imageUploaded: boolean }[]
  >([{ amount: "", depositDate: "30-07-2026", chequeNo: "", imageUploaded: false }]);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Filter contacts as user types
  useEffect(() => {
    if (searchValue.trim().length > 0) {
      const filtered = contacts.filter(
        (c) =>
          c.name.toLowerCase().includes(searchValue.toLowerCase()) ||
          c.cregoId.toLowerCase().includes(searchValue.toLowerCase())
      );
      setFilteredContacts(filtered);
      setShowDropdown(true);
    } else {
      setFilteredContacts([]);
      setShowDropdown(false);
    }
  }, [searchValue, contacts]);

  const handleDeleteContact = (id: string, e: any) => {
    e.stopPropagation();
    Alert.alert("Delete Contact", "Are you sure you want to delete this contact?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          setContacts(contacts.filter((c) => c.id !== id));
        },
      },
    ]);
  };

  const handleSelectContact = (contact: Contact) => {
    setSearchValue(contact.cregoId);
    setShowDropdown(false);
    setStep1Error(null);
  };

  const handleStep1Continue = () => {
    const cleanVal = searchValue.trim().toUpperCase();
    const isValidId = /^[A-Z]{3}\d{4}$/.test(cleanVal);
    const isValidPhone = /^\d{10}$/.test(cleanVal);

    if (!isValidId && !isValidPhone) {
      setStep1Error("Invalid format. Use 10 digits (phone) or 3 letters + 4 digits (Crego ID)");
      return;
    }

    setStep1Error(null);
    setStep(2);
  };

  // Adjust cheque data rows based on counter
  const handleChequeCountChange = (newCount: number) => {
    if (newCount < 1 || newCount > 10) return;
    setChequeCount(newCount);

    const diff = newCount - chequesData.length;
    if (diff > 0) {
      const newRows = [...chequesData];
      for (let i = 0; i < diff; i++) {
        newRows.push({ amount: "", depositDate: "30-07-2026", chequeNo: "", imageUploaded: false });
      }
      setChequesData(newRows);
    } else if (diff < 0) {
      setChequesData(chequesData.slice(0, newCount));
    }
  };

  const handleChequeDataChange = (index: number, field: string, value: any) => {
    const updated = [...chequesData];
    updated[index] = { ...updated[index], [field]: value };
    setChequesData(updated);
  };

  // Calculate totals
  const totalChequeAmount = chequesData.reduce((sum, item) => {
    const amt = parseFloat(item.amount) || 0;
    return sum + amt;
  }, 0);

  const handlingFee = 130.0;
  const platformFee = 5.0;
  const totalPayable = totalChequeAmount + handlingFee + platformFee;

  const handleCreateOrder = async () => {
    if (!isAuthorized) {
      Alert.alert("Authorization Required", "Please check the authorization box to proceed.");
      return;
    }
    // Validate fields inside step 3
    for (let i = 0; i < chequesData.length; i++) {
      if (!chequesData[i].amount || !chequesData[i].chequeNo) {
        Alert.alert("Missing Fields", `Please fill in all details for Cheque #${i + 1}`);
        return;
      }
    }

    setIsLoading(true);
    try {
      // 1. Initialize Order
      const orderData = {
        payment_type: type,
        payee_data: {
          cregoId: searchValue,
          businessName: "IBACO SERVICES",
          contactName: "IBACO SERVICES",
          ownerName: "IBACO SERVICES",
          email: "info@ibaco.com",
          accountType: "business"
        },
        bank_account_id: "1",
        pickup_date: pickupDate,
        pickup_address: "Plot No. 36,37, Ground Floor, Nivan Industries, Parawada, Chettivanipalem, Gajuwaka, Visakhapatnam, Andhra Pradesh, 531021",
        is_single_invoice: singleInvoice ? "Yes" : "No",
        num_cheques: chequeCount,
        total_amount: totalChequeAmount,
        total_payable: totalPayable,
        pickup_consent: true
      };

      const cheques = chequesData.map((c, idx) => ({
        amount: c.amount,
        date: c.depositDate,
        invoice: `INV-${100 + idx}`,
        chequeNumber: c.chequeNo,
        ifscCode: "HDFC0001234",
        accountNumber: "1234567890"
      }));

      const initResponse = await axiosClient.post("/payments/initialize-order", {
        orderData,
        cheques
      });

      if (!initResponse.data?.success) {
        throw new Error(initResponse.data?.message || "Failed to initialize order.");
      }

      const dbOrderId = initResponse.data.db_order_id;

      // 2. Pay using Wallet
      const payResponse = await axiosClient.post("/payments/pay-with-wallet", {
        db_order_id: dbOrderId,
        amount: totalPayable
      });

      if (!payResponse.data?.success) {
        throw new Error(payResponse.data?.message || "Wallet payment failed.");
      }

      setIsLoading(false);
      Alert.alert(
        "Order Placed Successfully 🎉",
        `Your cheque pickup request has been scheduled for ${pickupDate}.\nOrder ID: ${dbOrderId}\nOrder Total: ₹${totalPayable.toFixed(2)}`,
        [
          {
            text: "View Orders",
            onPress: () => {
              // Reset state and go back to step 1
              setStep(1);
              setSearchValue("");
              setType("collect");
            },
          },
        ]
      );
    } catch (err: any) {
      setIsLoading(false);
      console.log("Create Order Error:", err);
      Alert.alert(
        "Order Placement Failed",
        err.response?.data?.message || err.message || "Something went wrong while placing your order. Please try again."
      );
    }
  };

  // Render Functions for Steps
  const renderStep1 = () => {
    const noteText =
      type === "collect"
        ? "Collect Cheque from Party option – Used when you want to receive payment through cheque."
        : "Give Cheque to Party option – Used when you want to make payment through cheque.";

    return (
      <View>
        {/* Toggle */}
        <View style={styles.toggleRow}>
          <TouchableOpacity
            style={[styles.toggleBtn, type === "collect" && styles.toggleBtnActive]}
            onPress={() => {
              setType("collect");
              setStep1Error(null);
            }}
            activeOpacity={0.8}
          >
            <Text style={styles.toggleIcon}>📥</Text>
            <Text style={[styles.toggleLabel, type === "collect" && styles.toggleLabelActive]}>
              Collect cheque{"\n"}from party
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.toggleBtn, type === "give" && styles.toggleBtnActive]}
            onPress={() => {
              setType("give");
              setStep1Error(null);
            }}
            activeOpacity={0.8}
          >
            <Text style={styles.toggleIcon}>📤</Text>
            <Text style={[styles.toggleLabel, type === "give" && styles.toggleLabelActive]}>
              Give cheque{"\n"}to party
            </Text>
          </TouchableOpacity>
        </View>

        {/* Input */}
        <View style={styles.inputSection}>
          <Text style={styles.inputLabel}>Phone number or Crego ID</Text>
          {step1Error ? <Text style={styles.errorText}>{step1Error}</Text> : null}
          <TextInput
            style={[styles.input, step1Error ? styles.inputError : null]}
            placeholder="Eg: 8639XXXXXX or CAA0001 or IAA0001"
            placeholderTextColor="#9CA3AF"
            value={searchValue}
            onChangeText={(v) => {
              setSearchValue(v);
              setStep1Error(null);
            }}
            autoCapitalize="characters"
          />

          {/* Saved Contacts Dropdown */}
          {showDropdown && filteredContacts.length > 0 && (
            <View style={styles.dropdownCard}>
              {filteredContacts.map((contact) => (
                <TouchableOpacity
                  key={contact.id}
                  style={styles.dropdownItem}
                  onPress={() => handleSelectContact(contact)}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.dropdownName}>{contact.name}</Text>
                    <Text style={styles.dropdownSub}>
                      {contact.cregoId} • Used {contact.usedCount}x
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.deleteBtn}
                    onPress={(e) => handleDeleteContact(contact.id, e)}
                  >
                    <Text style={styles.deleteBtnText}>🗑️</Text>
                  </TouchableOpacity>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* Continue Button */}
        <TouchableOpacity
          style={[styles.continueBtn, !searchValue.trim() && styles.continueBtnDisabled]}
          onPress={handleStep1Continue}
          disabled={!searchValue.trim()}
          activeOpacity={0.8}
        >
          <Text style={styles.continueBtnText}>Continue</Text>
        </TouchableOpacity>

        {/* Note info */}
        <View style={styles.noteBox}>
          <Text style={styles.noteText}>
            <Text style={styles.noteBold}>Note: </Text>
            {noteText}
          </Text>
        </View>

        {/* Things to Remember Card */}
        <View style={styles.reminderCard}>
          <TouchableOpacity
            style={styles.reminderHeader}
            onPress={() => setReminderExpanded((v) => !v)}
            activeOpacity={0.8}
          >
            <Text style={styles.reminderTitle}>Things to Remember</Text>
            <Text style={styles.reminderChevron}>{reminderExpanded ? "▲" : "▼"}</Text>
          </TouchableOpacity>

          {reminderExpanded && (
            <View style={styles.reminderBody}>
              {THINGS_TO_REMEMBER.map((item, idx) => (
                <View key={idx} style={styles.reminderItem}>
                  <View style={styles.bulletDot} />
                  <Text style={styles.reminderText}>
                    {item.text}
                    <Text style={styles.reminderHighlight}>{item.highlight}</Text>
                    {item.after ? <Text style={styles.reminderText}>{item.after}</Text> : null}
                  </Text>
                </View>
              ))}

              {/* How to Book */}
              <View style={styles.howToSection}>
                <Text style={styles.howToTitle}>How to Book a Pickup?</Text>
                <View style={styles.howToVideoBox}>
                  <Text style={styles.howToVideoIcon}>▶</Text>
                  <Text style={styles.howToVideoText}>Watch Tutorial Video</Text>
                </View>
              </View>
            </View>
          )}
        </View>
      </View>
    );
  };

  const renderStep2 = () => {
    return (
      <View style={styles.card}>
        <Text style={styles.verificationTitle}>Verify Party Details</Text>

        <View style={styles.verifiedRow}>
          <Text style={styles.verifiedLabel}>Legal Name :</Text>
          <Text style={styles.verifiedValue}>IBACO SERVICES</Text>
        </View>

        <View style={styles.verifiedRow}>
          <Text style={styles.verifiedLabel}>Trade Name :</Text>
          <Text style={styles.verifiedValue}>IBACO SERVICES</Text>
        </View>

        <View style={styles.verifiedRow}>
          <Text style={styles.verifiedLabel}>GSTIN Number :</Text>
          <Text style={styles.verifiedValue}>37AAGFI2277K1Z1</Text>
        </View>

        <View style={styles.verifiedRow}>
          <Text style={styles.verifiedLabel}>Address :</Text>
          <Text style={styles.verifiedValue}>
            7-8-38, 3RD FLOOR, RK CHAMBERS, CHETTIVANIPALEM, GAJUWAKA, Visakhapatnam, Andhra Pradesh,
            530026
          </Text>
        </View>

        <TouchableOpacity
          style={styles.continueBtn}
          onPress={() => setStep(3)}
          activeOpacity={0.8}
        >
          <Text style={styles.continueBtnText}>Continue</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.backBtnWhite}
          onPress={() => setStep(1)}
          activeOpacity={0.8}
        >
          <Text style={styles.backBtnText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  };

  const renderStep3 = () => {
    return (
      <View>
        {/* Receiver Info */}
        <View style={styles.card}>
          <Text style={styles.sectionHeader}>Receiver Information</Text>

          <View style={styles.verifiedRow}>
            <Text style={styles.verifiedLabel}>Legal Name :</Text>
            <Text style={styles.verifiedValue}>IBACO SERVICES</Text>
          </View>

          <View style={styles.verifiedRow}>
            <Text style={styles.verifiedLabel}>Trade Name :</Text>
            <Text style={styles.verifiedValue}>IBACO SERVICES</Text>
          </View>

          <View style={styles.verifiedRow}>
            <Text style={styles.verifiedLabel}>GSTIN Number :</Text>
            <Text style={styles.verifiedValue}>37AAGFI2277K1Z1</Text>
          </View>

          <View style={styles.verifiedRow}>
            <Text style={styles.verifiedLabel}>Address :</Text>
            <Text style={styles.verifiedValue}>
              7-8-38, 3RD FLOOR, RK CHAMBERS, CHETTIVANIPALEM, GAJUWAKA, Visakhapatnam, Andhra Pradesh,
              530026
            </Text>
          </View>

          <TouchableOpacity
            style={styles.ctmScoreBtn}
            onPress={() => Alert.alert("CTM Score Details", "CTM Rating: Excellent (Score: 76)")}
          >
            <Text style={styles.ctmScoreBtnText}>View CTM Score</Text>
          </TouchableOpacity>
        </View>

        {/* Cheque Payment Details Form */}
        <View style={styles.card}>
          <Text style={styles.sectionHeader}>Cheque Payment Details</Text>

          {/* Select Receiver Bank A/C */}
          <Text style={styles.fieldLabel}>Select Receiver Bank A/C</Text>
          <TouchableOpacity
            style={styles.dropdownSelector}
            onPress={() => setShowBankDropdown(!showBankDropdown)}
          >
            <Text style={styles.dropdownSelectorText}>{selectedBank}</Text>
            <Text style={styles.dropdownArrow}>▼</Text>
          </TouchableOpacity>

          {showBankDropdown && (
            <View style={styles.bankDropdownWrap}>
              {BANKS.map((b) => (
                <TouchableOpacity
                  key={b}
                  style={styles.bankDropdownItem}
                  onPress={() => {
                    setSelectedBank(b);
                    setShowBankDropdown(false);
                  }}
                >
                  <Text style={styles.bankDropdownText}>{b}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Select Pickup Date */}
          <Text style={styles.fieldLabel}>Select Pickup Date</Text>
          <TextInput
            style={styles.input}
            value={pickupDate}
            onChangeText={setPickupDate}
            placeholder="DD-MM-YYYY"
          />

          {/* Number of Cheques to be Collected counter */}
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

          {/* Single Invoice Toggle */}
          <View style={styles.invoiceToggleRow}>
            <Text style={styles.invoiceToggleLabel}>Is the Cheque Payment for a single invoice :</Text>
            <View style={styles.invoiceToggleBtns}>
              <TouchableOpacity
                style={[styles.invoiceBtn, singleInvoice && styles.invoiceBtnActive]}
                onPress={() => setSingleInvoice(true)}
              >
                <Text style={[styles.invoiceBtnText, singleInvoice && styles.invoiceBtnTextActive]}>
                  Yes
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.invoiceBtn, !singleInvoice && styles.invoiceBtnActive]}
                onPress={() => setSingleInvoice(false)}
              >
                <Text style={[styles.invoiceBtnText, !singleInvoice && styles.invoiceBtnTextActive]}>
                  No
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Cheque Rows Form */}
          <View style={styles.tableHeaderRow}>
            <Text style={[styles.tableCol, { flex: 1 }]}>Sl.No</Text>
            <Text style={[styles.tableCol, { flex: 2.5 }]}>Cheque Amt. (₹)</Text>
            <Text style={[styles.tableCol, { flex: 2.5 }]}>Deposit Date</Text>
            <Text style={[styles.tableCol, { flex: 2.5 }]}>Cheque Image *</Text>
            <Text style={[styles.tableCol, { flex: 2.5 }]}>Cheque No.</Text>
          </View>

          {chequesData.map((row, idx) => (
            <View key={idx} style={styles.tableDataRow}>
              <Text style={[styles.tableColVal, { flex: 1, textAlign: "center" }]}>{idx + 1}</Text>
              <TextInput
                style={[styles.tableInput, { flex: 2.5 }]}
                placeholder="eg: 5000"
                keyboardType="numeric"
                value={row.amount}
                onChangeText={(v) => handleChequeDataChange(idx, "amount", v)}
              />
              <TextInput
                style={[styles.tableInput, { flex: 2.5 }]}
                value={row.depositDate}
                onChangeText={(v) => handleChequeDataChange(idx, "depositDate", v)}
              />
              <TouchableOpacity
                style={[styles.imageUploadCell, { flex: 2.5 }]}
                onPress={() => {
                  const updated = [...chequesData];
                  updated[idx].imageUploaded = !updated[idx].imageUploaded;
                  setChequesData(updated);
                }}
              >
                <Text style={styles.uploadCellText}>{row.imageUploaded ? "✓ Uploaded" : "📎 Upload"}</Text>
              </TouchableOpacity>
              <TextInput
                style={[styles.tableInput, { flex: 2.5 }]}
                placeholder="Enter Cheque No."
                value={row.chequeNo}
                onChangeText={(v) => handleChequeDataChange(idx, "chequeNo", v)}
              />
            </View>
          ))}
        </View>

        {/* Pickup Address Card */}
        <View style={styles.card}>
          <Text style={styles.sectionHeader}>Pickup Address</Text>
          <Text style={styles.subtext}>Agent will pick up from this address</Text>

          <View style={styles.addressCard}>
            <View style={styles.radioChecked}>
              <View style={styles.radioInner} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.addressHeaderLabel}>Default Address</Text>
              <Text style={styles.addressBody}>
                Plot No. 36,37, Ground Floor, Nivan Industries, Parawada, Chettivanipalem, Gajuwaka,
                Visakhapatnam, Andhra Pradesh, 531021
              </Text>
            </View>
          </View>
        </View>

        {/* Floating / Bottom Summary Panel */}
        <View style={styles.summaryPanel}>
          <View style={styles.summaryRowItem}>
            <Text style={styles.summaryLabelText}>No of Cheques</Text>
            <Text style={styles.summaryValueText}>{String(chequeCount).padStart(2, "0")}</Text>
          </View>

          <View style={styles.summaryRowItem}>
            <Text style={styles.summaryLabelText}>Total {type === "collect" ? "Receivable" : "Payable"} Amt.</Text>
            <Text style={styles.summaryValueText}>₹{totalChequeAmount}</Text>
          </View>

          <View style={styles.divider} />

          <Text style={styles.feeHeader}>Payment Information ⓘ</Text>

          <View style={styles.feeRow}>
            <Text style={styles.feeLabel}>Cheque Handling Fee</Text>
            <Text style={styles.feeVal}>₹{handlingFee.toFixed(2)}</Text>
          </View>

          <View style={styles.feeRow}>
            <Text style={styles.feeLabel}>Platform Fee</Text>
            <Text style={styles.feeVal}>₹{platformFee.toFixed(2)}</Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total Payable</Text>
            <Text style={styles.totalVal}>₹{totalPayable.toFixed(2)}</Text>
          </View>

          {/* Authorize Checkbox */}
          <TouchableOpacity
            style={styles.checkboxRow}
            onPress={() => setIsAuthorized(!isAuthorized)}
            activeOpacity={0.8}
          >
            <View style={[styles.checkbox, isAuthorized && styles.checkboxChecked]}>
              {isAuthorized && <Text style={styles.checkboxTick}>✓</Text>}
            </View>
            <Text style={styles.checkboxLabel}>
              Please confirm that you authorize this cheque for pickup and delivery through our third-party
              delivery partner.
            </Text>
          </TouchableOpacity>

          {/* Action Buttons */}
          <TouchableOpacity
            style={[styles.continueBtn, (!isAuthorized || isLoading) && styles.continueBtnDisabled]}
            onPress={handleCreateOrder}
            disabled={!isAuthorized || isLoading}
            activeOpacity={0.8}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.continueBtnText}>Continue to Payment</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.backBtnWhite}
            onPress={() => setStep(2)}
            activeOpacity={0.8}
          >
            <Text style={styles.backBtnText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {step === 1 && renderStep1()}
        {step === 2 && renderStep2()}
        {step === 3 && renderStep3()}
        <View style={{ height: 40 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F3F4F6",
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 16,
    marginHorizontal: 14,
    marginTop: 14,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
    elevation: 2,
  },

  /* Step 1 Styles */
  toggleRow: {
    flexDirection: "row",
    gap: 10,
    marginHorizontal: 14,
    marginTop: 14,
    marginBottom: 10,
  },
  toggleBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: "#E5E7EB",
    backgroundColor: "#F9FAFB",
  },
  toggleBtnActive: {
    borderColor: "#4ADE80",
    backgroundColor: "#F0FDF4",
  },
  toggleIcon: { fontSize: 20 },
  toggleLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#6B7280",
    lineHeight: 17,
  },
  toggleLabelActive: {
    color: "#166534",
    fontWeight: "700",
  },
  inputSection: {
    marginHorizontal: 14,
    marginBottom: 14,
    position: "relative",
    zIndex: 100,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 8,
  },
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
  inputError: {
    borderColor: "#EF4444",
  },
  errorText: {
    fontSize: 11,
    color: "#EF4444",
    marginBottom: 6,
    fontWeight: "500",
  },
  continueBtn: {
    backgroundColor: "#4ADE80",
    borderRadius: 10,
    height: 48,
    justifyContent: "center",
    alignItems: "center",
    marginHorizontal: 14,
    marginBottom: 14,
  },
  continueBtnDisabled: {
    backgroundColor: "#D1D5DB",
  },
  continueBtnText: {
    fontSize: 15,
    fontWeight: "800",
    color: "#166534",
  },
  backBtnWhite: {
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    height: 48,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#D1D5DB",
    marginHorizontal: 14,
    marginBottom: 14,
  },
  backBtnText: {
    fontSize: 15,
    fontWeight: "800",
    color: "#4B5563",
  },
  noteBox: {
    backgroundColor: "#F9FAFB",
    borderRadius: 8,
    padding: 10,
    borderLeftWidth: 3,
    borderLeftColor: "#6D28D9",
    marginHorizontal: 14,
    marginBottom: 14,
  },
  noteText: {
    fontSize: 11,
    color: "#4B5563",
    lineHeight: 16,
  },
  noteBold: {
    fontWeight: "800",
    color: "#1F2937",
  },

  /* Dropdown Card */
  dropdownCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    marginTop: 6,
    position: "absolute",
    top: 70,
    left: 0,
    right: 0,
    zIndex: 999,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
    elevation: 5,
  },
  dropdownItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  dropdownName: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1F2937",
  },
  dropdownSub: {
    fontSize: 11,
    color: "#6B7280",
    marginTop: 2,
  },
  deleteBtn: {
    padding: 8,
  },
  deleteBtnText: {
    fontSize: 16,
  },

  /* Things to Remember Card */
  reminderCard: {
    marginHorizontal: 14,
    marginTop: 14,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
    elevation: 2,
  },
  reminderHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  reminderTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1F2937",
  },
  reminderChevron: {
    fontSize: 12,
    color: "#6B7280",
  },
  reminderBody: {
    padding: 14,
  },
  reminderItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 10,
    gap: 8,
  },
  bulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#6D28D9",
    marginTop: 6,
    flexShrink: 0,
  },
  reminderText: {
    fontSize: 12,
    color: "#374151",
    lineHeight: 18,
    flex: 1,
  },
  reminderHighlight: {
    color: "#2563EB",
    fontWeight: "600",
  },
  howToSection: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
  },
  howToTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1F2937",
    marginBottom: 10,
  },
  howToVideoBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#F9FAFB",
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  howToVideoIcon: { fontSize: 24, color: "#6D28D9" },
  howToVideoText: { fontSize: 13, fontWeight: "600", color: "#4B5563" },

  /* Step 2 & 3 Verification Details */
  verificationTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#1F2937",
    marginBottom: 16,
  },
  verifiedRow: {
    flexDirection: "row",
    marginBottom: 12,
    alignItems: "flex-start",
  },
  verifiedLabel: {
    width: 110,
    fontSize: 13,
    fontWeight: "700",
    color: "#4B5563",
  },
  verifiedValue: {
    flex: 1,
    fontSize: 13,
    color: "#1F2937",
    fontWeight: "600",
    lineHeight: 18,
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
  ctmScoreBtn: {
    backgroundColor: "#2563EB",
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: "center",
    marginTop: 6,
  },
  ctmScoreBtnText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },

  /* Dropdown Selector */
  fieldLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 6,
    marginTop: 10,
  },
  dropdownSelector: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: "#FFFFFF",
  },
  dropdownSelectorText: {
    fontSize: 13,
    color: "#1F2937",
    fontWeight: "600",
  },
  dropdownArrow: {
    fontSize: 11,
    color: "#6B7280",
  },
  bankDropdownWrap: {
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    marginTop: 4,
    overflow: "hidden",
  },
  bankDropdownItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  bankDropdownText: {
    fontSize: 13,
    color: "#374151",
  },

  /* Counter styling */
  counterRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 16,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
  },
  counterLabel: {
    flex: 1,
    fontSize: 12,
    fontWeight: "700",
    color: "#374151",
  },
  counterControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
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
  counterBtnText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#4B5563",
  },
  counterVal: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1F2937",
  },

  /* Single Invoice toggles */
  invoiceToggleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
  },
  invoiceToggleLabel: {
    flex: 1,
    fontSize: 12,
    fontWeight: "700",
    color: "#374151",
  },
  invoiceToggleBtns: {
    flexDirection: "row",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 8,
    overflow: "hidden",
  },
  invoiceBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: "#F9FAFB",
  },
  invoiceBtnActive: {
    backgroundColor: "#2563EB",
  },
  invoiceBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#4B5563",
  },
  invoiceBtnTextActive: {
    color: "#FFFFFF",
  },

  /* Cheque rows grid/table layout */
  tableHeaderRow: {
    flexDirection: "row",
    backgroundColor: "#F9FAFB",
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: 8,
    marginTop: 14,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  tableCol: {
    fontSize: 10,
    fontWeight: "800",
    color: "#6B7280",
    textAlign: "center",
  },
  tableDataRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
    gap: 4,
  },
  tableColVal: {
    fontSize: 12,
    fontWeight: "700",
    color: "#4B5563",
  },
  tableInput: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 6,
    fontSize: 11,
    color: "#1F2937",
    backgroundColor: "#FFFFFF",
    textAlign: "center",
  },
  imageUploadCell: {
    backgroundColor: "#EDE9FE",
    borderWidth: 1,
    borderColor: "#C4B5FD",
    borderRadius: 6,
    paddingVertical: 6,
    justifyContent: "center",
    alignItems: "center",
  },
  uploadCellText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#6D28D9",
  },

  /* Pickup Address Section */
  subtext: {
    fontSize: 11,
    color: "#6B7280",
    marginTop: -8,
    marginBottom: 12,
  },
  addressCard: {
    flexDirection: "row",
    backgroundColor: "#F0FDF4",
    borderColor: "#4ADE80",
    borderWidth: 1.5,
    borderRadius: 10,
    padding: 12,
    gap: 10,
    alignItems: "flex-start",
  },
  radioChecked: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: "#166534",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 2,
  },
  radioInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#166534",
  },
  addressHeaderLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: "#166534",
    marginBottom: 4,
  },
  addressBody: {
    fontSize: 11,
    color: "#374151",
    lineHeight: 16,
  },

  /* Summary Panel at Bottom of Step 3 */
  summaryPanel: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 16,
    marginHorizontal: 14,
    marginTop: 14,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  summaryRowItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginVertical: 4,
  },
  summaryLabelText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#4B5563",
  },
  summaryValueText: {
    fontSize: 14,
    fontWeight: "900",
    color: "#1F2937",
  },
  divider: {
    height: 1,
    backgroundColor: "#E5E7EB",
    marginVertical: 10,
  },
  feeHeader: {
    fontSize: 12,
    fontWeight: "800",
    color: "#374151",
    marginBottom: 8,
  },
  feeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginVertical: 3,
  },
  feeLabel: {
    fontSize: 12,
    color: "#6B7280",
    fontWeight: "600",
  },
  feeVal: {
    fontSize: 12,
    color: "#374151",
    fontWeight: "700",
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginVertical: 4,
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: "800",
    color: "#1F2937",
  },
  totalVal: {
    fontSize: 16,
    fontWeight: "900",
    color: "#2563EB",
  },
  checkboxRow: {
    flexDirection: "row",
    gap: 8,
    marginVertical: 14,
    alignItems: "flex-start",
  },
  checkbox: {
    width: 18,
    height: 18,
    borderWidth: 1.5,
    borderColor: "#9CA3AF",
    borderRadius: 4,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 2,
  },
  checkboxChecked: {
    backgroundColor: "#2563EB",
    borderColor: "#2563EB",
  },
  checkboxTick: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "900",
  },
  checkboxLabel: {
    flex: 1,
    fontSize: 11,
    color: "#4B5563",
    lineHeight: 16,
  },
});
