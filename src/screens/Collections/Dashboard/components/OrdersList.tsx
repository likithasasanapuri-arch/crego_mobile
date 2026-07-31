import React, { useState, useMemo } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { DashboardDrawerMode, DashboardOrder, DashboardTab } from "../dashboard-types";
import { formatCregoId, getDashboardRowActionState, getShipmentProgressLabel } from "../dashboard-utils";
import OrderActionButtons from "./OrderActionButtons";

interface OrdersListProps {
  receivables: DashboardOrder[];
  payables: DashboardOrder[];
  loading: boolean;
  accountId?: string | number;
  onAction: (order: DashboardOrder, action: string, mode: DashboardDrawerMode) => void;
  onViewAll?: (tab: DashboardTab) => void;
  previewLimit?: number;
}

const OrderRow: React.FC<{
  order: DashboardOrder;
  tab: DashboardTab;
  accountId?: string | number;
  onAction: OrdersListProps["onAction"];
}> = ({ order, tab, accountId, onAction }) => {
  const actionState = getDashboardRowActionState(order, tab, accountId);
  const typeColor = order.orderType === "receive" ? "#10B981" : "#F59E0B";

  return (
    <View style={styles.orderCard}>
      <View style={styles.orderTopRow}>
        <View style={[styles.typePill, { backgroundColor: typeColor + "20" }]}>
          <Text style={[styles.typeText, { color: typeColor }]}>
            {order.orderType === "receive" ? "Collect" : "Give"}
          </Text>
        </View>
        <Text style={styles.orderNum}>{order.orderNum || order.orderId}</Text>
      </View>

      <View style={styles.orderMainRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.party}>{order.customerName}</Text>
          {order.cregoId ? <Text style={styles.cregoId}>{formatCregoId(order.cregoId)}</Text> : null}
        </View>
        <View style={{ alignItems: "flex-end" }}>
          <Text style={styles.amount}>{order.totalAmount}</Text>
          <Text style={styles.chequeCount}>{String(order.numCheques).padStart(2, "0")} cheques</Text>
        </View>
      </View>

      <View style={styles.metaRow}>
        <Text style={styles.metaText}>Deposit: {order.depositDate}</Text>
        <Text style={styles.metaDot}>·</Text>
        <Text style={styles.metaText}>{order.chequeStage}</Text>
      </View>
      <Text style={styles.shipmentText}>{getShipmentProgressLabel(order)}</Text>

      <View style={styles.actionsWrap}>
        <OrderActionButtons order={order} actionState={actionState} onAction={onAction} />
      </View>
    </View>
  );
};

const OrdersList: React.FC<OrdersListProps> = ({
  receivables,
  payables,
  loading,
  accountId,
  onAction,
  onViewAll,
  previewLimit = 5,
}) => {
  const [tab, setTab] = useState<DashboardTab>("receivables");

  const orders = tab === "receivables" ? receivables : payables;
  const preview = useMemo(() => orders.slice(0, previewLimit), [orders, previewLimit]);

  return (
    <View style={styles.section}>
      <View style={styles.tabRow}>
        <TouchableOpacity
          style={[styles.tabBtn, tab === "receivables" && styles.tabBtnActiveGreen]}
          onPress={() => setTab("receivables")}
        >
          <Text style={[styles.tabText, tab === "receivables" && styles.tabTextActive]}>
            Receivables ({receivables.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, tab === "payables" && styles.tabBtnActiveAmber]}
          onPress={() => setTab("payables")}
        >
          <Text style={[styles.tabText, tab === "payables" && styles.tabTextActive]}>
            Payables ({payables.length})
          </Text>
        </TouchableOpacity>

        {onViewAll && (
          <TouchableOpacity style={styles.viewAllBtn} onPress={() => onViewAll(tab)}>
            <Text style={styles.viewAllText}>View All →</Text>
          </TouchableOpacity>
        )}
      </View>

      {loading ? (
        <Text style={styles.emptyText}>Loading...</Text>
      ) : preview.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyIcon}>📭</Text>
          <Text style={styles.emptyText}>No {tab} found</Text>
        </View>
      ) : (
        preview.map((order, index) => (
          <OrderRow key={`${order.orderId || "order"}-${index}`} order={order} tab={tab} accountId={accountId} onAction={onAction} />
        ))
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  section: { marginHorizontal: 16, marginBottom: 12 },
  tabRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 },
  tabBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: "#F3F4F6",
  },
  tabBtnActiveGreen: { backgroundColor: "#DCFCE7" },
  tabBtnActiveAmber: { backgroundColor: "#FEF3C7" },
  tabText: { fontSize: 11, fontWeight: "700", color: "#6B7280" },
  tabTextActive: { color: "#111827" },
  viewAllBtn: { marginLeft: "auto" },
  viewAllText: { fontSize: 12, fontWeight: "700", color: "#6D28D9" },
  orderCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    gap: 6,
  },
  orderTopRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  typePill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  typeText: { fontSize: 10, fontWeight: "800" },
  orderNum: { fontSize: 10, color: "#9CA3AF" },
  orderMainRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  party: { fontSize: 13, fontWeight: "700", color: "#1F2937" },
  cregoId: { fontSize: 10, color: "#9CA3AF", marginTop: 1 },
  amount: { fontSize: 14, fontWeight: "800", color: "#1F2937" },
  chequeCount: { fontSize: 10, color: "#9CA3AF", marginTop: 1 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  metaText: { fontSize: 10, color: "#6B7280" },
  metaDot: { fontSize: 10, color: "#D1D5DB" },
  shipmentText: { fontSize: 10, color: "#8B5CF6", fontWeight: "600" },
  actionsWrap: { marginTop: 4, borderTopWidth: 1, borderTopColor: "#F3F4F6", paddingTop: 8 },
  emptyBox: { alignItems: "center", paddingVertical: 24, backgroundColor: "#FFFFFF", borderRadius: 12, borderWidth: 1, borderColor: "#E5E7EB" },
  emptyIcon: { fontSize: 30, marginBottom: 6 },
  emptyText: { fontSize: 12, color: "#9CA3AF", fontWeight: "600", textAlign: "center", paddingVertical: 12 },
});

export default OrdersList;
