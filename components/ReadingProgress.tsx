import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useTheme, themed } from "@/context/Theme";
import { getBookShelf } from "../constants/Shelves";
import { readingProgress } from "../utils/reading";

type Props = { book: Parameters<typeof readingProgress>[0] };

export default function ReadingProgress({ book }: Props) {
  const theme = useTheme();
  const { Colors, eyebrow } = theme;
  const styles = getStyles(theme);
  const { page, total, percent, remaining } = readingProgress(book);
  const [pace, setPace] = useState(20);
  const [expanded, setExpanded] = useState(false);
  const status = getBookShelf(book);
  const days = remaining ? Math.ceil(remaining / pace) : 0;
  const canPlan =
    days > 0 && (status === "Reading" || status === "Want to Read");
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Text style={eyebrow}>Reading progress</Text>
        {percent !== null && <Text style={styles.percent}>{percent}%</Text>}
      </View>
      {percent !== null && (
        <View
          style={styles.track}
          accessibilityRole="progressbar"
          accessibilityLabel="Reading progress"
          accessibilityValue={{ min: 0, max: 100, now: percent }}
        >
          <View style={[styles.fill, { width: `${percent}%` }]} />
        </View>
      )}
      <View style={styles.row}>
        <Text style={styles.page}>
          {!total && !page
            ? "Page count unknown"
            : total
              ? `Page ${page} of ${total}`
              : `Page ${page}`}
        </Text>
        <Text style={styles.detail}>
          {status === "Completed"
            ? "Completed"
            : remaining === null
              ? page
                ? "Total unknown"
                : ""
              : remaining === 0
                ? "Last page"
                : `${remaining} ${remaining === 1 ? "page" : "pages"} left`}
        </Text>
      </View>
      {canPlan && (
        <View style={styles.plan}>
          <TouchableOpacity
            style={styles.toggle}
            accessibilityRole="button"
            accessibilityState={{ expanded }}
            onPress={() => setExpanded(!expanded)}
          >
            <MaterialCommunityIcons
              name="calendar-month"
              size={18}
              color={Colors.primary}
            />
            <Text style={styles.toggleText}>Plan your reading</Text>
            <MaterialCommunityIcons
              name={expanded ? "chevron-up" : "chevron-down"}
              size={17}
              color={Colors.primary}
            />
          </TouchableOpacity>
          {expanded && (
            <>
              <Text style={styles.detail}>Pages per day</Text>
              <View style={styles.options}>
                {[10, 20, 30].map((value) => (
                  <TouchableOpacity
                    key={value}
                    accessibilityRole="button"
                    accessibilityLabel={value + " pages per day"}
                    accessibilityState={{ selected: pace === value }}
                    style={[styles.option, pace === value && styles.selected]}
                    onPress={() => setPace(value)}
                  >
                    <Text
                      style={[styles.choice, pace === value && styles.active]}
                    >
                      {value}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text accessibilityLiveRegion="polite" style={styles.estimate}>
                Finish in {days} {days === 1 ? "day" : "days"} at this pace
              </Text>
            </>
          )}
        </View>
      )}
    </View>
  );
}

const getStyles = themed(({ Colors, heading, surface }) =>
  StyleSheet.create({
    card: {
      ...surface,
      marginHorizontal: 20,
      marginBottom: 24,
      padding: 18,
      gap: 12,
    },
    row: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      flexWrap: "wrap",
      gap: 6,
    },
    percent: { fontWeight: "700", fontSize: 18, color: Colors.primary },
    track: {
      height: 7,
      borderRadius: 5,
      backgroundColor: Colors.inputBackground,
    },
    fill: { height: 7, borderRadius: 5, backgroundColor: Colors.button },
    page: { fontSize: 16, fontWeight: "600", color: Colors.textPrimary },
    detail: { fontSize: 14, color: Colors.textSecondary },
    plan: { borderTopWidth: 1, borderColor: Colors.border, paddingTop: 4 },
    toggle: {
      flexDirection: "row",
      gap: 9,
      alignItems: "center",
      minHeight: 44,
    },
    toggleText: {
      flex: 1,
      color: Colors.primary,
      fontWeight: "600",
      fontSize: 15,
    },
    options: { flexDirection: "row", gap: 8, marginVertical: 10 },
    option: {
      flex: 1,
      minHeight: 44,
      borderRadius: 14,
      backgroundColor: Colors.primaryLight,
      alignItems: "center",
      justifyContent: "center",
    },
    selected: { backgroundColor: Colors.button },
    choice: { color: Colors.primary, fontWeight: "700", fontSize: 16 },
    active: { color: "white" },
    estimate: { ...heading, fontSize: 18, letterSpacing: 0 },
  }),
);
