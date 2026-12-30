import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useTheme } from "./Theme";
import {
  AppState,
  Alert,
  Modal,
  View,
  Text,
  TouchableOpacity,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { reader } from "@/utils/native";
import {
  archive,
  highlights,
  latest,
  parseRelease,
  Release,
  repo,
} from "@/utils/releases";
type State = {
  items: Release[];
  available?: Release;
  checking: boolean;
  error: string;
  check: () => void;
  checked: number;
};
const Context = createContext<State>({
  items: archive,
  checking: false,
  error: "",
  check: () => {},
  checked: 0,
});
export const useUpdates = () => useContext(Context);
export function Updates({ children }: { children: ReactNode }) {
  const { Colors, heading, eyebrow } = useTheme();
  const [welcome, setWelcome] = useState("");
  const [items, setItems] = useState(archive);
  const [checking, setChecking] = useState(false);
  const [checked, setChecked] = useState(0);
  const [error, setError] = useState("");
  const running = useRef(false);
  const check = useCallback(async (manual = true) => {
    if (running.current) return;
    running.current = true;
    try {
      if (
        !manual &&
        Date.now() - Number(await AsyncStorage.getItem("releaseTime")) <
          86400000
      )
        return;
      setChecking(true);
      setError("");
      const list: Release[] = [];
      for (let page = 1; ; page++) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 20000);
        try {
          const response = await fetch(
            "https://api.github.com/repos/" +
              repo +
              "/releases?per_page=100&page=" +
              page,
            { signal: controller.signal },
          );
          if (!response.ok) throw Error();
          const data = await response.json();
          if (!Array.isArray(data)) throw Error();
          list.push(...data.flatMap(parseRelease));
          if (data.length < 100) break;
        } finally {
          clearTimeout(timer);
        }
      }
      if (!list.length) throw Error();
      const all = [
        ...list,
        ...archive.filter((r) => !list.some((x) => x.tag === r.tag)),
      ];
      const now = Date.now();
      setItems(all);
      setChecked(now);
      await AsyncStorage.multiSet([
        ["releaseHistory", JSON.stringify(all)],
        ["releaseTime", String(now)],
      ]);
      const next = reader && latest(all, reader.build);
      if (
        !manual &&
        next &&
        (await AsyncStorage.getItem("skipRelease")) !== next.tag
      ) {
        Alert.alert(
          "ShelfMind update available",
          "Android build " + next.code + " is ready.",
          [
            {
              text: "Skip this version",
              onPress: () => {
                void AsyncStorage.setItem("skipRelease", next.tag);
              },
            },
            { text: "Later" },
            { text: "Review", onPress: () => router.push("/updates") },
          ],
        );
      }
    } catch {
      setError("Couldn’t refresh GitHub releases. Showing saved history.");
    } finally {
      running.current = false;
      setChecking(false);
    }
  }, []);
  useEffect(() => {
    async function start() {
      const history = await AsyncStorage.getItem("releaseHistory");
      if (history) {
        setItems(JSON.parse(history));
        setChecked(Number(await AsyncStorage.getItem("releaseTime")));
      }
      const previous = await AsyncStorage.getItem("installedBuild");
      if (reader) {
        await AsyncStorage.setItem("installedBuild", String(reader.build));
        if (previous && Number(previous) < reader.build) {
          const current: Release | undefined = history
            ? JSON.parse(history).find((r: Release) => r.code === reader?.build)
            : undefined;
          setWelcome(
            current?.notes.slice(0, 400) ?? "Your update is installed.",
          );
        } else if (!previous && reader.version === "1.1.0")
          setWelcome(highlights);
      }
      await check(false);
    }
    start().catch(() => check());
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") void check(false);
    });
    return () => sub.remove();
  }, [check]);
  return (
    <Context.Provider
      value={{
        items,
        checking,
        error,
        checked,
        check: () => check(),
        available: reader ? latest(items, reader.build) : undefined,
      }}
    >
      {children}
      <Modal
        transparent
        animationType="slide"
        visible={!!welcome}
        onRequestClose={() => setWelcome("")}
      >
        <View
          style={{
            flex: 1,
            justifyContent: "flex-end",
            backgroundColor: "#090B2777",
          }}
        >
          <View
            style={{
              backgroundColor: Colors.cardBackground,
              padding: 26,
              paddingBottom: 48,
              borderTopLeftRadius: 32,
              borderTopRightRadius: 32,
              gap: 18,
            }}
          >
            <Text style={eyebrow}>ShelfMind {reader?.version}</Text>
            <Text style={heading}>What’s new</Text>
            <Text
              style={{
                fontSize: 16,
                lineHeight: 25,
                color: Colors.textSecondary,
              }}
            >
              {welcome}
            </Text>
            <TouchableOpacity
              onPress={() => setWelcome("")}
              style={{
                backgroundColor: Colors.button,
                padding: 16,
                borderRadius: 18,
              }}
            >
              <Text
                style={{
                  textAlign: "center",
                  fontWeight: "700",
                  color: "white",
                }}
              >
                Continue
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                setWelcome("");
                router.push("/updates");
              }}
            >
              <Text style={{ color: Colors.primary, textAlign: "center" }}>
                Full version history
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </Context.Provider>
  );
}
