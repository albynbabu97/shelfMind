import { ComponentProps } from "react";
import { View, Text, TouchableOpacity, Alert, Platform } from "react-native";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { router } from "expo-router";
import { useTheme, useAppearance } from "@/context/Theme";
import { useUpdates } from "@/context/Updates";
import { reader } from "@/utils/native";
import Reminder from "./Reminder";
export default function ProfileMenu({ logout }: { logout: () => void }) {
  const { Colors, surface, eyebrow } = useTheme();
  const { mode, change } = useAppearance();
  const { available } = useUpdates();
  function row(
    icon: ComponentProps<typeof Icon>["name"],
    label: string,
    onPress: () => void,
    badge?: string,
  ) {
    const color = icon === "logout" ? Colors.destructive : Colors.primary;
    return (
      <TouchableOpacity
        accessibilityRole="button"
        onPress={onPress}
        style={{
          padding: 14,
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
        }}
      >
        <View
          style={{
            padding: 8,
            borderRadius: 14,
            backgroundColor: Colors.primaryLight,
          }}
        >
          <Icon name={icon} color={color} size={21} />
        </View>
        <Text
          style={{
            flex: 1,
            fontWeight: "700",
            fontSize: 16,
            color: icon === "logout" ? color : Colors.textPrimary,
          }}
        >
          {label}
        </Text>
        {!!badge && (
          <Text style={{ fontWeight: "700", color: Colors.primary }}>
            {badge}
          </Text>
        )}
        <Icon name="chevron-right" size={20} color={Colors.textSecondary} />
      </TouchableOpacity>
    );
  }
  return (
    <View style={{ marginTop: 24, gap: 13 }}>
      <Text style={eyebrow}>Your reading</Text>
      <View style={surface}>
        {row("chart-timeline-variant", "Reading activity", () =>
          router.push("/activity"),
        )}
        {row("creation", "ShelfMind Wrapped", () => router.push("/wrapped"))}
      </View>
      <Text style={[eyebrow, { marginTop: 8 }]}>Preferences</Text>
      <View style={{ ...surface, padding: 16, gap: 12 }}>
        <Text
          style={{ color: Colors.textPrimary, fontWeight: "700", fontSize: 16 }}
        >
          Appearance
        </Text>
        <View style={{ flexDirection: "row", gap: 6 }}>
          {(["system", "light", "dark"] as const).map((m) => (
            <TouchableOpacity
              key={m}
              accessibilityRole="radio"
              accessibilityState={{ checked: m === mode }}
              onPress={() => change(m)}
              style={{
                flex: 1,
                paddingVertical: 12,
                borderRadius: 15,
                backgroundColor:
                  m === mode ? Colors.button : Colors.inputBackground,
              }}
            >
              <Text
                style={{
                  textTransform: "capitalize",
                  textAlign: "center",
                  fontWeight: "700",
                  color: m === mode ? "white" : Colors.textSecondary,
                }}
              >
                {m}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
      <Reminder />
      <Text style={[eyebrow, { marginTop: 8 }]}>Application</Text>
      <View style={surface}>
        {Platform.OS === "android" &&
          row("widgets-outline", "Home screen widgets", () =>
            Alert.alert(
              "Add a widget",
              "Press and hold an empty space on your home screen. Choose Widgets, then ShelfMind. Drag Streak, Reading or Library onto your screen. Widgets display your last synced reading data, including your current book title. Tap a widget to open ShelfMind.",
            ),
          )}
        {row(
          "update",
          "Updates & changelog",
          () => router.push("/updates"),
          available ? "New" : undefined,
        )}
        {row("logout", "Sign out", logout)}
      </View>
      <Text style={{ color: Colors.textSecondary, textAlign: "center" }}>
        ShelfMind {reader ? reader.version + " · Build " + reader.build : ""}
      </Text>
    </View>
  );
}
