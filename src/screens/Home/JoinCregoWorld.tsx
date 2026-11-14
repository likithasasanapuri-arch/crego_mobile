import React from "react";
import { Alert, View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { TrendingUp, Gift, Heart, Crown, Scale, Leaf } from "lucide-react-native";
import { RootStackParamList } from "../../navigation/AppNavigator";
import { colors } from "../../constants/colors";

const solutions = [
  {
    Icon: TrendingUp,
    title: "Crego Collections",
    description:
      "Give credit. Never lose it. Cheque pickup, on-time deposits, proactive follow-ups, and SAMA legal support if payments fail.",
    route: "CollectionsLanding" as const,
  },
  {
    Icon: Gift,
    title: "Crego Nexus",
    description:
      "Verified B2B trade network. Trade with confidence. A professional space for hiring white and blue collar talent, and connecting across the industrial and business world.",
  },
  {
    Icon: Heart,
    title: "Crego Vyapaar",
    description:
      "Exclusive B2B Marketplace. Business you can trust. A dedicated space for B2B buyers and sellers to transact, discover, and grow their businesses together.",
  },
  {
    Icon: Crown,
    title: "Crego Loan-Mitra",
    description:
      "Business finance simplified. Access capital without the hassle. Complete guidance and bank connections to help businesses secure the right loan, faster.",
  },
  {
    Icon: Scale,
    title: "Crego Asset-Mart",
    description:
      "B2B Asset Exchange. Unlock value from your assets. Buy, sell, or exchange industrial and business assets with verified B2B partners.",
  },
  {
    Icon: Leaf,
    title: "Crego Bazaar",
    description:
      "Hyperlocal B2C Commerce. Delivered from your neighbourhood. Shop from local businesses near you — faster delivery, familiar faces, better value.",
  },
];

export default function JoinCregoWorld() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  return (
    <View style={styles.section}>
      <View style={styles.headingWrap}>
        <Text style={styles.heading}>Join Crego world of Business Solutions</Text>
        <Text style={styles.subheading}>
          India's businesses are built on hard work, trust, and relationships.
          But too often, that hard work gets lost in unpaid dues, missed
          opportunities, and the wrong connections. CREGO exists to change
          that — join a world where your payments are protected, your trade
          is verified, and your growth has no ceiling.
        </Text>
      </View>

      <View style={styles.grid}>
        {solutions.map(({ Icon, title, description, route }) => (
          <TouchableOpacity
            key={title}
            style={styles.card}
            activeOpacity={route ? 0.7 : 1}
            onPress={() => {
              if (route) {
                navigation.navigate(route);
                return;
              }

              Alert.alert("Coming Soon", "This Crego solution is currently under development.");
            }}
          >
            <View style={styles.iconWrap}>
              <Icon color="#6366F1" size={20} />
            </View>
            <Text style={styles.cardTitle}>{title}</Text>
            <Text style={styles.cardBody}>{description}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { backgroundColor: colors.mintGreen, paddingHorizontal: 16, paddingVertical: 30 },
  headingWrap: { alignItems: "center" },
  heading: {
    fontSize: 22,
    fontWeight: "800",
    color: colors.white,
    textAlign: "center",
  },
  subheading: {
    marginTop: 14,
    fontSize: 13,
    lineHeight: 19,
    color: "rgba(255,255,255,0.88)",
    textAlign: "center",
  },
  grid: { marginTop: 26, gap: 14 },
  card: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 18,
    shadowColor: colors.black,
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
    elevation: 3,
  },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#FEF3C7",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  cardTitle: { fontWeight: "800", fontSize: 15, color: colors.textDark },
  cardBody: { marginTop: 6, fontSize: 12.5, lineHeight: 18, color: colors.textMuted },
});
