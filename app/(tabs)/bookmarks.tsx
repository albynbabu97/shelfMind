import { Ionicons } from "@expo/vector-icons";
import { BookRow, BookCover } from "../../components/LibraryBook";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Screen from "../../components/Screen";
import { Colors, heading, eyebrow } from "../../constants/Colors";
import { getBooksForShelf } from "../../constants/Shelves";
import { useAuth } from "../../context/AuthContext";
import { db } from "../../firebaseConfig";

// Shelf configurations from your PRD
const SHELVES = [
  {
    name: "Reading",
    bgColor: "#DFEBF1",
    iconColor: "#284D62",
    icon: "book",
  },
  {
    name: "Completed",
    bgColor: "#DDEFE6",
    iconColor: "#165946",
    icon: "checkmark-circle",
  },
  {
    name: "Want to Read",
    bgColor: "#F6E7CF",
    iconColor: "#774519",
    icon: "bookmark",
  },
  {
    name: "Favorites",
    bgColor: "#F4DFDA",
    iconColor: "#873F41",
    icon: "heart",
  },
  {
    name: "DNF",
    bgColor: "#E8E4ED",
    iconColor: "#5D4669",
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
              {selectedShelf === "DNF" ? "Did not finish" : selectedShelf}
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
                color={Colors.primary}
              />
              <Text style={styles.emptyStateText}>This shelf is empty.</Text>
            </View>
          )}
          renderItem={({ item }) => <BookRow book={item} />}
        />
      </Screen>
    );
  }

  // --- RENDER GRID VIEW ---
  return (
    <Screen style={styles.container}>
      <View style={styles.header}>
        <Text style={eyebrow}>Your library</Text>
        <Text style={styles.headerTitle}>Shelves</Text>
      </View>

      <FlatList
        data={SHELVES}
        numColumns={2}
        key="grid-view"
        contentContainerStyle={styles.gridContent}
        columnWrapperStyle={styles.gridRow}
        keyExtractor={(item) => item.name}
        renderItem={({ item }) => {
          const entries = getBooksForShelf(books, item.name);
          const count = entries.length;
          return (
            <TouchableOpacity
              style={[styles.shelfCard, { backgroundColor: item.bgColor }]}
              onPress={() => setSelectedShelf(item.name)}
            >
              <View style={styles.collection}>
                {count ? (
                  entries.slice(0, 3).map((book, i) => (
                    <View
                      key={book.id}
                      style={{
                        marginLeft: i ? -17 : 0,
                        transform: [{ rotate: (i - 1) * 5 + "deg" }],
                      }}
                    >
                      <BookCover book={book} width={41} />
                    </View>
                  ))
                ) : (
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
                )}
              </View>
              <Text style={[styles.shelfName, { color: item.iconColor }]}>
                {item.name === "DNF" ? "Did not finish" : item.name}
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
  headerTitle: heading,

  gridContent: { paddingHorizontal: 16, paddingBottom: 126 },
  gridRow: { justifyContent: "space-between", marginBottom: 16 },
  shelfCard: {
    width: "48%",
    borderRadius: 20,
    padding: 20,
    alignItems: "flex-start",
  },
  collection: {
    flexDirection: "row",
    alignItems: "center",
    height: 76,
    marginBottom: 12,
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

  listContent: { paddingHorizontal: 24, paddingBottom: 126 },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
  },
  emptyStateText: { color: Colors.textSecondary, marginTop: 16, fontSize: 16 },
});
