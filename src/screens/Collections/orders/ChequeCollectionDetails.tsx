import React from "react";
import { View, Text, StyleSheet } from "react-native";

interface ChequeRow {
  slNo: number;
  amount: string | number;
  depositDate?: string;
  invoiceNo?: string;
  chequeNumber?: string;
  ifscCode?: string;
  accountNumber?: string;
  bankName?: string;
  isDeposited?: boolean;
}

interface Props {
  orderType?: "receive" | "send";
  numCheques: number;
  chequeRows: ChequeRow[];
  receiverBankDisplay: string;
  pickupDateLabel: string;
  showChequeUploadColumns?: boolean;
}

function formatCurrency(value: string | number) {
  const num = Number(value || 0);
  return `₹${num.toLocaleString("en-IN")}`;
}

// dd-mm-yyyy display, matching the web table
function formatDateShort(dateStr?: string) {
  if (!dateStr) return "-";
  if (/^\d{2}-\d{2}-\d{4}$/.test(dateStr)) return dateStr;
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

function maskAccountNumber(accNo?: string) {
  if (!accNo) return "";
  return `***${accNo.slice(-4)}`;
}

export function ChequeCollectionDetails({
  orderType,
  numCheques,
  chequeRows,
  receiverBankDisplay,
  pickupDateLabel,
  showChequeUploadColumns = false,
}: Props) {
  const bankLabel = orderType === "receive" ? "Deposit Bank" : "Payee Bank A/C";

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Cheque Information</Text>

      {/* Meta grid: Bank + Pickup Date */}
      <View style={styles.metaGrid}>
        <View style={styles.metaField}>
          <Text style={styles.metaLabel}>{bankLabel}</Text>
          <View style={styles.metaValueBox}>
            <Text style={styles.metaValueText} numberOfLines={1}>
              {receiverBankDisplay || "Not available"}
            </Text>
          </View>
        </View>
        <View style={styles.metaField}>
          <Text style={styles.metaLabel}>Pickup Date</Text>
          <View style={styles.metaValueBox}>
            <Text style={styles.metaValueText}>{pickupDateLabel || "Not scheduled"}</Text>
          </View>
        </View>
      </View>

      {/* Number of cheques */}
      <View style={styles.numChequesRow}>
        <Text style={styles.numChequesLabel}>Number of Cheques Collected:</Text>
        <View style={styles.numChequesBox}>
          <Text style={styles.numChequesBoxText}>{String(numCheques).padStart(2, "0")}</Text>
        </View>
      </View>

      {/* Cheque table */}
      <View style={styles.table}>
        <View style={styles.tableHeaderRow}>
          <Text style={[styles.th, { width: 26 }]}>SI</Text>
          <Text style={[styles.th, { flex: 1 }]}>Amount</Text>
          <Text style={[styles.th, { flex: 1.2 }]}>Deposit Date</Text>
          <Text style={[styles.th, { flex: 1 }]}>Invoice No.</Text>
        </View>

        {chequeRows.map((row, idx) => (
          <View key={idx}>
            <View
              style={[
                styles.tableRow,
                showChequeUploadColumns && styles.tableRowNoBorder,
              ]}
            >
              <Text style={[styles.td, { width: 26 }]}>{row.slNo ?? idx + 1}</Text>
              <Text style={[styles.tdBold, { flex: 1 }]}>{formatCurrency(row.amount)}</Text>
              <Text style={[styles.td, { flex: 1.2 }]}>{formatDateShort(row.depositDate)}</Text>
              <Text style={[styles.td, { flex: 1 }]} numberOfLines={1}>
                {row.invoiceNo || "—"}
              </Text>
            </View>

            {/* Extra uploaded-cheque details (cheque number, IFSC, masked account) */}
            {showChequeUploadColumns &&
              (row.chequeNumber || row.ifscCode || row.accountNumber) && (
                <View
                  style={[
                    styles.subDetailsRow,
                    idx === chequeRows.length - 1 && { borderBottomWidth: 0 },
                  ]}
                >
                  {!!row.chequeNumber && (
                    <View style={styles.subDetailCol}>
                      <Text style={styles.subDetailLabel}>Cheque No.</Text>
                      <Text style={styles.subDetailValue}>{row.chequeNumber}</Text>
                    </View>
                  )}
                  {!!row.ifscCode && (
                    <View style={styles.subDetailCol}>
                      <Text style={styles.subDetailLabel}>IFSC</Text>
                      <Text style={styles.subDetailValue}>{row.ifscCode}</Text>
                    </View>
                  )}
                  {!!row.accountNumber && (
                    <View style={styles.subDetailCol}>
                      <Text style={styles.subDetailLabel}>A/C No.</Text>
                      <Text style={styles.subDetailValue}>
                        {maskAccountNumber(row.accountNumber)}
                      </Text>
                    </View>
                  )}
                  {row.isDeposited && (
                    <View style={styles.depositedPill}>
                      <Text style={styles.depositedPillText}>Deposited</Text>
                    </View>
                  )}
                </View>
              )}
          </View>
        ))}

        {chequeRows.length === 0 && (
          <View style={styles.emptyRow}>
            <Text style={styles.emptyRowText}>No cheque data available</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    padding: 16,
    marginBottom: 14,
  },
  cardTitle: { fontSize: 14, fontWeight: "800", color: "#111827", marginBottom: 12 },

  metaGrid: { flexDirection: "row", gap: 12, marginBottom: 14 },
  metaField: { flex: 1 },
  metaLabel: { fontSize: 10.5, color: "#9CA3AF", fontWeight: "600", marginBottom: 4 },
  metaValueBox: {
    backgroundColor: "#F9FAFB",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  metaValueText: { fontSize: 12.5, fontWeight: "700", color: "#1F2937" },

  numChequesRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  numChequesLabel: { fontSize: 12.5, fontWeight: "600", color: "#374151", flex: 1, marginRight: 8 },
  numChequesBox: {
    backgroundColor: "#EFF6FF",
    borderWidth: 1,
    borderColor: "#BFDBFE",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  numChequesBoxText: { fontSize: 13, fontWeight: "800", color: "#1E3A8A" },

  table: { borderRadius: 8, overflow: "hidden" },
  tableHeaderRow: {
    flexDirection: "row",
    backgroundColor: "#F3F4F6",
    paddingVertical: 8,
    paddingHorizontal: 8,
  },
  th: { fontSize: 10.5, fontWeight: "700", color: "#6B7280" },

  tableRow: {
    flexDirection: "row",
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  tableRowNoBorder: { borderBottomWidth: 0 },
  td: { fontSize: 11.5, color: "#374151", fontWeight: "600" },
  tdBold: { fontSize: 11.5, color: "#111827", fontWeight: "800" },

  subDetailsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16,
    paddingHorizontal: 8,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  subDetailCol: {},
  subDetailLabel: { fontSize: 9.5, color: "#9CA3AF", fontWeight: "600", marginBottom: 1 },
  subDetailValue: { fontSize: 11, fontWeight: "700", color: "#1F2937" },
  depositedPill: {
    backgroundColor: "#D1FAE5",
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
    alignSelf: "flex-start",
  },
  depositedPillText: { fontSize: 10, fontWeight: "800", color: "#059669" },

  emptyRow: { paddingVertical: 20, alignItems: "center" },
  emptyRowText: { fontSize: 12, color: "#9CA3AF", fontWeight: "600" },
});