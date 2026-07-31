import type { ComponentType } from "react";
import {
  User,
  Lock,
  IdCard,
  Landmark,
  MapPin,
  Star,
  Headset,
  Ban,
} from "lucide-react-native";

export type ProfileTab =
  | "profile"
  | "security"
  | "identity"
  | "bank"
  | "addresses"
  | "feedback"
  | "support"
  | "blacklist";

export const NAV_ITEMS: {
  key: ProfileTab;
  Icon: ComponentType<{ size?: number; color?: string }>;
  label: string;
}[] = [
  { key: "profile", Icon: User, label: "Profile" },
  { key: "security", Icon: Lock, label: "Security & Sign In" },
  { key: "identity", Icon: IdCard, label: "GST / Aadhaar Details" },
  { key: "bank", Icon: Landmark, label: "Bank Information" },
  { key: "addresses", Icon: MapPin, label: "Addresses" },
  { key: "feedback", Icon: Star, label: "Feedback" },
  { key: "support", Icon: Headset, label: "Raise a Support" },
  { key: "blacklist", Icon: Ban, label: "BlackList" },
];