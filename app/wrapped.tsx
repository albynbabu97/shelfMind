import { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import { doc, collection, getDoc, getDocs } from "firebase/firestore";
import Screen from "@/components/Screen";
import ShareArt from "@/components/ShareArt";
import { useTheme } from "@/context/Theme";
import { useAuth } from "@/context/AuthContext";
import { db } from "@/firebaseConfig";
import { annual } from "@/utils/wrapped";
export default function Wrapped() {
  const { Colors, heading, eyebrow } = useTheme();
  const { user } = useAuth();
  const [data, setData] = useState<Record<number, ReturnType<typeof annual>>>(
    {},
  );
  const [failed, setFailed] = useState(false);
  const now = new Date().getFullYear();
  const [year, setYear] = useState(now);
  useEffect(() => {
    if (!user) return;
    let active = true;
    Promise.all([
      getDoc(doc(db, "profiles", user.uid)),
      getDocs(collection(db, "users", user.uid, "books")),
    ])
      .then(([profile, snapshot]) => {
        const days = profile.data()?.readingDays ?? {};
        const books = snapshot.docs.map((d) => d.data());
        const years = new Set([
          now,
          ...Object.keys(days).map((k) => Number(k.slice(0, 4))),
          ...books
            .filter((b) => b.completedOn)
            .map((b) => Number(b.completedOn.slice(0, 4))),
        ]);
        if (active)
          setData(
            Object.fromEntries(
              [...years].map((y) => [y, annual(days, books, y)]),
            ),
          );
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [user]);
  const stats = data[year];
  return (
    <Screen>
      <ScrollView
        contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: 60 }}
      >
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={{ color: Colors.primary, fontSize: 17 }}>‹ Profile</Text>
        </TouchableOpacity>
        <Text style={heading}>ShelfMind Wrapped</Text>
        <View style={{ flexDirection: "row", gap: 14, flexWrap: "wrap" }}>
          {Object.keys(data)
            .reverse()
            .map((y) => (
              <TouchableOpacity key={y} onPress={() => setYear(Number(y))}>
                <Text
                  style={[
                    eyebrow,
                    {
                      fontSize: 15,
                      color:
                        Number(y) === year
                          ? Colors.primary
                          : Colors.textSecondary,
                    },
                  ]}
                >
                  {y}
                </Text>
              </TouchableOpacity>
            ))}
        </View>
        {failed ? (
          <Text style={{ color: Colors.destructive }}>
            Couldn’t load your reading history.
          </Text>
        ) : !stats ? (
          <ActivityIndicator />
        ) : (
          <>
            <ShareArt key={year} label="Share my year">
              <View>
                <Text
                  style={{ color: "#FFF", fontWeight: "800", fontSize: 24 }}
                >
                  {year} Wrapped
                </Text>
                <Text
                  style={{ color: "white", fontSize: 46, fontWeight: "900" }}
                >
                  {stats.pages.toLocaleString()}
                </Text>
                <Text style={{ color: "white" }}>pages logged</Text>
              </View>
              <View
                style={{ flexDirection: "row", alignItems: "flex-end", gap: 5 }}
              >
                {stats.months.map((n, i) => (
                  <View key={i} style={{ flex: 1, gap: 5 }}>
                    <View
                      style={{
                        height: 4 + (54 * n) / Math.max(...stats.months, 1),
                        backgroundColor: n ? "white" : "#FFFFFF50",
                        borderRadius: 4,
                      }}
                    />
                    <Text style={{ fontSize: 10, color: "white" }}>
                      {"JFMAMJJASOND"[i]}
                    </Text>
                  </View>
                ))}
              </View>
              <Text
                style={{
                  color: "white",
                  fontSize: 17,
                  lineHeight: 26,
                  fontWeight: "700",
                }}
              >
                {stats.active} reading days · {stats.best} best streak{"\n"}
                {stats.finished} recorded finishes
              </Text>
              {!!stats.author && (
                <Text style={{ color: "white" }}>
                  Most read · {stats.author}
                </Text>
              )}
              {!!stats.genre && (
                <Text style={{ color: "white" }}>
                  Top genre · {stats.genre}
                </Text>
              )}
              {!!stats.favorite && (
                <Text style={{ color: "white" }}>
                  Highest rated · {stats.favorite}
                </Text>
              )}
            </ShareArt>
            <Text style={{ lineHeight: 21, color: Colors.textSecondary }}>
              Pages reflect logged progress. Finishes count when a saved book
              moves to Completed. Imported and previously completed books have
              no assumed finish date.
            </Text>
          </>
        )}
      </ScrollView>
    </Screen>
  );
}
