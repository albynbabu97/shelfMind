import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useTheme, themed } from "@/context/Theme";
import {
  activeLoans,
  displayDay,
  dueLabel,
  localDay,
  type Loan,
} from "../utils/loans";
import { BookCover } from "./LibraryBook";
import Screen from "./Screen";

type Book = { id: string; title: string; coverImage?: string; loan?: Loan };

export default function LoanBell({ books }: { books: Book[] }) {
  const theme = useTheme();
  const { Colors, heading, eyebrow } = theme;
  const styles = getStyles(theme);
  const [visible, setVisible] = useState(false);
  const loans = useMemo(() => activeLoans(books), [books]);
  const today = localDay();
  const urgent = loans.some(({ loan }) => loan.dueOn && loan.dueOn <= today);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Books on loan, ${loans.length} outstanding`}
        onPress={() => setVisible(true)}
        style={styles.icon}
      >
        <MaterialCommunityIcons
          name={loans.length ? "bell" : "bell-outline"}
          size={23}
          color={Colors.primary}
        />
        {loans.length > 0 && (
          <View style={[styles.badge, urgent && styles.urgent]}>
            <Text style={styles.count}>
              {loans.length > 99 ? "99+" : loans.length}
            </Text>
          </View>
        )}
      </Pressable>
      <Modal
        visible={visible}
        animationType="slide"
        onRequestClose={() => setVisible(false)}
      >
        <Screen edges={["top", "bottom"]}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={eyebrow}>Reminders</Text>
              <Text style={heading}>Books on loan</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close reminders"
              style={styles.icon}
              onPress={() => setVisible(false)}
            >
              <MaterialCommunityIcons
                name="close"
                size={22}
                color={Colors.ink}
              />
            </Pressable>
          </View>
          <FlatList
            data={loans}
            keyExtractor={(book) => book.id}
            contentContainerStyle={styles.list}
            ListEmptyComponent={
              <View style={styles.empty}>
                <MaterialCommunityIcons
                  name="bookshelf"
                  size={42}
                  color={Colors.primary}
                />
                <Text style={styles.title}>No books on loan</Text>
                <Text style={styles.hint}>
                  Open a book and tap “Lend book” to track who has it.
                </Text>
              </View>
            }
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="button"
                style={styles.row}
                onPress={() => {
                  setVisible(false);
                  router.push(`/book/${item.id}`);
                }}
              >
                <BookCover book={item} width={58} />
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={styles.title} numberOfLines={2}>
                    {item.title}
                  </Text>
                  <Text style={styles.borrower}>With {item.loan.borrower}</Text>
                  <Text style={styles.date}>
                    Lent {displayDay(item.loan.lentOn)}
                  </Text>
                  {!!item.loan.dueOn && (
                    <Text
                      style={[
                        styles.due,
                        item.loan.dueOn < today && {
                          color: Colors.destructive,
                        },
                      ]}
                    >
                      {dueLabel(item.loan, today)}
                    </Text>
                  )}
                </View>
                <MaterialCommunityIcons
                  name="chevron-right"
                  size={18}
                  color={Colors.textSecondary}
                />
              </Pressable>
            )}
          />
        </Screen>
      </Modal>
    </>
  );
}
const getStyles = themed(({ Colors }) =>
  StyleSheet.create({
    icon: {
      width: 46,
      height: 46,
      borderRadius: 23,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: Colors.cardBackground,
      borderWidth: 1,
      borderColor: Colors.border,
    },
    badge: {
      position: "absolute",
      right: -3,
      top: -3,
      backgroundColor: Colors.button,
      minWidth: 20,
      minHeight: 20,
      paddingHorizontal: 4,
      borderRadius: 12,
      justifyContent: "center",
      alignItems: "center",
    },
    urgent: { backgroundColor: Colors.destructive },
    count: { color: "white", fontSize: 11, fontWeight: "700" },
    header: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      padding: 22,
    },
    list: { paddingBottom: 32 },
    empty: {
      marginHorizontal: 22,
      alignItems: "center",
      paddingTop: 65,
      gap: 12,
    },
    hint: {
      textAlign: "center",
      lineHeight: 22,
      color: Colors.textSecondary,
      fontSize: 15,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 15,
      paddingVertical: 18,
      marginHorizontal: 22,
      borderBottomWidth: 1,
      borderBottomColor: Colors.border,
    },
    title: { fontWeight: "700", color: Colors.textPrimary, fontSize: 17 },
    borrower: { fontSize: 15, color: Colors.ink },
    date: { fontSize: 14, color: Colors.textSecondary },
    due: { fontSize: 14, fontWeight: "600", color: Colors.primary },
  }),
);
