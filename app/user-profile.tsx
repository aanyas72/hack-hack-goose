import { MaterialIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  FlatList,
  Image,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { supabase } from "../lib/supabase";

interface GooseCard {
  id: string;
  name: string;
  description: string;
  image: string;
  rarity: "common" | "rare" | "epic" | "legendary";
}

interface Friend {
  id: string;
  username: string;
  display_name: string;
}

const FRIEND_AVATAR_COLORS = [
  "#89F0CB",
  "#FEB2B9",
  "#B8DFFD",
  "#FFF8E1",
  "#FFB3BA",
];

const getRandomColor = (): string => {
  return FRIEND_AVATAR_COLORS[
    Math.floor(Math.random() * FRIEND_AVATAR_COLORS.length)
  ];
};

const getRarityColor = (rarity: string) => {
  switch (rarity) {
    case "common":
      return "#E8F5E9";
    case "rare":
      return "#E3F2FD";
    case "epic":
      return "#FCE4EC";
    case "legendary":
      return "#FFF8E1";
    default:
      return "#F5F5F5";
  }
};

const getRarityBadgeColor = (rarity: string) => {
  switch (rarity) {
    case "common":
      return "#2E7D32";
    case "rare":
      return "#1565C0";
    case "epic":
      return "#C2185B";
    case "legendary":
      return "#F57F17";
    default:
      return "#616161";
  }
};

const getRarityFromTheme = (theme: string): string => {
  const rarityMap: { [key: string]: string } = {
    common: "common",
    rare: "rare",
    epic: "epic",
    legendary: "legendary",
    Coffee: "rare",
    Food: "epic",
    Mystery: "legendary",
    Startup: "common",
    University: "common",
  };
  return rarityMap[theme] || "common";
};

export default function UserProfileScreen() {
  const { userId, from } = useLocalSearchParams();
  const router = useRouter();
  const [geese, setGeese] = useState<GooseCard[]>([]);
  const [userData, setUserData] = useState<any>(null);
  const [eggUnlockCount, setEggUnlockCount] = useState(0);
  const [friendCount, setFriendCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"geese" | "friends">("geese");
  const [friends, setFriends] = useState<Friend[]>([]);
  const [friendsLoading, setFriendsLoading] = useState(false);

  useEffect(() => {
    if (userId) {
      fetchUserProfileData(userId as string);
    }
  }, [userId]);

  const fetchUserProfileData = async (id: string) => {
    try {
      setLoading(true);

      // Fetch user data
      const { data: userData } = await supabase
        .from("users")
        .select("*")
        .eq("id", id)
        .single();

      if (userData) {
        setUserData(userData);
      }

      // Fetch egg unlock count
      const { count: eggCount } = await supabase
        .from("egg_unlocks")
        .select("id", { count: "exact", head: true })
        .eq("user_id", id);

      setEggUnlockCount(eggCount || 0);

      // Fetch friend count
      const { count: friendCountResult } = await supabase
        .from("friendships")
        .select("id", { count: "exact", head: true })
        .or(`user_id_a.eq.${id},user_id_b.eq.${id}`);

      setFriendCount(friendCountResult || 0);

      // Fetch friends list
      await fetchFriendsList(id);

      // Fetch geese from gallery (ordered by display_order)
      const { data: galleryData } = await supabase
        .from("gallery")
        .select("goose_id")
        .eq("user_id", id)
        .order("display_order", { ascending: true });

      if (galleryData && galleryData.length > 0) {
        const gooseIds = galleryData.map((g) => g.goose_id);

        const { data: geesesData } = await supabase
          .from("geese")
          .select("id, asset_url, egg_id")
          .in("id", gooseIds);

        if (geesesData) {
          // Fetch egg info for theme/goose_theme
          const { data: eggsData } = await supabase
            .from("eggs")
            .select("id, goose_theme, label");

          const gooseCards: GooseCard[] = geesesData.map((goose) => {
            const egg = eggsData?.find((e) => e.id === goose.egg_id);
            const rarity = getRarityFromTheme(egg?.goose_theme || "");

            return {
              id: goose.id,
              name: `${egg?.goose_theme || "Mystery"} Goose`,
              description: egg?.label || "An unlocked goose",
              image: goose.asset_url,
              rarity: rarity as any,
            };
          });

          setGeese(gooseCards);
        }
      }
    } catch (err) {
      console.error("Error fetching user profile data:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchFriendsList = async (userId: string) => {
    try {
      setFriendsLoading(true);

      // Get all friendships for this user
      const { data: friendships } = await supabase
        .from("friendships")
        .select("user_id_a, user_id_b")
        .or(`user_id_a.eq.${userId},user_id_b.eq.${userId}`);

      if (!friendships) {
        setFriends([]);
        setFriendsLoading(false);
        return;
      }

      // Extract friend IDs
      const friendIds = friendships.map((f) =>
        f.user_id_a === userId ? f.user_id_b : f.user_id_a,
      );

      if (friendIds.length === 0) {
        setFriends([]);
        setFriendsLoading(false);
        return;
      }

      // Fetch friend user data
      const { data: friendsData } = await supabase
        .from("users")
        .select("id, username, display_name")
        .in("id", friendIds)
        .order("display_name", { ascending: true });

      if (friendsData) {
        setFriends(friendsData);
      }
    } catch (err) {
      console.error("Error fetching friends list:", err);
    } finally {
      setFriendsLoading(false);
    }
  };

  const GooseCard = ({ item }: { item: GooseCard }) => {
    const rarityColor = getRarityColor(item.rarity);
    const badgeColor = getRarityBadgeColor(item.rarity);

    return (
      <View style={[styles.gooseCard, { backgroundColor: rarityColor }]}>
        <View style={styles.gooseImageContainer}>
          <Image source={{ uri: item.image }} style={styles.gooseImage} />
          <View style={[styles.rarityBadge, { backgroundColor: badgeColor }]}>
            <Text style={styles.rarityBadgeText}>
              {item.rarity.toUpperCase()}
            </Text>
          </View>
        </View>
        <Text style={styles.gooseName}>{item.name}</Text>
        <Text style={styles.gooseDescription}>{item.description}</Text>
      </View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading profile...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        {/* Header with Back Button if from friends or feed */}
        {(from === "friends" || from === "feed") && (
          <View style={styles.header}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => router.back()}
            >
              <MaterialIcons name="arrow-back" size={24} color="#007257" />
              <Text style={styles.backButtonText}>
                {from === "feed" ? "Back to Feed" : "Back to Profile"}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Hero Pond Section */}
        <View style={styles.heroPond}>
          <View style={styles.heroContent}></View>
        </View>

        {/* Profile Header Card */}
        <View style={styles.profileCard}>
          <Text style={styles.profileName}>
            {userData?.display_name || "Goose Hunter"}
          </Text>

          {/* Stats Row */}
          <View style={styles.statsContainer}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{eggUnlockCount}</Text>
              <Text style={styles.statLabel}>Geese</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>
                {userData?.total_points || 0}
              </Text>
              <Text style={styles.statLabel}>Points</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{friendCount}</Text>
              <Text style={styles.statLabel}>Friends</Text>
            </View>
          </View>
        </View>

        {/* Tab Switcher */}
        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[
              styles.tabButton,
              activeTab === "geese" && styles.tabButtonActive,
            ]}
            onPress={() => setActiveTab("geese")}
          >
            <MaterialIcons
              name="pets"
              size={20}
              color={activeTab === "geese" ? "#007257" : "#999"}
              style={{ marginRight: 8 }}
            />
            <Text
              style={[
                styles.tabText,
                activeTab === "geese" && styles.tabTextActive,
              ]}
            >
              Geese
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.tabButton,
              activeTab === "friends" && styles.tabButtonActive,
            ]}
            onPress={() => setActiveTab("friends")}
          >
            <MaterialIcons
              name="group"
              size={20}
              color={activeTab === "friends" ? "#007257" : "#999"}
              style={{ marginRight: 8 }}
            />
            <Text
              style={[
                styles.tabText,
                activeTab === "friends" && styles.tabTextActive,
              ]}
            >
              Friends ({friendCount})
            </Text>
          </TouchableOpacity>
        </View>

        {/* Goose Gallery Section */}
        {activeTab === "geese" && (
          <View style={styles.gallerySection}>
            <View style={styles.galleryHeader}>
              <Text style={styles.galleryTitle}>Goose Gallery</Text>
              <View style={styles.collectedBadge}>
                <Text style={styles.collectedText}>
                  {geese.length} / 150 Collected
                </Text>
              </View>
            </View>

            {geese.length > 0 ? (
              <FlatList
                data={geese}
                renderItem={({ item }) => <GooseCard item={item} />}
                keyExtractor={(item) => item.id}
                numColumns={2}
                scrollEnabled={false}
                columnWrapperStyle={styles.gooseGrid}
                contentContainerStyle={{ gap: 16 }}
              />
            ) : (
              <View style={styles.emptyState}>
                <Text style={styles.emptyText}>No geese yet.</Text>
              </View>
            )}
          </View>
        )}

        {/* Friends List Section */}
        {activeTab === "friends" && (
          <View style={styles.friendsListSection}>
            {friendsLoading ? (
              <View style={styles.loadingContainer}>
                <Text style={styles.loadingText}>Loading friends...</Text>
              </View>
            ) : friends.length > 0 ? (
              <FlatList
                data={friends}
                renderItem={({ item }) => (
                  <View style={styles.friendItemContainer}>
                    <View style={styles.friendAvatarContainer}>
                      <View
                        style={[
                          styles.friendAvatar,
                          { backgroundColor: getRandomColor() },
                        ]}
                      >
                        <Text style={styles.friendAvatarText}>
                          {item.display_name
                            .split(" ")
                            .map((n) => n[0])
                            .join("")
                            .toUpperCase()}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.friendInfoContainer}>
                      <Text style={styles.friendDisplayName}>
                        {item.display_name}
                      </Text>
                      <Text style={styles.friendUsername}>
                        @{item.username}
                      </Text>
                    </View>
                    <MaterialIcons
                      name="chevron-right"
                      size={24}
                      color="#007257"
                    />
                  </View>
                )}
                keyExtractor={(item) => item.id}
                scrollEnabled={false}
                contentContainerStyle={{ gap: 0 }}
              />
            ) : (
              <View style={styles.emptyFriendsContainer}>
                <MaterialIcons name="people-outline" size={48} color="#ccc" />
                <Text style={styles.emptyFriendsText}>No friends yet</Text>
                <Text style={styles.emptyFriendsSubtext}>
                  This user has no friends yet
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Spacing for bottom nav */}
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
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "rgba(255, 251, 255, 0.98)",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0, 0, 0, 0.05)",
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#007257",
  },
  heroPond: {
    height: 320,
    backgroundColor: "#87CEEB",
    overflow: "hidden",
    justifyContent: "flex-end",
    position: "relative",
  },
  heroContent: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-around",
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
  profileCard: {
    marginHorizontal: 16,
    marginTop: -40,
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  profileName: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#333",
    textAlign: "center",
    marginBottom: 16,
  },
  statsContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
  },
  statItem: {
    alignItems: "center",
    flex: 1,
  },
  statValue: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#007257",
  },
  statLabel: {
    fontSize: 14,
    color: "#666",
    marginTop: 4,
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: "#ddd",
  },
  gallerySection: {
    marginTop: 24,
    paddingHorizontal: 16,
  },
  galleryHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  galleryTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
  },
  collectedBadge: {
    backgroundColor: "#E8F5E9",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  collectedText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#2E7D32",
  },
  gooseGrid: {
    justifyContent: "space-between",
  },
  gooseCard: {
    flex: 1,
    maxWidth: "48%",
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  gooseImageContainer: {
    position: "relative",
    marginBottom: 8,
  },
  gooseImage: {
    width: "100%",
    height: 120,
    borderRadius: 8,
    resizeMode: "cover",
  },
  rarityBadge: {
    position: "absolute",
    top: 8,
    right: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  rarityBadgeText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "bold",
  },
  gooseName: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 4,
  },
  gooseDescription: {
    fontSize: 12,
    color: "#666",
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 16,
    color: "#999",
    textAlign: "center",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    fontSize: 16,
    color: "#666",
  },
  tabContainer: {
    flexDirection: "row",
    marginTop: 20,
    marginHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#efefef",
    gap: 0,
  },
  tabButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderBottomWidth: 3,
    borderBottomColor: "transparent",
  },
  tabButtonActive: {
    borderBottomColor: "#007257",
  },
  tabText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#999",
  },
  tabTextActive: {
    color: "#007257",
  },
  friendsListSection: {
    paddingHorizontal: 0,
    marginTop: 16,
  },
  friendItemContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  friendAvatarContainer: {
    marginRight: 12,
  },
  friendAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  friendAvatarText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#fff",
  },
  friendInfoContainer: {
    flex: 1,
    justifyContent: "center",
  },
  friendDisplayName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#333",
    marginBottom: 2,
  },
  friendUsername: {
    fontSize: 13,
    color: "#999",
  },
  emptyFriendsContainer: {
    paddingVertical: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyFriendsText: {
    fontSize: 16,
    color: "#999",
    marginTop: 12,
    fontWeight: "600",
  },
  emptyFriendsSubtext: {
    fontSize: 14,
    color: "#ccc",
    marginTop: 4,
  },
});
