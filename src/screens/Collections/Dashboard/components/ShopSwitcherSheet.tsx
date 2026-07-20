import React from "react";
import { View, Text, TouchableOpacity, Modal, FlatList, StyleSheet, Pressable } from "react-native";
import { ShopAccount } from "../dashboard-types";
import { formatCregoId } from "../dashboard-utils";

interface ShopSwitcherSheetProps {
  visible: boolean;
  accounts: ShopAccount[];
  selectedIndex: number;
  onSelect: (index: number) => void;
  onClose: () => void;
}

const ShopSwitcherSheet: React.FC<ShopSwitcherSheetProps> = ({
  visible,
  accounts,
  selectedIndex,
  onSelect,
  onClose,
}) => {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={styles.sheet}>
        <View style={styles.handle} />
        <Text style={styles.title}>Switch Firm ({accounts.length})</Text>

        <FlatList
          data={accounts}
          keyExtractor={(item, index) => `${item.id}-${index}`}
          style={{ maxHeight: 380 }}
          renderItem={({ item, index }) => {
            const active = index === selectedIndex;
            return (
              <TouchableOpacity
                style={[styles.row, active && styles.rowActive]}
                onPress={() => {
                  onSelect(index);
                  onClose();
                }}
                activeOpacity={0.75}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[styles.name, active && styles.nameActive]}>{item.name}</Text>
                  {item.cregoId ? <Text style={styles.cregoId}>{formatCregoId(item.cregoId)}</Text> : null}
                </View>
                {typeof item.ctmScore === "number" && (
                  <Text style={styles.score}>{item.ctmScore}</Text>
                )}
                {active && <Text style={styles.checkmark}>✓</Text>}
              </TouchableOpacity>
            );
          }}
        />
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)" },
  sheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 24,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#E5E7EB",
    alignSelf: "center",
    marginBottom: 12,
  },
  title: { fontSize: 15, fontWeight: "700", color: "#1F2937", marginBottom: 10 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 10,
    gap: 8,
  },
  rowActive: { backgroundColor: "#F5F3FF" },
  name: { fontSize: 13, fontWeight: "600", color: "#374151" },
  nameActive: { color: "#6D28D9" },
  cregoId: { fontSize: 10, color: "#9CA3AF", marginTop: 2 },
  score: { fontSize: 12, fontWeight: "700", color: "#10B981", marginRight: 6 },
  checkmark: { fontSize: 14, color: "#6D28D9", fontWeight: "900" },
});

export default ShopSwitcherSheet;