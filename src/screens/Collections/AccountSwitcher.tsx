import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { ArrowLeftRight, ChevronDown, ChevronUp } from "lucide-react-native";

// Inlined to avoid depending on a utils path that may not exist in this
// project yet. Swap this out for a shared import if you have one elsewhere.
const formatCregoId = (id?: string) => (id ? id.toUpperCase() : "");

interface AccountUser {
  Crego_Id: string;
  Gstin?: {
    trade_name?: string;
    bussiness_name?: string;
  };
  Name?: string;
}

interface Account {
  user: AccountUser;
}

interface AccountSwitcherProps {
  accounts: Account[];
  selectedIndex: number;
  onSelectAccount: (index: number) => void;
  onClose?: () => void;
}

const AccountSwitcher: React.FC<AccountSwitcherProps> = ({
  accounts,
  selectedIndex,
  onSelectAccount,
  onClose,
}) => {
  const [switchAccountOpen, setSwitchAccountOpen] = useState(false);

  // Same as web: only makes sense with more than one account to switch between.
  if (accounts.length <= 1) return null;

  const handleSelectAccount = (index: number) => {
    onSelectAccount(index);
    setSwitchAccountOpen(false);
    onClose?.();
  };

  return (
    <View>
      <TouchableOpacity
        style={styles.triggerRow}
        activeOpacity={0.7}
        onPress={() => setSwitchAccountOpen((v) => !v)}
      >
        <View style={styles.triggerLeft}>
          <ArrowLeftRight size={20} color="#334155" />
          <Text style={styles.triggerText}>Switch Account</Text>
        </View>
        {switchAccountOpen ? (
          <ChevronUp size={20} color="#64748B" />
        ) : (
          <ChevronDown size={20} color="#64748B" />
        )}
      </TouchableOpacity>

      {switchAccountOpen && (
        <View>
          {accounts.map((acc, idx) => {
            const isSelected = idx === selectedIndex;
            const label = `${formatCregoId(acc.user.Crego_Id)} - ${
              acc.user.Gstin?.trade_name || acc.user.Gstin?.bussiness_name || acc.user.Name || "User"
            }`;
            return (
              <TouchableOpacity
                key={idx}
                style={[styles.accountRow, isSelected && styles.accountRowSelected]}
                activeOpacity={0.7}
                onPress={() => handleSelectAccount(idx)}
              >
                <Text style={[styles.accountText, isSelected && styles.accountTextSelected]} numberOfLines={1}>
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  triggerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  triggerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  triggerText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#1E293B",
  },
  accountRow: {
    paddingVertical: 10,
    paddingHorizontal: 32,
    backgroundColor: "transparent",
  },
  accountRowSelected: {
    backgroundColor: "rgba(37, 99, 235, 0.08)",
  },
  accountText: {
    fontSize: 14,
    color: "#334155",
  },
  accountTextSelected: {
    fontWeight: "700",
    color: "#2563EB",
  },
});

export default AccountSwitcher;