import QuoteCard from "@/components/QuoteCard";
import EditButton from "../../components/EditButton";
import FormScroll from "../../components/FormScroll";
import BookLoan from "../../components/BookLoan";
import ReadingProgress from "../../components/ReadingProgress";
import { shareText } from "../../utils/reading";
import BookFields from "../../components/BookFields";
import { emptyBook, prepareBook } from "../../utils/bookForm";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { dayKey, pagesAdded } from "../../utils/activity";
import {
  runTransaction,
  increment,
  deleteDoc,
  doc,
  onSnapshot,
  updateDoc,
} from "firebase/firestore";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Screen from "../../components/Screen";
import { BookCover, ShelfBadge } from "../../components/LibraryBook";
import { serif } from "@/constants/Colors";
import { useTheme, themed } from "@/context/Theme";
import { isBookFavorite } from "../../constants/Shelves";
import { useAuth } from "../../context/AuthContext";
import { useDialog } from "../../context/DialogContext";
import { db } from "../../firebaseConfig";
import { getFriendlyErrorMessage } from "../../utils/errorMessages";

export default function BookDetailScreen() {
  const theme = useTheme();
  const { Colors } = theme;
  const styles = getStyles(theme);
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const { showDialog } = useDialog();

  const [cardQuote, setCardQuote] = useState("");
  const [book, setBook] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [coverBusy, setCoverBusy] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [form, setForm] = useState(emptyBook);
  useEffect(() => {
    if (!user || !id) return;
    const docRef = doc(db, "users", user.uid, "books", id);
    const unsubscribe = onSnapshot(docRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setBook(data);
        if (!isEditing) {
          setForm({
            isbn: data.isbn?.toString() || "",
            title: data.title || "",
            author: data.author || "",
            coverImage: data.coverImage || "",
            pageCount: data.pageCount?.toString() || "0",
            currentPage: data.currentPage?.toString() || "0",
            shelf:
              data.shelf === "Favorites" ? "Reading" : data.shelf || "Reading",
            isFavorite: isBookFavorite(data),
            genre: data.genre || "",
            rating: data.rating || 0,
            about: data.about || "",
            quotes: data.quotes || "",
          });
        }
      } else {
        showDialog({
          title: "Book not found",
          message: "This book may have been removed from your library.",
          icon: "book-open-variant",
          actions: [{ label: "Go Back", onPress: () => router.back() }],
        });
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, [user, id, isEditing]);

  const handleShare = async (quote?: string) => {
    try {
      await Share.share({
        message: shareText(book, quote),
      });
    } catch (error) {
      showDialog({
        title: "Couldn't share",
        message: getFriendlyErrorMessage(
          error,
          "We couldn't share this book right now. Please try again.",
        ),
        icon: "share-variant",
      });
    }
  };

  const handleSaveEdit = async () => {
    if (!user || !id) return;
    const result = prepareBook(form);
    if (!result.book) {
      showDialog({
        title: "Check book details",
        message: result.error,
        icon: "alert-circle",
      });
      return;
    }
    setIsSaving(true);
    try {
      const ref = doc(db, "users", user.uid, "books", id);
      const saved = result.book;
      const date = dayKey(new Date());
      await runTransaction(db, async (tx) => {
        const current = await tx.get(ref);
        const previous = Number(current.data()?.currentPage || 0);
        if (previous !== Number(book.currentPage || 0))
          throw new Error(
            "Progress changed on another device. Reopen this book.",
          );
        const pages = pagesAdded(
          previous,
          Number(form.currentPage),
          saved.currentPage,
        );
        const old = current.data();
        const completedOn =
          saved.shelf !== "Completed"
            ? null
            : old?.shelf === "Completed"
              ? (old?.completedOn ?? null)
              : date;
        tx.update(ref, { ...saved, completedOn, updatedAt: new Date() });
        if (pages)
          tx.set(
            doc(db, "profiles", user.uid),
            { readingDays: { [date]: increment(pages) } },
            { merge: true },
          );
      });
      setIsEditing(false);
    } catch (error) {
      showDialog({
        title: "Couldn't save changes",
        message: getFriendlyErrorMessage(
          error,
          "We couldn't update this book. Please try again.",
        ),
        icon: "alert-circle",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleFavorite = async () => {
    if (!user || !id || !book) return;

    const nextValue = !isBookFavorite(book);
    try {
      await updateDoc(doc(db, "users", user.uid, "books", id), {
        isFavorite: nextValue,
        // Migrate legacy books that used shelf === 'Favorites'
        ...(book.shelf === "Favorites" ? { shelf: "Reading" } : {}),
        updatedAt: new Date(),
      });
      setForm((prev) => ({ ...prev, isFavorite: nextValue }));
    } catch {
      showDialog({
        title: "Couldn't update favorite",
        message: "Your favorite status could not be saved. Please try again.",
        icon: "heart-outline",
      });
    }
  };

  const handleDelete = () => {
    showDialog({
      title: "Remove this book?",
      message: `"${book.title}" will be permanently removed from your library.`,
      icon: "delete-outline",
      actions: [
        { label: "Keep", style: "cancel" },
        {
          label: "Delete",
          style: "destructive",
          onPress: async () => {
            if (!user || !id) return;
            try {
              await deleteDoc(doc(db, "users", user.uid, "books", id));
              router.replace("/(tabs)");
            } catch (error) {
              showDialog({
                title: "Couldn't delete book",
                message: getFriendlyErrorMessage(
                  error,
                  "We couldn't remove this book. Please try again.",
                ),
                icon: "alert-circle",
              });
            }
          },
        },
      ],
    });
  };

  if (loading || !book)
    return (
      <Screen style={styles.centerContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </Screen>
    );

  // --- RENDER EDIT MODE ---
  if (isEditing) {
    return (
      <Screen>
        <FormScroll style={styles.container}>
          <View style={styles.header}>
            <TouchableOpacity onPress={() => setIsEditing(false)}>
              <Text style={styles.headerButton}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Edit Book</Text>
            <TouchableOpacity
              onPress={handleSaveEdit}
              disabled={isSaving || coverBusy}
            >
              {isSaving ? (
                <ActivityIndicator size="small" color={Colors.primary} />
              ) : (
                <Text
                  style={[
                    styles.headerButton,
                    { color: Colors.primary, fontWeight: "bold" },
                  ]}
                >
                  Save
                </Text>
              )}
            </TouchableOpacity>
          </View>

          <Text style={styles.label}>ISBN</Text>
          <TextInput
            style={styles.input}
            value={form.isbn}
            autoCapitalize="characters"
            onChangeText={(isbn) => setForm({ ...form, isbn })}
          />
          <BookFields
            disabled={isSaving}
            onCoverBusy={setCoverBusy}
            form={form}
            setForm={setForm}
          />
          <TouchableOpacity style={styles.deleteButton} onPress={handleDelete}>
            <MaterialCommunityIcons
              name="delete-outline"
              size={20}
              color={Colors.destructive}
            />
            <Text style={styles.deleteText}>Delete Book</Text>
          </TouchableOpacity>
          <View style={{ height: 40 }} />
        </FormScroll>
      </Screen>
    );
  }

  // --- RENDER VIEW MODE ---
  const quoteArray = book.quotes
    ? book.quotes.split("\n").filter((q: string) => q.trim().length > 0)
    : [];

  return (
    <Screen>
      <View style={styles.decorativeBg} />
      <FormScroll contentContainerStyle={{ paddingBottom: 60 }}>
        <View style={[styles.header, styles.viewHeader]}>
          <TouchableOpacity
            accessibilityLabel="Back"
            onPress={() => router.back()}
            style={styles.iconCircle}
          >
            <MaterialCommunityIcons
              name="arrow-left"
              size={24}
              color={Colors.textPrimary}
            />
          </TouchableOpacity>
          <View style={styles.row}>
            <TouchableOpacity
              accessibilityLabel={
                isBookFavorite(book)
                  ? "Remove from favorites"
                  : "Add to favorites"
              }
              onPress={handleToggleFavorite}
              style={[styles.iconCircle, { marginRight: 8 }]}
            >
              <MaterialCommunityIcons
                name={isBookFavorite(book) ? "heart" : "heart-outline"}
                size={22}
                color={
                  isBookFavorite(book) ? Colors.primary : Colors.textPrimary
                }
              />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => handleShare()}
              accessibilityLabel="Share book"
              style={[styles.iconCircle, { marginRight: 8 }]}
            >
              <MaterialCommunityIcons
                name="share-variant"
                size={22}
                color={Colors.textPrimary}
              />
            </TouchableOpacity>
            <EditButton label="Edit book" onPress={() => setIsEditing(true)} />
          </View>
        </View>

        <View style={styles.coverContainer}>
          <View style={{ marginBottom: 22 }}>
            <BookCover book={book} width={156} />
          </View>
          <Text style={styles.bookTitle}>{book.title}</Text>
          <Text style={styles.bookAuthor}>{book.author}</Text>
          <View style={styles.tagsRow}>
            <ShelfBadge book={book} />
            {isBookFavorite(book) && (
              <View style={styles.favoriteTag}>
                <MaterialCommunityIcons
                  name="heart"
                  size={12}
                  color={Colors.destructive}
                />
                <Text style={styles.favoriteTagText}>Favorite</Text>
              </View>
            )}
            {book.genre ? (
              <View style={styles.genreTag}>
                <Text style={styles.genreTagText}>
                  {book.genre.split(",")[0]}
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        <ReadingProgress book={book} />
        <BookLoan key={id} id={id} loan={book.loan} />

        {/* Stats Row */}
        <View style={[styles.row, { paddingHorizontal: 24, marginBottom: 24 }]}>
          {/* Only render Rating if it is greater than 0 */}
          {book.rating > 0 && (
            <>
              <View style={styles.statItem}>
                <Text style={styles.statLabel}>Rating</Text>
                <View style={[styles.row, { marginTop: 4 }]}>
                  <Text style={styles.statValue}>{book.rating}</Text>
                  <MaterialCommunityIcons
                    name="star"
                    size={16}
                    color={Colors.starRating}
                    style={{ marginLeft: 4 }}
                  />
                </View>
              </View>
              <View style={styles.statDivider} />
            </>
          )}

          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Pages</Text>
            <Text style={[styles.statValue, { marginTop: 4 }]}>
              {book.pageCount || "-"}
            </Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Added</Text>
            <Text style={[styles.statValue, { marginTop: 4 }]}>
              {book.createdAt
                ? new Date(book.createdAt.toDate()).getFullYear()
                : new Date().getFullYear()}
            </Text>
          </View>
        </View>

        {book.about ? (
          <View style={styles.section}>
            <Text style={styles.cardTitle}>My Review</Text>
            <Text style={styles.bodyText}>{book.about}</Text>
          </View>
        ) : null}

        {!!cardQuote && (
          <QuoteCard
            quote={cardQuote}
            title={book.title}
            author={book.author}
            close={() => setCardQuote("")}
          />
        )}
        {quoteArray.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.cardTitle}>Favorite Quotes</Text>
            {quoteArray.map((quote: string, index: number) => (
              <View key={index} style={styles.quoteCard}>
                <MaterialCommunityIcons
                  name="format-quote-open"
                  size={24}
                  color={Colors.ink}
                  style={styles.quoteIcon}
                />
                <Text selectable style={styles.quoteText}>
                  “{quote.trim()}”
                </Text>
                <TouchableOpacity
                  style={styles.shareQuote}
                  onPress={() => setCardQuote(quote)}
                >
                  <MaterialCommunityIcons
                    name="image-outline"
                    size={18}
                    color={Colors.primary}
                  />
                  <Text style={styles.shareLabel}>Create card</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={`Share quote ${index + 1}`}
                  style={styles.shareQuote}
                  onPress={() => handleShare(quote)}
                >
                  <MaterialCommunityIcons
                    name="share-variant"
                    size={17}
                    color={Colors.primary}
                  />
                  <Text style={styles.shareLabel}>Share quote</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}
      </FormScroll>
    </Screen>
  );
}

// --- STYLES ---
const getStyles = themed(({ Colors, heading, fieldStyle }) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: "transparent", padding: 24 },
    centerContainer: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
    },
    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 24,
    },
    viewHeader: { paddingTop: 12, paddingHorizontal: 18, zIndex: 10 },
    headerTitle: { ...heading, fontSize: 23 },
    headerButton: { fontSize: 16, color: Colors.textSecondary },
    iconCircle: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: Colors.cardBackground,
      justifyContent: "center",
      alignItems: "center",
      boxShadow: "0 2px 6px rgba(34,35,45,0.06)",
    },
    decorativeBg: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      height: 262,
      backgroundColor: Colors.peach,
      borderBottomLeftRadius: 32,
      borderBottomRightRadius: 32,
    },
    coverContainer: {
      alignItems: "center",
      marginTop: 20,
      paddingHorizontal: 24,
    },
    bookTitle: {
      ...heading,
      fontSize: 25,
      textAlign: "center",
      marginBottom: 4,
    },
    bookAuthor: { fontSize: 16, color: Colors.textSecondary, marginBottom: 16 },
    tagsRow: {
      flexWrap: "wrap",
      gap: 6,
      alignItems: "center",
      flexDirection: "row",
      justifyContent: "center",
      marginBottom: 32,
    },
    favoriteTag: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      backgroundColor: Colors.primaryLight,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 12,
    },
    favoriteTagText: {
      color: Colors.destructive,
      fontWeight: "bold",
      fontSize: 12,
    },
    genreTag: {
      backgroundColor: Colors.inputBackground,
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 12,
    },
    genreTagText: {
      color: Colors.textSecondary,
      fontWeight: "bold",
      fontSize: 12,
    },
    cardTitle: {
      fontSize: 18,
      fontWeight: "bold",
      color: Colors.textPrimary,
      marginBottom: 12,
    },
    row: { flexDirection: "row", alignItems: "center" },
    halfInput: { width: "48%" },
    statItem: { flex: 1, alignItems: "center" },
    statDivider: {
      width: 1,
      height: 30,
      backgroundColor: Colors.inputBackground,
    },
    statLabel: {
      fontSize: 12,
      color: Colors.textSecondary,
      textTransform: "uppercase",
      letterSpacing: 1,
    },
    statValue: { fontSize: 18, fontWeight: "bold", color: Colors.textPrimary },
    section: { paddingHorizontal: 24, marginBottom: 32 },
    bodyText: { fontSize: 16, lineHeight: 24, color: Colors.textSecondary },
    quoteCard: {
      backgroundColor: Colors.mint,
      padding: 16,
      borderRadius: 12,
      marginBottom: 12,
      position: "relative",
    },
    shareQuote: {
      alignSelf: "flex-end",
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      minHeight: 44,
      marginBottom: -8,
    },
    shareLabel: { fontWeight: "600", color: Colors.primary },
    quoteIcon: { position: "absolute", top: 12, left: 12, opacity: 0.5 },
    quoteText: {
      fontFamily: serif,
      fontSize: 16,
      fontStyle: "italic",
      color: Colors.ink,
      lineHeight: 24,
      marginLeft: 24,
    },
    label: {
      fontSize: 14,
      fontWeight: "600",
      color: Colors.textSecondary,
      marginBottom: 8,
      marginTop: 16,
    },
    input: { ...fieldStyle },
    deleteButton: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      marginTop: 40,
      paddingVertical: 16,
      borderTopWidth: 1,
      borderColor: Colors.inputBackground,
    },
    deleteText: {
      color: Colors.destructive,
      fontSize: 16,
      fontWeight: "bold",
      marginLeft: 8,
    },
  }),
);
