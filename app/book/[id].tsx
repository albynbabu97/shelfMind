import { FontAwesome, Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { deleteDoc, doc, onSnapshot, updateDoc } from "firebase/firestore";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Modal,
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
import { GENRES } from "../../constants/Genres";
import { READING_SHELVES, isBookFavorite } from "../../constants/Shelves";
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
  const [showGenreModal, setShowGenreModal] = useState(false);

  // Editable Form State
  const [form, setForm] = useState({
    title: "",
    author: "",
    coverImage: "",
    pageCount: "0",
    currentPage: "0",
    shelf: "",
    isFavorite: false,
    genre: "",
    rating: 0,
    about: "",
    quotes: "",
  });

  useEffect(() => {
    if (!user || !id) return;
    const docRef = doc(db, "users", user.uid, "books", id);
    const unsubscribe = onSnapshot(docRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setBook(data);
        if (!isEditing) {
          setForm({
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
    try {
      await updateDoc(doc(db, "users", user.uid, "books", id), {
        currentPage: parseInt(form.currentPage) || 0,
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
    setIsSaving(true);
    try {
      await updateDoc(doc(db, "users", user.uid, "books", id), {
        title: form.title,
        author: form.author,
        pageCount: parseInt(form.pageCount) || 0,
        currentPage: parseInt(form.currentPage) || 0,
        shelf: form.shelf,
        isFavorite: form.isFavorite,
        genre: form.genre,
        rating: form.rating,
        about: form.about,
        quotes: form.quotes,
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

          <Text style={styles.label}>Title</Text>
          <TextInput
            style={styles.input}
            value={form.title}
            onChangeText={(t) => setForm({ ...form, title: t })}
          />

          <Text style={styles.label}>Author</Text>
          <TextInput
            style={styles.input}
            value={form.author}
            onChangeText={(t) => setForm({ ...form, author: t })}
          />

          {/* SPACING FIX APPLIED HERE: justifyContent: 'space-between' */}
          <View style={[styles.row, { justifyContent: "space-between" }]}>
            <View style={styles.halfInput}>
              <Text style={styles.label}>Current Page</Text>
              <TextInput
                style={styles.input}
                value={form.currentPage}
                onChangeText={(t) => setForm({ ...form, currentPage: t })}
                keyboardType="numeric"
              />
            </View>
            <View style={styles.halfInput}>
              <Text style={styles.label}>Total Pages</Text>
              <TextInput
                style={styles.input}
                value={form.pageCount}
                onChangeText={(t) => setForm({ ...form, pageCount: t })}
                keyboardType="numeric"
              />
            </View>
          </View>

          {/* SHELF HORIZONTAL CHIPS */}
          <Text style={styles.label}>Shelf</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginBottom: 16 }}
          >
            {READING_SHELVES.map((s) => (
              <TouchableOpacity
                key={s}
                onPress={() => setForm({ ...form, shelf: s })}
                style={[styles.chip, form.shelf === s && styles.chipActive]}
              >
                <Text
                  style={[
                    styles.chipText,
                    form.shelf === s && styles.chipTextActive,
                  ]}
                >
                  {s}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <TouchableOpacity
            style={styles.favoriteRow}
            onPress={() => setForm({ ...form, isFavorite: !form.isFavorite })}
          >
            <View style={styles.favoriteLabel}>
              <Ionicons
                name={form.isFavorite ? "heart" : "heart-outline"}
                size={22}
                color={form.isFavorite ? Colors.primary : Colors.textSecondary}
              />
              <Text style={styles.favoriteText}>Favorite</Text>
            </View>
            <Ionicons
              name={form.isFavorite ? "checkbox" : "square-outline"}
              size={24}
              color={form.isFavorite ? Colors.primary : Colors.textSecondary}
            />
          </TouchableOpacity>

          {/* GENRE MODAL TRIGGER */}
          <Text style={styles.label}>Genre</Text>
          <TouchableOpacity
            style={[styles.input, { justifyContent: "center" }]}
            onPress={() => setShowGenreModal(true)}
          >
            <Text
              style={{
                color: form.genre ? Colors.textPrimary : Colors.textSecondary,
                fontSize: 16,
              }}
            >
              {form.genre || "Select a genre..."}
            </Text>
          </TouchableOpacity>

          <Text style={styles.label}>Rating (0-5)</Text>
          <View style={styles.starsRow}>
            {[1, 2, 3, 4, 5].map((star) => (
              <TouchableOpacity
                key={star}
                onPress={() => setForm({ ...form, rating: star })}
              >
                <Ionicons
                  name={star <= form.rating ? "star" : "star-outline"}
                  size={32}
                  color={Colors.starRating}
                />
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>My Review / Notes</Text>
          <TextInput
            style={[styles.input, styles.multilineInput]}
            value={form.about}
            onChangeText={(t) => setForm({ ...form, about: t })}
            multiline
            textAlignVertical="top"
          />

          <Text style={styles.label}>
            Favorite Quotes (put each on a new line)
          </Text>
          <TextInput
            style={[styles.input, styles.multilineInput]}
            value={form.quotes}
            onChangeText={(t) => setForm({ ...form, quotes: t })}
            multiline
            textAlignVertical="top"
          />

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

        {/* GENRE BOTTOM SHEET MODAL */}
        <Modal
          visible={showGenreModal}
          animationType="slide"
          transparent={true}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Select Genre</Text>
              <ScrollView showsVerticalScrollIndicator={false}>
                {GENRES.map((g) => (
                  <TouchableOpacity
                    key={g}
                    style={styles.modalItem}
                    onPress={() => {
                      setForm({ ...form, genre: g });
                      setShowGenreModal(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.modalItemText,
                        form.genre === g && {
                          color: Colors.primary,
                          fontWeight: "bold",
                        },
                      ]}
                    >
                      {g}
                    </Text>
                    {form.genre === g && (
                      <Ionicons
                        name="checkmark"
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
              value={
                book.shelf === "Completed"
                  ? book.pageCount.toString()
                  : form.currentPage.toString()
              }
              onChangeText={(t) => setForm({ ...form, currentPage: t })}
              keyboardType="numeric"
              onEndEditing={handleUpdateProgress}
            />
            <Text style={{ color: Colors.textSecondary }}>
              of {book.pageCount}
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
  favoriteRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Colors.inputBackground,
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 50,
    marginBottom: 16,
  },
  favoriteLabel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  favoriteText: {
    fontSize: 16,
    color: Colors.textPrimary,
    fontWeight: "600",
  },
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
  multilineInput: { height: 100, paddingTop: 16 },
  starsRow: { flexDirection: "row", gap: 8 },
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

  // --- NEW STYLES FOR CHIPS AND MODALS ---
  chip: {
    backgroundColor: Colors.inputBackground,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1,
    borderColor: "transparent",
  },
  chipActive: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  chipText: { color: Colors.textSecondary, fontWeight: "600" },
  chipTextActive: { color: Colors.primary, fontWeight: "bold" },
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
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 16,
    color: Colors.textPrimary,
  },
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
    backgroundColor: Colors.primary,
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 16,
  },
  modalCloseButtonText: { color: "white", fontWeight: "bold", fontSize: 16 },
});
