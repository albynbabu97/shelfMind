import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "expo-router";
import { StackActions } from "expo-router/react-navigation";
import { useCallback } from "react";
import { BackHandler } from "react-native";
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
import { BookRow } from "../../../components/LibraryBook";
import { useLocalSearchParams, Redirect } from "expo-router";
export default function ShelfScreen() {
  const theme = useTheme();
  const { Colors } = theme;
  const styles = getStyles(theme);
  const books = useContext(ShelfBooks);
  const { shelf: selectedShelf } = useLocalSearchParams<{ shelf: string }>();
  const navigation = useNavigation();
  // Target the nested shelf stack even when a Home shortcut opened this category first.
  const returnToShelves = useCallback(() => {
    navigation.dispatch((state) => ({
      ...StackActions.popTo("index"),
      target: state.key,
    }));
    return true;
  }, [navigation]);
  useFocusEffect(
    useCallback(() => {
      const listener = BackHandler.addEventListener(
        "hardwareBackPress",
        returnToShelves,
      );
      return () => listener.remove();
    }, [returnToShelves]),
  );
  if (
    selectedShelf !== "All books" &&
    !SHELVES.some((s) => s.name === selectedShelf)
  )
    return <Redirect href="/bookmarks" />;
  const shelfBooks = getBooksForShelf(books, selectedShelf);
  return (
    <Screen style={styles.container}>
      <View style={styles.drillDownHeader}>
        <TouchableOpacity
          onPress={returnToShelves}
          accessibilityLabel="Back to shelves"
          style={styles.closeCircle}
        >
          <MaterialCommunityIcons
            name="arrow-left"
            size={24}
            color={Colors.primary}
          />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.drillDownTitle}>
            {selectedShelf === "DNF" ? "Did not finish" : selectedShelf}
          </Text>
          <Text style={{ color: Colors.primary, fontWeight: "bold" }}>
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
const getStyles = themed(({ Colors, heading }) =>
  StyleSheet.create({
    container: { flex: 1 },
    drillDownHeader: {
      flexDirection: "row",
      gap: 16,
      alignItems: "center",
      paddingHorizontal: 24,
      paddingVertical: 24,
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
    emptyStateText: {
      color: Colors.textSecondary,
      marginTop: 16,
      fontSize: 16,
    },
  }),
);
