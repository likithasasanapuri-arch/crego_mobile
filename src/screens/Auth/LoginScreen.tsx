import React, { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ActivityIndicator,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { setAuthToken, getApiUrl } from "../../api/axios";
import { Ionicons } from "@expo/vector-icons";

type RootStackParamList = {
  Landing: undefined;
  Login: undefined;
  Signup: undefined;
  Home: undefined;
};

export default function LoginScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [secureText, setSecureText] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [otpMode, setOtpMode] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [timer, setTimer] = useState(0);

  useEffect(() => {
    if (!otpSent || timer <= 0) return;
    const interval = setInterval(() => setTimer((value) => Math.max(value - 1, 0)), 1000);
    return () => clearInterval(interval);
  }, [otpSent, timer]);

  const getNetworkTroubleshootingMessage = (targetUrl: string, timedOut: boolean) => {
    const apiUrl = getApiUrl();
    const isLocalApi =
      apiUrl.includes("localhost") ||
      apiUrl.includes("127.0.0.1") ||
      /^http:\/\/(10\.|172\.(1[6-9]|2\d|3[0-1])\.|192\.168\.)/.test(apiUrl);

    if (isLocalApi) {
      return timedOut
        ? `Connection timed out trying to reach:\n${targetUrl}\n\nMake sure your mobile device and PC are on the exact same Wi-Fi network and your firewall is not blocking port 3001.`
        : `Cannot reach server at:\n${targetUrl}\n\nPlease check that your backend is running on port 3001 and your device is on the same network.`;
    }

    return timedOut
      ? `Connection timed out trying to reach:\n${targetUrl}\n\nThe API server is taking longer than expected to respond. Please try again in a moment.`
      : `Cannot reach server at:\n${targetUrl}\n\nPlease check your internet connection and try again.`;
  };

  const getPhoneForOtp = () => loginId.replace(/\D/g, "").slice(-10);

  const handleAuthSuccess = async (data: any) => {
    if (data?.token && typeof data.token === "string" && data.token.length > 10) {
      await setAuthToken(data.token);
      navigation.navigate("Home");
    } else {
      setErrorMsg(data?.message || "Login failed. Please try again.");
    }
  };

  const handleToggleMode = () => {
    setOtpMode((value) => !value);
    setOtpSent(false);
    setOtp("");
    setPassword("");
    setErrorMsg(null);
    setTimer(0);
  };

  const handleLogin = async () => {
    if (!loginId.trim() || !password.trim()) {
      setErrorMsg("Please enter your Email / Phone / Crego ID and password.");
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      const targetUrl = `${getApiUrl()}/auth/login`;
      const response = await fetch(targetUrl, {
        method: "POST",
        headers: {
          "Accept": "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          loginId: loginId.trim(),
          password: password.trim(),
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const serverMsg = data?.message || data?.error;

        if (response.status === 401) {
          setErrorMsg(serverMsg || "Incorrect password. Please try again.");
        } else if (response.status === 403) {
          setErrorMsg(serverMsg || "Account is inactive or blocked. Contact support.");
        } else if (response.status === 429) {
          setErrorMsg("Too many login attempts. Please wait a few minutes and try again.");
        } else if (response.status >= 500) {
          setErrorMsg("Server error. Please try again in a moment.");
        } else {
          setErrorMsg(serverMsg || "Login failed. Please check your credentials.");
        }
        return;
      }

      await handleAuthSuccess(data);
    } catch (err: any) {
      const targetUrl = `${getApiUrl()}/auth/login`;
      const message = String(err?.message || "");
      const timedOut = err?.name === "AbortError" || message.includes("timeout");

      if (timedOut) {
        setErrorMsg(getNetworkTroubleshootingMessage(targetUrl, true));
      } else {
        setErrorMsg(getNetworkTroubleshootingMessage(targetUrl, false));
      }

      console.error("[Login] Error:", {
        message,
        name: err?.name,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async () => {
    const phone = getPhoneForOtp();
    if (!/^\d{10}$/.test(phone)) {
      setErrorMsg("Please enter a valid 10-digit phone number.");
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      const targetUrl = `${getApiUrl()}/auth/login-otp/send`;
      const response = await fetch(targetUrl, {
        method: "POST",
        headers: {
          "Accept": "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ phone_number: phone }),
      });
      const data = await response.json().catch(() => null);

      if (response.ok && data?.success) {
        setOtpSent(true);
        setOtp("");
        setTimer(30);
        return;
      }

      if (data?.incomplete) {
        setErrorMsg(data.message || "Your registration is not complete. Please finish signup first.");
      } else {
        setErrorMsg(data?.message || "Failed to send OTP. Please try again.");
      }
    } catch (err: any) {
      const targetUrl = `${getApiUrl()}/auth/login-otp/send`;
      const message = String(err?.message || "");
      const timedOut = err?.name === "AbortError" || message.includes("timeout");
      setErrorMsg(getNetworkTroubleshootingMessage(targetUrl, timedOut));
      console.error("[Login OTP Send] Error:", { message, name: err?.name });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    const phone = getPhoneForOtp();
    if (!/^\d{10}$/.test(phone)) {
      setErrorMsg("Please enter a valid 10-digit phone number.");
      return;
    }
    if (otp.length !== 6) {
      setErrorMsg("Please enter the 6-digit OTP.");
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      const targetUrl = `${getApiUrl()}/auth/login-otp/verify`;
      const response = await fetch(targetUrl, {
        method: "POST",
        headers: {
          "Accept": "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ phone_number: phone, otp }),
      });
      const data = await response.json().catch(() => null);

      if (!response.ok || !data?.success) {
        setErrorMsg(data?.message || "OTP verification failed. Please try again.");
        return;
      }

      await handleAuthSuccess(data);
    } catch (err: any) {
      const targetUrl = `${getApiUrl()}/auth/login-otp/verify`;
      const message = String(err?.message || "");
      const timedOut = err?.name === "AbortError" || message.includes("timeout");
      setErrorMsg(getNetworkTroubleshootingMessage(targetUrl, timedOut));
      console.error("[Login OTP Verify] Error:", { message, name: err?.name });
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Welcome back</Text>
        <Text style={styles.subtitle}>Sign in to continue your business workspace.</Text>

        <View style={styles.card}>
          <Text style={styles.label}>{otpMode ? "Phone Number" : "Email, Phone, or Crego ID"}</Text>
          <TextInput
            style={styles.input}
            placeholder={otpMode ? "Enter 10 digit phone number" : "you@company.com or 9876XXXXXX"}
            placeholderTextColor="#9CA3AF"
            value={loginId}
            onChangeText={(v) => {
              setLoginId(otpMode ? v.replace(/\D/g, "").slice(0, 10) : v);
              setErrorMsg(null);
            }}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType={otpMode ? "phone-pad" : "default"}
            editable={!otpMode || !otpSent}
          />

          {!otpMode ? (
            <>
              <Text style={styles.label}>Password</Text>
              <View style={styles.passwordContainer}>
                <TextInput
                  style={styles.passwordInput}
                  placeholder="Enter password"
                  placeholderTextColor="#9CA3AF"
                  value={password}
                  onChangeText={(v) => {
                    setPassword(v);
                    setErrorMsg(null);
                  }}
                  secureTextEntry={secureText}
                />
                <TouchableOpacity
                  style={styles.eyeButton}
                  onPress={() => setSecureText(!secureText)}
                  activeOpacity={0.7}
                >
                  <Ionicons
                    name={secureText ? "eye-off-outline" : "eye-outline"}
                    size={20}
                    color="#6B7280"
                  />
                </TouchableOpacity>
              </View>
            </>
          ) : otpSent ? (
            <>
              <Text style={styles.label}>OTP</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter 6 digit OTP"
                placeholderTextColor="#9CA3AF"
                value={otp}
                onChangeText={(value) => {
                  setOtp(value.replace(/\D/g, "").slice(0, 6));
                  setErrorMsg(null);
                }}
                keyboardType="number-pad"
                maxLength={6}
              />
              <TouchableOpacity
                onPress={handleSendOtp}
                disabled={loading || timer > 0}
                activeOpacity={0.7}
              >
                <Text style={[styles.resendText, (loading || timer > 0) && styles.resendTextDisabled]}>
                  {timer > 0 ? `Resend OTP in ${timer}s` : "Resend OTP"}
                </Text>
              </TouchableOpacity>
            </>
          ) : null}

          {errorMsg ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorBannerIcon}>⚠️</Text>
              <Text style={styles.errorBannerText}>{errorMsg}</Text>
            </View>
          ) : null}

          <TouchableOpacity
            style={[styles.primaryButton, loading && styles.primaryButtonDisabled]}
            onPress={otpMode ? (otpSent ? handleVerifyOtp : handleSendOtp) : handleLogin}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={styles.primaryButtonText}>
                {otpMode ? (otpSent ? "Verify OTP" : "Send OTP") : "Login"}
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity onPress={handleToggleMode} disabled={loading}>
            <Text style={styles.linkText}>
              {otpMode ? "Try login with Password" : "Try Login with OTP"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => navigation.navigate("Signup")}>
            <Text style={styles.linkText}>Create a new account</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7FF",
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: "#111827",
    textAlign: "center",
  },
  subtitle: {
    fontSize: 15,
    color: "#6B7280",
    textAlign: "center",
    marginTop: 8,
    marginBottom: 24,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 20,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  label: {
    fontSize: 14,
    color: "#374151",
    fontWeight: "600",
    marginBottom: 8,
  },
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
  passwordContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 12,
    backgroundColor: "#FAFAFA",
    marginBottom: 14,
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: "#111827",
  },
  eyeButton: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FECACA",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
    gap: 8,
  },
  errorBannerIcon: {
    fontSize: 14,
    marginTop: 1,
  },
  errorBannerText: {
    flex: 1,
    color: "#B91C1C",
    fontSize: 13,
    fontWeight: "600",
    lineHeight: 18,
  },
  primaryButton: {
    backgroundColor: "#4F46E5",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 8,
  },
  primaryButtonDisabled: {
    backgroundColor: "#818CF8",
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  resendText: {
    color: "#4F46E5",
    fontSize: 13,
    fontWeight: "600",
    marginTop: -4,
    marginBottom: 14,
    textAlign: "right",
  },
  resendTextDisabled: {
    color: "#9CA3AF",
  },
  linkText: {
    color: "#4F46E5",
    textAlign: "center",
    marginTop: 16,
    fontWeight: "600",
  },
});
