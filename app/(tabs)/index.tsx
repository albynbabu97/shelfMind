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
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Screen from "../../components/Screen";
import { Colors } from "../../constants/Colors";
import { getBookShelf, isBookFavorite } from "../../constants/Shelves";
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
}

export default function HomeScreen() {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");

  // Real Data States
  const [books, setBooks] = useState<Book[]>([]);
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
    const unsubBooks = onSnapshot(q, (snapshot) => {
      const fetchedBooks = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Book[];
      setBooks(fetchedBooks);
    });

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

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* HEADER SECTION */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Welcome back, {profile.name}</Text>
            <Text style={styles.subGreeting}>
              {completedCount > profile.yearlyGoal
                ? "You've read more books than your goal!"
                : `${completedCount} down, ${Math.max(0, profile.yearlyGoal - completedCount)} adventures to go!`}
            </Text>
          </View>
          <TouchableOpacity onPress={() => router.push("/profile")}>
            <View style={styles.avatarPlaceholder}>
              <Text
                style={{
                  fontSize: 20,
                  fontWeight: "bold",
                  color: Colors.primary,
                }}
              >
                {profile.name.charAt(0).toUpperCase()}
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* SEARCH BAR */}
        <View style={styles.searchContainer}>
          <Ionicons
            name="search"
            size={20}
            color={Colors.textSecondary}
            style={styles.searchIcon}
          />
          <TextInput
            style={styles.searchInput}
            placeholder="Search your library..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor={Colors.textSecondary}
          />
        </View>

        {/* CURRENTLY READING CAROUSEL */}
        {!searchQuery && readingBooks.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Currently Reading</Text>
            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={readingBooks}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => {
                // Calculate progress safely to avoid dividing by zero
                const progressPercentage =
                  item.pageCount > 0
                    ? (item.currentPage / item.pageCount) * 100
                    : 0;

                return (
                  <TouchableOpacity
                    style={styles.carouselCard}
                    onPress={() => router.push(`/book/${item.id}`)}
                  >
                    <Image
                      source={{
                        uri:
                          item.coverImage ||
                          "https://images.unsplash.com/photo-1543002588-bfa74002ed7e?q=80&w=200",
                      }}
                      style={styles.carouselCover}
                    />
                    <Text style={styles.bookTitle} numberOfLines={1}>
                      {item.title}
                    </Text>
                    <Text style={styles.bookAuthor} numberOfLines={1}>
                      {item.author}
                    </Text>
                    <View style={styles.progressTrack}>
                      <View
                        style={[
                          styles.progressFill,
                          { width: `${progressPercentage}%` },
                        ]}
                      />
                    </View>
                  </TouchableOpacity>
                );
              }}
            />
          </View>
        )}

        {/* MY BOOKSHELF LIST */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {searchQuery ? "Search Results" : "My Bookshelf"} (
            {displayedBooks.length})
          </Text>

          {displayedBooks.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons
                name="library-outline"
                size={48}
                color={Colors.inputBackground}
              />
              <Text style={styles.emptyStateText}>
                No books found. Tap the + to add one!
              </Text>
            </View>
          ) : (
            displayedBooks.map((book) => (
              <TouchableOpacity
                key={book.id}
                style={styles.listCard}
                onPress={() => router.push(`/book/${book.id}`)}
              >
                <Image
                  source={{
                    uri:
                      book.coverImage ||
                      "https://images.unsplash.com/photo-1543002588-bfa74002ed7e?q=80&w=200",
                  }}
                  style={styles.listCover}
                />
                <View style={styles.listInfo}>
                  <Text style={styles.bookTitle} numberOfLines={1}>
                    {book.title}
                  </Text>
                  <Text style={styles.bookAuthor} numberOfLines={1}>
                    {book.author}
                  </Text>
                  <View style={styles.tagsRow}>
                    <View style={styles.shelfTag}>
                      <Text style={styles.shelfTagText}>
                        {getBookShelf(book)}
                      </Text>
                    </View>
                    {isBookFavorite(book) && (
                      <Ionicons
                        name="heart"
                        size={14}
                        color="#be185d"
                        style={{ marginLeft: 6, paddingTop: 6 }}
                      />
                    )}
                    {book.rating > 0 && (
                      <View style={styles.ratingTag}>
                        <Text style={styles.ratingTagText}>{book.rating}</Text>
                        <Ionicons
                          name="star"
                          size={12}
                          color={Colors.starRating}
                          style={{ marginLeft: 2 }}
                        />
                      </View>
                    )}
                  </View>
                </View>
              </TouchableOpacity>
            ))
          )}
        </View>
      </ScrollView>
    </Screen>
  );
}

// --- STYLES ---
const styles = StyleSheet.create({
  scrollContent: { padding: 24, paddingBottom: 100 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  greeting: { fontSize: 26, fontWeight: "800", color: Colors.textPrimary },
  subGreeting: {
    fontSize: 14,
    color: Colors.primary,
    marginTop: 4,
    fontWeight: "700",
  },
  avatarPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.primaryLight,
    justifyContent: "center",
    alignItems: "center",
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.inputBackground,
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 48,
    marginBottom: 32,
  },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, fontSize: 16, color: Colors.textPrimary },
  section: { marginBottom: 32 },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: Colors.textPrimary,
    marginBottom: 16,
  },
  carouselCard: { width: 120, marginRight: 16, elevation: 3 },
  carouselCover: {
    width: 120,
    height: 180,
    borderRadius: 12,
    marginBottom: 8,
    backgroundColor: Colors.inputBackground,
    boxShadow: "0 0 10px 0 rgba(0, 0, 0, 0.1)",
    elevation: 3,
  },
  bookTitle: { fontSize: 16, fontWeight: "600", color: Colors.textPrimary },
  bookAuthor: { fontSize: 14, color: Colors.textSecondary, marginTop: 2 },
  progressTrack: {
    height: 6,
    backgroundColor: Colors.inputBackground,
    borderRadius: 3,
    marginTop: 8,
  },
  progressFill: { height: 6, backgroundColor: Colors.primary, borderRadius: 3 },
  listCard: {
    flexDirection: "row",
    backgroundColor: Colors.cardBackground,
    borderRadius: 16,
    padding: 12,
    marginBottom: 16,
    alignItems: "center",
    elevation: 3,
  },
  listCover: {
    width: 80,
    height: 110,
    borderRadius: 8,
    marginRight: 16,
    backgroundColor: Colors.inputBackground,
    boxShadow: "0 0 10px 0 rgba(0, 0, 0, 0.1)",
    elevation: 3,
  },
  listInfo: { flex: 1, justifyContent: "center" },
  tagsRow: { flexDirection: "row", alignItems: "center", marginTop: 8 },
  ratingTag: {
    marginLeft: 8,
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    alignSelf: "flex-start",
    backgroundColor: "#fef3c7",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginTop: 8,
  },
  ratingTagText: { fontSize: 12, color: "#d97706", fontWeight: "600" },
  shelfTag: {
    alignSelf: "flex-start",
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginTop: 8,
  },
  shelfTagText: { fontSize: 12, color: Colors.primary, fontWeight: "600" },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
  },
  emptyStateText: { color: Colors.textSecondary, marginTop: 16, fontSize: 16 },
  fab: {
    position: "absolute",
    bottom: 24,
    right: 24,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.primary,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
});
