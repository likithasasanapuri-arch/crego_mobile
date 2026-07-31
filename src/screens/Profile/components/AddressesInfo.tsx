import React, { useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Alert, StyleSheet } from "react-native";
import { MapPin, Plus, Building2, IdCard, Lock, Pencil, Trash2 } from "lucide-react-native";
import { useProfileData } from "../ProfileContext";
import { subStyles } from "../styles";
import { formatAddress } from "../utils/formatAddress";
import { deleteAddress, AddressRecord } from "../api/addressApi";
import AddressFormModal from "./AddressFormModal";

export default function AddressesInfo() {
  const { user, addresses, loading, refetch } = useProfileData();

  const [modalVisible, setModalVisible] = useState(false);
  const [editingAddress, setEditingAddress] = useState<AddressRecord | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const gst = user?.Gstin;
  const aadhaar = user?.Aadhaar;
  const isBusinessProfile = Boolean(user?.account_type === "business" || gst?.gstin_number);

  const originalAddress = isBusinessProfile
    ? formatAddress(gst?.gst_adress || user?.business_location || "")
    : formatAddress(aadhaar?.address || user?.address || "");

  const originalAddressLabel = isBusinessProfile ? "GST Registered Address" : "Aadhaar Address";
  const originalAddressSource = isBusinessProfile
    ? gst?.bussiness_name || gst?.trade_name || "Business"
    : aadhaar?.full_name || user?.full_name || user?.Name || "Individual";

  const openAddModal = () => {
    setEditingAddress(null);
    setModalVisible(true);
  };
  const openEditModal = (addr: AddressRecord) => {
    setEditingAddress(addr);
    setModalVisible(true);
  };
  const closeModal = () => {
    setModalVisible(false);
    setEditingAddress(null);
  };

  const handleSaved = async () => {
    await refetch();
    closeModal();
  };

  const handleDeletePress = (id: string) => {
    Alert.alert("Delete Address", "Are you sure? This action cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          setDeletingId(id);
          try {
            await deleteAddress(String(user?.account_id || ""), id);
            await refetch();
          } catch (err: any) {
            Alert.alert("Error", err.message || "Failed to delete address");
          } finally {
            setDeletingId(null);
          }
        },
      },
    ]);
  };

  if (loading) {
    return (
      <View style={{ alignItems: "center", paddingVertical: 40 }}>
        <ActivityIndicator color="#6D28D9" />
      </View>
    );
  }

  return (
    <ScrollView style={subStyles.scroll} showsVerticalScrollIndicator={false}>
      {/* Verified (read-only) address from GST/Aadhaar */}
      {originalAddress ? (
        <View style={localStyles.verifiedCard}>
          <View style={localStyles.verifiedHeaderRow}>
            <View style={localStyles.verifiedIconWrap}>
              {isBusinessProfile ? <Building2 size={18} color="#fff" /> : <IdCard size={18} color="#fff" />}
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 4 }}>
                <Text style={localStyles.verifiedLabel}>{originalAddressLabel}</Text>
                <View style={localStyles.viewOnlyPill}>
                  <Lock size={10} color="#64748B" />
                  <Text style={localStyles.viewOnlyText}>View Only</Text>
                </View>
              </View>
              <Text style={localStyles.verifiedSource}>{originalAddressSource}</Text>
              <Text style={localStyles.verifiedText}>{originalAddress}</Text>
            </View>
          </View>
        </View>
      ) : null}

      {/* Saved addresses */}
      {addresses.length > 0 ? (
        addresses.map((addr: any) => (
          <View style={subStyles.card} key={addr.id}>
            <View style={subStyles.addressHeader}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <MapPin size={14} color="#6D28D9" />
                <Text style={subStyles.addressTitle}>{addr.label}</Text>
              </View>
              {addr.is_default && (
                <View style={subStyles.greenBadge}>
                  <Text style={subStyles.greenBadgeText}>Default</Text>
                </View>
              )}
            </View>
            <Text style={subStyles.addressText}>
              {addr.flat}
              {addr.area ? `, ${addr.area}` : ""}, {addr.city}, {addr.state} - {addr.pincode}
            </Text>

            <View style={localStyles.cardActionsRow}>
              <TouchableOpacity style={localStyles.actionBtn} onPress={() => openEditModal(addr as AddressRecord)}>
                <Pencil size={15} color="#2563EB" />
                <Text style={[localStyles.actionBtnText, { color: "#2563EB" }]}>Edit</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={localStyles.actionBtn}
                disabled={deletingId === String(addr.id)}
                onPress={() => handleDeletePress(String(addr.id))}
              >
                {deletingId === String(addr.id) ? (
                  <ActivityIndicator color="#DC2626" size="small" />
                ) : (
                  <>
                    <Trash2 size={15} color="#DC2626" />
                    <Text style={[localStyles.actionBtnText, { color: "#DC2626" }]}>Delete</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        ))
      ) : (
        <View style={subStyles.card}>
          <View style={subStyles.emptyState}>
            <MapPin size={40} color="#CBD5E1" />
            <Text style={subStyles.emptyText}>No saved addresses found</Text>
            <Text style={subStyles.emptySubText}>Add one to get started!</Text>
          </View>
        </View>
      )}

      <TouchableOpacity style={subStyles.addBtn} onPress={openAddModal}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Plus size={14} color="#6D28D9" />
          <Text style={subStyles.addBtnText}>Add New Address</Text>
        </View>
      </TouchableOpacity>
      <View style={{ height: 30 }} />

      <AddressFormModal
        visible={modalVisible}
        onClose={closeModal}
        onSaved={handleSaved}
        existingAddresses={addresses as AddressRecord[]}
        editingAddress={editingAddress}
        accountId={String(user?.account_id || "")}
      />
    </ScrollView>
  );
}

const localStyles = StyleSheet.create({
  verifiedCard: {
    backgroundColor: "#EEF2FF",
    borderWidth: 1,
    borderColor: "#C7D2FE",
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: "#6366F1",
  },
  verifiedHeaderRow: { flexDirection: "row", gap: 12 },
  verifiedIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: "#6366F1",
    alignItems: "center",
    justifyContent: "center",
  },
  verifiedLabel: { fontSize: 11, fontWeight: "800", color: "#4F46E5", textTransform: "uppercase", letterSpacing: 0.4 },
  viewOnlyPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "#E2E8F0",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 99,
  },
  viewOnlyText: { fontSize: 9, fontWeight: "700", color: "#64748B" },
  verifiedSource: { fontSize: 11, color: "#64748B", marginBottom: 4 },
  verifiedText: { fontSize: 13, color: "#1E293B", fontWeight: "600", lineHeight: 19 },

  cardActionsRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: "#F8FAFC",
  },
  actionBtnText: { fontSize: 12, fontWeight: "700" },
});