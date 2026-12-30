import { LinearGradient } from "expo-linear-gradient";
import { ReactNode } from "react";
import { StyleSheet, ViewStyle } from "react-native";
import { Edge, SafeAreaView } from "react-native-safe-area-context";
import { useTheme, themed } from "@/context/Theme";

type ScreenProps = {
  children: ReactNode;
  style?: ViewStyle;
  edges?: Edge[];
};

// Shared screen wrapper — keeps content below the status bar
export default function Screen({
  children,
  style,
  edges = ["top"],
}: ScreenProps) {
  const theme = useTheme();
  const styles = getStyles(theme);
  return (
    <SafeAreaView style={[styles.screen, style]} edges={edges}>
      <LinearGradient
        pointerEvents="none"
        colors={
          theme.dark
            ? ["#141B38", "#211D40", "#101127"]
            : ["#DBE9FF", "#E6E2FF", "#F2F4FF"]
        }
        style={StyleSheet.absoluteFill}
      />
      {children}
    </SafeAreaView>
  );
}

const getStyles = themed(({ Colors }) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: Colors.background,
    },
  }),
);
