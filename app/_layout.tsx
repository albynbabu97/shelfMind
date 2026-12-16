import { KeyboardProvider } from "react-native-keyboard-controller";
import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Colors } from "../constants/Colors";
import { AuthProvider, useAuth } from "../context/AuthContext";
import { DialogProvider } from "../context/DialogContext";

// This component handles the actual routing logic based on auth state
const InitialLayout = () => {
  const { user, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return; // Wait until Firebase checks the user's status

    const inTabsGroup = segments[0] === "(tabs)";
    const inOnboarding = segments[0] === "onboarding";

    if (!user && inTabsGroup) {
      // Redirect to onboarding if not signed in
      router.replace("/onboarding");
    } else if (user && inOnboarding) {
      // Only redirect away from onboarding — not from modals like add-book
      router.replace("/(tabs)");
    }
  }, [user, isLoading, segments]);

  // Using Stack here allows us to configure presentation styles like modals
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Colors.background },
      }}
    >
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="onboarding" />
      <Stack.Screen
        name="add-book"
        options={{
          presentation: "modal", // This triggers the bottom-up animation
          headerShown: false,
        }}
      />
    </Stack>
  );
};

// We wrap the entire app in the AuthProvider
export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <KeyboardProvider>
        <DialogProvider>
          <AuthProvider>
            <StatusBar style="dark" />
            <InitialLayout />
          </AuthProvider>
        </DialogProvider>
      </KeyboardProvider>
    </SafeAreaProvider>
  );
}
