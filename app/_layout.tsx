import { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { supabase } from '../lib/supabase'; // Adjust path if needed

export default function RootLayout() {
  const [isReady, setIsReady] = useState(false);
  const [session, setSession] = useState<any>(null);
  const router = useRouter();
  
  // This hook safely tracks what screen you are currently looking at
  const segments = useSegments(); 

  // 1. Initialise Supabase and listen for changes
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setIsReady(true);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // 2. The Safe Navigation Bouncer
  useEffect(() => {
    if (!isReady) return; // Don't do anything until we know their status

    // Check if the word 'login' is currently in the route
    const inLoginScreen = segments.includes('login');

    if (!session && !inLoginScreen) {
      // If they are NOT logged in, and NOT on the login screen, kick them there
      router.replace('/login');
    } else if (session && inLoginScreen) {
      // If they ARE logged in, but stuck on the login screen, send them to the Map
      router.replace('/'); 
    }
  }, [isReady, session, segments]);

  // 3. Show a spinner while the app figures out where to send them
  if (!isReady) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F3F4F6' }}>
        <ActivityIndicator size="large" color="#FF9800" />
      </View>
    );
  }

  // 4. Render the app!
  return <Stack screenOptions={{ headerShown: false }} />;
}