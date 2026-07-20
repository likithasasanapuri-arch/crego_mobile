import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  ImageBackground,
  Image,
  SafeAreaView,
  Alert,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../../navigation/AppNavigator";



const { width: SCREEN_WIDTH } = Dimensions.get("window");


const COMING_NEXT = [
  {
    title: "Nexus",
    sub: "Verified B2B trade network. Trade with confidence.",
    img: require("../../assets/images/Frame 1000010644.png"),
  },
  {
    title: "Vyapaar",
    sub: "Exclusive B2B Marketplace. Business you can trust.",
    img: require("../../assets/images/Frame 1000010646 (1).png"),
  },
  {
    title: "Bazaar",
    sub: "Hyperlocal B2C Commerce. Delivered from your neighborhood.",
    img: require("../../assets/images/Frame 1000010645.png"),
  },
  {
    title: "Loan Mitra",
    sub: "Business Finance Simplified. Access capital without the hassle.",
    img: require("../../assets/images/069da23ec9494b9c188f70587f2a22ec.png"),
  },
  {
    title: "Asset Mart",
    sub: "B2B Asset Exchange. Unlock value from your assets.",
    img: require("../../assets/images/c9dd086e733627182dce7ea59806fec5.png"),
  },
];

const AUTO_PLAY_INTERVAL = 3500;

export default function HomeScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [carouselOffset, setCarouselOffset] = useState(0);

  const services = [
    { name: "Collections", icon: "📦", active: true },
    { name: "Nexus", icon: "🤝", active: false },
    { name: "Vyapaar", icon: "🏪", active: false },
    { name: "Bazaar", icon: "🛍️", active: false },
    { name: "Loan Mitra", icon: "💰", active: false },
    { name: "Asset Mart", icon: "🏢", active: false },
  ];

  const handleServicePress = (service: typeof services[0]) => {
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

  const [cardsPerView, setCardsPerView] = useState(3);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const update = () => {
      const w = SCREEN_WIDTH;
      if (w < 640) setCardsPerView(1);
      else if (w < 1024) setCardsPerView(2);
      else setCardsPerView(3);
    };
    update();
  }, []);

  const maxOffset = useMemo(() => {
    return Math.max(0, COMING_NEXT.length - cardsPerView);
  }, [cardsPerView]);

  const startAutoPlay = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setCarouselOffset((p) => (p >= maxOffset ? 0 : p + 1));
    }, AUTO_PLAY_INTERVAL);
  };

  useEffect(() => {
    startAutoPlay();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [maxOffset]);

  const translateX = useMemo(() => {
    const cardWidth = SCREEN_WIDTH / cardsPerView;
    return -(carouselOffset * (cardWidth * 0.9));
  }, [carouselOffset, cardsPerView]);

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Amazon-style search header */}
      <View style={styles.searchHeader}>
        <View style={styles.searchBox}>
          <Text style={styles.searchIconText}>🔍</Text>
          <Text style={styles.searchPlaceholderText}>Search Crego services...</Text>
        </View>
      </View>

      {/* Amazon-style location header */}
      <View style={styles.locationHeader}>
        <Text style={styles.locationIcon}>📍</Text>
        <Text style={styles.locationText}>Deliver to Ravi - Mumbai 400001 ▾</Text>
      </View>

      {/* Amazon-style categories list */}
      <View style={styles.categoriesStrip}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoriesScroll}>
          {services.map((item, idx) => (
            <TouchableOpacity key={idx} style={styles.categoryItem} onPress={() => handleServicePress(item)}>
              <View style={[styles.categoryCircle, item.active && styles.categoryCircleActive]}>
                <Text style={styles.categoryIconText}>{item.icon}</Text>
              </View>
              <Text style={styles.categoryLabel}>{item.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* HERO */}
      <View style={styles.heroWrap}>
        <View style={styles.heroContent}>
          <Text style={styles.heroPill}>
            <Text style={{color: '#6B7280'}}>Built For </Text>
            <Text style={{color: '#6D28D9', fontWeight: '600'}}>Traders, Wholesaler , Manufacturers</Text>
            <Text style={{color: '#6B7280'}}> & </Text>
            <Text style={{color: '#6D28D9', fontWeight: '600'}}>Service</Text>
            <Text style={{color: '#6B7280'}}> business</Text>
          </Text>

          <Text style={styles.heroTitle}>
            <Text style={{color: '#111827'}}>India's Business{"\n"}</Text>
            <Text style={{color: '#4F46E5'}}>Operating System</Text>
          </Text>

          <Text style={styles.heroSub}>
            SME's can now Manage payments, sales and business work in one simple app.
          </Text>

          <View style={styles.heroButtonsWrap}>
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() => navigation.navigate("Collections")}
            >
              <View style={styles.btnIconPlaceholder}><Text style={{color: '#fff', fontSize: 12}}>➜</Text></View>
              <Text style={styles.primaryBtnText}>Log in to Crego Collections</Text>
              <Text style={{color: '#fff', fontSize: 16}}>{'>'}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.secondaryBtnHero}>
              <View style={styles.playIconWrap}>
                <Text style={styles.playIcon}>▶</Text>
              </View>
              <Text style={styles.secondaryBtnHeroText}>How it Works</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Features Bar */}
        <View style={styles.featuresBar}>
          <View style={styles.featureItem}>
            <View style={[styles.featureIconWrap, {backgroundColor: '#EDE9FE'}]}>
               <Text>🛡️</Text>
            </View>
            <View>
              <Text style={styles.featureTitle}>Secure</Text>
              <Text style={styles.featureSub}>100% Safe</Text>
            </View>
          </View>
          <View style={styles.featureItem}>
            <View style={[styles.featureIconWrap, {backgroundColor: '#DCFCE7'}]}>
               <Text>⚡</Text>
            </View>
            <View>
              <Text style={styles.featureTitle}>Fast</Text>
              <Text style={styles.featureSub}>Instant Updates</Text>
            </View>
          </View>
          <View style={styles.featureItem}>
            <View style={[styles.featureIconWrap, {backgroundColor: '#DBEAFE'}]}>
               <Text>👥</Text>
            </View>
            <View>
              <Text style={styles.featureTitle}>Smart</Text>
              <Text style={styles.featureSub}>Business Insights</Text>
            </View>
          </View>
        </View>
      </View>

      {/* OUR SERVICES (simplified RN version matching web section look) */}
      <View style={styles.servicesSection}>
        <Text style={styles.sectionTitle}>Our Services</Text>
        <Text style={styles.sectionSub}>All your business needs. One powerful platform.</Text>

        <ImageBackground
          source={require("../../assets/images/Frame 1000010646.png")}
          style={styles.serviceCard}
          imageStyle={styles.serviceCardImage}
        >
          <View style={styles.serviceGradient} />
          <View style={styles.serviceCardContent}>
            <View style={styles.livePill}>
              <View style={styles.liveDot} />
              <Text style={styles.livePillText}>Live Now</Text>
            </View>
            <Text style={styles.serviceCardTitle}>Cheque Collections</Text>
            <Text style={styles.serviceCardBody}>
              Recover Payments with Automated reminders, verified field agents,
              and auto legal action — end to end.
            </Text>

            <TouchableOpacity
              style={styles.firstPickupBtn}
              onPress={() => navigation.navigate("Collections")}
            >
              <Text style={styles.firstPickupText}>Book your First Pickup</Text>
            </TouchableOpacity>
            <Text style={styles.termsText}>*Terms & Conditions apply.</Text>
          </View>
        </ImageBackground>
      </View>

      {/* WHAT'S COMING NEXT (carousel) */}
      <View style={styles.comingSection}>
        <Text style={styles.comingTitle}>What's coming next.</Text>

        <View style={{ overflow: "hidden" }}>
          <View style={{ flexDirection: "row", transform: [{ translateX }] }}>
            {COMING_NEXT.map((item) => (
              <View key={item.title} style={[styles.carouselCard, { width: SCREEN_WIDTH / cardsPerView }]}> 
                <Image source={item.img} style={styles.carouselImage} />
                <View style={styles.carouselGradient} />
                <View style={styles.carouselTextWrap}>
                  <Text style={styles.carouselCardTitle}>{item.title}</Text>
                  <Text style={styles.carouselCardSub}>{item.sub}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      </View>

      {/* TEAM PHOTO */}
      <View style={styles.teamSection}>
        <Image source={require("../../assets/images/Frame 1000010651.png")} style={styles.teamImage} />
        <View style={styles.teamGradient} />
        <View style={styles.teamContent}>
          <Text style={styles.teamTitle}>Built for Indian SME's.</Text>
          <Text style={styles.teamSub}>
            Run your business easily from one app - Track payments, manage sales and grow faster
          </Text>
        </View>
      </View>

      {/* PHOTO COLLAGE */}
      <Image
        source={require("../../assets/images/Frame 1000010653.png")}
        style={styles.collageImage}
        resizeMode="cover"
      />

      {/* ABOUT US */}
      <View style={styles.aboutSection}>
        <Text style={styles.aboutLabel}>About us</Text>
        <Text style={styles.aboutTitle}>Crego is the first Indian
          <Text>{"\n"}business super-app.</Text>
        </Text>
        <Text style={styles.aboutBody}>
          We're building India's business OS for SMEs and MSMEs, offering smarter solutions for
          everything a business needs from operations and services to commerce and growth.
        </Text>
        <TouchableOpacity style={styles.missionBtn}>
          <Text style={styles.missionText}>Our Mission</Text>
        </TouchableOpacity>

        <View style={styles.phoneMockWrap}>
          <Image
            source={require("../../assets/images/Rectangle 194.png")}
            style={styles.phoneMock}
            resizeMode="contain"
          />
        </View>
      </View>

      {/* WHY CREGO (2 blocks) */}
      <View style={styles.whySection}>
        <Text style={styles.whyTitle}>Why Crego</Text>
        <Text style={styles.whyBody}>
          India is home to over 7 crore MSMEs, powering the economy and employing millions —
          yet most businesses still run on fragmented tools, manual processes, and disconnected systems.
        </Text>

        <View style={styles.whyBlock}>
          <Image source={require("../../assets/images/Rectangle 195.png")} style={styles.whyImg} />
          <View style={styles.whyTextCol}>
            <Text style={styles.whyBlockTitle}>Built for SMEs & MSMEs</Text>
            <Text style={styles.whyBlockBody}>
              Whether you're running a shop, managing inventory, or scaling operations —
              Crego gives you the tools to run smarter and grow faster.
            </Text>
            <TouchableOpacity style={styles.secondaryBtn}>
              <Text style={styles.secondaryBtnText}>Use Crego Now</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.whyBlock}>
          <Image source={require("../../assets/images/Rectangle 195 (1).png")} style={styles.whyImg} />
          <View style={styles.whyTextCol}>
            <Text style={styles.whyBlockTitle}>Crego Score</Text>
            <Text style={styles.whyBlockBody}>
              Designed for real businesses, not just credit history. Crego Score reflects how
              your business actually runs — using real data like payments, transactions, and
              activity — to help you unlock opportunities that traditional scores often miss.
            </Text>
            <TouchableOpacity style={styles.secondaryBtn}>
              <Text style={styles.secondaryBtnText}>Register your Business</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* LATEST FEATURES */}
      <View style={styles.latestSection}>
        <Text style={styles.latestLabel}>Latest features</Text>
        <Text style={styles.latestTitle}>Book Cheque pickup in Advance</Text>
        <Text style={styles.latestBody}>
          Need cheque pickups? Schedule with Crego Cheque Collections service for reliable,
          on-time collections—perfect for business payments and post-dated cheques. Simply add
          your details and arrange pickups, including cheques dated up to 6 months in advance.
        </Text>
      </View>
    </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#6D28D9",
  },
  searchHeader: {
    backgroundColor: "#6D28D9",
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
  searchIconText: {
    fontSize: 16,
    marginRight: 8,
    color: "#6B7280",
  },
  searchPlaceholderText: {
    fontSize: 14,
    color: "#9CA3AF",
    fontWeight: "500",
  },
  locationHeader: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#7C3AED",
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  locationIcon: {
    fontSize: 14,
    marginRight: 6,
  },
  locationText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "600",
  },
  categoriesStrip: {
    backgroundColor: "#F3F4F6",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  categoriesScroll: {
    paddingHorizontal: 10,
    paddingVertical: 12,
    gap: 16,
  },
  categoryItem: {
    alignItems: "center",
    width: 72,
  },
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
  categoryCircleActive: {
    borderColor: "#8B5CF6",
    borderWidth: 1.5,
  },
  categoryIconText: {
    fontSize: 24,
  },
  categoryLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: "#374151",
    marginTop: 4,
    textAlign: "center",
  },
  container: { flex: 1, backgroundColor: "#fff" },

  heroWrap: {
    paddingTop: 50,
    paddingBottom: 30,
    paddingHorizontal: 16,
    width: "100%",
    backgroundColor: "#F4F5FB",
  },
  heroContent: {
    marginBottom: 30,
  },
  heroPill: {
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 16,
    paddingRight: 20,
    color: '#6366F1',
    fontWeight: '600'
  },
  heroTitle: {
    fontSize: 36,
    fontWeight: "800",
    lineHeight: 42,
    marginBottom: 16,
    color: '#111827'
  },
  heroSub: {
    color: "#4B5563",
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 24,
    paddingRight: 40,
  },
  heroButtonsWrap: {
    alignItems: "flex-start",
    gap: 16,
  },
  primaryBtn: {
    backgroundColor: "#6D28D9",
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 14,
    gap: 12,
    shadowColor: "#6D28D9",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  primaryBtnText: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 15,
  },
  btnIconPlaceholder: {
    width: 24,
    height: 24,
    borderWidth: 1.5,
    borderColor: '#fff',
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnHero: {
    backgroundColor: "#fff",
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 999,
    gap: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  playIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#6D28D9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playIcon: {
    color: '#6D28D9',
    fontSize: 14,
    marginLeft: 2,
  },
  secondaryBtnHeroText: {
    color: "#111827",
    fontWeight: "700",
    fontSize: 14,
  },
  featuresBar: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  featureIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#111827',
  },
  featureSub: {
    fontSize: 10,
    color: '#6B7280',
  },
  servicesSection: { paddingHorizontal: 16, paddingTop: 22, paddingBottom: 10 },
  sectionTitle: { fontSize: 28, fontWeight: "700", textAlign: "center", marginBottom: 6 },
  sectionSub: { textAlign: "center", color: "#6B7280", marginBottom: 16, fontSize: 13 },

  serviceCard: {
    height: 360,
    borderRadius: 22,
    overflow: "hidden",
    backgroundColor: "#111",
    justifyContent: "flex-end",
  },
  serviceCardImage: { opacity: 1 },
  serviceGradient: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(17,17,17,0.65)",
  },
  serviceCardContent: { padding: 18 },
  livePill: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#31115A", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, alignSelf: "flex-start" },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#A78BFA" },
  livePillText: { color: "#fff", fontSize: 12, fontWeight: "600" },
  serviceCardTitle: { color: "#fff", fontSize: 26, fontWeight: "700", marginTop: 14, marginBottom: 10 },
  serviceCardBody: { color: "#D1D5DB", fontSize: 13, lineHeight: 18, marginBottom: 18 },
  firstPickupBtn: { backgroundColor: "#EDE9FE", alignSelf: "flex-start", paddingHorizontal: 18, paddingVertical: 10, borderRadius: 999 },
  firstPickupText: { color: "#7C3AED", fontWeight: "700", fontSize: 13 },
  termsText: { color: "#6B7280", fontSize: 12, marginTop: 10 },

  comingSection: { paddingHorizontal: 16, paddingTop: 22, paddingBottom: 10 },
  comingTitle: { fontSize: 28, fontWeight: "700", textAlign: "center", marginBottom: 14 },
  carouselCard: { height: 260, overflow: "hidden" },
  carouselImage: { width: "100%", height: "100%" },
  carouselGradient: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.45)",
  },
  carouselTextWrap: { position: "absolute", top: 12, left: 14, right: 14 },
  carouselCardTitle: { color: "#fff", fontSize: 20, fontWeight: "800", marginBottom: 6 },
  carouselCardSub: { color: "rgba(255,255,255,0.9)", fontSize: 12, lineHeight: 16 },

  teamSection: { marginTop: 14, height: 340 },
  teamImage: { width: "100%", height: "100%" },
  teamGradient: {
    position: "absolute",
    left: 0,
    top: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.55)",
  },
  teamContent: { position: "absolute", bottom: 30, left: 16, right: 16 },
  teamTitle: { color: "#fff", fontSize: 30, fontWeight: "800", textAlign: "center", marginBottom: 10 },
  teamSub: { color: "rgba(255,255,255,0.85)", textAlign: "center", fontSize: 13, lineHeight: 18 },

  collageImage: { width: "100%", height: 160, backgroundColor: "#000" },

  aboutSection: { backgroundColor: "#7C3AED", paddingHorizontal: 16, paddingTop: 28, paddingBottom: 26, alignItems: "center" },
  aboutLabel: { color: "rgba(255,255,255,0.75)", fontSize: 13, marginBottom: 8, alignSelf: "flex-start" },
  aboutTitle: { color: "#fff", fontSize: 38, fontWeight: "900", textAlign: "center", lineHeight: 44, marginBottom: 14 },
  aboutBody: { color: "rgba(255,255,255,0.88)", fontSize: 13, lineHeight: 19, textAlign: "center", marginBottom: 22 },
  missionBtn: { backgroundColor: "#fff", borderRadius: 999, paddingHorizontal: 18, paddingVertical: 12 },
  missionText: { color: "#7C3AED", fontWeight: "800" },
  phoneMockWrap: { marginTop: 18, width: "100%", alignItems: "center" },
  phoneMock: { width: "100%", height: 220 },

  whySection: { paddingHorizontal: 16, paddingTop: 22, paddingBottom: 12 },
  whyTitle: { fontSize: 28, fontWeight: "800", marginBottom: 8 },
  whyBody: { color: "#374151", fontSize: 13, lineHeight: 19, marginBottom: 18 },
  whyBlock: { marginBottom: 18 },
  whyImg: { width: "100%", height: 190, borderRadius: 18, backgroundColor: "#eee" },
  whyTextCol: { paddingTop: 14 },
  whyBlockTitle: { fontSize: 22, fontWeight: "800", marginBottom: 8 },
  whyBlockBody: { color: "#4B5563", fontSize: 13, lineHeight: 19, marginBottom: 14 },
  secondaryBtn: { backgroundColor: "#EDE9FE", borderRadius: 999, paddingHorizontal: 16, paddingVertical: 10, alignSelf: "flex-start" },
  secondaryBtnText: { color: "#7C3AED", fontWeight: "700", fontSize: 13 },

  latestSection: { backgroundColor: "#0D0D0D", paddingHorizontal: 16, paddingTop: 28, paddingBottom: 26, marginTop: 8 },
  latestLabel: { color: "rgba(255,255,255,0.55)", fontSize: 13, textAlign: "center", marginBottom: 8 },
  latestTitle: { color: "#fff", fontSize: 30, fontWeight: "900", textAlign: "center", marginBottom: 12 },
  latestBody: { color: "rgba(255,255,255,0.65)", fontSize: 13, lineHeight: 19, textAlign: "center" },
});

