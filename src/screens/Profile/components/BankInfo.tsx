import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useProfileData } from "../ProfileContext";
import { subStyles } from "../styles";
import { verifyBank, deleteBank } from "../api/bankApi";
import { BANK_OPTIONS } from "../constants/bankOptions";

const MAX_BANKS = 5;

const maskAccountNo = (num?: string) => {
  if (!num) return "";
  const digits = String(num);
  if (digits.length < 4) return digits;
  return `**** **** ${digits.slice(-4)}`;
};

export default function BankInfo() {
  const { user, banks, loading, refetch } = useProfileData();

  const [isAddingBank, setIsAddingBank] = useState(false);
  const [bankName, setBankName] = useState("");
  const [bankSuggestions, setBankSuggestions] = useState<string[]>([]);
  const [accountNumber, setAccountNumber] = useState("");
  const [ifscCode, setIfscCode] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  const openAddForm = () => {
    setBankName("");
    setBankSuggestions([]);
    setAccountNumber("");
    setIfscCode("");
    setErrorMsg("");
    setIsAddingBank(true);
  };

  const closeAddForm = () => setIsAddingBank(false);

  const onBankNameChange = (text: string) => {
    setBankName(text);
    if (!text.trim()) {
      setBankSuggestions([]);
      return;
    }
    setBankSuggestions(
      BANK_OPTIONS.filter((b) => b.toLowerCase().includes(text.toLowerCase())).slice(0, 6)
    );
  };

  const handleSubmit = async () => {
    if (!bankName || !accountNumber || !ifscCode) {
      setErrorMsg("Please fill all details.");
      return;
    }
    setVerifying(true);
    setErrorMsg("");
    try {
      await verifyBank({
        ifscCode,
        accountNumber,
        name: user?.Name || user?.full_name || "",
        bankName,
        accountId: user?.account_id,
      });
      await refetch();
      closeAddForm();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to verify bank account.");
    } finally {
      setVerifying(false);
    }
  };

  const handleDeletePress = (bankId: number) => {
    Alert.alert(
      "Delete Bank Account",
      "Are you sure you want to delete this bank account? This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            setDeletingId(bankId);
            try {
              await deleteBank(bankId);
              await refetch();
            } catch (err: any) {
              Alert.alert("Error", err.message || "Failed to delete bank account");
            } finally {
              setDeletingId(null);
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={{ alignItems: "center", paddingVertical: 40 }}>
        <ActivityIndicator color="#6D28D9" />
      </View>
    );
  }

  /* ─── Add Bank form ─── */
  if (isAddingBank) {
    return (
      <ScrollView style={subStyles.scroll} showsVerticalScrollIndicator={false}>
        <View style={subStyles.card}>
          <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 4 }}>
            <TouchableOpacity onPress={closeAddForm} style={{ paddingRight: 10 }}>
              <Text style={{ fontSize: 20, color: "#6D28D9" }}>←</Text>
            </TouchableOpacity>
            <View style={{ flex: 1 }}>
              <Text style={subStyles.cardTitle}>Add a Bank A/C</Text>
              <Text style={{ fontSize: 11, color: "#6B7280", marginTop: -6 }}>
                Please fill the details below to add your deposit account
              </Text>
            </View>
          </View>

          <Text style={subStyles.inputLabel}>Bank Name</Text>
          <TextInput
            style={subStyles.input}
            value={bankName}
            onChangeText={onBankNameChange}
            placeholder="Search bank..."
          />
          {bankSuggestions.length > 0 && (
            <View style={{ borderWidth: 1, borderColor: "#E5E7EB", borderRadius: 10, marginTop: 4, overflow: "hidden" }}>
              {bankSuggestions.map((option) => (
                <TouchableOpacity
                  key={option}
                  style={{ paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: "#F3F4F6" }}
                  onPress={() => {
                    setBankName(option);
                    setBankSuggestions([]);
                  }}
                >
                  <Text style={{ fontSize: 13, color: "#1F2937" }}>{option}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          <Text style={subStyles.inputLabel}>Bank A/c Number</Text>
          <TextInput
            style={subStyles.input}
            value={accountNumber}
            onChangeText={(t) => setAccountNumber(t.replace(/\D/g, ""))}
            placeholder="Eg: 50100XXXXXXXXX"
            keyboardType="number-pad"
          />

          <Text style={subStyles.inputLabel}>IFSC Code</Text>
          <TextInput
            style={subStyles.input}
            value={ifscCode}
            onChangeText={(t) => setIfscCode(t.toUpperCase())}
            placeholder="Eg: HDFC0007"
            autoCapitalize="characters"
          />

          {errorMsg ? (
            <Text style={{ color: "#DC2626", fontSize: 12, fontWeight: "600", marginTop: 10 }}>{errorMsg}</Text>
          ) : null}

          <TouchableOpacity style={subStyles.saveBtn} onPress={handleSubmit} disabled={verifying}>
            {verifying ? <ActivityIndicator color="#fff" /> : <Text style={subStyles.saveBtnText}>Submit</Text>}
          </TouchableOpacity>
        </View>
        <View style={{ height: 30 }} />
      </ScrollView>
    );
  }

  /* ─── Bank list ─── */
  return (
    <ScrollView style={subStyles.scroll} showsVerticalScrollIndicator={false}>
      <View style={subStyles.card}>
        <Text style={{ fontSize: 12, color: "#6B7280", marginBottom: 4 }}>
          <Text style={{ fontWeight: "700", color: "#374151" }}>Note: </Text>
          You can add up to 5 Bank A/C & choose one as default deposit bank
        </Text>
      </View>

      {banks.length === 0 ? (
        <View style={subStyles.card}>
          <View style={subStyles.emptyState}>
            <Text style={subStyles.emptyIcon}>🏦</Text>
            <Text style={subStyles.emptyText}>No Banks Added</Text>
          </View>
        </View>
      ) : (
        banks.map((bank: any, index: number) => (
          <View style={subStyles.card} key={bank.id ?? index}>
            <View style={subStyles.bankHeader}>
              <Text style={subStyles.bankName}>{bank.bank_name}</Text>
              {index === 0 && (
                <View style={subStyles.greenBadge}>
                  <Text style={subStyles.greenBadgeText}>Primary ✅</Text>
                </View>
              )}
            </View>
            <View style={subStyles.fieldRow}>
              <Text style={subStyles.fieldLabel}>Account Number</Text>
              <Text style={subStyles.fieldValue}>{maskAccountNo(bank.account_no)}</Text>
            </View>
            <View style={[subStyles.fieldRow, { borderBottomWidth: 0 }]}>
              <Text style={subStyles.fieldLabel}>IFSC Code</Text>
              <Text style={subStyles.fieldValue}>{bank.ifsc_code}</Text>
            </View>

            <TouchableOpacity
              style={{ alignSelf: "flex-end", marginTop: 12, opacity: banks.length === 1 || deletingId === bank.id ? 0.4 : 1 }}
              disabled={banks.length === 1 || deletingId === bank.id}
              onPress={() => handleDeletePress(bank.id)}
            >
              {deletingId === bank.id ? (
                <ActivityIndicator color="#DC2626" size="small" />
              ) : (
                <Text style={{ color: "#DC2626", fontSize: 12, fontWeight: "700" }}>
                  {banks.length === 1 ? "At least one bank is required" : "🗑 Delete"}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        ))
      )}

      <TouchableOpacity
        style={[subStyles.addBtn, banks.length >= MAX_BANKS && { opacity: 0.5 }]}
        onPress={openAddForm}
        disabled={banks.length >= MAX_BANKS}
      >
        <Text style={subStyles.addBtnText}>
          {banks.length >= MAX_BANKS ? "Maximum 5 Bank Accounts Added" : "+ Add Bank Account"}
        </Text>
      </TouchableOpacity>
      <View style={{ height: 30 }} />
    </ScrollView>
  );
}