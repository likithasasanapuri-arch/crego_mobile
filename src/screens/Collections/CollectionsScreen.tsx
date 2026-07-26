import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../../navigation/AppNavigator";

import DashboardTab from "./Dashboard/DashboardTab";
import ChequePaymentTab from "./ChequePaymentTab";
import OrdersTab from "./orders/OrdersTab";
import ProfileScreen from "../Profile/ProfileScreen";

export type CollectionsBottomTabParamList = {
  Dashboard: undefined;
  "Cheque Payments": undefined;
  Orders: undefined;
  Profile: undefined;
};

const Tab = createBottomTabNavigator<CollectionsBottomTabParamList>();

/* ── Shared Collections Header ── */
function CollectionsHeader() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  return (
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
      <View style={headerStyles.rightInfo}>
        <Text style={headerStyles.ctmLabel}>CTM SCORE</Text>
        <Text style={headerStyles.ctmScore}>76</Text>
      </View>
    </View>
  );
}

const headerStyles = StyleSheet.create({
  container: {
    backgroundColor: "#5B5EA6",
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
  rightInfo: { alignItems: "flex-end" },
  ctmLabel: { fontSize: 8, color: "rgba(255,255,255,0.7)", fontWeight: "700", letterSpacing: 0.5 },
  ctmScore: { fontSize: 14, fontWeight: "900", color: "#fff" },
});

/* ── Tab Icon ── */
function TabIcon({ icon, focused, label }: { icon: string; focused: boolean; label: string }) {
  return (
    <View style={[tabIconStyles.wrap, focused && tabIconStyles.wrapActive]}>
      <Text style={tabIconStyles.icon}>{icon}</Text>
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
  icon: { fontSize: 20 },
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
          const iconMap: Record<string, string> = {
            Dashboard: "📊",
            "Cheque Payments": "💳",
            Orders: "📋",
            Profile: "👤",
          };
          return (
            <TabIcon
              icon={iconMap[route.name] || "📄"}
              focused={focused}
              label={route.name}
            />
          );
        },
      })}
    >
      <Tab.Screen name="Dashboard" component={DashboardWithHeader} />
      <Tab.Screen name="Cheque Payments" component={ChequePaymentWithHeader} />
      <Tab.Screen name="Orders" component={OrdersWithHeader} />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ tabBarIcon: ({ focused }) => <TabIcon icon="👤" focused={focused} label="Profile" /> }}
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
