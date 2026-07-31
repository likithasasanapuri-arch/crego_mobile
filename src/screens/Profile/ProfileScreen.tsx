import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Alert,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../../navigation/AppNavigator";
import { axiosClient } from "../../api/axios";

import { ProfileCtx } from "./ProfileContext";
import { ProfileTab, NAV_ITEMS } from "./types";
import { styles } from "./styles";

import ProfileInfo from "./components/ProfileInfo";
import SecurityInfo from "./components/SecurityInfo";
import IdentityInfo from "./components/IdentityInfo";
import BankInfo from "./components/BankInfo";
import AddressesInfo from "./components/AddressesInfo";
import FeedbackInfo from "./components/FeedbackInfo";
import SupportInfo from "./components/SupportInfo";
import BlacklistInfo from "./components/BlacklistInfo";

export default function ProfileScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [activeTab, setActiveTab] = useState<ProfileTab>("profile");

  // Live profile state
  const [profileUser, setProfileUser] = useState<Record<string, any>>({});
  const [profileBanks, setProfileBanks] = useState<any[]>([]);
  const [profileAddresses, setProfileAddresses] = useState<any[]>([]);
  const [profileWallet, setProfileWallet] = useState<Record<string, any>>({});
  const [profileLoading, setProfileLoading] = useState(false);

  const fetchProfile = useCallback(async () => {
    setProfileLoading(true);
    try {
      const resp = await axiosClient.get("/auth/profile");
      const data = resp.data;
      if (data?.accounts?.[0]) {
        setProfileUser(data.accounts[0].user || {});
        setProfileBanks(data.banks || data.accounts[0].banks || []);
        setProfileAddresses(data.accounts[0].addresses || []);
      }
      if (data?.wallet) setProfileWallet(data.wallet);
    } catch (err) {
      console.log("[Profile] API error, using defaults:", err);
    } finally {
      setProfileLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const activeNav = NAV_ITEMS.find((n) => n.key === activeTab)!;

  const handleLogout = () => {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign Out",
        style: "destructive",
        onPress: () =>
          navigation.reset({ index: 0, routes: [{ name: "Landing" }] }),
      },
    ]);
  };

  const renderContent = () => {
    switch (activeTab) {
      case "profile":    return <ProfileInfo />;
      case "security":   return <SecurityInfo />;
      case "identity":   return <IdentityInfo />;
      case "bank":       return <BankInfo />;
      case "addresses":  return <AddressesInfo />;
      case "feedback":   return <FeedbackInfo />;
      case "support":    return <SupportInfo />;
      case "blacklist":  return <BlacklistInfo />;
      default:           return <ProfileInfo />;
    }
  };

  const userName = profileUser.Name || profileUser.owner_name || profileUser.full_name || "User";
  const initials = userName.split(" ").slice(0, 2).map((w: string) => w[0]).join("").toUpperCase() || "U";
  const bizName = profileUser.business_name || profileUser.trade_name || "";
  const cregoId = profileUser.Crego_Id || "";
  const walletBalance = profileWallet.available_balance || 0;

  return (
    <ProfileCtx.Provider value={{
      user: profileUser,
      banks: profileBanks,
      addresses: profileAddresses,
      wallet: profileWallet,
      loading: profileLoading,
      refetch: fetchProfile,
    }}>
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.userRow}>
          <View style={styles.avatarSmall}>
            <Text style={styles.avatarSmallText}>{initials}</Text>
          </View>
          <View>
            <Text style={styles.headerName}>{userName}</Text>
            <Text style={styles.headerBiz}>
              {[bizName, cregoId].filter(Boolean).join(" · ") || "Crego Account"}
            </Text>
          </View>
        </View>

        {/* Wallet chip */}
        <View style={styles.walletChip}>
          <Text style={styles.walletIcon}>🏦</Text>
          <View>
            <Text style={styles.walletLabel}>Crego Wallet</Text>
            <Text style={styles.walletBalance}>₹{Number(walletBalance).toLocaleString("en-IN")}</Text>
          </View>
        </View>
      </View>

      {/* Nav pills – horizontal scrollable like tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.navScrollWrap}
        contentContainerStyle={styles.navScrollContent}
      >
        {NAV_ITEMS.map((item) => (
          <TouchableOpacity
            key={item.key}
            style={[styles.navPill, activeTab === item.key && styles.navPillActive]}
            onPress={() => setActiveTab(item.key)}
          >
            <item.Icon size={14} color={activeTab === item.key ? "#FFFFFF" : "#6B7280"} />
            <Text style={[styles.navPillLabel, activeTab === item.key && styles.navPillLabelActive]}>
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Section title */}
      <View style={styles.sectionHeader}>
        <activeNav.Icon size={18} color="#1F2937" />
        <Text style={styles.sectionHeaderTitle}>{activeNav.label}</Text>
      </View>

      {/* Content */}
      <View style={styles.content}>{renderContent()}</View>

      {/* Sign Out */}
      <TouchableOpacity style={styles.signOutBtn} onPress={handleLogout}>
        <Text style={styles.signOutBtnText}>Sign Out</Text>
      </TouchableOpacity>
    </SafeAreaView>
    </ProfileCtx.Provider>
  );
}