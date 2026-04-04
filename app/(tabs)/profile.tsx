import { MaterialIcons } from "@expo/vector-icons";
import React from "react";
import {
  FlatList,
  Image,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

interface GooseCard {
  id: string;
  name: string;
  description: string;
  image: string;
  rarity: "common" | "rare" | "epic" | "legendary";
}

const GOOSE_GALLERY: GooseCard[] = [
  {
    id: "1",
    name: "Veggie Goose",
    description: "Loves garden greens",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuAYv-O5Bj66k7QQ1sFz1w_NXHSow8dbgqC2PWAQJbLe8TfDxm4m3RDAhqzsQnkS23UjAGbjdelxV_b_m-HkhR7iKwFsHlPteQsR6vDAqeIfrkVyjTitXNZe5ymTByDGZ_b1Ty1fz8hGQcFMuuPGPff51ZIwDOFyWWt3gxWeRkJ6gnk4HM0Dmgvcwl-kS2GatN4SgJFMYMEewu8k94JBGPSqxqDNfJ_d8shZBS3p6PgCDALx4_qWqcNPnDxXk6ot0KBIQlg-bVLMPQ",
    rarity: "common",
  },
  {
    id: "2",
    name: "Coffee Goose",
    description: "Always caffeinated",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuCOR1mT27UHXl8ihyF09wnUK5pL_heJGVwC_wdEXafXgbLavBz2GSTRDVrCpKejG1ipylP-FLGWQf2vT-kux19Vle8d6MaKVJ9SJvoJt8F6W5mgYrgoOqL6krpOxW4aMMl1vVuhPDBOcmY_AIh_eC6Z4EEsHCuJdXW5ct_KnVSmfRhhkrsYBp_NZzwImP9DjouzuH2FikIadIPtwPS5ufurOSG9ZzQPVNbzSvzdRutUD9ECdalCw51ecEFR17ZP51axNvv0Y3P9-Q",
    rarity: "rare",
  },
  {
    id: "3",
    name: "Staten Island Goose",
    description: "Tough exterior",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuDRF7S5ZwqdRgLYwCIb1Vb_j42KTF230s1ajSsmSnYvkr0u8zKrgVsx6fB_cfe6vYpkMd6WmrbKWeUv5tXj-CvF0BoHBEwLdL3_CfLQFavB2Q9ZqGo0olOXGLw_XzmpCW-npwhhprp79BpRzrAG_z4Gib63Y9zq13j_ZSioV0yYRaSdhP5AmLwZnRQwiZgFVqOw1_cddaZx8m7oebtY6Etn7FU_upVqR-jGmAjcDhx5b5VWiMM3i8mOa4XJYYf3sQ-ahcfyV_9KKA",
    rarity: "epic",
  },
  {
    id: "4",
    name: "Neon Goose",
    description: "Glowing reviews",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuCkYLHIzgVr0-LHj7zBhV-ykJzYQc9AtqBo0dbFrsWXi1chWHiVQ-QYnMzp3-yu2YpnSnEoTUOkYNUMjV5SdQHmHWSFGEP5JsGR62LP4Lid5FG6oJ1iqHtFLaOndcAxIerOUWk9BvOIVZ_RA0Ks925QOYHXTsLtl21goZ-wI6tLYMc_mZHd0KJtCVWc-clu66X-XvR0pbdYOWlfHerbNZm5yjdEXPFFaB-AWLfEZ5889Aft0drRmPuNSIK1s6_TZukjqLcYUwIf_g",
    rarity: "legendary",
  },
  {
    id: "5",
    name: "Beach Goose",
    description: "Sun seeker",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuBKrDeOxoMtzR1t04gNQZUoFuTc2-PM9vUO3QVM6ZA84FJJ8Bp2MJ4Im81KsBwGWcqCw6g-WQv3Bn5JC9pytwjE10bT0p_bR60ur_6_yRA00CyUlOFk-yhO0OWo7IXDgE_u06R3afDdMfHJ3wZ5-cdODV1D2-EWyfOvpl-xH1IREU8hTRute-Bw5-F-Wg3Xo49grSkJUXqZkbe1T2Mv_McYLLXEZ1FmwuFPkw9pVqQZ4DUk95bSRMAcEd3ww5HXIUPhlBiN0jWBkQ",
    rarity: "rare",
  },
  {
    id: "6",
    name: "Mountain Goose",
    description: "Peak performer",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuB001Wn2fs7vNxTd9khblFX6wqWirnP_d9uL9Rg6pUuwDW5TbefYeMwWUHvBEw_gTkkYNVc2w3IpjE8zlz727C7q_MXfKP7aiSU_bM4J7UBV_E2qiCIfJ2AA10pfHzZvyCNYIys0WwL2LyfX5E7x9ZXmmuJupKs9uX5St2b03crZ0zip_OVR_PJXrWLGYdq_hTWzW_cvX2gypiDqWbrjoWSe_B2C5fqSOis7OLNIB96uS1ZvAtRkYpzzl1IeJISMo77mD1mUn0fZw",
    rarity: "common",
  },
];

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

export default function ProfileScreen() {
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
            <Text style={styles.eggCountText}>128 Eggs</Text>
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
          <Text style={styles.profileName}>Lily Chen</Text>

          {/* Stats Row */}
          <View style={styles.statsContainer}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>42</Text>
              <Text style={styles.statLabel}>Eggs</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>1,280</Text>
              <Text style={styles.statLabel}>Points</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>15</Text>
              <Text style={styles.statLabel}>Friends</Text>
            </View>
          </View>
        </View>

        {/* Goose Gallery Section */}
        <View style={styles.gallerySection}>
          <View style={styles.galleryHeader}>
            <Text style={styles.galleryTitle}>Goose Gallery</Text>
            <View style={styles.collectedBadge}>
              <Text style={styles.collectedText}>24 / 150 Collected</Text>
            </View>
          </View>

          <FlatList
            data={GOOSE_GALLERY}
            renderItem={({ item }) => <GooseCard item={item} />}
            keyExtractor={(item) => item.id}
            numColumns={2}
            scrollEnabled={false}
            columnWrapperStyle={styles.gooseGrid}
            contentContainerStyle={{ gap: 16 }}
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
});
