import React, { useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, TextInput, Alert } from "react-native";
import { subStyles } from "../styles";

export default function SupportInfo() {
  const [issue, setIssue] = useState("");

  return (
    <ScrollView style={subStyles.scroll} showsVerticalScrollIndicator={false}>
      <View style={subStyles.card}>
        <Text style={subStyles.cardTitle}>Raise a Support Ticket</Text>
        <Text style={subStyles.inputLabel}>Describe your issue</Text>
        <TextInput
          style={[subStyles.input, { height: 120, textAlignVertical: "top" }]}
          multiline
          value={issue}
          onChangeText={setIssue}
          placeholder="Describe your issue in detail..."
        />
        <TouchableOpacity style={subStyles.saveBtn} onPress={() => Alert.alert("Ticket Raised", "Our team will contact you within 24 hours.")}>
          <Text style={subStyles.saveBtnText}>Submit Ticket</Text>
        </TouchableOpacity>
      </View>

      <View style={subStyles.card}>
        <Text style={subStyles.cardTitle}>Contact Us</Text>
        <View style={subStyles.fieldRow}>
          <Text style={subStyles.fieldLabel}>Email</Text>
          <Text style={subStyles.fieldValue}>support@crego.in</Text>
        </View>
        <View style={[subStyles.fieldRow, { borderBottomWidth: 0 }]}>
          <Text style={subStyles.fieldLabel}>Phone</Text>
          <Text style={subStyles.fieldValue}>1800-XXX-XXXX</Text>
        </View>
      </View>
      <View style={{ height: 30 }} />
    </ScrollView>
  );
}