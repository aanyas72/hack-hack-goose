import { MaterialIcons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import React, { useCallback, useState } from "react";
import {
  FlatList,
  Image,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { supabase } from "../../lib/supabase";

interface ClaimedReward {
  id: string;
  title: string;
  location: string;
  expiresIn?: string;
  icon: string;
  color: string;
  textColor: string;
}

interface ShopCard {
  id: string;
  name: string;
  points: number;
  description: string;
  image: string;
  badge: string;
  color: string;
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

const SHOP_CARDS: ShopCard[] = [
  {
    id: "1",
    name: "The Donut Hole",
    points: 50,
    description:
      "Sweeten your morning with our hand-crafted, small-batch artisan donuts.",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuA7PEgRf8qNicn8yawvtNj5UeGqeBr82_KfmQAo0bieaW6TXeHF-A3EC_04b6Ll03gZ18dBJePn6eau6SmM5zjQikxbaODPhzuWkmueOLrIJa720xv9TtOY3hSM5nJweF8DKP0t2CaX_zw5VZ3hc-mfSh6wZN9J0AeyvhQG-KmZCZAgQcJsl06LxlBNXI8JlDiXV6wRjNW_NbVNsSzwHURhS5IBMjIJw2FSPD8FkvLs_3mL-OJ5Mooa283-Sx2zwgfq7GwUJ-l9Nco",
    badge: "Local Favorite",
    color: "#8F535A",
  },
  {
    id: "2",
    name: "Main Street Books",
    points: 75,
    description:
      "Discover your next favorite story in our cozy downtown literary sanctuary.",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuAnJIqGG0_Amnnzi3FMRZeakODdCZtvn848SE5a7CQeZEBJ1L6-DiM2kZrD4VnCKDwPpNr0sapcQrcQURIp-SQ5I2Lbnn2jTKz64Q5MXs0zosDfEAUs9ngRjr5a1_kAkz0r6JufEEpgtqKXTsxdgUyUN7tDgqv1FRiHXqe2gaByGrvkJk4iGqucZ89NNnNZLz6e2qT_J6mdQrm_TIy0UrQVC3XSDIjjGCLVvdCU4wbYLm-1xduSQRA8s9mEF7wcTTro9GxatAa_PBE",
    badge: "Curated Picks",
    color: "#8F535A",
  },
  {
    id: "3",
    name: "Perk Central",
    points: 100,
    description:
      "A neighborhood staple known for its house-roasted beans and artisanal pour-overs.",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuBCBy6RySPMETh_vrb4JvllilVWuq4EoDJ3Mhap8TGPqZ2K4QfQn7onoq0fApnInd9RdbQ3V2PU8sfaiTOSXihsxA7YFgLFkMBONZnwHYTzu6ZHb3ieyCQmJTQSBOHKWm0QYTvKnf_UKig4_CboaGWevmSlSq3xMCQKmWsPWfxeqyHhZTVbqg9iPWVExvvzD5_gsIj38ZpLwPu7gZO7Y4NrWDS8azerkcJP3o7Idz6iE60OVNldxXBt-7o0pOP3Nd4fJg-bKeJJKZ8",
    badge: "Coffee Culture",
    color: "#8F535A",
  },
];

export default function RewardsScreen() {
  const [eggUnlockCount, setEggUnlockCount] = useState(0);

  useFocusEffect(
    useCallback(() => {
      fetchEggCount();
    }, []),
  );

  const fetchEggCount = async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) return;

      // Fetch egg unlock count
      const { count: eggCount } = await supabase
        .from("egg_unlocks")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id);

      setEggUnlockCount(eggCount || 0);
    } catch (err) {
      console.error("Error fetching egg count:", err);
    }
  };

  const ClaimedRewardCard = ({ item }: { item: ClaimedReward }) => {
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
        <Pressable style={styles.redeemButton}>
          <Text style={styles.redeemButtonText}>Redeem</Text>
        </Pressable>
      </View>
    );
  };

  const ShopCardComponent = ({ item }: { item: ShopCard }) => {
    return (
      <Pressable style={styles.shopCard}>
        <View style={styles.shopCardImageContainer}>
          <Image source={{ uri: item.image }} style={styles.shopCardImage} />
          <View style={styles.shopBadge}>
            <Text style={styles.shopBadgeText}>{item.badge}</Text>
          </View>
        </View>

        <View style={styles.shopCardContent}>
          <View style={styles.shopCardHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.shopCardName}>{item.name}</Text>
            </View>
            <Text style={[styles.shopCardPoints, { color: item.color }]}>
              {item.points} Points
            </Text>
          </View>

          <Text style={styles.shopCardDescription}>{item.description}</Text>

          <View style={styles.shopCardActions}>
            <Pressable style={styles.reviewButton}>
              <MaterialIcons name="edit-note" size={14} color="#FFFFFF" />
              <Text style={styles.reviewButtonText}>See Reviews</Text>
            </Pressable>
            <Pressable style={styles.questButton}>
              <MaterialIcons name="explore" size={14} color="#295169" />
              <Text style={styles.questButtonText}>Go on Chase</Text>
            </Pressable>
          </View>
        </View>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerAvatar}>
            <Image
              source={require("@/assets/images/logo.png")}
              style={styles.avatarImage}
            />
          </View>
          <View style={styles.eggCounter}>
            <MaterialIcons name="egg" size={16} color="#008B5E" />
            <Text style={styles.eggCountText}>{eggUnlockCount} Eggs</Text>
          </View>
        </View>

        {/* Claimed Rewards Section */}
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

        {/* Goose Chases Section */}
        <View style={styles.shopSection}>
          <View style={styles.shopHeader}>
            <View>
              <Text style={styles.shopTitle}>Goose Chases</Text>
              <Text style={styles.shopSubtitle}>
                Embark on goose chases near you!
              </Text>
            </View>
          </View>

          <FlatList
            data={SHOP_CARDS}
            renderItem={({ item }) => <ShopCardComponent item={item} />}
            keyExtractor={(item) => item.id}
            scrollEnabled={false}
            contentContainerStyle={styles.shopCardsList}
          />
        </View>

        {/* Spacing for bottom nav */}
        <View style={{ height: 120 }} />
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
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "rgba(255, 251, 255, 0.7)",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0, 0, 0, 0.05)",
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#007257",
    letterSpacing: -0.5,
  },
  headerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#89F0CB",
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "rgba(0, 114, 87, 0.2)",
  },
  avatarImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  eggCounter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: "rgba(137, 240, 203, 0.2)",
    borderRadius: 12,
  },
  eggCountText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#008B5E",
  },
  claimedSection: {
    paddingHorizontal: 24,
    paddingVertical: 24,
    gap: 16,
  },
  claimedHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 12,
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
  shopSection: {
    paddingHorizontal: 24,
    paddingVertical: 24,
  },
  shopHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 24,
  },
  shopTitle: {
    fontSize: 28,
    fontWeight: "800",
    color: "#007257",
    marginBottom: 4,
  },
  shopSubtitle: {
    fontSize: 13,
    fontWeight: "500",
    color: "#656743",
  },
  shopCardsList: {
    gap: 24,
  },
  shopCard: {
    backgroundColor: "#FCFCCB",
    borderRadius: 12,
    overflow: "hidden",
  },
  shopCardImageContainer: {
    position: "relative",
    height: 192,
    overflow: "hidden",
  },
  shopCardImage: {
    width: "100%",
    height: "100%",
  },
  shopBadge: {
    position: "absolute",
    top: 12,
    left: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: "rgba(255, 255, 255, 0.9)",
    borderRadius: 12,
  },
  shopBadgeText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#007257",
  },
  shopCardContent: {
    padding: 20,
  },
  shopCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 12,
    marginBottom: 8,
  },
  shopCardName: {
    fontSize: 20,
    fontWeight: "700",
    color: "#383A1A",
  },
  shopCardPoints: {
    fontSize: 13,
    fontWeight: "700",
  },
  shopCardDescription: {
    fontSize: 13,
    color: "#656743",
    lineHeight: 18,
    marginBottom: 16,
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
    gap: 6,
    paddingVertical: 12,
    paddingHorizontal: 12,
    backgroundColor: "#007257",
    borderRadius: 20,
  },
  reviewButtonText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  questButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    paddingHorizontal: 12,
    backgroundColor: "#B8DFFD",
    borderRadius: 20,
  },
  questButtonText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#295169",
  },
});




