import { Ionicons } from "@expo/vector-icons";
import { CameraView, useCameraPermissions } from "expo-camera";
import { router } from "expo-router";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { useState } from "react";
import {
  ActivityIndicator,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Screen from "../components/Screen";
import { Colors } from "../constants/Colors";
import { GENRES } from "../constants/Genres";
import { READING_SHELVES } from "../constants/Shelves";
import { useAuth } from "../context/AuthContext";
import { useDialog } from "../context/DialogContext";
import { db } from "../firebaseConfig";
import { getFriendlyErrorMessage } from "../utils/errorMessages";
import { lookupISBN } from "../utils/isbnLookup";

export default function AddBookModal() {
  const { user } = useAuth();
  const { showDialog } = useDialog();
  const insets = useSafeAreaInsets();

  // Form State
  const [isbn, setIsbn] = useState("");
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [pageCount, setPageCount] = useState("");
  const [genre, setGenre] = useState("");
  const [shelf, setShelf] = useState("Reading");
  const [isFavorite, setIsFavorite] = useState(false);
  const [coverImage, setCoverImage] = useState(
    "https://images.unsplash.com/photo-1543002588-bfa74002ed7e?q=80&w=200",
  );

  // UI States
  const [isFetching, setIsFetching] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [showGenreModal, setShowGenreModal] = useState(false);
  const [showShelfModal, setShowShelfModal] = useState(false);
  const [scanned, setScanned] = useState(false);

  // Camera Permissions Hook
  const [permission, requestPermission] = useCameraPermissions();

  const startScanning = async () => {
    if (!permission?.granted) {
      const status = await requestPermission();
      if (!status.granted) {
        showDialog({
          title: 'Camera access needed',
          message:
            'Allow camera access so you can scan book barcodes and ISBNs.',
          icon: 'camera-outline',
        });
        return;
      }
    }
    setScanned(false);
    setShowScanner(true);
  };

  const handleBarcodeScanned = ({ data }: { data: string }) => {
    if (scanned) return;
    setScanned(true);
    setShowScanner(false);
    setIsbn(data);
    runISBNLookup(data);
  };

  const runISBNLookup = async (targetIsbn: string) => {
    setIsFetching(true);

    const result = await lookupISBN(targetIsbn);

    setIsFetching(false);

    if (!result.success) {
      showDialog({
        title: 'Book not found',
        message:
          result.message ??
          "We couldn't find this book automatically. You can still add it manually.",
        icon: 'search-outline',
      });
      return;
    }

    setTitle(result.title ?? "");
    setAuthor(result.author ?? "");
    setCoverImage(result.cover ?? "");
    if (result.pageCount) setPageCount(result.pageCount);
    if (result.genre) setGenre(result.genre);
  };

  const handleSave = async () => {
    if (!title.trim() || !author.trim()) {
      showDialog({
        title: 'Missing details',
        message: 'Please add a title and author before saving.',
        icon: 'create-outline',
      });
      return;
    }
    if (!user) return;

    setIsSaving(true);
    try {
      const booksRef = collection(db, "users", user.uid, "books");
      await addDoc(booksRef, {
        title: title.trim(),
        author: author.trim(),
        isbn: isbn.replace(/[^0-9X]/gi, ""),
        pageCount: parseInt(pageCount) || 0,
        genre: genre || "Uncategorized",
        shelf,
        isFavorite,
        coverImage,
        currentPage: 0,
        rating: 0,
        dateAdded: Date.now(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      router.back();
    } catch (error) {
      showDialog({
        title: "Couldn't save book",
        message: getFriendlyErrorMessage(
          error,
          "We couldn't add this book to your library. Please try again.",
        ),
        icon: 'alert-circle-outline',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Screen edges={["top", "bottom"]}>
      <ScrollView
        style={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Add Book</Text>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.closeButton}
          >
            <Ionicons name="close" size={24} color={Colors.textPrimary} />
          </TouchableOpacity>
        </View>

        <View style={styles.lookupContainer}>
          <TextInput
            style={styles.isbnInput}
            placeholder="Type ISBN number..."
            value={isbn}
            onChangeText={setIsbn}
            keyboardType="numeric"
            placeholderTextColor={Colors.textSecondary}
          />
          <TouchableOpacity
            style={styles.fetchButton}
            onPress={() => runISBNLookup(isbn)}
            disabled={isFetching}
          >
            {isFetching ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Fetch</Text>
            )}
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.scanButton} onPress={startScanning}>
          <Ionicons name="barcode-outline" size={22} color={Colors.primary} />
          <Text style={styles.scanButtonText}>Scan Barcode / ISBN</Text>
        </TouchableOpacity>

        <View style={styles.divider} />

        <View style={styles.coverPreviewContainer}>
          <Image source={{ uri: coverImage }} style={styles.coverImage} />
        </View>

        <Text style={styles.label}>Title *</Text>
        <TextInput
          style={styles.input}
          value={title}
          onChangeText={setTitle}
          placeholder="e.g. The Hobbit"
          placeholderTextColor={Colors.textSecondary}
        />

        <Text style={styles.label}>Author *</Text>
        <TextInput
          style={styles.input}
          value={author}
          onChangeText={setAuthor}
          placeholder="e.g. J.R.R. Tolkien"
          placeholderTextColor={Colors.textSecondary}
        />

        <View style={styles.row}>
          <View style={styles.halfInput}>
            <Text style={styles.label}>Page Count</Text>
            <TextInput
              style={styles.input}
              value={pageCount}
              onChangeText={setPageCount}
              keyboardType="numeric"
              placeholder="0"
              placeholderTextColor={Colors.textSecondary}
            />
          </View>
          <View style={styles.halfInput}>
            <Text style={styles.label}>Shelf</Text>
            <TouchableOpacity
              style={[styles.input, styles.dropdownInput]}
              onPress={() => setShowShelfModal(true)}
            >
              <Text style={{ color: Colors.textPrimary, fontWeight: "600" }}>
                {shelf}
              </Text>
              <Ionicons
                name="chevron-down"
                size={20}
                color={Colors.textSecondary}
              />
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity
          style={styles.favoriteRow}
          onPress={() => setIsFavorite(!isFavorite)}
        >
          <View style={styles.favoriteLabel}>
            <Ionicons
              name={isFavorite ? "heart" : "heart-outline"}
              size={22}
              color={isFavorite ? Colors.primary : Colors.textSecondary}
            />
            <Text style={styles.favoriteText}>Add to Favorites</Text>
          </View>
          <Ionicons
            name={isFavorite ? "checkbox" : "square-outline"}
            size={24}
            color={isFavorite ? Colors.primary : Colors.textSecondary}
          />
        </TouchableOpacity>

        <Text style={styles.label}>Genre</Text>
        <TouchableOpacity
          style={[styles.input, styles.dropdownInput]}
          onPress={() => setShowGenreModal(true)}
        >
          <Text
            style={{
              color: genre ? Colors.textPrimary : Colors.textSecondary,
              fontSize: 16,
            }}
          >
            {genre || "Select a genre..."}
          </Text>
          <Ionicons
            name="chevron-down"
            size={20}
            color={Colors.textSecondary}
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.saveButton}
          onPress={handleSave}
          disabled={isSaving}
        >
          {isSaving ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.saveButtonText}>Add to Library</Text>
          )}
        </TouchableOpacity>

        <View style={{ height: 60 }} />
      </ScrollView>

      {/* FIXED CAMERA LAYOUT COUPLING OVERLAY */}
      <Modal visible={showScanner} animationType="fade" transparent={false}>
        <View style={styles.cameraContainer}>
          <CameraView
            style={StyleSheet.absoluteFill}
            barcodeScannerSettings={{ barcodeTypes: ["ean13", "ean8"] }}
            onBarcodeScanned={handleBarcodeScanned}
          />

          {/* Transparent Layout Guide Shield Mask */}
          <View
            style={[
              styles.cameraOverlay,
              {
                paddingTop: insets.top + 16,
                paddingBottom: insets.bottom + 24,
              },
            ]}
          >
            <View style={styles.cameraHeader}>
              <Text style={styles.cameraTitle}>Scan Book Barcode</Text>
              <TouchableOpacity
                style={styles.cameraClose}
                onPress={() => setShowScanner(false)}
              >
                <Ionicons name="close" size={28} color="white" />
              </TouchableOpacity>
            </View>

            <View style={styles.targetFrame} />

            <Text style={styles.hintText}>
              Center the barcode inside the box
            </Text>
          </View>
        </View>
      </Modal>

      {/* Shelf picker */}
      <Modal visible={showShelfModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Select Shelf</Text>
            <ScrollView showsVerticalScrollIndicator={false}>
              {READING_SHELVES.map((s) => (
                <TouchableOpacity
                  key={s}
                  style={styles.modalItem}
                  onPress={() => {
                    setShelf(s);
                    setShowShelfModal(false);
                  }}
                >
                  <Text
                    style={[
                      styles.modalItemText,
                      shelf === s && styles.modalItemTextActive,
                    ]}
                  >
                    {s}
                  </Text>
                  {shelf === s && (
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
              onPress={() => setShowShelfModal(false)}
            >
              <Text style={styles.modalCloseButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Genre picker */}
      <Modal visible={showGenreModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Select Genre</Text>
            <ScrollView showsVerticalScrollIndicator={false}>
              {GENRES.map((g) => (
                <TouchableOpacity
                  key={g}
                  style={styles.modalItem}
                  onPress={() => {
                    setGenre(g);
                    setShowGenreModal(false);
                  }}
                >
                  <Text
                    style={[
                      styles.modalItemText,
                      genre === g && styles.modalItemTextActive,
                    ]}
                  >
                    {g}
                  </Text>
                  {genre === g && (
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingHorizontal: 24,
    paddingTop: 24,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  title: { fontSize: 24, fontWeight: "700", color: Colors.textPrimary },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.inputBackground,
    justifyContent: "center",
    alignItems: "center",
  },
  lookupContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 12,
  },
  isbnInput: {
    flex: 1,
    backgroundColor: Colors.inputBackground,
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 50,
    fontSize: 16,
    color: Colors.textPrimary,
  },
  fetchButton: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    height: 50,
    paddingHorizontal: 24,
    justifyContent: "center",
    alignItems: "center",
  },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "bold" },
  scanButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.primaryLight,
    height: 50,
    borderRadius: 12,
    gap: 8,
    marginBottom: 24,
  },
  scanButtonText: { color: Colors.primary, fontWeight: "700", fontSize: 16 },
  divider: {
    height: 1,
    backgroundColor: Colors.inputBackground,
    marginBottom: 24,
  },
  coverPreviewContainer: { alignItems: "center", marginBottom: 24 },
  coverImage: {
    width: 100,
    height: 150,
    borderRadius: 12,
    backgroundColor: Colors.inputBackground,
  },
  label: {
    fontSize: 14,
    fontWeight: "700",
    color: Colors.textSecondary,
    marginBottom: 8,
    marginLeft: 4,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  input: {
    backgroundColor: Colors.inputBackground,
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 50,
    fontSize: 16,
    color: Colors.textPrimary,
    marginBottom: 16,
  },
  dropdownInput: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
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
  row: { flexDirection: "row", justifyContent: "space-between" },
  halfInput: { width: "48%" },
  saveButton: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    height: 56,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 20,
  },
  saveButtonText: { color: "#fff", fontSize: 18, fontWeight: "bold" },

  // FIXED SCANNER STYLING LAYOUT
  cameraContainer: { flex: 1, backgroundColor: "#000" },
  cameraOverlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.2)",
  },
  cameraHeader: {
    width: "100%",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  cameraTitle: { color: "white", fontSize: 20, fontWeight: "bold" },
  cameraClose: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  targetFrame: {
    width: 280,
    height: 160,
    borderStyle: "solid",
    borderWidth: 2,
    borderColor: Colors.primary,
    borderRadius: 16,
  },
  hintText: {
    color: "white",
    fontSize: 14,
    fontWeight: "600",
    backgroundColor: "rgba(0,0,0,0.6)",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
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
  modalItemTextActive: { color: Colors.primary, fontWeight: "bold" },
  modalCloseButton: {
    backgroundColor: Colors.primary,
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 16,
  },
  modalCloseButtonText: { color: "white", fontWeight: "bold", fontSize: 16 },
});
