import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Picker from "expo-image-picker";
import { useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useTheme, themed } from "@/context/Theme";
import { prepareCover } from "../utils/coverPhoto";
import { BookCover } from "./LibraryBook";

type Props = {
  title: string;
  value: string;
  onChange: (image: string) => void;
  onBusy: (busy: boolean) => void;
  disabled: boolean;
};

export default function CoverPicker({
  title,
  value,
  onChange,
  onBusy,
  disabled,
}: Props) {
  const theme = useTheme();
  const { Colors, eyebrow } = theme;
  const styles = getStyles(theme);
  const [linkOpen, setLinkOpen] = useState(false);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const photo = value.startsWith("data:image/");
  const locked = working || disabled;
  const uri = value.trim();
  const pick = async (camera: boolean) => {
    Keyboard.dismiss();
    setWorking(true);
    onBusy(true);
    setError("");
    try {
      if (camera && Platform.OS !== "web") {
        const permission = await Picker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          setError(
            "Allow camera access in Settings to take a cover photo, or choose one from Photos.",
          );
          return;
        }
      }
      const options: Picker.ImagePickerOptions = {
        mediaTypes: ["images"],
        allowsEditing: Platform.OS === "android",
        aspect: [2, 3],
        quality: 1,
        cameraType: Picker.CameraType.back,
      };
      const result = camera
        ? await Picker.launchCameraAsync(options)
        : await Picker.launchImageLibraryAsync(options);
      if (result.canceled) return;
      const cover = await prepareCover(result.assets[0]);
      onChange(cover);
      setLinkOpen(false);
    } catch {
      setError(
        "Couldn’t load this photo. Try another image or use a cover link.",
      );
    } finally {
      setWorking(false);
      onBusy(false);
    }
  };
  return (
    <View style={styles.panel}>
      <View style={styles.header}>
        <Text style={eyebrow}>Book cover</Text>
        {!!value && (
          <TouchableOpacity
            hitSlop={8}
            disabled={locked}
            onPress={() => {
              onChange("");
              setError("");
              setLinkOpen(false);
            }}
          >
            <Text style={styles.remove}>Remove</Text>
          </TouchableOpacity>
        )}
      </View>
      <View style={styles.row}>
        <View accessibilityLabel="Cover preview" accessible>
          <BookCover
            book={{ title, coverImage: uri }}
            width={94}
            onImageError={() =>
              setError(
                "This link didn’t load. Check the address or choose a photo.",
              )
            }
          />
          {working && (
            <View style={styles.overlay}>
              <ActivityIndicator color="white" />
            </View>
          )}
        </View>
        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.primary}
            disabled={locked}
            onPress={() => pick(false)}
          >
            <MaterialCommunityIcons
              name="image-multiple"
              color="white"
              size={18}
            />
            <Text style={styles.white}>Photos</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.button}
            disabled={locked}
            onPress={() => pick(true)}
          >
            <MaterialCommunityIcons
              name="camera"
              color={Colors.primary}
              size={19}
            />
            <Text style={styles.action}>Camera</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.link}
            disabled={locked}
            accessibilityState={{ expanded: linkOpen }}
            onPress={() => setLinkOpen(!linkOpen)}
          >
            <MaterialCommunityIcons
              name="link-variant"
              color={Colors.primary}
              size={18}
            />
            <Text style={styles.action}>
              {linkOpen ? "Hide link" : "Use link"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
      {linkOpen && (
        <TextInput
          style={styles.field}
          accessibilityLabel="Cover image URL"
          placeholder="https://…"
          placeholderTextColor={Colors.textSecondary}
          keyboardType="url"
          autoCapitalize="none"
          autoCorrect={false}
          editable={!locked}
          value={photo ? "" : value}
          onChangeText={(text) => {
            setError("");
            onChange(text);
          }}
        />
      )}
      {!!error && (
        <Text accessibilityLiveRegion="polite" style={styles.error}>
          {error}
        </Text>
      )}
    </View>
  );
}
const base = {
  flexDirection: "row" as const,
  alignItems: "center" as const,
  justifyContent: "center" as const,
  gap: 7,
  minHeight: 44,
  borderRadius: 14,
};
const getStyles = themed(({ Colors }) =>
  StyleSheet.create({
    panel: {
      backgroundColor: Colors.cardBackground,
      padding: 16,
      borderRadius: 22,
      borderColor: Colors.border,
      borderWidth: 1,
      marginBottom: 24,
      gap: 14,
      marginTop: 12,
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    row: { flexDirection: "row", gap: 16, alignItems: "center" },
    actions: { flex: 1, gap: 6 },
    primary: { ...base, backgroundColor: Colors.button },
    button: { ...base, backgroundColor: Colors.primaryLight },
    link: { ...base },
    action: {
      color: Colors.primary,
      fontWeight: "600",
      fontSize: 14,
      flexShrink: 1,
    },
    white: { color: "white", fontWeight: "600", fontSize: 14, flexShrink: 1 },
    field: {
      minHeight: 46,
      paddingHorizontal: 12,
      backgroundColor: Colors.inputBackground,
      borderRadius: 12,
      color: Colors.textPrimary,
    },
    remove: { fontSize: 13, fontWeight: "600", color: Colors.destructive },
    error: { color: Colors.destructive, fontSize: 13, lineHeight: 19 },
    overlay: {
      ...StyleSheet.absoluteFill,
      justifyContent: "center",
      backgroundColor: "#123C35AA",
      borderRadius: 5,
    },
  }),
);
