import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { supabase } from "../../lib/supabase";

export default function ReviewScreen() {
  const router = useRouter();
  const { egg } = useLocalSearchParams();
  const parsedEgg = JSON.parse(egg as string);

  const [rating, setRating] = useState(5);
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [basePoints, setBasePoints] = useState(0);
  const [totalPoints, setTotalPoints] = useState(0);

  useEffect(() => {
    fetchEggUnlockPoints();
  }, []);

  const fetchEggUnlockPoints = async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from("egg_unlocks")
        .select("points")
        .eq("user_id", user.id)
        .eq("egg_id", parsedEgg.id)
        .single();

      if (data && data.points) {
        setBasePoints(data.points);
        setTotalPoints(data.points * 2); // base + 2x bonus
      }
    } catch (err) {
      console.error("Error fetching unlock points:", err);
    }
  };

  const handleSubmitReview = async () => {
    if (!parsedEgg) return;

    setSubmitting(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        Alert.alert("Error", "Please sign in to submit a review");
        return;
      }

      // Submit the review
      const { error: reviewError } = await supabase.rpc("submit_review", {
        p_user_id: user.id,
        p_egg_id: parsedEgg.id,
        p_rating: rating,
        p_body: body || null,
      });

      if (reviewError) {
        console.error("Submit review error:", reviewError);
        Alert.alert("Error", "Failed to submit review. Please try again.");
        return;
      }

      // Create a goose record (this will trigger auto_add_to_gallery)
      // First get the unlock record
      const { data: unlockData } = await supabase
        .from("egg_unlocks")
        .select("id")
        .eq("user_id", user.id)
        .eq("egg_id", parsedEgg.id)
        .single();

      if (unlockData) {
        const { error: gooseError } = await supabase.from("geese").insert({
          user_id: user.id,
          egg_id: parsedEgg.id,
          unlock_id: unlockData.id,
        });

        if (gooseError) {
          console.error("Error creating goose:", gooseError);
        }
      }

      Alert.alert(
        "Success",
        `Review submitted! You earned ${totalPoints} points (${basePoints} base + ${basePoints} bonus).\n\nYour new goose has been added to your gallery!`,
      );
      router.back();
    } catch (err) {
      console.error("Submit review error:", err);
      Alert.alert("Error", "Failed to submit review. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSkip = () => {
    router.back();
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={handleSkip} style={styles.backButton}>
          <Text style={styles.backText}>← Back to Map</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Review Your Goose</Text>
      </View>

      <ScrollView
        style={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <Text style={styles.gooseInfo}>
            You redeemed the {parsedEgg.goose_theme} goose from{" "}
            {parsedEgg.biz_name}!
          </Text>

          {/* Points Breakdown */}
          <View style={styles.pointsSection}>
            <Text style={styles.pointsTitle}>Points You'll Earn</Text>

            <View style={styles.pointsBreakdown}>
              <View style={styles.pointsRow}>
                <View>
                  <Text style={styles.pointsLabel}>Base Points</Text>
                  <Text style={styles.pointsDescription}>
                    From redeeming egg
                  </Text>
                </View>
                <Text style={styles.pointsValue}>{basePoints}</Text>
              </View>

              <View style={styles.pointsDivider} />

              <View style={styles.pointsRow}>
                <View>
                  <Text style={styles.pointsLabel}>Review Bonus</Text>
                  <Text style={styles.pointsDescription}>
                    2x points for review
                  </Text>
                </View>
                <Text style={styles.pointsValue}>{basePoints}</Text>
              </View>

              <View style={styles.pointsDivider} />

              <View style={styles.pointsRow}>
                <Text style={styles.totalLabel}>Total Points</Text>
                <Text style={styles.totalValue}>{totalPoints}</Text>
              </View>
            </View>

            <View style={styles.bonusAlert}>
              <Text style={styles.bonusText}>
                ✨ Double your points by submitting a review!
              </Text>
            </View>
          </View>

          <Text style={styles.label}>Rating (1-5):</Text>
          <View style={styles.ratingContainer}>
            {[1, 2, 3, 4, 5].map((star) => (
              <TouchableOpacity
                key={star}
                onPress={() => setRating(star)}
                style={styles.starButton}
              >
                <Text
                  style={[styles.star, rating >= star && styles.starSelected]}
                >
                  ★
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>Review (optional):</Text>
          <TextInput
            style={styles.textInput}
            multiline
            numberOfLines={4}
            placeholder="Share your thoughts about this goose..."
            value={body}
            onChangeText={setBody}
            maxLength={500}
          />

          <View style={styles.buttonContainer}>
            <TouchableOpacity style={styles.skipButton} onPress={handleSkip}>
              <Text style={styles.skipText}>Skip Review</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.submitButton, submitting && styles.disabledButton]}
              onPress={handleSubmitReview}
              disabled={submitting}
            >
              <Text style={styles.submitText}>
                {submitting ? "Submitting..." : "Submit Review"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  scrollContent: {
    flex: 1,
  },
  header: {
    backgroundColor: "#fff",
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  backButton: {
    marginBottom: 10,
  },
  backText: {
    fontSize: 16,
    color: "#007AFF",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    textAlign: "center",
  },
  content: {
    flex: 1,
    padding: 20,
  },
  gooseInfo: {
    fontSize: 18,
    textAlign: "center",
    marginBottom: 24,
    color: "#333",
    fontWeight: "600",
  },
  pointsSection: {
    marginBottom: 28,
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    borderLeftWidth: 4,
    borderLeftColor: "#FFD700",
  },
  pointsTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#333",
    marginBottom: 16,
    textAlign: "center",
  },
  pointsBreakdown: {
    marginBottom: 16,
  },
  pointsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
  },
  pointsLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#333",
  },
  pointsDescription: {
    fontSize: 12,
    color: "#666",
    marginTop: 2,
  },
  pointsValue: {
    fontSize: 18,
    fontWeight: "700",
    color: "#FFD700",
  },
  pointsDivider: {
    height: 1,
    backgroundColor: "#e0e0e0",
  },
  totalLabel: {
    fontSize: 15,
    fontWeight: "700",
    color: "#333",
  },
  totalValue: {
    fontSize: 22,
    fontWeight: "800",
    color: "#4CAF50",
  },
  bonusAlert: {
    backgroundColor: "#FFF8E1",
    borderRadius: 8,
    padding: 12,
    borderLeftWidth: 3,
    borderLeftColor: "#FFB300",
  },
  bonusText: {
    fontSize: 13,
    color: "#8B6F47",
    fontWeight: "600",
    textAlign: "center",
  },
  label: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 10,
    color: "#333",
  },
  ratingContainer: {
    flexDirection: "row",
    justifyContent: "center",
    marginBottom: 20,
  },
  starButton: {
    padding: 5,
  },
  star: {
    fontSize: 30,
    color: "#ddd",
  },
  starSelected: {
    color: "#FFD700",
  },
  textInput: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: "#fff",
    minHeight: 100,
    textAlignVertical: "top",
    marginBottom: 20,
  },
  buttonContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 20,
    marginBottom: 40,
  },
  skipButton: {
    flex: 1,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#ddd",
    paddingVertical: 15,
    borderRadius: 8,
    marginRight: 10,
    alignItems: "center",
  },
  skipText: {
    fontSize: 16,
    color: "#666",
  },
  submitButton: {
    flex: 1,
    backgroundColor: "#4CAF50",
    paddingVertical: 15,
    borderRadius: 8,
    marginLeft: 10,
    alignItems: "center",
  },
  disabledButton: {
    backgroundColor: "#ccc",
  },
  submitText: {
    fontSize: 16,
    color: "#fff",
    fontWeight: "bold",
  },
});
