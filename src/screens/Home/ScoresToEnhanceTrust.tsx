import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import Svg, { Path } from "react-native-svg";
import { Gauge, MessageCircle, User } from "lucide-react-native";
import { RootStackParamList } from "../../navigation/AppNavigator";
import { colors } from "../../constants/colors";

const features = [
  {
    Icon: Gauge,
    title: "Know before you trust",
    description:
      "Before giving products on credit to anyone, check their Transaction Meter. One glance tells you whether they're a reliable payer or a risk — before it costs you.",
  },
  {
    Icon: MessageCircle,
    title: "Reward for good behaviour",
    description:
      "Businesses that pay on time build a stronger score automatically. A high meter opens doors — better credit terms, faster trade approvals, and more willing partners.",
  },
  {
    Icon: User,
    title: "A self-cleaning ecosystem",
    description:
      "When poor payers know their last 10 transactions are visible to every potential partner, behaviour improves. The Meter raises the standard of trust across the platform.",
  },
];

function CreditGauge() {
  return (
    <View style={styles.gaugeCard}>
      {/* Floating badge */}
      <View style={styles.badge}>
        <Text style={styles.badgePercent}>100%</Text>
        <Text style={styles.badgeLabel}>Debt Payment</Text>
      </View>

      <Text style={styles.gaugeTitle}>Your Credit Score</Text>

      <View style={styles.gaugeSvgWrap}>
        <Svg viewBox="0 0 200 110" width="100%" height="110">
          <Path
            d="M 15 100 A 85 85 0 0 1 185 100"
            fill="none"
            stroke="#E2E8F0"
            strokeWidth={14}
            strokeLinecap="round"
          />
          <Path
            d="M 15 100 A 85 85 0 0 1 185 100"
            fill="none"
            stroke="#2563EB"
            strokeWidth={14}
            strokeLinecap="round"
            strokeDasharray="267"
            strokeDashoffset="23"
          />
        </Svg>
        <View style={styles.gaugeNumberWrap}>
          <Text style={styles.gaugeNumber}>824</Text>
        </View>
      </View>

      <Text style={styles.gaugeStatus}>Excellent!</Text>
    </View>
  );
}

export default function ScoresToEnhanceTrust() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  return (
    <View style={styles.section}>
      <CreditGauge />

      <View style={styles.content}>
        <Text style={styles.heading}>Scores to enhance Trust</Text>
        <Text style={styles.subheading}>
          Your business reputation, measured by what matters most — how you
          pay, and makes it easy to check trusted partners.
        </Text>

        <View style={styles.featureList}>
          {features.map(({ Icon, title, description }) => (
            <View key={title} style={styles.featureRow}>
              <View style={styles.featureIconWrap}>
                <Icon color="#fff" size={20} />
              </View>
              <View style={styles.featureTextCol}>
                <Text style={styles.featureTitle}>{title}</Text>
                <Text style={styles.featureBody}>{description}</Text>
              </View>
            </View>
          ))}
        </View>

        <TouchableOpacity style={styles.ctaBtn} onPress={() => navigation.navigate("CregoScore")}>
          <Text style={styles.ctaText}>Learn More</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { backgroundColor: "#fff", paddingHorizontal: 16, paddingVertical: 28 },

  gaugeCard: {
    backgroundColor: "#fff",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#F1F5F9",
    paddingTop: 34,
    paddingBottom: 20,
    paddingHorizontal: 20,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 12,
    elevation: 3,
    marginBottom: 30,
  },
  badge: {
    position: "absolute",
    top: -18,
    left: 16,
    backgroundColor: "#fff",
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "#F1F5F9",
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 6,
    elevation: 4,
  },
  badgePercent: { color: "#10B981", fontWeight: "800", fontSize: 16 },
  badgeLabel: { color: "#64748B", fontSize: 11, marginTop: 2, fontWeight: "600" },
  gaugeTitle: { fontWeight: "800", fontSize: 16, color: "#0F172A" },
  gaugeSvgWrap: { width: 220, marginTop: 12, alignItems: "center", justifyContent: "center" },
  gaugeNumberWrap: { position: "absolute", bottom: 4, alignItems: "center" },
  gaugeNumber: { fontSize: 34, fontWeight: "800", color: "#0F172A" },
  gaugeStatus: { color: "#10B981", fontWeight: "700", fontSize: 14, marginTop: 4 },

  content: {},
  heading: { fontSize: 24, fontWeight: "800", color: "#1E1B4B" },
  subheading: { marginTop: 8, fontSize: 13.5, lineHeight: 19, color: "#64748B" },

  featureList: { marginTop: 20, gap: 18 },
  featureRow: { flexDirection: "row", gap: 14 },
  featureIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.mintGreen,
    alignItems: "center",
    justifyContent: "center",
  },
  featureTextCol: { flex: 1 },
  featureTitle: { fontWeight: "800", fontSize: 14.5, color: "#0F172A" },
  featureBody: { marginTop: 4, fontSize: 12.5, lineHeight: 18, color: "#64748B" },

  ctaBtn: {
    marginTop: 22,
    backgroundColor: colors.mintGreen,
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: "center",
  },
  ctaText: { color: "#fff", fontWeight: "700", fontSize: 14 },
});
