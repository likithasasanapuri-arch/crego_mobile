import React, { useState } from "react";
import {
  KeyboardAvoidingView, Platform, ScrollView, StyleSheet,
  Text, TextInput, TouchableOpacity, View, ActivityIndicator,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { axiosClient } from "../../api/axios";
import type { RootStackParamList } from "../../navigation/AppNavigator";

type Nav = NativeStackNavigationProp<RootStackParamList>;

export default function SignupContactScreen() {
  const navigation = useNavigation<Nav>();
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isValid = /^\d{10}$/.test(phone.trim()) && email.includes("@");

  const handleSendOtp = async () => {
    setError(null);
    setLoading(true);
    try {
      // Check if already registered
      const dupResp = await axiosClient.post("/otp/check-duplicates", {
        phone_number: phone.trim(),
        email: email.trim().toLowerCase(),
      });
      const dup = dupResp.data;
      if (dup.is_verified) {
        // Account already exists — send to login
        setError("An account with these details already exists. Please login instead.");
        setLoading(false);
        return;
      }
      if (dup.nextStep && dup.account?.id) {
        // Partial account — resume from KYC
        navigation.navigate("SignupKyc", {
          phone: phone.trim(),
          email: email.trim().toLowerCase(),
          phoneAccountId: String(dup.account.id),
          userId: dup.userId ? String(dup.userId) : undefined,
        });
        setLoading(false);
        return;
      }
      // Send OTP
      await axiosClient.post("/otp/send", {
        phone_number: phone.trim(),
        email: email.trim().toLowerCase(),
      });
      navigation.navigate("SignupOtp", {
        phone: phone.trim(),
        email: email.trim().toLowerCase(),
      });
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to send OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={s.container} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        <View style={s.header}>
          <Text style={s.brand}>crego</Text>
          <Text style={s.step}>Step 1 of 4</Text>
        </View>
        <Text style={s.title}>Enter your contact details</Text>
        <Text style={s.subtitle}>We'll send OTPs to verify your phone and email.</Text>

        <View style={s.card}>
          <Text style={s.label}>Phone Number</Text>
          <TextInput
            style={s.input} placeholder="Eg: 9876543210" placeholderTextColor="#9CA3AF"
            value={phone} onChangeText={v => { setPhone(v.replace(/\D/g, "").slice(0, 10)); setError(null); }}
            keyboardType="phone-pad" maxLength={10}
          />
          <Text style={s.label}>Email Address</Text>
          <TextInput
            style={s.input} placeholder="Eg: you@email.com" placeholderTextColor="#9CA3AF"
            value={email} onChangeText={v => { setEmail(v); setError(null); }}
            autoCapitalize="none" keyboardType="email-address" autoCorrect={false}
          />
          {error ? (
            <View style={s.errorBanner}>
              <Text style={s.errorText}>⚠️  {error}</Text>
            </View>
          ) : null}
          <TouchableOpacity
            style={[s.btn, (!isValid || loading) && s.btnDisabled]}
            onPress={handleSendOtp} disabled={!isValid || loading}
          >
            {loading ? <ActivityIndicator color="#fff" size="small" /> : <Text style={s.btnText}>Send OTP</Text>}
          </TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.navigate("Login")}>
            <Text style={s.link}>Already have an account? Login</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F7FF" },
  scroll: { flexGrow: 1, justifyContent: "center", padding: 24 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
  brand: { fontSize: 24, fontWeight: "900", color: "#4F46E5" },
  step: { fontSize: 12, color: "#6B7280", fontWeight: "600" },
  title: { fontSize: 24, fontWeight: "700", color: "#111827", marginBottom: 6 },
  subtitle: { fontSize: 14, color: "#6B7280", marginBottom: 24 },
  card: { backgroundColor: "#fff", borderRadius: 20, padding: 20, elevation: 3, shadowColor: "#000", shadowOpacity: 0.06, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
  label: { fontSize: 13, fontWeight: "600", color: "#374151", marginBottom: 6 },
  input: { borderWidth: 1, borderColor: "#D1D5DB", borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, marginBottom: 14, fontSize: 15, color: "#111827", backgroundColor: "#FAFAFA" },
  errorBanner: { backgroundColor: "#FEF2F2", borderWidth: 1, borderColor: "#FECACA", borderRadius: 10, padding: 10, marginBottom: 12 },
  errorText: { color: "#B91C1C", fontSize: 13, fontWeight: "600" },
  btn: { backgroundColor: "#4F46E5", borderRadius: 12, paddingVertical: 14, alignItems: "center", marginTop: 4 },
  btnDisabled: { backgroundColor: "#A5B4FC" },
  btnText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  link: { color: "#4F46E5", textAlign: "center", marginTop: 16, fontWeight: "600" },
});
