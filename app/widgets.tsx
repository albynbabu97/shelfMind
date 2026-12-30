import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import Screen from "@/components/Screen";
import { useTheme } from "@/context/Theme";
export default function Widgets() {
  const { Colors, heading, eyebrow } = useTheme();
  return (
    <Screen>
      <ScrollView
        contentContainerStyle={{ padding: 22, paddingBottom: 60, gap: 16 }}
      >
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={{ color: Colors.primary, fontSize: 17 }}>‹ Profile</Text>
        </TouchableOpacity>
        <Text style={heading}>Home screen widgets</Text>
        <Text style={{ color: Colors.textSecondary, lineHeight: 22 }}>
          Press and hold an empty spot on your Android home screen. Choose
          Widgets, find ShelfMind and drag a widget into place.
        </Text>
        <Text style={eyebrow}>Compact · 2 × 1</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
          {(
            [
              ["STREAK", "7", "days", "#45235F", "#93427F", "#FFD5B0"],
              ["READING", "48%", "read", "#202056", "#5048D6", "#BFD8FF"],
              ["LIBRARY", "12/20", "books", "#103750", "#156A79", "#A3F8E5"],
            ] as const
          ).map(([label, value, unit, a, b, accent]) => (
            <LinearGradient
              key={label}
              colors={[a, b]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={{
                borderRadius: 18,
                paddingHorizontal: 14,
                paddingVertical: 11,
                width: "48%",
              }}
            >
              <Text
                style={{
                  color: accent,
                  fontSize: 10,
                  fontWeight: "800",
                  letterSpacing: 1,
                }}
              >
                {label}
              </Text>
              <Text style={{ color: "white", fontWeight: "800", fontSize: 20 }}>
                {value}{" "}
                <Text
                  style={{ color: accent, fontSize: 12, fontWeight: "500" }}
                >
                  {unit}
                </Text>
              </Text>
            </LinearGradient>
          ))}
        </View>
        <Text style={eyebrow}>Wide previews</Text>
        {[
          ["Reading", "NOW READING", "The Midnight Library", "Page 146 of 304"],
          [
            "Library",
            "SHELFMIND  /  7 day streak",
            "The Midnight Library",
            "12 of 20 books",
          ],
        ].map(([name, label, title, detail]) => (
          <View key={name} style={{ gap: 8 }}>
            <Text
              style={{
                color: Colors.textPrimary,
                fontSize: 17,
                fontWeight: "700",
              }}
            >
              {name}
            </Text>
            <LinearGradient
              colors={["#242055", "#5146DA"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={{
                width: "100%",
                minHeight: 112,
                justifyContent: "center",
                borderRadius: 24,
                padding: 18,
                gap: 3,
              }}
            >
              <Text style={{ color: "#DACFFF", fontSize: 12 }}>{label}</Text>
              <Text
                style={{ color: "white", fontSize: 18, fontWeight: "bold" }}
              >
                {title}
              </Text>
              <Text style={{ color: "#F0F1FF", fontSize: 13 }}>{detail}</Text>
            </LinearGradient>
          </View>
        ))}
        <Text style={{ color: Colors.textSecondary, lineHeight: 22 }}>
          Examples use sample numbers. Widgets show your last synced data,
          including your current book title. Tap one to open ShelfMind.
        </Text>
      </ScrollView>
    </Screen>
  );
}
