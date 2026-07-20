import React, { useState } from "react";
import {
  KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text,
  TextInput, TouchableOpacity, View, ActivityIndicator,
} from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp, NativeStackScreenProps } from "@react-navigation/native-stack";
import { axiosClient } from "../../api/axios";
import type { RootStackParamList } from "../../navigation/AppNavigator";

type Props = NativeStackScreenProps<RootStackParamList, "SignupKyc">;
type Nav = NativeStackNavigationProp<RootStackParamList>;
const GST_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

export default function SignupKycScreen() {
  const navigation = useNavigation<Nav>();
  const { params } = useRoute<Props["route"]>();
  const { phoneAccountId, userId } = params;

  const [type, setType] = useState<"business" | "individual">("individual");
  const [inputValue, setInputValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Aadhaar OTP sub-step
  const [aadhaarRefId, setAadhaarRefId] = useState<string | null>(null);
  const [aadhaarOtp, setAadhaarOtp] = useState("");
  const [verifyingAadhaar, setVerifyingAadhaar] = useState(false);

  const handleTypeSwitch = (t: "business" | "individual") => {
    setType(t); setInputValue(""); setError(null); setAadhaarRefId(null);
  };

  const handleVerify = async () => {
    setError(null);
    if (type === "business") {
      if (inputValue.length !== 15) { setError("GSTIN must be exactly 15 characters."); return; }
      if (!GST_REGEX.test(inputValue)) { setError("Invalid GSTIN format. Example: 22AAAAA0000A1Z5"); return; }
      setLoading(true);
      try {
        const resp = await axiosClient.post("/kyc/business/verify", {
          gstin: inputValue, phoneAccountId,
        });
        const d = resp.data;
        await axiosClient.post("/kyc/business/save", {
          gstin: inputValue, phoneAccountId,
          business_name: d.businessName || d.business_name,
          gst_address: d.address || d.gst_address,
          userId: userId || d.userId,
        });
        navigation.navigate("SignupPassword", {
          phoneAccountId,
          userId: userId || String(d.userId || ""),
          cregoId: d.cregoId,
        });
      } catch (err: any) {
        setError(err.response?.data?.message || "GSTIN verification failed.");
      } finally {
        setLoading(false);
      }
    } else {
      if (inputValue.length !== 12) { setError("Aadhaar number must be exactly 12 digits."); return; }
      setLoading(true);
      try {
        const resp = await axiosClient.post("/kyc/individual/send-otp", {
          aadhaar_number: inputValue, phoneAccountId,
        });
        setAadhaarRefId(resp.data.ref_id || resp.data.refId || "");
      } catch (err: any) {
        setError(err.response?.data?.message || "Failed to send Aadhaar OTP.");
      } finally {
        setLoading(false);
      }
    }
  };

  const handleVerifyAadhaar = async () => {
    if (!aadhaarRefId || aadhaarOtp.length !== 6) return;
    setVerifyingAadhaar(true);
    setError(null);
    try {
      const resp = await axiosClient.post("/kyc/individual/verify", {
        ref_id: aadhaarRefId,
        otp: aadhaarOtp,
        phoneAccountId,
        aadhaar_number: inputValue,
      });
      navigation.navigate("SignupPassword", {
        phoneAccountId,
        userId: userId || String(resp.data.userId || ""),
        cregoId: resp.data.cregoId,
      });
    } catch (err: any) {
      setError(err.response?.data?.message || "Invalid Aadhaar OTP.");
    } finally {
      setVerifyingAadhaar(false);
    }
  };

  const isBusiness = type === "business";
  const inputLen = isBusiness ? 15 : 12;
  const isInputReady = inputValue.length === inputLen;

  // Aadhaar OTP sub-screen
  if (aadhaarRefId !== null) {
    return (
      <KeyboardAvoidingView style={s.container} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
          <TouchableOpacity onPress={() => setAadhaarRefId(null)} style={s.back}>
            <Text style={s.backText}>← Back</Text>
          </TouchableOpacity>
          <View style={s.header}>
            <Text style={s.brand}>crego</Text>
            <Text style={s.step}>Step 3 of 4</Text>
          </View>
          <Text style={s.title}>Verify Aadhaar OTP</Text>
          <Text style={s.subtitle}>Enter the 6-digit OTP sent to your Aadhaar-registered mobile.</Text>
          <View style={s.card}>
            <Text style={s.label}>Aadhaar OTP</Text>
            <TextInput
              style={s.input} placeholder="6-digit OTP" placeholderTextColor="#9CA3AF"
              value={aadhaarOtp} onChangeText={v => { setAadhaarOtp(v.replace(/\D/g, "").slice(0, 6)); setError(null); }}
              keyboardType="number-pad" maxLength={6}
            />
            {error ? <View style={s.errorBanner}><Text style={s.errorText}>⚠️  {error}</Text></View> : null}
            <TouchableOpacity
              style={[s.btn, (aadhaarOtp.length !== 6 || verifyingAadhaar) && s.btnDisabled]}
              onPress={handleVerifyAadhaar} disabled={aadhaarOtp.length !== 6 || verifyingAadhaar}
            >
              {verifyingAadhaar ? <ActivityIndicator color="#fff" size="small" /> : <Text style={s.btnText}>Verify & Continue</Text>}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
          <Text style={s.step}>Step 3 of 4</Text>
        </View>
        <Text style={s.title}>Verify your identity</Text>
        <Text style={s.subtitle}>Choose your account type and provide your KYC details.</Text>

        {/* Toggle */}
        <View style={s.toggle}>
          {(["individual", "business"] as const).map(t => (
            <TouchableOpacity key={t} style={[s.toggleBtn, type === t && s.toggleBtnActive]} onPress={() => handleTypeSwitch(t)}>
              <Text style={[s.toggleText, type === t && s.toggleTextActive]}>
                {t === "individual" ? "Individual" : "Business"}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={s.card}>
          <View style={s.labelRow}>
            <Text style={s.label}>{isBusiness ? "GSTIN Number" : "Aadhaar Number"}</Text>
            <Text style={[s.counter, inputValue.length === inputLen && s.counterDone]}>
              {inputValue.length}/{inputLen}
            </Text>
          </View>
          <TextInput
            style={s.input}
            placeholder={isBusiness ? "Eg: 22AAAAA0000A1Z5" : "Eg: 123456789012"}
            placeholderTextColor="#9CA3AF"
            value={inputValue}
            onChangeText={v => {
              const cleaned = isBusiness
                ? v.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 15)
                : v.replace(/\D/g, "").slice(0, 12);
              setInputValue(cleaned); setError(null);
            }}
            autoCapitalize={isBusiness ? "characters" : "none"}
            keyboardType={isBusiness ? "default" : "number-pad"}
            maxLength={inputLen}
          />
          {error ? <View style={s.errorBanner}><Text style={s.errorText}>⚠️  {error}</Text></View> : null}
          <TouchableOpacity
            style={[s.btn, (!isInputReady || loading) && s.btnDisabled]}
            onPress={handleVerify} disabled={!isInputReady || loading}
          >
            {loading ? <ActivityIndicator color="#fff" size="small" /> : (
              <Text style={s.btnText}>{isBusiness ? "Verify GSTIN" : "Send Aadhaar OTP"}</Text>
            )}
          </TouchableOpacity>
          <Text style={s.hint}>
            By verifying you agree to share your {isBusiness ? "GSTIN" : "Aadhaar"} details with Crego.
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
  subtitle: { fontSize: 14, color: "#6B7280", marginBottom: 20 },
  toggle: { flexDirection: "row", backgroundColor: "#E5E7EB", borderRadius: 12, padding: 4, marginBottom: 20 },
  toggleBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: "center" },
  toggleBtnActive: { backgroundColor: "#fff", shadowColor: "#000", shadowOpacity: 0.08, shadowRadius: 4, elevation: 2 },
  toggleText: { fontSize: 14, fontWeight: "600", color: "#6B7280" },
  toggleTextActive: { color: "#4F46E5" },
  card: { backgroundColor: "#fff", borderRadius: 20, padding: 20, elevation: 3, shadowColor: "#000", shadowOpacity: 0.06, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
  labelRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 6 },
  label: { fontSize: 13, fontWeight: "600", color: "#374151" },
  counter: { fontSize: 12, color: "#9CA3AF", fontFamily: "monospace" },
  counterDone: { color: "#10B981" },
  input: { borderWidth: 1, borderColor: "#D1D5DB", borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, marginBottom: 14, fontSize: 15, color: "#111827", backgroundColor: "#FAFAFA" },
  errorBanner: { backgroundColor: "#FEF2F2", borderWidth: 1, borderColor: "#FECACA", borderRadius: 10, padding: 10, marginBottom: 12 },
  errorText: { color: "#B91C1C", fontSize: 13, fontWeight: "600" },
  btn: { backgroundColor: "#4F46E5", borderRadius: 12, paddingVertical: 14, alignItems: "center", marginTop: 4 },
  btnDisabled: { backgroundColor: "#A5B4FC" },
  btnText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  hint: { fontSize: 11, color: "#9CA3AF", textAlign: "center", marginTop: 12 },
});
