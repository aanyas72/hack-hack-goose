import { MaterialIcons } from "@expo/vector-icons";
import React from "react";
import { Image, StyleSheet, Text, View } from "react-native";

interface HeaderNavProps {
  eggCount: number;
}

export function HeaderNav({ eggCount }: HeaderNavProps) {
  return (
    <View style={styles.header}>
      <View style={styles.headerContent}>
        <View style={styles.headerAvatar}>
          <Image
            source={require("@/assets/images/logo.png")}
            style={styles.avatarImage}
          />
        </View>
        <Text style={styles.headerTitle}>Wild Goose Chase</Text>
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
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "rgba(255, 251, 255, 0.7)",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0, 0, 0, 0.05)",
  },
  headerContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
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
});
