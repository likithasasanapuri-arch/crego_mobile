import React, { useState, useEffect } from "react";
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  ScrollView,
  Platform,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { axiosClient } from "../../../api/axios";

interface ChequeRow {
  id?: string;
  slNo: number;
  depositDate: string;
  chequeAmt: string;
}

interface Props {
  visible: boolean;
  order: any | null;
  onClose: () => void;
  onSuccess: () => void;
}

const NOTE_CHIPS = [
  "Funds not yet received",
  "Customer requested extension",
  "Bank processing delay",
];

function formatDate(isoStr: string) {
  if (!isoStr || isoStr === "-") return "-";
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return isoStr;
  return `${String(d.getDate()).padStart(2, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${d.getFullYear()}`;
}

function getMinDate() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d;
}

function getMinDepositDate(pickupDateStr: string) {
  if (!pickupDateStr) {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d;
  }
  const pickup = new Date(pickupDateStr);
  if (Number.isNaN(pickup.getTime())) {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d;
  }
  const min = new Date(pickup);
  min.setDate(min.getDate() + 7);
  return min;
}

export default function DateRequestModal({ visible, order, onClose, onSuccess }: Props) {
  const rawData = order?.raw?.rawData || order?.raw || {};
  const orderId = String(
    rawData.id || rawData.orderId || order?.id || ""
  );
  const currentPickupDateStr: string = rawData.pickup_date || order?.pickupDate || "";
  const chequeItems: any[] = Array.isArray(rawData.ChequeItems) ? rawData.ChequeItems : [];

  const buildRows = (): ChequeRow[] => {
    if (chequeItems.length > 0) {
      return chequeItems.map((item: any, i: number) => ({
        id: item.id,
        slNo: item.sl_no ?? i + 1,
        depositDate: item.deposit_date ? String(item.deposit_date).slice(0, 10) : "",
        chequeAmt: String(item.amount ?? item.cheque_amount ?? 0),
      }));
    }
    return [
      {
        slNo: 1,
        depositDate: order?.depositDate && order.depositDate !== "-" ? String(order.depositDate).slice(0, 10) : "",
        chequeAmt: "0",
      },
    ];
  };

  const [chequeRows] = useState<ChequeRow[]>(buildRows);
  const [requestedPickupDate, setRequestedPickupDate] = useState("");
  const [requestedAmounts, setRequestedAmounts] = useState<Record<number, string>>({});
  const [requestedDates, setRequestedDates] = useState<Record<number, string>>({});
  const [note, setNote] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);

  // Active date picker
  const [activePicker, setActivePicker] = useState<{ type: "pickup" | "deposit"; index: number } | null>(null);
  const [tempDate, setTempDate] = useState<Date>(new Date());

  useEffect(() => {
    if (visible) {
      const init: Record<number, string> = {};
      buildRows().forEach((row, i) => {
        init[i] = row.depositDate || "";
      });
      setRequestedDates(init);
      setRequestedAmounts({});
      setRequestedPickupDate("");
      setNote("");
      setErrorMsg("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const openPickerFor = (type: "pickup" | "deposit", index: number, currentValue: string) => {
    const parsed = currentValue ? new Date(currentValue) : new Date();
    setTempDate(Number.isNaN(parsed.getTime()) ? new Date() : parsed);
    setActivePicker({ type, index });
  };

  const handlePickerChange = (_: any, selectedDate?: Date) => {
    if (Platform.OS === "android") setActivePicker(null);
    if (!selectedDate || !activePicker) return;
    const iso = selectedDate.toISOString().split("T")[0];
    if (activePicker.type === "pickup") {
      setRequestedPickupDate(iso);
    } else {
      setRequestedDates((prev) => ({ ...prev, [activePicker.index]: iso }));
    }
  };

  const handleSubmit = async () => {
    if (!orderId) return;

    const changedDates = chequeRows
      .map((row, i) => ({
        chequeItemId: row.id,
        slNo: row.slNo,
        currentDate: row.depositDate,
        requestedDate: requestedDates[i] || "",
        currentAmount: row.chequeAmt,
        requestedAmount: requestedAmounts[i] || "",
      }))
      .filter(
        (item) =>
          (item.requestedDate && item.requestedDate !== item.currentDate) ||
          (item.requestedAmount && item.requestedAmount !== item.currentAmount)
      );

    const pickupDateChanged = requestedPickupDate && requestedPickupDate !== currentPickupDateStr;

    if (!changedDates.length && !pickupDateChanged) {
      setErrorMsg("Change at least one pickup date, cheque amount, or deposit date before sending the request.");
      return;
    }

    // 7-day validation
    const pickupDateToUse = requestedPickupDate || currentPickupDateStr;
    if (pickupDateToUse) {
      const pickup = new Date(pickupDateToUse);
      const minDeposit = new Date(pickup);
      minDeposit.setDate(minDeposit.getDate() + 7);

      const violating: number[] = [];
      chequeRows.forEach((row, i) => {
        const depStr = requestedDates[i] || row.depositDate;
        if (!depStr || depStr === "-") return;
        const dep = new Date(depStr);
        if (!Number.isNaN(dep.getTime()) && dep < minDeposit) {
          violating.push(row.slNo);
        }
      });

      if (violating.length > 0) {
        const label = violating.length === 1 ? `Cheque #${violating[0]}` : `Cheques ${violating.map((n) => `#${n}`).join(", ")}`;
        setErrorMsg(`Deposit date for ${label} must be at least 7 days after the pickup date (${formatDate(pickupDateToUse)}).`);
        return;
      }
    }

    setLoading(true);
    setErrorMsg("");
    try {
      const response = await axiosClient.post(`/orders/${orderId}/request-date-change`, {
        requestedDates: changedDates,
        requestedPickupDate: pickupDateChanged ? requestedPickupDate : undefined,
        note: note.trim(),
      });
      if (response.data?.success) {
        onSuccess();
      } else {
        throw new Error(response.data?.message || "Failed to send date change request.");
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Request Date Change</Text>
            <TouchableOpacity onPress={onClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Text style={styles.closeBtn}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
            <Text style={styles.instruction}>
              Choose the pickup date, cheque amounts, and deposit dates you want to request. The other party can review and edit the order accordingly.
            </Text>

            {/* Pickup Date */}
            <Text style={styles.fieldLabel}>
              Pickup Date (current: {currentPickupDateStr ? formatDate(currentPickupDateStr) : "Not set"})
            </Text>
            <TouchableOpacity
              style={styles.dateInput}
              onPress={() => openPickerFor("pickup", 0, requestedPickupDate || currentPickupDateStr)}
            >
              <Text style={requestedPickupDate ? styles.dateInputValue : styles.dateInputPlaceholder}>
                {requestedPickupDate ? formatDate(requestedPickupDate) : "DD-MM-YYYY"}
              </Text>
              <Text style={styles.calIcon}>📅</Text>
            </TouchableOpacity>

            {/* Cheque Table */}
            <View style={styles.table}>
              {/* Table Header */}
              <View style={[styles.tableRow, styles.tableHeader]}>
                <Text style={[styles.th, { flex: 0.6 }]}>#</Text>
                <Text style={[styles.th, { flex: 1.8 }]}>Current Amount</Text>
                <Text style={[styles.th, { flex: 2 }]}>New Amount (₹)</Text>
                <Text style={[styles.th, { flex: 2 }]}>Cur. Deposit</Text>
                <Text style={[styles.th, { flex: 2.2 }]}>New Deposit</Text>
              </View>

              {/* Rows */}
              {chequeRows.map((row, i) => (
                <View
                  key={row.id ?? i}
                  style={[styles.tableRow, i > 0 && styles.tableRowBorder]}
                >
                  <Text style={[styles.td, { flex: 0.6, color: "#6B7280" }]}>
                    {String(row.slNo).padStart(2, "0")}
                  </Text>
                  <Text style={[styles.td, { flex: 1.8 }]}>
                    ₹{Number(row.chequeAmt).toLocaleString("en-IN")}
                  </Text>
                  <View style={{ flex: 2 }}>
                    <TextInput
                      style={styles.amountInput}
                      value={requestedAmounts[i] ? Number(requestedAmounts[i]).toLocaleString("en-IN") : ""}
                      placeholder="Enter amount"
                      placeholderTextColor="#9CA3AF"
                      keyboardType="numeric"
                      onChangeText={(text) => {
                        const raw = text.replace(/,/g, "").replace(/\D/g, "");
                        setRequestedAmounts((prev) => ({ ...prev, [i]: raw }));
                      }}
                    />
                  </View>
                  <Text style={[styles.td, { flex: 2 }]}>
                    {row.depositDate ? formatDate(row.depositDate) : "-"}
                  </Text>
                  <TouchableOpacity
                    style={[styles.dateInput, { flex: 2.2, marginBottom: 0, paddingVertical: 6 }]}
                    onPress={() => openPickerFor("deposit", i, requestedDates[i] || row.depositDate)}
                  >
                    <Text style={requestedDates[i] ? styles.dateInputValue : styles.dateInputPlaceholder} numberOfLines={1}>
                      {requestedDates[i] ? formatDate(requestedDates[i]) : "Pick date"}
                    </Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>

            {/* Note Section */}
            <Text style={styles.fieldLabel}>Note (optional)</Text>
            <View style={styles.chipRow}>
              {NOTE_CHIPS.map((chip) => (
                <TouchableOpacity
                  key={chip}
                  style={[styles.chip, note === chip && styles.chipActive]}
                  onPress={() => setNote((prev) => (prev === chip ? "" : chip))}
                >
                  {note === chip && <Text style={styles.chipCheck}>✓ </Text>}
                  <Text style={[styles.chipText, note === chip && styles.chipTextActive]}>{chip}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TextInput
              style={styles.textArea}
              value={note}
              onChangeText={setNote}
              multiline
              numberOfLines={3}
              placeholder="Add a reason or preferred timing"
              placeholderTextColor="#9CA3AF"
              textAlignVertical="top"
            />

            {/* Error */}
            {!!errorMsg && <Text style={styles.errorText}>{errorMsg}</Text>}

            {/* Submit */}
            <TouchableOpacity
              style={[styles.submitBtn, loading && styles.submitBtnDisabled]}
              onPress={handleSubmit}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator color="#FFF" size="small" />
              ) : (
                <Text style={styles.submitBtnText}>Send Request</Text>
              )}
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>

      {/* Native Date Picker */}
      {activePicker && (
        <DateTimePicker
          value={tempDate}
          mode="date"
          display={Platform.OS === "ios" ? "spinner" : "default"}
          minimumDate={activePicker.type === "pickup" ? getMinDate() : getMinDepositDate(requestedPickupDate || currentPickupDateStr)}
          onChange={handlePickerChange}
        />
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "center",
    padding: 16,
  },
  container: {
    backgroundColor: "#FFF",
    borderRadius: 14,
    maxHeight: "90%",
    overflow: "hidden",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  title: {
    fontSize: 17,
    fontWeight: "700",
    color: "#111827",
  },
  closeBtn: {
    fontSize: 18,
    color: "#6B7280",
  },
  body: {
    padding: 20,
    paddingBottom: 30,
  },
  instruction: {
    fontSize: 13,
    color: "#4B5563",
    marginBottom: 16,
    lineHeight: 19,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 8,
    marginTop: 4,
  },
  dateInput: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 16,
  },
  dateInputValue: { fontSize: 13, color: "#1F2937" },
  dateInputPlaceholder: { fontSize: 13, color: "#9CA3AF" },
  calIcon: { fontSize: 14 },

  // Table
  table: {
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 8,
    overflow: "hidden",
    marginBottom: 16,
  },
  tableHeader: {
    backgroundColor: "#F9FAFB",
  },
  tableRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 9,
    paddingHorizontal: 8,
  },
  tableRowBorder: {
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
  },
  th: {
    fontSize: 10,
    fontWeight: "600",
    color: "#6B7280",
    textTransform: "uppercase",
  },
  td: {
    fontSize: 11,
    color: "#374151",
    fontWeight: "500",
  },
  amountInput: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 6,
    paddingVertical: 5,
    paddingHorizontal: 6,
    fontSize: 11,
    color: "#1F2937",
    marginRight: 4,
  },

  // Note
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 10,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    backgroundColor: "#F9FAFB",
  },
  chipActive: {
    borderColor: "#2563EB",
    backgroundColor: "#EFF6FF",
  },
  chipText: {
    fontSize: 12,
    color: "#6B7280",
  },
  chipTextActive: {
    color: "#2563EB",
    fontWeight: "500",
  },
  chipCheck: {
    fontSize: 12,
    color: "#2563EB",
    fontWeight: "600",
  },
  textArea: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 8,
    padding: 12,
    fontSize: 13,
    color: "#1F2937",
    minHeight: 80,
    marginBottom: 12,
  },
  errorText: {
    fontSize: 12,
    color: "#DC2626",
    marginBottom: 10,
    lineHeight: 17,
  },
  submitBtn: {
    backgroundColor: "#2563EB",
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 4,
  },
  submitBtnDisabled: {
    opacity: 0.65,
  },
  submitBtnText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#FFF",
  },
});
