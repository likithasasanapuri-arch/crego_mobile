import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Info } from "lucide-react-native";
import CregoMeter from "./CregoMeter";
import { getScoreStatus } from "../dashboard-utils";

interface CTMCardProps {
  score: number;
  combinedOrdersLength: number;
}

const CTMCard: React.FC<CTMCardProps> = ({ score, combinedOrdersLength }) => {
  const status = getScoreStatus(score);

  return (
    <View style={styles.card}>
      <View style={styles.titleRow}>
        <Text style={styles.title}>Crego Transaction Meter (CTM)</Text>
        <Info size={15} color="#94A3B8" />
      </View>

      <View style={styles.meterContainer}>
        <CregoMeter score={score} width={280} />
        <View style={styles.meterScore}>
          <Text style={styles.yourScoreLabel}>Your Score</Text>
          <Text style={styles.scoreValue}>{score}</Text>
          <Text style={styles.scoreLabel}>of 100</Text>
        </View>
      </View>

      <Text style={styles.status}>{status}</Text>

      <Text style={styles.basedOn}>
        Your CTM is Based on{" "}
        <Text style={styles.basedOnHighlight}>
          {combinedOrdersLength
            ? `Last ${String(Math.min(combinedOrdersLength, 5)).padStart(2, "0")} Transactions`
            : "No Transactions Yet"}
        </Text>
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 4,
  },
  title: { fontSize: 15, fontWeight: "700", color: "#1E293B" },
  meterContainer: {
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  meterScore: {
    position: "absolute",
    top: "34%",
    alignItems: "center",
  },
  yourScoreLabel: { fontSize: 13, color: "#6B7280", fontWeight: "600" },
  scoreValue: { fontSize: 42, fontWeight: "900", color: "#0F172A", lineHeight: 48 },
  scoreLabel: { fontSize: 12, color: "#9CA3AF", marginTop: -2 },
  status: { fontSize: 21, fontWeight: "800", textAlign: "center", marginTop: 14, color: "#0F172A" },
  basedOn: { fontSize: 12.5, color: "#64748B", textAlign: "center", marginTop: 6 },
  basedOnHighlight: { color: "#16A34A", fontWeight: "700" },
});

export default CTMCard;