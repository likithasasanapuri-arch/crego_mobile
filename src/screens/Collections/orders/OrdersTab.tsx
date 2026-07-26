import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Modal,
  FlatList,
} from "react-native";
import { axiosClient } from "../../../api/axios";
import OrderDetailsModal from "./OrderDetailsModal"; // adjust path to wherever you saved it

type OrderTab = "receivables" | "payables";
type StatusFilterKey = "all" | "scheduled" | "picked_up" | "delivered" | "cancelled";

interface OrderRow {
  id: string;
  slNo: number;
  payeeName: string;
  payeeCode: string;
  noOfCheques: number;
  totalAmount: string;
  pickupDate: string;
  depositDate: string;
  chequeStatus: string;
  shipmentProgress: string;
  orderNumber: string;
  orderDate: string;
  orderTime: string;
  raw: any; // full original order object (rawData, payeeData, statusMeta, etc.) — used by the details modal
}

const STATUS_FILTERS: { key: StatusFilterKey; label: string }[] = [
  { key: "all", label: "All Orders" },
  { key: "scheduled", label: "Scheduled" },
  { key: "picked_up", label: "Picked Up" },
  { key: "delivered", label: "Delivered" },
  { key: "cancelled", label: "Cancelled" },
];

function getStatusColor(status: string) {
  switch (status.toLowerCase().replace(/\s+/g, "_")) {
    case "cancelled":
      return "#EF4444";
    case "delivered":
      return "#7C3AED";
    case "scheduled":
      return "#4F46E5";
    case "picked_up":
      return "#8B5CF6";
    default:
      return "#1F2937";
  }
}

export default function OrdersTab() {
  const [activeTab, setActiveTab] = useState<OrderTab>("receivables");
  const [statusFilter, setStatusFilter] = useState<StatusFilterKey>("all");
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Details modal state
  const [detailsOrder, setDetailsOrder] = useState<OrderRow | null>(null);
  const [detailsVisible, setDetailsVisible] = useState(false);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const response = await axiosClient.get("/orders", {
        params: {
          tab: activeTab, // "receivables" | "payables"
          limit: 10,
          search: searchQuery || undefined,
          status: statusFilter !== "all" ? statusFilter : undefined,
        },
      });

      const rawResponse = response.data;
      console.log("RAW ORDERS RESPONSE:", JSON.stringify(rawResponse, null, 2));
      const list: any[] = Array.isArray(rawResponse)
        ? rawResponse
        : Array.isArray(rawResponse?.orders)
        ? rawResponse.orders
        : Array.isArray(rawResponse?.data)
        ? rawResponse.data
        : Array.isArray(rawResponse?.results)
        ? rawResponse.results
        : [];

      const mapped: OrderRow[] = list.map((o: any, index: number) => {
        const raw = o.rawData || {};
        const created = o.createdAt ? new Date(o.createdAt) : null;

        // totalAmount already arrives pre-formatted as "₹ 20,000" — normalize spacing
        // but fall back to computing it ourselves if it's ever missing.
        const totalAmount =
          typeof o.totalAmount === "string" && o.totalAmount.trim()
            ? o.totalAmount.replace("₹ ", "₹")
            : `₹${Number(raw.total_amount || 0).toLocaleString("en-IN")}`;

        return {
          id: String(o.orderId ?? o.orderNum ?? index),
          slNo: index + 1,
          payeeName: o.customerName || raw.payee_data?.businessName || "Unknown Party",
          payeeCode: o.cregoId || raw.payee_data?.cregoId || "-",
          noOfCheques: o.numCheques ?? raw.num_cheques ?? 1,
          totalAmount,
          pickupDate: raw.pickup_date || "-",
          depositDate: o.depositDate || raw.ChequeItems?.[0]?.deposit_date || "-",
          chequeStatus: o.chequeStageLabel || o.chequeStage || "Pending",
          shipmentProgress: o.waitingOn || raw.statusMeta?.stageLabel || "-",
          orderNumber: o.orderNum || o.orderId || `IG-26-C${String(index + 1).padStart(4, "0")}`,
          orderDate: created ? created.toLocaleDateString("en-IN") : "-",
          orderTime: created
            ? created.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })
            : "-",
          raw: o,
        };
      });

      setOrders(mapped);
    } catch (err: any) {
      // No mock fallback — surface the real failure instead of hiding it.
      const status = err?.response?.status;
      const url = err?.config?.baseURL
        ? `${err.config.baseURL}${err.config.url}`
        : err?.config?.url;
      console.log("Failed to fetch orders from API.", {
        url,
        params: err?.config?.params,
        status,
        data: err?.response?.data,
      });
      setOrders([]);
      setErrorMessage(
        status === 404
          ? "Orders endpoint not found (404). Check the API base URL / route path."
          : "Couldn't load orders. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [activeTab, searchQuery, statusFilter]);

  useEffect(() => {
    fetchOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const filtered =
    statusFilter === "all"
      ? orders
      : orders.filter(
          (o) => o.chequeStatus.toLowerCase().replace(/\s+/g, "_") === statusFilter
        );

  return (
    <View style={styles.container}>
      {loading && (
        <View style={styles.loaderBar}>
          <ActivityIndicator color="#1E3A8A" size="small" />
          <Text style={styles.loaderBarText}>Loading orders...</Text>
        </View>
      )}

      {/* Receivables / Payables toggle */}
      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[styles.toggleBtn, activeTab === "receivables" && styles.toggleBtnActive]}
          onPress={() => setActiveTab("receivables")}
        >
          <Text
            style={[
              styles.toggleBtnText,
              activeTab === "receivables" && styles.toggleBtnTextActive,
            ]}
          >
            ⇄  Receivables
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.toggleBtn, activeTab === "payables" && styles.toggleBtnActive]}
          onPress={() => setActiveTab("payables")}
        >
          <Text
            style={[
              styles.toggleBtnText,
              activeTab === "payables" && styles.toggleBtnTextActive,
            ]}
          >
            ⇄  Payables
          </Text>
        </TouchableOpacity>
      </View>

      {/* Search row */}
      <View style={styles.searchRow}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search by Order ID"
          placeholderTextColor="#9CA3AF"
          value={searchQuery}
          onChangeText={setSearchQuery}
          onSubmitEditing={fetchOrders}
          returnKeyType="search"
        />
        <TouchableOpacity style={styles.filterDropdown} onPress={() => setFilterModalVisible(true)}>
          <Text style={styles.filterDropdownText} numberOfLines={1}>
            {STATUS_FILTERS.find((f) => f.key === statusFilter)?.label}
          </Text>
          <Text style={styles.filterDropdownCaret}>▾</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.searchBtn} onPress={fetchOrders}>
        <Text style={styles.searchBtnText}>Search</Text>
      </TouchableOpacity>

      {/* Status filter modal */}
      <Modal
        visible={filterModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setFilterModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setFilterModalVisible(false)}
        >
          <View style={styles.modalSheet}>
            <FlatList
              data={STATUS_FILTERS}
              keyExtractor={(item) => item.key}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.modalItem}
                  onPress={() => {
                    setStatusFilter(item.key);
                    setFilterModalVisible(false);
                  }}
                >
                  <Text
                    style={[
                      styles.modalItemText,
                      statusFilter === item.key && styles.modalItemTextActive,
                    ]}
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Orders list */}
      <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
        {errorMessage && !loading && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>{errorMessage}</Text>
            <TouchableOpacity onPress={fetchOrders}>
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
          </View>
        )}

        {filtered.map((order) => {
          const isExpanded = expandedId === order.id;
          const statusColor = getStatusColor(order.chequeStatus);
          return (
            <TouchableOpacity
              key={order.id}
              style={styles.orderCard}
              activeOpacity={0.9}
              onPress={() => setExpandedId(isExpanded ? null : order.id)}
            >
              <View style={styles.rowTop}>
                <Text style={styles.slNo}>{String(order.slNo).padStart(2, "0")}</Text>
                <View style={styles.payeeCol}>
                  <Text style={styles.payeeRoleLabel}>
                    {activeTab === "payables" ? "Receiver Name" : "Payee Name"}
                  </Text>
                  <Text style={styles.payeeName}>{order.payeeName}</Text>
                  <Text style={styles.payeeCode}>{order.payeeCode}</Text>
                </View>
                <View style={styles.amountCol}>
                  <Text style={styles.totalAmount}>{order.totalAmount}</Text>
                  <Text style={styles.chequesCount}>
                    {order.noOfCheques} cheque{order.noOfCheques > 1 ? "s" : ""}
                  </Text>
                </View>
              </View>

              <View style={styles.rowGrid}>
                <View style={styles.gridItem}>
                  <Text style={styles.gridLabel}>Pick Up</Text>
                  <Text style={styles.gridValue}>{order.pickupDate}</Text>
                </View>
                <View style={styles.gridItem}>
                  <Text style={styles.gridLabel}>Deposit</Text>
                  <Text style={styles.gridValue}>{order.depositDate}</Text>
                </View>
                <View style={styles.gridItem}>
                  <Text style={styles.gridLabel}>Status</Text>
                  <Text style={[styles.gridValue, { color: statusColor, fontWeight: "800" }]}>
                    {order.chequeStatus}
                  </Text>
                </View>
              </View>

              <Text style={styles.shipmentProgress}>{order.shipmentProgress}</Text>

              <View style={styles.orderMetaRow}>
                <Text style={styles.orderMetaText}>
                  Order #{order.orderNumber}  ·  {order.orderDate} {order.orderTime}
                </Text>
                <Text style={styles.expandArrow}>{isExpanded ? "▾" : "»"}</Text>
              </View>

              {isExpanded && (
                <View style={styles.expandedSection}>
                  <TouchableOpacity
                    style={styles.detailsBtn}
                    onPress={() => {
                      setDetailsOrder(order);
                      setDetailsVisible(true);
                    }}
                  >
                    <Text style={styles.detailsBtnText}>Details</Text>
                  </TouchableOpacity>
                </View>
              )}
            </TouchableOpacity>
          );
        })}

        {filtered.length === 0 && !loading && !errorMessage && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>📭</Text>
            <Text style={styles.emptyText}>No orders found</Text>
          </View>
        )}
        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Order details modal (web-drawer equivalent) */}
      <OrderDetailsModal
        visible={detailsVisible}
        onClose={() => setDetailsVisible(false)}
        order={detailsOrder?.raw}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F3F4F6" },

  loaderBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#EFF6FF",
    paddingVertical: 6,
    gap: 6,
  },
  loaderBarText: { fontSize: 11, color: "#1E3A8A", fontWeight: "700" },

  toggleRow: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 14,
    paddingTop: 14,
  },
  toggleBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  toggleBtnActive: { backgroundColor: "#BFDBFE", borderColor: "#93C5FD" },
  toggleBtnText: { fontSize: 13, fontWeight: "700", color: "#6B7280" },
  toggleBtnTextActive: { color: "#1E3A8A" },

  searchRow: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 14,
    marginTop: 12,
  },
  searchInput: {
    flex: 1.4,
    backgroundColor: "#FFFFFF",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: "#1F2937",
  },
  filterDropdown: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFFFFF",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    paddingHorizontal: 12,
  },
  filterDropdownText: { fontSize: 12.5, color: "#374151", fontWeight: "600", flexShrink: 1 },
  filterDropdownCaret: { fontSize: 12, color: "#6B7280", marginLeft: 4 },

  searchBtn: {
    marginHorizontal: 14,
    marginTop: 10,
    backgroundColor: "#1E3A8A",
    borderRadius: 8,
    paddingVertical: 11,
    alignItems: "center",
  },
  searchBtnText: { color: "#FFFFFF", fontWeight: "700", fontSize: 13.5 },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.35)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingVertical: 8,
    maxHeight: "50%",
  },
  modalItem: { paddingHorizontal: 20, paddingVertical: 14 },
  modalItemText: { fontSize: 14, color: "#374151", fontWeight: "600" },
  modalItemTextActive: { color: "#1E3A8A", fontWeight: "800" },

  list: { flex: 1, paddingHorizontal: 14, paddingTop: 14 },

  errorBanner: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FECACA",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  errorBannerText: { flex: 1, fontSize: 12.5, color: "#B91C1C", fontWeight: "600", marginRight: 10 },
  retryText: { fontSize: 12.5, color: "#1E3A8A", fontWeight: "800" },

  orderCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    shadowColor: "#000",
    shadowOpacity: 0.03,
    shadowOffset: { width: 0, height: 1 },
    shadowRadius: 4,
    elevation: 1,
  },
  rowTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  slNo: { fontSize: 12, fontWeight: "700", color: "#9CA3AF", width: 20 },
  payeeCol: { flex: 1 },
  payeeRoleLabel: { fontSize: 9.5, color: "#9CA3AF", fontWeight: "700", textTransform: "uppercase", marginBottom: 1 },
  payeeName: { fontSize: 14, fontWeight: "800", color: "#1F2937" },
  payeeCode: { fontSize: 11, color: "#6B7280", marginTop: 1 },
  amountCol: { alignItems: "flex-end" },
  totalAmount: { fontSize: 15, fontWeight: "900", color: "#1F2937" },
  chequesCount: { fontSize: 10.5, color: "#9CA3AF", marginTop: 2 },

  rowGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
    gap: 8,
  },
  gridItem: { flex: 1 },
  gridLabel: { fontSize: 10, color: "#9CA3AF", fontWeight: "600", marginBottom: 2 },
  gridValue: { fontSize: 12, color: "#1F2937", fontWeight: "700" },

  shipmentProgress: {
    fontSize: 12,
    color: "#374151",
    fontWeight: "600",
    marginTop: 10,
    backgroundColor: "#F9FAFB",
    padding: 8,
    borderRadius: 8,
  },

  orderMetaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10,
  },
  orderMetaText: { fontSize: 10.5, color: "#9CA3AF", fontWeight: "600" },
  expandArrow: { fontSize: 13, color: "#059669", fontWeight: "800" },

  expandedSection: { marginTop: 10 },
  detailsBtn: {
    backgroundColor: "#EFF6FF",
    borderWidth: 1,
    borderColor: "#BFDBFE",
    borderRadius: 8,
    paddingVertical: 9,
    alignItems: "center",
  },
  detailsBtnText: { color: "#1E3A8A", fontSize: 12.5, fontWeight: "700" },

  emptyState: { alignItems: "center", paddingTop: 60 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyText: { fontSize: 15, color: "#9CA3AF", fontWeight: "600" },
});