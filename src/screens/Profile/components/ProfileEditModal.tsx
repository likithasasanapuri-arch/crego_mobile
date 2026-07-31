import React, { useEffect, useState } from "react";
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  ActivityIndicator,
  StyleSheet,
} from "react-native";
import { X, UserCircle2 } from "lucide-react-native";
import { launchImageLibrary } from "react-native-image-picker";
import { subStyles } from "../styles";
import { updateProfile } from "../api/profileApi";

interface Props {
  visible: boolean;
  onClose: () => void;
  onSaved: () => void;
  user: Record<string, any>;
  isBusinessProfile: boolean;
  currentProfileImage: string;
}

export default function ProfileEditModal({
  visible,
  onClose,
  onSaved,
  user,
  isBusinessProfile,
  currentProfileImage,
}: Props) {
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [address, setAddress] = useState("");
  const [imagePreview, setImagePreview] = useState("");
  const [pickedImage, setPickedImage] = useState<{ uri: string; type?: string; name?: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!visible) return;
    setPhone(user?.PhoneNumber || "");
    setEmail(user?.email || "");
    setFullName(user?.full_name || user?.Name || "");
    setAddress(user?.address || "");
    setImagePreview(currentProfileImage);
    setPickedImage(null);
    setError("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const pickImage = async () => {
    const result = await launchImageLibrary({ mediaType: "photo", quality: 0.8 });
    if (result.didCancel || !result.assets || result.assets.length === 0) return;
    const asset = result.assets[0];
    if (!asset.uri) return;
    setImagePreview(asset.uri);
    setPickedImage({ uri: asset.uri, type: asset.type, name: asset.fileName || "profile.jpg" });
  };

  const handleSave = async () => {
    if (!user?.account_id) {
      setError("You need to be logged in to update the profile.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await updateProfile(String(user.account_id), {
        phone_number: phone.trim(),
        email: email.trim(),
        profileImage: pickedImage,
        ...(isBusinessProfile ? {} : { full_name: fullName.trim(), address: address.trim() }),
      });
      onSaved();
    } catch (err: any) {
      setError(err.message || "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={modalStyles.backdrop}>
        <View style={modalStyles.card}>
          <View style={modalStyles.header}>
            <View style={{ flex: 1 }}>
              <Text style={modalStyles.title}>Edit Profile</Text>
              <Text style={modalStyles.subtitle}>Update the current profile details.</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={modalStyles.closeBtn}>
              <X size={18} color="#64748B" />
            </TouchableOpacity>
          </View>

          <ScrollView style={modalStyles.body} showsVerticalScrollIndicator={false}>
            <Text style={subStyles.inputLabel}>Mobile Number</Text>
            <TextInput
              style={subStyles.input}
              value={phone}
              onChangeText={setPhone}
              placeholder="Enter 10-digit mobile number"
              keyboardType="phone-pad"
            />

            <Text style={subStyles.inputLabel}>Email Address</Text>
            <TextInput
              style={subStyles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="Enter email address"
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <Text style={subStyles.inputLabel}>Profile Image</Text>
            <View style={modalStyles.imageRow}>
              <View style={modalStyles.imagePreviewWrap}>
                {imagePreview ? (
                  <Image source={{ uri: imagePreview }} style={modalStyles.imagePreview} />
                ) : (
                  <UserCircle2 size={36} color="#CBD5E1" />
                )}
              </View>
              <TouchableOpacity style={modalStyles.pickBtn} onPress={pickImage}>
                <Text style={modalStyles.pickBtnText}>Choose Photo</Text>
              </TouchableOpacity>
            </View>

            {!isBusinessProfile && (
              <>
                <Text style={subStyles.inputLabel}>Full Name</Text>
                <TextInput
                  style={subStyles.input}
                  value={fullName}
                  onChangeText={setFullName}
                  placeholder="Enter full name"
                />

                <Text style={subStyles.inputLabel}>Address</Text>
                <TextInput
                  style={[subStyles.input, { height: 90, textAlignVertical: "top" }]}
                  multiline
                  value={address}
                  onChangeText={setAddress}
                  placeholder="Enter address"
                />
              </>
            )}

            {!!error && <Text style={modalStyles.errText}>⚠ {error}</Text>}
            <View style={{ height: 10 }} />
          </ScrollView>

          <View style={modalStyles.footer}>
            <TouchableOpacity style={modalStyles.cancelBtn} onPress={onClose} disabled={saving}>
              <Text style={modalStyles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={modalStyles.saveBtn} onPress={handleSave} disabled={saving}>
              {saving ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={modalStyles.saveBtnText}>Save Changes</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const modalStyles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(15,23,42,0.55)", justifyContent: "flex-end" },
  card: { backgroundColor: "#fff", borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: "88%" },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  title: { fontSize: 17, fontWeight: "800", color: "#0F172A" },
  subtitle: { fontSize: 12, color: "#64748B", marginTop: 3 },
  closeBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: "#F1F5F9", alignItems: "center", justifyContent: "center" },
  body: { paddingHorizontal: 20, paddingTop: 4 },
  imageRow: { flexDirection: "row", alignItems: "center", gap: 14, marginTop: 2 },
  imagePreviewWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#F8FAFC",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  imagePreview: { width: 64, height: 64, borderRadius: 32 },
  pickBtn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10, borderWidth: 1.5, borderColor: "#C4B5FD", backgroundColor: "#EDE9FE" },
  pickBtnText: { fontSize: 12, fontWeight: "700", color: "#6D28D9" },
  errText: { fontSize: 11, color: "#DC2626", fontWeight: "600", marginTop: 10 },
  footer: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
    backgroundColor: "#F8FAFC",
  },
  cancelBtn: { paddingHorizontal: 18, paddingVertical: 11, borderRadius: 10, borderWidth: 1.5, borderColor: "#E2E8F0", backgroundColor: "#fff" },
  cancelBtnText: { fontSize: 13, fontWeight: "700", color: "#64748B" },
  saveBtn: { paddingHorizontal: 22, paddingVertical: 11, borderRadius: 10, backgroundColor: "#6D28D9", minWidth: 130, alignItems: "center" },
  saveBtnText: { fontSize: 13, fontWeight: "700", color: "#fff" },
});