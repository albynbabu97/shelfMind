import { reader } from "@/utils/native";
import { useRef, useState, ReactNode } from "react";
import {
  Text,
  View,
  TouchableOpacity,
  Alert,
  Platform,
  PixelRatio,
} from "react-native";
import { captureRef } from "react-native-view-shot";
import { LinearGradient } from "expo-linear-gradient";
import * as Sharing from "expo-sharing";
import { useTheme } from "@/context/Theme";
const palettes = [
  { name: "Iris", colors: ["#241946", "#5341C8", "#8F75EB"] },
  { name: "Forest", colors: ["#092F3B", "#10625D", "#409278"] },
  { name: "Ember", colors: ["#451C40", "#8D345C", "#D66844"] },
] as const;
export default function ShareArt({
  children,
  label,
}: {
  children: ReactNode;
  label: string;
}) {
  const { Colors } = useTheme();
  const ref = useRef<View>(null);
  const [palette, setPalette] = useState<number>(0);
  const [busy, setBusy] = useState(false);
  const [story, setStory] = useState(false);
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 });
  async function share(save = false) {
    setBusy(true);
    try {
      if (!save && !(await Sharing.isAvailableAsync())) throw Error();
      const uri = await captureRef(ref, {
        format: "png",
        result: "tmpfile",
        width: 1080 / PixelRatio.get(),
        height: (1080 * height) / (width * PixelRatio.get()),
      });
      if (save && reader) {
        await reader.saveCard(uri);
        Alert.alert("Saved", "Look in Pictures / ShelfMind.");
        return;
      }
      await Sharing.shareAsync(uri, {
        mimeType: "image/png",
        dialogTitle: label,
      });
    } catch {
      Alert.alert(
        "Couldn't share image",
        "Please try again on a mobile device.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <View style={{ gap: 15 }}>
      <View
        collapsable={false}
        ref={ref}
        onLayout={(e) => setSize(e.nativeEvent.layout)}
      >
        <LinearGradient
          colors={palettes[palette].colors}
          style={{
            minHeight: width * (story ? 16 / 9 : 1.15),
            padding: 26,
            justifyContent: "space-between",
            gap: 24,
            overflow: "hidden",
          }}
        >
          <View
            style={{
              position: "absolute",
              height: 280,
              width: 280,
              top: -135,
              right: -94,
              borderRadius: 140,
              borderColor: "#FFFFFF16",
              borderWidth: 42,
            }}
          />
          <Text
            style={{
              color: "#F5F0FF",
              fontSize: 12,
              fontWeight: "800",
              letterSpacing: 2.3,
            }}
          >
            SHELFMIND ✦
          </Text>
          {children}
          <View
            style={{
              width: 42,
              height: 4,
              backgroundColor: "#FFFFFFAA",
              borderRadius: 4,
            }}
          />
        </LinearGradient>
      </View>
      <View style={{ flexDirection: "row", gap: 10, justifyContent: "center" }}>
        {palettes.map((p, i) => (
          <TouchableOpacity
            key={p.name}
            disabled={busy}
            onPress={() => setPalette(i)}
            accessibilityState={{ selected: palette === i }}
            style={{
              padding: 10,
              borderRadius: 22,
              backgroundColor:
                palette === i ? Colors.primaryLight : Colors.cardBackground,
              flexDirection: "row",
              gap: 6,
              alignItems: "center",
            }}
          >
            <View
              style={{
                backgroundColor: p.colors[1],
                width: 14,
                height: 14,
                borderRadius: 9,
              }}
            />
            <Text style={{ color: Colors.textPrimary, fontWeight: "600" }}>
              {p.name}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      <TouchableOpacity disabled={busy} onPress={() => setStory(!story)}>
        <Text
          style={{ color: Colors.primary, textAlign: "center", padding: 6 }}
        >
          {story ? "Switch to compact card" : "Use story format · 9 × 16"}
        </Text>
      </TouchableOpacity>
      {Platform.OS !== "web" && (
        <TouchableOpacity
          disabled={busy || !width}
          style={{
            backgroundColor: Colors.button,
            padding: 16,
            borderRadius: 20,
          }}
          onPress={() => share()}
        >
          <Text
            style={{ textAlign: "center", color: "white", fontWeight: "700" }}
          >
            {busy ? "Preparing…" : label}
          </Text>
        </TouchableOpacity>
      )}
      {reader &&
        Platform.OS === "android" &&
        Number(Platform.Version) >= 29 && (
          <TouchableOpacity
            disabled={busy || !width}
            onPress={() => share(true)}
          >
            <Text
              style={{
                color: Colors.primary,
                textAlign: "center",
                padding: 8,
                fontWeight: "700",
              }}
            >
              Save to Photos
            </Text>
          </TouchableOpacity>
        )}
    </View>
  );
}
