import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Screen from "../../components/Screen";
import { Colors } from "../../constants/Colors";
import {
  getBookShelf,
  getBooksForShelf,
  getShelfCount,
  isBookFavorite,
} from "../../constants/Shelves";
import { useAuth } from "../../context/AuthContext";
import { db } from "../../firebaseConfig";

// Shelf configurations from your PRD
const SHELVES = [
  {
    name: "Reading",
    bgColor: "#e3f2fd",
    iconColor: "#0284c7",
    icon: "book",
  },
  {
    name: "Completed",
    bgColor: "#e8f5e9",
    iconColor: "#166534",
    icon: "checkmark-circle",
  },
  {
    name: "Want to Read",
    bgColor: "#fff3e0",
    iconColor: "#ea580c",
    icon: "bookmark",
  },
  {
    name: "Favorites",
    bgColor: "#fce4ec",
    iconColor: "#be185d",
    icon: "heart",
  },
  {
    name: "DNF",
    bgColor: "#f5f5f5",
    iconColor: "#525252",
    icon: "close-circle",
  },
];

interface Book {
  id: string;
  title: string;
  author: string;
  coverImage: string;
  shelf: string;
  isFavorite?: boolean;
  rating: number;
}

export default function ShelvesScreen() {
  const { user } = useAuth();

  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);

  // State to handle the "Drill-down" view
  const [selectedShelf, setSelectedShelf] = useState<string | null>(null);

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

  // Helper to count books per shelf (Favorites uses isFavorite flag)
  const getShelfBookCount = (shelfName: string) =>
    getShelfCount(books, shelfName);

  if (loading) {
    return (
      <Screen style={styles.centerContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </Screen>
    );
  }

  // --- RENDER DRILL-DOWN VIEW ---
  if (selectedShelf) {
    const shelfBooks = getBooksForShelf(books, selectedShelf);
    const shelfConfig = SHELVES.find((s) => s.name === selectedShelf);

    return (
      <Screen style={styles.container}>
        <View
          style={[
            styles.drillDownHeader,
            { backgroundColor: shelfConfig?.bgColor },
          ]}
        >
          <View>
            <Text
              style={[styles.drillDownTitle, { color: shelfConfig?.iconColor }]}
            >
              {selectedShelf}
            </Text>
            <Text style={{ color: shelfConfig?.iconColor, fontWeight: "bold" }}>
              {shelfBooks.length} {shelfBooks.length === 1 ? "Book" : "Books"}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => setSelectedShelf(null)}
            style={styles.closeCircle}
          >
            <Ionicons name="close" size={24} color={shelfConfig?.iconColor} />
          </TouchableOpacity>
        </View>

        <FlatList
          contentContainerStyle={styles.listContent}
          data={shelfBooks}
          key="drill-down-list"
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={() => (
            <View style={styles.emptyState}>
              <Ionicons
                name="library-outline"
                size={48}
                color={Colors.inputBackground}
              />
              <Text style={styles.emptyStateText}>This shelf is empty.</Text>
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
                    <Text style={styles.shelfTagText}>
                      {getBookShelf(item)}
                    </Text>
                  </View>
                  {isBookFavorite(item) && (
                    <View style={styles.favoriteTag}>
                      <Ionicons name="heart" size={14} color="#be185d" />
                    </View>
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
      </Screen>
    );
  }

  // --- RENDER GRID VIEW ---
  return (
    <Screen style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Shelves</Text>
      </View>

      <FlatList
        data={SHELVES}
        numColumns={2}
        key="grid-view"
        contentContainerStyle={styles.gridContent}
        columnWrapperStyle={styles.gridRow}
        keyExtractor={(item) => item.name}
        renderItem={({ item }) => {
          const count = getShelfBookCount(item.name);
          return (
            <TouchableOpacity
              style={[styles.shelfCard, { backgroundColor: item.bgColor }]}
              onPress={() => setSelectedShelf(item.name)}
            >
              <View
                style={[
                  styles.iconWrapper,
                  { backgroundColor: `${item.iconColor}20` },
                ]}
              >
                <Ionicons
                  name={item.icon as any}
                  size={24}
                  color={item.iconColor}
                />
              </View>
              <Text style={[styles.shelfName, { color: item.iconColor }]}>
                {item.name}
              </Text>
              <Text style={[styles.shelfCount, { color: item.iconColor }]}>
                {count} {count === 1 ? "Book" : "Books"}
              </Text>
            </TouchableOpacity>
          );
        }}
      />
    </Screen>
  );
}

// --- STYLES ---
const styles = StyleSheet.create({
  container: { paddingHorizontal: 0, paddingTop: 24, paddingBottom: 24 },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: Colors.background,
  },

  header: { paddingHorizontal: 24, marginBottom: 24 },
  headerTitle: { fontSize: 24, fontWeight: "700", color: Colors.textPrimary },

  gridContent: { paddingHorizontal: 16, paddingBottom: 100 },
  gridRow: { justifyContent: "space-between", marginBottom: 16 },
  shelfCard: {
    width: "48%",
    borderRadius: 20,
    padding: 20,
    alignItems: "flex-start",
  },
  iconWrapper: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  shelfName: { fontSize: 18, fontWeight: "bold", marginBottom: 4 },
  shelfCount: { fontSize: 14, fontWeight: "600", opacity: 0.8 },

  drillDownHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingVertical: 24,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    marginBottom: 24,
  },
  drillDownTitle: { fontSize: 28, fontWeight: "900", marginBottom: 4 },
  closeCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },

  listContent: { paddingHorizontal: 24, paddingBottom: 60 },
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
  },
  listInfo: { flex: 1, justifyContent: "center" },
  bookTitle: { fontSize: 16, fontWeight: "600", color: Colors.textPrimary },
  bookAuthor: { fontSize: 14, color: Colors.textSecondary, marginTop: 2 },
  ratingTag: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fef3c7",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginTop: 8,
    marginLeft: 8,
  },
  ratingTagText: { fontSize: 12, color: "#d97706", fontWeight: "bold" },
  favoriteTag: {
    alignSelf: "flex-start",
    paddingVertical: 6,
    marginTop: 8,
    marginLeft: 8,
    height: 24,
    justifyContent: "center",
    alignItems: "center",
  },
  favoriteTagText: { fontSize: 12, color: "#be185d", fontWeight: "bold" },
  shelfTag: {
    alignSelf: "flex-start",
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginTop: 8,
  },
  shelfTagText: { fontSize: 12, color: Colors.primary, fontWeight: "bold" },
  tagsRow: { flexDirection: "row", alignItems: "center", marginTop: 8 },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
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
