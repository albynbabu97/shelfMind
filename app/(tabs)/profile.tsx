import { Ionicons } from "@expo/vector-icons";
import { signOut } from "firebase/auth";
import { collection, doc, onSnapshot, updateDoc } from "firebase/firestore";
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
import { Colors } from "../../constants/Colors";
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

        // Sync edit form if not currently editing
        if (!isEditing) {
          setEditName(data.name || "Reader");
          setEditGoal(data.yearlyGoal?.toString() || "12");
        }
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
  }, [user, isEditing]);

  const handleSaveProfile = async () => {
    if (!user) return;
    if (!editName.trim()) {
      showDialog({
        title: "Name required",
        message: "Please enter your name before saving.",
        icon: "person-outline",
      });
      return;
    }

    setIsSaving(true);
    try {
      await updateDoc(doc(db, "profiles", user.uid), {
        name: editName.trim(),
        yearlyGoal: parseInt(editGoal) || 12,
        updatedAt: new Date(),
      });
      setIsEditing(false);
    } catch (error) {
      showDialog({
        title: "Couldn't save profile",
        message: getFriendlyErrorMessage(
          error,
          "We couldn't update your profile. Please try again.",
        ),
        icon: "alert-circle-outline",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleSignOut = () => {
    showDialog({
      title: "Sign out?",
      message: "You can sign back in anytime to pick up where you left off.",
      icon: "log-out-outline",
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

  // Calculate Progress for the UI
  const progressPercent =
    profile.yearlyGoal > 0
      ? Math.min(Math.round((completedCount / profile.yearlyGoal) * 100), 100)
      : 0;

  // --- RENDER EDIT MODE ---
  if (isEditing) {
    return (
      <Screen style={styles.container}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => setIsEditing(false)}>
            <Text style={styles.headerButton}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Edit Profile</Text>
          <TouchableOpacity onPress={handleSaveProfile} disabled={isSaving}>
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
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {editName ? editName.charAt(0).toUpperCase() : "?"}
            </Text>
          </View>
        </View>

        <Text style={styles.label}>Display Name</Text>
        <TextInput
          style={styles.input}
          value={editName}
          maxLength={7}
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
      </Screen>
    );
  }

  // --- RENDER VIEW MODE ---
  return (
    <Screen>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {/* Edit Button */}
        <View style={{ alignItems: "flex-end", marginBottom: 16 }}>
          <TouchableOpacity onPress={() => setIsEditing(true)}>
            <Text
              style={{
                color: Colors.primary,
                fontWeight: "bold",
                fontSize: 16,
              }}
            >
              Edit
            </Text>
          </TouchableOpacity>
        </View>

        {/* HEADER: Avatar and Info */}
        <View style={styles.header}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {profile.name ? profile.name.charAt(0).toUpperCase() : "?"}
            </Text>
          </View>
          <Text style={styles.name}>{profile.name}</Text>
          <Text style={styles.email}>{user?.email}</Text>
        </View>

        {/* YEARLY GOAL CARD */}
        <View style={styles.goalCard}>
          <View style={styles.goalHeaderRow}>
            <Text style={styles.cardTitle}>Yearly Goal</Text>
            <Text style={styles.progressPercent}>{progressPercent}%</Text>
          </View>

          <View style={styles.progressTrack}>
            <View
              style={[styles.progressFill, { width: `${progressPercent}%` }]}
            />
          </View>

          <Text style={styles.goalSubtext}>
            {completedCount > profile.yearlyGoal
              ? "You've read more books than your goal!"
              : `${completedCount} of ${profile.yearlyGoal} books read`}
          </Text>
        </View>

        {/* PREFERENCES MENU */}
        <Text style={styles.sectionTitle}>Preferences</Text>
        <View style={styles.menuContainer}>
          <View style={styles.menuItem}>
            <Ionicons
              name="notifications-outline"
              size={24}
              color={Colors.textPrimary}
            />
            <Text style={styles.menuText}>Notifications</Text>
            <Text style={styles.menuValue}>On</Text>
          </View>
          <View style={styles.menuItem}>
            <Ionicons
              name="color-palette-outline"
              size={24}
              color={Colors.textPrimary}
            />
            <Text style={styles.menuText}>App Theme</Text>
            <Text style={styles.menuValue}>Light</Text>
          </View>
        </View>

        {/* ACCOUNT MENU */}
        <Text style={styles.sectionTitle}>Account</Text>
        <View style={styles.menuContainer}>
          <View style={styles.menuItem}>
            <Ionicons
              name="cloud-done-outline"
              size={24}
              color={Colors.textPrimary}
            />
            <Text style={styles.menuText}>Cloud Sync</Text>
            <Text style={styles.menuValue}>Active</Text>
          </View>

          <TouchableOpacity style={styles.menuItem} onPress={handleSignOut}>
            <Ionicons
              name="log-out-outline"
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
    backgroundColor: Colors.background,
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
    fontSize: 24,
    fontWeight: "bold",
    color: Colors.textPrimary,
    marginBottom: 4,
  },
  email: { fontSize: 14, color: Colors.textSecondary },

  goalCard: {
    backgroundColor: Colors.cardBackground,
    borderRadius: 16,
    padding: 20,
    marginBottom: 32,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  goalHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  cardTitle: { fontSize: 18, fontWeight: "bold", color: Colors.textPrimary },
  progressPercent: { fontSize: 24, fontWeight: "900", color: Colors.primary },
  progressTrack: {
    height: 10,
    backgroundColor: Colors.inputBackground,
    borderRadius: 5,
    marginBottom: 12,
  },
  progressFill: {
    height: 10,
    backgroundColor: Colors.success,
    borderRadius: 5,
  },
  goalSubtext: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: "center",
    fontWeight: "600",
  },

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
  input: {
    backgroundColor: Colors.inputBackground,
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 50,
    fontSize: 16,
    color: Colors.textPrimary,
    marginBottom: 16,
  },
});
