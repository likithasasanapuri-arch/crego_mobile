import React, { useState } from "react";
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Alert,
  Modal,
} from "react-native";
import Video from "react-native-video";
import { X } from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../../navigation/AppNavigator";

import IntroducingCrego from "./IntroducingCrego";
import ScoresToEnhanceTrust from "./ScoresToEnhanceTrust";
import DashboardBuiltForBusiness from "./DashboardBuiltForBusiness";
import JoinCregoWorld from "./JoinCregoWorld";

const services = [
  { name: "Collections", icon: "📦", active: true },
  { name: "Nexus", icon: "🤝", active: false },
  { name: "Vyapaar", icon: "🏪", active: false },
  { name: "Bazaar", icon: "🛍️", active: false },
  { name: "Loan Mitra", icon: "💰", active: false },
  { name: "Asset Mart", icon: "🏢", active: false },
];

function TopNav() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const handleServicePress = (service: (typeof services)[number]) => {
    if (service.active) {
      navigation.navigate("Collections");
    } else {
      Alert.alert(
        `${service.name} Service`,
        "This Crego service is coming soon to the mobile app. Stay tuned!",
        [{ text: "OK" }]
      );
    }
  };

  return (
    <>
      {/* Search header */}
      <View style={styles.searchHeader}>
        <View style={styles.searchBox}>
          <Text style={styles.searchIconText}>🔍</Text>
          <Text style={styles.searchPlaceholderText}>Search Crego services...</Text>
        </View>
      </View>

 

      {/* Categories strip */}
      <View style={styles.categoriesStrip}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoriesScroll}
        >
          {services.map((item) => (
            <TouchableOpacity
              key={item.name}
              style={styles.categoryItem}
              onPress={() => handleServicePress(item)}
            >
              <View style={[styles.categoryCircle, item.active && styles.categoryCircleActive]}>
                <Text style={styles.categoryIconText}>{item.icon}</Text>
              </View>
              <Text style={styles.categoryLabel}>{item.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    </>
  );
}

function HeroSection() {
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  return (
    <View style={styles.heroSection}>
      <Image
        source={require("../../assets/images/image 3.png")}
        style={styles.heroImage}
        resizeMode="cover"
      />

      <Text style={styles.heroTitle}>Make your Business Simple</Text>
      <Text style={styles.heroSubtitle}>
        One platform.{"\n"}Every business need.
      </Text>

      <Text style={styles.heroBody}>
        Selling on credit shouldn't keep you up at night. CREGO collects
        cheques, deposits them on time, follows up—and if things go wrong,
        our legal team steps in.
      </Text>

      <TouchableOpacity
        style={styles.heroCta}
        onPress={() => setIsGuideOpen(true)}
      >
        <Text style={styles.heroCtaText}>Get Our Guide</Text>
      </TouchableOpacity>

      <Modal
        visible={isGuideOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setIsGuideOpen(false)}
      >
        <View style={styles.guideModalBackdrop}>
          <View style={styles.guideModalContent}>
            <TouchableOpacity
              accessibilityLabel="Close guide video"
              onPress={() => setIsGuideOpen(false)}
              style={styles.guideCloseButton}
            >
              <X color="#FFFFFF" size={22} />
            </TouchableOpacity>
            <Video
              source={require("../../assets/videos/guidevideo.mp4")}
              style={styles.guideVideo}
              controls
              paused={!isGuideOpen}
              resizeMode="contain"
              onEnd={() => setIsGuideOpen(false)}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

export default function HomeScreen() {
  return (
    <SafeAreaView style={styles.safeArea}>
      <TopNav />
      <ScrollView showsVerticalScrollIndicator={false}>
        <HeroSection />
        <IntroducingCrego />
        <ScoresToEnhanceTrust />
        <DashboardBuiltForBusiness />
        <JoinCregoWorld />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#9CDBB5" },

  searchHeader: {
    backgroundColor: "#9CDBB5",
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 10,
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 44,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 3,
  },
  searchIconText: { fontSize: 16, marginRight: 8, color: "#6B7280" },
  searchPlaceholderText: { fontSize: 14, color: "#9CA3AF", fontWeight: "500" },

  locationHeader: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#9CDBB5",
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  locationIcon: { fontSize: 14, marginRight: 6 },
  locationText: { color: "#FFFFFF", fontSize: 12, fontWeight: "600" },

  categoriesStrip: {
    backgroundColor: "#F3F4F6",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  categoriesScroll: { paddingHorizontal: 10, paddingVertical: 12, gap: 16 },
  categoryItem: { alignItems: "center", width: 72 },
  categoryCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    shadowColor: "#000",
    shadowOpacity: 0.03,
    shadowOffset: { width: 0, height: 1 },
    shadowRadius: 2,
    elevation: 1,
  },
  categoryCircleActive: { borderColor: "#8B5CF6", borderWidth: 1.5 },
  categoryIconText: { fontSize: 24 },
  categoryLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: "#374151",
    marginTop: 4,
    textAlign: "center",
  },

  heroSection: {
    backgroundColor: "#fff",
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 8,
  },
  heroImage: {
    width: "100%",
    height: 220,
    borderRadius: 22,
    backgroundColor: "#E2E8F0",
  },
  heroTitle: {
    marginTop: 20,
    fontSize: 26,
    fontWeight: "800",
    color: "#0F172A",
    lineHeight: 32,
  },
  heroSubtitle: {
    marginTop: 6,
    fontSize: 22,
    fontWeight: "800",
    color: "#14B8A6",
    lineHeight: 28,
  },
  heroBody: {
    marginTop: 14,
    fontSize: 14.5,
    lineHeight: 21,
    color: "#475569",
  },
  heroCta: {
    marginTop: 20,
    backgroundColor: "#9CDBB5",
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: "center",
  },
  heroCtaText: { color: "#fff", fontWeight: "700", fontSize: 14.5 },
  guideModalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.88)",
    justifyContent: "center",
  },
  guideModalContent: {
    width: "100%",
    aspectRatio: 16 / 9,
    backgroundColor: "#000000",
  },
  guideVideo: { width: "100%", height: "100%" },
  guideCloseButton: {
    position: "absolute",
    top: 12,
    right: 12,
    zIndex: 1,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(15,23,42,0.82)",
    alignItems: "center",
    justifyContent: "center",
  },
});
