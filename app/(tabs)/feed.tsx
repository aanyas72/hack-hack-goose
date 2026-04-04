import { HeaderNav } from "@/components/header-nav";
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

const MOCK_POSTS: Post[] = [
  {
    id: "1",
    userId: "user1",
    author: "Sarah Chen",
    initials: "SC",
    avatarColor: "#89F0CB",
    location: "UT Austin Tower",
    rating: 5,
    image:
      "https://news.utexas.edu/wp-content/uploads/2018/10/tower_from_the_north_with_trees_2014672.jpg",
    caption: "Amazing views from the tower! Perfect spot for a study break.",
    likes: 42,
    liked: false,
  },
  {
    id: "2",
    userId: "user2",
    author: "Marcus Johnson",
    initials: "MJ",
    avatarColor: "#FEB2B9",
    location: "Congress Avenue Bridge",
    rating: 4,
    image:
      "https://guidetoaustinarchitecture.com/wp-content/uploads/2020/05/ann-w-richards-congress-ave-bridge.jpg",
    caption: "Watched the sunset here yesterday. So peaceful and beautiful!",
    likes: 28,
    liked: false,
  },
  {
    id: "3",
    userId: "user3",
    author: "Emily Rodriguez",
    initials: "ER",
    avatarColor: "#B8DFFD",
    location: "Lady Bird Lake",
    rating: 5,
    image:
      "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRfGHEDLQ2QP18I9h4w2xeNtuLQdQUJFPmf4w&s",
    caption: "Great walk around the lake today! Saw some cool wildlife.",
    likes: 35,
    liked: false,
  },
  {
    id: "4",
    userId: "user4",
    author: "Alex Kim",
    initials: "AK",
    avatarColor: "#89F0CB",
    location: "Zilker Park",
    rating: 5,
    image:
      "https://assets.simpleviewinc.com/simpleview/image/upload/c_limit,h_1200,q_75,w_1200/v1/clients/austin/Zilker_Park_Lifestyle_Credit_Ryan_Kyte_Lifetime_Usage_65926b40-20e5-49c5-afcc-844467a87c4e.jpg",
    caption: "Parks in Austin are so well maintained. Love this place!",
    likes: 51,
    liked: false,
  },
  {
    id: "5",
    userId: "user5",
    author: "Jessica Lee",
    initials: "JL",
    avatarColor: "#FEB2B9",
    location: "Barton Springs Pool",
    rating: 4,
    image:
      "https://austin.widen.net/content/f758065b-131e-4e29-a88d-23638c6c5d85/web/Barton-Springs-Pool34.jpg?w=900&itok=Drq6rhxX",
    caption: "Crystal clear water today! Perfect summer spot.",
    likes: 64,
    liked: false,
  },
  {
    id: "6",
    userId: "user6",
    author: "David Park",
    initials: "DP",
    avatarColor: "#B8DFFD",
    location: "Mount Bonnell",
    rating: 5,
    image:
      "https://assets.simpleviewinc.com/simpleview/image/upload/c_limit,h_1200,q_75,w_1200/v1/clients/austin/Mount_Bonnell_Austin_Parks_and_Recreation_Department_2__5a3feb3c-76c8-4d5b-b8c1-3fb75a1d6e7e.jpg",
    caption: "Best hiking trail in Austin with incredible city views!",
    likes: 73,
    liked: false,
  },
  {
    id: "7",
    userId: "user7",
    author: "Rachel White",
    initials: "RW",
    avatarColor: "#89F0CB",
    location: "South Congress Bridge",
    rating: 4,
    image:
      "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSwL4JaMv_2S1CW3uwf7rl4y76QeB6Hv0KthQ&s",
    caption: "Great food and vibes on Congress Ave! Highly recommend.",
    likes: 45,
    liked: false,
  },
  {
    id: "8",
    userId: "user8",
    author: "Tom Santos",
    initials: "TS",
    avatarColor: "#FEB2B9",
    location: "Mayfield Park",
    rating: 5,
    image:
      "https://mayfieldpark.org/wp-content/uploads/2024/03/about_mayfield.jpg",
    caption: "Hidden gem! Beautiful gardens and peacocks roaming around.",
    likes: 58,
    liked: false,
  },
  {
    id: "9",
    userId: "user9",
    author: "Lisa Zhang",
    initials: "LZ",
    avatarColor: "#B8DFFD",
    location: "Pennybacker Bridge",
    rating: 5,
    image:
      "https://www.austintenantadvisors.com/wp-content/uploads/2020/04/pennybacker-bridge-austin-tx.jpg",
    caption: "Iconic Austin spot! The bridge looks amazing at sunset.",
    likes: 82,
    liked: false,
  },
  {
    id: "10",
    userId: "user10",
    author: "James Wilson",
    initials: "JW",
    avatarColor: "#89F0CB",
    location: "Greenbelt Park",
    rating: 4,
    image:
      "https://legacyparks.org/wp-content/uploads/2020/04/Bicentennial-Greenbelt-Park-0035.jpg",
    caption: "Great trails and waterfalls! Austin nature is amazing.",
    likes: 39,
    liked: false,
  },
  {
    id: "11",
    userId: "user11",
    author: "Sophie Martin",
    initials: "SM",
    avatarColor: "#FEB2B9",
    location: "Enchanted Rock",
    rating: 5,
    image:
      "https://www.visitfredericksburgtx.com/imager/files_idss_com/C518/images/listings/Enchanted-Rock-State-Natural-Area-1_e45adf5f6bc0c5c2a30a39868f44eab6.jpg",
    caption: "Worth the drive! Epic vistas and stunning granite formations.",
    likes: 67,
    liked: false,
  },
];

export default function FeedScreen() {
  const [posts, setPosts] = useState<Post[]>(MOCK_POSTS);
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
        // Use mock data if no user
        setPosts(MOCK_POSTS);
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
        // Use mock data if no friends
        setPosts(MOCK_POSTS);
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

      if (reviews && reviews.length > 0) {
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
      } else {
        // Use mock data if no reviews found
        setPosts(MOCK_POSTS);
      }
    } catch (err) {
      console.error("Error fetching friends reviews:", err);
      // Use mock data on error
      setPosts(MOCK_POSTS);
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
      <HeaderNav eggCount={eggUnlockCount} />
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
    fontFamily: "Poppins",
  },
  postAuthor: {
    fontSize: 14,
    fontWeight: "700",
    color: "#383A1A",
    fontFamily: "Poppins",
  },
  postLocation: {
    fontSize: 12,
    fontWeight: "500",
    color: "#426982",
    marginTop: 2,
    fontFamily: "Poppins",
  },
  postLocationName: {
    fontWeight: "700",
    color: "#007257",
    fontFamily: "Poppins",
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
    fontFamily: "Poppins",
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
    fontFamily: "Poppins",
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
    fontFamily: "Poppins",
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
