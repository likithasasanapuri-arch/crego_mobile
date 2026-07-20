// Requires: react-native-svg
import React from "react";
import { View, Text, StyleSheet } from "react-native";
import Svg, { Line, Rect, Text as SvgText } from "react-native-svg";
import { ChartDataPoint, OrderStatusCount } from "../dashboard-utils";

interface BarChartProps {
  title: string;
  series: ChartDataPoint[];
  barColor: string;
  statusCounts: OrderStatusCount;
  totalOrders: number;
}

const formatK = (v: number) => {
  if (v === 0) return "0";
  if (v >= 100000) return `${Math.round(v / 100000)}L`;
  if (v >= 1000) return `${Math.round(v / 1000)}k`;
  return String(Math.round(v));
};

const BarChart: React.FC<BarChartProps> = ({ title, series, barColor, statusCounts, totalOrders }) => {
  const maxVal = Math.max(...series.map((s) => s.value), 1);
  const magnitude = Math.pow(10, Math.floor(Math.log10(maxVal)));
  const niceSteps = [1, 2, 2.5, 5, 10];
  let niceMax = magnitude;
  for (const step of niceSteps) {
    const candidate = step * magnitude;
    if (candidate >= maxVal) {
      niceMax = candidate;
      break;
    }
  }
  if (maxVal <= 1) niceMax = 60000;

  const vbW = 340;
  const vbH = 160;
  const yAxisW = 30;
  const bottomH = 20;
  const chartH = vbH - bottomH;
  const numBars = series.length;
  const barAreaW = vbW - yAxisW - 4;
  const slotW = barAreaW / numBars;
  const barW = slotW * 0.5;
  const ySteps = 4;

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{title}</Text>

      <Svg width="100%" height={vbH + 10} viewBox={`0 0 ${vbW} ${vbH}`}>
        {Array.from({ length: ySteps + 1 }, (_, i) => {
          const val = (niceMax / ySteps) * (ySteps - i);
          const y = ((niceMax - val) / niceMax) * chartH;
          return (
            <React.Fragment key={i}>
              <SvgText x={yAxisW - 4} y={y + 3} textAnchor="end" fontSize="8" fill="#94a3b8">
                {formatK(val)}
              </SvgText>
              <Line x1={yAxisW} y1={y} x2={vbW - 4} y2={y} stroke="#e2e8f0" strokeWidth={0.8} strokeDasharray="4 3" />
            </React.Fragment>
          );
        })}

        {series.map((point, i) => {
          const barH = Math.max((point.value / niceMax) * chartH, point.value > 0 ? 4 : 0);
          const x = yAxisW + i * slotW + (slotW - barW) / 2;
          const y = chartH - barH;
          return (
            <React.Fragment key={i}>
              <Rect x={x} y={y} width={barW} height={barH} rx={3} fill={barColor} />
              <SvgText x={x + barW / 2} y={vbH - 4} textAnchor="middle" fontSize="8" fill="#94a3b8">
                {point.label.substring(0, 3)}
              </SvgText>
            </React.Fragment>
          );
        })}
      </Svg>

      <Text style={styles.totalLabel}>Total: {totalOrders} orders</Text>

      <View style={styles.legendRow}>
        <View style={[styles.legendChip, { backgroundColor: "#f0fdf4", borderColor: "#dcfce7" }]}>
          <View style={[styles.legendDot, { backgroundColor: "#16a34a" }]} />
          <View>
            <Text style={styles.legendLabel}>Completed</Text>
            <Text style={[styles.legendValue, { color: "#16a34a" }]}>{statusCounts.completed}</Text>
          </View>
        </View>

        <View style={[styles.legendChip, { backgroundColor: "#fffbeb", borderColor: "#fed7aa" }]}>
          <View style={[styles.legendDot, { backgroundColor: "#f59e0b" }]} />
          <View>
            <Text style={styles.legendLabel}>Pending</Text>
            <Text style={[styles.legendValue, { color: "#f59e0b" }]}>{statusCounts.pendingPayment}</Text>
          </View>
        </View>

        <View style={[styles.legendChip, { backgroundColor: "#fef2f2", borderColor: "#fee2e2" }]}>
          <View style={[styles.legendDot, { backgroundColor: "#ef4444" }]} />
          <View>
            <Text style={styles.legendLabel}>Cancelled</Text>
            <Text style={[styles.legendValue, { color: "#ef4444" }]}>{statusCounts.cancelled}</Text>
          </View>
        </View>
      </View>

      <Text style={styles.footnote}>Showing {title.toLowerCase()} over the last 6 months</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  title: { fontSize: 14, fontWeight: "700", color: "#1e293b", marginBottom: 10 },
  totalLabel: { fontSize: 11, fontWeight: "600", color: "#1e293b", marginTop: 8, marginBottom: 8 },
  legendRow: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  legendChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
  },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendLabel: { fontSize: 9, color: "#64748b" },
  legendValue: { fontSize: 11, fontWeight: "700" },
  footnote: { fontSize: 9, color: "#94a3b8", marginTop: 8 },
});

export default BarChart;