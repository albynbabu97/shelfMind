import ProfileMenu from "@/components/ProfileMenu";
import { Image } from "react-native";
import Goal from "../../components/Goal";
import { useCallback } from "react";
import * as Picker from "expo-image-picker";
import { prepareCover } from "../../utils/coverPhoto";
import { useFocusEffect } from "expo-router";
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
import { useTheme, themed } from "@/context/Theme";
import { getBookShelf } from "../../constants/Shelves";
import { useAuth } from "../../context/AuthContext";
import { useDialog } from "../../context/DialogContext";
import { auth, db } from "../../firebaseConfig";
import { getFriendlyErrorMessage } from "../../utils/errorMessages";

export default function ProfileScreen() {
  const theme = useTheme();
  const { Colors, heading } = theme;
  const styles = getStyles(theme);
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
        <ProfileMenu logout={handleSignOut} />
        <View style={{ height: 40 }} />
      </ScrollView>
    </Screen>
  );
}

// --- STYLES ---
const getStyles = themed(({ Colors, heading, fieldStyle }) =>
  StyleSheet.create({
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
    headerTitle: {
      fontSize: 18,
      fontWeight: "bold",
      color: Colors.textPrimary,
    },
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

    label: {
      fontSize: 14,
      fontWeight: "600",
      color: Colors.textSecondary,
      marginBottom: 8,
      marginTop: 16,
    },
    input: { ...fieldStyle, marginBottom: 16 },
  }),
);
