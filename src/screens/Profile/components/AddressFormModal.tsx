import React, { useEffect, useState } from "react";
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Switch,
  ActivityIndicator,
  StyleSheet,
} from "react-native";
import { X, Home, Briefcase, Store, MapPin } from "lucide-react-native";
import { subStyles } from "../styles";
import { createAddress, updateAddress, AddressForm, AddressRecord } from "../api/addressApi";

const LABEL_OPTIONS: { value: string; Icon: React.ComponentType<{ size?: number; color?: string }> }[] = [
  { value: "Home", Icon: Home },
  { value: "Office", Icon: Briefcase },
  { value: "Shop", Icon: Store },
  { value: "Other", Icon: MapPin },
];

const emptyForm: AddressForm = {
  label: "Home",
  flat: "",
  area: "",
  city: "",
  state: "",
  pincode: "",
  is_default: false,
};

interface Props {
  visible: boolean;
  onClose: () => void;
  onSaved: () => void;
  existingAddresses: AddressRecord[];
  editingAddress?: AddressRecord | null;
  accountId: string;
}

export default function AddressFormModal({
  visible,
  onClose,
  onSaved,
  existingAddresses,
  editingAddress = null,
  accountId,
}: Props) {
  const [formData, setFormData] = useState<AddressForm>(emptyForm);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const usedLabels = new Set(
    existingAddresses
      .filter((a) => !editingAddress || String(a.id) !== String(editingAddress.id))
      .map((a) => a.label?.toLowerCase())
  );
  const firstAvailableLabel =
    LABEL_OPTIONS.find((o) => !usedLabels.has(o.value.toLowerCase()))?.value ?? "Other";

  useEffect(() => {
    if (!visible) return;
    if (editingAddress) {
      setFormData({
        label: editingAddress.label,
        flat: editingAddress.flat,
        area: editingAddress.area || "",
        city: editingAddress.city,
        state: editingAddress.state,
        pincode: editingAddress.pincode,
        is_default: editingAddress.is_default,
      });
    } else {
      setFormData({
        ...emptyForm,
        label: firstAvailableLabel,
        is_default: existingAddresses.length === 0,
      });
    }
    setFieldErrors({});
    setError("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, editingAddress]);

  const setField = (name: keyof AddressForm, value: string | boolean) => {
    setFormData((p) => ({ ...p, [name]: value }));
    if (fieldErrors[name as string]) setFieldErrors((p) => ({ ...p, [name as string]: "" }));
  };

  const onPincodeChange = (text: string) => {
    const digits = text.replace(/\D/g, "").slice(0, 6);
    setFormData((p) => ({ ...p, pincode: digits }));
    setFieldErrors((p) => ({
      ...p,
      pincode: digits && digits.length !== 6 ? "Pincode must be exactly 6 digits" : "",
    }));
  };

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (!formData.flat.trim()) errs.flat = "This field is required";
    if (!formData.city.trim()) errs.city = "City is required";
    if (!formData.state.trim()) errs.state = "State is required";
    if (!formData.pincode) errs.pincode = "Pincode is required";
    else if (formData.pincode.length !== 6) errs.pincode = "Pincode must be exactly 6 digits";
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async () => {
    if (!validate() || !accountId) return;
    setSaving(true);
    setError("");
    try {
      if (editingAddress) {
        await updateAddress(accountId, editingAddress.id, formData);
      } else {
        await createAddress(accountId, formData);
      }
      onSaved();
    } catch (err: any) {
      setError(err.message || "Failed to save address");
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
              <Text style={modalStyles.title}>{editingAddress ? "Edit Address" : "Add New Address"}</Text>
              <Text style={modalStyles.subtitle}>
                {editingAddress ? "Update your saved address" : "Fill in your address details below"}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={modalStyles.closeBtn}>
              <X size={18} color="#64748B" />
            </TouchableOpacity>
          </View>

          <ScrollView style={modalStyles.body} showsVerticalScrollIndicator={false}>
            <Text style={subStyles.inputLabel}>Address Label</Text>
            <View style={modalStyles.chipsRow}>
              {LABEL_OPTIONS.map((opt) => {
                const isDisabled = usedLabels.has(opt.value.toLowerCase());
                const isActive = formData.label === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    disabled={isDisabled}
                    onPress={() => setField("label", opt.value)}
                    style={[
                      modalStyles.chip,
                      isActive && modalStyles.chipActive,
                      isDisabled && modalStyles.chipDisabled,
                    ]}
                  >
                    <opt.Icon size={14} color={isDisabled ? "#CBD5E1" : isActive ? "#6D28D9" : "#6B7280"} />
                    <Text
                      style={[
                        modalStyles.chipText,
                        isActive && modalStyles.chipTextActive,
                        isDisabled && modalStyles.chipTextDisabled,
                      ]}
                    >
                      {opt.value}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={subStyles.inputLabel}>Flat, House no., Building *</Text>
            <TextInput
              style={[subStyles.input, fieldErrors.flat ? modalStyles.inputErr : undefined]}
              value={formData.flat}
              onChangeText={(t) => setField("flat", t)}
              placeholder="e.g. 101, Sunrise Apartments"
            />
            {!!fieldErrors.flat && <Text style={modalStyles.errText}>⚠ {fieldErrors.flat}</Text>}

            <Text style={subStyles.inputLabel}>Area, Colony, Street (Optional)</Text>
            <TextInput
              style={subStyles.input}
              value={formData.area}
              onChangeText={(t) => setField("area", t)}
              placeholder="e.g. MG Road, Sector 14"
            />

            <Text style={subStyles.inputLabel}>City / Town *</Text>
            <TextInput
              style={[subStyles.input, fieldErrors.city ? modalStyles.inputErr : undefined]}
              value={formData.city}
              onChangeText={(t) => setField("city", t)}
              placeholder="e.g. Mumbai"
            />
            {!!fieldErrors.city && <Text style={modalStyles.errText}>⚠ {fieldErrors.city}</Text>}

            <Text style={subStyles.inputLabel}>State *</Text>
            <TextInput
              style={[subStyles.input, fieldErrors.state ? modalStyles.inputErr : undefined]}
              value={formData.state}
              onChangeText={(t) => setField("state", t)}
              placeholder="e.g. Maharashtra"
            />
            {!!fieldErrors.state && <Text style={modalStyles.errText}>⚠ {fieldErrors.state}</Text>}

            <Text style={subStyles.inputLabel}>Pincode *</Text>
            <TextInput
              style={[subStyles.input, fieldErrors.pincode ? modalStyles.inputErr : undefined]}
              value={formData.pincode}
              onChangeText={onPincodeChange}
              placeholder="6-digit pincode"
              keyboardType="number-pad"
              maxLength={6}
            />
            {fieldErrors.pincode ? (
              <Text style={modalStyles.errText}>⚠ {fieldErrors.pincode}</Text>
            ) : formData.pincode.length === 6 ? (
              <Text style={modalStyles.okText}>✓ Valid pincode</Text>
            ) : (
              <Text style={modalStyles.hintText}>Numbers only · exactly 6 digits</Text>
            )}

            <TouchableOpacity style={modalStyles.defaultRow} onPress={() => setField("is_default", !formData.is_default)}>
              <Switch
                value={formData.is_default}
                onValueChange={(v) => setField("is_default", v)}
                trackColor={{ false: "#E5E7EB", true: "#C4B5FD" }}
                thumbColor={formData.is_default ? "#6D28D9" : "#f4f3f4"}
              />
              <Text style={modalStyles.defaultText}>Set as default address</Text>
            </TouchableOpacity>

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
                <Text style={modalStyles.saveBtnText}>{editingAddress ? "Update" : "Save"}</Text>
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
  chipsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 4 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 99,
    borderWidth: 1.5,
    borderColor: "#E2E8F0",
    backgroundColor: "#F8FAFC",
  },
  chipActive: { borderColor: "#6D28D9", backgroundColor: "#EDE9FE" },
  chipDisabled: { backgroundColor: "#F1F5F9", borderColor: "#E2E8F0" },
  chipText: { fontSize: 12, fontWeight: "700", color: "#6B7280" },
  chipTextActive: { color: "#6D28D9" },
  chipTextDisabled: { color: "#CBD5E1", textDecorationLine: "line-through" },
  inputErr: { borderColor: "#F87171" },
  errText: { fontSize: 11, color: "#DC2626", fontWeight: "600", marginTop: 4 },
  okText: { fontSize: 11, color: "#16A34A", fontWeight: "600", marginTop: 4 },
  hintText: { fontSize: 11, color: "#94A3B8", marginTop: 4 },
  defaultRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#F8FAFC",
    borderWidth: 1.5,
    borderColor: "#E2E8F0",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginTop: 16,
  },
  defaultText: { fontSize: 13, fontWeight: "700", color: "#374151" },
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
  saveBtn: { paddingHorizontal: 22, paddingVertical: 11, borderRadius: 10, backgroundColor: "#6D28D9", minWidth: 90, alignItems: "center" },
  saveBtnText: { fontSize: 13, fontWeight: "700", color: "#fff" },
});