import { MaterialIcons } from "@expo/vector-icons";
import React, { useState } from "react";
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

interface Post {
  id: string;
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

const MOCK_POSTS: Post[] = [
  {
    id: "1",
    author: "Jamie Smith",
    initials: "JS",
    avatarColor: "#89F0CB",
    location: "Jo's Coffee",
    rating: 4.8,
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuCk3N6cyEw-tmUCGmJ4A5_XJGJkSP5yi0gE79WfYMf54A1YMJ84esShl1AUn5LHPjjtCGvtqHLH3Ye-7usPPSVlFNeEK89-J4Douj-E29ttNF2AX92Djzf6PfjSOF6gYvOiJVLT2_tEu_mmgY2fLc_x0xwgkFKpfzcTzwmLH9q-zZu-Qvcn8PulHNatm4QCbB3RJBSpSaTjzCebuNlXKodg43WEy40OyzQevkVYPwvf1ioqesAeE1nhoWVIUzQ5gWSwDa0580CJ0A",
    caption:
      "The oat milk latte here is a game changer. Super chill vibes for a Tuesday morning chase!",
    likes: 42,
  },
  {
    id: "2",
    author: "Maya Kaur",
    initials: "MK",
    avatarColor: "#FEB2B9",
    location: "The Donut Hole",
    rating: 5.0,
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuDt5JDZAMzryk7IXg6vgwie2x5IeIacftEGL1ltxlRSqFwjoXxHAoeolI0eFQ8Wg-yeHy7dTVOhF6AKKzeIKBwLnyOOwcuZ6tNgZezlETDIN0lUXP7RnOSm25738ZrsKy-5hRqPHMYbdIjm4PvpXCJRqWb26cnp8H3Y0YHllwoJagzanQb3R8dQR6UUJrlmwPbHO66OLNcklNxDaw8JGA5l8G7l37luMaIbcW1YaSE2xeetIfm6fIIuspjrJ1wqFcOfnYCZUKtoIw",
    caption:
      "Found this hidden gem while chasing a golden goose! Best cinnamon sugar glaze I've ever had.",
    likes: 67,
  },
  {
    id: "3",
    author: "David Lee",
    initials: "DL",
    avatarColor: "#B8DFFD",
    location: "Gander Park",
    rating: 4.5,
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuDFv8fuarVscL7KwXvpSutPw9mE5fGJLLNkESGL-3gs3kWMXj-VV-HYpjDTqPcB-WxecEIZ8MFmnPHNfnRSJlIcXetYTMfPTVWfdn5eEqoG2GnkYEu7IS59s7RNuSGMWv3qRCMuY2FI1noD1xNPAYcvDzjeiICrjske9Jh9Ig-X5zYABbilusPs8goZuIfvQbVArIZk0j-0mJO62A7cAbQjsMUonxNRMX1aSFZGgMOcDOWfAdkKhpKFRu99yWiDcRZNqib3m6erPQ",
    caption:
      "Perfect spot for the scavenger hunt. Lots of clues hidden near the lake!",
    likes: 55,
  },
];

const AVATAR_TEXT_COLORS = {
  "#89F0CB": "#004533",
  "#FEB2B9": "#4C1C24",
  "#B8DFFD": "#133E56",
};

export default function FeedScreen() {
  const [posts, setPosts] = useState(MOCK_POSTS);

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
          <View style={styles.postUserSection}>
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
          </View>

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
        <Text style={styles.headerTitle}>Wild Goose Chase</Text>
        <View style={styles.eggCounter}>
          <MaterialIcons name="egg" size={16} color="#008B5E" />
          <Text style={styles.eggCountText}>128 Eggs</Text>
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
          <FlatList
            data={posts}
            renderItem={({ item }) => <PostCard item={item} />}
            keyExtractor={(item) => item.id}
            scrollEnabled={false}
            contentContainerStyle={{ gap: 20 }}
          />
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
    marginTop: 56,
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
});
