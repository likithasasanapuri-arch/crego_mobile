import React, { useState, useEffect, createContext, useContext } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  TextInput,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../../navigation/AppNavigator";
import { axiosClient } from "../../api/axios";

type ProfileTab =
  | "profile"
  | "security"
  | "identity"
  | "bank"
  | "addresses"
  | "feedback"
  | "support"
  | "blacklist";

const NAV_ITEMS: { key: ProfileTab; icon: string; label: string }[] = [
  { key: "profile", icon: "👤", label: "Profile" },
  { key: "security", icon: "🔒", label: "Security & Sign In" },
  { key: "identity", icon: "🪪", label: "GST / Aadhaar Details" },
  { key: "bank", icon: "🏦", label: "Bank Information" },
  { key: "addresses", icon: "📍", label: "Addresses" },
  { key: "feedback", icon: "⭐", label: "Feedback" },
  { key: "support", icon: "🎧", label: "Raise a Support" },
  { key: "blacklist", icon: "🚫", label: "BlackList" },
];

/* ─── Profile Context ─── */
interface ProfileData {
  user: Record<string, any>;
  banks: any[];
  addresses: any[];
  wallet: Record<string, any>;
  loading: boolean;
}

const ProfileCtx = createContext<ProfileData>({
  user: {},
  banks: [],
  addresses: [],
  wallet: {},
  loading: false,
});

const useProfileData = () => useContext(ProfileCtx);

/* ─── Sub-section renderers ─── */

function ProfileInfo() {
  const { user, loading } = useProfileData();

  const name: string = user.Name || user.owner_name || user.full_name || "";
  const initials = name
    .split(" ")
    .slice(0, 2)
    .map((w: string) => w[0])
    .join("")
    .toUpperCase() || "U";

  return (
    <ScrollView style={subStyles.scroll} showsVerticalScrollIndicator={false}>
      {loading && (
        <View style={{ alignItems: "center", paddingVertical: 12 }}>
          <ActivityIndicator color="#6D28D9" />
        </View>
      )}

      <View style={subStyles.card}>
        <View style={subStyles.avatarLarge}>
          <Text style={subStyles.avatarLetters}>{initials}</Text>
        </View>
        <TouchableOpacity style={subStyles.uploadBtn}>
          <Text style={subStyles.uploadBtnText}>Upload Image</Text>
        </TouchableOpacity>
      </View>

      <View style={subStyles.card}>
        <Text style={subStyles.cardTitle}>Contact Information</Text>
        <View style={subStyles.fieldRow}>
          <Text style={subStyles.fieldLabel}>Mobile Number</Text>
          <Text style={subStyles.fieldValue}>{user.PhoneNumber ? `+91 ${user.PhoneNumber}` : "—"}</Text>
        </View>
        <View style={[subStyles.fieldRow, { borderBottomWidth: 0 }]}>
          <Text style={subStyles.fieldLabel}>Email Address</Text>
          <Text style={subStyles.fieldValue}>{user.email || "—"}</Text>
        </View>
      </View>

      {user.account_type === "business" || user.business_name ? (
        <View style={subStyles.card}>
          <Text style={subStyles.cardTitle}>Business Information</Text>
          <View style={subStyles.fieldRow}>
            <Text style={subStyles.fieldLabel}>Business Name</Text>
            <Text style={subStyles.fieldValue}>{user.business_name || "—"}</Text>
          </View>
          <View style={subStyles.fieldRow}>
            <Text style={subStyles.fieldLabel}>Owner Name</Text>
            <Text style={subStyles.fieldValue}>{user.owner_name || "—"}</Text>
          </View>
          <View style={subStyles.fieldRow}>
            <Text style={subStyles.fieldLabel}>Trade Name</Text>
            <Text style={subStyles.fieldValue}>{user.trade_name || "—"}</Text>
          </View>
          <View style={[subStyles.fieldRow, { borderBottomWidth: 0 }]}>
            <Text style={subStyles.fieldLabel}>Nature of Business</Text>
            <Text style={subStyles.fieldValue}>{user.nature_of_business || "—"}</Text>
          </View>
        </View>
      ) : null}

      <View style={subStyles.card}>
        <Text style={subStyles.cardTitle}>Crego ID</Text>
        <View style={[subStyles.fieldRow, { borderBottomWidth: 0 }]}>
          <Text style={subStyles.fieldLabel}>CREGO ID</Text>
          <Text style={[subStyles.fieldValue, { color: "#6D28D9", fontWeight: "800" }]}>
            {user.Crego_Id || "—"}
          </Text>
        </View>
      </View>
      <View style={{ height: 30 }} />
    </ScrollView>
  );
}

function SecurityInfo() {
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");

  return (
    <ScrollView style={subStyles.scroll} showsVerticalScrollIndicator={false}>
      <View style={subStyles.card}>
        <Text style={subStyles.cardTitle}>Login Methods</Text>
        <View style={subStyles.fieldRow}>
          <Text style={subStyles.fieldLabel}>Phone OTP</Text>
          <View style={subStyles.greenBadge}><Text style={subStyles.greenBadgeText}>Active ✅</Text></View>
        </View>
        <View style={[subStyles.fieldRow, { borderBottomWidth: 0 }]}>
          <Text style={subStyles.fieldLabel}>Email Password</Text>
          <View style={subStyles.greenBadge}><Text style={subStyles.greenBadgeText}>Set ✅</Text></View>
        </View>
      </View>

      <View style={subStyles.card}>
        <Text style={subStyles.cardTitle}>Change Password</Text>
        <Text style={subStyles.inputLabel}>Current Password</Text>
        <TextInput style={subStyles.input} secureTextEntry value={currentPw} onChangeText={setCurrentPw} placeholder="Enter current password" />
        <Text style={subStyles.inputLabel}>New Password</Text>
        <TextInput style={subStyles.input} secureTextEntry value={newPw} onChangeText={setNewPw} placeholder="Enter new password" />
        <Text style={subStyles.inputLabel}>Confirm New Password</Text>
        <TextInput style={subStyles.input} secureTextEntry value={confirmPw} onChangeText={setConfirmPw} placeholder="Confirm new password" />
        <TouchableOpacity style={subStyles.saveBtn} onPress={() => Alert.alert("Password", "Password updated successfully!")}>
          <Text style={subStyles.saveBtnText}>Update Password</Text>
        </TouchableOpacity>
      </View>
      <View style={{ height: 30 }} />
    </ScrollView>
  );
}

function IdentityInfo() {
  return (
    <ScrollView style={subStyles.scroll} showsVerticalScrollIndicator={false}>
      <View style={subStyles.card}>
        <Text style={subStyles.cardTitle}>GST Details</Text>
        <View style={subStyles.fieldRow}>
          <Text style={subStyles.fieldLabel}>GSTIN</Text>
          <Text style={subStyles.fieldValue}>27AAAAA1111A1Z1</Text>
        </View>
        <View style={subStyles.fieldRow}>
          <Text style={subStyles.fieldLabel}>Business Name</Text>
          <Text style={subStyles.fieldValue}>Ravikrishna Enterprises</Text>
        </View>
        <View style={subStyles.fieldRow}>
          <Text style={subStyles.fieldLabel}>Date of Registration</Text>
          <Text style={subStyles.fieldValue}>15 Jan 2020</Text>
        </View>
        <View style={subStyles.fieldRow}>
          <Text style={subStyles.fieldLabel}>GST Address</Text>
          <Text style={[subStyles.fieldValue, { flex: 1, textAlign: "right" }]}>24, MG Road, Mumbai 400001</Text>
        </View>
        <View style={[subStyles.fieldRow, { borderBottomWidth: 0 }]}>
          <Text style={subStyles.fieldLabel}>Verification</Text>
          <View style={subStyles.greenBadge}><Text style={subStyles.greenBadgeText}>Verified ✅</Text></View>
        </View>
      </View>

      <View style={subStyles.card}>
        <Text style={subStyles.cardTitle}>Aadhaar Details</Text>
        <View style={subStyles.fieldRow}>
          <Text style={subStyles.fieldLabel}>Aadhaar Number</Text>
          <Text style={subStyles.fieldValue}>**** **** 3456</Text>
        </View>
        <View style={[subStyles.fieldRow, { borderBottomWidth: 0 }]}>
          <Text style={subStyles.fieldLabel}>Verification</Text>
          <View style={subStyles.greenBadge}><Text style={subStyles.greenBadgeText}>Verified ✅</Text></View>
        </View>
      </View>
      <View style={{ height: 30 }} />
    </ScrollView>
  );
}

function BankInfo() {
  return (
    <ScrollView style={subStyles.scroll} showsVerticalScrollIndicator={false}>
      <View style={subStyles.card}>
        <View style={subStyles.bankHeader}>
          <Text style={subStyles.bankName}>HDFC Bank</Text>
          <View style={subStyles.greenBadge}><Text style={subStyles.greenBadgeText}>Primary ✅</Text></View>
        </View>
        <View style={subStyles.fieldRow}>
          <Text style={subStyles.fieldLabel}>Account Holder</Text>
          <Text style={subStyles.fieldValue}>Ravi Krishna</Text>
        </View>
        <View style={subStyles.fieldRow}>
          <Text style={subStyles.fieldLabel}>Account Number</Text>
          <Text style={subStyles.fieldValue}>**** **** 4892</Text>
        </View>
        <View style={subStyles.fieldRow}>
          <Text style={subStyles.fieldLabel}>IFSC Code</Text>
          <Text style={subStyles.fieldValue}>HDFC0001234</Text>
        </View>
        <View style={[subStyles.fieldRow, { borderBottomWidth: 0 }]}>
          <Text style={subStyles.fieldLabel}>Account Type</Text>
          <Text style={subStyles.fieldValue}>Current</Text>
        </View>
      </View>

      <TouchableOpacity style={subStyles.addBtn}>
        <Text style={subStyles.addBtnText}>+ Add Bank Account</Text>
      </TouchableOpacity>
      <View style={{ height: 30 }} />
    </ScrollView>
  );
}

function AddressesInfo() {
  return (
    <ScrollView style={subStyles.scroll} showsVerticalScrollIndicator={false}>
      <View style={subStyles.card}>
        <View style={subStyles.addressHeader}>
          <Text style={subStyles.addressTitle}>Registered Business Address</Text>
          <View style={subStyles.greenBadge}><Text style={subStyles.greenBadgeText}>Primary</Text></View>
        </View>
        <Text style={subStyles.addressText}>24, MG Road, Mumbai{"\n"}Maharashtra - 400001</Text>
        <Text style={subStyles.addressPhone}>📞 +91 98765 43210</Text>
      </View>

      <View style={subStyles.card}>
        <Text style={subStyles.addressTitle}>Pickup Address</Text>
        <Text style={subStyles.addressText}>56, Andheri West, Mumbai{"\n"}Maharashtra - 400058</Text>
        <Text style={subStyles.addressPhone}>📞 +91 98765 43210</Text>
      </View>

      <TouchableOpacity style={subStyles.addBtn}>
        <Text style={subStyles.addBtnText}>+ Add New Address</Text>
      </TouchableOpacity>
      <View style={{ height: 30 }} />
    </ScrollView>
  );
}

function FeedbackInfo() {
  const [rating, setRating] = useState(0);
  const [text, setText] = useState("");

  return (
    <ScrollView style={subStyles.scroll} showsVerticalScrollIndicator={false}>
      <View style={subStyles.card}>
        <Text style={subStyles.cardTitle}>Rate Your Experience</Text>
        <View style={subStyles.starsRow}>
          {[1, 2, 3, 4, 5].map((star) => (
            <TouchableOpacity key={star} onPress={() => setRating(star)}>
              <Text style={[subStyles.star, rating >= star && subStyles.starActive]}>★</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={subStyles.inputLabel}>Your Feedback</Text>
        <TextInput
          style={[subStyles.input, { height: 100, textAlignVertical: "top" }]}
          multiline
          value={text}
          onChangeText={setText}
          placeholder="Share your experience with Crego Collections..."
        />
        <TouchableOpacity style={subStyles.saveBtn} onPress={() => Alert.alert("Thank You!", "Feedback submitted successfully.")}>
          <Text style={subStyles.saveBtnText}>Submit Feedback</Text>
        </TouchableOpacity>
      </View>
      <View style={{ height: 30 }} />
    </ScrollView>
  );
}

function SupportInfo() {
  const [issue, setIssue] = useState("");

  return (
    <ScrollView style={subStyles.scroll} showsVerticalScrollIndicator={false}>
      <View style={subStyles.card}>
        <Text style={subStyles.cardTitle}>Raise a Support Ticket</Text>
        <Text style={subStyles.inputLabel}>Describe your issue</Text>
        <TextInput
          style={[subStyles.input, { height: 120, textAlignVertical: "top" }]}
          multiline
          value={issue}
          onChangeText={setIssue}
          placeholder="Describe your issue in detail..."
        />
        <TouchableOpacity style={subStyles.saveBtn} onPress={() => Alert.alert("Ticket Raised", "Our team will contact you within 24 hours.")}>
          <Text style={subStyles.saveBtnText}>Submit Ticket</Text>
        </TouchableOpacity>
      </View>

      <View style={subStyles.card}>
        <Text style={subStyles.cardTitle}>Contact Us</Text>
        <View style={subStyles.fieldRow}>
          <Text style={subStyles.fieldLabel}>Email</Text>
          <Text style={subStyles.fieldValue}>support@crego.in</Text>
        </View>
        <View style={[subStyles.fieldRow, { borderBottomWidth: 0 }]}>
          <Text style={subStyles.fieldLabel}>Phone</Text>
          <Text style={subStyles.fieldValue}>1800-XXX-XXXX</Text>
        </View>
      </View>
      <View style={{ height: 30 }} />
    </ScrollView>
  );
}

function BlacklistInfo() {
  return (
    <ScrollView style={subStyles.scroll} showsVerticalScrollIndicator={false}>
      <View style={subStyles.card}>
        <Text style={subStyles.cardTitle}>Blacklisted Parties</Text>
        <View style={subStyles.emptyState}>
          <Text style={subStyles.emptyIcon}>🚫</Text>
          <Text style={subStyles.emptyText}>No blacklisted parties yet</Text>
          <Text style={subStyles.emptySubText}>Parties you blacklist will appear here and will be blocked from transacting.</Text>
        </View>
      </View>
      <TouchableOpacity style={subStyles.addBtn}>
        <Text style={subStyles.addBtnText}>+ Add to Blacklist</Text>
      </TouchableOpacity>
      <View style={{ height: 30 }} />
    </ScrollView>
  );
}

/* ─── Main ProfileScreen ─── */
export default function ProfileScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [activeTab, setActiveTab] = useState<ProfileTab>("profile");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Live profile state
  const [profileUser, setProfileUser] = useState<Record<string, any>>({});
  const [profileBanks, setProfileBanks] = useState<any[]>([]);
  const [profileAddresses, setProfileAddresses] = useState<any[]>([]);
  const [profileWallet, setProfileWallet] = useState<Record<string, any>>({});
  const [profileLoading, setProfileLoading] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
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
    };
    fetchProfile();
  }, []);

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
            <Text style={styles.navPillIcon}>{item.icon}</Text>
            <Text style={[styles.navPillLabel, activeTab === item.key && styles.navPillLabelActive]}>
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Section title */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionHeaderIcon}>{activeNav.icon}</Text>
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

/* ─── Styles ─── */
const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#F3F4F6" },
  header: {
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  userRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  avatarSmall: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#EDE9FE",
    justifyContent: "center",
    alignItems: "center",
  },
  avatarSmallText: { fontSize: 16, fontWeight: "800", color: "#6D28D9" },
  headerName: { fontSize: 14, fontWeight: "800", color: "#111827" },
  headerBiz: { fontSize: 10, color: "#6B7280", marginTop: 1 },
  walletChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EDE9FE",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    gap: 6,
  },
  walletIcon: { fontSize: 16 },
  walletLabel: { fontSize: 9, color: "#6D28D9", fontWeight: "600" },
  walletBalance: { fontSize: 13, fontWeight: "900", color: "#4C1D95" },

  navScrollWrap: { flexGrow: 0, backgroundColor: "#FFFFFF", borderBottomWidth: 1, borderBottomColor: "#E5E7EB" },
  navScrollContent: { paddingHorizontal: 10, paddingVertical: 10, gap: 8 },
  navPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    backgroundColor: "#F9FAFB",
  },
  navPillActive: { backgroundColor: "#6D28D9", borderColor: "#6D28D9" },
  navPillIcon: { fontSize: 14 },
  navPillLabel: { fontSize: 11, fontWeight: "600", color: "#6B7280" },
  navPillLabelActive: { color: "#FFFFFF" },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  sectionHeaderIcon: { fontSize: 18 },
  sectionHeaderTitle: { fontSize: 16, fontWeight: "700", color: "#1F2937" },

  content: { flex: 1 },
  signOutBtn: {
    marginHorizontal: 16,
    marginVertical: 10,
    backgroundColor: "#FEE2E2",
    borderRadius: 12,
    height: 46,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#FECACA",
  },
  signOutBtnText: { color: "#EF4444", fontSize: 14, fontWeight: "700" },
});

const subStyles = StyleSheet.create({
  scroll: { flex: 1, paddingHorizontal: 14, paddingTop: 12 },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  cardTitle: { fontSize: 13, fontWeight: "700", color: "#374151", marginBottom: 12 },
  fieldRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  fieldLabel: { fontSize: 13, color: "#6B7280", fontWeight: "500" },
  fieldValue: { fontSize: 13, color: "#1F2937", fontWeight: "600" },
  greenBadge: { backgroundColor: "#ECFDF5", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  greenBadgeText: { color: "#059669", fontSize: 11, fontWeight: "700" },

  avatarLarge: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#EDE9FE",
    justifyContent: "center",
    alignItems: "center",
    alignSelf: "center",
    marginBottom: 12,
  },
  avatarLetters: { fontSize: 28, fontWeight: "900", color: "#6D28D9" },
  uploadBtn: {
    alignSelf: "center",
    backgroundColor: "#6D28D9",
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
  },
  uploadBtnText: { color: "#fff", fontSize: 13, fontWeight: "700" },

  inputLabel: { fontSize: 12, fontWeight: "600", color: "#4B5563", marginBottom: 6, marginTop: 10 },
  input: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: "#1F2937",
    backgroundColor: "#F9FAFB",
  },
  saveBtn: {
    backgroundColor: "#6D28D9",
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
    marginTop: 16,
  },
  saveBtnText: { color: "#fff", fontSize: 14, fontWeight: "700" },
  addBtn: {
    backgroundColor: "#EDE9FE",
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
    marginHorizontal: 0,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#C4B5FD",
    borderStyle: "dashed",
  },
  addBtnText: { color: "#6D28D9", fontSize: 13, fontWeight: "700" },

  bankHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  bankName: { fontSize: 15, fontWeight: "800", color: "#1F2937" },

  addressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  addressTitle: { fontSize: 13, fontWeight: "700", color: "#374151", marginBottom: 6 },
  addressText: { fontSize: 13, color: "#374151", lineHeight: 20 },
  addressPhone: { fontSize: 12, color: "#6B7280", marginTop: 6 },

  starsRow: { flexDirection: "row", gap: 8, marginBottom: 12, justifyContent: "center" },
  star: { fontSize: 36, color: "#D1D5DB" },
  starActive: { color: "#F59E0B" },

  emptyState: { alignItems: "center", paddingVertical: 24 },
  emptyIcon: { fontSize: 44, marginBottom: 10 },
  emptyText: { fontSize: 14, fontWeight: "700", color: "#374151", marginBottom: 6 },
  emptySubText: { fontSize: 12, color: "#9CA3AF", textAlign: "center", lineHeight: 18 },
});
