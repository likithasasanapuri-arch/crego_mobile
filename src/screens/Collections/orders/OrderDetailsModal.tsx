import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
} from "react-native";
import InformationCard from "./InformationCard";
import { CancellationAndRefundStatus } from "./CancellationAndRefundStatus";
import { ChequeCollectionDetails } from "./ChequeCollectionDetails";

interface Props {
  visible: boolean;
  onClose: () => void;
  order: any; // full order object from the list API (includes rawData)
  cancelFeeAmount?: number;
  onEditPress?: (order: any) => void;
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

function formatDate(iso?: string) {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" });
}

function maskAccountNumber(accNo?: string) {
  if (!accNo) return "";
  return `***${accNo.slice(-4)}`;
}

export default function OrderDetailsModal({ visible, onClose, order, cancelFeeAmount, onEditPress }: Props) {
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

  const pickupAddress: string =
    raw.pickup_address || raw.warehouse_request?.address_attributes?.street_address || "Not available";

  const statusColors = getStatusColor(order.chequeStage || order.chequeStageLabel);
  const isCancelled = (order.chequeStage || "").toLowerCase() === "cancelled";

  const firstChequeWithBank = chequeItems.find((c) => c.bank_name);
  const depositBankLabel = firstChequeWithBank
    ? `${firstChequeWithBank.bank_name} ${maskAccountNumber(firstChequeWithBank.account_number)}`.trim()
    : "Not available";

  const originalPaidAmount = Number(raw.total_payable || 0);
  const hasFeeInfo = typeof cancelFeeAmount === "number";

  const openInvoice = () => {
    if (statusMeta.labelUrl) {
      Linking.openURL(statusMeta.labelUrl).catch(() => {});
    }
  };

  if (!visible) return null;

  return (
    <View style={styles.overlay}>
      <View style={styles.container}>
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

          <View style={styles.headerBtnGroup}>
            {onEditPress && (
              <TouchableOpacity onPress={() => onEditPress(order)} style={styles.editHeaderBtn}>
                <Text style={styles.editHeaderBtnText}>Edit</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>
        </View>

        {statusMeta.labelUrl && (
          <TouchableOpacity style={styles.invoiceBtn} onPress={openInvoice}>
            <Text style={styles.invoiceBtnText}>↓ Invoice</Text>
          </TouchableOpacity>
        )}

        <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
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

          {isCancelled && (
            <View style={styles.infoCard}>
              <CancellationAndRefundStatus
                detailData={{
                  cancellationContext: raw.cancellationContext,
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
                onContactSupport={() => {}}
              />
              {raw.cancellation_reason && !raw.cancellationContext && (
                <>
                  <Text style={styles.infoLabel}>Reason</Text>
                  <Text style={styles.infoValue}>{raw.cancellation_reason}</Text>
                </>
              )}
            </View>
          )}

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
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "#F3F4F6", zIndex: 100 },
  container: { flex: 1, backgroundColor: "#F3F4F6", paddingTop: 8 },

  headerRow: { flexDirection: "row", alignItems: "flex-start", paddingHorizontal: 16, paddingBottom: 10 },
  headerTopRow: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  orderTitle: { fontSize: 17, fontWeight: "800", color: "#111827" },
  sideTag: { backgroundColor: "#D1FAE5", paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12 },
  sideTagText: { fontSize: 11, fontWeight: "700", color: "#059669" },
  headerSubRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 6 },
  createdText: { fontSize: 12, color: "#6B7280" },
  statusPill: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12 },
  statusPillText: { fontSize: 11, fontWeight: "800" },

  headerBtnGroup: { flexDirection: "row", alignItems: "center", gap: 8 },
  editHeaderBtn: {
    paddingHorizontal: 14,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#EFF6FF",
    borderWidth: 1,
    borderColor: "#BFDBFE",
    alignItems: "center",
    justifyContent: "center",
  },
  editHeaderBtnText: { fontSize: 12.5, fontWeight: "800", color: "#1E3A8A" },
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

  infoCard: {
    backgroundColor: "#FFFFFF", borderRadius: 14, borderWidth: 1, borderColor: "#E5E7EB",
    padding: 16, marginBottom: 14,
  },
  infoLabel: { fontSize: 10, color: "#9CA3AF", fontWeight: "600", marginBottom: 2, marginTop: 8 },
  infoValue: { fontSize: 12.5, fontWeight: "700", color: "#1F2937" },
});