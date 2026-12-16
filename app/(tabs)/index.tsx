import LoanBell from "../../components/LoanBell";
import type { Loan } from "../../utils/loans";
import { readingProgress } from "../../utils/reading";
import { Ionicons } from "@expo/vector-icons";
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
import { Colors, heading, eyebrow, serif } from "../../constants/Colors";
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
                <Text style={eyebrow}>ShelfMind</Text>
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
              <Ionicons name="search" size={21} color={Colors.textSecondary} />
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
                  <Ionicons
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
                  <Ionicons
                    name="trophy-outline"
                    size={20}
                    color={Colors.primary}
                  />
                  <Text style={styles.goalText}>Reading goal</Text>
                  <Text style={styles.count}>
                    {completedCount} / {profile.yearlyGoal} books
                  </Text>
                  <Ionicons
                    name="chevron-forward"
                    size={16}
                    color={Colors.primary}
                  />
                </TouchableOpacity>
              </>
            )}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>
                {searchQuery ? "Search results" : "My library"}
              </Text>
              {!loading && (
                <Text style={styles.count}>{displayedBooks.length}</Text>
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
              <Ionicons
                name={searchQuery ? "search-outline" : "library-outline"}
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
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  initial: {
    fontFamily: serif,
    fontSize: 22,
    color: Colors.primary,
    fontWeight: "700",
  },
  search: {
    backgroundColor: Colors.cardBackground,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
    paddingHorizontal: 16,
    marginBottom: 20,
  },
  field: { flex: 1, fontSize: 16, color: Colors.textPrimary, minHeight: 50 },
  feature: {
    backgroundColor: Colors.ink,
    borderRadius: 23,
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
    fontFamily: serif,
    fontSize: 22,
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
    marginTop: 12,
    borderRadius: 16,
    backgroundColor: Colors.primaryLight,
    padding: 15,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  goalText: { fontWeight: "600", color: Colors.ink, flex: 1 },
  count: { fontSize: 14, color: Colors.primary, fontWeight: "700" },
  section: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 25,
    marginBottom: 4,
  },
  sectionTitle: { ...heading, fontSize: 24 },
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
