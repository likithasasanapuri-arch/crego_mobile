import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import { COLORS } from "../../constants/colors";

interface PaymentSuccessRouteParams {
  method: string;
  paymentId: string;
  orderId: string;
  amount: number;
  pickupDate: string;
}

export default function PaymentSuccessScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { method, paymentId, orderId, amount, pickupDate } = route.params as PaymentSuccessRouteParams;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.checkCircle}>
        <Text style={styles.checkMark}>✓</Text>
      </View>

      <Text style={styles.title}>Order Placed Successfully</Text>
      <Text style={styles.subtitle}>
        Your cheque pickup request has been scheduled{pickupDate ? ` for ${pickupDate}` : ""}.
      </Text>

      <View style={styles.detailsCard}>
        <DetailRow label="Order ID" value={orderId} />
        <DetailRow label="Amount Paid" value={`₹${Number(amount).toFixed(2)}`} />
        <DetailRow label="Payment Method" value={method === "wallet" ? "Crego Wallet" : "Online Payment"} />
        <DetailRow label="Payment Reference" value={paymentId} last />
      </View>

      <TouchableOpacity
        style={styles.primaryBtn}
        activeOpacity={0.85}
        onPress={() => navigation.navigate("Orders")}
      >
        <Text style={styles.primaryBtnText}>View Orders</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.secondaryBtn}
        activeOpacity={0.85}
        onPress={() => navigation.navigate("Cheque Payments")}
      >
        <Text style={styles.secondaryBtnText}>Book Another Cheque</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const DetailRow = ({ label, value, last }: { label: string; value: string; last?: boolean }) => (
  <View style={[styles.detailRow, !last && styles.detailRowBorder]}>
    <Text style={styles.detailLabel}>{label}</Text>
    <Text style={styles.detailValue} numberOfLines={1}>
      {value}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    paddingTop: 56,
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  checkCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: "#DCFCE7",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  checkMark: {
    fontSize: 44,
    fontWeight: "900",
    color: COLORS.green,
  },
  title: {
    fontSize: 20,
    fontWeight: "800",
    color: "#0F172A",
    textAlign: "center",
  },
  subtitle: {
    fontSize: 13,
    color: "#64748B",
    textAlign: "center",
    marginTop: 8,
    lineHeight: 19,
  },
  detailsCard: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    marginTop: 28,
    paddingHorizontal: 16,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 14,
    gap: 12,
  },
  detailRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  detailLabel: {
    fontSize: 12,
    color: "#64748B",
    fontWeight: "600",
  },
  detailValue: {
    fontSize: 13,
    color: "#1F2937",
    fontWeight: "700",
    flexShrink: 1,
    textAlign: "right",
  },
  primaryBtn: {
    width: "100%",
    backgroundColor: COLORS.green,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 32,
  },
  primaryBtnText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
  secondaryBtn: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 12,
    borderWidth: 1,
    borderColor: "#D1D5DB",
  },
  secondaryBtnText: {
    color: "#4B5563",
    fontSize: 15,
    fontWeight: "700",
  },
});