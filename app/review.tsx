import { Audio } from "expo-av";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Animated,
    Image,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { supabase } from "../lib/supabase";

// Mapping of goose themes to asset URLs
const GOOSE_THEME_ASSETS: { [key: string]: string } = {
  "Plant-Based Sushi":
    "https://ubjcrggzdzdfktsvbgww.supabase.co/storage/v1/object/public/duck-assets/15.png",
  "Sweet Tooth":
    "https://ubjcrggzdzdfktsvbgww.supabase.co/storage/v1/object/public/duck-assets/8.png",
  "Taco Chef":
    "https://ubjcrggzdzdfktsvbgww.supabase.co/storage/v1/object/public/duck-assets/6.png",
  "Pizza Party":
    "https://ubjcrggzdzdfktsvbgww.supabase.co/storage/v1/object/public/duck-assets/14.png",
  University:
    "https://ubjcrggzdzdfktsvbgww.supabase.co/storage/v1/object/public/duck-assets/tower.png",
};

const getGooseAssetUrl = (theme: string): string => {
  return (
    GOOSE_THEME_ASSETS[theme] ||
    "https://api.dicebear.com/7.x/bottts/png?seed=default&scale=80"
  );
};

export default function ReviewScreen() {
  const router = useRouter();
  const { egg } = useLocalSearchParams();
  const parsedEgg = JSON.parse(egg as string);

  const [rating, setRating] = useState(5);
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [basePoints, setBasePoints] = useState(0);
  const [totalPoints, setTotalPoints] = useState(0);
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageLoading, setImageLoading] = useState(false);

  // Hatch Animation State
  const [hasHatched, setHasHatched] = useState(false);
  const hatchAnim = useRef(new Animated.Value(0)).current;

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
        setTotalPoints(data.points); // only base points initially
      }
    } catch (err) {
      console.error("Error fetching unlock points:", err);
    }
  };

  const handleHatch = async () => {
    setHasHatched(true);
    Animated.spring(hatchAnim, {
      toValue: 1,
      friction: 4,
      useNativeDriver: true,
    }).start();

    // Haptic feedback on hatch
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    } catch (err) {
      console.error("Error with haptics:", err);
    }
  };

  const playHonk = async () => {
    try {
      const soundObject = new Audio.Sound();
      try {
        await soundObject.loadAsync(
          require("@/assets/images/New Recording.m4a"),
        );
        await soundObject.playAsync();
      } catch (error) {
        console.log("Sound file not found, using haptics fallback", error);
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      }
    } catch (err) {
      console.error("Error playing honk:", err);
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    }
  };

  const requestCameraPermissions = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        "Permission Denied",
        "Camera access is required to take a photo.",
      );
      return false;
    }
    return true;
  };

  const requestLibraryPermissions = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        "Permission Denied",
        "Photos access is required to upload an image.",
      );
      return false;
    }
    return true;
  };

  const handleTakePhoto = async () => {
    const hasPermission = await requestCameraPermissions();
    if (!hasPermission) return;

    setImageLoading(true);
    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setImageUri(result.assets[0].uri);
      }
    } catch (error) {
      console.error("Camera error:", error);
      Alert.alert("Error", "Failed to take photo");
    } finally {
      setImageLoading(false);
    }
  };

  const handlePickFromGallery = async () => {
    const hasPermission = await requestLibraryPermissions();
    if (!hasPermission) return;

    setImageLoading(true);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setImageUri(result.assets[0].uri);
      }
    } catch (error) {
      console.error("Gallery error:", error);
      Alert.alert("Error", "Failed to pick image");
    } finally {
      setImageLoading(false);
    }
  };

  const uploadImageToSupabase = async (
    uri: string,
    userId: string,
  ): Promise<string | null> => {
    try {
      const fileName = `${userId}/reviews/${parsedEgg.id}-${Date.now()}.jpg`;
      const formData = new FormData();
      formData.append("file", {
        uri,
        name: fileName,
        type: "image/jpeg",
      } as any);

      const { data, error } = await supabase.storage
        .from("review-images")
        .upload(fileName, formData, {
          contentType: "image/jpeg",
        });

      if (error) {
        console.error("Upload error:", error);
        return null;
      }

      // Get the public URL
      const {
        data: { publicUrl },
      } = supabase.storage.from("review-images").getPublicUrl(fileName);

      return publicUrl;
    } catch (err) {
      console.error("Image upload error:", err);
      return null;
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

      let imageUrl: string | null = null;
      if (imageUri) {
        imageUrl = await uploadImageToSupabase(imageUri, user.id);
        if (!imageUrl) {
          Alert.alert(
            "Warning",
            "Image upload failed, but review will be submitted without image",
          );
        }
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

      if (unlockData && imageUrl) {
        // Update the review with image URL if image was uploaded
        const { error: updateError } = await supabase
          .from("reviews")
          .update({ image_url: imageUrl })
          .eq("user_id", user.id)
          .eq("egg_id", parsedEgg.id);

        if (updateError) {
          console.error("Error updating review image:", updateError);
        }
      }

      if (unlockData) {
        const assetUrl = getGooseAssetUrl(parsedEgg.goose_theme);

        const { error: gooseError } = await supabase.from("geese").insert({
          user_id: user.id,
          egg_id: parsedEgg.id,
          unlock_id: unlockData.id,
          asset_url: assetUrl,
        });

        if (gooseError) {
          console.error("Error creating goose:", gooseError);
        }
      }

      Alert.alert(
        "Success",
        `Review submitted! You earned ${totalPoints + basePoints} points (${basePoints} base + ${basePoints} bonus).\n\nYour new goose has been added to your gallery!`,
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
    Alert.alert(
      "Review Skipped",
      `You earned ${basePoints} points from redeeming the egg.\n\nYou could have earned ${basePoints * 2} points if you left a review!`,
    );
    router.back();
  };

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          style={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Page Header */}
          <View style={styles.pageHeader}>
            <Text style={styles.pageLabel}>Almost there...</Text>
            <Text style={styles.pageTitle}>Review Your Goose</Text>
          </View>

          <View style={styles.content}>
            {/* The Hatch Interaction */}
            <View style={styles.hatchSection}>
              {!hasHatched ? (
                <TouchableOpacity
                  style={styles.eggContainer}
                  onPress={handleHatch}
                >
                  <Image
                    source={require("@/assets/images/newegg2.png")}
                    style={styles.eggImage}
                  />
                  <Text style={styles.hatchPrompt}>Tap to hatch your egg!</Text>
                </TouchableOpacity>
              ) : (
                <Animated.View
                  style={[
                    styles.gooseReveal,
                    { transform: [{ scale: hatchAnim }] },
                  ]}
                >
                  <TouchableOpacity onPress={playHonk}>
                    <Image
                      source={require("@/assets/images/newgoose2.png")}
                      style={styles.hatchedGooseImage}
                    />
                  </TouchableOpacity>
                  <Text style={styles.gooseDiscoveryText}>
                    You found the {parsedEgg.goose_theme} Goose at{" "}
                    {parsedEgg.biz_name}!
                  </Text>
                </Animated.View>
              )}
            </View>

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
                      +{basePoints} if you review
                    </Text>
                  </View>
                  <Text style={styles.pointsValue}>+{basePoints}</Text>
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

            {/* Image Section */}
            <Text style={styles.label}>Add a Photo (optional):</Text>
            <View style={styles.imageButtonContainer}>
              <TouchableOpacity
                style={[
                  styles.imageButton,
                  imageLoading && styles.disabledButton,
                ]}
                onPress={handleTakePhoto}
                disabled={imageLoading || submitting}
              >
                <Text style={styles.imageButtonText}>📷 Take Photo</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.imageButton,
                  imageLoading && styles.disabledButton,
                ]}
                onPress={handlePickFromGallery}
                disabled={imageLoading || submitting}
              >
                <Text style={styles.imageButtonText}>🖼️ Pick from Gallery</Text>
              </TouchableOpacity>
            </View>

            {imageUri && (
              <View style={styles.selectedImageContainer}>
                <Image
                  source={{ uri: imageUri }}
                  style={styles.selectedImage}
                />
                <TouchableOpacity
                  style={styles.removeImageButton}
                  onPress={() => setImageUri(null)}
                >
                  <Text style={styles.removeImageText}>✕</Text>
                </TouchableOpacity>
              </View>
            )}

            {imageLoading && (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#007AFF" />
                <Text style={styles.loadingText}>Processing image...</Text>
              </View>
            )}

            <View style={styles.buttonContainer}>
              <TouchableOpacity style={styles.skipButton} onPress={handleSkip}>
                <Text style={styles.skipText}>Skip Review</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.submitButton,
                  submitting && styles.disabledButton,
                ]}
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
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFBFF",
  },
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    flex: 1,
  },
  pageHeader: {
    paddingHorizontal: 24,
    paddingVertical: 24,
  },
  pageLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#426982",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginBottom: 4,
    fontFamily: "Poppins",
  },
  pageTitle: {
    fontSize: 36,
    fontWeight: "800",
    color: "#383A1A",
    fontFamily: "Poppins",
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  hatchSection: {
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 30,
    minHeight: 200,
  },
  eggContainer: {
    alignItems: "center",
  },
  eggEmoji: {
    fontSize: 80,
    marginBottom: 10,
  },
  eggImage: {
    width: 80,
    height: 80,
    marginBottom: 10,
    resizeMode: "contain",
  },
  hatchPrompt: {
    fontSize: 18,
    fontWeight: "700",
    color: "#007257",
    textTransform: "uppercase",
    fontFamily: "Poppins",
  },
  gooseReveal: {
    alignItems: "center",
  },
  hatchedGooseImage: {
    width: 180,
    height: 180,
    resizeMode: "contain",
    marginBottom: 15,
  },
  gooseDiscoveryText: {
    fontSize: 20,
    fontWeight: "800",
    color: "#383A1A",
    textAlign: "center",
    fontFamily: "Poppins",
  },
  pointsSection: {
    marginBottom: 28,
    backgroundColor: "#FFFBFF",
    borderRadius: 12,
    padding: 16,
    borderLeftWidth: 4,
    borderLeftColor: "#007257",
    borderWidth: 1,
    borderColor: "rgba(0, 114, 87, 0.1)",
  },
  pointsTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#383A1A",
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
    color: "#383A1A",
  },
  pointsDescription: {
    fontSize: 12,
    color: "#656743",
    marginTop: 2,
  },
  pointsValue: {
    fontSize: 18,
    fontWeight: "700",
    color: "#007257",
  },
  pointsDivider: {
    height: 1,
    backgroundColor: "rgba(0, 114, 87, 0.1)",
  },
  totalLabel: {
    fontSize: 15,
    fontWeight: "700",
    color: "#383A1A",
  },
  totalValue: {
    fontSize: 22,
    fontWeight: "800",
    color: "#007257",
  },
  bonusAlert: {
    backgroundColor: "rgba(137, 240, 203, 0.2)",
    borderRadius: 8,
    padding: 12,
    borderLeftWidth: 3,
    borderLeftColor: "#007257",
  },
  bonusText: {
    fontSize: 13,
    color: "#004533",
    fontWeight: "600",
    textAlign: "center",
  },
  label: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 10,
    color: "#383A1A",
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
    color: "#007257",
  },
  textInput: {
    borderWidth: 1,
    borderColor: "rgba(0, 114, 87, 0.2)",
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: "#FFFBFF",
    minHeight: 100,
    textAlignVertical: "top",
    marginBottom: 20,
    color: "#383A1A",
  },
  imageButtonContainer: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 20,
  },
  imageButton: {
    flex: 1,
    backgroundColor: "#007257",
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  imageButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
  selectedImageContainer: {
    position: "relative",
    marginBottom: 20,
    borderRadius: 8,
    overflow: "hidden",
    backgroundColor: "#f0f0f0",
  },
  selectedImage: {
    width: "100%",
    height: 200,
    borderRadius: 8,
  },
  removeImageButton: {
    position: "absolute",
    top: 10,
    right: 10,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  removeImageText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
  loadingContainer: {
    alignItems: "center",
    paddingVertical: 20,
    marginBottom: 20,
  },
  loadingText: {
    marginTop: 10,
    color: "#656743",
    fontSize: 14,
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
    borderColor: "rgba(0, 114, 87, 0.2)",
    paddingVertical: 15,
    borderRadius: 8,
    marginRight: 10,
    alignItems: "center",
  },
  skipText: {
    fontSize: 16,
    color: "#426982",
    fontWeight: "600",
  },
  submitButton: {
    flex: 1,
    backgroundColor: "#007257",
    paddingVertical: 15,
    borderRadius: 8,
    marginLeft: 10,
    alignItems: "center",
  },
  disabledButton: {
    backgroundColor: "rgba(0, 114, 87, 0.4)",
  },
  submitText: {
    fontSize: 16,
    color: "#fff",
    fontWeight: "bold",
  },
});
