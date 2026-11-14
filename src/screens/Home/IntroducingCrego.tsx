import React from "react";
import { View, Text, Image, TouchableOpacity, StyleSheet } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { colors } from "../../constants/colors";
import { RootStackParamList } from "../../navigation/AppNavigator";

export default function IntroducingCrego() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  return (
    <View style={styles.section}>
      {/* Heading */}
      <View style={styles.headingWrap}>
        <Text style={styles.heading}>Introducing Crego</Text>
        <Text style={styles.subheading}>
          An overall business performance tool that pushes one to their limits
          in improving their businesses day-by-day
        </Text>
      </View>

      {/* Content */}
      <View style={styles.content}>
        <Text style={styles.blockTitle}>
          Elevate Your Business.{"\n"}It's Fast. And It's Easy.
        </Text>

        <Text style={styles.blockBody}>
          Indian businesses don't just need credit protection — they need a
          complete ecosystem to grow with confidence. CREGO is built for
          that. From securing your payments to hiring the right people,
          buying and selling goods, accessing finance, and exchanging
          assets — CREGO brings the entire world of Indian business under
          one trusted roof.
        </Text>

        <TouchableOpacity style={styles.ctaBtn} onPress={() => navigation.navigate("Collections")}>
          <Text style={styles.ctaText}>Try Now  ↗</Text>
        </TouchableOpacity>

        <Image
          source={require("../../assets/images/crego-dashboard-preview.png")}
          style={styles.previewImage}
          resizeMode="cover"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 16,
    paddingTop: 28,
    paddingBottom: 24,
  },
  headingWrap: { alignItems: "center", marginBottom: 24 },
  heading: {
    fontSize: 26,
    fontWeight: "800",
    color: "#1E1B4B",
    textAlign: "center",
  },
  subheading: {
    marginTop: 10,
    fontSize: 14,
    lineHeight: 20,
    color: "#64748B",
    textAlign: "center",
  },
  content: { alignItems: "center" },
  blockTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#1E1B4B",
    textAlign: "center",
    lineHeight: 26,
  },
  blockBody: {
    marginTop: 14,
    fontSize: 13.5,
    lineHeight: 20,
    color: "#475569",
    textAlign: "center",
  },
  ctaBtn: {
    marginTop: 18,
    backgroundColor: colors.mintGreen,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
  },
  ctaText: { color: "#fff", fontWeight: "700", fontSize: 14 },
  previewImage: {
    marginTop: 22,
    width: "100%",
    height: 220,
    borderRadius: 14,
    backgroundColor: "#E2E8F0",
  },
});
