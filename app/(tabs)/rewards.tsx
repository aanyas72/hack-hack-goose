import { HeaderNav } from "@/components/header-nav";
import { MaterialIcons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { supabase } from "../../lib/supabase";

interface ShopCard {
  id: string;
  displayName: string;
  points: number;
  description: string;
  asset_url: string;
  badge: string;
  color: string;
}

interface ClaimedReward {
  id: string;
  title: string;
  location: string;
  expiresIn?: string;
  icon: string;
  color: string;
  textColor: string;
}

const CLAIMED_REWARDS: ClaimedReward[] = [
  {
    id: "1",
    title: "Free Latte",
    location: "Coffee Coop • Exp: 3 days",
    icon: "coffee",
    color: "#B8DFFD",
    textColor: "#295169",
  },
  {
    id: "2",
    title: "$10 Credit",
    location: "Main Street Books",
    icon: "book",
    color: "#FEB2B9",
    textColor: "#653037",
  },
];

export default function RewardsScreen() {
  const [shopCards, setShopCards] = useState<ShopCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [eggUnlockCount, setEggUnlockCount] = useState(0);
  const [redeemedRewards, setRedeemedRewards] = useState<Set<string>>(
    new Set(),
  );

  useEffect(() => {
    fetchChases();
    fetchEggUnlockCount();
  }, []);

  const fetchEggUnlockCount = async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      const { count: eggCount } = await supabase
        .from("egg_unlocks")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id);
      setEggUnlockCount(eggCount || 0);
    } catch (err) {
      console.error("Error fetching egg unlock count:", err);
    }
  };

  const ClaimedRewardCard = ({ item }: { item: ClaimedReward }) => {
    const isRedeemed = redeemedRewards.has(item.id);

    const handleRedeemPress = () => {
      setRedeemedRewards((prev) => new Set([...prev, item.id]));
      Alert.alert(
        "Success!",
        "This reward has been added to your Apple Wallet!",
      );
    };

    return (
      <View style={[styles.claimedRewardCard, { backgroundColor: item.color }]}>
        <View style={styles.claimedRewardIcon}>
          <MaterialIcons
            name={item.icon as any}
            size={28}
            color={item.textColor}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.claimedRewardTitle, { color: item.textColor }]}>
            {item.title}
          </Text>
          <Text
            style={[
              styles.claimedRewardLocation,
              { color: item.textColor, opacity: 0.8 },
            ]}
          >
            {item.location}
          </Text>
        </View>
        <Pressable
          style={[
            styles.redeemButton,
            isRedeemed && styles.redeemedButton,
          ]}
          onPress={handleRedeemPress}
          disabled={isRedeemed}
        >
          <Text
            style={[
              styles.redeemButtonText,
              isRedeemed && styles.redeemedButtonText,
            ]}
          >
            {isRedeemed ? "✓ Added" : "Redeem"}
          </Text>
        </Pressable>
      </View>
    );
  };

  const fetchChases = async () => {
    try {
      const { data, error } = await supabase
        .from("businesses")
        .select("*")
        .not("asset_url", "is", null);

      if (error) throw error;

      if (data) {
        const formattedData = data.map((business) => ({
          ...business,
          displayName: business.name || "Unknown Business",
          points: business.points || 50,
          badge: "Local Favorite",
          color: "#8F535A",
        }));
        setShopCards(formattedData);
      }
    } catch (err) {
      console.error("Error fetching businesses:", err);
      Alert.alert("Database Error", "Could not load the Goose Chases.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoOnChase = (shopName: string) => {
    const query = encodeURIComponent(shopName);
    const url = `https://www.google.com/maps/search/${query}+Austin+TX`;

    Linking.openURL(url).catch((err) => {
      console.error("An error occurred", err);
      Alert.alert("Error", "Could not open maps application.");
    });
  };

  const ShopCardComponent = ({ item }: { item: ShopCard }) => (
    <View style={styles.shopCard}>
      <View style={styles.shopCardImageContainer}>
        <Image
          source={{
            uri:
              item.asset_url ||
              "https://api.dicebear.com/7.x/bottts/svg?seed=" + item.id,
          }}
          style={styles.shopCardImage}
        />
        <View style={styles.shopBadge}>
          <Text style={styles.shopBadgeText}>{item.badge}</Text>
        </View>
      </View>

      <View style={styles.shopCardContent}>
        <View style={styles.shopCardHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.shopCardName}>{item.displayName}</Text>
          </View>
          <Text style={[styles.shopCardPoints, { color: item.color }]}>
            {item.points} Points
          </Text>
        </View>

        <Text style={styles.shopCardDescription} numberOfLines={2}>
          {item.description}
        </Text>

        <View style={styles.shopCardActions}>
          <Pressable
            style={styles.reviewButton}
            onPress={() => Alert.alert("Reviews", "Review system coming soon!")}
          >
            <MaterialIcons name="edit-note" size={16} color="#FFFFFF" />
            <Text style={styles.reviewButtonText}>See Reviews</Text>
          </Pressable>

          <Pressable
            style={styles.questButton}
            onPress={() => handleGoOnChase(item.displayName)}
          >
            <MaterialIcons name="explore" size={16} color="#295169" />
            <Text style={styles.questButtonText}>Go on Chase</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <HeaderNav eggCount={eggUnlockCount} />
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.claimedSection}>
          <View style={styles.claimedHeader}>
            <View>
              <Text style={styles.claimedTitle}>Rewards</Text>
              <Text style={styles.claimedSubtitle}>
                Use these before they expire!
              </Text>
            </View>
            <Pressable>
              <Text style={styles.viewHistoryLink}>View History</Text>
            </Pressable>
          </View>
          <View style={styles.claimedRewardsGrid}>
            {CLAIMED_REWARDS.map((reward) => (
              <ClaimedRewardCard key={reward.id} item={reward} />
            ))}
          </View>
        </View>

        <View style={styles.shopSection}>
          <Text style={styles.shopTitle}>Goose Chases</Text>
          <Text style={styles.shopSubtitle}>
            Embark on goose chases near you!
          </Text>

          {loading ? (
            <ActivityIndicator
              size="large"
              color="#007257"
              style={{ marginTop: 50 }}
            />
          ) : (
            <FlatList
              data={shopCards}
              renderItem={({ item }) => <ShopCardComponent item={item} />}
              keyExtractor={(item) => item.id}
              scrollEnabled={false}
              contentContainerStyle={styles.shopCardsList}
            />
          )}
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFBFF",
  },
  scrollView: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 20,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0, 0, 0, 0.05)",
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "900",
    color: "#007257",
    letterSpacing: -0.5,
  },
  eggCounter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: "rgba(137, 240, 203, 0.3)",
    borderRadius: 20,
  },
  eggCountText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#008B5E",
  },
  claimedSection: {
    paddingHorizontal: 24,
    paddingTop: 24,
  },
  claimedHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  claimedTitle: {
    fontSize: 28,
    fontWeight: "800",
    color: "#007257",
    marginBottom: 4,
  },
  claimedSubtitle: {
    fontSize: 13,
    fontWeight: "500",
    color: "#656743",
  },
  viewHistoryLink: {
    fontSize: 12,
    fontWeight: "700",
    color: "#007257",
  },
  claimedRewardsGrid: {
    gap: 12,
  },
  claimedRewardCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 12,
    overflow: "hidden",
  },
  claimedRewardIcon: {
    width: 56,
    height: 56,
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  claimedRewardTitle: {
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 2,
  },
  claimedRewardLocation: {
    fontSize: 12,
    fontWeight: "500",
  },
  redeemButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 2,
  },
  redeemButtonText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#383A1A",
  },
  redeemedButton: {
    backgroundColor: "#E8F5E9",
    borderColor: "#4CAF50",
    borderWidth: 1,
  },
  redeemedButtonText: {
    color: "#2E7D32",
  },
  shopSection: {
    paddingHorizontal: 24,
    paddingTop: 24,
  },
  shopTitle: {
    fontSize: 32,
    fontWeight: "800",
    color: "#007257",
  },
  shopSubtitle: {
    fontSize: 14,
    color: "#656743",
    marginTop: 4,
    marginBottom: 24,
  },
  shopCardsList: {
    gap: 20,
  },
  shopCard: {
    backgroundColor: "#FCFCCB",
    borderRadius: 16,
    overflow: "hidden",
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  shopCardImageContainer: {
    height: 200,
  },
  shopCardImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  shopBadge: {
    position: "absolute",
    top: 12,
    left: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    borderRadius: 12,
  },
  shopBadgeText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#007257",
    textTransform: "uppercase",
  },
  shopCardContent: {
    padding: 20,
  },
  shopCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  shopCardName: {
    fontSize: 22,
    fontWeight: "800",
    color: "#1A1A1A",
  },
  shopCardPoints: {
    fontSize: 14,
    fontWeight: "700",
  },
  shopCardDescription: {
    fontSize: 14,
    color: "#4A4A4A",
    lineHeight: 20,
    marginBottom: 20,
  },
  shopCardActions: {
    flexDirection: "row",
    gap: 12,
  },
  reviewButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    backgroundColor: "#007257",
    borderRadius: 12,
  },
  reviewButtonText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  questButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    backgroundColor: "#B8DFFD",
    borderRadius: 12,
  },
  questButtonText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#295169",
  },
});
