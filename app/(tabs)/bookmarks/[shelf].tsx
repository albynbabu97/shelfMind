import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Screen from "../../../components/Screen";
import { Colors, heading } from "../../../constants/Colors";
import { getBooksForShelf } from "../../../constants/Shelves";
import { SHELVES } from "../../../constants/ShelfStyles";
import { ShelfBooks } from "../../../context/ShelfBooks";
import { useContext } from "react";
import { BookRow } from "../../../components/LibraryBook";
import { useLocalSearchParams, Redirect } from "expo-router";
export default function ShelfScreen() {
  const books = useContext(ShelfBooks);
  const { shelf: selectedShelf } = useLocalSearchParams<{ shelf: string }>();
  const shelfBooks = getBooksForShelf(books, selectedShelf);
  const shelfConfig = SHELVES.find((s) => s.name === selectedShelf);

  if (!shelfConfig) return <Redirect href="/bookmarks" />;
  return (
    <Screen style={styles.container}>
      <View
        style={[
          styles.drillDownHeader,
          { backgroundColor: shelfConfig.bgColor },
        ]}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          accessibilityLabel="Back to shelves"
          style={styles.closeCircle}
        >
          <MaterialCommunityIcons
            name="arrow-left"
            size={24}
            color={shelfConfig.iconColor}
          />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text
            style={[styles.drillDownTitle, { color: shelfConfig.iconColor }]}
          >
            {selectedShelf === "DNF" ? "Did not finish" : selectedShelf}
          </Text>
          <Text style={{ color: shelfConfig.iconColor, fontWeight: "bold" }}>
            {shelfBooks.length} {shelfBooks.length === 1 ? "Book" : "Books"}
          </Text>
        </View>
      </View>

      <FlatList
        contentContainerStyle={styles.listContent}
        data={shelfBooks}
        key="drill-down-list"
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={() => (
          <View style={styles.emptyState}>
            <MaterialCommunityIcons
              name="bookshelf"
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
const styles = StyleSheet.create({
  container: { flex: 1 },
  drillDownHeader: {
    flexDirection: "row",
    gap: 16,
    alignItems: "center",
    paddingHorizontal: 24,
    paddingVertical: 24,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    marginBottom: 24,
  },
  drillDownTitle: { ...heading, fontSize: 26, marginBottom: 4 },
  closeCircle: {
    width: 44,
    height: 44,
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
