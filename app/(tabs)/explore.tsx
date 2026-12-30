import { router } from "expo-router";
import { searchExcerpt } from "../../utils/reading";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { BookCover, BookRow } from "../../components/LibraryBook";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { useEffect, useState } from "react";
import {
  useWindowDimensions,
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Screen from "../../components/Screen";
import { useTheme, themed } from "@/context/Theme";

import { useAuth } from "../../context/AuthContext";
import { db } from "../../firebaseConfig";

// Define the book structure
interface Book {
  id: string;
  title: string;
  author: string;
  coverImage: string;
  shelf: string;
  isFavorite?: boolean;
  genre: string;
  about?: string;
  quotes?: string;
  rating: number;
}

export default function ExploreScreen() {
  const theme = useTheme();
  const { Colors, eyebrow } = theme;
  const styles = getStyles(theme);
  const { user } = useAuth();

  // Data State
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter States
  const width = Math.min(190, (useWindowDimensions().width - 64) / 2);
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

  const genres = Array.from(
    new Set(books.map((book) => book.genre?.trim()).filter(Boolean)),
  ).sort((a, b) => a.localeCompare(b));
  const filteredBooks = books.flatMap((book) => {
    if (selectedGenre && book.genre?.trim() !== selectedGenre) return [];
    if ((book.rating || 0) < minRating) return [];
    const excerpt = searchExcerpt(book, searchQuery);
    return excerpt === null ? [] : [{ book, excerpt }];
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
        <Text style={eyebrow}>Your library</Text>
        <Text style={styles.headerTitle}>Explore</Text>
      </View>

      {/* SEARCH AND FILTER TOGGLE ROW */}
      <View style={styles.searchRow}>
        <View style={styles.searchContainer}>
          <MaterialCommunityIcons
            name="magnify"
            size={23}
            color={Colors.primary}
            style={styles.searchIcon}
          />
          <TextInput
            style={styles.searchInput}
            placeholder="Books, notes, quotes"
            accessibilityLabel="Search titles, authors, notes and quotes"
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor={Colors.textSecondary}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery("")}>
              <MaterialCommunityIcons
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
          <MaterialCommunityIcons
            name="tune-variant"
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
                <MaterialCommunityIcons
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
                    <MaterialCommunityIcons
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
        key={searchQuery ? "results" : "covers"}
        numColumns={searchQuery ? 1 : 2}
        data={filteredBooks}
        keyboardShouldPersistTaps="handled"
        keyExtractor={(item) => item.book.id}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={() => (
          <View style={styles.emptyState}>
            <MaterialCommunityIcons
              name="magnify"
              size={48}
              color={Colors.primary}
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
        renderItem={({ item }) =>
          !searchQuery ? (
            <TouchableOpacity
              style={{
                width: "50%",
                paddingHorizontal: 6,
                marginBottom: 21,
                gap: 5,
                alignItems: "center",
              }}
              onPress={() => router.push(`/book/${item.book.id}`)}
            >
              <BookCover book={item.book} width={width} />
              <Text
                numberOfLines={1}
                style={{
                  fontSize: 16,
                  fontWeight: "800",
                  color: Colors.textPrimary,
                }}
              >
                {item.book.title}
              </Text>
              <Text numberOfLines={1} style={{ color: Colors.textSecondary }}>
                {item.book.author}
              </Text>
            </TouchableOpacity>
          ) : (
            <BookRow book={item.book} excerpt={item.excerpt} />
          )
        }
      />

      {/* GENRE MODAL (Reused from Book Details) */}
      <Modal
        onRequestClose={() => setShowGenreModal(false)}
        visible={showGenreModal}
        animationType="slide"
        transparent={true}
      >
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
              {!genres.length && (
                <Text style={styles.emptyStateText}>
                  Add a genre to a book to filter by it.
                </Text>
              )}
              {genres.map((g) => (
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
                    <MaterialCommunityIcons
                      name="check-bold"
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
const getStyles = themed(({ Colors, heading }) =>
  StyleSheet.create({
    container: { paddingHorizontal: 0, paddingTop: 24, paddingBottom: 24 },
    header: { paddingHorizontal: 20, marginBottom: 16 },
    headerTitle: heading,

    searchRow: {
      flexDirection: "row",
      paddingHorizontal: 20,
      marginBottom: 16,
      alignItems: "center",
    },
    searchContainer: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: Colors.cardBackground,
      borderWidth: 1,
      borderColor: Colors.border,
      borderRadius: 16,
      paddingHorizontal: 16,
      height: 48,
      marginRight: 12,
    },
    searchIcon: { marginRight: 8 },
    searchInput: { flex: 1, fontSize: 16, color: Colors.textPrimary },
    filterToggleButton: {
      width: 48,
      height: 48,
      borderRadius: 15,
      backgroundColor: Colors.cardBackground,
      borderColor: Colors.border,
      borderWidth: 1,
      justifyContent: "center",
      alignItems: "center",
      position: "relative",
    },
    filterToggleButtonActive: { backgroundColor: Colors.primaryLight },
    filterBadge: {
      position: "absolute",
      top: -4,
      right: -4,
      backgroundColor: Colors.button,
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
      backgroundColor: "transparent",
      borderWidth: 1,
      borderColor: Colors.inputBackground,
      borderRadius: 8,
      paddingHorizontal: 12,
      height: 40,
    },
    starsRow: {
      flexDirection: "row",
      alignItems: "center",
      height: 40,
      gap: 4,
    },
    resetButton: {
      marginTop: 16,
      paddingTop: 16,
      borderTopWidth: 1,
      borderTopColor: Colors.inputBackground,
      alignItems: "center",
    },
    resetButtonText: { color: Colors.textSecondary, fontWeight: "bold" },

    listContent: { paddingHorizontal: 20, paddingBottom: 126 },
    emptyState: {
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 60,
    },
    emptyStateText: {
      color: Colors.textSecondary,
      marginTop: 16,
      fontSize: 16,
    },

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
      backgroundColor: Colors.button,
      padding: 16,
      borderRadius: 12,
      alignItems: "center",
      marginTop: 16,
    },
    modalCloseButtonText: { color: "white", fontWeight: "bold", fontSize: 16 },
  }),
);
