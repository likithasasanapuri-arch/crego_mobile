import React, { useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, TextInput, Alert } from "react-native";
import { subStyles } from "../styles";

export default function SecurityInfo() {
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");

  return (
    <ScrollView style={subStyles.scroll} showsVerticalScrollIndicator={false}>
      <View style={subStyles.card}>
        <Text style={subStyles.cardTitle}>Login Methods</Text>
        <View style={subStyles.fieldRow}>
          <Text style={subStyles.fieldLabel}>Phone OTP</Text>
          <View style={subStyles.greenBadge}><Text style={subStyles.greenBadgeText}>Active ✅</Text></View>
        </View>
        <View style={[subStyles.fieldRow, { borderBottomWidth: 0 }]}>
          <Text style={subStyles.fieldLabel}>Email Password</Text>
          <View style={subStyles.greenBadge}><Text style={subStyles.greenBadgeText}>Set ✅</Text></View>
        </View>
      </View>

      <View style={subStyles.card}>
        <Text style={subStyles.cardTitle}>Change Password</Text>
        <Text style={subStyles.inputLabel}>Current Password</Text>
        <TextInput style={subStyles.input} secureTextEntry value={currentPw} onChangeText={setCurrentPw} placeholder="Enter current password" />
        <Text style={subStyles.inputLabel}>New Password</Text>
        <TextInput style={subStyles.input} secureTextEntry value={newPw} onChangeText={setNewPw} placeholder="Enter new password" />
        <Text style={subStyles.inputLabel}>Confirm New Password</Text>
        <TextInput style={subStyles.input} secureTextEntry value={confirmPw} onChangeText={setConfirmPw} placeholder="Confirm new password" />
        <TouchableOpacity style={subStyles.saveBtn} onPress={() => Alert.alert("Password", "Password updated successfully!")}>
          <Text style={subStyles.saveBtnText}>Update Password</Text>
        </TouchableOpacity>
      </View>
      <View style={{ height: 30 }} />
    </ScrollView>
  );
}