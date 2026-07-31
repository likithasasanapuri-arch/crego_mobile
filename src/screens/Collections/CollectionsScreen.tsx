import React, { useEffect, useState } from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Modal,
  DeviceEventEmitter,
} from "react-native";
import { ChevronDown, LayoutDashboard, Landmark, ClipboardList, UserRound } from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../../navigation/AppNavigator";
import { axiosClient, setActiveAccount } from "../../api/axios";
import AccountSwitcher from "./AccountSwitcher";

// Inlined to avoid depending on a utils path that may not exist in this
// project yet. Swap this out for a shared import if you have one elsewhere.
const formatCregoId = (id?: string) => (id ? id.toUpperCase() : "");

import DashboardTab from "./Dashboard/DashboardTab";
import ChequePaymentTab from "./ChequePaymentTab";
import OrdersTab from "./orders/OrdersTab";
import ProfileScreen from "../Profile/ProfileScreen";

export type CollectionsBottomTabParamList = {
  Dashboard: undefined;
  "Cheque Payments": { type?: "collect" | "give" } | undefined;
  Orders: undefined;
  Profile: undefined;
};

const Tab = createBottomTabNavigator<CollectionsBottomTabParamList>();

/* ── Shared Collections Header ── */
function CollectionsHeader() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const [accounts, setAccounts] = useState<any[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [switcherOpen, setSwitcherOpen] = useState(false);

  const currentAccount = accounts[selectedIndex] || {};
  const user = currentAccount?.user || {};
  const ctmScore = Number(user?.ctm_score ?? user?.ctmScore ?? currentAccount?.ctm_score ?? currentAccount?.ctmScore ?? 0);
  const businessName = user?.Gstin?.trade_name || user?.Gstin?.bussiness_name || user?.Name;

  const loadProfile = () => {
    setLoading(true);
    axiosClient
      .get("/auth/profile")
      .then((res) => {
        const data = res.data;
        setAccounts(Array.isArray(data?.accounts) ? data.accounts : []);
      })
      .catch(() => {
        // Non-fatal — header just shows placeholders below.
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadProfile();
    const sub = DeviceEventEmitter.addListener("account:switched", loadProfile);
    return () => sub.remove();
  }, []);

  const handleSelectAccount = async (index: number) => {
    const account = accounts[index];
    if (!account) return;
    setSelectedIndex(index);
    setSwitcherOpen(false);
    await setActiveAccount(
      String(account.id || account.user?.account_id || ""),
      String(account.user?.Crego_Id || account.crego_id || "")
    );
    // Let other screens (Dashboard, Orders, Cheque Payments) know to refetch
    // for the newly active account.
    DeviceEventEmitter.emit("account:switched");
  };

  return (
    <View style={headerStyles.wrap}>
      <View style={headerStyles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#5B5EA6" />
        <TouchableOpacity style={headerStyles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={headerStyles.backArrow}>←</Text>
        </TouchableOpacity>
        <View style={headerStyles.titleArea}>
          <Text style={headerStyles.logo}>
            <Text style={headerStyles.logoGreen}>crego</Text>
          </Text>
          <Text style={headerStyles.logoSub}>Collections</Text>
          <View style={headerStyles.livePill}>
            <View style={headerStyles.liveDot} />
            <Text style={headerStyles.liveText}>Live</Text>
          </View>
        </View>

        <View style={headerStyles.headerSpacer} />
      </View>

      {/* Profile card — Crego ID / name / CTM score all on one row, tap to switch accounts */}
      <TouchableOpacity style={headerStyles.profileCard} activeOpacity={0.7} onPress={() => setSwitcherOpen(true)}>
        <View style={headerStyles.avatarCircle}>
          <Text style={headerStyles.avatarInitial}>
            {(businessName || user?.Name || "U").charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={headerStyles.profileTextWrap}>
          <Text style={headerStyles.profileCregoId}>
            {loading ? "Loading…" : formatCregoId(user?.Crego_Id) || "—"}
          </Text>
          {businessName ? (
            <Text style={headerStyles.profileName} numberOfLines={1}>
              {businessName}
            </Text>
          ) : null}
        </View>
        <View style={headerStyles.ctmBadge}>
          <Text style={headerStyles.ctmBadgeValue}>{loading ? "…" : ctmScore}</Text>
          <Text style={headerStyles.ctmBadgeLabel}>CTM</Text>
        </View>
        {accounts.length > 1 && <ChevronDown size={16} color="rgba(255,255,255,0.75)" />}
      </TouchableOpacity>

      {/* Account switcher panel */}
      <Modal
        visible={switcherOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setSwitcherOpen(false)}
      >
        <TouchableOpacity
          style={headerStyles.modalBackdrop}
          activeOpacity={1}
          onPress={() => setSwitcherOpen(false)}
        >
          <TouchableOpacity activeOpacity={1} style={headerStyles.modalCard}>
            <View style={headerStyles.modalHeader}>
              <Text style={headerStyles.modalCregoId}>{formatCregoId(user?.Crego_Id) || "—"}</Text>
              {businessName ? <Text style={headerStyles.modalName}>{businessName}</Text> : null}
              <Text style={headerStyles.modalCtm}>
                CTM Score <Text style={{ fontWeight: "800" }}>{ctmScore}</Text>/100
              </Text>
            </View>

            <AccountSwitcher
              accounts={accounts}
              selectedIndex={selectedIndex}
              onSelectAccount={handleSelectAccount}
              onClose={() => setSwitcherOpen(false)}
            />

            {accounts.length <= 1 && (
              <Text style={headerStyles.singleAccountHint}>You only have one account on this device.</Text>
            )}
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const headerStyles = StyleSheet.create({
  wrap: { backgroundColor: "#5B5EA6" },
  container: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 10,
    gap: 8,
  },
  backBtn: {
    width: 32,
    height: 32,
    justifyContent: "center",
    alignItems: "center",
  },
  backArrow: { color: "#fff", fontSize: 20, fontWeight: "bold" },
  titleArea: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8 },
  logo: { fontSize: 14, fontWeight: "900", color: "#fff" },
  logoGreen: { color: "#86EFAC" },
  logoSub: { fontSize: 14, fontWeight: "700", color: "#fff" },
  livePill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#4C1D95",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 99,
    gap: 4,
  },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#86EFAC" },
  liveText: { color: "#fff", fontSize: 10, fontWeight: "700" },
  headerSpacer: { width: 32 },

  ctmBadge: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.14)",
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    minWidth: 38,
  },
  ctmBadgeValue: { fontSize: 13, fontWeight: "900", color: "#fff", lineHeight: 15 },
  ctmBadgeLabel: { fontSize: 7, fontWeight: "700", color: "rgba(255,255,255,0.7)", letterSpacing: 0.4, marginTop: 1 },

  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginHorizontal: 14,
    marginBottom: 12,
    padding: 10,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
  },
  avatarCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitial: { fontSize: 14, fontWeight: "800", color: "#fff" },
  profileTextWrap: { flex: 1 },
  profileCregoId: { fontSize: 13, fontWeight: "800", color: "#fff" },
  profileName: { fontSize: 11, color: "rgba(255,255,255,0.75)", marginTop: 1 },

  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15,23,42,0.5)",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  modalCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    overflow: "hidden",
    paddingBottom: 8,
  },
  modalHeader: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  modalCregoId: { fontSize: 13, fontWeight: "800", color: "#0F172A" },
  modalName: { fontSize: 12, color: "#64748B", marginTop: 2 },
  modalCtm: { fontSize: 12, color: "#059669", marginTop: 6, fontWeight: "600" },
  singleAccountHint: {
    fontSize: 12,
    color: "#94A3B8",
    textAlign: "center",
    paddingVertical: 16,
  },
});

/* ── Tab Icon ── */
function TabIcon({ Icon, focused }: { Icon: React.ComponentType<{ size?: number; color?: string }>; focused: boolean }) {
  return (
    <View style={[tabIconStyles.wrap, focused && tabIconStyles.wrapActive]}>
      <Icon size={20} color={focused ? "#6D28D9" : "#9CA3AF"} />
    </View>
  );
}

const tabIconStyles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    justifyContent: "center",
    width: 44,
    height: 36,
    borderRadius: 10,
  },
  wrapActive: { backgroundColor: "#EDE9FE" },
});

/* ── Wrapper with shared header ── */
function withHeader(ScreenComponent: React.ComponentType<any>) {
  return function WrappedScreen(props: any) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: "#5B5EA6" }}>
        <CollectionsHeader />
        <ScreenComponent {...props} />
      </SafeAreaView>
    );
  };
}

const DashboardWithHeader = withHeader(DashboardTab);
const ChequePaymentWithHeader = withHeader(ChequePaymentTab);
const OrdersWithHeader = withHeader(OrdersTab);

/* ── Main Collections Screen = Bottom Tabs ── */
export default function CollectionsScreen() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: "#6D28D9",
        tabBarInactiveTintColor: "#9CA3AF",
        tabBarStyle: styles.tabBar,
        tabBarLabelStyle: styles.tabBarLabel,
        tabBarIcon: ({ focused }) => {
          const iconMap: Record<string, React.ComponentType<{ size?: number; color?: string }>> = {
            Dashboard: LayoutDashboard,
            "Cheque Payments": Landmark,
            Orders: ClipboardList,
            Profile: UserRound,
          };
          const Icon = iconMap[route.name] || ClipboardList;
          return <TabIcon Icon={Icon} focused={focused} />;
        },
      })}
    >
      <Tab.Screen name="Dashboard" component={DashboardWithHeader} />
      <Tab.Screen name="Cheque Payments" component={ChequePaymentWithHeader} />
      <Tab.Screen name="Orders" component={OrdersWithHeader} />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ tabBarIcon: ({ focused }) => <TabIcon Icon={UserRound} focused={focused} /> }}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    height: 64,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
    paddingBottom: 8,
    paddingTop: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 10,
  },
  tabBarLabel: {
    fontSize: 10,
    fontWeight: "700",
  },
});