import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text } from "react-native";
import { useTheme, themed } from "@/context/Theme";

export default function EditButton({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  const theme = useTheme();
  const styles = getStyles(theme);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <MaterialCommunityIcons name="pencil" size={21} color="white" />
      <Text style={styles.label}>Edit</Text>
    </Pressable>
  );
}
const getStyles = themed(({ Colors }) =>
  StyleSheet.create({
    button: {
      backgroundColor: Colors.button,
      borderRadius: 22,
      minHeight: 44,
      paddingHorizontal: 14,
      alignItems: "center",
      justifyContent: "center",
      flexDirection: "row",
      gap: 5,
    },
    pressed: { opacity: 0.85 },
    label: { fontWeight: "700", color: "white", fontSize: 15 },
  }),
);
