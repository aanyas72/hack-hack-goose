import React from "react";
import { StyleSheet, Text, View } from "react-native";

/** Matches HeaderNav / tab bar greens */
export const REWARD_STRIP_THEME = {
  accent: "#007257",
  title: "#0A3D32",
  subtitle: "#1B6B55",
  label: "#3D7A68",
  trackBg: "rgba(0, 114, 87, 0.14)",
  /** Same as `HeaderNav` */
  cardBg: "#FFFBFF",
} as const;

export interface NextRewardProgress {
  title: string;
  description: string | null;
  currentPoints: number;
  nextPointsRequired: number;
  progressPercent: number;
  accentColor: string;
  textColor: string;
}

interface RewardProgressStripProps {
  data: NextRewardProgress;
}

export function RewardProgressStrip({ data }: RewardProgressStripProps) {
  const {
    title,
    description,
    currentPoints,
    nextPointsRequired,
    progressPercent,
    accentColor,
    textColor,
  } = data;

  const pct = Math.min(100, Math.max(0, progressPercent));

  return (
    <View style={styles.wrapper} pointerEvents="box-none">
      <View style={[styles.card, { backgroundColor: REWARD_STRIP_THEME.cardBg }]}>
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: textColor }]} numberOfLines={1}>
              Next: {title}
            </Text>
            {description ? (
              <Text style={[styles.subtitle, { color: REWARD_STRIP_THEME.subtitle }]} numberOfLines={2}>
                {description}
              </Text>
            ) : null}
          </View>
          <Text style={[styles.percent, { color: accentColor }]}>
            {Math.round(pct)}%
          </Text>
        </View>

        <View
          style={[styles.progressBarContainer, { backgroundColor: REWARD_STRIP_THEME.trackBg }]}
        >
          <View
            style={[
              styles.progressBar,
              {
                width: `${pct}%`,
                backgroundColor: accentColor,
              },
            ]}
          />
        </View>

        <View style={styles.labels}>
          <Text style={[styles.labelText, { color: REWARD_STRIP_THEME.label }]}>
            {currentPoints.toLocaleString()} pts
          </Text>
          <Text style={[styles.labelText, { color: REWARD_STRIP_THEME.label }]}>
            {nextPointsRequired.toLocaleString()} pts
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: "absolute",
    top: 8,
    left: 16,
    right: 16,
    zIndex: 1000,
    elevation: 12,
  },
  card: {
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 4,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 10,
  },
  title: {
    fontSize: 15,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: "500",
    marginTop: 2,
    opacity: 0.95,
  },
  percent: {
    fontSize: 20,
    fontWeight: "900",
  },
  progressBarContainer: {
    width: "100%",
    height: 10,
    borderRadius: 6,
    overflow: "hidden",
    marginBottom: 8,
  },
  progressBar: {
    height: "100%",
    borderRadius: 6,
  },
  labels: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  labelText: {
    fontSize: 11,
    fontWeight: "600",
  },
});
