import { Image } from "react-native";
import Goal from "../../components/Goal";
import { useCallback } from "react";
import * as Picker from "expo-image-picker";
import { prepareCover } from "../../utils/coverPhoto";
import { router, useFocusEffect } from "expo-router";
import EditButton from "../../components/EditButton";
import FormScroll from "../../components/FormScroll";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { signOut } from "firebase/auth";
import { collection, doc, onSnapshot, setDoc } from "firebase/firestore";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Screen from "../../components/Screen";
import { Colors, heading, fieldStyle } from "../../constants/Colors";
import { getBookShelf } from "../../constants/Shelves";
import { useAuth } from "../../context/AuthContext";
import { useDialog } from "../../context/DialogContext";
import { auth, db } from "../../firebaseConfig";
import { getFriendlyErrorMessage } from "../../utils/errorMessages";

export default function ProfileScreen() {
  const { user } = useAuth();
  const { showDialog } = useDialog();

  // States
  const [profile, setProfile] = useState({
    name: "Reader",
    yearlyGoal: 12,
    photo: "",
  });
  const [completedCount, setCompletedCount] = useState(0);
  const [loading, setLoading] = useState(true);

  // Edit Mode States
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editGoal, setEditGoal] = useState("12");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!user) return;

    // 1. Listen to Profile Data
    const profileRef = doc(db, "profiles", user.uid);
    const unsubProfile = onSnapshot(profileRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setProfile({
          name: data.name || "Reader",
          yearlyGoal: data.yearlyGoal || 12,
          photo: data.photo || "",
        });
      }
    });

    // 2. Listen to Books to calculate "Completed" count
    const booksRef = collection(db, "users", user.uid, "books");
    const unsubBooks = onSnapshot(booksRef, (snapshot) => {
      // Filter the books locally to count how many have the 'Completed' shelf
      const completed = snapshot.docs.filter(
        (doc) => getBookShelf(doc.data()) === "Completed",
      ).length;
      setCompletedCount(completed);
      setLoading(false);
    });

    return () => {
      unsubProfile();
      unsubBooks();
    };
  }, [user]);

  const [photo, setPhoto] = useState("");
  const [picking, setPicking] = useState(false);
  useFocusEffect(useCallback(() => () => setIsEditing(false), []));
  function beginEdit() {
    setEditName(profile.name);
    setEditGoal(String(profile.yearlyGoal));
    setPhoto(profile.photo);
    setIsEditing(true);
  }
  async function choosePhoto() {
    setPicking(true);
    try {
      const result = await Picker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 1,
      });
      if (!result.canceled) setPhoto(await prepareCover(result.assets[0]));
    } catch {
      showDialog({
        title: "Couldn’t load photo",
        message: "Try choosing a different image from your gallery.",
        icon: "alert-circle",
      });
    } finally {
      setPicking(false);
    }
  }

  const handleSaveProfile = async () => {
    if (!user) return;
    if (!editName.trim()) {
      showDialog({
        title: "Name required",
        message: "Please enter your name before saving.",
        icon: "account-outline",
      });
      return;
    }

    setIsSaving(true);
    try {
      await setDoc(
        doc(db, "profiles", user.uid),
        {
          name: editName.trim(),
          photo,
          yearlyGoal: parseInt(editGoal) || 12,
          updatedAt: new Date(),
        },
        { merge: true },
      );
      setIsEditing(false);
    } catch (error) {
      showDialog({
        title: "Couldn't save profile",
        message: getFriendlyErrorMessage(
          error,
          "We couldn't update your profile. Please try again.",
        ),
        icon: "alert-circle",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleSignOut = () => {
    showDialog({
      title: "Sign out?",
      message: "You can sign back in anytime to pick up where you left off.",
      icon: "logout",
      actions: [
        { label: "Stay", style: "cancel" },
        {
          label: "Sign Out",
          style: "destructive",
          onPress: () => signOut(auth),
        },
      ],
    });
  };

  if (loading) {
    return (
      <Screen style={styles.centerContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </Screen>
    );
  }

  // --- RENDER EDIT MODE ---
  if (isEditing) {
    return (
      <Screen>
        <FormScroll
          contentContainerStyle={[styles.container, { paddingBottom: 128 }]}
        >
          <View style={styles.headerRow}>
            <TouchableOpacity onPress={() => setIsEditing(false)}>
              <Text style={styles.headerButton}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Edit Profile</Text>
            <TouchableOpacity
              onPress={handleSaveProfile}
              disabled={isSaving || picking}
            >
              {isSaving ? (
                <ActivityIndicator size="small" color={Colors.primary} />
              ) : (
                <Text
                  style={[
                    styles.headerButton,
                    { color: Colors.primary, fontWeight: "bold" },
                  ]}
                >
                  Save
                </Text>
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.avatarEditContainer}>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={choosePhoto}
              disabled={picking || isSaving}
              style={{ alignItems: "center", gap: 8 }}
            >
              <View style={styles.avatar}>
                <Image
                  source={
                    photo
                      ? { uri: photo }
                      : require("../../assets/images/avatar.jpg")
                  }
                  style={{ width: "100%", height: "100%", borderRadius: 100 }}
                />
              </View>
              <Text style={{ fontWeight: "700", color: Colors.primary }}>
                {picking ? "Preparing photo…" : "Change photo"}
              </Text>
            </TouchableOpacity>
            {!!photo && (
              <TouchableOpacity
                disabled={picking || isSaving}
                onPress={() => setPhoto("")}
                style={{ padding: 12 }}
              >
                <Text style={{ color: Colors.destructive }}>Remove photo</Text>
              </TouchableOpacity>
            )}
          </View>
          <Text style={styles.label}>Display Name</Text>
          <TextInput
            style={styles.input}
            value={editName}
            maxLength={60}
            onChangeText={setEditName}
            placeholderTextColor={Colors.textSecondary}
          />

          <Text style={styles.label}>Yearly Reading Goal</Text>
          <TextInput
            style={styles.input}
            value={editGoal}
            onChangeText={setEditGoal}
            keyboardType="numeric"
            placeholderTextColor={Colors.textSecondary}
          />
        </FormScroll>
      </Screen>
    );
  }

  // --- RENDER VIEW MODE ---
  return (
    <Screen>
      <ScrollView
        contentContainerStyle={[styles.container, { paddingBottom: 124 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <Text style={heading}>Profile</Text>
          <EditButton label="Edit profile" onPress={beginEdit} />
        </View>
        {/* HEADER: Avatar and Info */}
        <View style={styles.header}>
          <View style={styles.avatar}>
            <Image
              source={
                profile.photo
                  ? { uri: profile.photo }
                  : require("../../assets/images/avatar.jpg")
              }
              style={{ width: "100%", height: "100%", borderRadius: 100 }}
            />
          </View>
          <Text style={styles.name}>{profile.name}</Text>
          <Text style={styles.email}>{user?.email}</Text>
        </View>

        <Goal count={completedCount} target={profile.yearlyGoal} />
        <TouchableOpacity
          style={[
            styles.menuItem,
            {
              marginVertical: 18,
              borderRadius: 20,
              backgroundColor: "#FFFFFFBE",
              padding: 16,
            },
          ]}
          onPress={() => router.push("/activity")}
        >
          <MaterialCommunityIcons
            name="calendar-month"
            size={25}
            color={Colors.primary}
          />
          <Text style={[styles.menuText, { flex: 1 }]}>
            Reading activity & reminders
          </Text>
          <MaterialCommunityIcons
            name="chevron-right"
            size={22}
            color={Colors.primary}
          />
        </TouchableOpacity>
        {/* ACCOUNT MENU */}
        <Text style={styles.sectionTitle}>Account</Text>
        <View style={styles.menuContainer}>
          <View style={styles.menuItem}>
            <MaterialCommunityIcons
              name="cloud-check-outline"
              size={24}
              color={Colors.textPrimary}
            />
            <Text style={styles.menuText}>Cloud Sync</Text>
            <Text style={styles.menuValue}>Active</Text>
          </View>

          <TouchableOpacity style={styles.menuItem} onPress={handleSignOut}>
            <MaterialCommunityIcons
              name="logout"
              size={24}
              color={Colors.destructive}
            />
            <Text style={[styles.menuText, { color: Colors.destructive }]}>
              Sign Out
            </Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </Screen>
  );
}

// --- STYLES ---
const styles = StyleSheet.create({
  container: {
    padding: 24,
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "transparent",
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 32,
  },
  headerTitle: { fontSize: 18, fontWeight: "bold", color: Colors.textPrimary },
  headerButton: { fontSize: 16, color: Colors.textSecondary },
  header: { alignItems: "center", marginBottom: 32 },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: Colors.primaryLight,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  avatarText: { fontSize: 40, fontWeight: "bold", color: Colors.primary },
  avatarEditContainer: { alignItems: "center", marginBottom: 24 },
  name: {
    ...heading,
    fontWeight: "bold",
    color: Colors.textPrimary,
    marginBottom: 4,
  },
  email: { fontSize: 14, color: Colors.textSecondary },

  sectionTitle: {
    fontSize: 14,
    fontWeight: "bold",
    color: Colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 8,
    marginLeft: 8,
  },
  menuContainer: {
    backgroundColor: Colors.cardBackground,
    borderRadius: 16,
    overflow: "hidden",
    marginBottom: 24,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.inputBackground,
  },
  menuText: {
    flex: 1,
    fontSize: 16,
    fontWeight: "600",
    color: Colors.textPrimary,
    marginLeft: 16,
  },
  menuValue: { fontSize: 14, color: Colors.textSecondary, fontWeight: "500" },

  label: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.textSecondary,
    marginBottom: 8,
    marginTop: 16,
  },
  input: { ...fieldStyle, marginBottom: 16 },
});
