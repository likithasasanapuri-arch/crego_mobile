import React, { useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, StyleSheet } from "react-native";
import { Star, CheckCircle2 } from "lucide-react-native";
import { useProfileData } from "../ProfileContext";
import { subStyles } from "../styles";
import { submitFeedback } from "../api/feedbackApi";

export default function FeedbackInfo() {
  const { user, loading } = useProfileData();

  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  if (loading) {
    return (
      <View style={{ alignItems: "center", paddingVertical: 40 }}>
        <ActivityIndicator color="#6D28D9" />
      </View>
    );
  }

  const handleSubmit = async () => {
    if (!user?.account_id) {
      setError("You need to be logged in to submit feedback.");
      return;
    }
    if (rating === 0) {
      setError("Please select a rating.");
      return;
    }

    setIsSubmitting(true);
    setError("");
    try {
      await submitFeedback(user.account_id, rating, feedback);
      setSubmitted(true);
    } catch (err: any) {
      setError(err.message || "Failed to submit feedback");
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setSubmitted(false);
    setRating(0);
    setFeedback("");
  };

  if (submitted) {
    return (
      <ScrollView style={subStyles.scroll} showsVerticalScrollIndicator={false}>
        <View style={[subStyles.card, localStyles.successCard]}>
          <View style={localStyles.successIconWrap}>
            <CheckCircle2 size={40} color="#059669" />
          </View>
          <Text style={localStyles.successTitle}>Thank You!</Text>
          <Text style={localStyles.successText}>Your feedback has been submitted for review.</Text>
          <TouchableOpacity style={subStyles.saveBtn} onPress={resetForm}>
            <Text style={subStyles.saveBtnText}>Give More Feedback</Text>
          </TouchableOpacity>
        </View>
        <View style={{ height: 30 }} />
      </ScrollView>
    );
  }

  return (
    <ScrollView style={subStyles.scroll} showsVerticalScrollIndicator={false}>
      <View style={subStyles.card}>
        <Text style={localStyles.introText}>
          We'd love to hear your thoughts on our services. Your feedback helps us build a better experience for
          you.
        </Text>

        <Text style={subStyles.inputLabel}>How would you rate our service?</Text>
        <View style={subStyles.starsRow}>
          {[1, 2, 3, 4, 5].map((star) => (
            <TouchableOpacity key={star} onPress={() => setRating(star)}>
              <Star
                size={32}
                color={rating >= star ? "#F59E0B" : "#CBD5E1"}
                fill={rating >= star ? "#F59E0B" : "transparent"}
              />
            </TouchableOpacity>
          ))}
        </View>

        <Text style={subStyles.inputLabel}>Tell us more about your experience</Text>
        <TextInput
          style={[subStyles.input, { height: 100, textAlignVertical: "top" }]}
          multiline
          value={feedback}
          onChangeText={setFeedback}
          placeholder="What did you like? What can we improve?"
        />

        {!!error && <Text style={localStyles.errText}>{error}</Text>}

        <TouchableOpacity style={subStyles.saveBtn} onPress={handleSubmit} disabled={isSubmitting}>
          {isSubmitting ? <ActivityIndicator color="#fff" /> : <Text style={subStyles.saveBtnText}>Submit Feedback</Text>}
        </TouchableOpacity>
      </View>
      <View style={{ height: 30 }} />
    </ScrollView>
  );
}

const localStyles = StyleSheet.create({
  introText: { fontSize: 13, color: "#64748B", lineHeight: 19, marginBottom: 8 },
  errText: { color: "#DC2626", fontSize: 12, fontWeight: "600", marginTop: 10 },
  successCard: { alignItems: "center", paddingVertical: 32 },
  successIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#ECFDF5",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  successTitle: { fontSize: 17, fontWeight: "800", color: "#111827", marginBottom: 6 },
  successText: { fontSize: 13, color: "#6B7280", textAlign: "center", marginBottom: 20, lineHeight: 19 },
});