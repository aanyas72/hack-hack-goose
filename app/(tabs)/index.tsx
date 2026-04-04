import { HeaderNav } from "@/components/header-nav";
import {
  NextRewardProgress,
  REWARD_STRIP_THEME,
  RewardProgressStrip,
} from "@/components/reward-progress-strip";
import { useFocusEffect } from "@react-navigation/native";
import * as Location from "expo-location";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Image,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import MapView, { Callout, Marker } from "react-native-maps";
import { supabase } from "../../lib/supabase";

/** When `rewards` rows are not deployed yet, keep the map strip in sync with leaderboard.tsx */
const FALLBACK_REWARD_TARGET_PTS = 1000;

function fallbackRewardProgress(totalPoints: number): NextRewardProgress {
  return {
    title: "Local gift card",
    description: "Earn a $10 local gift card at 1,000 points",
    currentPoints: totalPoints,
    nextPointsRequired: FALLBACK_REWARD_TARGET_PTS,
    progressPercent: (totalPoints / FALLBACK_REWARD_TARGET_PTS) * 100,
    accentColor: REWARD_STRIP_THEME.accent,
    textColor: REWARD_STRIP_THEME.title,
  };
}

export default function MapScreen() {
  const [eggs, setEggs] = useState<any[]>([]);
  const [location, setLocation] = useState<Location.LocationObject | null>(
    null,
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [eggUnlockCount, setEggUnlockCount] = useState(0);
  const [rewardProgress, setRewardProgress] = useState<NextRewardProgress | null>(
    null,
  );
  const router = useRouter();

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setErrorMsg("Permission to access location was denied");
        return;
      }

      const currentLocation = await Location.getCurrentPositionAsync({});
      setLocation(currentLocation);

      fetchNearbyEggs(
        currentLocation.coords.latitude,
        currentLocation.coords.longitude,
      );
    })();
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchEggUnlockCount();
      fetchNextRewardProgress();
    }, []),
  );

  const fetchEggUnlockCount = async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { count: eggCount } = await supabase
        .from("egg_unlocks")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id);

      setEggUnlockCount(eggCount || 0);
    } catch (err) {
      console.error("Error fetching egg count:", err);
    }
  };

  const fetchNextRewardProgress = async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setRewardProgress(null);
        return;
      }

      const [userRes, rewardsRes, unlockedRes] = await Promise.all([
        supabase.from("users").select("total_points").eq("id", user.id).single(),
        supabase
          .from("rewards")
          .select("id, title, description, points_required")
          .order("points_required", { ascending: true }),
        supabase.from("user_rewards").select("reward_id").eq("user_id", user.id),
      ]);

      if (userRes.error) {
        console.error("Reward progress: user fetch error:", userRes.error);
        setRewardProgress(null);
        return;
      }

      const totalPoints = userRes.data?.total_points ?? 0;
      const tiers = rewardsRes.data ?? [];

      // No rewards catalog yet (empty table / migration not run): match leaderboard fallback
      if (rewardsRes.error || tiers.length === 0) {
        console.warn(
          "[RewardProgress] Using fallback (rewards missing or empty).",
          rewardsRes.error
            ? { message: rewardsRes.error.message, code: rewardsRes.error.code }
            : { tierCount: tiers.length, hint: "Seed public.rewards on this Supabase project" },
        );
        setRewardProgress(fallbackRewardProgress(totalPoints));
        return;
      }

      if (unlockedRes.error) {
        console.warn(
          "[RewardProgress] Using fallback (user_rewards query failed).",
          {
            message: unlockedRes.error.message,
            code: unlockedRes.error.code,
          },
        );
        setRewardProgress(fallbackRewardProgress(totalPoints));
        return;
      }

      const unlocked = new Set(
        (unlockedRes.data ?? []).map((r) => r.reward_id),
      );

      const next = tiers.find((t) => !unlocked.has(t.id));
      if (!next) {
        setRewardProgress(null);
        return;
      }

      const unlockedTiers = tiers.filter((t) => unlocked.has(t.id));
      const prevFloor = unlockedTiers.length
        ? Math.max(...unlockedTiers.map((t) => t.points_required))
        : 0;
      const span = next.points_required - prevFloor;
      const progressPercent =
        span > 0
          ? ((totalPoints - prevFloor) / span) * 100
          : totalPoints >= next.points_required
            ? 100
            : 0;

      setRewardProgress({
        title: next.title,
        description: next.description,
        currentPoints: totalPoints,
        nextPointsRequired: next.points_required,
        progressPercent,
        accentColor: REWARD_STRIP_THEME.accent,
        textColor: REWARD_STRIP_THEME.title,
      });
    } catch (err) {
      console.error("Error fetching reward progress:", err);
      setRewardProgress(null);
    }
  };

  const fetchNearbyEggs = async (userLat: number, userLng: number) => {
    const { data, error } = await supabase.rpc("get_nearby_eggs", {
      p_lat: userLat,
      p_lng: userLng,
      p_radius_m: 10000,
    });

    if (error) {
      console.error("Error fetching eggs:", error);
    } else if (data) {
      setEggs(data);
    }
  };

  // NEW: The function that runs when they successfully click a redeemable goose
  const handleRedeem = async (egg: any) => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        Alert.alert("Error", "Please sign in to redeem");
        return;
      }

      const { data, error } = await supabase.rpc("unlock_egg", {
        p_user_id: user.id,
        p_egg_id: egg.id,
      });

      if (error) {
        console.error("Redeem error:", error);
        Alert.alert("Error", "Failed to redeem. Please try again.");
        return;
      }

      if (data === 0) {
        Alert.alert(
          "Already Redeemed",
          "You have already redeemed this goose.",
        );
        return;
      }

      // Success! Navigate to review screen
      router.push({
        pathname: "/review",
        params: { egg: JSON.stringify(egg) },
      });
    } catch (err) {
      console.error("Redeem error:", err);
      Alert.alert("Error", "Failed to redeem. Please try again.");
    }
  };

  if (errorMsg) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <Text>{errorMsg}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <HeaderNav eggCount={eggUnlockCount} />
      <View style={styles.mapWrap}>
        {/* MapView must render first: native map draws above siblings on many platforms */}
        <MapView
          style={styles.map}
          showsUserLocation={true}
          initialRegion={{
            latitude: location?.coords.latitude || 30.2672,
            longitude: location?.coords.longitude || -97.7431,
            latitudeDelta: 0.0922,
            longitudeDelta: 0.0421,
          }}
        >
        {eggs.map((egg) => (
          <Marker
            key={egg.id}
            coordinate={{
              latitude: egg.lat,
              longitude: egg.lng,
            }}
          >
            <Image
              source={require("@/assets/images/eggpin2.png")}
              style={styles.eggMarker}
            />
            {/* NEW: Added onPress to the Callout. It only triggers the redeem 
              function if they are within 0.31 miles (500 meters).
            */}
            <Callout
              tooltip
              onPress={() =>
                egg.distance_miles <= 0.31 ? handleRedeem(egg) : null
              }
            >
              <View style={styles.calloutContainer}>
                <Text style={styles.calloutTitle}>{egg.biz_name}</Text>
                <Text style={styles.calloutDescription}>
                  {egg.biz_description}
                </Text>
                <Text style={styles.calloutMeta}>
                  🪿 {egg.goose_theme} • {egg.distance_miles} miles away
                </Text>

                {/* NEW: Conditional UI for the Redeem Button */}
                {egg.distance_miles <= 0.31 ? (
                  <View style={styles.redeemButton}>
                    <Text style={styles.redeemText}>
                      🔓 Tap to Redeem Goose!
                    </Text>
                  </View>
                ) : (
                  <View style={styles.lockedButton}>
                    <Text style={styles.lockedText}>
                      🔒 Get within 500m to redeem
                    </Text>
                  </View>
                )}
              </View>
            </Callout>
          </Marker>
        ))}
        </MapView>
        {rewardProgress ? (
          <RewardProgressStrip data={rewardProgress} />
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  mapWrap: {
    flex: 1,
    position: "relative",
  },
  map: {
    flex: 1,
    width: "100%",
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  calloutContainer: {
    backgroundColor: "#FFFBFF",
    borderRadius: 8,
    padding: 12,
    width: 250,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  calloutTitle: {
    fontWeight: "800",
    fontSize: 16,
    marginBottom: 4,
    color: "#383A1A",
  },
  calloutDescription: {
    fontSize: 14,
    color: "#656743",
    marginBottom: 8,
    fontWeight: "500",
  },
  calloutMeta: {
    fontSize: 12,
    color: "#656743",
    fontWeight: "600",
    marginBottom: 10,
  },
  // NEW: Styles for the unlock/locked buttons
  redeemButton: {
    backgroundColor: "#007257",
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: "center",
  },
  redeemText: {
    color: "white",
    fontWeight: "bold",
  },
  lockedButton: {
    backgroundColor: "rgba(0, 114, 87, 0.1)",
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(0, 114, 87, 0.3)",
  },
  lockedText: {
    color: "#426982",
    fontWeight: "bold",
  },
  eggMarker: {
    width: 48,
    height: 48,
    borderRadius: 24,
    resizeMode: "cover",
    overflow: "hidden",
  },
});
