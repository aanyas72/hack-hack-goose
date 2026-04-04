import { HeaderNav } from "@/components/header-nav";
import { MaterialIcons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  FlatList,
  Image,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { supabase } from "../../lib/supabase";

/** Same fallback as feed when a review has no `image_url` (see feed `fetchFriendsReviews`). */
const FEED_REVIEW_IMAGE_FALLBACK =
  "https://lh3.googleusercontent.com/aida-public/AB6AXuCk3N6cyEw-tmUCGmJ4A5_XJGJkSP5yi0gE79WfYMf54A1YMJ84esShl1AUn5LHPjjtCGvtqHLH3Ye-7usPPSVlFNeEK89-J4Douj-E29ttNF2AX92Djzf6PfjSOF6gYvOiJVLT2_tEu_mmgY2fLc_x0xwgkFKpfzcTzwmLH9q-zZu-Qvcn8PulHNatm4QCbB3RJBSpSaTjzCebuNlXKodg43WEy40OyzQevkVYPwvf1ioqesAeE1nhoWVIUzQ5gWSwDa0580CJ0A";

function reviewImageUriForDisplay(imageUrl: string | null): string {
  return typeof imageUrl === "string" && imageUrl.trim()
    ? imageUrl.trim()
    : FEED_REVIEW_IMAGE_FALLBACK;
}

interface GooseCard {
  id: string;
  name: string;
  description: string;
  image: string;
  rarity: "common" | "rare" | "epic" | "legendary";
}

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

interface Friend {
  id: string;
  username: string;
  display_name: string;
}

interface ProfileReview {
  id: string;
  rating: number;
  body: string | null;
  imageUrl: string | null;
  submittedAt: string;
  eggLabel: string | null;
}

export default function ProfileScreen() {
  const [geese, setGeese] = useState<GooseCard[]>([]);
  const [reviews, setReviews] = useState<ProfileReview[]>([]);
  const [userData, setUserData] = useState<any>(null);
  const [eggUnlockCount, setEggUnlockCount] = useState(0);
  const [friendCount, setFriendCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<
    "geese" | "reviews" | "friends"
  >("geese");
  const [friends, setFriends] = useState<Friend[]>([]);
  const [friendsLoading, setFriendsLoading] = useState(false);

  // Duck animation
  const duckPosition = useRef(new Animated.Value(900)).current;

  const router = useRouter();

  useFocusEffect(
    useCallback(() => {
      fetchProfileData();
    }, []),
  );

  useEffect(() => {
    const startDuckAnimation = () => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(duckPosition, {
            toValue: -600,
            duration: 12000,
            useNativeDriver: true,
          }),
          Animated.timing(duckPosition, {
            toValue: 900,
            duration: 0,
            useNativeDriver: true,
          }),
        ]),
      ).start();
    };

    startDuckAnimation();

    return () => {
      duckPosition.setValue(900);
    };
  }, []);

  const searchUsers = async (query: string) => {
    if (query.length === 0) {
      setSearchResults([]);
      return;
    }

    setSearching(true);
    try {
      const { data, error } = await supabase
        .from("users")
        .select("id, username, display_name")
        .ilike("username", `%${query}%`)
        .limit(10);

      if (!error && data) {
        setSearchResults(data.filter((user: any) => user.id !== currentUserId));
      }
    } catch (err) {
      console.error("Search error:", err);
    } finally {
      setSearching(false);
    }
  };

  const sendFriendRequest = async (recipientId: string) => {
    try {
      if (!currentUserId) return;

      const user_id_a =
        currentUserId < recipientId ? currentUserId : recipientId;
      const user_id_b =
        currentUserId < recipientId ? recipientId : currentUserId;

      const { error } = await supabase.from("friendships").insert({
        user_id_a,
        user_id_b,
        created_by: currentUserId,
        status: "accepted",
      });

      if (error && error.code !== "23505") {
        // 23505 is unique constraint error
        Alert.alert("Error", "Failed to send friend request");
      } else {
        Alert.alert("Success", "Friend request sent!");
        setSearchQuery("");
        setSearchResults([]);
      }
    } catch (err) {
      console.error("Friend request error:", err);
      Alert.alert("Error", "Failed to send friend request");
    }
  };

  const fetchFriendsList = async (userId: string) => {
    try {
      setFriendsLoading(true);

      // Get all friendships for current user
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

  const fetchProfileData = async () => {
    try {
      setLoading(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setReviews([]);
        setLoading(false);
        return;
      }

      setCurrentUserId(user.id);
      await fetchFriendsList(user.id);

      const { data: reviewsData, error: reviewsError } = await supabase
        .from("reviews")
        .select(
          `
          id,
          rating,
          body,
          image_url,
          submitted_at,
          eggs:egg_id (label)
        `,
        )
        .eq("user_id", user.id)
        .order("submitted_at", { ascending: true });

      if (reviewsError) {
        console.error("Error fetching reviews:", reviewsError);
        setReviews([]);
      } else {
        setReviews(
          (reviewsData || []).map((row) => {
            const eggsRel = row.eggs as
              | { label: string }
              | { label: string }[]
              | null
              | undefined;
            const egg = Array.isArray(eggsRel) ? eggsRel[0] : eggsRel;
            return {
              id: row.id,
              rating: row.rating,
              body: row.body,
              imageUrl: row.image_url,
              submittedAt: row.submitted_at,
              eggLabel: egg?.label ?? null,
            };
          }),
        );
      }

      const { data: userData } = await supabase
        .from("users")
        .select("*")
        .eq("id", user.id)
        .single();

      if (userData) {
        setUserData(userData);
      }

      // 1. Fetch counts
      const { count: eggCount } = await supabase
        .from("egg_unlocks")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id);

      setEggUnlockCount(eggCount || 0);

      const { count: friendCountResult } = await supabase
        .from("friendships")
        .select("id", { count: "exact", head: true })
        .or(`user_id_a.eq.${user.id},user_id_b.eq.${user.id}`);

      setFriendCount(friendCountResult || 0);

      // 2. Fetch the Geese Bob actually owns
      const { data: geesesData } = await supabase
        .from("geese")
        .select("id, asset_url, egg_id")
        .eq("user_id", user.id);

      if (geesesData) {
        // 3. Fetch theme info from the eggs table
        const { data: eggsData } = await supabase
          .from("eggs")
          .select("id, goose_theme, label");

        // 🦆 THE PNG MAPPER
        const GOOSE_PNG_MAP: Record<string, string> = {
          "Plant-Based Sushi":
            "https://ubjcrggzdzdfktsvbgww.supabase.co/storage/v1/object/public/duck-assets/nori.png",
          "Sweet Tooth":
            "https://ubjcrggzdzdfktsvbgww.supabase.co/storage/v1/object/public/duck-assets/amys.png",
          "Taco Chef":
            "https://ubjcrggzdzdfktsvbgww.supabase.co/storage/v1/object/public/duck-assets/torchys.png",
          "Pizza Party":
            "https://ubjcrggzdzdfktsvbgww.supabase.co/storage/v1/object/public/duck-assets/allday.png",
          University:
            "https://ubjcrggzdzdfktsvbgww.supabase.co/storage/v1/object/public/duck-assets/tower.png",
        };

        const gooseCards: GooseCard[] = geesesData.map((goose) => {
          const egg = eggsData?.find((e) => e.id === goose.egg_id);
          const theme = egg?.goose_theme || "Mystery";
          const rarity = getRarityFromTheme(theme);

          // Check the map for a PNG, otherwise use the asset_url from DB
          const finalImage = GOOSE_PNG_MAP[theme] || goose.asset_url;

          return {
            id: goose.id,
            name: `${theme} Goose`,
            description: egg?.label || "An unlocked goose",
            image: finalImage,
            rarity: rarity as any,
          };
        });

        setGeese(gooseCards);
      }
    } catch (err) {
      console.error("Error fetching profile data:", err);
    } finally {
      setLoading(false);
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

  return (
    <SafeAreaView style={styles.container}>
      <HeaderNav eggCount={eggUnlockCount} />
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Pond Section */}
        <View style={styles.heroPond}>
          <Animated.Image
            source={require("@/assets/images/ducks2.png")}
            style={[
              styles.duckAnimation,
              {
                transform: [{ translateX: duckPosition }],
              },
            ]}
          />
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
              size={18}
              color={activeTab === "geese" ? "#007257" : "#999"}
              style={styles.tabIcon}
            />
            <Text
              style={[
                styles.tabText,
                activeTab === "geese" && styles.tabTextActive,
              ]}
              numberOfLines={1}
            >
              Geese
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.tabButton,
              activeTab === "reviews" && styles.tabButtonActive,
            ]}
            onPress={() => setActiveTab("reviews")}
          >
            <MaterialIcons
              name="rate-review"
              size={18}
              color={activeTab === "reviews" ? "#007257" : "#999"}
              style={styles.tabIcon}
            />
            <Text
              style={[
                styles.tabText,
                activeTab === "reviews" && styles.tabTextActive,
              ]}
              numberOfLines={1}
            >
              Reviews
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
              size={18}
              color={activeTab === "friends" ? "#007257" : "#999"}
              style={styles.tabIcon}
            />
            <Text
              style={[
                styles.tabText,
                activeTab === "friends" && styles.tabTextActive,
              ]}
              numberOfLines={1}
            >
              Friends ({friendCount})
            </Text>
          </TouchableOpacity>
        </View>

        {/* Friend Search Section */}
        {activeTab === "friends" && (
          <View style={styles.friendSearchSection}>
            <Text style={styles.friendSearchTitle}>Find Friends</Text>
            <View style={styles.searchContainer}>
              <MaterialIcons
                name="search"
                size={20}
                color="#656743"
                style={styles.searchIcon}
              />
              <TextInput
                style={styles.searchInput}
                placeholder="Search by username..."
                value={searchQuery}
                onChangeText={(text) => {
                  setSearchQuery(text);
                  searchUsers(text);
                }}
                placeholderTextColor="#999"
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery("")}>
                  <MaterialIcons name="close" size={20} color="#656743" />
                </TouchableOpacity>
              )}
            </View>

            {/* Search Results */}
            {searchResults.length > 0 && (
              <View style={styles.searchResultsContainer}>
                {searchResults.map((user: any) => (
                  <View key={user.id} style={styles.searchResultItem}>
                    <View style={styles.resultUserInfo}>
                      <Text style={styles.resultUsername}>{user.username}</Text>
                      <Text style={styles.resultDisplayName}>
                        {user.display_name}
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={styles.addButton}
                      onPress={() => sendFriendRequest(user.id)}
                    >
                      <MaterialIcons name="person-add" size={18} color="#fff" />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}

            {searchQuery.length > 0 &&
              searchResults.length === 0 &&
              !searching && (
                <View style={styles.noResults}>
                  <Text style={styles.noResultsText}>No users found</Text>
                </View>
              )}
          </View>
        )}

        {/* Reviews list */}
        {activeTab === "reviews" && (
          <View style={styles.reviewsSection}>
            {reviews.length > 0 ? (
              reviews.map((rev) => (
                <View key={rev.id} style={styles.reviewItemCard}>
                  <Text style={styles.reviewItemLocation} numberOfLines={2}>
                    {rev.eggLabel || "Egg"}
                  </Text>
                  <View style={styles.reviewItemStars}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <MaterialIcons
                        key={star}
                        name={star <= rev.rating ? "star" : "star-border"}
                        size={18}
                        color="#C29800"
                      />
                    ))}
                  </View>
                  {/* Match feed PostCard: image container + gradient, then caption-style body */}
                  <View style={styles.reviewFeedImageContainer}>
                    <Image
                      source={{ uri: reviewImageUriForDisplay(rev.imageUrl) }}
                      style={styles.reviewFeedImage}
                      resizeMode="cover"
                    />
                    <View style={styles.reviewFeedImageGradient} />
                  </View>
                  <Text style={styles.reviewItemCaption}>
                    {rev.body || "No review text"}
                  </Text>
                  <Text style={styles.reviewItemDate}>
                    {new Date(rev.submittedAt).toLocaleString(undefined, {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </Text>
                </View>
              ))
            ) : (
              <View style={styles.reviewsEmpty}>
                <Text style={styles.reviewsEmptyText}>
                  No reviews yet. Unlock an egg and leave a review to see it
                  here.
                </Text>
              </View>
            )}
          </View>
        )}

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
                contentContainerStyle={styles.gooseListContent}
              />
            ) : (
              <View style={styles.emptyState}>
                <Text style={styles.emptyText}>
                  No geese yet. Go hunt some eggs to unlock your geese!
                </Text>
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
                  <TouchableOpacity
                    style={styles.friendItemContainer}
                    onPress={() =>
                      router.push(
                        `/user-profile?userId=${item.id}&from=friends`,
                      )
                    }
                  >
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
                  </TouchableOpacity>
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
                  Search and add friends to see them here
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
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "rgba(255, 251, 255, 0.98)",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0, 0, 0, 0.05)",
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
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
  duckAnimation: {
    position: "absolute",
    width: 600,
    height: 225,
    resizeMode: "contain",
    top: 50,
  },
  pondImage: {
    width: 120,
    height: 120,
    borderRadius: 12,
    borderWidth: 3,
    borderColor: "rgba(255, 255, 255, 0.5)",
  },
  profileCard: {
    marginHorizontal: 16,
    marginTop: -60,
    backgroundColor: "#FFFBFF",
    borderRadius: 20,
    padding: 32,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
    borderWidth: 2,
    borderColor: "rgba(135, 206, 235, 0.3)",
  },
  profileName: {
    fontSize: 32,
    fontWeight: "800",
    color: "#383A1A",
    marginBottom: 24,
    letterSpacing: -0.5,
    fontFamily: "Poppins",
  },
  statsContainer: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    maxWidth: 320,
    justifyContent: "center",
  },
  statItem: {
    flex: 1,
    alignItems: "center",
  },
  statValue: {
    fontSize: 24,
    fontWeight: "800",
    color: "#007257",
    marginBottom: 4,
    fontFamily: "Poppins",
  },
  statLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: "#656743",
    letterSpacing: 0.5,
    textTransform: "uppercase",
    fontFamily: "Poppins",
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: "rgba(187, 188, 146, 0.3)",
  },
  gallerySection: {
    paddingHorizontal: 16,
    marginTop: 32,
  },
  reviewsSection: {
    paddingHorizontal: 16,
    marginTop: 24,
    paddingBottom: 8,
    gap: 14,
  },
  reviewItemCard: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(187, 188, 146, 0.35)",
  },
  reviewItemLocation: {
    fontSize: 16,
    fontWeight: "700",
    color: "#383A1A",
    marginBottom: 8,
  },
  reviewItemStars: {
    flexDirection: "row",
    marginBottom: 10,
  },
  reviewFeedImageContainer: {
    position: "relative",
    height: 200,
    borderRadius: 8,
    overflow: "hidden",
    marginBottom: 16,
  },
  reviewFeedImage: {
    width: "100%",
    height: "100%",
  },
  reviewFeedImageGradient: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 80,
    backgroundColor: "rgba(0, 0, 0, 0.2)",
  },
  reviewItemCaption: {
    fontSize: 13,
    fontStyle: "italic",
    color: "#656743",
    lineHeight: 20,
    marginBottom: 16,
  },
  reviewItemDate: {
    fontSize: 12,
    fontWeight: "600",
    color: "#999",
  },
  reviewsEmpty: {
    paddingVertical: 32,
    alignItems: "center",
  },
  reviewsEmptyText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#656743",
    lineHeight: 20,
    textAlign: "center",
  },
  galleryHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  galleryTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: "#383A1A",
    fontFamily: "Poppins",
  },
  collectedBadge: {
    backgroundColor: "#B8DFFD",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  collectedText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#295169",
    fontFamily: "Poppins",
  },
  gooseGrid: {
    gap: 16,
    flex: 1,
  },
  gooseListContent: {
    gap: 16,
    paddingBottom: 16,
  },
  gooseCard: {
    flex: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  gooseImageContainer: {
    position: "relative",
    marginBottom: 12,
    borderRadius: 8,
    overflow: "hidden",
  },
  gooseImage: {
    width: "100%",
    height: 200,
    borderRadius: 8,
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
    fontSize: 10,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  gooseName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#383A1A",
    marginBottom: 4,
    fontFamily: "Poppins",
  },
  gooseDescription: {
    fontSize: 13,
    fontWeight: "500",
    color: "#656743",
    fontFamily: "Poppins",
  },
  emptyState: {
    paddingVertical: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyText: {
    fontSize: 16,
    color: "#656743",
    textAlign: "center",
    fontWeight: "500",
    fontFamily: "Poppins",
  },
  friendSearchSection: {
    paddingHorizontal: 16,
    marginTop: 28,
    marginBottom: 20,
  },
  friendSearchTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#383A1A",
    marginBottom: 12,
    fontFamily: "Poppins",
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: "#ddd",
    height: 44,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: "#333",
  },
  searchResultsContainer: {
    marginTop: 12,
    backgroundColor: "#fff",
    borderRadius: 10,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#ddd",
  },
  searchResultItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#efefef",
  },
  resultUserInfo: {
    flex: 1,
  },
  resultUsername: {
    fontSize: 14,
    fontWeight: "700",
    color: "#383A1A",
    fontFamily: "Poppins",
  },
  resultDisplayName: {
    fontSize: 12,
    color: "#656743",
    marginTop: 2,
    fontFamily: "Poppins",
  },
  addButton: {
    backgroundColor: "#007257",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  noResults: {
    paddingVertical: 16,
    alignItems: "center",
  },
  noResultsText: {
    fontSize: 14,
    color: "#999",
    fontFamily: "Poppins",
  },
  tabContainer: {
    flexDirection: "row",
    marginTop: 20,
    marginHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#efefef",
    gap: 0,
  },
  tabIcon: {
    marginRight: 4,
  },
  tabButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    paddingHorizontal: 4,
    borderBottomWidth: 3,
    borderBottomColor: "transparent",
  },
  tabButtonActive: {
    borderBottomColor: "#007257",
  },
  tabText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#999",
    fontFamily: "Poppins",
  },
  tabTextActive: {
    color: "#007257",
    fontFamily: "Poppins",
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
    color: "#383A1A",
    marginBottom: 2,
    fontFamily: "Poppins",
  },
  friendUsername: {
    fontSize: 13,
    color: "#999",
    fontFamily: "Poppins",
  },
  loadingContainer: {
    paddingVertical: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  loadingText: {
    fontSize: 14,
    color: "#999",
    fontFamily: "Poppins",
  },
  emptyFriendsContainer: {
    paddingVertical: 60,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyFriendsText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#383A1A",
    marginTop: 12,
    fontFamily: "Poppins",
  },
  emptyFriendsSubtext: {
    fontSize: 14,
    color: "#999",
    marginTop: 6,
    textAlign: "center",
    fontFamily: "Poppins",
  },
});
