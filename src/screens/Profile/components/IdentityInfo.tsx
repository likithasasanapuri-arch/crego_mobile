import React from "react";
import { View, Text, ScrollView, ActivityIndicator, TouchableOpacity, Linking } from "react-native";
import { useProfileData } from "../ProfileContext";
import { subStyles } from "../styles";

/* ─── Helpers ─── */
const toDdMmYyyy = (dateStr?: string) => {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
};

const formatAddress = (addrString?: string) => {
  if (!addrString) return "Location not provided.";
  try {
    const parsed = JSON.parse(addrString);
    const addr = parsed.addr || parsed;
    const { bno, st, loc, locality, dst, stcd, pncd } = addr;
    return [bno, st, loc, locality, dst, stcd, pncd].filter(Boolean).join(", ");
  } catch {
    return addrString;
  }
};

const maskAadhaar = (num?: string) => {
  if (!num) return "N/A";
  const digits = num.replace(/\s/g, "");
  if (digits.length < 4) return num;
  return `**** **** ${digits.slice(-4)}`;
};

export default function IdentityInfo() {
  const { user, loading } = useProfileData();

  const gst = user?.Gstin;
  const aadhaar = user?.Aadhaar;
  const isBusinessProfile = Boolean(user?.account_type === "business" || gst?.gstin_number);
  const displayName =
    gst?.trade_name || gst?.bussiness_name || aadhaar?.full_name || user?.full_name || user?.Name || "N/A";

  const businessAddress = formatAddress(gst?.gst_adress || user?.business_location || "");
  const identityAddress = formatAddress(aadhaar?.address || user?.address || "");
  const mapAddress = isBusinessProfile ? businessAddress : identityAddress;
  const mapQuery = encodeURIComponent(`${displayName} ${mapAddress}`.trim());
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${mapQuery}`;

  if (loading) {
    return (
      <View style={{ alignItems: "center", paddingVertical: 40 }}>
        <ActivityIndicator color="#6D28D9" />
      </View>
    );
  }

  return (
    <ScrollView style={subStyles.scroll} showsVerticalScrollIndicator={false}>
      {isBusinessProfile ? (
        <>
          <View style={subStyles.card}>
            <Text style={subStyles.cardTitle}>GST Details</Text>
            <View style={subStyles.fieldRow}>
              <Text style={subStyles.fieldLabel}>Legal Name</Text>
              <Text style={subStyles.fieldValue}>{gst?.bussiness_name || user?.business_name || displayName}</Text>
            </View>
            <View style={subStyles.fieldRow}>
              <Text style={subStyles.fieldLabel}>Trade Name</Text>
              <Text style={subStyles.fieldValue}>{gst?.trade_name || user?.trade_name || "N/A"}</Text>
            </View>
            <View style={subStyles.fieldRow}>
              <Text style={subStyles.fieldLabel}>Owner Name</Text>
              <Text style={subStyles.fieldValue}>{gst?.owner_name || user?.owner_name || user?.Name || "N/A"}</Text>
            </View>
            <View style={subStyles.fieldRow}>
              <Text style={subStyles.fieldLabel}>Nature of Business</Text>
              <Text style={[subStyles.fieldValue, { flex: 1, textAlign: "right" }]}>
                {gst?.Nature_of_Business_Activites || user?.nature_of_business || "N/A"}
              </Text>
            </View>
            <View style={subStyles.fieldRow}>
              <Text style={subStyles.fieldLabel}>GSTIN</Text>
              <Text style={subStyles.fieldValue}>{gst?.gstin_number || "N/A"}</Text>
            </View>
            <View style={subStyles.fieldRow}>
              <Text style={subStyles.fieldLabel}>Date of Registration</Text>
              <Text style={subStyles.fieldValue}>{toDdMmYyyy(gst?.date_of_registration) || "N/A"}</Text>
            </View>
            <View style={[subStyles.fieldRow, { borderBottomWidth: 0 }]}>
              <Text style={subStyles.fieldLabel}>Last Updated</Text>
              <Text style={subStyles.fieldValue}>{toDdMmYyyy(gst?.Last_updated_Date) || "N/A"}</Text>
            </View>
          </View>

          <View style={subStyles.card}>
            <Text style={subStyles.addressTitle}>Business Address</Text>
            <Text style={subStyles.addressText}>{businessAddress}</Text>
            <TouchableOpacity onPress={() => Linking.openURL(mapUrl)} style={{ marginTop: 10 }}>
              <Text style={{ color: "#6D28D9", fontWeight: "700", fontSize: 12 }}>📍 View on Map</Text>
            </TouchableOpacity>
          </View>
        </>
      ) : (
        <>
          <View style={subStyles.card}>
            <View style={subStyles.addressHeader}>
              <Text style={subStyles.cardTitle}>{aadhaar?.full_name || user?.full_name || user?.Name || "N/A"}</Text>
              {aadhaar?.verified ? (
                <View style={subStyles.greenBadge}>
                  <Text style={subStyles.greenBadgeText}>Aadhaar Verified ✅</Text>
                </View>
              ) : null}
            </View>
            <View style={subStyles.fieldRow}>
              <Text style={subStyles.fieldLabel}>Aadhaar Number</Text>
              <Text style={subStyles.fieldValue}>{maskAadhaar(aadhaar?.adhaar_no)}</Text>
            </View>
            <View style={subStyles.fieldRow}>
              <Text style={subStyles.fieldLabel}>Gender</Text>
              <Text style={subStyles.fieldValue}>{aadhaar?.gender || "N/A"}</Text>
            </View>
            <View style={[subStyles.fieldRow, { borderBottomWidth: 0 }]}>
              <Text style={subStyles.fieldLabel}>Date of Birth</Text>
              <Text style={subStyles.fieldValue}>{aadhaar?.dob || "N/A"}</Text>
            </View>
          </View>

          <View style={subStyles.card}>
            <View style={subStyles.fieldRow}>
              <Text style={subStyles.fieldLabel}>Care Of</Text>
              <Text style={subStyles.fieldValue}>{aadhaar?.care_of || "N/A"}</Text>
            </View>
            <View style={subStyles.fieldRow}>
              <Text style={subStyles.fieldLabel}>Email</Text>
              <Text style={subStyles.fieldValue}>{aadhaar?.email || user?.email || "N/A"}</Text>
            </View>
            <View style={[subStyles.fieldRow, { borderBottomWidth: 0 }]}>
              <Text style={subStyles.fieldLabel}>Verification</Text>
              {aadhaar?.verified ? (
                <View style={subStyles.greenBadge}>
                  <Text style={subStyles.greenBadgeText}>Verified ✅</Text>
                </View>
              ) : (
                <Text style={subStyles.fieldValue}>Not Verified</Text>
              )}
            </View>
          </View>

          <View style={subStyles.card}>
            <Text style={subStyles.addressTitle}>Address</Text>
            <Text style={subStyles.addressText}>{identityAddress}</Text>
            <TouchableOpacity onPress={() => Linking.openURL(mapUrl)} style={{ marginTop: 10 }}>
              <Text style={{ color: "#6D28D9", fontWeight: "700", fontSize: 12 }}>📍 View on Map</Text>
            </TouchableOpacity>
          </View>
        </>
      )}
      <View style={{ height: 30 }} />
    </ScrollView>
  );
}