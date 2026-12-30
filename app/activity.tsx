import { useState, useEffect } from "react";
import {
  ScrollView,
  Text,
  TouchableOpacity,
  View,
  ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { onSnapshot, doc } from "firebase/firestore";
import { useAuth } from "../context/AuthContext";
import { db } from "../firebaseConfig";
import Screen from "../components/Screen";
import Reminder from "../components/Reminder";
import { useTheme } from "@/context/Theme";
import { dayKey, shift, stats, Days } from "../utils/activity";
import { useToday } from "../hooks/useToday";
const palette = ["#e3e5f5", "#bbbfff", "#9096fc", "#6463ee", "#4032bc"];

const row = {
  flexDirection: "row" as const,
  alignItems: "center" as const,
  justifyContent: "space-between" as const,
  gap: 10,
};
export default function Activity() {
  const theme = useTheme();
  const { Colors, heading, surface, eyebrow } = theme;
  const card = { ...surface, padding: 18, gap: 12 };
  const { user } = useAuth();
  const [days, setDays] = useState<Days>();
  const [failed, setFailed] = useState(false);
  const [offset, setOffset] = useState(0);
  const [selected, select] = useState("");
  const now = useToday();
  useEffect(() => {
    if (user)
      return onSnapshot(
        doc(db, "profiles", user.uid),
        (snap) => setDays(snap.data()?.readingDays ?? {}),
        () => setFailed(true),
      );
  }, [user]);
  const month = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const totals = stats(days ?? {}, now, dayKey(month).slice(0, 7));
  const start = shift(now, -now.getDay() - 15 * 7);
  return (
    <Screen>
      <ScrollView
        contentContainerStyle={{ padding: 18, gap: 18, paddingBottom: 68 }}
      >
        <View style={row}>
          <TouchableOpacity
            accessibilityLabel="Back"
            hitSlop={10}
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace("/")
            }
          >
            <Icon name="arrow-left" size={26} color={Colors.primary} />
          </TouchableOpacity>
          <Text style={[heading, { flex: 1 }]}>Reading activity</Text>
        </View>
        {!days ? (
          failed ? (
            <Text style={{ color: Colors.textPrimary }}>
              Activity couldn’t load. Please reopen this page.
            </Text>
          ) : (
            <ActivityIndicator />
          )
        ) : (
          <>
            <View style={row}>
              {(["streak", "best"] as const).map((k) => (
                <View key={k} style={{ ...card, flex: 1 }}>
                  <Text style={eyebrow}>
                    {k === "streak" ? "Day streak" : "Best streak"}
                  </Text>
                  <Text style={heading}>
                    {totals[k]} {k === "streak" ? "🔥" : "🏆"}
                  </Text>
                </View>
              ))}
            </View>
            <View style={card}>
              <Text style={eyebrow}>Pages read · last 16 weeks</Text>
              <View style={{ flexDirection: "row", gap: 3 }}>
                <View style={{ width: 15, gap: 3 }}>
                  {Array.from("SMTWTFS").map((l, i) => (
                    <Text
                      key={i}
                      style={{
                        height: 16,
                        fontSize: 11,
                        color: Colors.textSecondary,
                      }}
                    >
                      {l}
                    </Text>
                  ))}
                </View>
                {Array.from({ length: 16 }, (_, w) => (
                  <View key={w} style={{ flex: 1, gap: 3 }}>
                    {Array.from({ length: 7 }, (_, i) => {
                      const key = dayKey(shift(start, w * 7 + i));
                      const n = days[key] || 0;
                      return key > dayKey(now) ? null : (
                        <TouchableOpacity
                          key={key}
                          accessibilityLabel={key + ", " + n + " pages"}
                          onPress={() => select(key)}
                          style={{
                            height: 16,
                            borderRadius: 4,
                            borderWidth: key === selected ? 2 : 0,
                            borderColor: Colors.ink,
                            backgroundColor:
                              palette[
                                n >= 40
                                  ? 4
                                  : n >= 20
                                    ? 3
                                    : n >= 10
                                      ? 2
                                      : n
                                        ? 1
                                        : 0
                              ],
                          }}
                        />
                      );
                    })}
                  </View>
                ))}
              </View>
              <View style={row}>
                <Text style={{ color: Colors.textSecondary }}>0</Text>
                {palette.map((c) => (
                  <View
                    key={c}
                    style={{
                      height: 10,
                      flex: 1,
                      borderRadius: 4,
                      backgroundColor: c,
                    }}
                  />
                ))}
                <Text style={{ color: Colors.textPrimary }}>40+</Text>
              </View>
              <Text style={{ color: Colors.ink, fontWeight: "700" }}>
                {selected || "Today"} · {days[selected || dayKey(now)] || 0}{" "}
                pages
              </Text>
            </View>
            <View style={card}>
              <View style={row}>
                {[-1, 0, 1].map((dir) =>
                  dir === 0 ? (
                    <Text key={0} style={eyebrow}>
                      {month.toLocaleDateString("en-US", {
                        month: "long",
                        year: "numeric",
                      })}
                    </Text>
                  ) : (
                    <TouchableOpacity
                      key={dir}
                      hitSlop={10}
                      disabled={!offset && dir === 1}
                      accessibilityLabel={
                        dir === 1 ? "Next month" : "Previous month"
                      }
                      onPress={() => setOffset(offset + dir)}
                      style={{ opacity: !offset && dir === 1 ? 0.25 : 1 }}
                    >
                      <Icon
                        name={dir === 1 ? "chevron-right" : "chevron-left"}
                        size={26}
                        color={Colors.primary}
                      />
                    </TouchableOpacity>
                  ),
                )}
              </View>
              <Text style={[heading, { textAlign: "center" }]}>
                {totals.pages} pages read
              </Text>
            </View>
            <Text style={{ color: Colors.textSecondary, lineHeight: 21 }}>
              Edit a saved book’s current page to record progress. Each day you
              advance counts once. Your streak resets after a full day without
              progress.
            </Text>
          </>
        )}
        <Reminder />
      </ScrollView>
    </Screen>
  );
}
