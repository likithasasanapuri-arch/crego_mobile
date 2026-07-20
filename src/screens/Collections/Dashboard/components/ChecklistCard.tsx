import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { ChecklistItem } from "../dashboard-types";

interface ChecklistCardProps {
  items: ChecklistItem[];
}

const ChecklistCard: React.FC<ChecklistCardProps> = ({ items }) => {
  const doneCount = items.filter((i) => i.complete).length;

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Profile Checklist</Text>
        <Text style={styles.progress}>
          {doneCount}/{items.length}
        </Text>
      </View>

      <View style={styles.list}>
        {items.map((item) => (
          <View key={item.label} style={styles.row}>
            <View style={[styles.dot, item.complete ? styles.dotComplete : styles.dotPending]}>
              {item.complete && <Text style={styles.check}>✓</Text>}
            </View>
            <Text style={[styles.label, item.complete ? styles.labelComplete : styles.labelPending]}>
              {item.label}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  title: { fontSize: 14, fontWeight: "700", color: "#374151" },
  progress: { fontSize: 12, fontWeight: "700", color: "#6D28D9" },
  list: { gap: 10 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  dot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
  },
  dotComplete: { backgroundColor: "#10B981", borderColor: "#10B981" },
  dotPending: { backgroundColor: "transparent", borderColor: "#D1D5DB" },
  check: { fontSize: 10, color: "#fff", fontWeight: "900" },
  label: { fontSize: 12, flex: 1 },
  labelComplete: { color: "#374151", fontWeight: "600" },
  labelPending: { color: "#9CA3AF" },
});

export default ChecklistCard;