import { reader } from "@/utils/native";
import { Image } from "react-native";
import { useDoubleBackExit } from "../../hooks/useDoubleBackExit";
import LoanBell from "../../components/LoanBell";
import type { Loan } from "../../utils/loans";
import Goal from "../../components/Goal";
import { useToday } from "../../hooks/useToday";
import { stats, Days } from "../../utils/activity";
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
import { useTheme, themed } from "@/context/Theme";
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
  const theme = useTheme();
  const { Colors, heading, surface } = theme;
  const styles = getStyles(theme);
  useDoubleBackExit();
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");

  // Real Data States
  const [books, setBooks] = useState<Book[]>([]);
  const [loadFailed, setLoadFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const today = useToday();
  const [days, setDays] = useState<Days>({});
  const { streak } = stats(days, today);
  const [profile, setProfile] = useState({
    name: "Reader",
    photo: "",
    yearlyGoal: 12,
  });

  useEffect(() => {
    if (!user) return;

    // 1. Listen to Profile Data for the greeting
    const profileRef = doc(db, "profiles", user.uid);
    const unsubProfile = onSnapshot(profileRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setDays(data.readingDays ?? {});
        setProfile({
          photo: data.photo || "",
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

  const current = readingBooks[0];
  const progress = current ? readingProgress(current) : null;
  const widget = JSON.stringify({
    title: current?.title,
    miniPage: progress
      ? progress.percent === null
        ? String(progress.page)
        : progress.percent + "%"
      : "—",
    miniUnit: progress ? (progress.percent === null ? "page" : "read") : "",
    miniGoal: completedCount + "/" + profile.yearlyGoal,
    progress: progress
      ? "Page " +
        progress.page +
        (progress.total ? " of " + progress.total : "")
      : "Add a book to Reading",
    streak,
    last: Object.keys(days).sort().at(-1),
    goal: completedCount + " of " + profile.yearlyGoal + " books",
  });
  useEffect(() => {
    if (user && !loading && !loadFailed)
      void reader?.widgets(widget).catch(() => {});
  }, [user, loading, loadFailed, widget]);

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
        data={searchQuery ? displayedBooks : displayedBooks.slice(0, 2)}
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
                  Hello, {first} 👋
                </Text>
              </View>
              {!loading && !loadFailed && <LoanBell books={books} />}
              <TouchableOpacity
                accessibilityLabel="Open profile"
                style={styles.avatar}
                onPress={() => router.push("/profile")}
              >
                <Image
                  source={
                    profile.photo
                      ? { uri: profile.photo }
                      : require("../../assets/images/avatar.jpg")
                  }
                  style={{ width: "100%", height: "100%", borderRadius: 100 }}
                />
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
                <View
                  style={{ flexDirection: "row", gap: 9, marginBottom: 16 }}
                >
                  {(
                    [
                      [
                        "Finished",
                        completedCount,
                        "check-circle",
                        theme.dark ? "#C7B9FF" : "#7252CF",
                      ],
                      [
                        "Reading",
                        readingBooks.length,
                        "book-open-page-variant",
                        theme.dark ? "#9EBAFF" : "#3564D9",
                      ],
                      [
                        "Day streak",
                        streak,
                        "fire",
                        theme.dark ? "#FFA895" : "#D44E39",
                      ],
                    ] as const
                  ).map(([label, value, icon, color]) => (
                    <TouchableOpacity
                      key={label}
                      accessibilityRole="button"
                      onPress={() =>
                        label === "Day streak"
                          ? router.push("/activity")
                          : router.push({
                              pathname: "/bookmarks/[shelf]",
                              params: {
                                shelf:
                                  label === "Finished"
                                    ? "Completed"
                                    : "Reading",
                              },
                            })
                      }
                      style={{
                        ...surface,
                        flex: 1,
                        paddingVertical: 14,
                        alignItems: "center",
                        gap: 5,
                      }}
                    >
                      <MaterialCommunityIcons
                        name={icon}
                        color={color}
                        size={24}
                      />
                      <Text style={[heading, { fontSize: 23 }]}>{value}</Text>
                      <Text
                        style={{ fontSize: 13, color: Colors.textSecondary }}
                      >
                        {label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <TouchableOpacity onPress={() => router.push("/profile")}>
                  <Goal count={completedCount} target={profile.yearlyGoal} />
                </TouchableOpacity>
                {!!readingBooks.length && (
                  <>
                    <View style={styles.section}>
                      <Text style={styles.sectionTitle}>Now reading</Text>
                      <TouchableOpacity
                        onPress={() =>
                          router.push({
                            pathname: "/bookmarks/[shelf]",
                            params: { shelf: "Reading" },
                          })
                        }
                      >
                        <Text
                          style={{ color: Colors.primary, fontWeight: "700" }}
                        >
                          See all ›
                        </Text>
                      </TouchableOpacity>
                    </View>
                    {readingBooks.slice(0, 2).map((book) => {
                      const { page, percent } = readingProgress(book);
                      return (
                        <TouchableOpacity
                          key={book.id}
                          style={{
                            ...surface,
                            padding: 12,
                            flexDirection: "row",
                            alignItems: "center",
                            gap: 14,
                            marginBottom: 10,
                          }}
                          onPress={() => router.push(`/book/${book.id}`)}
                        >
                          <BookCover book={book} width={54} />
                          <View style={{ flex: 1, gap: 5 }}>
                            <Text
                              numberOfLines={1}
                              style={{ ...heading, fontSize: 18 }}
                            >
                              {book.title}
                            </Text>
                            <Text
                              numberOfLines={1}
                              style={{ color: Colors.textSecondary }}
                            >
                              {book.author}
                            </Text>
                            <View
                              style={{
                                flexDirection: "row",
                                alignItems: "center",
                                gap: 12,
                              }}
                            >
                              {percent !== null && (
                                <View
                                  style={{
                                    flex: 1,
                                    height: 7,
                                    borderRadius: 6,
                                    backgroundColor: Colors.border,
                                  }}
                                >
                                  <View
                                    style={{
                                      height: 7,
                                      borderRadius: 6,
                                      width: `${percent}%`,
                                      backgroundColor: Colors.button,
                                    }}
                                  />
                                </View>
                              )}
                              <Text style={{ color: Colors.primary }}>
                                {percent === null
                                  ? "Page " + page
                                  : percent + "%"}
                              </Text>
                            </View>
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </>
                )}
              </>
            )}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>
                {searchQuery ? "Search results" : "My library"}
              </Text>
              {!loading &&
                (searchQuery ? (
                  <Text style={styles.total}>{displayedBooks.length}</Text>
                ) : books.length > 0 ? (
                  <TouchableOpacity
                    hitSlop={10}
                    accessibilityLabel="See all books"
                    onPress={() =>
                      router.push({
                        pathname: "/bookmarks/[shelf]",
                        params: { shelf: "All books" },
                      })
                    }
                  >
                    <Text style={{ color: Colors.primary, fontWeight: "700" }}>
                      See all ›
                    </Text>
                  </TouchableOpacity>
                ) : null)}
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
const getStyles = themed(({ Colors, heading, surface }) =>
  StyleSheet.create({
    brand: {
      flexDirection: "row",
      gap: 5,
      alignItems: "center",
      marginBottom: 3,
    },
    wordmark: {
      fontSize: 19,
      letterSpacing: -0.5,
      fontWeight: "900",
      color: Colors.primary,
    },
    page: { alignSelf: "center", paddingTop: 20, paddingBottom: 128 },
    header: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      marginBottom: 18,
    },
    avatar: {
      width: 62,
      height: 62,
      borderRadius: 31,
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
    total: { color: Colors.primary, fontWeight: "700" },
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
      backgroundColor: Colors.button,
      paddingHorizontal: 20,
      paddingVertical: 14,
      borderRadius: 16,
    },
    actionLabel: { color: "white", fontWeight: "700" },
  }),
);
