import { HeaderNav } from "@/components/header-nav";
import { MaterialIcons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { supabase } from "../../lib/supabase";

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

const MAJOR_US_CITIES = [
  "Los Angeles",
  "Chicago",
  "Houston",
  "Phoenix",
  "Philadelphia",
  "San Antonio",
  "San Diego",
  "Dallas",
  "San Jose",
  "Austin",
  "Jacksonville",
  "Seattle",
  "Denver",
  "Boston",
  "Portland",
  "Miami",
  "Atlanta",
  "Las Vegas",
  "Minneapolis",
];

interface LeaderboardItem {
  id: string;
  rank: number | null;
  username: string;
  eggs: number;
  medal?: string;
  isCurrentUser?: boolean;
}

export default function LeaderboardScreen() {
  const [activeTab, setActiveTab] = useState<"friends" | "city">("friends");
  const [selectedCity, setSelectedCity] = useState<string | null>("Austin");
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const [friendsData, setFriendsData] = useState<LeaderboardItem[]>([]);
  const [cityData, setCityData] = useState<LeaderboardItem[]>([]);
  const [currentUser, setCurrentUser] = useState<LeaderboardItem | null>(null);
  const [loading, setLoading] = useState(false);
  const [currentUserRewards, setCurrentUserRewards] = useState(0);
  const [eggUnlockCount, setEggUnlockCount] = useState(0);

  // Refetch data whenever the tab or the selected city changes
  useEffect(() => {
    fetchLeaderboardData();
  }, [activeTab, selectedCity]);

  // Fetch Egg Count separately
  useEffect(() => {
    const fetchEggCount = async () => {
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
        console.error("Error fetching egg count:", err);
      }
    };
    fetchEggCount();
  }, []);

  const fetchLeaderboardData = async () => {
    try {
      setLoading(true);

      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      let query;

      if (activeTab === "friends") {
        // 1. Get all accepted friendships where the user is either user_a or user_b
        const { data: friendships, error: friendErr } = await supabase
          .from("friendships")
          .select("user_id_a, user_id_b")
          .eq("status", "accepted")
          .or(`user_id_a.eq.${user.id},user_id_b.eq.${user.id}`);

        if (friendErr) throw friendErr;

        // 2. Extract friend IDs and add our own user ID to the list
        const friendIds = new Set([user.id]);
        if (friendships) {
          friendships.forEach((f) => {
            friendIds.add(f.user_id_a === user.id ? f.user_id_b : f.user_id_a);
          });
        }

        // 3. Query the users table for ONLY this group
        query = supabase
          .from("users")
          .select("id, username, total_points, city")
          .in("id", Array.from(friendIds))
          .order("total_points", { ascending: false })
          .limit(7);
      } else {
        // City Tab Logic
        query = supabase
          .from("users")
          .select("id, username, total_points, city")
          .order("total_points", { ascending: false })
          .limit(7);

        // Apply the city filter
        if (selectedCity) {
          query = query.eq("city", selectedCity);
        }
      }

      // Execute whatever query was built above
      const { data: topUsers, error: usersError } = await query;
      if (usersError) throw usersError;

      // Process and assign ranks based on list order
      let processedLeaderboard: LeaderboardItem[] = [];
      if (topUsers) {
        processedLeaderboard = topUsers.map((userData, index) => {
          const rank = index + 1; // 0th item is 1st place
          const medal =
            rank === 1
              ? "gold"
              : rank === 2
                ? "silver"
                : rank === 3
                  ? "bronze"
                  : undefined;

          return {
            id: userData.id,
            rank: rank,
            username: userData.username || "Unknown User",
            eggs: userData.total_points || 0,
            medal,
            isCurrentUser: userData.id === user.id,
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

      // Route data to the correct state
      if (activeTab === "friends") {
        setFriendsData(processedLeaderboard);
      } else {
        setCityData(processedLeaderboard);
      }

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
      <HeaderNav eggCount={eggUnlockCount} />
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        {/* Title & Tabs */}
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

          {/* Dynamic City Filter Dropdown */}
          {activeTab === "city" && (
            <View style={styles.filterRow}>
              <Pressable
                style={styles.filterButton}
                onPress={() => setDropdownOpen(!dropdownOpen)}
              >
                <MaterialIcons name="filter-list" size={18} color="#007257" />
                <Text style={styles.filterButtonText}>
                  {selectedCity || "Select City"}
                </Text>
                <MaterialIcons
                  name={
                    dropdownOpen ? "keyboard-arrow-up" : "keyboard-arrow-down"
                  }
                  size={18}
                  color="#007257"
                />
              </Pressable>

              {/* Dropdown Menu */}
              {dropdownOpen && (
                <ScrollView style={styles.dropdownMenu} scrollEnabled={true}>
                  {MAJOR_US_CITIES.map((city) => (
                    <Pressable
                      key={city}
                      style={[
                        styles.dropdownItem,
                        selectedCity === city && styles.dropdownItemSelected,
                      ]}
                      onPress={() => {
                        setSelectedCity(city);
                        setDropdownOpen(false);
                      }}
                    >
                      <Text
                        style={[
                          styles.dropdownItemText,
                          selectedCity === city &&
                            styles.dropdownItemTextSelected,
                        ]}
                      >
                        {city}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              )}
            </View>
          )}
        </View>

        {/* Content */}
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#007257" />
            <Text style={styles.loadingText}>Loading leaderboard...</Text>
          </View>
        ) : (
          <>
            {leaderboardData.length > 0 && (
              <View style={styles.podiumSection}>
                <View style={styles.podiumContainer}>
                  {/* If 2nd place exists, show them. Otherwise, show an empty invisible column so 1st place stays centered */}
                  {leaderboardData[1] ? (
                    <PodiumCard item={leaderboardData[1]} size="medium" />
                  ) : (
                    <View style={{ flex: 1 }} />
                  )}

                  {/* 1st place will always exist if length > 0 */}
                  {leaderboardData[0] ? (
                    <PodiumCard item={leaderboardData[0]} size="large" />
                  ) : (
                    <View style={{ flex: 1 }} />
                  )}

                  {/* If 3rd place exists, show them. Otherwise, show an empty invisible column */}
                  {leaderboardData[2] ? (
                    <PodiumCard item={leaderboardData[2]} size="small" />
                  ) : (
                    <View style={{ flex: 1 }} />
                  )}
                </View>
              </View>
            )}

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
                  {activeTab === "city" && selectedCity
                    ? `No chasers found in ${selectedCity}`
                    : "No friends on the leaderboard yet!"}
                </Text>
              </View>
            )}

            {/* Reward Card */}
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
                  style={[
                    styles.progressBar,
                    { width: `${Math.min(rewardProgress, 100)}%` },
                  ]}
                />
              </View>

              <View style={styles.progressLabels}>
                <Text style={styles.progressLabel}>0 PTS</Text>
                <Text style={styles.progressLabel}>1,000 PTS</Text>
              </View>
            </View>

            <View style={{ height: 120 }} />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFFBFF" },
  scrollView: { flex: 1 },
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
  avatarImage: { width: "100%", height: "100%", resizeMode: "cover" },
  eggCounter: { flexDirection: "row", alignItems: "center", gap: 6 },
  eggCountText: { fontSize: 14, fontWeight: "600", color: "#008B5E" },
  titleSection: {
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 16,
    gap: 16,
  },
  pageTitle: {
    fontSize: 36,
    fontWeight: "800",
    color: "#383A1A",
    fontFamily: "Poppins",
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
  toggleButtonActive: { backgroundColor: "#007257" },
  toggleButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#9B9B7D",
    fontFamily: "Poppins",
  },
  toggleButtonTextActive: { color: "#FFFFFF", fontFamily: "Poppins" },

  filterRow: {
    flexDirection: "column",
    marginTop: 4,
    position: "relative",
    zIndex: 1000,
  },
  filterButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(137, 240, 203, 0.3)",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#007257",
    fontFamily: "Poppins",
  },

  podiumSection: { paddingHorizontal: 24, marginBottom: 32 },
  podiumContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "center",
    gap: 16,
    minHeight: 280,
  },
  podiumCard: { flex: 1, alignItems: "center" },
  avatarContainer: { position: "relative", marginBottom: 12 },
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
    fontFamily: "Poppins",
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
    fontFamily: "Poppins",
  },
  podiumUsernameLarge: { fontSize: 14 },
  podiumScore: {
    fontSize: 16,
    fontWeight: "800",
    color: "#007257",
    fontFamily: "Poppins",
  },
  podiumScoreLarge: { fontSize: 24 },
  premiumIcon: { marginTop: 8 },
  listSection: { paddingHorizontal: 24, gap: 12, marginBottom: 24 },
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
    fontFamily: "Poppins",
  },
  rankTextCurrent: {
    fontSize: 16,
    fontWeight: "800",
    color: "#007257",
    fontStyle: "italic",
    fontFamily: "Poppins",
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
    fontFamily: "Poppins",
  },
  leaderboardUsername: {
    fontSize: 14,
    fontWeight: "600",
    color: "#383A1A",
    marginBottom: 4,
    fontFamily: "Poppins",
  },
  leaderboardUsernameCurrent: { fontWeight: "800", fontFamily: "Poppins" },
  scoreText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#426982",
    fontFamily: "Poppins",
  },
  currentUserScore: { alignItems: "flex-end" },
  currentRankLabel: {
    fontSize: 8,
    fontWeight: "700",
    color: "#9B9B7D",
    textTransform: "uppercase",
    marginTop: 2,
    letterSpacing: 0.5,
    fontFamily: "Poppins",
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
    fontFamily: "Poppins",
  },
  rewardSubtitle: {
    fontSize: 12,
    fontWeight: "500",
    color: "#653037",
    fontFamily: "Poppins",
  },
  rewardPercentage: {
    fontSize: 24,
    fontWeight: "900",
    color: "#8F535A",
    fontFamily: "Poppins",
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
  progressBar: { height: "100%", backgroundColor: "#8F535A", borderRadius: 8 },
  progressLabels: { flexDirection: "row", justifyContent: "space-between" },
  progressLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: "#9B9B7D",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    fontFamily: "Poppins",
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
  emptyText: { fontSize: 16, fontWeight: "600", color: "#9B9B7D" },

  // Dropdown Styles
  dropdownMenu: {
    marginTop: 8,
    maxHeight: 280,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E5E5",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  dropdownItem: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  dropdownItemSelected: {
    backgroundColor: "#E8F8F5",
  },
  dropdownItemText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#4A4A4A",
  },
  dropdownItemTextSelected: {
    color: "#007257",
    fontWeight: "700",
  },
});
