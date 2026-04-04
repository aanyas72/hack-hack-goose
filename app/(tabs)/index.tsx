import { useEffect, useState } from 'react';
import { StyleSheet, View, Text, Alert } from 'react-native';
import MapView, { Marker, Callout } from 'react-native-maps';
import * as Location from 'expo-location';
import { supabase } from '../../lib/supabase';

export default function MapScreen() {
  const [eggs, setEggs] = useState<any[]>([]);
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setErrorMsg('Permission to access location was denied');
        return;
      }

      const currentLocation = await Location.getCurrentPositionAsync({});
      setLocation(currentLocation);

      fetchNearbyEggs(currentLocation.coords.latitude, currentLocation.coords.longitude);
    })();
  }, []);

  const fetchNearbyEggs = async (userLat: number, userLng: number) => {
    const { data, error } = await supabase.rpc('get_nearby_eggs', {
      p_lat: userLat,
      p_lng: userLng,
      p_radius_m: 10000, 
    });

    if (error) {
      console.error('Error fetching eggs:', error);
    } else if (data) {
      setEggs(data);
    }
  };

  // NEW: The function that runs when they successfully click a redeemable goose
  const handleRedeem = (egg: any) => {
    Alert.alert(
      "Goose Unlocked! 🎉", 
      `You successfully redeemed the ${egg.goose_theme} goose from ${egg.biz_name}!`,
      [{ text: "Awesome!" }]
    );
    // You can add your Supabase 'insert into egg_unlocks' logic right here later!
  };

  if (errorMsg) {
    return (
      <View style={styles.center}>
        <Text>{errorMsg}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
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
            {/* NEW: Added onPress to the Callout. It only triggers the redeem 
              function if they are within 0.31 miles (500 meters).
            */}
            <Callout 
              tooltip 
              onPress={() => egg.distance_miles <= 0.31 ? handleRedeem(egg) : null}
            >
              <View style={styles.calloutContainer}>
                <Text style={styles.calloutTitle}>{egg.biz_name}</Text>
                <Text style={styles.calloutDescription}>{egg.biz_description}</Text>
                <Text style={styles.calloutMeta}>
                  🪿 {egg.goose_theme} • {egg.distance_miles} miles away
                </Text>

                {/* NEW: Conditional UI for the Redeem Button */}
                {egg.distance_miles <= 0.31 ? (
                  <View style={styles.redeemButton}>
                    <Text style={styles.redeemText}>🔓 Tap to Redeem Goose!</Text>
                  </View>
                ) : (
                  <View style={styles.lockedButton}>
                    <Text style={styles.lockedText}>🔒 Get within 500m to redeem</Text>
                  </View>
                )}
              </View>
            </Callout>
          </Marker>
        ))}
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    width: '100%',
    height: '100%',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  calloutContainer: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 12,
    width: 250,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  calloutTitle: {
    fontWeight: 'bold',
    fontSize: 16,
    marginBottom: 4,
  },
  calloutDescription: {
    fontSize: 14,
    color: '#444',
    marginBottom: 8,
  },
  calloutMeta: {
    fontSize: 12,
    color: '#888',
    fontWeight: '600',
    marginBottom: 10, // Added margin to space out the button
  },
  // NEW: Styles for the unlock/locked buttons
  redeemButton: {
    backgroundColor: '#4CAF50', // Nice green color
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: 'center',
  },
  redeemText: {
    color: 'white',
    fontWeight: 'bold',
  },
  lockedButton: {
    backgroundColor: '#E0E0E0', // Grayed out color
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: 'center',
  },
  lockedText: {
    color: '#757575',
    fontWeight: 'bold',
  },
});