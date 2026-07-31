import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";

interface NotificationBannerProps {
  acceptCount: number;
  uploadOrdersCount: number;
  uploadChequesCount: number;
  isExpanded?: boolean;
  onViewAll: () => void;
  expandedContent?: React.ReactNode;
}

const NotificationBanner: React.FC<NotificationBannerProps> = ({
  acceptCount,
  uploadOrdersCount,
  uploadChequesCount,
  isExpanded,
  onViewAll,
  expandedContent,
}) => {
  const total = acceptCount + uploadOrdersCount;
  if (total === 0) return null;

  return (
    <View style={styles.wrap}>
      <View style={styles.banner}>
        <View style={styles.bellWrap}>
          <Text style={styles.bellIcon}>!</Text>
          <View style={styles.dot} />
        </View>

        <View style={styles.textCol}>
          <Text style={styles.title}>
            {total} action{total > 1 ? "s" : ""} need your attention
          </Text>
          <View style={styles.subRow}>
            {acceptCount > 0 && (
              <Text style={styles.subText}>
                {acceptCount} order{acceptCount > 1 ? "s" : ""} waiting for approval
              </Text>
            )}
            {acceptCount > 0 && uploadOrdersCount > 0 && <Text style={styles.divider}>-</Text>}
            {uploadOrdersCount > 0 && (
              <Text style={styles.subText}>
                {uploadChequesCount} cheque{uploadChequesCount > 1 ? "s" : ""} need
                {uploadChequesCount === 1 ? "s" : ""} upload
              </Text>
            )}
          </View>
        </View>

        <TouchableOpacity onPress={onViewAll} style={styles.cta} activeOpacity={0.8}>
          <Text style={styles.ctaText}>{isExpanded ? "Hide" : "View All"}</Text>
        </TouchableOpacity>
      </View>
      {isExpanded && expandedContent ? expandedContent : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    marginHorizontal: 16,
    marginTop: 12,
  },
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: "#fff9f5",
    borderWidth: 1,
    borderColor: "#fed7aa",
    borderLeftWidth: 4,
    borderLeftColor: "#f97316",
    borderRadius: 12,
  },
  bellWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#fff3e8",
    borderWidth: 1,
    borderColor: "#fed7aa",
    alignItems: "center",
    justifyContent: "center",
  },
  bellIcon: { fontSize: 18, fontWeight: "800", color: "#f97316" },
  dot: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#ef4444",
    borderWidth: 1.5,
    borderColor: "#fff9f5",
  },
  textCol: { flex: 1 },
  title: { fontSize: 13, fontWeight: "700", color: "#1e293b", marginBottom: 3 },
  subRow: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 6 },
  subText: { fontSize: 11, color: "#64748b" },
  divider: { fontSize: 11, color: "#cbd5e1" },
  cta: {
    borderWidth: 1,
    borderColor: "#f97316",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  ctaText: { fontSize: 11, fontWeight: "700", color: "#f97316" },
});

export default NotificationBanner;
