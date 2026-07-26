import React from "react";
import { View } from "react-native";
import Svg, { Path, Defs, LinearGradient, Stop, G } from "react-native-svg";

interface CregoMeterProps {
  score: number;
  width?: number; // rendered width; height is derived to match the original 330x200 aspect ratio
}

const CX = 165.5;
const CY = 180;

// Pointer visual centre (bounding box: x 1.2→35.8, y 1.1→29.5) — same as web
const PTR_CX = 18.5;
const PTR_CY = 15.3;

const toRad = (deg: number) => (deg * Math.PI) / 180;

const CregoMeter: React.FC<CregoMeterProps> = ({ score, width = 330 }) => {
  const normalizedScore = Math.min(100, Math.max(0, score));

  // score=0 → 187° (7° from left tip), score=100 → 353° (7° from right tip)
  const pointerAngleDeg = 187 + (normalizedScore / 100) * 166;
  const pointerAngleRad = toRad(pointerAngleDeg);

  // Elliptical outer-edge radii matching the arc band outer boundary
  const RX = 167;
  const RY = 175;

  const px = CX + RX * Math.cos(pointerAngleRad);
  const py = CY + RY * Math.sin(pointerAngleRad);

  // offset +20: at score=0 (angleDeg=187) the pointer should sit flush against the tip
  const pointerRot = pointerAngleDeg + 20;

  const height = (200 / 330) * width;

  return (
    <View style={{ width, height, alignItems: "center", justifyContent: "flex-end" }}>
      <Svg width={width} height={height} viewBox="-25 -25 381 210">
        <Defs>
          <LinearGradient
            id="crego_meter_gradient"
            x1="315.91"
            y1="177.5"
            x2="24.4102"
            y2="176.5"
            gradientUnits="userSpaceOnUse"
          >
            <Stop offset="0" stopColor="#00A339" />
            <Stop offset="0.25" stopColor="#84CC16" />
            <Stop offset="0.5" stopColor="#EAB308" />
            <Stop offset="0.75" stopColor="#F97316" />
            <Stop offset="1" stopColor="#EF4444" />
          </LinearGradient>
        </Defs>

        {/* Gradient arc track — identical path to the web version */}
        <Path
          d="M310.261 179.227C321.258 180.27 331.144 172.18 330.853 161.138C330.425 144.909 327.61 128.794 322.468 113.318C315.219 91.4998 303.504 71.4312 288.069 54.3916C272.634 37.3519 253.818 23.7152 232.82 14.3507C211.823 4.98613 189.105 0.0992253 166.114 0.00149523C143.123 -0.0962348 120.364 4.59735 99.2874 13.783C78.2111 22.9687 59.2798 36.445 43.7005 53.3528C28.1211 70.2606 16.2354 90.2289 8.80116 111.985C3.5281 127.416 0.576567 143.507 0.0106997 159.732C-0.374299 170.771 9.44282 178.944 20.4477 177.996L21.2488 177.926C32.2537 176.978 40.2381 167.246 41.0592 156.23C41.8458 145.679 43.9742 135.243 47.4132 125.179C53.0145 108.787 61.9698 93.7419 73.708 81.0027C85.4463 68.2636 99.71 58.1099 115.59 51.1889C131.47 44.268 148.618 40.7316 165.94 40.8052C183.263 40.8788 200.38 44.5609 216.2 51.6166C232.021 58.6723 246.198 68.9469 257.827 81.7854C269.457 94.6239 278.284 109.745 283.746 126.184C287.099 136.276 289.139 146.73 289.835 157.288C290.563 168.31 298.464 178.109 309.461 179.152L310.261 179.227Z"
          fill="url(#crego_meter_gradient)"
        />

        {/* Pointer — positioned and rotated with the same formula as the web version */}
        <G transform={`translate(${px}, ${py}) rotate(${pointerRot})`}>
          <G transform={`translate(${-PTR_CX}, ${-PTR_CY})`}>
            <Path
              d="M6.51462 8.363L25.8338 1.69202C27.6609 1.0611 29.6535 2.03083 30.2845 3.85796L35.1804 18.0365C35.8113 19.8636 34.8415 21.8562 33.0144 22.4872L13.6953 29.1581C12.6312 29.5256 11.455 29.3588 10.5351 28.71L2.98252 23.3834C1.75282 22.5158 1.21523 20.959 1.64762 19.5175L4.3043 10.6656C4.62785 9.58744 5.45059 8.73041 6.51462 8.363Z"
              fill="#00E169"
              stroke="#008228"
              strokeWidth={3}
            />
          </G>
        </G>
      </Svg>
    </View>
  );
};

export default CregoMeter;