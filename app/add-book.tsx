import BookFields from "../components/BookFields";
import { emptyBook, prepareBook } from "../utils/bookForm";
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
import { Colors, serif } from "../constants/Colors";
import { useAuth } from "../context/AuthContext";
import { useDialog } from "../context/DialogContext";
import { db } from "../firebaseConfig";
import { getFriendlyErrorMessage } from "../utils/errorMessages";
import { lookupISBN } from "../utils/isbnLookup";

export default function AddBookModal() {
  const { user } = useAuth();
  const { showDialog } = useDialog();
  const insets = useSafeAreaInsets();

  const [form, setForm] = useState(emptyBook);
  const { isbn, coverImage } = form;
  const setIsbn = (isbn: string) => setForm((prev) => ({ ...prev, isbn }));
  // UI States
  const [isFetching, setIsFetching] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [scanned, setScanned] = useState(false);

  // Camera Permissions Hook
  const [permission, requestPermission] = useCameraPermissions();

  const startScanning = async () => {
    if (!permission?.granted) {
      const status = await requestPermission();
      if (!status.granted) {
        showDialog({
          title: "Camera access needed",
          message:
            "Allow camera access so you can scan book barcodes and ISBNs.",
          icon: "camera-outline",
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
        title: "Book not found",
        message:
          result.message ??
          "We couldn't find this book automatically. You can still add it manually.",
        icon: "search-outline",
      });
      return;
    }

    setForm((prev) => ({
      ...prev,
      title: result.title ?? "",
      author: result.author ?? "",
      coverImage: result.cover ?? emptyBook.coverImage,
      pageCount: result.pageCount ?? "",
      genre: result.genre ?? "",
    }));
  };

  const handleSave = async () => {
    const result = prepareBook(form);
    if (!result.book) {
      showDialog({
        title: "Check book details",
        message: result.error,
        icon: "alert-circle-outline",
      });
      return;
    }
    if (!user) return;

    setIsSaving(true);
    try {
      const booksRef = collection(db, "users", user.uid, "books");
      await addDoc(booksRef, {
        ...result.book,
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
        icon: "alert-circle-outline",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Screen edges={["top", "bottom"]}>
      <ScrollView
        style={styles.container}
        automaticallyAdjustKeyboardInsets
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
            autoCapitalize="characters"
            editable={!isFetching}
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

        <TouchableOpacity
          style={styles.scanButton}
          disabled={isFetching}
          onPress={startScanning}
        >
          <Ionicons name="barcode-outline" size={22} color={Colors.primary} />
          <Text style={styles.scanButtonText}>Scan Barcode / ISBN</Text>
        </TouchableOpacity>

        <View style={styles.divider} />

        {!!coverImage && (
          <View style={styles.coverPreviewContainer}>
            <Image source={{ uri: coverImage }} style={styles.coverImage} />
          </View>
        )}
        <BookFields form={form} setForm={setForm} />
        <TouchableOpacity
          style={styles.saveButton}
          onPress={handleSave}
          disabled={isSaving || isFetching}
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
      <Modal
        onRequestClose={() => setShowScanner(false)}
        visible={showScanner}
        animationType="fade"
        transparent={false}
      >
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
  title: {
    fontFamily: serif,
    letterSpacing: -0.7,
    fontSize: 24,
    fontWeight: "700",
    color: Colors.textPrimary,
  },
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
    backgroundColor: Colors.cardBackground,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 14,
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
});
