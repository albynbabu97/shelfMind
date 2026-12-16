import BookFields from "../../components/BookFields";
import { emptyBook, prepareBook, pageError } from "../../utils/bookForm";
import { FontAwesome, Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { deleteDoc, doc, onSnapshot, updateDoc } from "firebase/firestore";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Screen from "../../components/Screen";
import { Colors } from "../../constants/Colors";
import { isBookFavorite } from "../../constants/Shelves";
import { useAuth } from "../../context/AuthContext";
import { useDialog } from "../../context/DialogContext";
import { db } from "../../firebaseConfig";
import { getFriendlyErrorMessage } from "../../utils/errorMessages";

export default function BookDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const { showDialog } = useDialog();

  const [book, setBook] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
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
          icon: "book-outline",
          actions: [{ label: "Go Back", onPress: () => router.back() }],
        });
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, [user, id, isEditing]);

  const handleShare = async () => {
    try {
      await Share.share({
        message: `I'm reading "${book.title}" by ${book.author}! Tracked via ShelfMind.`,
      });
    } catch (error) {
      showDialog({
        title: "Couldn't share",
        message: getFriendlyErrorMessage(
          error,
          "We couldn't share this book right now. Please try again.",
        ),
        icon: "share-outline",
      });
    }
  };

  const handleUpdateProgress = async () => {
    if (!user || !id) return;
    const error = pageError(form.currentPage, form.pageCount);
    if (error) {
      setForm({ ...form, currentPage: String(book.currentPage ?? 0) });
      showDialog({
        title: "Check progress",
        message: error,
        icon: "alert-circle-outline",
      });
      return;
    }
    try {
      await updateDoc(doc(db, "users", user.uid, "books", id), {
        currentPage: Number(form.currentPage),
        updatedAt: new Date(),
      });
    } catch {
      showDialog({
        title: "Couldn't update progress",
        message: "Your reading progress could not be saved. Please try again.",
        icon: "alert-circle-outline",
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
        icon: "alert-circle-outline",
      });
      return;
    }
    setIsSaving(true);
    try {
      await updateDoc(doc(db, "users", user.uid, "books", id), {
        ...result.book,
        updatedAt: new Date(),
      });
      setIsEditing(false);
    } catch (error) {
      showDialog({
        title: "Couldn't save changes",
        message: getFriendlyErrorMessage(
          error,
          "We couldn't update this book. Please try again.",
        ),
        icon: "alert-circle-outline",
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
      icon: "trash-outline",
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
                icon: "alert-circle-outline",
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
        <ScrollView
          style={styles.container}
          automaticallyAdjustKeyboardInsets
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            <TouchableOpacity onPress={() => setIsEditing(false)}>
              <Text style={styles.headerButton}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Edit Book</Text>
            <TouchableOpacity onPress={handleSaveEdit} disabled={isSaving}>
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
          <BookFields form={form} setForm={setForm} />
          <TouchableOpacity style={styles.deleteButton} onPress={handleDelete}>
            <Ionicons
              name="trash-outline"
              size={20}
              color={Colors.destructive}
            />
            <Text style={styles.deleteText}>Delete Book</Text>
          </TouchableOpacity>
          <View style={{ height: 40 }} />
        </ScrollView>
      </Screen>
    );
  }

  // --- RENDER VIEW MODE ---
  const progressPercentage =
    book.pageCount > 0 ? (book.currentPage / book.pageCount) * 100 : 0;
  const quoteArray = book.quotes
    ? book.quotes.split("\n").filter((q: string) => q.trim().length > 0)
    : [];

  return (
    <Screen>
      <View style={styles.decorativeBg} />
      <ScrollView
        contentContainerStyle={{ paddingBottom: 60 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.header, styles.viewHeader]}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.iconCircle}
          >
            <Ionicons name="arrow-back" size={24} color={Colors.textPrimary} />
          </TouchableOpacity>
          <View style={styles.row}>
            <TouchableOpacity
              onPress={handleToggleFavorite}
              style={[styles.iconCircle, { marginRight: 8 }]}
            >
              <Ionicons
                name={isBookFavorite(book) ? "heart" : "heart-outline"}
                size={22}
                color={
                  isBookFavorite(book) ? Colors.primary : Colors.textPrimary
                }
              />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleShare}
              style={[styles.iconCircle, { marginRight: 8 }]}
            >
              <Ionicons
                name="share-outline"
                size={22}
                color={Colors.textPrimary}
              />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setIsEditing(true)}
              style={styles.iconCircle}
            >
              <Ionicons
                name="pencil-outline"
                size={22}
                color={Colors.textPrimary}
              />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.coverContainer}>
          <Image
            source={{
              uri:
                book.coverImage ||
                "https://images.unsplash.com/photo-1543002588-bfa74002ed7e?q=80&w=200",
            }}
            style={styles.largeCover}
          />
          <Text style={styles.bookTitle}>{book.title}</Text>
          <Text style={styles.bookAuthor}>{book.author}</Text>
          <View style={styles.tagsRow}>
            <View style={styles.shelfTag}>
              <Text style={styles.shelfTagText}>
                {book.shelf === "Favorites" ? "Reading" : book.shelf}
              </Text>
            </View>
            {isBookFavorite(book) && (
              <View style={styles.favoriteTag}>
                <Ionicons name="heart" size={12} color="#be185d" />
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

        <View style={styles.card}>
          <View
            style={[
              styles.row,
              { justifyContent: "space-between", marginBottom: 12 },
            ]}
          >
            <Text style={styles.cardTitle}>Reading Progress</Text>
            <Text style={styles.progressPercent}>
              {book.shelf === "Completed"
                ? "100"
                : Math.round(progressPercentage)}
              %
            </Text>
          </View>
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${book.shelf === "Completed" ? "100" : Math.round(progressPercentage)}%`,
                },
              ]}
            />
          </View>
          <View style={styles.inlineUpdateRow}>
            <Text style={{ color: Colors.textSecondary }}>Page</Text>
            <TextInput
              style={styles.inlineInput}
              editable={book.shelf !== "Completed" || !book.pageCount}
              value={
                book.shelf === "Completed" && book.pageCount > 0
                  ? String(book.pageCount)
                  : form.currentPage.toString()
              }
              onChangeText={(t) => setForm({ ...form, currentPage: t })}
              keyboardType="numeric"
              onEndEditing={handleUpdateProgress}
            />
            <Text style={{ color: Colors.textSecondary }}>
              of {book.pageCount || "unknown"}
            </Text>
          </View>
        </View>

        {/* Stats Row */}
        <View style={[styles.row, { paddingHorizontal: 24, marginBottom: 24 }]}>
          {/* Only render Rating if it is greater than 0 */}
          {book.rating > 0 && (
            <>
              <View style={styles.statItem}>
                <Text style={styles.statLabel}>Rating</Text>
                <View style={[styles.row, { marginTop: 4 }]}>
                  <Text style={styles.statValue}>{book.rating}</Text>
                  <Ionicons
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

        {quoteArray.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.cardTitle}>Favorite Quotes</Text>
            {quoteArray.map((quote: string, index: number) => (
              <View key={index} style={styles.quoteCard}>
                <FontAwesome
                  name="quote-left"
                  size={24}
                  color={Colors.primary}
                  style={styles.quoteIcon}
                />
                <Text style={styles.quoteText}>"{quote.trim()}"</Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

// --- STYLES ---
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background, padding: 24 },
  centerContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  viewHeader: { paddingHorizontal: 24, zIndex: 10 },
  headerTitle: { fontSize: 18, fontWeight: "bold" },
  headerButton: { fontSize: 16, color: Colors.textSecondary },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.8)",
    justifyContent: "center",
    alignItems: "center",
  },
  decorativeBg: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 250,
    backgroundColor: Colors.inputBackground,
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
  },
  coverContainer: {
    alignItems: "center",
    marginTop: 20,
    paddingHorizontal: 24,
  },
  largeCover: {
    width: 160,
    height: 240,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
    marginBottom: 16,
    backgroundColor: Colors.inputBackground,
  },
  bookTitle: {
    fontSize: 26,
    fontWeight: "900",
    color: Colors.textPrimary,
    textAlign: "center",
    marginBottom: 4,
  },
  bookAuthor: { fontSize: 16, color: Colors.textSecondary, marginBottom: 16 },
  tagsRow: { flexDirection: "row", justifyContent: "center", marginBottom: 32 },
  shelfTag: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    marginRight: 8,
  },
  shelfTagText: { color: Colors.primary, fontWeight: "bold", fontSize: 12 },
  favoriteTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#fce4ec",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  favoriteTagText: { color: "#be185d", fontWeight: "bold", fontSize: 12 },
  genreTag: {
    backgroundColor: "#f1f5f9",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    marginLeft: 8,
  },
  genreTagText: { color: "#64748b", fontWeight: "bold", fontSize: 12 },
  card: {
    backgroundColor: Colors.cardBackground,
    marginHorizontal: 24,
    padding: 20,
    borderRadius: 16,
    marginBottom: 32,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: Colors.textPrimary,
    marginBottom: 12,
  },
  progressPercent: { fontSize: 18, fontWeight: "900", color: Colors.primary },
  progressTrack: {
    height: 8,
    backgroundColor: Colors.inputBackground,
    borderRadius: 4,
    marginBottom: 16,
  },
  progressFill: { height: 8, backgroundColor: Colors.primary, borderRadius: 4 },
  inlineUpdateRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  inlineInput: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.inputBackground,
    borderRadius: 8,
    width: 60,
    height: 40,
    textAlign: "center",
    marginHorizontal: 8,
    fontWeight: "bold",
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
    backgroundColor: Colors.primaryLight,
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    position: "relative",
  },
  quoteIcon: { position: "absolute", top: 12, left: 12, opacity: 0.5 },
  quoteText: {
    fontSize: 16,
    fontStyle: "italic",
    color: Colors.primary,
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
  input: {
    backgroundColor: Colors.inputBackground,
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 50,
    fontSize: 16,
    color: Colors.textPrimary,
  },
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
});
