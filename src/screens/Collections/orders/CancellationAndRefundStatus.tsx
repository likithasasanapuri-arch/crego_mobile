import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";

interface CancellationContext {
  type?: "auto_timeout" | string;
  message?: string;
  reason?: string;
  hoursElapsed?: number;
}

interface DetailData {
  cancellationContext?: CancellationContext;
  payment_status?: string;
  refund_status?: "processed" | "failed" | "pending" | string;
  createdAt?: string;
}

interface Props {
  detailData: DetailData;
  userPaidForOrder: boolean;
  cancelledOrderWalletRefundAmount: number;
  billTotalAmount: number;
  cancellationFeeAmount: number;
  onContactSupport?: () => void;
}

function formatINR(value: number, decimals = 0) {
  return `₹ ${Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

function formatDateTime(iso?: string) {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) +
    ", " +
    d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}

export function CancellationAndRefundStatus({
  detailData,
  userPaidForOrder,
  cancelledOrderWalletRefundAmount,
  billTotalAmount,
  cancellationFeeAmount,
  onContactSupport,
}: Props) {
  const context = detailData?.cancellationContext;
  const isAutoTimeout = context?.type === "auto_timeout";
  const paymentNotCompleted = detailData?.payment_status !== "completed";

  return (
    <View>
      {/* Cancellation reason banner — shown whenever payment wasn't completed and we have context */}
      {context && paymentNotCompleted && (
        <View
          style={[
            styles.banner,
            isAutoTimeout ? styles.bannerWarning : styles.bannerDanger,
          ]}
        >
          <Text style={styles.bannerIcon}>{isAutoTimeout ? "⏱️" : "⚠️"}</Text>
          <View style={{ flex: 1 }}>
            <Text style={[styles.bannerTitle, { color: isAutoTimeout ? "#92400e" : "#7c2d12" }]}>
              {isAutoTimeout ? "Order Auto-Cancelled (24-Hour Timeout)" : "Order Cancelled"}
            </Text>
            <Text style={[styles.bannerText, { color: isAutoTimeout ? "#b45309" : "#9a3412" }]}>
              {context.message || context.reason}
              {paymentNotCompleted &&
                " Since the payment was never completed, no transaction or refund took place."}
            </Text>
            {isAutoTimeout && (
              <Text style={styles.bannerFootnote}>
                This order was created on {formatDateTime(detailData.createdAt)} and was cancelled{" "}
                {context.hoursElapsed === 0 ? "less than an hour" : `${context.hoursElapsed}+ hours`} later
                for non-acceptance.
              </Text>
            )}
          </View>
        </View>
      )}

      {/* Payment completed → show refund status */}
      {detailData?.payment_status === "completed" ? (
        userPaidForOrder && (
          <RefundBreakdown
            refundStatus={detailData?.refund_status || "pending"}
            cancelledOrderWalletRefundAmount={cancelledOrderWalletRefundAmount}
            billTotalAmount={billTotalAmount}
            cancellationFeeAmount={cancellationFeeAmount}
            onContactSupport={onContactSupport}
          />
        )
      ) : !context ? (
        /* No cancellation context and payment not completed */
        <View style={styles.headerRow}>
          <View style={[styles.iconCircle, { backgroundColor: "#f1f5f9" }]}>
            <Text style={{ fontSize: 15 }}>ℹ️</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>Order Cancelled (No Payment Completed)</Text>
            <Text style={styles.headerSubtitle}>
              This order has expired and been automatically cancelled. Since the payment was never
              completed, no transaction or refund took place.
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

function RefundBreakdown({
  refundStatus,
  cancelledOrderWalletRefundAmount,
  billTotalAmount,
  cancellationFeeAmount,
  onContactSupport,
}: {
  refundStatus: string;
  cancelledOrderWalletRefundAmount: number;
  billTotalAmount: number;
  cancellationFeeAmount: number;
  onContactSupport?: () => void;
}) {
  if (refundStatus === "processed") {
    return (
      <>
        <View style={styles.headerRow}>
          <View style={[styles.iconCircle, { backgroundColor: "#dcfce7" }]}>
            <Text style={{ fontSize: 15, color: "#15803d" }}>✓</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.headerTitle, { color: "#15803d" }]}>Refund Completed</Text>
            <Text style={styles.headerSubtitle}>
              The refund amount of {formatINR(cancelledOrderWalletRefundAmount)} has been successfully
              credited to your wallet.
            </Text>
          </View>
        </View>

        <View style={[styles.breakdownBox, { backgroundColor: "#f0fdf4", borderColor: "#bbf7d0" }]}>
          <BreakdownRow label="Original Paid Amount:" value={formatINR(billTotalAmount, 2)} valueColor="#166534" />
          <BreakdownRow
            label="Cancellation Fee:"
            value={`- ${formatINR(cancellationFeeAmount, 2)}`}
            valueColor="#b91c1c"
          />
          <View style={[styles.divider, { backgroundColor: "#bbf7d0" }]} />
          <View style={styles.totalRow}>
            <Text style={[styles.totalLabel, { color: "#166534" }]}>Refunded Amount:</Text>
            <View style={[styles.totalPill, { backgroundColor: "#f0fdf4", borderColor: "#bbf7d0" }]}>
              <Text style={[styles.totalPillText, { color: "#15803d" }]}>
                {formatINR(cancelledOrderWalletRefundAmount, 2)}
              </Text>
            </View>
          </View>
        </View>
      </>
    );
  }

  if (refundStatus === "failed") {
    return (
      <>
        <View style={styles.headerRow}>
          <View style={[styles.iconCircle, { backgroundColor: "#fee2e2" }]}>
            <Text style={{ fontSize: 15, color: "#dc2626" }}>✕</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.headerTitle, { color: "#dc2626" }]}>Refund Failed</Text>
          </View>
        </View>

        <View style={[styles.breakdownBox, { backgroundColor: "#fef2f2", borderColor: "#fecaca" }]}>
          <BreakdownRow
            label="Amount to be Refunded:"
            value={formatINR(cancelledOrderWalletRefundAmount, 2)}
            labelColor="#7c2d12"
            valueColor="#7c2d12"
          />
          <TouchableOpacity style={styles.supportBtn} onPress={onContactSupport}>
            <Text style={styles.supportBtnText}>Contact Support</Text>
          </TouchableOpacity>
        </View>
      </>
    );
  }

  // pending / under processing
  return (
    <>
      <View style={styles.headerRow}>
        <View style={[styles.iconCircle, { backgroundColor: "#fef3c7" }]}>
          <Text style={{ fontSize: 15, color: "#f97316" }}>⏳</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Refund Under Processing</Text>
          <Text style={styles.headerSubtitle}>
            Your refund request has been initiated successfully. The refund amount of{" "}
            {formatINR(cancelledOrderWalletRefundAmount)} will be credited to your wallet within 7
            business days.
          </Text>
        </View>
      </View>

      <View style={[styles.breakdownBox, { backgroundColor: "#FFFFFF", borderColor: "#f1f5f9" }]}>
        <BreakdownRow label="Original Paid Amount:" value={formatINR(billTotalAmount, 2)} valueColor="#334155" />
        <BreakdownRow
          label="Cancellation Fee:"
          value={`- ${formatINR(cancellationFeeAmount, 2)}`}
          valueColor="#ef4444"
        />
        <View style={[styles.divider, { backgroundColor: "#f1f5f9" }]} />
        <View style={styles.totalRow}>
          <Text style={[styles.totalLabel, { color: "#0f172a" }]}>Amount to be Credited:</Text>
          <View style={[styles.totalPill, { backgroundColor: "#fff7ed", borderColor: "#fed7aa" }]}>
            <Text style={{ fontSize: 11 }}>⏱ </Text>
            <Text style={[styles.totalPillText, { color: "#f97316" }]}>
              {formatINR(cancelledOrderWalletRefundAmount, 2)}
            </Text>
          </View>
        </View>
      </View>
    </>
  );
}

function BreakdownRow({
  label,
  value,
  labelColor = "#64748b",
  valueColor = "#334155",
}: {
  label: string;
  value: string;
  labelColor?: string;
  valueColor?: string;
}) {
  return (
    <View style={styles.breakdownRow}>
      <Text style={[styles.breakdownLabel, { color: labelColor }]}>{label}</Text>
      <Text style={[styles.breakdownValue, { color: valueColor }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: "row",
    gap: 10,
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
  },
  bannerWarning: { backgroundColor: "#fffbeb", borderColor: "#fcd34d" },
  bannerDanger: { backgroundColor: "#fef2f2", borderColor: "#fca5a5" },
  bannerIcon: { fontSize: 16, marginTop: 1 },
  bannerTitle: { fontSize: 13, fontWeight: "700", marginBottom: 4 },
  bannerText: { fontSize: 11.5, lineHeight: 16 },
  bannerFootnote: { fontSize: 10.5, fontStyle: "italic", marginTop: 6, color: "#d97706" },

  headerRow: { flexDirection: "row", alignItems: "flex-start", gap: 10, marginBottom: 12 },
  iconCircle: { width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontSize: 14, fontWeight: "800", color: "#1e293b" },
  headerSubtitle: { fontSize: 11.5, color: "#64748b", marginTop: 2, lineHeight: 16 },

  breakdownBox: { borderRadius: 12, borderWidth: 1, padding: 14 },
  breakdownRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 10 },
  breakdownLabel: { fontSize: 12 },
  breakdownValue: { fontSize: 12, fontWeight: "700" },
  divider: { height: 1, marginBottom: 10 },

  totalRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  totalLabel: { fontSize: 12.5, fontWeight: "800" },
  totalPill: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  totalPillText: { fontSize: 13.5, fontWeight: "800" },

  supportBtn: {
    marginTop: 12,
    backgroundColor: "#dc2626",
    borderRadius: 6,
    paddingVertical: 10,
    alignItems: "center",
  },
  supportBtnText: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
});