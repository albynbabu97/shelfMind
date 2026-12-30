import { access } from "@/utils/updateAccess";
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
  fetchReleases,
  Release,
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
        Date.now() -
          Number(await AsyncStorage.getItem("releaseTime").catch(() => null)) <
          86400000
      )
        return;
      setChecking(true);
      setError("");
      const list = await fetchReleases(fetch, await access());
      const cached = await AsyncStorage.getItem("releaseHistory").catch(
        () => null,
      );
      let older: Release[] = [];
      try {
        const parsed = JSON.parse(cached ?? "[]");
        if (Array.isArray(parsed)) older = parsed;
      } catch {}
      const all = [...list, ...older, ...archive]
        .filter(
          (r, i, rows) =>
            r?.tag && rows.findIndex((item) => item?.tag === r.tag) === i,
        )
        .sort((a, b) => b.date.localeCompare(a.date));
      const now = Date.now();
      setItems(all);
      setChecked(now);
      await AsyncStorage.multiSet([
        ["releaseHistory", JSON.stringify(all)],
        ["releaseTime", String(now)],
      ]).catch(() => {});
      const next = reader && latest(all, reader.build);
      if (
        !manual &&
        next &&
        (await AsyncStorage.getItem("skipRelease").catch(() => null)) !==
          next.tag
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
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Couldn’t refresh releases.",
      );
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
        setChecked(
          Number(await AsyncStorage.getItem("releaseTime").catch(() => null)),
        );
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
