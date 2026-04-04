import { useEffect, useState } from 'react';
import { StyleSheet, View, Text } from 'react-native';
import MapView, { Marker, Callout } from 'react-native-maps'; // <-- FIX 1: Added Callout import
import * as Location from 'expo-location';
import { supabase } from '../../lib/supabase';

export default function MapScreen() {
  const [eggs, setEggs] = useState<any[]>([]);
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      // 1. Ask for location permission
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setErrorMsg('Permission to access location was denied');
        return;
      }

      // 2. Get current location
      const currentLocation = await Location.getCurrentPositionAsync({});
      setLocation(currentLocation);

      // 3. Fetch nearby eggs based on that location
      fetchNearbyEggs(currentLocation.coords.latitude, currentLocation.coords.longitude);
    })();
  }, []);

  const fetchNearbyEggs = async (userLat: number, userLng: number) => {
    // Call the custom PostGIS SQL function we created
    const { data, error } = await supabase.rpc('get_nearby_eggs', {
      p_lat: userLat,
      p_lng: userLng,
      p_radius_m: 10000, // 10,000 meters (~6 miles) radius so we can see them all
    });

    if (error) {
      console.error('Error fetching eggs:', error);
    } else if (data) {
      setEggs(data);
    }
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
            {/* Custom Pop-up Bubble */}
            <Callout tooltip>
  <View style={styles.calloutContainer}>
    <Text style={styles.calloutTitle}>{egg.biz_name}</Text>
    <Text style={styles.calloutDescription}>{egg.biz_description}</Text>
    <Text style={styles.calloutMeta}>
      🪿 {egg.goose_theme} • {egg.distance_miles} miles away
    </Text>
  </View>
</Callout>
          </Marker>
        ))}
      </MapView>
    </View>
  );
}

// FIX 3: Added all the missing Callout styles down here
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
  },
});