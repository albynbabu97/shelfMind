import { Ionicons } from "@expo/vector-icons"; // Added for Icons
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from "firebase/auth";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Screen from "../components/Screen";
import { Colors } from "../constants/Colors";
import { auth, db } from "../firebaseConfig";

export default function OnboardingScreen() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);

  const handleAuth = async () => {
    if (!email || !password) {
      Alert.alert("Hold up!", "Please enter an email and password.");
      return;
    }
    if (!isLogin && !name) {
      Alert.alert("Hold up!", "Please enter your name.");
      return;
    }
    setLoading(true);
    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        const userCredential = await createUserWithEmailAndPassword(
          auth,
          email,
          password,
        );
        await setDoc(doc(db, "profiles", userCredential.user.uid), {
          name: name.trim(),
          photo: "",
          yearlyGoal: 12,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error: any) {
      Alert.alert("Authentication Failed", error.message);
    } finally {
      setLoading(false);
    }
  };

  // Mock Google function for Expo Go
  const handleGoogleSignIn = () => {
    Alert.alert(
      "Expo Go Limitation",
      "Google Sign-In requires a custom native build. For now, please test using the Email & Password method!",
    );
  };

  return (
    <Screen style={styles.container} edges={["top", "bottom"]}>
      <View style={styles.headerContainer}>
        {/* NEW BOOK ICON */}
        <Ionicons
          name="book"
          size={56}
          color={Colors.primary}
          style={{ marginBottom: 16 }}
        />
        <Text style={styles.title}>ShelfMind</Text>
        <Text style={styles.subtitle}>Your personal reading companion</Text>
      </View>

      <View style={styles.formContainer}>
        {!isLogin && (
          <TextInput
            style={styles.input}
            placeholder="Your First Name"
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
            placeholderTextColor={Colors.textSecondary}
          />
        )}
        <TextInput
          style={styles.input}
          placeholder="Email address"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          placeholderTextColor={Colors.textSecondary}
        />
        <TextInput
          style={styles.input}
          placeholder="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          placeholderTextColor={Colors.textSecondary}
        />

        <TouchableOpacity
          style={styles.button}
          onPress={handleAuth}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>
              {isLogin ? "Sign In" : "Create Account"}
            </Text>
          )}
        </TouchableOpacity>

        {/* NEW GOOGLE SIGN-IN SECTION */}
        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>OR</Text>
          <View style={styles.dividerLine} />
        </View>

        <TouchableOpacity
          style={styles.googleButton}
          onPress={handleGoogleSignIn}
        >
          <Ionicons
            name="logo-google"
            size={20}
            color={Colors.textPrimary}
            style={{ marginRight: 12 }}
          />
          <Text style={styles.googleButtonText}>Continue with Google</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => {
            setIsLogin(!isLogin);
            setName("");
          }}
          style={styles.toggleButton}
        >
          <Text style={styles.toggleText}>
            {isLogin
              ? "Don't have an account? Sign Up"
              : "Already have an account? Sign In"}
          </Text>
        </TouchableOpacity>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    padding: 24,
    justifyContent: "center",
  },
  headerContainer: { alignItems: "center", marginBottom: 40 },
  title: {
    fontSize: 36,
    fontWeight: "700",
    color: Colors.textPrimary,
    marginBottom: 8,
  },
  subtitle: { fontSize: 16, color: Colors.textSecondary },
  formContainer: { width: "100%" },
  input: {
    backgroundColor: Colors.inputBackground,
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 56,
    marginBottom: 16,
    fontSize: 16,
    color: Colors.textPrimary,
  },
  button: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    height: 56,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 8,
  },
  buttonText: { color: "#fff", fontSize: 18, fontWeight: "bold" },

  // New Google Styles
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 24,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: Colors.inputBackground },
  dividerText: {
    marginHorizontal: 16,
    color: Colors.textSecondary,
    fontWeight: "bold",
  },
  googleButton: {
    flexDirection: "row",
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.inputBackground,
    borderRadius: 12,
    height: 56,
    justifyContent: "center",
    alignItems: "center",
  },
  googleButtonText: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: "bold",
  },

  toggleButton: { marginTop: 24, alignItems: "center", padding: 8 },
  toggleText: { color: Colors.textSecondary, fontSize: 14, fontWeight: "600" },
});
