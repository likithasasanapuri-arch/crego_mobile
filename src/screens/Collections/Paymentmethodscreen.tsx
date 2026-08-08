import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  DeviceEventEmitter,
} from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import RazorpayCheckout from "react-native-razorpay";
import { axiosClient } from "../../api/axios";
import { COLORS } from "../../constants/colors";

const formatIndianNumber = (val: string): string => {
  const num = val.replace(/,/g, "");
  if (!num || isNaN(Number(num))) return val;
  const [intPart, decPart] = num.split(".");
  const lastThree = intPart.slice(-3);
  const rest = intPart.slice(0, -3);
  const formatted = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + (rest ? "," : "") + lastThree;
  return decPart !== undefined ? formatted + "." + decPart : formatted;
};

type PaymentMethodKey = "online" | "wallet";

interface ChequeImageParam {
  uri: string | null;
}

interface PaymentMethodRouteParams {
  totalAmount: number;
  orderData: any;
  cheques: any[];
  chequeImages: ChequeImageParam[];
  numCheques: number;
  handlingFee: number;
  deliveryFee: number;
  platformFee: number;
  additionalCheques: number;
  perChequeRate: number;
  pickupDate: string;
}

const METHODS: { key: PaymentMethodKey; label: string; sub: string; icon: string }[] = [
  {
    key: "online",
    label: "UPI • Cards • Net Banking • Wallets",
    sub: "Pay instantly using any UPI app",
    icon: "📱",
  },
  {
    key: "wallet",
    label: "Crego Wallet",
    sub: "Pay from your digital wallet balance",
    icon: "👛",
  },
];

const getApiErrorMessage = (error: any, fallback: string) =>
  error?.response?.data?.message || error?.response?.data?.error || error?.message || fallback;

export default function PaymentMethodScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const params = route.params as PaymentMethodRouteParams;

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodKey>("online");
  const [isProcessing, setIsProcessing] = useState(false);
  const [dbOrderId, setDbOrderId] = useState<string | null>(null);
  const [walletBalance, setWalletBalance] = useState(0);

  // Fetch wallet balance directly — same pattern ChequePaymentTab.tsx already
  // uses to load profile data, rather than relying on a context provider.
  useEffect(() => {
    let mounted = true;
    axiosClient
      .get("/auth/profile")
      .then((res) => {
        if (!mounted) return;
        const profileData = res.data;
        const account = profileData?.accounts?.[0] || {};
        const balance = Number(account?.wallet?.balance ?? profileData?.wallet?.balance ?? 0);
        setWalletBalance(balance);
      })
      .catch(() => {
        // Non-fatal — wallet option just shows as unavailable/insufficient below.
      });
    return () => {
      mounted = false;
    };
  }, []);

  const {
    totalAmount,
    orderData,
    cheques,
    chequeImages = [],
    numCheques,
    handlingFee,
    deliveryFee,
    platformFee,
    additionalCheques,
    perChequeRate,
    pickupDate,
  } = params;

  // Order is only created in the backend once the user actually taps Pay —
  // mirrors the web app's lazy initialize-on-pay behavior.
  const ensureOrderInitialized = async (): Promise<string> => {
    if (dbOrderId) return dbOrderId;

    const initRes = await axiosClient.post("/payments/initialize-order", { orderData, cheques });
    if (!initRes.data?.success || !initRes.data?.db_order_id) {
      throw new Error(initRes.data?.message || "Failed to initialize order.");
    }
    const newOrderId = String(initRes.data.db_order_id);
    setDbOrderId(newOrderId);

    if (orderData?.payment_type === "give" && chequeImages.some((img) => img.uri)) {
      try {
        const formData = new FormData();
        chequeImages.forEach((img, index) => {
          if (!img.uri) return;
          formData.append(`front_${index}`, {
            uri: img.uri,
            name: `cheque-front-${index + 1}.jpg`,
            type: "image/jpeg",
          } as any);
        });
        await axiosClient.post(`/orders/${newOrderId}/pre-attach-images`, formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      } catch (imageError: any) {
        console.warn("Cheque image pre-attach failed:", getApiErrorMessage(imageError, "Upload failed"));
      }
    }

    return newOrderId;
  };

  const goToSuccess = (method: string, paymentId: string, orderId: string) => {
    DeviceEventEmitter.emit("orders:refresh");
    DeviceEventEmitter.emit("dashboard:refresh");
    DeviceEventEmitter.emit("cheque:order-placed");
    navigation.replace("PaymentSuccess", {
      method,
      paymentId,
      orderId,
      amount: totalAmount,
      pickupDate,
    });
  };

  const payWithWallet = async (orderId: string) => {
    if (walletBalance < totalAmount) {
      Alert.alert("Insufficient Balance", "Please top up your wallet or choose another payment method.");
      return;
    }
    const res = await axiosClient.post("/payments/pay-with-wallet", {
      db_order_id: orderId,
      amount: totalAmount,
    });
    if (!res.data?.success) {
      throw new Error(res.data?.message || "Wallet payment failed.");
    }
    goToSuccess("wallet", `WLT-${orderId}`, orderId);
  };

  const payWithRazorpay = async (orderId: string) => {
    const orderRes = await axiosClient.post("/payments/create-order", {
      amount: totalAmount,
      db_order_id: orderId,
    });
    if (!orderRes.data?.success) {
      throw new Error("Failed to create payment order. Server error.");
    }
    const razorpayOrder = orderRes.data.order;

    const options = {
      key: process.env.EXPO_PUBLIC_RAZORPAY_KEY_ID,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      name: "Crego",
      description: "Payment Transaction",
      order_id: razorpayOrder.id,
      theme: { color: "#059669" },
    };

    let checkoutResult;
    try {
      checkoutResult = await RazorpayCheckout.open(options);
    } catch (checkoutError: any) {
      // react-native-razorpay rejects on cancel/failure with { code, description }
      if (checkoutError?.code !== 0) {
        throw new Error(checkoutError?.description || "Payment cancelled or failed.");
      }
      throw new Error("Payment cancelled.");
    }

    const verifyRes = await axiosClient.post("/payments/verify-payment", {
      razorpay_order_id: checkoutResult.razorpay_order_id,
      razorpay_payment_id: checkoutResult.razorpay_payment_id,
      razorpay_signature: checkoutResult.razorpay_signature,
      db_order_id: orderId,
      paymentMethod: "online",
    });

    if (!verifyRes.data?.success) {
      throw new Error("Payment verification failed. Please contact support.");
    }
    goToSuccess("online", checkoutResult.razorpay_payment_id, orderId);
  };

  const handlePayment = async () => {
    setIsProcessing(true);
    try {
      const orderId = await ensureOrderInitialized();
      if (paymentMethod === "wallet") {
        await payWithWallet(orderId);
      } else {
        await payWithRazorpay(orderId);
      }
    } catch (error: any) {
      Alert.alert("Payment Failed", getApiErrorMessage(error, "Something went wrong. Please try again."));
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 32 }}>
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Select Payment Method</Text>
      </View>

      {/* Payment methods */}
      <View style={styles.card}>
        {METHODS.map((m) => {
          const disabled = m.key === "wallet" && walletBalance < totalAmount;
          const selected = paymentMethod === m.key;
          return (
            <TouchableOpacity
              key={m.key}
              disabled={disabled}
              onPress={() => setPaymentMethod(m.key)}
              activeOpacity={0.8}
              style={[
                styles.methodRow,
                selected && styles.methodRowSelected,
                disabled && styles.methodRowDisabled,
              ]}
            >
              <View style={styles.methodIconWrap}>
                <Text style={{ fontSize: 20 }}>{m.icon}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.methodLabel}>{m.label}</Text>
                <Text style={styles.methodSub}>{m.sub}</Text>
                {m.key === "wallet" && (
                  <Text style={[styles.walletBalanceText, disabled && styles.walletBalanceLow]}>
                    Available Balance: ₹{formatIndianNumber(walletBalance.toFixed(2))}
                  </Text>
                )}
              </View>
              <View style={[styles.radioOuter, selected && styles.radioOuterSelected]}>
                {selected ? <View style={styles.radioInner} /> : null}
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Order summary */}
      <View style={styles.card}>
        <Text style={styles.summaryTitle}>Order Summary</Text>

        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>No of Cheques</Text>
          <Text style={styles.summaryValueBold}>{String(numCheques).padStart(2, "0")}</Text>
        </View>

        <View style={styles.divider} />

        <Text style={styles.feeSectionTitle}>Payment Information</Text>

        <View style={styles.summaryRow}>
          <Text style={styles.feeLabel}>Cheque Handling Fee</Text>
          <Text style={styles.feeValue}>₹{formatIndianNumber(handlingFee.toFixed(2))}</Text>
        </View>

        {additionalCheques > 0 && (
          <View style={styles.summaryRow}>
            <Text style={styles.feeLabel}>
              Additional Cheques ({additionalCheques} × ₹{perChequeRate})
            </Text>
            <Text style={styles.feeValue}>₹{formatIndianNumber(deliveryFee.toFixed(2))}</Text>
          </View>
        )}

        <View style={styles.summaryRow}>
          <Text style={styles.feeLabel}>Platform Fee</Text>
          <Text style={styles.feeValue}>₹{formatIndianNumber(platformFee.toFixed(2))}</Text>
        </View>

        <View style={styles.dashedDivider} />

        <View style={styles.summaryRow}>
          <Text style={styles.totalLabel}>Total to Pay</Text>
          <Text style={styles.totalValue}>₹{formatIndianNumber(totalAmount.toFixed(2))}</Text>
        </View>

        <TouchableOpacity
          style={[styles.payBtn, isProcessing && styles.payBtnDisabled]}
          onPress={handlePayment}
          disabled={isProcessing}
          activeOpacity={0.85}
        >
          {isProcessing ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Text style={styles.payBtnText}>Pay ₹{formatIndianNumber(totalAmount.toFixed(2))}</Text>
          )}
        </TouchableOpacity>

        <Text style={styles.secureText}>🔒 100% Secure · Powered by Razorpay</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F3F4F6",
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  backBtn: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  backIcon: {
    fontSize: 20,
    color: "#64748B",
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#1E293B",
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 16,
    marginHorizontal: 14,
    marginTop: 14,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  methodRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#F8FAFC",
    marginBottom: 12,
  },
  methodRowSelected: {
    borderWidth: 2,
    borderColor: COLORS.green,
    backgroundColor: "#F0FDF4",
  },
  methodRowDisabled: {
    opacity: 0.6,
  },
  methodIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 1 },
    shadowRadius: 4,
    elevation: 1,
  },
  methodLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1E293B",
  },
  methodSub: {
    fontSize: 12,
    color: "#94A3B8",
    marginTop: 2,
  },
  walletBalanceText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.green,
    marginTop: 4,
  },
  walletBalanceLow: {
    color: "#EF4444",
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#CBD5E1",
    alignItems: "center",
    justifyContent: "center",
  },
  radioOuterSelected: {
    borderColor: COLORS.green,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.green,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#1E293B",
    marginBottom: 12,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: 13,
    color: "#64748B",
  },
  summaryValueBold: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1E293B",
  },
  divider: {
    height: 1,
    backgroundColor: "#E5E7EB",
    marginVertical: 8,
  },
  dashedDivider: {
    borderTopWidth: 1,
    borderTopColor: "#CBD5E1",
    borderStyle: "dashed",
    marginVertical: 12,
  },
  feeSectionTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1E293B",
    marginBottom: 8,
  },
  feeLabel: {
    fontSize: 12,
    color: "#64748B",
    flexShrink: 1,
    paddingRight: 8,
  },
  feeValue: {
    fontSize: 12,
    color: "#1E293B",
  },
  totalLabel: {
    fontSize: 15,
    fontWeight: "800",
    color: "#1E293B",
  },
  totalValue: {
    fontSize: 15,
    fontWeight: "800",
    color: COLORS.green,
  },
  payBtn: {
    backgroundColor: COLORS.green,
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 8,
  },
  payBtnDisabled: {
    opacity: 0.7,
  },
  payBtnText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
  secureText: {
    fontSize: 11,
    color: "#94A3B8",
    textAlign: "center",
    marginTop: 10,
  },
});