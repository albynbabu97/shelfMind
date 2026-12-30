import CoverPicker from "./CoverPicker";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import type { Dispatch, SetStateAction } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useTheme, themed } from "@/context/Theme";
import { GENRES } from "../constants/Genres";
import { READING_SHELVES } from "../constants/Shelves";
import type { BookForm } from "../utils/bookForm";

type Props = {
  form: BookForm;
  disabled: boolean;
  onCoverBusy: (busy: boolean) => void;
  setForm: Dispatch<SetStateAction<BookForm>>;
};

export default function BookFields({
  form,
  setForm,
  disabled,
  onCoverBusy,
}: Props) {
  const theme = useTheme();
  const { Colors, eyebrow } = theme;
  const styles = getStyles(theme);
  const finished = form.shelf === "Completed" && Number(form.pageCount) > 0;
  return (
    <>
      <CoverPicker
        title={form.title}
        value={form.coverImage}
        onChange={(coverImage) => setForm((prev) => ({ ...prev, coverImage }))}
        disabled={disabled}
        onBusy={onCoverBusy}
      />
      <Text style={eyebrow}>Book details</Text>
      <Text style={styles.label}>Title *</Text>
      <TextInput
        style={styles.input}
        value={form.title}
        onChangeText={(t) => setForm({ ...form, title: t })}
      />

      <Text style={styles.label}>Author *</Text>
      <TextInput
        style={styles.input}
        value={form.author}
        onChangeText={(t) => setForm({ ...form, author: t })}
      />

      <Text style={[eyebrow, { marginTop: 26 }]}>Reading progress</Text>
      <View style={[styles.row, { justifyContent: "space-between" }]}>
        <View style={styles.halfInput}>
          <Text style={styles.label}>Current Page</Text>
          <TextInput
            style={styles.input}
            editable={!finished}
            value={finished ? form.pageCount : form.currentPage}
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

      <Text style={styles.label}>Reading status</Text>
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          rowGap: 8,
          marginBottom: 16,
        }}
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
              {s === "DNF" ? "Did not finish" : s}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      <TouchableOpacity
        style={styles.favoriteRow}
        onPress={() => setForm({ ...form, isFavorite: !form.isFavorite })}
      >
        <View style={styles.favoriteLabel}>
          <MaterialCommunityIcons
            name={form.isFavorite ? "heart" : "heart-outline"}
            size={22}
            color={form.isFavorite ? Colors.primary : Colors.textSecondary}
          />
          <Text style={styles.favoriteText}>Favorite</Text>
        </View>
        <MaterialCommunityIcons
          name={form.isFavorite ? "checkbox-marked" : "checkbox-blank-outline"}
          size={24}
          color={form.isFavorite ? Colors.primary : Colors.textSecondary}
        />
      </TouchableOpacity>

      <Text style={styles.label}>Genre</Text>
      <TextInput
        style={styles.input}
        placeholder="Type a genre or choose below"
        placeholderTextColor={Colors.textSecondary}
        value={form.genre}
        onChangeText={(genre) => setForm({ ...form, genre })}
      />
      <ScrollView
        horizontal
        keyboardShouldPersistTaps="handled"
        style={{ marginTop: 8 }}
      >
        {GENRES.map((genre) => (
          <TouchableOpacity
            key={genre}
            style={[styles.chip, genre === form.genre && styles.chipActive]}
            onPress={() => setForm({ ...form, genre })}
          >
            <Text style={styles.chipText}>{genre}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      <Text style={[eyebrow, { marginTop: 26 }]}>Reading journal</Text>
      <Text style={styles.label}>My rating</Text>
      <View style={styles.starsRow}>
        {[1, 2, 3, 4, 5].map((star) => (
          <TouchableOpacity
            key={star}
            accessibilityLabel={star + " out of 5"}
            onPress={() => setForm({ ...form, rating: star })}
          >
            <MaterialCommunityIcons
              name={star <= form.rating ? "star" : "star-outline"}
              size={32}
              color={Colors.starRating}
            />
          </TouchableOpacity>
        ))}

        {form.rating > 0 && (
          <TouchableOpacity onPress={() => setForm({ ...form, rating: 0 })}>
            <Text style={styles.chipTextActive}>Clear</Text>
          </TouchableOpacity>
        )}
      </View>

      <Text style={styles.label}>Review and notes</Text>
      <TextInput
        style={[styles.input, styles.multilineInput]}
        value={form.about}
        onChangeText={(t) => setForm({ ...form, about: t })}
        multiline
        textAlignVertical="top"
      />

      <Text style={styles.label}>Favorite quotes · one per line</Text>
      <TextInput
        style={[styles.input, styles.multilineInput]}
        value={form.quotes}
        onChangeText={(t) => setForm({ ...form, quotes: t })}
        multiline
        textAlignVertical="top"
      />
    </>
  );
}
const getStyles = themed(({ Colors, fieldStyle }) =>
  StyleSheet.create({
    favoriteRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      backgroundColor: Colors.cardBackground,
      borderWidth: 1,
      borderColor: Colors.border,
      borderRadius: 14,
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
    row: { flexDirection: "row", alignItems: "center" },
    halfInput: { width: "48%" },
    label: {
      fontSize: 14,
      fontWeight: "600",
      color: Colors.textSecondary,
      marginBottom: 8,
      marginTop: 16,
    },
    input: { ...fieldStyle },
    multilineInput: { minHeight: 112, paddingVertical: 14, lineHeight: 22 },
    starsRow: {
      alignItems: "center",
      flexWrap: "wrap",
      flexDirection: "row",
      gap: 8,
    },
    chip: {
      backgroundColor: Colors.cardBackground,
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderRadius: 20,
      marginRight: 8,
      borderWidth: 1,
      borderColor: Colors.border,
    },
    chipActive: {
      backgroundColor: Colors.primaryLight,
      borderColor: Colors.primary,
    },
    chipText: { color: Colors.textSecondary, fontWeight: "600" },
    chipTextActive: { color: Colors.primary, fontWeight: "bold" },
  }),
);
