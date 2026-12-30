import * as SecureStore from "expo-secure-store";
import { access, key } from "@/utils/updateAccess";
import { TextInput, Platform } from "react-native";
import { useEffect } from "react";
import { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  Linking,
} from "react-native";
import { router } from "expo-router";
import Screen from "@/components/Screen";
import { useTheme } from "@/context/Theme";
import { useUpdates } from "@/context/Updates";
import { reader } from "@/utils/native";
import { highlights, repo } from "@/utils/releases";
export default function UpdatesScreen() {
  const { Colors, heading, eyebrow, surface, fieldStyle } = useTheme();
  const { items, available, checking, error, checked, check } = useUpdates();
  const [progress, setProgress] = useState<number | null>(null);
  const busy = progress !== null;
  const [editing, setEditing] = useState(false);
  const [token, setToken] = useState("");
  const [connected, setConnected] = useState(false);
  useEffect(() => {
    access()
      .then((v) => setConnected(!!v))
      .catch(() => {});
  }, []);
  async function changeAccess(value: string) {
    try {
      if (value)
        await SecureStore.setItemAsync(key, value, {
          requireAuthentication: false,
        });
      else await SecureStore.deleteItemAsync(key);
      setConnected(!!value);
      setEditing(false);
      setToken("");
      check();
    } catch {
      Alert.alert(
        "Could not change GitHub access",
        "Check secure storage on your device.",
      );
    }
  }
  async function install() {
    if (!reader || !available?.code || !available.hash || busy) return;
    setProgress(0);
    const sub = reader.addListener("progress", (v) => setProgress(v.percent));
    try {
      const result = await reader.install(
        available.tag,
        available.code,
        available.hash,
        String(available.assetId ?? ""),
        (await access()) ?? "",
      );
      if (result === "permission")
        Alert.alert(
          "Installation permission",
          "Allow ShelfMind to install updates in Settings, then return here and tap Update again.",
        );
    } catch {
      Alert.alert(
        "Update stopped",
        "The APK couldn’t be downloaded, verified or opened. Your installed app is unchanged.",
      );
    } finally {
      sub.remove();
      setProgress(null);
    }
  }
  return (
    <Screen>
      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: 70, gap: 16 }}
      >
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={{ color: Colors.primary, fontSize: 17 }}>‹ Back</Text>
        </TouchableOpacity>
        <Text style={heading}>Updates</Text>
        <View style={{ ...surface, padding: 18, gap: 12 }}>
          <Text style={eyebrow}>
            {reader
              ? "Installed · " + reader.version + " (" + reader.build + ")"
              : "Release history"}
          </Text>
          <Text
            style={{
              color: Colors.textPrimary,
              fontSize: 18,
              fontWeight: "700",
            }}
          >
            {available
              ? "Build " + available.code + " available"
              : checking
                ? "Checking releases…"
                : error
                  ? "Check unavailable"
                  : reader && checked
                    ? "No newer verified release"
                    : "ShelfMind"}
          </Text>
          {!!error && (
            <View style={{ gap: 12 }}>
              <Text style={{ color: Colors.destructive }}>{error}</Text>
              <TouchableOpacity
                onPress={() =>
                  Linking.openURL(
                    "https://github.com/" + repo + "/releases/latest",
                  )
                }
              >
                <Text style={{ color: Colors.primary, fontWeight: "700" }}>
                  Open latest release ↗
                </Text>
              </TouchableOpacity>
            </View>
          )}
          {available && (
            <TouchableOpacity
              disabled={busy}
              onPress={install}
              style={{
                padding: 15,
                backgroundColor: Colors.button,
                borderRadius: 18,
              }}
            >
              <Text
                style={{
                  color: "white",
                  textAlign: "center",
                  fontWeight: "700",
                }}
              >
                {busy
                  ? progress === 100
                    ? "Verifying…"
                    : "Downloading · " + progress + "%"
                  : "Update · " +
                    ((available.size ?? 0) / 1e6).toFixed(1) +
                    " MB"}
              </Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity disabled={checking || busy} onPress={check}>
            <Text style={{ color: Colors.primary, fontWeight: "700" }}>
              Check for updates
            </Text>
          </TouchableOpacity>
          {!!checked && (
            <Text style={{ color: Colors.textSecondary }}>
              Last checked {new Date(checked).toLocaleString()}
            </Text>
          )}
        </View>
        {Platform.OS === "android" && (
          <View style={{ ...surface, padding: 18, gap: 14 }}>
            <Text style={eyebrow}>Private releases</Text>
            <TouchableOpacity
              disabled={checking || busy}
              onPress={() => {
                setEditing(!editing);
                setToken("");
              }}
            >
              <Text style={{ color: Colors.primary, fontWeight: "700" }}>
                {editing
                  ? "Cancel"
                  : connected
                    ? "Manage GitHub access"
                    : "Connect GitHub"}
              </Text>
            </TouchableOpacity>
            {editing && (
              <>
                <Text style={{ color: Colors.textSecondary, lineHeight: 21 }}>
                  Create a fine-grained token for albynbabu97/shelfMind only.
                  Choose read-only Contents access. The token stays in secure
                  storage on this device until removed, including after
                  ShelfMind sign-out.
                </Text>
                <TouchableOpacity
                  onPress={() =>
                    Linking.openURL(
                      "https://github.com/settings/personal-access-tokens/new",
                    )
                  }
                >
                  <Text style={{ color: Colors.primary }}>
                    Open GitHub token settings ↗
                  </Text>
                </TouchableOpacity>
                <TextInput
                  secureTextEntry
                  autoComplete="off"
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={fieldStyle}
                  placeholder="Fine-grained token"
                  placeholderTextColor={Colors.textSecondary}
                  value={token}
                  onChangeText={setToken}
                />
                <TouchableOpacity
                  disabled={
                    !token.trim().startsWith("github_pat_") || checking || busy
                  }
                  onPress={() => changeAccess(token.trim())}
                >
                  <Text
                    style={{
                      fontWeight: "700",
                      color: token.trim().startsWith("github_pat_")
                        ? Colors.primary
                        : Colors.textSecondary,
                    }}
                  >
                    Save and check
                  </Text>
                </TouchableOpacity>
                {connected && (
                  <TouchableOpacity
                    disabled={checking || busy}
                    onPress={() => changeAccess("")}
                  >
                    <Text style={{ color: Colors.destructive }}>
                      Remove access
                    </Text>
                  </TouchableOpacity>
                )}
              </>
            )}
          </View>
        )}
        <Text style={[heading, { fontSize: 23 }]}>What’s new</Text>
        {reader?.version === "1.1.0" && (
          <Text style={{ color: Colors.textPrimary, lineHeight: 22 }}>
            {highlights}
          </Text>
        )}
        {items.map((item) => (
          <View key={item.tag} style={{ ...surface, padding: 18, gap: 10 }}>
            <Text style={eyebrow}>
              {item.date}
              {item.code && item.code === reader?.build ? " · Installed" : ""}
            </Text>
            <Text
              style={{
                color: Colors.textPrimary,
                fontSize: 19,
                fontWeight: "800",
              }}
            >
              {item.tag}
            </Text>
            <Text
              selectable
              style={{ color: Colors.textSecondary, lineHeight: 22 }}
            >
              {item.notes}
            </Text>
            <TouchableOpacity
              onPress={() =>
                Linking.openURL(
                  "https://github.com/" +
                    repo +
                    "/releases/tag/" +
                    encodeURIComponent(item.tag),
                )
              }
            >
              <Text style={{ color: Colors.primary }}>View on GitHub ↗</Text>
            </TouchableOpacity>
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}
