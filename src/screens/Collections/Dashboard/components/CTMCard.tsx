import React from "react";
import { View, Text, StyleSheet } from "react-native";
import CTMGauge from "./CTMGauge";
import { getScoreColor, getScoreStatus } from "../dashboard-utils";

interface CTMCardProps {
  score: number;
  combinedOrdersLength: number;
}

const CTMCard: React.FC<CTMCardProps> = ({ score, combinedOrdersLength }) => {
  const color = getScoreColor(score);
  const status = getScoreStatus(score);

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Crego Transaction Meter (CTM)</Text>

      <View style={styles.meterWrap}>
        <CTMGauge score={score} size={200} />
        <View style={styles.scoreOverlay}>
          <Text style={styles.scoreLabel}>Your Score</Text>
          <Text style={[styles.scoreValue, { color }]}>{score}</Text>
          <Text style={styles.scoreMax}>of 100</Text>
        </View>
      </View>

      <Text style={[styles.status, { color }]}>{status}</Text>
      <Text style={styles.basedOn}>
        Based on{" "}
        <Text style={{ color: "#16a34a", fontWeight: "700" }}>
          {combinedOrdersLength
            ? `Last ${String(Math.min(combinedOrdersLength, 5)).padStart(2, "0")} transactions`
            : "no transactions yet"}
        </Text>
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  title: { fontSize: 13, fontWeight: "700", color: "#1F2937", alignSelf: "flex-start", marginBottom: 4 },
  meterWrap: { alignItems: "center", justifyContent: "flex-end" },
  scoreOverlay: { alignItems: "center", marginTop: -18 },
  scoreLabel: { fontSize: 11, color: "#6B7280", fontWeight: "600" },
  scoreValue: { fontSize: 34, fontWeight: "900" },
  scoreMax: { fontSize: 10, color: "#9CA3AF" },
  status: { fontSize: 13, fontWeight: "700", marginTop: 2 },
  basedOn: { fontSize: 11, color: "#64748b", marginTop: 6 },
});

export default CTMCard;