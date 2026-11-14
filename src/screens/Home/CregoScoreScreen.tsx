import React from "react";
import {
  Image,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import {
  ArrowLeft,
  BadgeCheck,
  Calculator,
  CheckCircle2,
  Eye,
  RefreshCcw,
  ShieldCheck,
  TrendingUp,
  Users,
  XCircle,
} from "lucide-react-native";
import { RootStackParamList } from "../../navigation/AppNavigator";
import { colors } from "../../constants/colors";

const habits = [
  {
    Icon: CheckCircle2,
    title: "Cleared cheque",
    description: "Every eligible cheque that clears receives 100 points.",
    color: colors.success,
    backgroundColor: "#ECFDF5",
  },
  {
    Icon: XCircle,
    title: "Bounced cheque",
    description: "Every eligible bounced cheque receives 0 points.",
    color: "#E11D48",
    backgroundColor: "#FFF1F2",
  },
  {
    Icon: RefreshCcw,
    title: "Rolling record",
    description: "The latest 50 eligible cheque transactions are used.",
    color: colors.blue,
    backgroundColor: "#EFF6FF",
  },
];

const sampleRows = [
  { cheque: "1st Cheque", result: "Cleared", score: "100", color: colors.success },
  { cheque: "2nd Cheque", result: "Bounced", score: "0", color: "#E11D48" },
  { cheque: "3rd Cheque", result: "Cleared", score: "100", color: colors.success },
  { cheque: "4th Cheque", result: "Bounced", score: "0", color: "#E11D48" },
];

const uses = [
  "Doing business",
  "Giving a hand loan",
  "Accepting a cheque",
  "Entering a payment arrangement",
];

const benefits = [
  { Icon: ShieldCheck, title: "Build Trust" },
  { Icon: BadgeCheck, title: "Build a Stronger Reputation" },
  { Icon: TrendingUp, title: "Create Better Business Opportunities" },
  { Icon: Users, title: "Build Confidence in Business Dealings" },
];

const rules = [
  "Tracks the latest 50 eligible cheque transactions",
  "Only cheques of Rs. 10,000 and above are counted",
  "Uses a rolling 50-transaction system",
  "Score range: 0-100",
];

export default function CregoScoreScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.screen} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <TouchableOpacity
            accessibilityLabel="Back to home"
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <ArrowLeft color={colors.textDark} size={22} />
          </TouchableOpacity>
          <Text style={styles.headerBrand}>CREGO Score</Text>
          <View style={styles.headerSpacer} />
        </View>

        <View style={styles.hero}>
          <Text style={styles.eyebrow}>CREGO Score</Text>
          <Text style={styles.heroTitle}>Understand. Build. Earn Trust.</Text>
          <Text style={styles.heroBody}>
            Your payment behaviour becomes your business reputation. CREGO Score helps people understand how consistently a party clears eligible cheques.
          </Text>
          <TouchableOpacity style={styles.primaryButton} onPress={() => navigation.navigate("Collections")}>
            <Text style={styles.primaryButtonText}>Start Building</Text>
          </TouchableOpacity>
          <View style={styles.heroImageWrap}>
            <Image source={require("../../assets/images/business-woman.png")} style={styles.heroImage} />
            <View style={styles.scoreOverlay}>
              <Text style={styles.overlayLabel}>Current example score</Text>
              <View style={styles.overlayValueRow}>
                <View>
                  <Text style={styles.overlayValue}>50</Text>
                  <Text style={styles.overlayOf}>of 100</Text>
                </View>
                <View style={styles.scoreTrack}>
                  <View style={styles.scoreFill} />
                </View>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Image
            source={require("../../assets/images/Cheque Flow.png")}
            style={styles.chequeImage}
            resizeMode="cover"
          />
          <Text style={[styles.eyebrow, styles.blueEyebrow]}>What it means</Text>
          <Text style={styles.sectionTitle}>A simple score for cheque reliability</Text>
          <Text style={styles.sectionBody}>
            The CREGO Score tracks cheque transactions and shows how reliable a party is in clearing eligible cheques.
          </Text>
          <View style={styles.habitList}>
            {habits.map(({ Icon, title, description, color, backgroundColor }) => (
              <View key={title} style={[styles.habitCard, { backgroundColor }]}>
                <Icon color={color} size={24} />
                <Text style={styles.habitTitle}>{title}</Text>
                <Text style={styles.habitBody}>{description}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={[styles.section, styles.mutedSection]}>
          <View style={styles.iconTile}>
            <Calculator color={colors.white} size={25} />
          </View>
          <Text style={styles.sectionTitle}>How the score is calculated</Text>
          <Text style={styles.sectionBody}>
            Each cleared cheque receives 100 points and each bounced cheque receives 0 points. Your score is the average of up to the latest 50 eligible transactions.
          </Text>
          <View style={styles.formulaCard}>
            <Text style={styles.formulaTitle}>Example formula</Text>
            <Text style={styles.formulaText}>(100 + 0 + 100 + 0) / 4 = 50/100</Text>
            <Text style={styles.formulaMeta}>Transactions tracked: 4</Text>
          </View>
          <View style={styles.tableCard}>
            <View style={[styles.tableRow, styles.tableHeader]}>
              <Text style={[styles.tableHeaderText, styles.tableCheque]}>Cheque</Text>
              <Text style={[styles.tableHeaderText, styles.tableResult]}>Result</Text>
              <Text style={[styles.tableHeaderText, styles.tableScore]}>Score</Text>
            </View>
            {sampleRows.map((row) => (
              <View key={row.cheque} style={styles.tableRow}>
                <Text style={[styles.tableCell, styles.tableCheque]}>{row.cheque}</Text>
                <Text style={[styles.tableCell, styles.tableResult, { color: row.color }]}>{row.result}</Text>
                <Text style={[styles.tableCell, styles.tableScore]}>{row.score}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <View style={[styles.iconTile, styles.skyIconTile]}>
            <Eye color={colors.white} size={25} />
          </View>
          <Text style={styles.sectionTitle}>Who can see it?</Text>
          <Text style={styles.sectionBody}>
            CREGO users across India can view a CREGO Score to make more informed decisions before working with a party.
          </Text>
          <View style={styles.useList}>
            {uses.map((item) => (
              <View key={item} style={styles.useItem}>
                <CheckCircle2 color={colors.success} size={18} />
                <Text style={styles.useText}>{item}</Text>
              </View>
            ))}
          </View>
          <View style={styles.priceRow}>
            <View style={[styles.priceCard, styles.freeCard]}>
              <Text style={styles.priceLabel}>First 5 views</Text>
              <Text style={styles.priceValue}>Free</Text>
              <Text style={styles.priceBody}>Initial score views have no charge.</Text>
            </View>
            <View style={[styles.priceCard, styles.paidCard]}>
              <Text style={[styles.priceLabel, styles.paidLabel]}>After that</Text>
              <Text style={[styles.priceValue, styles.paidValue]}>Rs. 20</Text>
              <Text style={styles.priceBody}>Per additional CREGO Score view.</Text>
            </View>
          </View>
        </View>

        <View style={[styles.section, styles.greenSection]}>
          <Text style={styles.sectionTitle}>Why your CREGO Score matters</Text>
          <Text style={styles.sectionBody}>
            A good score reflects consistent cheque-clearance behaviour and helps you build greater trust with the people and businesses you deal with.
          </Text>
          <View style={styles.benefitGrid}>
            {benefits.map(({ Icon, title }) => (
              <View key={title} style={styles.benefitCard}>
                <Icon color="#059669" size={24} />
                <Text style={styles.benefitTitle}>{title}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.eyebrow}>Important points</Text>
          <Text style={styles.sectionTitle}>Good payment habits, better business future</Text>
          <Text style={styles.sectionBody}>Pay on time. Build your score. Build your reputation.</Text>
          <View style={styles.ruleList}>
            {rules.map((rule) => (
              <View key={rule} style={styles.ruleItem}>
                <CheckCircle2 color={colors.success} size={18} />
                <Text style={styles.ruleText}>{rule}</Text>
              </View>
            ))}
          </View>
          <Image
            source={require("../../assets/images/crego-dashboard-preview.png")}
            style={styles.dashboardImage}
            resizeMode="contain"
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.white },
  screen: { flex: 1, backgroundColor: colors.white },
  content: { paddingBottom: 32 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  backButton: { width: 40, height: 40, justifyContent: "center", alignItems: "center" },
  headerBrand: { fontSize: 16, fontWeight: "800", color: colors.textDark },
  headerSpacer: { width: 40 },
  hero: { backgroundColor: colors.slateBg, paddingHorizontal: 20, paddingTop: 30, paddingBottom: 22 },
  eyebrow: { color: colors.success, fontSize: 12, fontWeight: "800", letterSpacing: 1.2, textTransform: "uppercase" },
  blueEyebrow: { color: colors.blue },
  heroTitle: { marginTop: 10, color: colors.textHeading, fontSize: 32, lineHeight: 38, fontWeight: "800" },
  heroBody: { marginTop: 14, color: colors.textBody, fontSize: 15, lineHeight: 23 },
  primaryButton: { alignSelf: "flex-start", marginTop: 20, borderRadius: 8, backgroundColor: colors.success, paddingHorizontal: 20, paddingVertical: 12 },
  primaryButtonText: { color: colors.white, fontWeight: "800", fontSize: 14 },
  heroImageWrap: { marginTop: 24, position: "relative" },
  heroImage: { width: "100%", height: 230, borderRadius: 8 },
  scoreOverlay: { position: "absolute", left: 12, right: 12, bottom: 12, borderRadius: 8, backgroundColor: "rgba(255,255,255,0.96)", padding: 14 },
  overlayLabel: { color: colors.textMuted, textTransform: "uppercase", fontWeight: "800", fontSize: 10, letterSpacing: 1 },
  overlayValueRow: { marginTop: 6, flexDirection: "row", alignItems: "flex-end", gap: 16 },
  overlayValue: { color: colors.textHeading, fontSize: 34, lineHeight: 36, fontWeight: "800" },
  overlayOf: { color: colors.textMuted, fontSize: 12, fontWeight: "700" },
  scoreTrack: { flex: 1, height: 10, borderRadius: 5, backgroundColor: "#E2E8F0", marginBottom: 6, overflow: "hidden" },
  scoreFill: { width: "50%", height: "100%", backgroundColor: colors.success },
  section: { paddingHorizontal: 20, paddingVertical: 30 },
  mutedSection: { backgroundColor: colors.slateBg },
  greenSection: { backgroundColor: "#ECFDF5" },
  sectionTitle: { marginTop: 10, fontSize: 25, lineHeight: 31, fontWeight: "800", color: colors.textHeading },
  sectionBody: { marginTop: 12, color: colors.textBody, fontSize: 14.5, lineHeight: 22 },
  chequeImage: { width: "100%", height: 240, borderRadius: 8, marginBottom: 28 },
  habitList: { marginTop: 20, gap: 12 },
  habitCard: { borderRadius: 8, padding: 16 },
  habitTitle: { marginTop: 10, fontSize: 15, fontWeight: "800", color: colors.textDark },
  habitBody: { marginTop: 5, fontSize: 13, lineHeight: 19, color: colors.textBody },
  iconTile: { width: 48, height: 48, borderRadius: 8, backgroundColor: colors.indigo, justifyContent: "center", alignItems: "center" },
  skyIconTile: { backgroundColor: colors.sky },
  formulaCard: { marginTop: 20, borderWidth: 1, borderColor: "#BFDBFE", borderRadius: 8, backgroundColor: colors.white, padding: 16 },
  formulaTitle: { color: colors.textDark, fontSize: 14, fontWeight: "800" },
  formulaText: { marginTop: 8, color: colors.textBody, fontSize: 14, lineHeight: 21 },
  formulaMeta: { marginTop: 8, color: colors.textMuted, fontSize: 12, fontWeight: "700" },
  tableCard: { marginTop: 18, borderWidth: 1, borderColor: colors.border, borderRadius: 8, overflow: "hidden", backgroundColor: colors.white },
  tableRow: { flexDirection: "row", alignItems: "center", borderTopWidth: 1, borderTopColor: colors.borderLight, paddingHorizontal: 14, paddingVertical: 13 },
  tableHeader: { borderTopWidth: 0, backgroundColor: colors.textHeading },
  tableHeaderText: { color: colors.white, fontSize: 11, fontWeight: "800", textTransform: "uppercase" },
  tableCell: { color: colors.textDark, fontSize: 13, fontWeight: "700" },
  tableCheque: { flex: 1.25 },
  tableResult: { flex: 1 },
  tableScore: { flex: 0.5, textAlign: "right" },
  useList: { marginTop: 20, gap: 10 },
  useItem: { flexDirection: "row", alignItems: "center", gap: 10, borderWidth: 1, borderColor: colors.borderLight, borderRadius: 8, backgroundColor: colors.slateBg, padding: 13 },
  useText: { flex: 1, color: colors.textDark, fontSize: 13.5, fontWeight: "700" },
  priceRow: { flexDirection: "row", gap: 12, marginTop: 20 },
  priceCard: { flex: 1, minHeight: 160, borderRadius: 8, padding: 16 },
  freeCard: { backgroundColor: "#ECFDF5", borderWidth: 1, borderColor: "#BBF7D0" },
  paidCard: { backgroundColor: "#EFF6FF", borderWidth: 1, borderColor: "#BFDBFE" },
  priceLabel: { color: "#047857", fontSize: 11, fontWeight: "800", textTransform: "uppercase" },
  paidLabel: { color: "#1D4ED8" },
  priceValue: { marginTop: 12, color: "#047857", fontSize: 27, fontWeight: "800" },
  paidValue: { color: "#1D4ED8", fontSize: 23 },
  priceBody: { marginTop: 10, color: colors.textBody, fontSize: 12, lineHeight: 17 },
  benefitGrid: { marginTop: 20, gap: 12 },
  benefitCard: { borderWidth: 1, borderColor: "#BBF7D0", borderRadius: 8, backgroundColor: colors.white, padding: 16 },
  benefitTitle: { marginTop: 10, color: colors.textDark, fontSize: 14.5, fontWeight: "800" },
  ruleList: { marginTop: 20, gap: 10 },
  ruleItem: { flexDirection: "row", gap: 10, alignItems: "center", borderWidth: 1, borderColor: colors.borderLight, borderRadius: 8, backgroundColor: colors.white, padding: 13 },
  ruleText: { flex: 1, color: colors.textBody, fontSize: 13, fontWeight: "700" },
  dashboardImage: { marginTop: 22, width: "100%", height: 220, borderRadius: 8, backgroundColor: colors.slateBg },
});
