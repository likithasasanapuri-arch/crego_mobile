import React, { useState } from "react";
import {
  Image,
  Modal,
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
  Bell,
  CheckCircle2,
  Scale,
  ShieldCheck,
  Truck,
  Wallet,
  X,
} from "lucide-react-native";
import { RootStackParamList } from "../../navigation/AppNavigator";
import { colors } from "../../constants/colors";

const steps = [
  {
    Icon: Wallet,
    number: "01.",
    title: "Agree and Raise Request",
    description: "Both parties agree on the amount, number of cheques and payment dates. Either party can raise a request on CREGO.",
    details: ["Amount agreed", "Number of cheques", "Payment dates"],
    promise: "Clear agreement before collection begins.",
  },
  {
    Icon: Truck,
    number: "02.",
    title: "Confirm and We Collect",
    description: "The other party confirms the request. Our courier partner collects the cheque and delivers it safely to CREGO Headquarters.",
    details: ["Party confirmation", "Secured pickup", "Safe delivery to CREGO HQ"],
    promise: "Secured pickup. Safe delivery.",
  },
  {
    Icon: Bell,
    number: "03.",
    title: "Track and Deposit",
    description: "Track your cheque at every step in the app. CREGO deposits it on the agreed payment date and provides confirmation.",
    details: ["Picked up", "At CREGO HQ", "Deposited", "Deposit confirmation"],
    promise: "Real-time tracking. On-time deposit.",
  },
  {
    Icon: Scale,
    number: "04.",
    title: "Cleared or Bounced",
    description: "Confirm payment as cleared or report a bounce. If it is not resolved after 10 days, CREGO Legal Assistance is available.",
    details: ["Close cleared requests", "10-day settlement window", "Legal support when needed"],
    promise: "Legal assistance available when you need it.",
  },
];

const benefits = [
  ["More Trust", "Start business with new customers confidently."],
  ["Less Follow-Up", "No more chasing payments and cheque dates."],
  ["Better Cash Flow", "Never miss a cheque deposit again."],
  ["Legal Backup", "Professional support if a cheque is dishonoured."],
];

const painPoints = [
  "Chasing clients for late payments.",
  "Worrying if a new client will disappear.",
  "Awkward legal battles if a cheque bounces.",
  "Business slows down.",
];

const peacePoints = [
  "Automated, professional follow-ups.",
  "Physical security cheques in hand.",
  "Dedicated legal team handles recovery.",
  "Business grows faster.",
];

export default function CollectionsLandingScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [selectedStep, setSelectedStep] = useState<number | null>(null);
  const activeStep = selectedStep === null ? null : steps[selectedStep];

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.screen} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <TouchableOpacity accessibilityLabel="Back to home" onPress={() => navigation.goBack()} style={styles.backButton}>
            <ArrowLeft color={colors.textDark} size={22} />
          </TouchableOpacity>
          <Text style={styles.headerBrand}>CREGO Collections</Text>
          <View style={styles.headerSpacer} />
        </View>

        <View style={styles.hero}>
          <Text style={styles.heroEyebrow}>For Indian Businesses and Individuals</Text>
          <Text style={styles.heroTitle}>Give credit. But never lose it.</Text>
          <Text style={styles.heroBody}>
            Selling on credit should not keep you up at night. CREGO collects cheques, deposits them on time, follows up, and provides structured support when things go wrong.
          </Text>
          <Image source={require("../../assets/images/image 3.png")} style={styles.heroImage} resizeMode="contain" />
        </View>

        <View style={styles.actionSection}>
          <View style={styles.actionCard}>
            <Text style={styles.actionTitle}>Cheque Pickup</Text>
            <Text style={styles.actionBody}>We collect post-dated cheques from your buyer directly from their door.</Text>
            <TouchableOpacity style={styles.actionButton} onPress={() => navigation.navigate("Collections")}>
              <Text style={styles.actionButtonText}>Request a Pickup</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.actionCard}>
            <Text style={styles.actionTitle}>Cheque Payment</Text>
            <Text style={styles.actionBody}>We deposit your cheques on the correct dates, with reminders in advance.</Text>
            <TouchableOpacity style={styles.actionButton} onPress={() => navigation.navigate("Collections")}>
              <Text style={styles.actionButtonText}>Manage Payments</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>How CREGO works</Text>
          <Text style={styles.sectionIntro}>Four simple steps to boost your business.</Text>
          <View style={styles.stepList}>
            {steps.map(({ Icon, number, title, description }, index) => (
              <View key={title} style={styles.stepCard}>
                <View style={styles.stepIcon}>
                  <Icon color="#2E7D4F" size={28} />
                </View>
                <Text style={styles.stepNumber}>{number}</Text>
                <Text style={styles.stepTitle}>{title}</Text>
                <Text style={styles.stepBody}>{description}</Text>
                <TouchableOpacity style={styles.detailsButton} onPress={() => setSelectedStep(index)}>
                  <Text style={styles.detailsButtonText}>Details</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        </View>

        <View style={[styles.section, styles.softSection]}>
          <Image source={require("../../assets/images/business-woman.png")} style={styles.businessImage} resizeMode="cover" />
          <Text style={styles.greenTitle}>Why Businesses Use CREGO</Text>
          <View style={styles.benefitList}>
            {benefits.map(([title, body]) => (
              <View key={title} style={styles.benefitRow}>
                <CheckCircle2 color="#2E7D4F" size={19} />
                <View style={styles.benefitTextWrap}>
                  <Text style={styles.benefitTitle}>{title}</Text>
                  <Text style={styles.benefitBody}>{body}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.centerTitle}>Transform the way you manage credit transactions.</Text>
          <Text style={styles.centerBody}>CREGO gives your business the confidence, control, and support to grow faster.</Text>
          <TouchableOpacity style={styles.joinButton} onPress={() => navigation.navigate("Collections")}>
            <Text style={styles.joinButtonText}>Join Now</Text>
          </TouchableOpacity>
          <Text style={styles.greenHeroTitle}>Your money. Our responsibility.</Text>
          <Text style={styles.sectionIntro}>Register once. Choose your service. We handle the rest.</Text>
          <View style={styles.featureGrid}>
            {[
              ["Never miss a deposit", "We track every cheque date, so you can focus on business."],
              ["Door-to-door pickup", "No chasing the other party yourself."],
              ["Focus on growth", "Not on payment follow-ups."],
              ["Legal support", "If a cheque bounces, we work for you."],
            ].map(([title, body]) => (
              <View key={title} style={styles.featureCell}>
                <Text style={styles.featureTitle}>{title}</Text>
                <Text style={styles.featureBody}>{body}</Text>
              </View>
            ))}
          </View>
          <Image source={require("../../assets/images/Rectangle 194.png")} style={styles.phoneImage} resizeMode="contain" />
        </View>

        <View style={[styles.section, styles.comparisonSection]}>
          <Text style={styles.greenTitle}>The Pain vs. Peace Comparison</Text>
          <Text style={styles.sectionIntro}>A clearer way to see how CREGO changes the payment process.</Text>
          <View style={styles.comparisonCard}>
            <Text style={styles.comparisonHeading}>Without CREGO</Text>
            {painPoints.map((point) => (
              <View key={point} style={styles.comparisonRow}>
                <Text style={styles.minus}>-</Text>
                <Text style={styles.comparisonText}>{point}</Text>
              </View>
            ))}
          </View>
          <View style={[styles.comparisonCard, styles.peaceCard]}>
            <Text style={styles.comparisonHeading}>With CREGO</Text>
            {peacePoints.map((point) => (
              <View key={point} style={styles.comparisonRow}>
                <Text style={styles.plus}>+</Text>
                <Text style={styles.comparisonText}>{point}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      <Modal visible={!!activeStep} transparent animationType="slide" onRequestClose={() => setSelectedStep(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <TouchableOpacity accessibilityLabel="Close details" style={styles.modalClose} onPress={() => setSelectedStep(null)}>
              <X color={colors.textMuted} size={22} />
            </TouchableOpacity>
            {activeStep && (
              <>
                <Text style={styles.modalEyebrow}>CREGO Collections</Text>
                <Text style={styles.modalNumber}>{activeStep.number}</Text>
                <Text style={styles.modalTitle}>{activeStep.title}</Text>
                <Text style={styles.modalBody}>{activeStep.description}</Text>
                <Text style={styles.includesTitle}>Includes</Text>
                <View style={styles.includesList}>
                  {activeStep.details.map((item) => (
                    <View key={item} style={styles.includeItem}>
                      <CheckCircle2 color="#2E7D4F" size={18} />
                      <Text style={styles.includeText}>{item}</Text>
                    </View>
                  ))}
                </View>
                <View style={styles.promiseBox}>
                  <Text style={styles.promiseLabel}>Our promise</Text>
                  <Text style={styles.promiseText}>{activeStep.promise}</Text>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.white },
  screen: { flex: 1, backgroundColor: colors.white },
  content: { paddingBottom: 32 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  backButton: { width: 40, height: 40, justifyContent: "center", alignItems: "center" },
  headerBrand: { fontSize: 16, fontWeight: "800", color: colors.textDark },
  headerSpacer: { width: 40 },
  hero: { backgroundColor: colors.mintGreen, paddingHorizontal: 20, paddingTop: 32, paddingBottom: 24 },
  heroEyebrow: { color: colors.white, fontSize: 13, fontWeight: "700" },
  heroTitle: { marginTop: 9, color: colors.white, fontSize: 35, lineHeight: 41, fontWeight: "800" },
  heroBody: { marginTop: 15, color: "rgba(255,255,255,0.92)", fontSize: 15, lineHeight: 23 },
  heroImage: { width: "100%", height: 235, marginTop: 16 },
  actionSection: { backgroundColor: "#2E7D4F", padding: 20, gap: 14 },
  actionCard: { backgroundColor: colors.white, borderRadius: 8, padding: 18 },
  actionTitle: { color: "#2E7D4F", fontSize: 21, fontWeight: "800" },
  actionBody: { marginTop: 8, color: colors.textBody, fontSize: 14, lineHeight: 20 },
  actionButton: { alignSelf: "flex-start", marginTop: 16, borderRadius: 20, backgroundColor: "#2E7D4F", paddingHorizontal: 18, paddingVertical: 10 },
  actionButtonText: { color: colors.white, fontWeight: "800", fontSize: 13 },
  section: { paddingHorizontal: 20, paddingVertical: 30 },
  softSection: { backgroundColor: colors.slateBg },
  sectionTitle: { color: colors.textDark, fontSize: 28, lineHeight: 34, fontWeight: "800", textAlign: "center" },
  sectionIntro: { marginTop: 9, color: colors.textMuted, fontSize: 14, lineHeight: 21, textAlign: "center" },
  stepList: { marginTop: 24, gap: 14 },
  stepCard: { borderWidth: 1, borderColor: colors.borderLight, borderRadius: 8, backgroundColor: colors.white, padding: 18 },
  stepIcon: { width: 52, height: 52, borderRadius: 26, backgroundColor: "#ECFDF5", alignItems: "center", justifyContent: "center" },
  stepNumber: { marginTop: 14, color: "#2E7D4F", fontSize: 25, fontWeight: "800" },
  stepTitle: { marginTop: 5, color: colors.textDark, fontSize: 20, fontWeight: "800" },
  stepBody: { marginTop: 8, color: colors.textBody, fontSize: 14, lineHeight: 21 },
  detailsButton: { alignSelf: "flex-start", marginTop: 16, borderWidth: 1, borderColor: "#2E7D4F", borderRadius: 20, paddingHorizontal: 18, paddingVertical: 9 },
  detailsButtonText: { color: "#2E7D4F", fontSize: 13, fontWeight: "800" },
  businessImage: { width: "100%", height: 210, borderRadius: 8 },
  greenTitle: { marginTop: 22, color: "#2E7D4F", fontSize: 27, lineHeight: 33, fontWeight: "800" },
  benefitList: { marginTop: 18, gap: 15 },
  benefitRow: { flexDirection: "row", gap: 10 },
  benefitTextWrap: { flex: 1 },
  benefitTitle: { color: colors.textDark, fontSize: 15, fontWeight: "800" },
  benefitBody: { marginTop: 3, color: colors.textBody, fontSize: 13.5, lineHeight: 19 },
  centerTitle: { color: colors.textDark, fontSize: 24, lineHeight: 31, fontWeight: "800", textAlign: "center" },
  centerBody: { marginTop: 9, color: colors.textBody, fontSize: 14.5, lineHeight: 22, textAlign: "center" },
  joinButton: { alignSelf: "center", marginTop: 18, borderRadius: 22, backgroundColor: "#4CAF7D", paddingHorizontal: 24, paddingVertical: 12 },
  joinButtonText: { color: colors.white, fontSize: 14, fontWeight: "800" },
  greenHeroTitle: { marginTop: 34, color: "#2E7D4F", fontSize: 31, lineHeight: 38, fontWeight: "800" },
  featureGrid: { marginTop: 22, gap: 14 },
  featureCell: { borderBottomWidth: 1, borderBottomColor: colors.borderLight, paddingBottom: 14 },
  featureTitle: { color: colors.textDark, fontSize: 17, fontWeight: "800" },
  featureBody: { marginTop: 4, color: colors.textBody, fontSize: 13.5, lineHeight: 20 },
  phoneImage: { width: "100%", height: 310, marginTop: 24 },
  comparisonSection: { backgroundColor: "#ECFDF5" },
  comparisonCard: { marginTop: 20, borderRadius: 8, backgroundColor: colors.white, padding: 18 },
  peaceCard: { marginTop: 14 },
  comparisonHeading: { color: "#2E7D4F", fontSize: 20, fontWeight: "800" },
  comparisonRow: { marginTop: 13, flexDirection: "row", gap: 10, alignItems: "flex-start" },
  minus: { color: "#E11D48", fontSize: 20, lineHeight: 20, fontWeight: "800" },
  plus: { color: colors.success, fontSize: 20, lineHeight: 20, fontWeight: "800" },
  comparisonText: { flex: 1, color: colors.textBody, fontSize: 14, lineHeight: 20 },
  modalBackdrop: { flex: 1, backgroundColor: "rgba(15,23,42,0.55)", justifyContent: "flex-end" },
  modalCard: { maxHeight: "86%", borderTopLeftRadius: 20, borderTopRightRadius: 20, backgroundColor: colors.white, padding: 24 },
  modalClose: { position: "absolute", top: 16, right: 16, width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  modalEyebrow: { color: "#2E7D4F", fontSize: 12, fontWeight: "800", textTransform: "uppercase" },
  modalNumber: { marginTop: 16, color: "#2E7D4F", fontSize: 36, fontWeight: "800" },
  modalTitle: { marginTop: 2, color: colors.textDark, fontSize: 27, lineHeight: 33, fontWeight: "800" },
  modalBody: { marginTop: 12, color: colors.textBody, fontSize: 14.5, lineHeight: 22 },
  includesTitle: { marginTop: 20, color: colors.textMuted, fontSize: 12, fontWeight: "800", textTransform: "uppercase" },
  includesList: { marginTop: 10, gap: 10 },
  includeItem: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 8, backgroundColor: colors.slateBg, padding: 12 },
  includeText: { flex: 1, color: colors.textDark, fontSize: 13.5, fontWeight: "700" },
  promiseBox: { marginTop: 18, borderRadius: 8, backgroundColor: "#2E7D4F", padding: 16 },
  promiseLabel: { color: "rgba(255,255,255,0.75)", fontSize: 11, fontWeight: "800", textTransform: "uppercase" },
  promiseText: { marginTop: 7, color: colors.white, fontSize: 15, lineHeight: 22, fontWeight: "800" },
});
