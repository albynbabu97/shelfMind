import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { useEffect, useState } from "react";
import {
  FlatList,
  Image,
  Modal,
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

const GENRES = [
  "Fiction",
  "Non-Fiction",
  "Sci-Fi",
  "Fantasy",
  "Mystery",
  "Thriller",
  "Romance",
  "Historical",
  "Biography",
  "Self-Help",
  "Business",
  "Philosophy",
  "Science",
  "Poetry",
  "Classic",
  "Young Adult",
  "Horror",
  "Memoir",
  "History",
  "True Crime",
];

// Define the book structure
interface Book {
  id: string;
  title: string;
  author: string;
  coverImage: string;
  shelf: string;
  isFavorite?: boolean;
  genre: string;
  rating: number;
}

export default function ExploreScreen() {
  const { user } = useAuth();

  // Data State
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter States
  const [searchQuery, setSearchQuery] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [selectedGenre, setSelectedGenre] = useState("");
  const [minRating, setMinRating] = useState(0);
  const [showGenreModal, setShowGenreModal] = useState(false);

  // Fetch all books
  useEffect(() => {
    if (!user) return;
    const booksRef = collection(db, "users", user.uid, "books");
    const q = query(booksRef, orderBy("createdAt", "desc"));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedBooks = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Book[];
      setBooks(fetchedBooks);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  // --- FILTERING LOGIC ---
  const filteredBooks = books.filter((book) => {
    // 1. Text Search (Title or Author)
    const matchesSearch =
      book.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      book.author.toLowerCase().includes(searchQuery.toLowerCase());

    // 2. Genre Match
    // If a genre is selected, check if the book's genre string includes it
    const matchesGenre =
      selectedGenre === "" ||
      (book.genre &&
        book.genre.toLowerCase().includes(selectedGenre.toLowerCase()));

    // 3. Minimum Rating
    const matchesRating = (book.rating || 0) >= minRating;

    return matchesSearch && matchesGenre && matchesRating;
  });

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedGenre("");
    setMinRating(0);
  };

  const activeFiltersCount = (selectedGenre ? 1 : 0) + (minRating > 0 ? 1 : 0);

  return (
    <Screen style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Explore</Text>
      </View>

      {/* SEARCH AND FILTER TOGGLE ROW */}
      <View style={styles.searchRow}>
        <View style={styles.searchContainer}>
          <Ionicons
            name="search"
            size={20}
            color={Colors.textSecondary}
            style={styles.searchIcon}
          />
          <TextInput
            style={styles.searchInput}
            placeholder="Search title or author..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor={Colors.textSecondary}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery("")}>
              <Ionicons
                name="close-circle"
                size={20}
                color={Colors.textSecondary}
              />
            </TouchableOpacity>
          )}
        </View>

        <TouchableOpacity
          style={[
            styles.filterToggleButton,
            showFilters && styles.filterToggleButtonActive,
          ]}
          onPress={() => setShowFilters(!showFilters)}
        >
          <Ionicons
            name="options-outline"
            size={24}
            color={showFilters ? Colors.primary : Colors.textPrimary}
          />
          {activeFiltersCount > 0 && (
            <View style={styles.filterBadge}>
              <Text style={styles.filterBadgeText}>{activeFiltersCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* EXPANDABLE FILTER PANEL */}
      {showFilters && (
        <View style={styles.filterPanel}>
          <View style={styles.filterRow}>
            <View style={{ flex: 1, marginRight: 16 }}>
              <Text style={styles.filterLabel}>Genre</Text>
              <TouchableOpacity
                style={styles.filterInput}
                onPress={() => setShowGenreModal(true)}
              >
                <Text
                  style={{
                    color: selectedGenre
                      ? Colors.primary
                      : Colors.textSecondary,
                    fontWeight: selectedGenre ? "bold" : "normal",
                  }}
                >
                  {selectedGenre || "All Genres"}
                </Text>
                <Ionicons
                  name="chevron-down"
                  size={16}
                  color={Colors.textSecondary}
                />
              </TouchableOpacity>
            </View>

            <View style={{ flex: 1 }}>
              <Text style={styles.filterLabel}>Min Rating</Text>
              <View style={styles.starsRow}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <TouchableOpacity
                    key={star}
                    onPress={() => setMinRating(minRating === star ? 0 : star)}
                  >
                    <Ionicons
                      name={star <= minRating ? "star" : "star-outline"}
                      size={22}
                      color={Colors.starRating}
                    />
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>

          {activeFiltersCount > 0 && (
            <TouchableOpacity style={styles.resetButton} onPress={resetFilters}>
              <Text style={styles.resetButtonText}>Reset Filters</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* RESULTS LIST */}
      <FlatList
        contentContainerStyle={styles.listContent}
        data={filteredBooks}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={() => (
          <View style={styles.emptyState}>
            <Ionicons
              name="search-outline"
              size={48}
              color={Colors.inputBackground}
            />
            <Text style={styles.emptyStateText}>
              No books match your search.
            </Text>
            {activeFiltersCount > 0 && (
              <TouchableOpacity
                onPress={resetFilters}
                style={{ marginTop: 12 }}
              >
                <Text style={{ color: Colors.primary, fontWeight: "bold" }}>
                  Clear Filters
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.listCard}
            onPress={() => router.push(`/book/${item.id}`)}
          >
            <Image
              source={{
                uri:
                  item.coverImage ||
                  "https://images.unsplash.com/photo-1543002588-bfa74002ed7e?q=80&w=200",
              }}
              style={styles.listCover}
            />
            <View style={styles.listInfo}>
              <Text style={styles.bookTitle} numberOfLines={1}>
                {item.title}
              </Text>
              <Text style={styles.bookAuthor} numberOfLines={1}>
                {item.author}
              </Text>
              <View style={styles.tagsRow}>
                <View style={styles.shelfTag}>
                  <Text style={styles.shelfTagText}>{getBookShelf(item)}</Text>
                </View>
                {isBookFavorite(item) && (
                  <Ionicons
                    name="heart"
                    size={14}
                    color="#be185d"
                    style={{ marginLeft: 6 }}
                  />
                )}
                {item.rating > 0 && (
                  <View style={styles.ratingTag}>
                    <Text style={styles.ratingTagText}>{item.rating}</Text>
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
        )}
      />

      {/* GENRE MODAL (Reused from Book Details) */}
      <Modal visible={showGenreModal} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>Filter by Genre</Text>
              {selectedGenre !== "" && (
                <TouchableOpacity
                  onPress={() => {
                    setSelectedGenre("");
                    setShowGenreModal(false);
                  }}
                >
                  <Text
                    style={{ color: Colors.destructive, fontWeight: "bold" }}
                  >
                    Clear
                  </Text>
                </TouchableOpacity>
              )}
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              {GENRES.map((g) => (
                <TouchableOpacity
                  key={g}
                  style={styles.modalItem}
                  onPress={() => {
                    setSelectedGenre(g);
                    setShowGenreModal(false);
                  }}
                >
                  <Text
                    style={[
                      styles.modalItemText,
                      selectedGenre === g && {
                        color: Colors.primary,
                        fontWeight: "bold",
                      },
                    ]}
                  >
                    {g}
                  </Text>
                  {selectedGenre === g && (
                    <Ionicons
                      name="checkmark"
                      size={20}
                      color={Colors.primary}
                    />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity
              style={styles.modalCloseButton}
              onPress={() => setShowGenreModal(false)}
            >
              <Text style={styles.modalCloseButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

// --- STYLES ---
const styles = StyleSheet.create({
  container: { paddingHorizontal: 0, paddingTop: 24, paddingBottom: 24 },
  header: { paddingHorizontal: 24, marginBottom: 16 },
  headerTitle: { fontSize: 24, fontWeight: "700", color: Colors.textPrimary },

  searchRow: {
    flexDirection: "row",
    paddingHorizontal: 24,
    marginBottom: 16,
    alignItems: "center",
  },
  searchContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.inputBackground,
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 48,
    marginRight: 12,
  },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, fontSize: 16, color: Colors.textPrimary },
  filterToggleButton: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: Colors.inputBackground,
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
  },
  filterToggleButtonActive: { backgroundColor: Colors.primaryLight },
  filterBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    backgroundColor: Colors.primary,
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: Colors.background,
  },
  filterBadgeText: { color: "white", fontSize: 10, fontWeight: "bold" },

  filterPanel: {
    backgroundColor: Colors.cardBackground,
    marginHorizontal: 24,
    padding: 16,
    borderRadius: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.inputBackground,
  },
  filterRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  filterLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: "bold",
    textTransform: "uppercase",
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  filterInput: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.inputBackground,
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 40,
  },
  starsRow: { flexDirection: "row", alignItems: "center", height: 40, gap: 4 },
  resetButton: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.inputBackground,
    alignItems: "center",
  },
  resetButtonText: { color: Colors.textSecondary, fontWeight: "bold" },

  listContent: { paddingHorizontal: 24, paddingBottom: 100 },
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
  },
  listInfo: { flex: 1, justifyContent: "center" },
  bookTitle: { fontSize: 16, fontWeight: "600", color: Colors.textPrimary },
  bookAuthor: { fontSize: 14, color: Colors.textSecondary, marginTop: 2 },
  tagsRow: { flexDirection: "row", alignItems: "center", marginTop: 8 },
  shelfTag: {
    alignSelf: "flex-start",
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginRight: 8,
  },
  shelfTagText: { fontSize: 12, color: Colors.primary, fontWeight: "600" },
  ratingTag: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fef3c7",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  ratingTagText: { fontSize: 12, color: "#d97706", fontWeight: "bold" },

  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
  },
  emptyStateText: { color: Colors.textSecondary, marginTop: 16, fontSize: 16 },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: Colors.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: "70%",
  },
  modalHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  modalTitle: { fontSize: 20, fontWeight: "bold", color: Colors.textPrimary },
  modalItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.inputBackground,
  },
  modalItemText: { fontSize: 16, color: Colors.textPrimary },
  modalCloseButton: {
    backgroundColor: Colors.primary,
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 16,
  },
  modalCloseButtonText: { color: "white", fontWeight: "bold", fontSize: 16 },
});
