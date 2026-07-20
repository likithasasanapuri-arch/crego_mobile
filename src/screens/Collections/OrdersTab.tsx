import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import { axiosClient } from "../../api/axios";

type OrderStatus = "all" | "scheduled" | "picked_up" | "deposited" | "bounced" | "cancelled";

const MOCK_ORDERS = [
  {
    id: "CRG-9021",
    party: "Sharma Traders",
    phone: "+91 98765 43210",
    amount: "₹45,000",
    cheques: 2,
    pickupDate: "22 Jul 2026",
    status: "scheduled",
    statusLabel: "Scheduled",
    statusColor: "#4F46E5",
    type: "Collect",
    typeColor: "#10B981",
    address: "24, MG Road, Mumbai - 400001",
  },
  {
    id: "CRG-9010",
    party: "Mehta Enterprises",
    phone: "+91 87654 32109",
    amount: "₹1,20,000",
    cheques: 3,
    pickupDate: "18 Jul 2026",
    status: "picked_up",
    statusLabel: "Picked Up",
    statusColor: "#8B5CF6",
    type: "Collect",
    typeColor: "#10B981",
    address: "56, Andheri West, Mumbai - 400058",
  },
  {
    id: "CRG-8998",
    party: "Rajan & Co.",
    phone: "+91 76543 21098",
    amount: "₹62,500",
    cheques: 1,
    pickupDate: "12 Jul 2026",
    status: "deposited",
    statusLabel: "Deposited",
    statusColor: "#10B981",
    type: "Give",
    typeColor: "#F59E0B",
    address: "8, Bandra East, Mumbai - 400051",
  },
];

const FILTER_TABS: { key: OrderStatus; label: string }[] = [
  { key: "all", label: "All Orders" },
  { key: "scheduled", label: "Scheduled" },
  { key: "picked_up", label: "Picked Up" },
  { key: "deposited", label: "Deposited" },
  { key: "bounced", label: "Bounced" },
  { key: "cancelled", label: "Cancelled" },
];

export default function OrdersTab() {
  const [orders, setOrders] = useState<any[]>(MOCK_ORDERS);
  const [activeFilter, setActiveFilter] = useState<OrderStatus>("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const response = await axiosClient.get("/orders");
      const list = response.data;
      if (Array.isArray(list)) {
        const mapped = list.map((o: any) => {
          const isCollect = o.payment_type === "collect" || o.type === "Collect" || !o.payment_type;
          const statusVal = o.status || "scheduled";
          return {
            id: o.id || `CRG-${o.order_id || 1000}`,
            party: o.party || o.payee_name || "Unknown Party",
            phone: o.phone || "+91 99009 90099",
            amount: `₹${Number(o.amount || o.cheque_amount || 0).toLocaleString()}`,
            cheques: o.num_cheques || 1,
            pickupDate: o.pickup_date || "Today",
            status: statusVal,
            statusLabel: statusVal.charAt(0).toUpperCase() + statusVal.slice(1).replace("_", " "),
            statusColor:
              statusVal === "deposited"
                ? "#10B981"
                : statusVal === "bounced"
                ? "#EF4444"
                : statusVal === "cancelled"
                ? "#9CA3AF"
                : "#4F46E5",
            type: isCollect ? "Collect" : "Give",
            typeColor: isCollect ? "#10B981" : "#F59E0B",
            address: o.pickup_address || "Office 102, Hitech City, Hyderabad - 500081",
          };
        });
        setOrders(mapped);
      }
    } catch (err) {
      console.log("Failed to fetch orders, using mock fallback list.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const handleCancelOrder = async (orderId: string) => {
    Alert.alert("Cancel Order", "Are you sure you want to cancel this cheque pickup request?", [
      { text: "No", style: "cancel" },
      {
        text: "Yes, Cancel",
        style: "destructive",
        onPress: async () => {
          try {
            const cleanId = orderId.replace("CRG-", "");
            await axiosClient.post(`/orders/${cleanId}/cancel`, {
              reason: "Cancelled by mobile user",
            });
            Alert.alert("Success", "Order cancelled successfully.");
            fetchOrders();
          } catch (err) {
            // Mock visual fallback cancellation if server failed
            setOrders((prev) =>
              prev.map((o) =>
                o.id === orderId
                  ? { ...o, status: "cancelled", statusLabel: "Cancelled", statusColor: "#9CA3AF" }
                  : o
              )
            );
            Alert.alert("Mock Cancelled", "Cancelled on device (API fallback).");
          }
        },
      },
    ]);
  };

  const filtered =
    activeFilter === "all" ? orders : orders.filter((o) => o.status === activeFilter);

  return (
    <View style={styles.container}>
      {loading && (
        <View style={styles.loaderBar}>
          <ActivityIndicator color="#6D28D9" size="small" />
          <Text style={styles.loaderBarText}>Refreshing live orders list...</Text>
        </View>
      )}

      {/* Stats banner */}
      <View style={styles.statsBanner}>
        <View style={styles.statBannerItem}>
          <Text style={styles.statBannerValue}>{orders.length}</Text>
          <Text style={styles.statBannerLabel}>Total</Text>
        </View>
        <View style={styles.statBannerDivider} />
        <View style={styles.statBannerItem}>
          <Text style={[styles.statBannerValue, { color: "#4F46E5" }]}>
            {orders.filter((o) => o.status === "scheduled").length}
          </Text>
          <Text style={styles.statBannerLabel}>Scheduled</Text>
        </View>
        <View style={styles.statBannerDivider} />
        <View style={styles.statBannerItem}>
          <Text style={[styles.statBannerValue, { color: "#10B981" }]}>
            {orders.filter((o) => o.status === "deposited").length}
          </Text>
          <Text style={styles.statBannerLabel}>Deposited</Text>
        </View>
        <View style={styles.statBannerDivider} />
        <View style={styles.statBannerItem}>
          <Text style={[styles.statBannerValue, { color: "#EF4444" }]}>
            {orders.filter((o) => o.status === "bounced").length}
          </Text>
          <Text style={styles.statBannerLabel}>Bounced</Text>
        </View>
      </View>

      {/* Filter Scroll */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
        contentContainerStyle={styles.filterContent}
      >
        {FILTER_TABS.map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.filterTab, activeFilter === tab.key && styles.filterTabActive]}
            onPress={() => setActiveFilter(tab.key)}
          >
            <Text style={[styles.filterTabText, activeFilter === tab.key && styles.filterTabTextActive]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Orders List */}
      <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
        {filtered.map((order) => {
          const isExpanded = expandedId === order.id;
          return (
            <TouchableOpacity
              key={order.id}
              style={styles.orderCard}
              onPress={() => setExpandedId(isExpanded ? null : order.id)}
              activeOpacity={0.9}
            >
              {/* Header */}
              <View style={styles.orderCardHeader}>
                <View style={styles.orderIdRow}>
                  <Text style={styles.orderId}>{order.id}</Text>
                  <View
                    style={[
                      styles.typeBadge,
                      {
                        backgroundColor: order.type === "Collect" ? "#ECFDF5" : "#FFFBEB",
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.typeBadgeText,
                        {
                          color: order.type === "Collect" ? "#059669" : "#D97706",
                        },
                      ]}
                    >
                      {order.type}
                    </Text>
                  </View>
                </View>
                <Text style={[styles.statusDot, { color: order.statusColor }]}>
                  ● {order.statusLabel}
                </Text>
              </View>

              {/* Body */}
              <View style={styles.orderCardBody}>
                <View>
                  <Text style={styles.orderParty}>{order.party}</Text>
                  <Text style={styles.orderPhone}>{order.phone}</Text>
                </View>
                <View style={{ alignItems: "flex-end" }}>
                  <Text style={styles.orderAmount}>{order.amount}</Text>
                  <Text style={styles.orderCheques}>
                    {order.cheques} cheque{order.cheques > 1 ? "s" : ""}
                  </Text>
                </View>
              </View>

              {/* Pickup Row */}
              <View style={styles.orderPickupRow}>
                <Text style={styles.orderPickupLabel}>📅 Pickup:</Text>
                <Text style={styles.orderPickupDate}>{order.pickupDate}</Text>
              </View>

              {/* Expanded details */}
              {isExpanded && (
                <View style={styles.orderExpanded}>
                  <View style={styles.expandedDivider} />
                  <Text style={styles.expandedLabel}>Pickup Address</Text>
                  <Text style={styles.expandedValue}>{order.address}</Text>

                  <View style={styles.expandedActions}>
                    <TouchableOpacity
                      style={styles.actionBtnPrimary}
                      onPress={() => Alert.alert("Order Details", JSON.stringify(order, null, 2))}
                    >
                      <Text style={styles.actionBtnPrimaryText}>View Details</Text>
                    </TouchableOpacity>
                    {(order.status === "scheduled" || order.status === "picked_up") && (
                      <TouchableOpacity
                        style={styles.actionBtnSecondary}
                        onPress={() => handleCancelOrder(order.id)}
                      >
                        <Text style={styles.actionBtnSecondaryText}>Cancel Order</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              )}

              <Text style={styles.expandHint}>{isExpanded ? "▲ Hide" : "▼ Details"}</Text>
            </TouchableOpacity>
          );
        })}
        {filtered.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>📭</Text>
            <Text style={styles.emptyText}>No orders found</Text>
          </View>
        )}
        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F3F4F6",
  },
  loaderBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#EDE9FE",
    paddingVertical: 6,
    gap: 6,
  },
  loaderBarText: {
    fontSize: 11,
    color: "#6D28D9",
    fontWeight: "700",
  },
  statsBanner: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
    paddingVertical: 12,
    paddingHorizontal: 16,
    justifyContent: "space-around",
  },
  statBannerItem: { alignItems: "center" },
  statBannerValue: { fontSize: 20, fontWeight: "900", color: "#1F2937" },
  statBannerLabel: { fontSize: 10, color: "#6B7280", fontWeight: "600", marginTop: 2 },
  statBannerDivider: { width: 1, backgroundColor: "#E5E7EB" },
  filterScroll: { flexGrow: 0 },
  filterContent: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  filterTab: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  filterTabActive: {
    backgroundColor: "#6D28D9",
    borderColor: "#6D28D9",
  },
  filterTabText: { fontSize: 12, fontWeight: "600", color: "#6B7280" },
  filterTabTextActive: { color: "#FFFFFF" },
  list: { flex: 1, paddingHorizontal: 12, paddingTop: 4 },
  orderCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    shadowColor: "#000",
    shadowOpacity: 0.03,
    shadowOffset: { width: 0, height: 1 },
    shadowRadius: 4,
    elevation: 1,
  },
  orderCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  orderIdRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  orderId: { fontSize: 12, fontWeight: "700", color: "#4B5563" },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  typeBadgeText: { fontSize: 10, fontWeight: "800" },
  statusDot: { fontSize: 11, fontWeight: "700" },
  orderCardBody: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  orderParty: { fontSize: 14, fontWeight: "700", color: "#1F2937", marginBottom: 2 },
  orderPhone: { fontSize: 11, color: "#6B7280" },
  orderAmount: { fontSize: 16, fontWeight: "900", color: "#1F2937" },
  orderCheques: { fontSize: 10, color: "#9CA3AF", marginTop: 2 },
  orderPickupRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#F9FAFB",
    padding: 8,
    borderRadius: 8,
    marginBottom: 6,
  },
  orderPickupLabel: { fontSize: 11, color: "#6B7280", fontWeight: "600" },
  orderPickupDate: { fontSize: 11, color: "#1F2937", fontWeight: "700" },
  expandHint: { fontSize: 10, color: "#8B5CF6", fontWeight: "700", textAlign: "center", marginTop: 4 },
  orderExpanded: { marginTop: 4 },
  expandedDivider: { height: 1, backgroundColor: "#F3F4F6", marginBottom: 10 },
  expandedLabel: { fontSize: 10, color: "#9CA3AF", fontWeight: "600", marginBottom: 2 },
  expandedValue: { fontSize: 12, color: "#374151", lineHeight: 16, marginBottom: 14 },
  expandedActions: { flexDirection: "row", gap: 10 },
  actionBtnPrimary: {
    flex: 1,
    backgroundColor: "#6D28D9",
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: "center",
  },
  actionBtnPrimaryText: { color: "#fff", fontSize: 12, fontWeight: "700" },
  actionBtnSecondary: {
    flex: 1,
    backgroundColor: "#FEE2E2",
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#FECACA",
  },
  actionBtnSecondaryText: { color: "#EF4444", fontSize: 12, fontWeight: "700" },
  emptyState: { alignItems: "center", paddingTop: 60 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyText: { fontSize: 15, color: "#9CA3AF", fontWeight: "600" },
});
