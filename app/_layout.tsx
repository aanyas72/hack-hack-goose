import { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { Stack, router } from 'expo-router';
import { supabase } from '../lib/supabase'; // Adjust path if needed

export default function RootLayout() {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    // 1. Check if they are already logged in when the app opens
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        // Kick them to login if no session
        router.replace('/login');
      }
      setIsReady(true);
    });

    // 2. Listen for changes (like when they tap "Sign In" or "Sign Out")
    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN') {
        router.replace('/'); // Send to Map
      } else if (event === 'SIGNED_OUT') {
        router.replace('/login'); // Kick to Login
      }
    });

    // Cleanup the listener when the app closes
    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  // Show a loading spinner while we check their login status
  if (!isReady) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#FF9800" />
      </View>
    );
  }

  // If ready, load the app! (Hides the ugly top header bars)
  return <Stack screenOptions={{ headerShown: false }} />;
}