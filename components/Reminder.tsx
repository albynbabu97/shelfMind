import { useEffect, useState } from "react";
import { Alert, AppState, Platform, Switch, Text, View } from "react-native";
import { useTheme } from "@/context/Theme";
const identifier = "shelfmind-evening";
export default function Reminder() {
  const theme = useTheme();
  const { Colors, surface } = theme;
  const [active, setActive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  useEffect(() => {
    async function refresh() {
      try {
        const api = await import("expo-notifications");
        const scheduled = await api.getAllScheduledNotificationsAsync();
        setActive(
          scheduled.some((n) => n.identifier === identifier) &&
            (await api.getPermissionsAsync()).granted,
        );
        setError(false);
      } catch {
        setError(true);
      }
    }
    if (Platform.OS === "web") return;
    refresh();
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });
    return () => listener.remove();
  }, []);
  async function toggle(on: boolean) {
    setBusy(true);
    try {
      const api = await import("expo-notifications");
      if (on) {
        if (Platform.OS === "android")
          await api.setNotificationChannelAsync(identifier, {
            name: "Evening reading",
            importance: api.AndroidImportance.DEFAULT,
          });
        if (!(await api.requestPermissionsAsync()).granted) {
          Alert.alert(
            "Notifications disabled",
            "Allow notifications in device settings to enable reminders.",
          );
          return;
        }
        await api.scheduleNotificationAsync({
          identifier,
          content: {
            title: "Time for a few pages?",
            body: "Pick up your book and log your progress in ShelfMind.",
          },
          trigger: {
            type: api.SchedulableTriggerInputTypes.DAILY,
            hour: 20,
            minute: 0,
            channelId: identifier,
          },
        });
      } else await api.cancelScheduledNotificationAsync(identifier);
      setActive(on);
    } catch {
      Alert.alert(
        "Couldn't update reminder",
        "Check notification settings and try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <View
      style={{
        ...surface,
        padding: 18,
        flexDirection: "row",
        alignItems: "center",
      }}
    >
      <View style={{ flex: 1, gap: 5 }}>
        <Text
          style={{ color: Colors.textPrimary, fontWeight: "800", fontSize: 17 }}
        >
          Evening reminder
        </Text>
        <Text style={{ color: Colors.textSecondary }}>
          {error || Platform.OS === "web"
            ? "Available in the mobile app"
            : "Daily at 8 PM on this device"}
        </Text>
      </View>
      <Switch
        accessibilityLabel="Evening reminder"
        disabled={busy || error || Platform.OS === "web"}
        value={active}
        onValueChange={toggle}
        trackColor={{ false: "#838BB4", true: Colors.primary }}
        thumbColor="#FFFFFF"
        ios_backgroundColor="#838BB4"
      />
    </View>
  );
}
