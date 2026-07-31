import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { axiosClient } from "../../api/axios";
import type { RootStackParamList } from "../../navigation/AppNavigator";

type Nav = NativeStackNavigationProp<RootStackParamList>;

export default function SignupScreen() {
  const navigation = useNavigation<Nav>();
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const normalizedPhone = phone.replace(/\D/g, "").slice(-10);
  const canContinue = /^\d{10}$/.test(normalizedPhone) && /\S+@\S+\.\S+/.test(email) && !loading;

  const handleContinue = async () => {
    if (!canContinue) return;
    setLoading(true);
    setError(null);
    try {
      await axiosClient.post("/otp/send", {
        phone_number: normalizedPhone,
        email: email.trim(),
      });
      navigation.navigate("SignupOtp", { phone: normalizedPhone, email: email.trim() });
    } catch (err: any) {
      setError(err.response?.data?.message || "Could not send OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}>
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>

        <Text style={styles.brand}>crego</Text>
        <Text style={styles.title}>Create your account</Text>
        <Text style={styles.subtitle}>Enter your contact details to receive verification OTPs.</Text>

        <View style={styles.card}>
          <Text style={styles.label}>Phone Number</Text>
          <TextInput
            style={styles.input}
            placeholder="10 digit mobile number"
            placeholderTextColor="#9CA3AF"
            value={phone}
            onChangeText={(value) => {
              setPhone(value.replace(/\D/g, "").slice(0, 10));
              setError(null);
            }}
            keyboardType="phone-pad"
          />

          <Text style={styles.label}>Email Address</Text>
          <TextInput
            style={styles.input}
            placeholder="you@company.com"
            placeholderTextColor="#9CA3AF"
            value={email}
            onChangeText={(value) => {
              setEmail(value);
              setError(null);
            }}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />

          {error ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <TouchableOpacity
            style={[styles.btn, !canContinue && styles.btnDisabled]}
            onPress={handleContinue}
            disabled={!canContinue}
          >
            {loading ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.btnText}>Send OTP</Text>}
          </TouchableOpacity>

          <TouchableOpacity onPress={() => navigation.navigate("Login")}>
            <Text style={styles.linkText}>Already have an account? Login</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F7FF" },
  scroll: { flexGrow: 1, justifyContent: "center", padding: 24 },
  back: { marginBottom: 16 },
  backText: { color: "#4F46E5", fontWeight: "700", fontSize: 14 },
  brand: { fontSize: 24, fontWeight: "900", color: "#4F46E5", marginBottom: 20 },
  title: { fontSize: 24, fontWeight: "700", color: "#111827", marginBottom: 6 },
  subtitle: { fontSize: 14, color: "#6B7280", marginBottom: 24 },
  card: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 20,
    elevation: 3,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  label: { fontSize: 13, fontWeight: "600", color: "#374151", marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 14,
    fontSize: 15,
    color: "#111827",
    backgroundColor: "#FAFAFA",
  },
  errorBanner: {
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FECACA",
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
  },
  errorText: { color: "#B91C1C", fontSize: 13, fontWeight: "600" },
  btn: { backgroundColor: "#4F46E5", borderRadius: 12, paddingVertical: 14, alignItems: "center", marginTop: 8 },
  btnDisabled: { backgroundColor: "#A5B4FC" },
  btnText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  linkText: { color: "#4F46E5", textAlign: "center", marginTop: 16, fontWeight: "600" },
});
