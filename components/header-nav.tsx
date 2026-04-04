import { MaterialIcons } from "@expo/vector-icons";
import React from "react";
import { Image, StyleSheet, Text, View } from "react-native";

interface HeaderNavProps {
  eggCount: number;
  title?: string;
}

export function HeaderNav({
  eggCount,
  title = "Wild Goose Chase",
}: HeaderNavProps) {
  return (
    <View style={styles.header}>
      {/* Grouping the Logo and Title together */}
      <View style={styles.leftSection}>
        <View style={styles.headerAvatar}>
          <Image
            source={require("@/assets/images/logo.png")}
            style={styles.avatarImage}
          />
        </View>
        <Text style={styles.headerTitle}>{title}</Text>
      </View>

      <View style={styles.eggCounter}>
        <MaterialIcons name="egg" size={16} color="#008B5E" />
        <Text style={styles.eggCountText}>{eggCount} Eggs</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between", // Keeps the Egg Counter on the far right
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#FFFBFF",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0, 0, 0, 0.05)",
    width: "100%",
  },
  leftSection: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10, // Adjust this value to control the space between image and text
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
  headerTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#007257",
    letterSpacing: -0.5,
    fontFamily: "Poppins",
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
    fontFamily: "Poppins",
  },
});
