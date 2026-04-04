import { MaterialIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

export default function ReviewModal() {
  const router = useRouter();
  const { egg } = useLocalSearchParams();
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState("");

  let eggData = null;
  try {
    if (egg) {
      eggData = JSON.parse(egg as string);
    }
  } catch (e) {
    console.error("Failed to parse egg data:", e);
  }

  const handleClose = () => {
    router.back();
  };

  const handleSubmit = async () => {
    // TODO: Submit review to backend
    console.log("Review submitted:", { rating, body, egg: eggData });
    handleClose();
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardView}
      >
        <View style={styles.overlay}>
          {/* Close Button */}
          <Pressable style={styles.closeButton} onPress={handleClose}>
            <MaterialIcons name="close" size={28} color="#383A1A" />
          </Pressable>

          {/* Modal Content */}
          <ScrollView
            style={styles.modalContent}
            showsVerticalScrollIndicator={false}
            scrollEnabled={true}
            bounces={true}
            contentContainerStyle={styles.scrollContent}
          >
          {/* Title */}
          <View style={styles.titleSection}>
            <Text style={styles.modalTitle}>Share Your Review</Text>
            {eggData?.label && (
              <Text style={styles.eggLabel}>{eggData.label}</Text>
            )}
          </View>

          {/* Rating Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              How did you enjoy this place?
            </Text>
            <View style={styles.starContainer}>
              {[1, 2, 3, 4, 5].map((star) => (
                <Pressable
                  key={star}
                  onPress={() => setRating(star)}
                  style={styles.starButton}
                >
                  <MaterialIcons
                    name={star <= rating ? "star" : "star-outline"}
                    size={40}
                    color={star <= rating ? "#007257" : "#CCCCCC"}
                  />
                </Pressable>
              ))}
            </View>
            <Text style={styles.ratingText}>{rating} out of 5 stars</Text>
          </View>

          {/* Comment Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Add a comment (optional)</Text>
            <TextInput
              style={styles.commentInput}
              placeholder="What did you love about this place?"
              placeholderTextColor="#999999"
              multiline
              numberOfLines={4}
              value={body}
              onChangeText={setBody}
              textAlignVertical="top"
            />
          </View>

          {/* Info Box */}
          <View style={styles.infoBox}>
            <MaterialIcons name="info" size={16} color="#007257" />
            <Text style={styles.infoText}>
              Earn 2x points when you submit a review!
            </Text>
          </View>

          {/* Submit Button */}
          <Pressable style={styles.submitButton} onPress={handleSubmit}>
            <MaterialIcons name="send" size={18} color="#FFFFFF" />
            <Text style={styles.submitButtonText}>Submit Review</Text>
          </Pressable>

          <View style={{ height: 20 }} />
        </ScrollView>
      </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  keyboardView: {
    flex: 1,
    justifyContent: "flex-end",
  },
  overlay: {
    flex: 1,
    maxHeight: "90%",
    backgroundColor: "#FFFBFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 16,
    position: "relative",
    display: "flex",
  },
  closeButton: {
    position: "absolute",
    top: 12,
    right: 12,
    zIndex: 10,
    padding: 8,
  },
  modalContent: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 40,
  },
  scrollContent: {
    paddingBottom: 24,
  },
  titleSection: {
    marginBottom: 28,
    alignItems: "center",
  },
  modalTitle: {
    fontSize: 28,
    fontWeight: "800",
    color: "#383A1A",
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  eggLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#656743",
  },
  section: {
    marginBottom: 24,
    gap: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#383A1A",
  },
  starContainer: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 12,
  },
  starButton: {
    padding: 8,
  },
  ratingText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#656743",
    textAlign: "center",
  },
  commentInput: {
    borderWidth: 1,
    borderColor: "rgba(0, 114, 87, 0.2)",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
    color: "#383A1A",
    minHeight: 100,
  },
  submitButton: {
    backgroundColor: "#007257",
    borderRadius: 12,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  infoBox: {
    backgroundColor: "rgba(137, 240, 203, 0.2)",
    borderLeftWidth: 4,
    borderLeftColor: "#007257",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
    marginBottom: 24,
  },
  infoText: {
    fontSize: 13,
    fontWeight: "500",
    color: "#004533",
    flex: 1,
  },
});
