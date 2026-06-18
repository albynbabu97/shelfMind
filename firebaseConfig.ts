import AsyncStorage from "@react-native-async-storage/async-storage";
import { getApp, getApps, initializeApp } from "firebase/app";
import { getReactNativePersistence, initializeAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { Platform } from "react-native";

// --- GOOGLE SIGN-IN SETUP ---
let GoogleSignin: any = null;
try {
  if (Platform.OS !== "web") {
    GoogleSignin =
      require("@react-native-google-signin/google-signin").GoogleSignin;
    GoogleSignin.configure({
      webClientId:
        "424671678941-npbetbe6vq4kf71s1udku8r5ule330q1.apps.googleusercontent.com",
    });
  }
} catch (e) {
  console.warn(
    "Google Sign-In is not supported in Expo Go. Skipping initialization.",
  );
}

// --- FIREBASE CONFIGURATION ---
const firebaseConfig = {
  apiKey: "AIzaSyAznJ78WkAL3an12wJYuMZb77xfqdkUNfQ",
  authDomain: "expenz-tracker.firebaseapp.com",
  projectId: "expenz-tracker",
  storageBucket: "expenz-tracker.firebasestorage.app",
  messagingSenderId: "424671678941",
  appId: "1:424671678941:web:5074715c194b592e22e634",
};

// --- INITIALIZE FIREBASE ---
// This prevents Firebase from initializing multiple times and crashing
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Initialize Auth with AsyncStorage persistence so users stay logged in
const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});

// Initialize Firestore Database
const db = getFirestore(app);

export { app, auth, db, GoogleSignin };
