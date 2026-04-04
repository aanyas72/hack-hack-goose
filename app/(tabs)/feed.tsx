import { MaterialIcons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  FlatList,
  Image,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { supabase } from "../../lib/supabase";

interface Post {
  id: string;
  userId: string;
  author: string;
  initials: string;
  avatarColor: string;
  location: string;
  rating: number;
  image: string;
  caption: string;
  likes: number;
  liked?: boolean;
}

const AVATAR_TEXT_COLORS = {
  "#89F0CB": "#004533",
  "#FEB2B9": "#4C1C24",
  "#B8DFFD": "#133E56",
};

export default function FeedScreen() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [eggUnlockCount, setEggUnlockCount] = useState(0);

  const router = useRouter();

  useFocusEffect(
    useCallback(() => {
      fetchFriendsReviews();
    }, []),
  );

  const getInitials = (name: string): string => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const getAvatarColor = (): string => {
    const colors = ["#89F0CB", "#FEB2B9", "#B8DFFD"];
    return colors[Math.floor(Math.random() * colors.length)];
  };

  const fetchFriendsReviews = async () => {
    try {
      setLoading(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setLoading(false);
        return;
      }

      setCurrentUserId(user.id);

      // Fetch egg unlock count
      const { count: eggCount } = await supabase
        .from("egg_unlocks")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id);

      setEggUnlockCount(eggCount || 0);

      // Get friend IDs
      const { data: friendships } = await supabase
        .from("friendships")
        .select("user_id_a, user_id_b")
        .or(`user_id_a.eq.${user.id},user_id_b.eq.${user.id}`);

      let friendIds: string[] = [];
      if (friendships) {
        friendIds = friendships.map((f) =>
          f.user_id_a === user.id ? f.user_id_b : f.user_id_a,
        );
      }

      if (friendIds.length === 0) {
        setPosts([]);
        setLoading(false);
        return;
      }

      // Fetch reviews from friends
      const { data: reviews } = await supabase
        .from("reviews")
        .select(
          `
          id,
          user_id,
          egg_id,
          rating,
          body,
          submitted_at,
          users:user_id (display_name),
          eggs:egg_id (label)
        `,
        )
        .in("user_id", friendIds)
        .order("submitted_at", { ascending: false })
        .limit(50);

      if (reviews) {
        // Build posts from reviews
        const postsData: Post[] = reviews.map((review: any) => ({
          id: review.id,
          userId: review.user_id,
          author: review.users?.display_name || "Unknown",
          initials: getInitials(review.users?.display_name || "Unknown User"),
          avatarColor: getAvatarColor(),
          location: review.eggs?.label || "Unknown Location",
          rating: review.rating,
          image:
            "https://lh3.googleusercontent.com/aida-public/AB6AXuCk3N6cyEw-tmUCGmJ4A5_XJGJkSP5yi0gE79WfYMf54A1YMJ84esShl1AUn5LHPjjtCGvtqHLH3Ye-7usPPSVlFNeEK89-J4Douj-E29ttNF2AX92Djzf6PfjSOF6gYvOiJVLT2_tEu_mmgY2fLc_x0xwgkFKpfzcTzwmLH9q-zZu-Qvcn8PulHNatm4QCbB3RJBSpSaTjzCebuNlXKodg43WEy40OyzQevkVYPwvf1ioqesAeE1nhoWVIUzQ5gWSwDa0580CJ0A",
          caption: review.body || "No review text",
          likes: Math.floor(Math.random() * 100),
          liked: false,
        }));
        setPosts(postsData);
      }
    } catch (err) {
      console.error("Error fetching friends reviews:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleLike = (postId: string) => {
    setPosts(
      posts.map((post) =>
        post.id === postId
          ? {
              ...post,
              liked: !post.liked,
              likes: post.liked ? post.likes - 1 : post.likes + 1,
            }
          : post,
      ),
    );
  };

  const PostCard = ({ item }: { item: Post }) => {
    return (
      <View style={styles.postCard}>
        {/* Post Header */}
        <View style={styles.postHeader}>
          <TouchableOpacity
            style={styles.postUserSection}
            onPress={() =>
              router.push(`/user-profile?userId=${item.userId}&from=feed`)
            }
          >
            <View
              style={[styles.postAvatar, { backgroundColor: item.avatarColor }]}
            >
              <Text
                style={[
                  styles.postAvatarText,
                  {
                    color:
                      AVATAR_TEXT_COLORS[
                        item.avatarColor as keyof typeof AVATAR_TEXT_COLORS
                      ] || "#FFFFFF",
                  },
                ]}
              >
                {item.initials}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.postAuthor}>{item.author}</Text>
              <Text style={styles.postLocation}>
                visited{" "}
                <Text style={styles.postLocationName}>{item.location}</Text>
              </Text>
            </View>
          </TouchableOpacity>

          <View style={styles.ratingBadge}>
            <MaterialIcons
              name="star"
              size={14}
              color="#8F535A"
              style={{ marginRight: 4 }}
            />
            <Text style={styles.ratingText}>{item.rating.toFixed(1)}</Text>
          </View>
        </View>

        {/* Post Image */}
        <View style={styles.postImageContainer}>
          <Image source={{ uri: item.image }} style={styles.postImage} />
          <View style={styles.imageGradient} />
        </View>

        {/* Post Caption */}
        <Text style={styles.postCaption}>{item.caption}</Text>

        {/* Post Actions */}
        <View style={styles.postActions}>
          <Pressable
            style={styles.likeButton}
            onPress={() => handleLike(item.id)}
          >
            <MaterialIcons
              name={item.liked ? "favorite" : "favorite-outline"}
              size={16}
              color={item.liked ? "#8F535A" : "#295169"}
            />
            <Text style={styles.likeButtonText}>
              {item.liked ? "Liked" : "Like"}
            </Text>
          </Pressable>
          <Pressable style={styles.goThereButton}>
            <MaterialIcons name="near-me" size={16} color="#FFFFFF" />
            <Text style={styles.goThereButtonText}>Go There</Text>
          </Pressable>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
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

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        {/* Page Header */}
        <View style={styles.pageHeader}>
          <Text style={styles.pageLabel}>Community</Text>
          <Text style={styles.pageTitle}>Feed</Text>
        </View>

        {/* Feed Posts */}
        <View style={styles.feedContainer}>
          {posts.length > 0 ? (
            <FlatList
              data={posts}
              renderItem={({ item }) => <PostCard item={item} />}
              keyExtractor={(item) => item.id}
              scrollEnabled={false}
              contentContainerStyle={{ gap: 20 }}
            />
          ) : (
            <View style={styles.emptyFeed}>
              <MaterialIcons name="people-outline" size={48} color="#999" />
              <Text style={styles.emptyFeedTitle}>No Reviews Yet</Text>
              <Text style={styles.emptyFeedText}>
                Add friends to see their reviews in your feed!
              </Text>
            </View>
          )}
        </View>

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
  },
  pageTitle: {
    fontSize: 36,
    fontWeight: "800",
    color: "#383A1A",
  },
  feedContainer: {
    paddingHorizontal: 24,
    gap: 20,
  },
  postCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 20,
    shadowColor: "#383A1A",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  postHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  postUserSection: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  postAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  postAvatarText: {
    fontSize: 16,
    fontWeight: "700",
  },
  postAuthor: {
    fontSize: 14,
    fontWeight: "700",
    color: "#383A1A",
  },
  postLocation: {
    fontSize: 12,
    fontWeight: "500",
    color: "#426982",
    marginTop: 2,
  },
  postLocationName: {
    fontWeight: "700",
    color: "#007257",
  },
  ratingBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: "#FCFCCB",
    borderRadius: 12,
  },
  ratingText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#383A1A",
  },
  postImageContainer: {
    position: "relative",
    height: 200,
    borderRadius: 8,
    overflow: "hidden",
    marginBottom: 16,
  },
  postImage: {
    width: "100%",
    height: "100%",
  },
  imageGradient: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 80,
    backgroundColor: "rgba(0, 0, 0, 0.2)",
  },
  postCaption: {
    fontSize: 13,
    fontStyle: "italic",
    color: "#656743",
    lineHeight: 20,
    marginBottom: 16,
  },
  postActions: {
    flexDirection: "row",
    gap: 12,
  },
  likeButton: {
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
  likeButtonText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#295169",
  },
  goThereButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    paddingHorizontal: 12,
    backgroundColor: "#007257",
    borderRadius: 20,
    shadowColor: "#007257",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  goThereButtonText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  emptyFeed: {
    paddingVertical: 60,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyFeedTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#383A1A",
    marginTop: 16,
  },
  emptyFeedText: {
    fontSize: 14,
    color: "#656743",
    marginTop: 8,
    textAlign: "center",
    maxWidth: 200,
  },
});
