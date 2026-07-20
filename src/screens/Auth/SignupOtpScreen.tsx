import React, { useState, useRef, useEffect } from "react";
import {
  KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text,
  TextInput, TouchableOpacity, View, ActivityIndicator,
} from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp, NativeStackScreenProps } from "@react-navigation/native-stack";
import { axiosClient } from "../../api/axios";
import type { RootStackParamList } from "../../navigation/AppNavigator";

type Props = NativeStackScreenProps<RootStackParamList, "SignupOtp">;
type Nav = NativeStackNavigationProp<RootStackParamList>;
const OTP_LEN = 6;

function OtpRow({ label, otp, onChange, refs, offset }: {
  label: string; otp: string[]; onChange: (i: number, v: string) => void;
  refs: React.MutableRefObject<(TextInput | null)[]>; offset: number;
}) {
  return (
    <View style={{ marginBottom: 20 }}>
      <Text style={s.label}>{label}</Text>
      <View style={s.otpRow}>
        {otp.map((digit, i) => (
          <TextInput
            key={i} ref={r => { refs.current[offset + i] = r; }}
            style={[s.otpBox, digit ? s.otpBoxFilled : null]}
            value={digit} maxLength={1} keyboardType="number-pad" textAlign="center"
            onChangeText={v => onChange(i, v.replace(/\D/g, "").slice(-1))}
            onKeyPress={({ nativeEvent: { key } }) => {
              if (key === "Backspace" && !otp[i] && i > 0) refs.current[offset + i - 1]?.focus();
            }}
          />
        ))}
      </View>
    </View>
  );
}

export default function SignupOtpScreen() {
  const navigation = useNavigation<Nav>();
  const { params } = useRoute<Props["route"]>();
  const { phone, email } = params;

  const [phoneOtp, setPhoneOtp] = useState<string[]>(Array(OTP_LEN).fill(""));
  const [emailOtp, setEmailOtp] = useState<string[]>(Array(OTP_LEN).fill(""));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [timer, setTimer] = useState(60);
  const refs = useRef<(TextInput | null)[]>([]);

  useEffect(() => {
    if (timer <= 0) return;
    const id = setTimeout(() => setTimer(t => t - 1), 1000);
    return () => clearTimeout(id);
  }, [timer]);

  const handleChange = (
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    arr: string[], otpOffset: number
  ) => (i: number, v: string) => {
    const next = [...arr]; next[i] = v; setter(next);
    if (v && i < OTP_LEN - 1) refs.current[otpOffset + i + 1]?.focus();
  };

  const allFilled = phoneOtp.join("").length === OTP_LEN && emailOtp.join("").length === OTP_LEN;

  const handleVerify = async () => {
    setError(null);
    setLoading(true);
    try {
      const resp = await axiosClient.post("/otp/verify", {
        phone_number: phone,
        email,
        phone_otp: phoneOtp.join(""),
        email_otp: emailOtp.join(""),
      });
      const data = resp.data;
      const phoneAccountId = data.account?.id ? String(data.account.id) : "";
      const userId = data.userId ? String(data.userId) : undefined;
      const cregoId = data.cregoId ? String(data.cregoId) : undefined;

      if (data.nextStep === "/signup/password" && phoneAccountId) {
        navigation.navigate("SignupPassword", { phoneAccountId, userId, cregoId });
      } else {
        navigation.navigate("SignupKyc", { phone, email, phoneAccountId, userId });
      }
    } catch (err: any) {
      setError(err.response?.data?.message || "Invalid OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setTimer(60);
    await axiosClient.post("/otp/send", { phone_number: phone, email }).catch(() => {});
  };

  const maskedPhone = phone ? `${phone.slice(0, 2)}XXXXXX${phone.slice(-2)}` : "";
  const maskedEmail = email.includes("@")
    ? `${email.split("@")[0].slice(0, 2)}XXXXXX@${email.split("@")[1]}`
    : email;

  return (
    <KeyboardAvoidingView style={s.container} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        <TouchableOpacity onPress={() => navigation.goBack()} style={s.back}>
          <Text style={s.backText}>← Back</Text>
        </TouchableOpacity>
        <View style={s.header}>
          <Text style={s.brand}>crego</Text>
          <Text style={s.step}>Step 2 of 4</Text>
        </View>
        <Text style={s.title}>Verify your contact details</Text>
        <Text style={s.subtitle}>Enter the 6-digit OTPs sent to your phone and email.</Text>

        <View style={s.card}>
          <OtpRow label={`Phone OTP (sent to ${maskedPhone})`} otp={phoneOtp}
            onChange={handleChange(setPhoneOtp, phoneOtp, 0)} refs={refs} offset={0} />
          <OtpRow label={`Email OTP (sent to ${maskedEmail})`} otp={emailOtp}
            onChange={handleChange(setEmailOtp, emailOtp, OTP_LEN)} refs={refs} offset={OTP_LEN} />

          {timer > 0 ? (
            <Text style={s.timerText}>Resend OTP in {timer}s</Text>
          ) : (
            <TouchableOpacity onPress={handleResend}>
              <Text style={s.resendText}>Resend OTP</Text>
            </TouchableOpacity>
          )}

          {error ? <View style={s.errorBanner}><Text style={s.errorText}>⚠️  {error}</Text></View> : null}

          <TouchableOpacity
            style={[s.btn, (!allFilled || loading) && s.btnDisabled]}
            onPress={handleVerify} disabled={!allFilled || loading}
          >
            {loading ? <ActivityIndicator color="#fff" size="small" /> : <Text style={s.btnText}>Verify OTP</Text>}
          </TouchableOpacity>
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
  label: { fontSize: 13, fontWeight: "600", color: "#374151", marginBottom: 8 },
  otpRow: { flexDirection: "row", gap: 8 },
  otpBox: { flex: 1, height: 48, borderWidth: 1.5, borderColor: "#D1D5DB", borderRadius: 10, fontSize: 20, fontWeight: "700", color: "#111827", backgroundColor: "#FAFAFA" },
  otpBoxFilled: { borderColor: "#4F46E5", backgroundColor: "#EEF2FF" },
  timerText: { color: "#9CA3AF", fontSize: 13, textAlign: "center", marginBottom: 12 },
  resendText: { color: "#4F46E5", fontSize: 13, fontWeight: "700", textAlign: "center", marginBottom: 12 },
  errorBanner: { backgroundColor: "#FEF2F2", borderWidth: 1, borderColor: "#FECACA", borderRadius: 10, padding: 10, marginBottom: 12 },
  errorText: { color: "#B91C1C", fontSize: 13, fontWeight: "600" },
  btn: { backgroundColor: "#4F46E5", borderRadius: 12, paddingVertical: 14, alignItems: "center", marginTop: 8 },
  btnDisabled: { backgroundColor: "#A5B4FC" },
  btnText: { color: "#fff", fontSize: 16, fontWeight: "700" },
});
