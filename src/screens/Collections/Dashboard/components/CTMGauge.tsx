import React from "react";
import { View, StyleSheet } from "react-native";
import Svg, { Path, Circle, Line } from "react-native-svg";
import { getScoreColor } from "../dashboard-utils";

interface CTMGaugeProps {
  score: number;
  size?: number;
}

export default function CTMGauge({ score, size = 180 }: CTMGaugeProps) {
  const color = getScoreColor(score);
  
  // Dimensions and calculations
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2;
  const center = size / 2;
  
  // Angle for needle (from -180 deg for score 0 to 0 deg for score 100)
  // Or from 180 deg to 360 deg
  const minAngle = 180;
  const maxAngle = 360;
  const targetAngle = minAngle + (score / 100) * (maxAngle - minAngle);
  const targetRad = (targetAngle * Math.PI) / 180;
  
  // Needle tip position
  const needleLength = radius - 15;
  const needleX = center + needleLength * Math.cos(targetRad);
  const needleY = center + needleLength * Math.sin(targetRad);

  // SVG Paths for gauge sections:
  // Red: 180 to 240 degrees (0 to 33 score)
  // Yellow: 240 to 300 degrees (34 to 66 score)
  // Green: 300 to 360 degrees (67 to 100 score)
  
  const describeArc = (x: number, y: number, r: number, startAngle: number, endAngle: number) => {
    const startRad = (startAngle * Math.PI) / 180;
    const endRad = (endAngle * Math.PI) / 180;
    const startX = x + r * Math.cos(startRad);
    const startY = y + r * Math.sin(startRad);
    const endX = x + r * Math.cos(endRad);
    const endY = y + r * Math.sin(endRad);
    
    return [
      "M", startX, startY,
      "A", r, r, 0, 0, 1, endX, endY
    ].join(" ");
  };

  const redArc = describeArc(center, center, radius, 180, 235);
  const yellowArc = describeArc(center, center, radius, 235, 305);
  const greenArc = describeArc(center, center, radius, 305, 360);

  return (
    <View style={[styles.container, { width: size, height: size / 2 + 15 }]}>
      <Svg width={size} height={size}>
        {/* Background Grey track */}
        <Path
          d={describeArc(center, center, radius, 180, 360)}
          fill="none"
          stroke="#E5E7EB"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
        
        {/* Red Zone */}
        <Path
          d={redArc}
          fill="none"
          stroke="#EF4444"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
        
        {/* Yellow Zone */}
        <Path
          d={yellowArc}
          fill="none"
          stroke="#F59E0B"
          strokeWidth={strokeWidth}
        />
        
        {/* Green Zone */}
        <Path
          d={greenArc}
          fill="none"
          stroke="#10B981"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
        
        {/* Needle Pin */}
        <Circle cx={center} cy={center} r={10} fill="#1F2937" />
        <Circle cx={center} cy={center} r={4} fill="#FFFFFF" />
        
        {/* Needle Line */}
        <Line
          x1={center}
          y1={center}
          x2={needleX}
          y2={needleY}
          stroke="#1F2937"
          strokeWidth={3}
          strokeLinecap="round"
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "flex-start",
    overflow: "hidden",
  },
});
