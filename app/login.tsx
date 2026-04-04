import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { supabase } from "../lib/supabase";

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [city, setCity] = useState("");
  const [activeTab, setActiveTab] = useState<"signIn" | "signUp">("signIn");
  const [loading, setLoading] = useState(false);

  // --- SIGN IN LOGIC ---
  async function signInWithEmail() {
    // 🛑 The Bouncer: Check if fields are empty first
    if (!email || !password) {
      Alert.alert("Hold up!", "Please enter an email and password.");
      return;
    }

    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) Alert.alert("Sign In Failed", error.message);
    else router.replace("/");
    setLoading(false);
  }

  // --- SIGN UP LOGIC ---
  async function signUpWithEmail() {
    // 🛑 The Bouncer: Check if fields are empty first
    if (!displayName || !username || !city || !email || !password) {
      Alert.alert(
        "Hold up!",
        "Please fill in your display name, username, city, email, and password.",
      );
      return;
    }

    setLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          display_name: displayName,
          username,
          city,
        },
      },
    });
    if (error) Alert.alert("Sign Up Failed", error.message);
    else if (data.session) {
      Alert.alert("Success!", "Account created successfully.");
      router.replace("/");
    } else {
      Alert.alert("Check your email", "We sent you a confirmation link!");
    }
    setLoading(false);
  }
  // --- GOOGLE OAUTH LOGIC ---
  async function signInWithGoogle() {
    // Note: This requires 'expo-web-browser' and Google Cloud Console setup to work natively on mobile!
    setLoading(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
    });
    if (error) Alert.alert("Google Sign-In Failed", error.message);
    setLoading(false);
  }

  return (
    // Dismisses keyboard when you tap anywhere outside the inputs
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      {/* Pushes content up when keyboard opens */}
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.container}
      >
        {/* Allows scrolling if the screen is too small */}
        <ScrollView
          contentContainerStyle={styles.scrollContainer}
          keyboardShouldPersistTaps="handled" // Lets buttons work even if keyboard is open
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.headerContainer}>
            <Text style={styles.logo}>🪿</Text>
            <Text style={styles.header}>Wild Goose</Text>
            <Text style={styles.subHeader}>
              Find the flock. Unlock the city.
            </Text>
          </View>

          <View style={styles.card}>
            <View style={styles.tabBar}>
              <TouchableOpacity
                style={[
                  styles.tabButton,
                  activeTab === "signIn" && styles.tabButtonActive,
                ]}
                onPress={() => setActiveTab("signIn")}
              >
                <Text
                  style={[
                    styles.tabText,
                    activeTab === "signIn" && styles.tabTextActive,
                  ]}
                >
                  Sign In
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.tabButton,
                  activeTab === "signUp" && styles.tabButtonActive,
                ]}
                onPress={() => setActiveTab("signUp")}
              >
                <Text
                  style={[
                    styles.tabText,
                    activeTab === "signUp" && styles.tabTextActive,
                  ]}
                >
                  Sign Up
                </Text>
              </TouchableOpacity>
            </View>

            {activeTab === "signUp" && (
              <>
                <TextInput
                  style={styles.input}
                  onChangeText={setDisplayName}
                  value={displayName}
                  placeholder="Display name"
                  placeholderTextColor="#999"
                  autoCapitalize="words"
                />
                <TextInput
                  style={styles.input}
                  onChangeText={setUsername}
                  value={username}
                  placeholder="Username"
                  placeholderTextColor="#999"
                  autoCapitalize="none"
                />
                <TextInput
                  style={styles.input}
                  onChangeText={setCity}
                  value={city}
                  placeholder="City"
                  placeholderTextColor="#999"
                  autoCapitalize="words"
                />
              </>
            )}

            <TextInput
              style={styles.input}
              onChangeText={setEmail}
              value={email}
              placeholder="Email address"
              placeholderTextColor="#999"
              autoCapitalize="none"
              keyboardType="email-address"
            />
            <TextInput
              style={styles.input}
              onChangeText={setPassword}
              value={password}
              secureTextEntry
              placeholder="Password"
              placeholderTextColor="#999"
              autoCapitalize="none"
            />

            {loading ? (
              <ActivityIndicator
                size="large"
                color="#FF9800"
                style={styles.spinner}
              />
            ) : (
              <View style={styles.buttonContainer}>
                {activeTab === "signIn" ? (
                  <TouchableOpacity
                    style={styles.primaryButton}
                    onPress={signInWithEmail}
                  >
                    <Text style={styles.primaryButtonText}>Sign In</Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    style={styles.primaryButton}
                    onPress={signUpWithEmail}
                  >
                    <Text style={styles.primaryButtonText}>Create Account</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}

            {/* Visual Divider */}
            <View style={styles.dividerContainer}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>OR</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* Google Button */}
            <TouchableOpacity
              style={styles.googleButton}
              onPress={signInWithGoogle}
            >
              <Text style={styles.googleIcon}>G</Text>
              <Text style={styles.googleButtonText}>Continue with Google</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F3F4F6", // Lighter, modern gray background
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 24,
  },
  headerContainer: {
    alignItems: "center",
    marginBottom: 40,
  },
  logo: {
    fontSize: 64,
    marginBottom: 10,
  },
  header: {
    fontSize: 36,
    fontWeight: "900",
    color: "#111827",
    letterSpacing: -1,
  },
  subHeader: {
    fontSize: 16,
    color: "#6B7280",
    marginTop: 8,
  },
  card: {
    backgroundColor: "white",
    padding: 24,
    borderRadius: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  tabBar: {
    flexDirection: "row",
    marginBottom: 20,
    backgroundColor: "#F3F4F6",
    borderRadius: 14,
    overflow: "hidden",
  },
  tabButton: {
    flex: 1,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  tabButtonActive: {
    backgroundColor: "#FF9800",
  },
  tabText: {
    color: "#4B5563",
    fontWeight: "700",
  },
  tabTextActive: {
    color: "white",
  },
  input: {
    backgroundColor: "#F9FAFB",
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    fontSize: 16,
    color: "#111827",
  },
  buttonContainer: {
    gap: 12,
    marginTop: 8,
  },
  primaryButton: {
    backgroundColor: "#FF9800", // Changed to a nice Goose Beak Orange!
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
  },
  primaryButtonText: {
    color: "white",
    fontWeight: "700",
    fontSize: 16,
  },
  secondaryButton: {
    backgroundColor: "#FFF",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#E5E7EB",
  },
  secondaryButtonText: {
    color: "#4B5563",
    fontWeight: "700",
    fontSize: 16,
  },
  spinner: {
    marginVertical: 20,
  },
  dividerContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: "#E5E7EB",
  },
  dividerText: {
    color: "#9CA3AF",
    paddingHorizontal: 12,
    fontWeight: "600",
    fontSize: 12,
  },
  googleButton: {
    flexDirection: "row",
    backgroundColor: "#FFF",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  googleIcon: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#4285F4",
    marginRight: 10,
  },
  googleButtonText: {
    color: "#374151",
    fontWeight: "600",
    fontSize: 16,
  },
});
