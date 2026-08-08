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
  DeviceEventEmitter,
  Alert,
  Linking,
} from "react-native";
import { axiosClient } from "../../../api/axios";
import OrderDetailsModal from "./OrderDetailsModal";
import EditOrderModal from "./EditOrderModal";
import DateRequestModal from "./DateRequestModal";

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
  actions: string[];
  lifecycleStage?: string;
  raw: any;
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

const KNOWN_ACTIONS = [
  "edit",
  "accept",
  "reject",
  "preview",
  "upload",
  "pay",
  "download_label",
  "cancel",
  "details",
  "request_date_change",
];

function getRawOrder(order: OrderRow) {
  return order.raw?.rawData || order.raw || {};
}

function canEditOrderRow(order: OrderRow) {
  const raw = getRawOrder(order);
  return Boolean(raw.statusMeta?.canEdit) && String(raw.lifecycle_stage || order.lifecycleStage) === "request_created";
}

function canShowDownloadLabel(order: OrderRow) {
  const raw = getRawOrder(order);
  const statusMeta = raw.statusMeta || {};
  const metadata = raw.delivery_metadata || {};
  const stage = String(raw.lifecycle_stage || order.lifecycleStage || order.chequeStatus || "").toLowerCase();
  const postPickupStages = ["picked_up", "in_transit", "at_hq", "depositing", "credited", "bounced", "cancelled"];

  if (postPickupStages.includes(stage)) return false;

  const remoteStatusId = String(statusMeta.deliveryRemoteStatusId || metadata.last_remote_status_id || "");
  const remoteStatus = String(
    statusMeta.deliveryRemoteStatus ||
      metadata.last_remote_status ||
      order.chequeStatus ||
      ""
  ).toLowerCase();

  return (
    Boolean(statusMeta.labelUrl || metadata.label_url) ||
    Boolean(statusMeta.canDownloadLabel) ||
    ["11", "38"].includes(remoteStatusId) ||
    /out for pickup|pickup generated/.test(remoteStatus)
  );
}

function getShipmentLabelId(order: OrderRow) {
  const raw = getRawOrder(order);
  const statusMeta = raw.statusMeta || {};
  const metadata = raw.delivery_metadata || {};
  return (
    statusMeta.shipmentId ||
    metadata.shiprocket_shipment_id ||
    metadata.shipment_id ||
    metadata.velocity_shipment_id ||
    metadata.awb_code ||
    metadata.velocity_order_id ||
    metadata.velocity_requested_order_id ||
    statusMeta.deliveryReference
  );
}

function isCreatorGiveOrder(order: OrderRow, activeTab: OrderTab) {
  const raw = getRawOrder(order);
  return raw.payment_type === "give" && activeTab === "payables";
}

function hasPendingDateChangeRequestForMe(order: OrderRow) {
  const raw = getRawOrder(order);
  const history = raw.statusHistory || [];
  const latestDateChangeRequest = Array.isArray(history) ? [...history].reverse().find((h: any) => h.metadata?.type === "deposit_date_change_request") : null;
  return Boolean(latestDateChangeRequest && !latestDateChangeRequest.metadata?.applied && (order.actions || []).includes("accept"));
}

function getVisibleActions(order: OrderRow, activeTab: OrderTab) {
  const baseActions = (isCreatorGiveOrder(order, activeTab) ? (order.actions || []).filter((a) => a !== "upload") : (order.actions || []))
    .filter((action) => KNOWN_ACTIONS.includes(action))
    .filter((action) => action !== "edit" || canEditOrderRow(order))
    .filter((action) => action !== "download_label" || (activeTab === "payables" && canShowDownloadLabel(order)));

  let finalActions = [...baseActions];
  const pendingRequest = hasPendingDateChangeRequestForMe(order);

  if (pendingRequest) {
    if (finalActions.includes("accept") && !finalActions.includes("reject")) {
      finalActions.push("reject");
    }
    finalActions = finalActions.filter((a) => a !== "preview");
  } else {
    if (activeTab === "payables") {
      finalActions = finalActions.filter((a) => a !== "reject");
    }
    if (finalActions.includes("accept") && !finalActions.includes("request_date_change")) {
      finalActions.push("request_date_change");
    }
  }

  if (activeTab === "receivables") {
    finalActions = finalActions.filter((action) => action !== "preview" && action !== "upload");
  }

  if (finalActions.includes("edit") && !finalActions.includes("cancel")) {
    finalActions.push("cancel");
  }

  if (!finalActions.includes("details")) {
    finalActions.push("details");
  }

  return [...new Set(finalActions)];
}

function getActionLabel(action: string, order: OrderRow) {
  const raw = getRawOrder(order);
  if (action === "pay") return "Pay Again";
  if (action === "download_label") return "Download Label";
  if (action === "upload") return String(raw.admin_review_status || "").toLowerCase() === "rejected" ? "Re-upload" : "Upload";
  if (action === "accept") return hasPendingDateChangeRequestForMe(order) ? "Review Request" : "Accept";
  if (action === "request_date_change") return "Request Date Change";
  if (action === "reject") return "Reject";
  if (action === "preview") return "Preview";
  if (action === "edit") return "Edit";
  if (action === "cancel") return "Cancel";
  return "Details";
}

function getActionStyle(action: string) {
  if (action === "cancel" || action === "reject") {
    return { button: styles.actionBtnDanger, text: styles.actionBtnDangerText };
  }
  if (action === "accept" || action === "pay" || action === "upload") {
    return { button: styles.actionBtnPrimary, text: styles.actionBtnPrimaryText };
  }
  if (action === "edit" || action === "request_date_change") {
    return { button: styles.actionBtnNeutral, text: styles.actionBtnNeutralText };
  }
  return { button: styles.actionBtnInfo, text: styles.actionBtnInfoText };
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

  // Details/edit modal state — two independent slots, always mounted below
  const [viewOrder, setViewOrder] = useState<OrderRow | null>(null);
  const [editOrder, setEditOrder] = useState<OrderRow | null>(null);
  const [dateRequestOrder, setDateRequestOrder] = useState<OrderRow | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const openView = useCallback((order: OrderRow) => {
    setViewOrder(order);
  }, []);

  const openEdit = useCallback((order: OrderRow) => {
    setEditOrder(order);
  }, []);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const response = await axiosClient.get("/orders", {
        params: {
          tab: activeTab,
          limit: 10,
          search: searchQuery || undefined,
          status: statusFilter !== "all" ? statusFilter : undefined,
        },
      });

      const rawResponse = response.data;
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
          actions: Array.isArray(o.actions) ? o.actions : raw.actions || [],
          lifecycleStage: o.lifecycleStage || raw.lifecycle_stage,
          raw: o,
        };
      });

      setOrders(mapped);
    } catch (err: any) {
      const status = err?.response?.status;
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

  useEffect(() => {
    const subscription = DeviceEventEmitter.addListener("orders:refresh", fetchOrders);
    return () => subscription.remove();
  }, [fetchOrders]);

  const refreshAfterAction = useCallback(async () => {
    await fetchOrders();
    DeviceEventEmitter.emit("dashboard:refresh");
  }, [fetchOrders]);

  const runOrderAction = useCallback(
    async (order: OrderRow, action: string) => {
      const raw = getRawOrder(order);
      const orderId = String(order.raw?.orderId || raw.id || order.id || "");
      const loadingKey = `${orderId}:${action}`;

      if (action === "details" || action === "preview" || action === "upload") {
        openView(order);
        return;
      }

      if (action === "edit") {
        openEdit(order);
        return;
      }

      if (!orderId) {
        Alert.alert("Order Action", "Order ID is missing. Please refresh and try again.");
        return;
      }

      if (action === "download_label") {
        const savedLabelUrl = raw.statusMeta?.labelUrl || raw.delivery_metadata?.label_url;
        if (savedLabelUrl) {
          Linking.openURL(savedLabelUrl).catch(() => Alert.alert("Download Label", "Could not open the label link."));
          return;
        }

        const shipmentId = getShipmentLabelId(order);
        if (!shipmentId) {
          Alert.alert("Download Label", "Shipping label is not available yet.");
          return;
        }

        setActionLoadingId(loadingKey);
        try {
          const response = await axiosClient.post(`/v1/shipments/${shipmentId}/label`, {
            shipment_id: String(shipmentId),
          });
          const labelUrl = response.data?.labelUrl;
          if (!response.data?.success || !labelUrl) {
            throw new Error(response.data?.message || "Label download failed.");
          }
          await Linking.openURL(labelUrl);
          await refreshAfterAction();
        } catch (error: any) {
          Alert.alert("Download Label", error.response?.data?.message || error.message || "Label download failed.");
        } finally {
          setActionLoadingId(null);
        }
        return;
      }

      const runConfirmedAction = (title: string, message: string, onConfirm: () => Promise<void>) => {
        Alert.alert(title, message, [
          { text: "No", style: "cancel" },
          {
            text: "Yes",
            style: action === "cancel" || action === "reject" ? "destructive" : "default",
            onPress: async () => {
              setActionLoadingId(loadingKey);
              try {
                await onConfirm();
                await refreshAfterAction();
              } catch (error: any) {
                Alert.alert(title, error.response?.data?.message || error.message || "Action failed. Please try again.");
              } finally {
                setActionLoadingId(null);
              }
            },
          },
        ]);
      };

      if (action === "accept") {
        if (hasPendingDateChangeRequestForMe(order)) {
          openView(order);
          return;
        }
        runConfirmedAction("Accept Order", "Do you want to accept this cheque pickup request?", async () => {
          const response = await axiosClient.post(`/orders/${orderId}/accept`);
          if (!response.data?.success) throw new Error(response.data?.message || "Failed to accept order.");
        });
        return;
      }

      if (action === "request_date_change") {
        setDateRequestOrder(order);
        return;
      }

      if (action === "reject") {
        runConfirmedAction("Reject Request", "Do you want to reject this request?", async () => {
          const response = await axiosClient.post(`/orders/${orderId}/reject-date-change`, {
            reason: "Rejected from mobile app",
          });
          if (!response.data?.success) throw new Error(response.data?.message || "Failed to reject request.");
        });
        return;
      }

      if (action === "cancel") {
        runConfirmedAction("Cancel Order", "Do you want to cancel this order? This action cannot be undone.", async () => {
          const response = await axiosClient.post(`/orders/${orderId}/cancel`, {
            reason: "Cancelled from mobile app",
          });
          if (!response.data?.success) throw new Error(response.data?.message || "Failed to cancel order.");
        });
        return;
      }

      if (action === "pay") {
        const amount = Number(raw.total_payable || 0);
        if (!amount) {
          Alert.alert("Pay Again", "This order does not have a valid payable amount.");
          return;
        }

        runConfirmedAction("Pay Again", `Pay Rs ${amount.toFixed(2)} from your Crego wallet?`, async () => {
          const response = await axiosClient.post("/payments/pay-with-wallet", {
            db_order_id: orderId,
            amount,
          });
          if (!response.data?.success) throw new Error(response.data?.message || "Payment failed.");
        });
      }
    },
    [openView, openEdit, refreshAfterAction]
  );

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
          const visibleActions = getVisibleActions(order, activeTab);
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
                  <View style={styles.actionGrid}>
                    {visibleActions.map((action) => {
                      const actionStyles = getActionStyle(action);
                      const loadingKey = `${String(order.raw?.orderId || getRawOrder(order).id || order.id)}:${action}`;
                      const isActionLoading = actionLoadingId === loadingKey;
                      return (
                        <TouchableOpacity
                          key={action}
                          style={[styles.actionBtn, actionStyles.button, isActionLoading && styles.actionBtnDisabled]}
                          onPress={() => runOrderAction(order, action)}
                          disabled={isActionLoading}
                        >
                          {isActionLoading ? (
                            <ActivityIndicator size="small" color="#1E3A8A" />
                          ) : (
                            <Text style={[styles.actionBtnText, actionStyles.text]}>{getActionLabel(action, order)}</Text>
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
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

      {/* View + Edit modals — always mounted, toggled purely via `visible` */}
      <OrderDetailsModal
        visible={!!viewOrder}
        order={viewOrder?.raw}
        cancelFeeAmount={undefined /* pass your fee config here if available */}
        onClose={() => setViewOrder(null)}
        onEditPress={() => {
          const order = viewOrder;
          setViewOrder(null);
          if (order) setEditOrder(order);
        }}
      />

      <EditOrderModal
        key={editOrder?.id}
        visible={!!editOrder}
        order={editOrder?.raw}
        onClose={() => setEditOrder(null)}
        onSaved={() => {
          setEditOrder(null);
          refreshAfterAction();
        }}
      />
      <DateRequestModal
        visible={!!dateRequestOrder}
        order={dateRequestOrder}
        onClose={() => setDateRequestOrder(null)}
        onSuccess={() => {
          setDateRequestOrder(null);
          refreshAfterAction();
        }}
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
  actionGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  actionBtn: {
    minWidth: 92,
    flexGrow: 1,
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 9,
    paddingHorizontal: 10,
    alignItems: "center",
  },
  actionBtnText: { fontSize: 12.5, fontWeight: "800" },
  actionBtnDisabled: { opacity: 0.65 },
  actionBtnInfo: {
    backgroundColor: "#EFF6FF",
    borderColor: "#BFDBFE",
  },
  actionBtnInfoText: { color: "#1E3A8A" },
  actionBtnPrimary: {
    backgroundColor: "#ECFDF5",
    borderColor: "#A7F3D0",
  },
  actionBtnPrimaryText: { color: "#047857" },
  actionBtnNeutral: {
    backgroundColor: "#FFFFFF",
    borderColor: "#CBD5E1",
  },
  actionBtnNeutralText: { color: "#0F172A" },
  actionBtnDanger: {
    backgroundColor: "#FEF2F2",
    borderColor: "#FECACA",
  },
  actionBtnDangerText: { color: "#DC2626" },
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