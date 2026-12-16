import { useDoubleBackExit } from "../../hooks/useDoubleBackExit";
import LoanBell from "../../components/LoanBell";
import type { Loan } from "../../utils/loans";
import { readingProgress } from "../../utils/reading";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
} from "firebase/firestore";
import { useEffect, useState } from "react";
import {
  FlatList,
  Pressable,
  useWindowDimensions,
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Screen from "../../components/Screen";
import { BookCover, BookRow } from "../../components/LibraryBook";
import { Colors, heading, eyebrow, surface } from "../../constants/Colors";
import { getBookShelf } from "../../constants/Shelves";
import { useAuth } from "../../context/AuthContext";
import { db } from "../../firebaseConfig";

// Define the book structure based on our save function
interface Book {
  id: string;
  title: string;
  author: string;
  coverImage: string;
  shelf: string;
  isFavorite?: boolean;
  pageCount: number;
  currentPage: number;
  rating: number;
  loan?: Loan;
}

export default function HomeScreen() {
  useDoubleBackExit();
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");

  // Real Data States
  const [books, setBooks] = useState<Book[]>([]);
  const [loadFailed, setLoadFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState({ name: "Reader", yearlyGoal: 12 });

  useEffect(() => {
    if (!user) return;

    // 1. Listen to Profile Data for the greeting
    const profileRef = doc(db, "profiles", user.uid);
    const unsubProfile = onSnapshot(profileRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setProfile({
          name: data.name || "Reader",
          yearlyGoal: data.yearlyGoal || 12,
        });
      }
    });

    // 2. Listen to the User's Library
    const booksRef = collection(db, "users", user.uid, "books");
    const q = query(booksRef, orderBy("createdAt", "desc")); // Show newest books first
    const unsubBooks = onSnapshot(
      q,
      (snapshot) => {
        const fetchedBooks = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })) as Book[];
        setBooks(fetchedBooks);
        setLoading(false);
      },
      () => {
        setLoadFailed(true);
        setLoading(false);
      },
    );

    return () => {
      unsubProfile();
      unsubBooks();
    };
  }, [user]);

  // Filter data for the UI
  const readingBooks = books.filter((book) => getBookShelf(book) === "Reading");
  const completedCount = books.filter(
    (book) => getBookShelf(book) === "Completed",
  ).length;

  // Simple search filter
  const displayedBooks = searchQuery
    ? books.filter(
        (b) =>
          b.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          b.author.toLowerCase().includes(searchQuery.toLowerCase()),
      )
    : books;

  const { width } = useWindowDimensions();
  const span = Math.min(width - 40, 640);

  const first = profile.name.trim().split(/\s+/)[0] || "Reader";
  return (
    <Screen>
      <FlatList
        data={displayedBooks}
        keyExtractor={(book) => book.id}
        renderItem={({ item }) => <BookRow book={item} />}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.page, { width: span }]}
        ListHeaderComponent={
          <>
            <View style={styles.header}>
              <View style={{ flex: 1 }}>
                <View style={styles.brand}>
                  <MaterialCommunityIcons
                    name="book-open-page-variant"
                    size={19}
                    color={Colors.primary}
                  />
                  <Text style={styles.wordmark}>ShelfMind</Text>
                </View>
                <Text style={heading} numberOfLines={1}>
                  Hello, {first}
                </Text>
              </View>
              {!loading && !loadFailed && <LoanBell books={books} />}
              <TouchableOpacity
                accessibilityLabel="Open profile"
                style={styles.avatar}
                onPress={() => router.push("/profile")}
              >
                <Text style={styles.initial}>
                  {first.charAt(0).toUpperCase()}
                </Text>
              </TouchableOpacity>
            </View>
            <View style={styles.search}>
              <MaterialCommunityIcons
                name="magnify"
                size={24}
                color={Colors.primary}
              />
              <TextInput
                placeholder="Search by title or author"
                placeholderTextColor={Colors.textSecondary}
                style={styles.field}
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
              {!!searchQuery && (
                <TouchableOpacity
                  accessibilityLabel="Clear search"
                  hitSlop={10}
                  onPress={() => setSearchQuery("")}
                >
                  <MaterialCommunityIcons
                    name="close-circle"
                    size={22}
                    color={Colors.textSecondary}
                  />
                </TouchableOpacity>
              )}
            </View>
            {!searchQuery && !loading && !loadFailed && (
              <>
                {readingBooks.length > 0 && (
                  <FlatList
                    horizontal
                    removeClippedSubviews={false}
                    data={readingBooks}
                    keyExtractor={(book) => book.id}
                    showsHorizontalScrollIndicator={false}
                    snapToInterval={span + 12}
                    decelerationRate="fast"
                    contentContainerStyle={{ gap: 12 }}
                    renderItem={({ item, index }) => {
                      const { page, total, percent } = readingProgress(item);
                      return (
                        <Pressable
                          accessibilityRole="button"
                          style={[styles.feature, { width: span }]}
                          onPress={() => router.push(`/book/${item.id}`)}
                        >
                          <View pointerEvents="none" style={styles.orbit} />
                          <View
                            pointerEvents="none"
                            style={[styles.orbit, styles.innerOrbit]}
                          />
                          <BookCover
                            book={item}
                            width={Math.min(108, span * 0.3)}
                          />
                          <View style={{ flex: 1 }}>
                            <Text style={styles.kicker}>
                              Now reading
                              {readingBooks.length > 1
                                ? ` · ${index + 1}/${readingBooks.length}`
                                : ""}
                            </Text>
                            <Text numberOfLines={2} style={styles.title}>
                              {item.title}
                            </Text>
                            <Text numberOfLines={1} style={styles.author}>
                              {item.author}
                            </Text>
                            {percent !== null && (
                              <View style={styles.track}>
                                <View
                                  style={[
                                    styles.fill,
                                    { width: `${percent}%` },
                                  ]}
                                />
                              </View>
                            )}
                            <Text style={styles.pages}>
                              Page {page}
                              {percent !== null
                                ? ` of ${total}  ·  ${percent}%`
                                : ""}
                            </Text>
                          </View>
                        </Pressable>
                      );
                    }}
                  />
                )}
                <TouchableOpacity
                  style={styles.goal}
                  onPress={() => router.push("/profile")}
                >
                  <View style={styles.trophy}>
                    <MaterialCommunityIcons
                      name="trophy"
                      size={23}
                      color={Colors.primary}
                    />
                  </View>
                  <View style={{ flex: 1, gap: 8 }}>
                    <View style={styles.goalTop}>
                      <Text style={styles.goalText}>Reading goal</Text>
                      <Text style={styles.count}>
                        {completedCount} / {profile.yearlyGoal}
                      </Text>
                    </View>
                    <View style={styles.goalTrack}>
                      <View
                        style={[
                          styles.goalFill,
                          {
                            width: `${Math.min(100, (completedCount / Math.max(1, profile.yearlyGoal)) * 100)}%`,
                          },
                        ]}
                      />
                    </View>
                  </View>
                  <MaterialCommunityIcons
                    name="chevron-right"
                    size={21}
                    color={Colors.textSecondary}
                  />
                </TouchableOpacity>
              </>
            )}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>
                {searchQuery ? "Search results" : "My library"}
              </Text>
              {!loading && (
                <Text style={styles.total}>{displayedBooks.length}</Text>
              )}
            </View>
          </>
        }
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator color={Colors.primary} />
          ) : loadFailed ? (
            <Text style={styles.hint}>
              Couldn’t load your library. Check your connection and reopen the
              app.
            </Text>
          ) : (
            <View style={styles.empty}>
              <MaterialCommunityIcons
                name={searchQuery ? "magnify" : "bookshelf"}
                size={44}
                color={Colors.primary}
              />
              <Text style={styles.sectionTitle}>
                {searchQuery ? "No matches" : "Start your library"}
              </Text>
              <Text style={styles.hint}>
                {searchQuery
                  ? "Try another title or author."
                  : "Scan a barcode or enter a title and author."}
              </Text>
              <TouchableOpacity
                style={styles.action}
                onPress={() =>
                  searchQuery ? setSearchQuery("") : router.push("/add-book")
                }
              >
                <Text style={styles.actionLabel}>
                  {searchQuery ? "Clear search" : "Add your first book"}
                </Text>
              </TouchableOpacity>
            </View>
          )
        }
      />
    </Screen>
  );
}
const styles = StyleSheet.create({
  brand: {
    flexDirection: "row",
    gap: 5,
    alignItems: "center",
    marginBottom: 3,
  },
  wordmark: {
    fontSize: 15,
    letterSpacing: -0.5,
    fontWeight: "900",
    color: Colors.primary,
  },
  orbit: {
    position: "absolute",
    width: 340,
    height: 340,
    borderRadius: 170,
    borderWidth: 28,
    borderColor: "rgba(153,255,207,0.07)",
    right: -180,
    top: -215,
  },
  innerOrbit: { right: -117, top: -152, height: 214, width: 214 },
  trophy: {
    backgroundColor: Colors.primaryLight,
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  goalTop: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 4,
    alignItems: "center",
  },
  goalTrack: {
    height: 6,
    borderRadius: 4,
    backgroundColor: Colors.inputBackground,
  },
  goalFill: { height: 6, borderRadius: 4, backgroundColor: Colors.primary },
  total: {
    fontSize: 13,
    fontWeight: "700",
    color: Colors.textSecondary,
    backgroundColor: Colors.inputBackground,
    borderRadius: 12,
    paddingVertical: 4,
    paddingHorizontal: 10,
  },
  page: { alignSelf: "center", paddingTop: 20, paddingBottom: 128 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 18,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: Colors.peach,
    alignItems: "center",
    justifyContent: "center",
  },
  initial: {
    fontSize: 22,
    color: Colors.primary,
    fontWeight: "700",
  },
  search: {
    ...surface,
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 15,
    marginBottom: 18,
  },
  field: { flex: 1, fontSize: 16, color: Colors.textPrimary, minHeight: 50 },
  feature: {
    backgroundColor: Colors.ink,
    borderRadius: 24,
    overflow: "hidden",
    padding: 18,
    flexDirection: "row",
    alignItems: "center",
    gap: 18,
  },
  kicker: {
    ...eyebrow,
    letterSpacing: 0.8,
    color: Colors.gold,
    marginBottom: 9,
  },
  title: {
    fontSize: 21,
    letterSpacing: -0.45,
    color: Colors.background,
    fontWeight: "700",
  },
  author: { color: "#D6E7DF", fontSize: 14, marginTop: 4 },
  track: {
    height: 5,
    borderRadius: 5,
    backgroundColor: "#40645E",
    marginTop: 18,
  },
  fill: { height: 5, borderRadius: 5, backgroundColor: Colors.gold },
  pages: {
    color: Colors.background,
    fontSize: 12,
    marginTop: 8,
    fontWeight: "600",
  },
  goal: {
    ...surface,
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    gap: 12,
  },
  goalText: { fontWeight: "700", fontSize: 15, color: Colors.textPrimary },
  count: { fontSize: 14, color: Colors.primary, fontWeight: "700" },
  section: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 26,
    marginBottom: 12,
  },
  sectionTitle: { ...heading, fontSize: 22 },
  empty: { alignItems: "center", gap: 12, paddingVertical: 30 },
  hint: { color: Colors.textSecondary, textAlign: "center" },
  action: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 16,
  },
  actionLabel: { color: "white", fontWeight: "700" },
});
