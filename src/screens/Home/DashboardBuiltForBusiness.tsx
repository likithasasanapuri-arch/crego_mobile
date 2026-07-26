import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, ImageBackground } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { Check, BarChart3 } from "lucide-react-native";
import { colors } from "../../constants/colors";

const checklist = [
  "Live Cheque Status Tracker",
  "Upcoming & Completed Deposits",
  "Transaction Meter Score",
  "Legal Case Updates",
  "All CREGO Services, One Place",
];

// value out of 100, color
const pieData = [
  { name: "Database", value: 42, color: colors.chartPurple },
  { name: "API Server", value: 20, color: colors.warning },
  { name: "Asset Media", value: 38, color: colors.chartGreen },
];

const lineData = [
  { m: "Jan", media: 30, react: 55 },
  { m: "Feb", media: 45, react: 40 },
  { m: "Mar", media: 60, react: 50 },
  { m: "Apr", media: 35, react: 65 },
  { m: "May", media: 55, react: 45 },
];

const RADIUS = 60;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function Donut() {
  let offsetAcc = 0;
  return (
    <Svg width={150} height={150} viewBox="0 0 150 150">
      {pieData.map((slice) => {
        const dash = (slice.value / 100) * CIRCUMFERENCE;
        const circle = (
          <Circle
            key={slice.name}
            cx="75"
            cy="75"
            r={RADIUS}
            stroke={slice.color}
            strokeWidth={22}
            fill="none"
            strokeDasharray={`${dash} ${CIRCUMFERENCE - dash}`}
            strokeDashoffset={-offsetAcc}
            rotation="-90"
            origin="75, 75"
          />
        );
        offsetAcc += dash;
        return circle;
      })}
    </Svg>
  );
}

function buildLinePath(key: "media" | "react", width: number, height: number) {
  const max = 70;
  const stepX = width / (lineData.length - 1);
  return lineData
    .map((d, i) => {
      const x = i * stepX;
      const y = height - (d[key] / max) * height;
      return `${i === 0 ? "M" : "L"} ${x} ${y}`;
    })
    .join(" ");
}

function LineChart() {
  const w = 220;
  const h = 60;
  return (
    <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <Path d={buildLinePath("media", w, h)} stroke={colors.chartPurple} strokeWidth={2} fill="none" />
      <Path d={buildLinePath("react", w, h)} stroke={colors.chartPink} strokeWidth={2} fill="none" />
    </Svg>
  );
}

export default function DashboardBuiltForBusiness() {
  return (
    <ImageBackground
      source={require("../../assets/images/122f195e0dcae006c6469fd9db0a05dbbd54771b.png")}
      style={styles.section}
      imageStyle={{ opacity: 0.5 }}
    >
      <Text style={styles.heading}>The Dashboard Built for Your Business</Text>
      <Text style={styles.subheading}>
        Everything you need to manage credit, payments, and collections — in
        one clean view.
      </Text>

      <View style={styles.checklist}>
        {checklist.map((item) => (
          <View key={item} style={styles.checklistRow}>
            <View style={styles.checkCircle}>
              <Check color={colors.white} size={12} strokeWidth={3} />
            </View>
            <Text style={styles.checklistText}>{item}</Text>
          </View>
        ))}
      </View>

      <TouchableOpacity style={styles.ctaBtn}>
        <Text style={styles.ctaText}>Learn More</Text>
      </TouchableOpacity>

      {/* Peak Server donut card */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Peak Server</Text>
        <View style={styles.donutWrap}>
          <Donut />
          <View style={styles.donutCenter}>
            <Text style={styles.donutCenterText}>23.8%</Text>
          </View>
        </View>
        <View style={styles.legendRow}>
          {pieData.map((d) => (
            <View key={d.name} style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: d.color }]} />
              <Text style={styles.legendLabel}>{d.name}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* API Source line card */}
      <View style={styles.card}>
        <View style={styles.cardHeaderRow}>
          <Text style={styles.cardTitleSmall}>API Source</Text>
        </View>
        <LineChart />
        <View style={styles.monthRow}>
          {lineData.map((d) => (
            <Text key={d.m} style={styles.monthLabel}>{d.m}</Text>
          ))}
        </View>
        <View style={styles.legendRow}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: colors.chartPurple }]} />
            <Text style={styles.legendLabel}>Media Source</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: colors.chartPink }]} />
            <Text style={styles.legendLabel}>React Native</Text>
          </View>
        </View>
      </View>

      {/* Uptime card */}
      <View style={[styles.card, styles.uptimeCard]}>
        <View>
          <View style={styles.uptimeValueRow}>
            <Text style={styles.uptimeValue}>90%</Text>
            <View style={styles.uptimeCheckWrap}>
              <Check color={colors.white} size={11} strokeWidth={3} />
            </View>
          </View>
          <Text style={styles.uptimeLabel}>Server up time</Text>
        </View>
        <View style={styles.uptimeIconWrap}>
          <BarChart3 color={colors.success} size={24} />
        </View>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  section: { backgroundColor: colors.slateBg, paddingHorizontal: 16, paddingVertical: 28 },
  heading: { fontSize: 24, fontWeight: "800", color: colors.textHeading },
  subheading: { marginTop: 8, fontSize: 13.5, lineHeight: 19, color: colors.textMuted },

  checklist: { marginTop: 20, gap: 10 },
  checklistRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.borderLight,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  checkCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.mintGreen,
    alignItems: "center",
    justifyContent: "center",
  },
  checklistText: { fontSize: 13.5, fontWeight: "700", color: "#1E293B" },

  ctaBtn: {
    marginTop: 18,
    backgroundColor: colors.mintGreen,
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: "center",
  },
  ctaText: { color: colors.white, fontWeight: "700", fontSize: 14 },

  card: {
    marginTop: 22,
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: 16,
    shadowColor: colors.black,
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
    elevation: 2,
  },
  cardTitle: { fontWeight: "800", fontSize: 15, color: colors.textDark },
  cardTitleSmall: { fontWeight: "800", fontSize: 12.5, color: "#1E293B" },
  cardHeaderRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 4 },

  donutWrap: { alignItems: "center", justifyContent: "center", marginTop: 8 },
  donutCenter: {
    position: "absolute",
    backgroundColor: colors.textDark,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  donutCenterText: { color: colors.white, fontWeight: "800", fontSize: 12 },

  legendRow: { flexDirection: "row", flexWrap: "wrap", gap: 14, marginTop: 10 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendLabel: { fontSize: 11, color: colors.textMuted, fontWeight: "600" },

  monthRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 4 },
  monthLabel: { fontSize: 9, color: "#94A3B8" },

  uptimeCard: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  uptimeValueRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  uptimeValue: { fontWeight: "800", fontSize: 18, color: colors.textDark },
  uptimeCheckWrap: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.mintGreen,
    alignItems: "center",
    justifyContent: "center",
  },
  uptimeLabel: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  uptimeIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: colors.successBgLight,
    alignItems: "center",
    justifyContent: "center",
  },
});