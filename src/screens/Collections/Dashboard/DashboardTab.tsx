import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { axiosClient, setActiveAccount } from "../../../api/axios";

import NotificationBanner from "./components/NotificationBanner";
import ChecklistCard from "./components/ChecklistCard";
import CTMCard from "./components/CTMCard";
import OrdersList from "./components/OrdersList";
import BarChart from "./components/BarChart";
import ShopSwitcherSheet from "./components/ShopSwitcherSheet";

import { DashboardDrawerMode, DashboardOrder, DashboardTab as TabKey, ShopAccount } from "./dashboard-types";
import {
  buildProfileChecklist,
  formatCurrency,
  getChartSeries,
  getNotificationCounts,
  getOrderStatusCounts,
  mapDashboardOrder,
} from "./dashboard-utils";

// ── Component ─────────────────────────────────────────────────────────────
export default function DashboardTab() {
  const navigation = useNavigation<any>();

  // Multi-shop state
  const [accounts, setAccounts] = useState<ShopAccount[]>([]);
  const [rawAccounts, setRawAccounts] = useState<any[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [shopSheetVisible, setShopSheetVisible] = useState(false);

  // Orders / stats
  const [receivables, setReceivables] = useState<DashboardOrder[]>([]);
  const [payables, setPayables] = useState<DashboardOrder[]>([]);
  const [walletBalance, setWalletBalance] = useState(0);
  const [ctmScore, setCtmScore] = useState(0);
  const [isBusiness, setIsBusiness] = useState(false);
  const [rawUser, setRawUser] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const currentAccount = rawAccounts[selectedIndex] || {};
  const accountId = currentAccount?.id;

  // ── Data fetching ─────────────────────────────────────────────────────
  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      // 1. Profile: all accounts (multi-shop) + wallet + CTM
      const profileResp = await axiosClient.get("/auth/profile");
      const profileData = profileResp.data;
      const accts: any[] = profileData?.accounts || [];
      setRawAccounts(accts);

      setAccounts(
        accts.map((acct: any, idx: number) => {
          const u = acct.user || {};
          return {
            id: acct.id ?? idx,
            name: u.business_name || u.trade_name || u.Name || `Firm ${idx + 1}`,
            cregoId: u.Crego_Id,
            isBusiness: Boolean(u.Gstin?.gstin_number),
            ctmScore: Number(u.ctm_score ?? acct.ctmScore ?? 0),
            walletBalance: Number(acct.wallet?.available_balance ?? 0),
          };
        })
      );

      const acct = accts[selectedIndex] || accts[0] || {};
      const user = acct.user || profileData?.user || {};
      setRawUser(user);
      setIsBusiness(Boolean(user?.Gstin?.gstin_number));
      setWalletBalance(Number(acct.wallet?.available_balance || profileData?.wallet?.available_balance || 0));
      setCtmScore(Number(user?.ctm_score ?? acct?.ctmScore ?? 0));

      // Persist active account so the request interceptor injects
      // x-crego-account-id and x-crego-id on the subsequent orders call
      const activeAccountId = acct?.id ? String(acct.id) : null;
      const activeCregoId = user?.Crego_Id ? String(user.Crego_Id) : null;
      await setActiveAccount(activeAccountId, activeCregoId);

      // 2. Orders — API returns { success, data: [...], pagination: {...} }
      const ordersResp = await axiosClient.get("/orders");
      const list: any[] = Array.isArray(ordersResp.data?.data)
        ? ordersResp.data.data
        : Array.isArray(ordersResp.data)
        ? ordersResp.data
        : [];

      const mapped = list.map((o) => mapDashboardOrder(o, acct?.id));
      // orderType can be 'collect'/'receive' (receivables) or 'give'/'send' (payables)
      setReceivables(mapped.filter((o) => o.orderType === "collect" || o.orderType === "receive"));
      setPayables(mapped.filter((o) => o.orderType === "give" || o.orderType === "send"));
    } catch (err: any) {
      console.error("[Dashboard] API error:", err?.response?.data || err?.message || err);
      setError("Could not load dashboard data. Pull down to retry.");
    }
  }, [selectedIndex]);

  useEffect(() => {
    setLoading(true);
    fetchAll().finally(() => setLoading(false));
  }, [fetchAll]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchAll();
    setRefreshing(false);
  };

  // ── Derived data ────────────────────────────────────────────────────────
  const totalReceivables = useMemo(() => receivables.reduce((s, o) => s + o.totalAmountValue, 0), [receivables]);
  const totalPayables = useMemo(() => payables.reduce((s, o) => s + o.totalAmountValue, 0), [payables]);

  const receivablesChart = useMemo(() => getChartSeries(receivables), [receivables]);
  const payablesChart = useMemo(() => getChartSeries(payables), [payables]);
  const receivablesCounts = useMemo(() => getOrderStatusCounts(receivables), [receivables]);
  const payablesCounts = useMemo(() => getOrderStatusCounts(payables), [payables]);

  const checklist = useMemo(() => buildProfileChecklist(rawUser, isBusiness), [rawUser, isBusiness]);
  const notifications = useMemo(() => getNotificationCounts(payables, receivables), [payables, receivables]);
  const combinedOrdersLength = receivables.length + payables.length;

  // ── Action handling ───────────────────────────────────────────────────
  // Wire this up to your reusable edit-order drawer/screen once it exists.
  // Mirrors the web app's onAction(order, action, mode) signature so the
  // same business logic can be shared between platforms.
  const handleOrderAction = useCallback(
    (order: DashboardOrder, action: string, mode: DashboardDrawerMode) => {
      navigation.navigate("EditOrder", {
        orderId: order.orderId,
        order: order.rawData,
        mode,
        action,
        accountId,
      });
    },
    [navigation, accountId]
  );

  const handleViewAllOrders = useCallback(
    (tab: TabKey) => {
      navigation.navigate("Orders", { tab });
    },
    [navigation]
  );

  return (
    <ScrollView
      style={styles.container}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#6D28D9" />}
    >
      {loading && (
        <View style={styles.loaderBar}>
          <ActivityIndicator color="#6D28D9" size="small" />
          <Text style={styles.loaderBarText}> Syncing with backend server...</Text>
        </View>
      )}

      {error && !loading && (
        <View style={styles.errorBar}>
          <Text style={styles.errorBarText}>⚠️  {error}</Text>
        </View>
      )}

      {/* MULTI-SHOP SWITCHER TRIGGER */}
      {accounts.length > 1 && (
        <View style={styles.shopSwitchRow}>
          <TouchableOpacity style={styles.shopSwitchBtn} onPress={() => setShopSheetVisible(true)} activeOpacity={0.8}>
            <Text style={styles.shopSwitchText}>View All {accounts.length} FIRMS ▾</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* WELCOME BANNER */}
      {rawUser?.Name ? (
        <View style={styles.welcomeBanner}>
          <View>
            <Text style={styles.welcomeGreet}>Welcome back 👋</Text>
            <Text style={styles.welcomeName}>
              {accounts[selectedIndex]?.name || rawUser.Name}
            </Text>
            {accounts[selectedIndex]?.cregoId ? (
              <Text style={styles.welcomeCregoId}>Crego ID: {accounts[selectedIndex]?.cregoId}</Text>
            ) : null}
          </View>
          {walletBalance > 0 && (
            <View style={styles.walletChip}>
              <Text style={styles.walletLabel}>Wallet</Text>
              <Text style={styles.walletAmount}>{formatCurrency(walletBalance)}</Text>
            </View>
          )}
        </View>
      ) : null}

      {/* NOTIFICATION BANNER */}
      <NotificationBanner
        acceptCount={notifications.acceptCount}
        uploadOrdersCount={notifications.uploadOrdersCount}
        uploadChequesCount={notifications.uploadChequesCount}
        onViewAll={() => handleViewAllOrders("payables")}
      />

      {/* STATS CARDS */}
      <View style={styles.statsRow}>
        <View style={[styles.statCard, styles.statCardReceive]}>
          <View style={styles.statHeader}>
            <View style={styles.statIconWrap}>
              <Text style={styles.statIcon}>📥</Text>
            </View>
            <View style={styles.statTrendGreen}>
              <Text style={styles.statTrendText}>↙ IN</Text>
            </View>
          </View>
          <Text style={styles.statLabel}>Total Receivables</Text>
          <Text style={styles.statAmount}>{formatCurrency(totalReceivables)}</Text>
          <Text style={styles.statOrders}>{receivables.length} orders</Text>
        </View>

        <View style={[styles.statCard, styles.statCardPay]}>
          <View style={styles.statHeader}>
            <View style={styles.statIconWrap}>
              <Text style={styles.statIcon}>📤</Text>
            </View>
            <View style={styles.statTrendRed}>
              <Text style={styles.statTrendText}>↗ OUT</Text>
            </View>
          </View>
          <Text style={styles.statLabel}>Total Payables</Text>
          <Text style={styles.statAmount}>{formatCurrency(totalPayables)}</Text>
          <Text style={styles.statOrders}>{payables.length} orders</Text>
        </View>
      </View>

      {/* CTM + CHECKLIST */}
      <View style={styles.section}>
        <CTMCard score={ctmScore} combinedOrdersLength={combinedOrdersLength} />
      </View>
      <View style={styles.section}>
        <ChecklistCard items={checklist} />
      </View>

      {/* QUICK ACTIONS */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.quickActionsRow}>
          <TouchableOpacity
            style={styles.quickCard}
            onPress={() => navigation.navigate("Cheque Payments")}
            activeOpacity={0.85}
          >
            <Image
              source={require("../../../assets/images/ChatGPT.png")}
              style={styles.quickCardImage}
              resizeMode="contain"
            />
            <Text style={styles.quickCardTitle}>Collect Cheque</Text>
            <Text style={styles.quickCardDesc}>Receive payment from a party via cheque.</Text>
            <View style={styles.quickCardBtn}>
              <Text style={styles.quickCardBtnText}>Collect Cheque</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickCard}
            onPress={() => navigation.navigate("Cheque Payments")}
            activeOpacity={0.85}
          >
            <Image
              source={require("../../../assets/images/chatgpt_give.png")}
              style={styles.quickCardImage}
              resizeMode="contain"
            />
            <Text style={styles.quickCardTitle}>Give Cheque</Text>
            <Text style={styles.quickCardDesc}>Make payment to a party via cheque.</Text>
            <View style={[styles.quickCardBtn, styles.quickCardBtnGive]}>
              <Text style={styles.quickCardBtnText}>Give Cheque</Text>
            </View>
          </TouchableOpacity>
        </View>
      </View>

      {/* ORDERS: RECEIVABLES / PAYABLES TABS WITH ACTIONS */}
      <OrdersList
        receivables={receivables}
        payables={payables}
        loading={loading}
        accountId={accountId}
        onAction={handleOrderAction}
        onViewAll={handleViewAllOrders}
      />

      {/* CHARTS */}
      <View style={styles.section}>
        <BarChart
          title="Receivables by Month"
          series={receivablesChart}
          barColor="#7cb593"
          statusCounts={receivablesCounts}
          totalOrders={receivables.length}
        />
      </View>
      <View style={styles.section}>
        <BarChart
          title="Payables by Month"
          series={payablesChart}
          barColor="#ef4444"
          statusCounts={payablesCounts}
          totalOrders={payables.length}
        />
      </View>

      <View style={{ height: 30 }} />

      <ShopSwitcherSheet
        visible={shopSheetVisible}
        accounts={accounts}
        selectedIndex={selectedIndex}
        onSelect={setSelectedIndex}
        onClose={() => setShopSheetVisible(false)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F3F4F6" },
  loaderBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#EDE9FE",
    paddingVertical: 6,
    gap: 6,
  },
  loaderBarText: { fontSize: 11, color: "#6D28D9", fontWeight: "700" },
  errorBar: {
    backgroundColor: "#FEF2F2",
    borderLeftWidth: 3,
    borderLeftColor: "#EF4444",
    paddingVertical: 8,
    paddingHorizontal: 14,
    marginHorizontal: 16,
    marginTop: 10,
    borderRadius: 8,
  },
  errorBarText: { fontSize: 12, color: "#B91C1C", fontWeight: "600" },
  shopSwitchRow: { alignItems: "flex-end", marginHorizontal: 16, marginTop: 12 },
  shopSwitchBtn: {
    borderWidth: 1,
    borderColor: "#10B981",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  shopSwitchText: { fontSize: 12, fontWeight: "700", color: "#10B981" },
  welcomeBanner: {
    backgroundColor: "#5B5EA6",
    marginHorizontal: 16,
    marginTop: 14,
    borderRadius: 14,
    padding: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  welcomeGreet: { fontSize: 11, color: "rgba(255,255,255,0.75)", fontWeight: "600", marginBottom: 2 },
  welcomeName: { fontSize: 16, color: "#FFFFFF", fontWeight: "800" },
  welcomeCregoId: { fontSize: 10, color: "rgba(255,255,255,0.65)", marginTop: 2 },
  walletChip: { backgroundColor: "rgba(255,255,255,0.15)", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, alignItems: "center" },
  walletLabel: { fontSize: 9, color: "rgba(255,255,255,0.75)", fontWeight: "700", letterSpacing: 0.5, marginBottom: 2 },
  walletAmount: { fontSize: 15, color: "#86EFAC", fontWeight: "900" },
  statsRow: { flexDirection: "row", gap: 12, padding: 16, paddingBottom: 8 },
  statCard: { flex: 1, borderRadius: 16, padding: 14 },
  statCardReceive: { backgroundColor: "#ECFDF5", borderWidth: 1, borderColor: "#A7F3D0" },
  statCardPay: { backgroundColor: "#FEF2F2", borderWidth: 1, borderColor: "#FECACA" },
  statHeader: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
  statIconWrap: { width: 32, height: 32, borderRadius: 8, backgroundColor: "rgba(255,255,255,0.7)", alignItems: "center", justifyContent: "center" },
  statIcon: { fontSize: 16 },
  statTrendGreen: { backgroundColor: "#D1FAE5", paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, justifyContent: "center" },
  statTrendRed: { backgroundColor: "#FEE2E2", paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, justifyContent: "center" },
  statTrendText: { fontSize: 9, fontWeight: "800", color: "#374151" },
  statLabel: { fontSize: 10, color: "#6B7280", fontWeight: "600", marginBottom: 4 },
  statAmount: { fontSize: 22, fontWeight: "900", color: "#111827", marginBottom: 2 },
  statOrders: { fontSize: 10, color: "#6B7280", marginTop: 2 },
  section: { marginHorizontal: 16, marginBottom: 12 },
  sectionTitle: { fontSize: 14, fontWeight: "700", color: "#374151", marginBottom: 10, marginTop: 8 },
  quickActionsRow: { flexDirection: "row", gap: 12 },
  quickCard: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  quickCardImage: { width: 64, height: 64, marginBottom: 8 },
  quickCardTitle: { fontSize: 13, fontWeight: "700", color: "#1F2937", textAlign: "center", marginBottom: 4 },
  quickCardDesc: { fontSize: 10, color: "#6B7280", textAlign: "center", lineHeight: 14, marginBottom: 12 },
  quickCardBtn: { backgroundColor: "#6D28D9", borderRadius: 8, paddingVertical: 7, paddingHorizontal: 12, width: "100%", alignItems: "center" },
  quickCardBtnGive: { backgroundColor: "#059669" },
  quickCardBtnText: { color: "#fff", fontSize: 11, fontWeight: "700" },
});