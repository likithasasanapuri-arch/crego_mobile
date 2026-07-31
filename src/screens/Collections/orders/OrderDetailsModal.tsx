import React, { useEffect, useMemo, useState } from "react";
import {
  Modal,
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
  TextInput,
  ActivityIndicator,
  Alert,
} from "react-native";
import { axiosClient } from "../../../api/axios";
import InformationCard from "./InformationCard";
import { CancellationAndRefundStatus } from "./CancellationAndRefundStatus";
import { ChequeCollectionDetails } from "./ChequeCollectionDetails";

interface Props {
  visible: boolean;
  onClose: () => void;
  order: any; // full order object from the list API (includes rawData)
  cancelFeeAmount?: number; // optional — pass your app's cancellation fee if you have a fees config/hook
}

interface Props {
  initialMode?: "view" | "edit";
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

function getStatusColor(status: string) {
  switch ((status || "").toLowerCase().replace(/\s+/g, "_")) {
    case "cancelled":
      return { bg: "#FEE2E2", text: "#DC2626" };
    case "delivered":
      return { bg: "#EDE9FE", text: "#7C3AED" };
    case "scheduled":
      return { bg: "#E0E7FF", text: "#4F46E5" };
    default:
      return { bg: "#F3F4F6", text: "#374151" };
  }
}

function formatCurrency(value: number | string) {
  const num = Number(value || 0);
  return `₹${num.toLocaleString("en-IN")}`;
}

function formatCurrency2(value: number | string) {
  const num = Number(value || 0);
  return `₹${num.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatDate(iso?: string) {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" });
}

// dd-mm-yyyy, matching the web table (e.g. "11-07-2026")
function formatDateShort(dateStr?: string) {
  if (!dateStr) return "-";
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

function getEditValidationError(rows: EditableChequeRow[], pickupDate: string, pickupAddress: string, isGive: boolean) {
  if (!pickupDate.trim()) return "Pickup date is required.";
  if (!isDateInput(pickupDate)) return "Pickup date must use YYYY-MM-DD format.";
  if (!pickupAddress.trim()) return "Pickup address is required.";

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

export default function OrderDetailsModal({ visible, onClose, order, cancelFeeAmount, initialMode = "view", onSaved }: Props) {
  if (!order) return null;

  const raw = order.rawData || {};
  const payee = raw.payeeData || raw.payee_data || {};
  const account = raw.CregoAccount || {};
  const individual = account.IndividualProfile || {};
  const business = account.BusinessProfile || {};
  const phoneAccount = account.PhoneAccount || {};
  const statusMeta = raw.statusMeta || {};
  const isCollect = raw.payment_type === "collect";
  const chequeItems: any[] = Array.isArray(raw.ChequeItems) ? raw.ChequeItems : [];

  // Self side (the logged-in account that owns this order)
  const selfName = business?.legal_name || business?.trade_name || individual?.full_name || "You";
  const selfCregoId = account.crego_id || "-";
  const selfPhone = phoneAccount.phone_number || "-";
  const selfAadhaar = individual?.adhaar_no
    ? `${"*".repeat(Math.max(0, individual.adhaar_no.length - 3))}${individual.adhaar_no.slice(-3)}`
    : null;

  // Counterparty side (the payee / other business)
  const counterpartyLegalName = payee.legalName || payee.ownerName || "-";
  const counterpartyTradeName = payee.tradeName || payee.businessName || "-";
  const counterpartyGstin = payee.gstin || "Not available";
  const counterpartyPhone = payee.mobileNumber || "-";
  const counterpartyCregoId = payee.cregoId || "-";

  // Map to Giver / Collector based on payment_type
  const giver = isCollect
    ? { legalName: counterpartyLegalName, tradeName: counterpartyTradeName, gstin: counterpartyGstin, phone: counterpartyPhone, cregoId: counterpartyCregoId }
    : { legalName: selfName, tradeName: selfName, gstin: null, phone: selfPhone, cregoId: selfCregoId };

  const collector = isCollect
    ? { name: selfName, phone: selfPhone, aadhaar: selfAadhaar, cregoId: selfCregoId }
    : { name: counterpartyLegalName, phone: counterpartyPhone, aadhaar: null, cregoId: counterpartyCregoId };

  const pickupAddress: string =
    raw.pickup_address || raw.warehouse_request?.address_attributes?.street_address || "Not available";
  const pickupState = raw.warehouse_request?.address_attributes?.state || "-";
  const pickupPincode = raw.warehouse_request?.address_attributes?.zip || "-";

  const statusColors = getStatusColor(order.chequeStage || order.chequeStageLabel);
  const isCancelled = (order.chequeStage || "").toLowerCase() === "cancelled";

  // Cheque Information — deposit bank display
  const firstChequeWithBank = chequeItems.find((c) => c.bank_name);
  const depositBankLabel = firstChequeWithBank
    ? `${firstChequeWithBank.bank_name} ${maskAccountNumber(firstChequeWithBank.account_number)}`.trim()
    : "Not available";

  // Refund breakdown
  const originalPaidAmount = Number(raw.total_payable || 0);
  const hasFeeInfo = typeof cancelFeeAmount === "number";
  const refundedAmount = hasFeeInfo
    ? Math.max(0, originalPaidAmount - (cancelFeeAmount as number))
    : undefined;
  const isRefundProcessed = raw.refund_status === "processed";

  const openInMaps = () => {
    const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(pickupAddress)}`;
    Linking.openURL(url).catch(() => {});
  };

  const openInvoice = () => {
    if (statusMeta.labelUrl) {
      Linking.openURL(statusMeta.labelUrl).catch(() => {});
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <View style={styles.headerTopRow}>
              <Text style={styles.orderTitle}>Order #{order.orderNum || order.orderId}</Text>
              <View style={styles.sideTag}>
                <Text style={styles.sideTagText}>
                  {order.orderType === "receive" ? "Receivables" : "Payables"}
                </Text>
              </View>
            </View>
            <View style={styles.headerSubRow}>
              <Text style={styles.createdText}>Created on {formatDate(order.createdAt)}</Text>
              <View style={[styles.statusPill, { backgroundColor: statusColors.bg }]}>
                <Text style={[styles.statusPillText, { color: statusColors.text }]}>
                  {order.chequeStageLabel || order.chequeStage || "-"}
                </Text>
              </View>
            </View>
          </View>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Text style={styles.closeBtnText}>✕</Text>
          </TouchableOpacity>
        </View>

        {statusMeta.labelUrl && (
          <TouchableOpacity style={styles.invoiceBtn} onPress={openInvoice}>
            <Text style={styles.invoiceBtnText}>↓ Invoice</Text>
          </TouchableOpacity>
        )}

        <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
          {/* Stat cards */}
          <View style={styles.statGrid}>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Total Payable Amount</Text>
              <Text style={styles.statValue}>{order.totalAmount || formatCurrency(raw.total_amount)}</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Total Cheques</Text>
              <Text style={styles.statValue}>{String(order.numCheques ?? "-").padStart(2, "0")}</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Pickup Date</Text>
              <Text style={styles.statValue}>{raw.pickup_date || "-"}</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Deposit Dates</Text>
              <Text style={styles.statValue}>{order.depositDate || "-"}</Text>
            </View>
          </View>

         <InformationCard
             showPayablesPartyCards={true}
             collectorInfoName={collector.name}
             giverInfoName={giver.legalName}
             gstinValue={giver.gstin || "Not available"}
             giverInfoAddress={pickupAddress}
             totalAmount={order.totalAmount || formatCurrency(raw.total_amount)}
             numCheques={order.numCheques ?? chequeItems.length ?? 0}
             depositDatesText={order.depositDate || "-"}
             pickupDate={raw.pickup_date}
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

          {/* Refund status (cancelled orders only) */}
         {isCancelled && (
  <View style={styles.infoCard}>
    <CancellationAndRefundStatus
      detailData={{
        cancellationContext: raw.cancellationContext, // often undefined in your API — see note below
        payment_status: raw.payment_status,
        refund_status: raw.refund_status,
        createdAt: raw.createdAt,
      }}
      userPaidForOrder={
        isCollect ? order.orderType === "receive" : order.orderType === "send"
      }
      cancelledOrderWalletRefundAmount={
        hasFeeInfo ? Math.max(0, originalPaidAmount - (cancelFeeAmount as number)) : 0
      }
      billTotalAmount={originalPaidAmount}
      cancellationFeeAmount={cancelFeeAmount ?? 0}
      onContactSupport={() => {
        // wire up to your support flow, e.g. Linking.openURL('mailto:support@crego.in')
      }}
    />
    {raw.cancellation_reason && !raw.cancellationContext && (
      <>
        <Text style={styles.infoLabel}>Reason</Text>
        <Text style={styles.infoValue}>{raw.cancellation_reason}</Text>
      </>
    )}
  </View>
)}

          {/* Cheque Information */}
         <ChequeCollectionDetails
  orderType={order.orderType}
  numCheques={order.numCheques ?? chequeItems.length}
  receiverBankDisplay={depositBankLabel}
  pickupDateLabel={raw.pickup_date || "Not scheduled"}
  showChequeUploadColumns={chequeItems.some((c: any) => c.front_image_url || c.cheque_number)}
  chequeRows={chequeItems.map((item: any, idx: number) => ({
    slNo: idx + 1,
    amount: item.amount,
    depositDate: item.deposit_date,
    invoiceNo: item.invoice_no,
    chequeNumber: item.cheque_number,
    ifscCode: item.ifsc_code,
    accountNumber: item.account_number,
    bankName: item.bank_name,
    isDeposited: item.is_deposited,
  }))}
/>

          <View style={{ height: 40 }} />
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F3F4F6", paddingTop: 50 },

  headerRow: { flexDirection: "row", alignItems: "flex-start", paddingHorizontal: 16, paddingBottom: 10 },
  headerTopRow: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  orderTitle: { fontSize: 17, fontWeight: "800", color: "#111827" },
  sideTag: { backgroundColor: "#D1FAE5", paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12 },
  sideTagText: { fontSize: 11, fontWeight: "700", color: "#059669" },
  headerSubRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 6 },
  createdText: { fontSize: 12, color: "#6B7280" },
  statusPill: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12 },
  statusPillText: { fontSize: 11, fontWeight: "800" },
  closeBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: "#E5E7EB", alignItems: "center", justifyContent: "center" },
  closeBtnText: { fontSize: 15, color: "#374151", fontWeight: "700" },

  invoiceBtn: {
    marginHorizontal: 16, marginBottom: 10, alignSelf: "flex-start",
    borderWidth: 1, borderColor: "#A7F3D0", backgroundColor: "#ECFDF5",
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8,
  },
  invoiceBtnText: { color: "#059669", fontWeight: "700", fontSize: 12.5 },

  scroll: { flex: 1, paddingHorizontal: 16 },

  statGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 16 },
  statCard: {
    flexBasis: "47%", backgroundColor: "#FFFFFF", borderRadius: 12, borderWidth: 1,
    borderColor: "#E5E7EB", padding: 12,
  },
  statLabel: { fontSize: 10.5, color: "#9CA3AF", fontWeight: "600", marginBottom: 4 },
  statValue: { fontSize: 15, fontWeight: "800", color: "#111827" },

  // Side-by-side Giver / Collector row
  partyRow: { flexDirection: "row", gap: 10, marginBottom: 14, alignItems: "stretch" },
  partyCard: { flex: 1, marginBottom: 0, padding: 12 },

  infoCard: {
    backgroundColor: "#FFFFFF", borderRadius: 14, borderWidth: 1, borderColor: "#E5E7EB",
    padding: 16, marginBottom: 14,
  },
  infoCardTitle: { fontSize: 13, fontWeight: "800", color: "#111827", marginBottom: 10 },
  infoRow: { flexDirection: "row", gap: 20, marginBottom: 10 },
  infoCol: { flex: 1 },
  infoLabel: { fontSize: 10, color: "#9CA3AF", fontWeight: "600", marginBottom: 2, marginTop: 8 },
  infoValue: { fontSize: 12.5, fontWeight: "700", color: "#1F2937" },
  infoValueGreen: { fontSize: 12.5, fontWeight: "800", color: "#059669" },

  mapsBtn: {
    marginTop: 4, borderWidth: 1, borderColor: "#BFDBFE", backgroundColor: "#EFF6FF",
    borderRadius: 8, paddingVertical: 9, alignItems: "center",
  },
  mapsBtnText: { color: "#1E3A8A", fontWeight: "700", fontSize: 12.5 },

  // Refund breakdown
  refundBanner: {
    flexDirection: "row", alignItems: "flex-start", gap: 8, marginBottom: 12,
  },
  refundBannerCheck: {
    width: 18, height: 18, borderRadius: 9, backgroundColor: "#D1FAE5",
    color: "#059669", textAlign: "center", fontSize: 12, fontWeight: "800", lineHeight: 18,
  },
  refundBannerText: { flex: 1, fontSize: 12, color: "#374151", fontWeight: "600" },
  refundBox: {
    backgroundColor: "#ECFDF5", borderRadius: 10, borderWidth: 1, borderColor: "#A7F3D0",
    padding: 14,
  },
  refundRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  refundLabel: { fontSize: 12.5, color: "#065F46", fontWeight: "600" },
  refundValue: { fontSize: 12.5, color: "#065F46", fontWeight: "700" },
  refundLabelRed: { fontSize: 12.5, color: "#DC2626", fontWeight: "600" },
  refundValueRed: { fontSize: 12.5, color: "#DC2626", fontWeight: "700" },
  refundLabelBold: { fontSize: 13, color: "#065F46", fontWeight: "800" },
  refundDivider: { height: 1, backgroundColor: "#A7F3D0", marginBottom: 10 },
  refundPill: {
    backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#059669",
    borderRadius: 14, paddingHorizontal: 12, paddingVertical: 4,
  },
  refundPillText: { fontSize: 13, fontWeight: "800", color: "#059669" },

  // Cheque Information
  bankBox: {
    backgroundColor: "#F9FAFB", borderWidth: 1, borderColor: "#E5E7EB",
    borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8,
  },
  chequeCountRow: {
    flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4, marginBottom: 12,
  },
  chequeCountPill: {
    backgroundColor: "#EFF6FF", borderWidth: 1, borderColor: "#BFDBFE",
    borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2,
  },
  chequeCountPillText: { fontSize: 12, fontWeight: "800", color: "#1E3A8A" },

  chequeTableHeader: {
    flexDirection: "row", backgroundColor: "#F3F4F6", borderRadius: 8,
    paddingVertical: 8, paddingHorizontal: 8, marginBottom: 2,
  },
  chequeTh: { fontSize: 10.5, fontWeight: "700", color: "#6B7280" },
  chequeTableRow: {
    flexDirection: "row", paddingVertical: 10, paddingHorizontal: 8,
    borderBottomWidth: 1, borderBottomColor: "#F3F4F6",
  },
  chequeTd: { fontSize: 11.5, color: "#374151", fontWeight: "600" },
  chequeTdBold: { fontSize: 11.5, color: "#111827", fontWeight: "800" },
});
