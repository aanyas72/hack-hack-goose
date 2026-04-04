import { MaterialIcons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import React, { useCallback, useState } from "react";
import {
  FlatList,
  Image,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { supabase } from "../../lib/supabase";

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

export default function ProfileScreen() {
  const [geese, setGeese] = useState<GooseCard[]>([]);
  const [userData, setUserData] = useState<any>(null);
  const [eggUnlockCount, setEggUnlockCount] = useState(0);
  const [friendCount, setFriendCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      fetchProfileData();
    }, []),
  );

  const fetchProfileData = async () => {
    try {
      setLoading(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setLoading(false);
        return;
      }

      // Fetch user data
      const { data: userData } = await supabase
        .from("users")
        .select("*")
        .eq("id", user.id)
        .single();

      if (userData) {
        setUserData(userData);
      }

      // Fetch egg unlock count
      const { count: eggCount } = await supabase
        .from("egg_unlocks")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id);

      setEggUnlockCount(eggCount || 0);

      // Fetch friend count
      const { count: friendCountResult } = await supabase
        .from("friendships")
        .select("id", { count: "exact", head: true })
        .or(`user_id_a.eq.${user.id},user_id_b.eq.${user.id}`);

      setFriendCount(friendCountResult || 0);

      // Fetch geese from gallery (ordered by display_order)
      const { data: galleryData } = await supabase
        .from("gallery")
        .select("goose_id")
        .eq("user_id", user.id)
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
          <Text style={styles.headerTitle}>Wild Goose Chase</Text>
          <View style={styles.eggCounter}>
            <MaterialIcons name="egg" size={16} color="#008B5E" />
            <Text style={styles.eggCountText}>{eggUnlockCount} Geese</Text>
          </View>
        </View>

        {/* Hero Pond Section */}
        <View style={styles.heroPond}>
          <View style={styles.heroContent}>
            <Image
              source={{
                uri: "https://lh3.googleusercontent.com/aida-public/AB6AXuC8RuW78nynwjfGLpNxt8dAHfXQP2-Zmuqy5vIZ8l1RSC2hyTlOpUGwiRh3xJzwX1w6tZPB9LlNvuqju0rZ22aM4jREtRJLDiUPwCuwyemeadVVodnZVkhDr8dpz2qWrdmLE6ngXMiECHXYhafRMp-kq48_Zrdb-V3ZBptIUaFoonZujES_VYLIDAzmNbVLqZPNJearVO3tRrdecCtM5qB7aoWpumEjiZEKcXUtvg_dynrT8JOatD-0y7K-t7lSVXgmd3rzcszOKA",
              }}
              style={styles.pondImage}
            />
          </View>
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

        {/* Goose Gallery Section */}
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
              <Text style={styles.emptyText}>
                No geese yet. Go hunt some eggs to unlock your geese!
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
  },
  eggCountText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#008B5E",
  },
  heroPond: {
    marginTop: 56,
    height: 280,
    backgroundColor: "linear-gradient(180deg, #B8DFFD 0%, #89F0CB 100%)",
    overflow: "hidden",
    justifyContent: "flex-end",
  },
  heroContent: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-around",
    paddingHorizontal: 16,
    paddingBottom: 32,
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
    marginTop: -40,
    backgroundColor: "#FFFBFF",
    borderRadius: 16,
    padding: 32,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  profileName: {
    fontSize: 32,
    fontWeight: "800",
    color: "#383A1A",
    marginBottom: 24,
    letterSpacing: -0.5,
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
  },
  statLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: "#656743",
    letterSpacing: 0.5,
    textTransform: "uppercase",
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
  },
  gooseGrid: {
    gap: 16,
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
    height: 140,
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
  },
  gooseDescription: {
    fontSize: 13,
    fontWeight: "500",
    color: "#656743",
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
  },
});
