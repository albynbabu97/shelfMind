import AsyncStorage from "@react-native-async-storage/async-storage";
import { FirebaseApp, getApp, getApps, initializeApp } from "firebase/app";
import {
  Auth,
  getAuth,
  initializeAuth,
  Persistence,
} from "firebase/auth";
import { Firestore, getFirestore } from "firebase/firestore";
import { Platform } from "react-native";

// --- GOOGLE SIGN-IN SETUP ---
let GoogleSignin: any = null;
try {
  if (Platform.OS !== "web") {
    try {
      GoogleSignin = require("@react-native-google-signin/google-signin").GoogleSignin;
      GoogleSignin.configure({
        webClientId: "424671678941-npbetbe6vq4kf71s1udku8r5ule330q1.apps.googleusercontent.com",
      });
    } catch (error) {
      console.warn("Google Sign-In disabled: Native module not found (Expo Go).");
    }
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

// RN persistence helper — exported at runtime but not in web typings
const { getReactNativePersistence } = require("firebase/auth") as {
  getReactNativePersistence: (storage: typeof AsyncStorage) => Persistence;
};

// --- INITIALIZE FIREBASE ---
let app: FirebaseApp;
let auth: Auth;

if (getApps().length === 0) {
  // 1. First boot: Initialize app and auth with AsyncStorage
  app = initializeApp(firebaseConfig);
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage),
  });
} else {
  // 2. Fast Refresh: App is already running, just grab the existing instances!
  app = getApp();
  auth = getAuth(app);
}

// Initialize Firestore Database
const db: Firestore = getFirestore(app);

export { app, auth, db, GoogleSignin };