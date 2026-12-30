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
import { useTheme, themed } from "@/context/Theme";
import { getBooksForShelf } from "../../../constants/Shelves";
import { SHELVES } from "../../../constants/ShelfStyles";
import { ShelfBooks } from "../../../context/ShelfBooks";
import { useContext } from "react";
import { BookCover } from "../../../components/LibraryBook";
export default function ShelvesScreen() {
  const theme = useTheme();
  const { Colors, eyebrow } = theme;
  const styles = getStyles(theme);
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

        key="grid-view"
        contentContainerStyle={styles.gridContent}

        keyExtractor={(item) => item.name}
        renderItem={({ item }) => {
          const entries = getBooksForShelf(books, item.name);
          const count = entries.length;
          return (
            <TouchableOpacity
              style={styles.shelfCard}
              onPress={() =>
                router.push({
                  pathname: "/bookmarks/[shelf]",
                  params: { shelf: item.name },
                })
              }
            >
              <View style={styles.shelfHeader}>
                <MaterialCommunityIcons
                  name={item.icon}
                  color={theme.dark ? Colors.primary : item.iconColor}
                  size={23}
                />
              </View>
              <View style={styles.collection}>
                {count ? (
                  entries.slice(0, 3).map((book, i) => (
                    <View
                      key={book.id}
                      style={{
                        marginLeft: i ? -20 : 0,
                        transform: [{ rotate: (i - 1) * 5 + "deg" }],
                      }}
                    >
                      <BookCover book={book} width={48} />
                    </View>
                  ))
                ) : (
                  <View style={styles.emptyStack}>
                    {[0, 1, 2].map((i) => (
                      <View
                        key={i}
                        style={[
                          styles.blankBook,
                          {
                            backgroundColor: item.iconColor,
                            opacity: 0.12 + i * 0.05,
                            transform: [{ rotate: (i - 1) * 8 + "deg" }],
                          },
                        ]}
                      />
                    ))}
                  </View>
                )}
              </View>
              <Text style={[styles.shelfName, { color: Colors.textPrimary }]}>
                {item.name === "DNF" ? "Did not finish" : item.name}
              </Text>
              <Text style={[styles.shelfCount, { color: Colors.textPrimary }]}>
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
const getStyles = themed(({ heading, surface }) =>
  StyleSheet.create({
    container: { paddingHorizontal: 0, paddingTop: 24, paddingBottom: 24 },
    header: { paddingHorizontal: 24, marginBottom: 24 },
    headerTitle: heading,

    gridContent: { paddingHorizontal: 16, paddingBottom: 126 },
    gridRow: { justifyContent: "space-between", marginBottom: 16 },
    shelfCard: {
      ...surface,
      marginBottom: 14,
      minHeight: 110,
      justifyContent: "center",
      borderRadius: 20,
      padding: 16,
      alignItems: "flex-start",
    },
    collection: {
      flexDirection: "row",
      alignItems: "center",
      position: "absolute",
      right: 20,
      top: 14,
      height: 84,
      marginBottom: 4,
    },
    shelfHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    emptyStack: { flexDirection: "row", alignItems: "center", marginLeft: 14 },
    blankBook: { height: 56, width: 37, borderRadius: 5, marginLeft: -14 },
    shelfName: {
      fontSize: 17,
      letterSpacing: -0.4,
      fontWeight: "800",
      marginBottom: 4,
    },
    shelfCount: { fontSize: 14, fontWeight: "600", opacity: 0.8 },
  }),
);
