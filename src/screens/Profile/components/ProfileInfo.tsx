import React, { useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Image, Alert, StyleSheet } from "react-native";
import { Pencil } from "lucide-react-native";
import { launchImageLibrary } from "react-native-image-picker";
import { useProfileData } from "../ProfileContext";
import { subStyles } from "../styles";
import { resolveAssetUrl } from "../utils/resolveAssetUrl";
import { updateProfile } from "../api/profileApi";
import ProfileEditModal from "./ProfileEditModal";

export default function ProfileInfo() {
  const { user, loading, refetch } = useProfileData();
  const [uploading, setUploading] = useState(false);
  const [editVisible, setEditVisible] = useState(false);

  const name: string = user.Name || user.owner_name || user.full_name || "";
  const initials =
    name
      .split(" ")
      .slice(0, 2)
      .map((w: string) => w[0])
      .join("")
      .toUpperCase() || "U";

  const gstin = user?.Gstin;
  const isBusinessProfile = Boolean(
    user?.account_type === "business" ||
      gstin?.gstin_number ||
      user?.business_name ||
      user?.trade_name ||
      user?.nature_of_business ||
      user?.business_location
  );

  const currentProfileImage = resolveAssetUrl(user?.profile_image_url);

  /* Instant image upload — tap "Upload Image", pick a photo, save immediately,
     mirroring the web app's handleInstantImageUpload. */
  const handlePickAndUploadImage = async () => {
    const result = await launchImageLibrary({ mediaType: "photo", quality: 0.8 });
    if (result.didCancel || !result.assets || result.assets.length === 0) return;
    const asset = result.assets[0];
    if (!asset.uri) return;

    setUploading(true);
    try {
      await updateProfile(String(user?.account_id || ""), {
        phone_number: user?.PhoneNumber || "",
        email: user?.email || "",
        profileImage: { uri: asset.uri, type: asset.type, name: asset.fileName || "profile.jpg" },
        ...(isBusinessProfile
          ? {}
          : { full_name: user?.full_name || user?.Name || "", address: user?.address || "" }),
      });
      await refetch();
    } catch (err: any) {
      Alert.alert("Error", err.message || "Failed to upload profile image");
    } finally {
      setUploading(false);
    }
  };

  return (
    <ScrollView style={subStyles.scroll} showsVerticalScrollIndicator={false}>
      {loading && (
        <View style={{ alignItems: "center", paddingVertical: 12 }}>
          <ActivityIndicator color="#6D28D9" />
        </View>
      )}

      <View style={subStyles.card}>
        {currentProfileImage ? (
          <Image source={{ uri: currentProfileImage }} style={localStyles.avatarImage} />
        ) : (
          <View style={subStyles.avatarLarge}>
            <Text style={subStyles.avatarLetters}>{initials}</Text>
          </View>
        )}
        <TouchableOpacity style={subStyles.uploadBtn} onPress={handlePickAndUploadImage} disabled={uploading}>
          <Text style={subStyles.uploadBtnText}>{uploading ? "Uploading..." : "Upload Image"}</Text>
        </TouchableOpacity>
      </View>

      <View style={subStyles.card}>
        <View style={localStyles.cardTitleRow}>
          <Text style={subStyles.cardTitle}>Contact Information</Text>
          <TouchableOpacity style={localStyles.editBtn} onPress={() => setEditVisible(true)}>
            <Pencil size={13} color="#6D28D9" />
            <Text style={localStyles.editBtnText}>Edit</Text>
          </TouchableOpacity>
        </View>
        <View style={subStyles.fieldRow}>
          <Text style={subStyles.fieldLabel}>Mobile Number</Text>
          <Text style={subStyles.fieldValue}>{user.PhoneNumber ? `+91 ${user.PhoneNumber}` : "—"}</Text>
        </View>
        <View style={[subStyles.fieldRow, { borderBottomWidth: 0 }]}>
          <Text style={subStyles.fieldLabel}>Email Address</Text>
          <Text style={subStyles.fieldValue}>{user.email || "—"}</Text>
        </View>
      </View>

      {isBusinessProfile ? (
        <View style={subStyles.card}>
          <Text style={subStyles.cardTitle}>Business Information</Text>
          <View style={subStyles.fieldRow}>
            <Text style={subStyles.fieldLabel}>Business Name</Text>
            <Text style={subStyles.fieldValue}>{user.business_name || gstin?.bussiness_name || "—"}</Text>
          </View>
          <View style={subStyles.fieldRow}>
            <Text style={subStyles.fieldLabel}>Owner Name</Text>
            <Text style={subStyles.fieldValue}>{user.owner_name || user.Name || "—"}</Text>
          </View>
          <View style={subStyles.fieldRow}>
            <Text style={subStyles.fieldLabel}>Trade Name</Text>
            <Text style={subStyles.fieldValue}>{user.trade_name || gstin?.trade_name || "—"}</Text>
          </View>
          <View style={[subStyles.fieldRow, { borderBottomWidth: 0 }]}>
            <Text style={subStyles.fieldLabel}>Nature of Business</Text>
            <Text style={subStyles.fieldValue}>
              {user.nature_of_business || gstin?.Nature_of_Business_Activites || "—"}
            </Text>
          </View>
        </View>
      ) : null}

      <View style={subStyles.card}>
        <Text style={subStyles.cardTitle}>Crego ID</Text>
        <View style={[subStyles.fieldRow, { borderBottomWidth: 0 }]}>
          <Text style={subStyles.fieldLabel}>CREGO ID</Text>
          <Text style={[subStyles.fieldValue, { color: "#6D28D9", fontWeight: "800" }]}>
            {user.Crego_Id || "—"}
          </Text>
        </View>
      </View>
      <View style={{ height: 30 }} />

      <ProfileEditModal
        visible={editVisible}
        onClose={() => setEditVisible(false)}
        onSaved={async () => {
          await refetch();
          setEditVisible(false);
        }}
        user={user}
        isBusinessProfile={isBusinessProfile}
        currentProfileImage={currentProfileImage}
      />
    </ScrollView>
  );
}

const localStyles = StyleSheet.create({
  avatarImage: { width: 80, height: 80, borderRadius: 40, alignSelf: "center", marginBottom: 12, backgroundColor: "#EDE9FE" },
  cardTitleRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  editBtn: { flexDirection: "row", alignItems: "center", gap: 4 },
  editBtnText: { fontSize: 12, fontWeight: "700", color: "#6D28D9" },
});