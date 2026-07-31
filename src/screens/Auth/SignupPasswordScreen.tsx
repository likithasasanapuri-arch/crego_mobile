import React, { useState } from "react";
import {
  KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text,
  TextInput, TouchableOpacity, View, ActivityIndicator,
} from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp, NativeStackScreenProps } from "@react-navigation/native-stack";
import { axiosClient, setAuthToken } from "../../api/axios";
import type { RootStackParamList } from "../../navigation/AppNavigator";

type Props = NativeStackScreenProps<RootStackParamList, "SignupPassword">;
type Nav = NativeStackNavigationProp<RootStackParamList>;

const RULES = [
  { label: "At least 8 characters", test: (p: string) => p.length >= 8 },
  { label: "One uppercase letter", test: (p: string) => /[A-Z]/.test(p) },
  { label: "One lowercase letter", test: (p: string) => /[a-z]/.test(p) },
  { label: "One number", test: (p: string) => /\d/.test(p) },
  { label: "One special character (@#$%...)", test: (p: string) => /[^A-Za-z0-9]/.test(p) },
];

export default function SignupPasswordScreen() {
  const navigation = useNavigation<Nav>();
  const { params } = useRoute<Props["route"]>();
  const { phoneAccountId, userId, cregoId } = params;

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<{ cregoId: string } | null>(null);

  const rulesPassed = RULES.filter(r => r.test(password));
  const allRulesPassed = rulesPassed.length === RULES.length;
  const passwordsMatch = password === confirm && confirm.length > 0;
  const canSubmit = allRulesPassed && passwordsMatch && !loading;

  const handleRegister = async () => {
    setError(null);
    setLoading(true);
    try {
      const resp = await axiosClient.post("/auth/register", { password, phoneAccountId });
      const data = resp.data;
      const returnedCregoId = data.cregoId || data.crego_id || cregoId || "";
      if (data.token) await setAuthToken(data.token);
      setSuccess({ cregoId: returnedCregoId });
    } catch (err: any) {
      setError(err.response?.data?.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <View style={s.successContainer}>
        <View style={s.successCard}>
          <Text style={s.successIcon}>🎉</Text>
          <Text style={s.successTitle}>Welcome to Crego!</Text>
          <Text style={s.successSub}>Your account has been created successfully.</Text>
          {success.cregoId ? (
            <View style={s.cregoIdBox}>
              <Text style={s.cregoIdLabel}>Your Crego ID</Text>
              <Text style={s.cregoIdValue}>{success.cregoId}</Text>
            </View>
          ) : null}
          <TouchableOpacity style={s.btn} onPress={() => navigation.navigate("Home")}>
            <Text style={s.btnText}>Go to Dashboard</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.btnOutline} onPress={() => navigation.navigate("Login")}>
            <Text style={s.btnOutlineText}>Login Instead</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={s.container} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        <TouchableOpacity onPress={() => navigation.goBack()} style={s.back}>
          <Text style={s.backText}>← Back</Text>
        </TouchableOpacity>
        <View style={s.header}>
          <Text style={s.brand}>crego</Text>
          <Text style={s.step}>Step 4 of 4</Text>
        </View>
        <Text style={s.title}>Set up your password</Text>
        <Text style={s.subtitle}>Create a strong password to secure your account.</Text>

        <View style={s.card}>
          <Text style={s.label}>Password</Text>
          <View style={s.pwdRow}>
            <TextInput
              style={s.pwdInput} placeholder="Password@xxxx" placeholderTextColor="#9CA3AF"
              value={password} onChangeText={v => { setPassword(v); setError(null); }}
              secureTextEntry={!showPwd}
            />
            <TouchableOpacity onPress={() => setShowPwd(!showPwd)} style={s.eyeBtn}>
              <Text style={s.eyeText}>{showPwd ? "Hide" : "Show"}</Text>
            </TouchableOpacity>
          </View>

          {/* Password strength rules */}
          {password.length > 0 && (
            <View style={s.rules}>
              {RULES.map(r => (
                <View key={r.label} style={s.ruleRow}>
                  <Text style={[s.ruleIcon, r.test(password) && s.ruleIconPassed]}>
                    {r.test(password) ? "OK" : "-"}
                  </Text>
                  <Text style={[s.ruleText, r.test(password) && s.ruleTextPassed]}>{r.label}</Text>
                </View>
              ))}
            </View>
          )}

          <Text style={[s.label, { marginTop: 8 }]}>Confirm Password</Text>
          <View style={s.pwdRow}>
            <TextInput
              style={s.pwdInput} placeholder="Re-enter password" placeholderTextColor="#9CA3AF"
              value={confirm} onChangeText={v => { setConfirm(v); setError(null); }}
              secureTextEntry={!showConfirm}
            />
            <TouchableOpacity onPress={() => setShowConfirm(!showConfirm)} style={s.eyeBtn}>
              <Text style={s.eyeText}>{showConfirm ? "Hide" : "Show"}</Text>
            </TouchableOpacity>
          </View>
          {confirm.length > 0 && !passwordsMatch && (
            <Text style={s.matchError}>Passwords do not match</Text>
          )}

          {error ? <View style={s.errorBanner}><Text style={s.errorText}>⚠️  {error}</Text></View> : null}

          <TouchableOpacity style={[s.btn, !canSubmit && s.btnDisabled]} onPress={handleRegister} disabled={!canSubmit}>
            {loading ? <ActivityIndicator color="#fff" size="small" /> : <Text style={s.btnText}>Register Now</Text>}
          </TouchableOpacity>
          <Text style={s.hint}>
            By registering you agree to our{" "}
            <Text style={s.hintLink}>Terms of Service</Text> and{" "}
            <Text style={s.hintLink}>Privacy Policy</Text>.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F7FF" },
  scroll: { flexGrow: 1, justifyContent: "center", padding: 24 },
  back: { marginBottom: 12 },
  backText: { color: "#4F46E5", fontWeight: "700", fontSize: 14 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
  brand: { fontSize: 24, fontWeight: "900", color: "#4F46E5" },
  step: { fontSize: 12, color: "#6B7280", fontWeight: "600" },
  title: { fontSize: 24, fontWeight: "700", color: "#111827", marginBottom: 6 },
  subtitle: { fontSize: 14, color: "#6B7280", marginBottom: 24 },
  card: { backgroundColor: "#fff", borderRadius: 20, padding: 20, elevation: 3, shadowColor: "#000", shadowOpacity: 0.06, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
  label: { fontSize: 13, fontWeight: "600", color: "#374151", marginBottom: 6 },
  pwdRow: { flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: "#D1D5DB", borderRadius: 12, backgroundColor: "#FAFAFA", marginBottom: 8 },
  pwdInput: { flex: 1, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: "#111827" },
  eyeBtn: { paddingHorizontal: 12 },
  eyeText: { color: "#6B7280", fontSize: 12, fontWeight: "700" },
  rules: { backgroundColor: "#F9FAFB", borderRadius: 10, padding: 10, marginBottom: 12 },
  ruleRow: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 4 },
  ruleIcon: { width: 20, color: "#D1D5DB", fontSize: 10, fontWeight: "800" },
  ruleIconPassed: { color: "#10B981" },
  ruleText: { fontSize: 12, color: "#9CA3AF" },
  ruleTextPassed: { color: "#10B981" },
  matchError: { color: "#EF4444", fontSize: 12, fontWeight: "600", marginBottom: 8 },
  errorBanner: { backgroundColor: "#FEF2F2", borderWidth: 1, borderColor: "#FECACA", borderRadius: 10, padding: 10, marginBottom: 12 },
  errorText: { color: "#B91C1C", fontSize: 13, fontWeight: "600" },
  btn: { backgroundColor: "#4F46E5", borderRadius: 12, paddingVertical: 14, alignItems: "center", marginTop: 8 },
  btnDisabled: { backgroundColor: "#A5B4FC" },
  btnText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  hint: { fontSize: 11, color: "#9CA3AF", textAlign: "center", marginTop: 12 },
  hintLink: { color: "#4F46E5", fontWeight: "600" },
  // Success screen
  successContainer: { flex: 1, backgroundColor: "#F5F7FF", justifyContent: "center", padding: 24 },
  successCard: { backgroundColor: "#fff", borderRadius: 24, padding: 28, alignItems: "center", elevation: 4, shadowColor: "#000", shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
  successIcon: { fontSize: 56, marginBottom: 16 },
  successTitle: { fontSize: 26, fontWeight: "800", color: "#111827", marginBottom: 8, textAlign: "center" },
  successSub: { fontSize: 14, color: "#6B7280", textAlign: "center", marginBottom: 20 },
  cregoIdBox: { backgroundColor: "#EEF2FF", borderRadius: 12, paddingHorizontal: 20, paddingVertical: 12, alignItems: "center", marginBottom: 24, width: "100%" },
  cregoIdLabel: { fontSize: 12, color: "#6B7280", fontWeight: "600", marginBottom: 4 },
  cregoIdValue: { fontSize: 22, fontWeight: "900", color: "#4F46E5", letterSpacing: 1 },
  btnOutline: { borderWidth: 1.5, borderColor: "#4F46E5", borderRadius: 12, paddingVertical: 13, alignItems: "center", marginTop: 10, width: "100%" },
  btnOutlineText: { color: "#4F46E5", fontSize: 15, fontWeight: "700" },
});
