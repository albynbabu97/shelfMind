import { Ionicons } from "@expo/vector-icons";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithCredential,
  signInWithEmailAndPassword,
} from "firebase/auth";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Screen from "../components/Screen";
import { Colors } from "../constants/Colors";
import { useDialog } from "../context/DialogContext";
import { auth, db, GoogleSignin } from "../firebaseConfig";
import {
  getAuthErrorMessage,
  getGoogleSignInErrorMessage,
} from "../utils/authErrors";

export default function OnboardingScreen() {
  const { showDialog } = useDialog();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSub = Keyboard.addListener(showEvent, () =>
      setKeyboardVisible(true),
    );
    const hideSub = Keyboard.addListener(hideEvent, () =>
      setKeyboardVisible(false),
    );

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const handleAuth = async () => {
    Keyboard.dismiss();

    if (!email || !password) {
      showDialog({
        title: "Almost there",
        message: "Please enter your email and password to continue.",
        icon: "mail-outline",
      });
      return;
    }
    if (!isLogin && !name) {
      showDialog({
        title: "What's your name?",
        message:
          "Add your first name so we can personalize your reading journey.",
        icon: "person-outline",
      });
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
    } catch (error) {
      showDialog({
        title: isLogin ? "Couldn't sign you in" : "Couldn't create account",
        message: getAuthErrorMessage(error),
        icon: "alert-circle-outline",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    Keyboard.dismiss();

    // 1. THE SAFETY CHECK FOR EXPO GO
    // Now using your beautiful custom dialog instead of the ugly native alert!
    if (!GoogleSignin) {
      showDialog({
        title: "Expo Go Mode",
        message:
          "Google Sign-In is disabled while developing in Expo Go. Please use Email/Password to test, or build an APK!",
        icon: "alert-circle-outline",
      });
      return;
    }

    // 2. THE REAL NATIVE LOGIC
    try {
      await GoogleSignin.hasPlayServices();
      const response = await GoogleSignin.signIn();

      if (response.type === "success") {
        const idToken = response.data.idToken;

        if (!idToken) {
          showDialog({
            title: "Sign-in incomplete",
            message:
              "We couldn't finish connecting your Google account. Please try again.",
            icon: "alert-circle-outline",
          });
          return;
        }

        const googleCredential = GoogleAuthProvider.credential(idToken);
        const userCredential = await signInWithCredential(
          auth,
          googleCredential,
        );

        await setDoc(
          doc(db, "profiles", userCredential.user.uid),
          {
            name: userCredential.user.displayName || "Reader",
            photo: userCredential.user.photoURL || "",
            yearlyGoal: 12,
            updatedAt: serverTimestamp(),
          },
          { merge: true },
        );
      }
      // Note: If response.type is 'cancelled', it just exits silently without a popup, which is perfect UX.
    } catch (error: any) {
      showDialog({
        title: "Google sign-in failed",
        // Assuming you have getGoogleSignInErrorMessage defined in your file!
        message: getGoogleSignInErrorMessage(error),
        icon: "logo-google",
      });
    }
  };

  return (
    <Screen style={styles.screen} edges={["top"]}>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[
          styles.scrollContent,
          keyboardVisible
            ? styles.scrollContentWithKeyboard
            : styles.scrollContentCentered,
        ]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        automaticallyAdjustKeyboardInsets={Platform.OS === "ios"}
      >
        <View style={styles.headerContainer}>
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
                placeholder="Your Display Name"
                value={name}
                maxLength={7}
                onChangeText={setName}
                autoCapitalize="words"
                returnKeyType="next"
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
              returnKeyType="next"
              placeholderTextColor={Colors.textSecondary}
            />
            <View style={styles.passwordContainer}>
              <TextInput
                style={[styles.input, styles.passwordInput]}
                placeholder="Password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                returnKeyType="done"
                onSubmitEditing={handleAuth}
                placeholderTextColor={Colors.textSecondary}
              />
              <TouchableOpacity
                style={styles.passwordToggle}
                onPress={() => setShowPassword((prev) => !prev)}
                accessibilityLabel={
                  showPassword ? "Hide password" : "Show password"
                }
              >
                <Ionicons
                  name={showPassword ? "eye-off-outline" : "eye-outline"}
                  size={22}
                  color={Colors.textSecondary}
                />
              </TouchableOpacity>
            </View>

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
                Keyboard.dismiss();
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
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  flex: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    padding: 24,
  },
  scrollContentCentered: {
    justifyContent: "center",
    paddingBottom: 40,
  },
  scrollContentWithKeyboard: {
    justifyContent: "flex-start",
    paddingTop: 24,
    paddingBottom: 120,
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
  passwordContainer: {
    position: "relative",
    marginBottom: 16,
  },
  passwordInput: {
    marginBottom: 0,
    paddingRight: 48,
  },
  passwordToggle: {
    position: "absolute",
    right: 16,
    top: 0,
    height: 56,
    justifyContent: "center",
    alignItems: "center",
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
