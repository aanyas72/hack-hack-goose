import { supabase } from "@/lib/supabase";
import { MaterialIcons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

const MEDAL_COLORS = {
  gold: "#FCD34D",
  silver: "#E5E7EB",
  bronze: "#FDBA74",
};

// Helper to get initials from name
const getInitials = (name: string) => {
  return name
    .split(" ")
    .map((word) => word[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
};

// Color palette for avatars
const AVATAR_COLORS = [
  "#E879F9",
  "#00D9FF",
  "#FF6B9D",
  "#FFA500",
  "#6366F1",
  "#10B981",
  "#F59E0B",
];

const getAvatarColor = (username: string) => {
  const hash = username
    .split("")
    .reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
};

interface LeaderboardItem {
  id: string;
  rank: number | null;
  username: string;
  eggs: number;
  pet: string;
  petColor: string;
  medal?: string;
  isCurrentUser?: boolean;
}

const PET_NAMES = [
  "Runner Duck",
  "Scout Duck",
  "Quacker",
  "Flash Goose",
  "Speed Duck",
  "Speedy",
  "Quick Duck",
];
const PET_COLORS = ["#007257", "#426982", "#8f535a", "#F59E0B"];

// Generate consistent pet and color for a user based on their ID
const generatePetForUser = (userId: string) => {
  const hash = userId
    .split("")
    .reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const petName = PET_NAMES[hash % PET_NAMES.length];
  const petColor = PET_COLORS[hash % PET_COLORS.length];
  return { pet: petName, petColor };
};

export default function LeaderboardScreen() {
  const [activeTab, setActiveTab] = useState<"friends" | "city">("friends");
  const [friendsData, setFriendsData] = useState<LeaderboardItem[]>([]);
  const [cityData, setCityData] = useState<LeaderboardItem[]>([]);
  const [currentUser, setCurrentUser] = useState<LeaderboardItem | null>(null);
  const [loading, setLoading] = useState(false);
  const [currentUserRewards, setCurrentUserRewards] = useState(0);
  const [eggUnlockCount, setEggUnlockCount] = useState(0);

  const fetchLeaderboardData = async () => {
    try {
      setLoading(true);

      // Get current user
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        console.log("No authenticated user");
        return;
      }

      // Fetch global (city-level) leaderboard
      const { data: globalLeaderboard, error: globalError } = await supabase
        .from("leaderboard")
        .select("id, user_id, rank, total_points")
        .order("rank", { ascending: true })
        .limit(7);

      if (globalError) throw globalError;

      // Fetch user details for each leaderboard entry
      let processedLeaderboard: LeaderboardItem[] = [];
      if (globalLeaderboard) {
        const userIds = globalLeaderboard.map((entry) => entry.user_id);
        const { data: users, error: usersError } = await supabase
          .from("users")
          .select("id, username")
          .in("id", userIds);

        if (usersError) throw usersError;

        processedLeaderboard = globalLeaderboard.map((entry) => {
          const userData = users?.find((u) => u.id === entry.user_id);
          const { pet, petColor } = generatePetForUser(entry.user_id);
          const medal =
            entry.rank === 1
              ? "gold"
              : entry.rank === 2
                ? "silver"
                : entry.rank === 3
                  ? "bronze"
                  : undefined;

          return {
            id: entry.id || entry.user_id,
            rank: entry.rank,
            username: userData?.username || "Unknown User",
            eggs: entry.total_points || 0,
            pet,
            petColor,
            medal,
            isCurrentUser: entry.user_id === user.id,
          };
        });
      }

      // Fetch current user data (for reward progress)
      const { data: currentUserData } = await supabase
        .from("users")
        .select("total_points")
        .eq("id", user.id)
        .single();

      if (currentUserData) {
        setCurrentUserRewards(currentUserData.total_points || 0);
      }

      // Fetch egg unlock count
      const { count: eggCount } = await supabase
        .from("egg_unlocks")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id);

      setEggUnlockCount(eggCount || 0);

      // For now, use global leaderboard for both friends and city tabs
      // TODO: Implement friends-only leaderboard based on friendships table
      setFriendsData(processedLeaderboard);
      setCityData(processedLeaderboard);

      // Find and set current user
      const currUser = processedLeaderboard.find((item) => item.isCurrentUser);
      if (currUser) {
        setCurrentUser(currUser);
      }
    } catch (error) {
      console.error("Error fetching leaderboard:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaderboardData();
  }, []);

  const leaderboardData = activeTab === "friends" ? friendsData : cityData;
  const rewardTarget = 1000;
  const rewardProgress = (currentUserRewards / rewardTarget) * 100;

  const PodiumCard = ({
    item,
    size,
  }: {
    item: LeaderboardItem;
    size: "large" | "medium" | "small";
  }) => {
    const sizeStyles = {
      large: { avatarSize: 96, fontSize: 40, height: 160 },
      medium: { avatarSize: 80, fontSize: 32, height: 120 },
      small: { avatarSize: 64, fontSize: 24, height: 80 },
    };

    const currentSize = sizeStyles[size];
    const medalColor = item.medal
      ? MEDAL_COLORS[item.medal as keyof typeof MEDAL_COLORS]
      : "#F3F4F6";
    const avatarBgColor = getAvatarColor(item.username);
    const initials = getInitials(item.username);

    return (
      <View style={styles.podiumCard}>
        <View style={styles.avatarContainer}>
          <View
            style={{
              width: currentSize.avatarSize,
              height: currentSize.avatarSize,
              borderRadius: currentSize.avatarSize / 2,
              borderWidth: 4,
              borderColor: medalColor,
              backgroundColor: avatarBgColor,
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <Text
              style={{
                fontSize: currentSize.fontSize,
                fontWeight: "700",
                color: "#FFFFFF",
              }}
            >
              {initials}
            </Text>
          </View>
          {item.medal && (
            <View style={[styles.medalBadge, { backgroundColor: medalColor }]}>
              <Text style={styles.medalText}>
                {item.medal === "gold" && "1st"}
                {item.medal === "silver" && "2nd"}
                {item.medal === "bronze" && "3rd"}
              </Text>
            </View>
          )}
        </View>

        <View
          style={[
            styles.podiumContent,
            { height: currentSize.height },
            size === "large" && styles.podiumContentLarge,
          ]}
        >
          <Text
            style={[
              styles.podiumUsername,
              size === "large" && styles.podiumUsernameLarge,
            ]}
            numberOfLines={1}
          >
            {item.username}
          </Text>
          <Text
            style={[
              styles.podiumScore,
              size === "large" && styles.podiumScoreLarge,
            ]}
          >
            {item.eggs}
          </Text>
          {size === "large" && (
            <MaterialIcons
              name="workspace-premium"
              size={24}
              color="#F59E0B"
              style={styles.premiumIcon}
            />
          )}
        </View>
      </View>
    );
  };

  const LeaderboardItemComponent = ({ item }: { item: LeaderboardItem }) => {
    const avatarBgColor = getAvatarColor(item.username);
    const initials = getInitials(item.username);

    return (
      <Pressable
        style={[
          styles.leaderboardItem,
          item.isCurrentUser && styles.leaderboardItemHighlight,
        ]}
      >
        <View style={styles.leaderboardItemContent}>
          <Text
            style={[
              styles.rankText,
              item.isCurrentUser && styles.rankTextCurrent,
            ]}
          >
            {item.rank}
          </Text>
          <View
            style={[
              styles.leaderboardAvatar,
              { backgroundColor: avatarBgColor },
            ]}
          >
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text
              style={[
                styles.leaderboardUsername,
                item.isCurrentUser && styles.leaderboardUsernameCurrent,
              ]}
            >
              {item.username}
            </Text>
            <View style={styles.petBadge}>
              <MaterialIcons name="pets" size={12} color={item.petColor} />
              <Text style={[styles.petText, { color: item.petColor }]}>
                {item.pet}
              </Text>
            </View>
          </View>
          {item.isCurrentUser ? (
            <View style={styles.currentUserScore}>
              <Text style={styles.scoreText}>{item.eggs}</Text>
              <Text style={styles.currentRankLabel}>Current Rank</Text>
            </View>
          ) : (
            <Text style={styles.scoreText}>{item.eggs}</Text>
          )}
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

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#007257" />
            <Text style={styles.loadingText}>Loading leaderboard...</Text>
          </View>
        ) : (
          <>
            {/* Title & Toggle Buttons */}
            <View style={styles.titleSection}>
              <Text style={styles.pageTitle}>Top Chasers</Text>
              <View style={styles.toggleContainer}>
                <Pressable
                  style={[
                    styles.toggleButton,
                    activeTab === "friends" && styles.toggleButtonActive,
                  ]}
                  onPress={() => setActiveTab("friends")}
                >
                  <Text
                    style={[
                      styles.toggleButtonText,
                      activeTab === "friends" && styles.toggleButtonTextActive,
                    ]}
                  >
                    Friends
                  </Text>
                </Pressable>
                <Pressable
                  style={[
                    styles.toggleButton,
                    activeTab === "city" && styles.toggleButtonActive,
                  ]}
                  onPress={() => setActiveTab("city")}
                >
                  <Text
                    style={[
                      styles.toggleButtonText,
                      activeTab === "city" && styles.toggleButtonTextActive,
                    ]}
                  >
                    City
                  </Text>
                </Pressable>
              </View>
            </View>

            {/* Podium */}
            {leaderboardData.length >= 3 && (
              <View style={styles.podiumSection}>
                <View style={styles.podiumContainer}>
                  <PodiumCard item={leaderboardData[1]} size="medium" />
                  <PodiumCard item={leaderboardData[0]} size="large" />
                  <PodiumCard item={leaderboardData[2]} size="small" />
                </View>
              </View>
            )}

            {/* Leaderboard List */}
            {leaderboardData.length > 0 && (
              <View style={styles.listSection}>
                <FlatList
                  data={leaderboardData}
                  renderItem={({ item }) => (
                    <LeaderboardItemComponent item={item} />
                  )}
                  keyExtractor={(item) => item.id}
                  scrollEnabled={false}
                />
              </View>
            )}

            {leaderboardData.length === 0 && (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>
                  No leaderboard data available
                </Text>
              </View>
            )}

            {/* Reward Progress Card */}
            <View style={styles.rewardCard}>
              <View style={styles.rewardHeader}>
                <View>
                  <Text style={styles.rewardTitle}>Almost there!</Text>
                  <Text style={styles.rewardSubtitle}>
                    Earn a $10 local gift card at 1,000 points
                  </Text>
                </View>
                <Text style={styles.rewardPercentage}>
                  {Math.round(rewardProgress)}%
                </Text>
              </View>

              <View style={styles.progressBarContainer}>
                <View
                  style={[styles.progressBar, { width: `${rewardProgress}%` }]}
                />
              </View>

              <View style={styles.progressLabels}>
                <Text style={styles.progressLabel}>0 PTS</Text>
                <Text style={styles.progressLabel}>1,000 PTS</Text>
              </View>
            </View>

            {/* Spacing for bottom nav */}
            <View style={{ height: 120 }} />
          </>
        )}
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
  titleSection: {
    paddingHorizontal: 24,
    paddingVertical: 24,
    gap: 16,
  },
  pageTitle: {
    fontSize: 36,
    fontWeight: "800",
    color: "#383A1A",
  },
  toggleContainer: {
    flexDirection: "row",
    backgroundColor: "#FCFCCB",
    borderRadius: 20,
    padding: 4,
    gap: 8,
  },
  toggleButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 16,
    alignItems: "center",
  },
  toggleButtonActive: {
    backgroundColor: "#007257",
  },
  toggleButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#9B9B7D",
  },
  toggleButtonTextActive: {
    color: "#FFFFFF",
  },
  podiumSection: {
    paddingHorizontal: 24,
    marginBottom: 32,
  },
  podiumContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "center",
    gap: 16,
    minHeight: 280,
  },
  podiumCard: {
    flex: 1,
    alignItems: "center",
  },
  avatarContainer: {
    position: "relative",
    marginBottom: 12,
  },
  medalBadge: {
    position: "absolute",
    bottom: -8,
    right: -8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: "#FCD34D",
  },
  medalText: {
    fontSize: 8,
    fontWeight: "700",
    color: "#383A1A",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  podiumContent: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F6F7C2",
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingVertical: 12,
  },
  podiumContentLarge: {
    backgroundColor: "#89F0CB",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
  podiumUsername: {
    fontSize: 12,
    fontWeight: "600",
    color: "#383A1A",
    textAlign: "center",
    marginBottom: 4,
  },
  podiumUsernameLarge: {
    fontSize: 14,
  },
  podiumScore: {
    fontSize: 16,
    fontWeight: "800",
    color: "#007257",
  },
  podiumScoreLarge: {
    fontSize: 24,
  },
  premiumIcon: {
    marginTop: 8,
  },
  listSection: {
    paddingHorizontal: 24,
    gap: 12,
    marginBottom: 24,
  },
  leaderboardItem: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#F3F4F6",
  },
  leaderboardItemHighlight: {
    backgroundColor: "#E8F8FF",
    borderColor: "#B8DFFD",
    borderWidth: 2,
  },
  leaderboardItemContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  rankText: {
    width: 24,
    textAlign: "center",
    fontSize: 14,
    fontWeight: "600",
    color: "#9B9B7D",
  },
  rankTextCurrent: {
    fontSize: 16,
    fontWeight: "800",
    color: "#007257",
    fontStyle: "italic",
  },
  leaderboardAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  leaderboardUsername: {
    fontSize: 14,
    fontWeight: "600",
    color: "#383A1A",
    marginBottom: 4,
  },
  leaderboardUsernameCurrent: {
    fontWeight: "800",
  },
  petBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  petText: {
    fontSize: 10,
    fontWeight: "600",
    textTransform: "uppercase",
  },
  scoreText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#426982",
  },
  currentUserScore: {
    alignItems: "flex-end",
  },
  currentRankLabel: {
    fontSize: 8,
    fontWeight: "700",
    color: "#9B9B7D",
    textTransform: "uppercase",
    marginTop: 2,
    letterSpacing: 0.5,
  },
  rewardCard: {
    marginHorizontal: 24,
    marginBottom: 24,
    padding: 24,
    backgroundColor: "rgba(143, 83, 90, 0.1)",
    borderRadius: 16,
  },
  rewardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  rewardTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#8F535A",
    marginBottom: 4,
  },
  rewardSubtitle: {
    fontSize: 12,
    fontWeight: "500",
    color: "#653037",
  },
  rewardPercentage: {
    fontSize: 24,
    fontWeight: "900",
    color: "#8F535A",
  },
  progressBarContainer: {
    width: "100%",
    height: 16,
    backgroundColor: "#FFFFFF",
    borderRadius: 8,
    padding: 2,
    marginBottom: 12,
    overflow: "hidden",
  },
  progressBar: {
    height: "100%",
    backgroundColor: "#8F535A",
    borderRadius: 8,
  },
  progressLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  progressLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: "#9B9B7D",
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 14,
    fontWeight: "600",
    color: "#9B9B7D",
  },
  emptyContainer: {
    paddingVertical: 60,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#9B9B7D",
  },
});
