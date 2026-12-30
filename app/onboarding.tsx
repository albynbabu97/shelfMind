import { useDoubleBackExit } from "../hooks/useDoubleBackExit";
import FormScroll from "../components/FormScroll";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  getAdditionalUserInfo,
  signInWithCredential,
  signInWithEmailAndPassword,
} from "firebase/auth";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Screen from "../components/Screen";
import { useTheme, themed } from "@/context/Theme";
import { useDialog } from "../context/DialogContext";
import { auth, db, GoogleSignin } from "../firebaseConfig";
import {
  getAuthErrorMessage,
  getGoogleSignInErrorMessage,
} from "../utils/authErrors";

export default function OnboardingScreen() {
  const theme = useTheme();
  const { Colors } = theme;
  const styles = getStyles(theme);
  useDoubleBackExit();
  const { showDialog } = useDialog();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const handleAuth = async () => {
    Keyboard.dismiss();

    if (!email || !password) {
      showDialog({
        title: "Almost there",
        message: "Please enter your email and password to continue.",
        icon: "email-outline",
      });
      return;
    }
    if (!isLogin && !name) {
      showDialog({
        title: "What's your name?",
        message:
          "Add your first name so we can personalize your reading journey.",
        icon: "account-outline",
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
        icon: "alert-circle",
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
        icon: "alert-circle",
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
            icon: "alert-circle",
          });
          return;
        }

        const googleCredential = GoogleAuthProvider.credential(idToken);
        const userCredential = await signInWithCredential(
          auth,
          googleCredential,
        );

        if (getAdditionalUserInfo(userCredential)?.isNewUser)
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
        icon: "google",
      });
    }
  };

  return (
    <Screen style={styles.screen} edges={["top"]}>
      <FormScroll
        style={styles.flex}
        contentContainerStyle={[
          styles.scrollContent,
          styles.scrollContentCentered,
        ]}
      >
        <View style={styles.headerContainer}>
          <View style={styles.logo}>
            <MaterialCommunityIcons
              name="book-open-page-variant"
              size={42}
              color="white"
            />
          </View>
          <Text style={styles.title}>ShelfMind</Text>
          <Text style={styles.subtitle}>
            Your books, notes and favorite lines.
          </Text>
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
              <MaterialCommunityIcons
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

          {/* <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>OR</Text>
            <View style={styles.dividerLine} />
          </View>

          <TouchableOpacity
            style={styles.googleButton}
            onPress={handleGoogleSignIn}
          >
            <MaterialCommunityIcons
              name="google"
              size={20}
              color={Colors.textPrimary}
              style={{ marginRight: 12 }}
            />
            <Text style={styles.googleButtonText}>Continue with Google</Text>
          </TouchableOpacity> */}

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
      </FormScroll>
    </Screen>
  );
}

const getStyles = themed(({ Colors, fieldStyle }) =>
  StyleSheet.create({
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
    logo: {
      backgroundColor: Colors.button,
      height: 78,
      width: 78,
      borderRadius: 25,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 16,
      boxShadow: "0 6px 16px rgba(206,56,38,.2)",
    },
    headerContainer: { alignItems: "center", marginBottom: 40 },
    title: {
      letterSpacing: -0.7,
      fontSize: 38,
      fontWeight: "900",
      color: Colors.textPrimary,
      marginBottom: 8,
    },
    subtitle: { fontSize: 16, color: Colors.textSecondary },
    formContainer: { width: "100%" },
    input: { ...fieldStyle, marginBottom: 16 },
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
      backgroundColor: Colors.button,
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
    dividerLine: {
      flex: 1,
      height: 1,
      backgroundColor: Colors.inputBackground,
    },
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
    toggleText: {
      color: Colors.textSecondary,
      fontSize: 14,
      fontWeight: "600",
    },
  }),
);
