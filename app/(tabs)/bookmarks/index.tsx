import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Screen from "../../../components/Screen";
import { Colors, heading, eyebrow } from "../../../constants/Colors";
import { getBooksForShelf } from "../../../constants/Shelves";
import { SHELVES, ShelfBooks } from "../../../context/ShelfBooks";
import { useContext } from "react";
import { BookCover } from "../../../components/LibraryBook";
export default function ShelvesScreen() {
  const books = useContext(ShelfBooks);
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
              onPress={() =>
                router.push({
                  pathname: "/bookmarks/[shelf]",
                  params: { shelf: item.name },
                })
              }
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
});
