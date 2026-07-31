import React from "react";
import { View, Text, ScrollView, TouchableOpacity } from "react-native";
import { subStyles } from "../styles";

export default function BlacklistInfo() {
  return (
    <ScrollView style={subStyles.scroll} showsVerticalScrollIndicator={false}>
      <View style={subStyles.card}>
        <Text style={subStyles.cardTitle}>Blacklisted Parties</Text>
        <View style={subStyles.emptyState}>
          <Text style={subStyles.emptyIcon}>🚫</Text>
          <Text style={subStyles.emptyText}>No blacklisted parties yet</Text>
          <Text style={subStyles.emptySubText}>Parties you blacklist will appear here and will be blocked from transacting.</Text>
        </View>
      </View>
      <TouchableOpacity style={subStyles.addBtn}>
        <Text style={subStyles.addBtnText}>+ Add to Blacklist</Text>
      </TouchableOpacity>
      <View style={{ height: 30 }} />
    </ScrollView>
  );
}