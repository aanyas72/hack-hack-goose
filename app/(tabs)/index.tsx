import { HeaderNav } from "@/components/header-nav";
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

export default function MapScreen() {
  const [eggs, setEggs] = useState<any[]>([]);
  const [location, setLocation] = useState<Location.LocationObject | null>(
    null,
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [eggUnlockCount, setEggUnlockCount] = useState(0);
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

  const fetchNearbyEggs = async (userLat: number, userLng: number) => {
    try {
      const { data, error } = await supabase.rpc("get_nearby_eggs", {
        p_lat: userLat,
        p_lng: userLng,
        p_radius_m: 10000,
      });

      if (error) {
        console.error("Error fetching eggs:", error);
        return;
      }

      if (!data || data.length === 0) {
        setEggs([]);
        return;
      }

      // Extract unique business IDs
      const businessIds = [...new Set(data.map((egg: any) => egg.business_id))];

      // Fetch business data (including asset_url)
      const { data: businesses, error: businessError } = await supabase
        .from("businesses")
        .select("id, asset_url")
        .in("id", businessIds);

      if (businessError) {
        console.error("Error fetching businesses:", businessError);
        setEggs(data); // Fall back to eggs without images
        return;
      }

      // Create a map of business_id -> asset_url
      const businessMap = businesses.reduce((acc: any, biz: any) => {
        acc[biz.id] = biz.asset_url;
        return acc;
      }, {});

      // Merge asset_url into eggs
      const eggsWithImages = data.map((egg: any) => ({
        ...egg,
        asset_url: businessMap[egg.business_id] || null,
      }));

      setEggs(eggsWithImages);
    } catch (err) {
      console.error("Error in fetchNearbyEggs:", err);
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
                {/* Image Section */}
                {egg.asset_url ? (
                  <Image
                    source={{ uri: egg.asset_url }}
                    style={styles.calloutImage}
                  />
                ) : (
                  <View
                    style={[
                      styles.calloutImage,
                      styles.calloutImagePlaceholder,
                    ]}
                  />
                )}

                {/* Content Section */}
                <View style={styles.calloutContent}>
                  <Text style={styles.calloutTitle}>{egg.biz_name}</Text>
                  <Text style={styles.calloutDescription} numberOfLines={2}>
                    {egg.biz_description}
                  </Text>
                  <Text style={styles.calloutMeta}>
                    {egg.goose_theme} • {egg.distance_miles.toFixed(2)} mi
                  </Text>

                  {/* Conditional UI for the Redeem Button */}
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
              </View>
            </Callout>
          </Marker>
        ))}
      </MapView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
    borderRadius: 12,
    overflow: "hidden",
    width: 280,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
  calloutImage: {
    width: "100%",
    height: 140,
    resizeMode: "cover",
    backgroundColor: "#f0f0f0",
  },
  calloutImagePlaceholder: {
    backgroundColor: "#e8e8e8",
  },
  calloutContent: {
    padding: 16,
  },
  calloutTitle: {
    fontWeight: "800",
    fontSize: 18,
    marginBottom: 6,
    color: "#383A1A",
    letterSpacing: -0.3,
  },
  calloutDescription: {
    fontSize: 13,
    color: "#656743",
    marginBottom: 10,
    fontWeight: "500",
    lineHeight: 18,
  },
  calloutMeta: {
    fontSize: 12,
    color: "#008B5E",
    fontWeight: "600",
    marginBottom: 12,
  },
  // NEW: Styles for the unlock/locked buttons
  redeemButton: {
    backgroundColor: "#007257",
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  redeemText: {
    color: "white",
    fontWeight: "700",
    fontSize: 13,
  },
  lockedButton: {
    backgroundColor: "rgba(0, 114, 87, 0.08)",
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(0, 114, 87, 0.25)",
  },
  lockedText: {
    color: "#426982",
    fontWeight: "600",
    fontSize: 12,
  },
  eggMarker: {
    width: 48,
    height: 48,
    borderRadius: 24,
    resizeMode: "cover",
    overflow: "hidden",
  },
});
