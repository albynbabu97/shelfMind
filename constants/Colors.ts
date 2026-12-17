import { Platform } from "react-native";

export const Colors = {
  primary: "#5146DA",
  primaryLight: "#E9E7FF",
  ink: "#1B235C",
  mint: "#D9F6EF",
  green: "#08745F",
  gold: "#FFD57E",
  peach: "#E0DDFF",
  border: "#D8DCF4",
  destructive: "#B51C42",
  success: "#08745F",
  starRating: "#BB6500",
  background: "#EEF0FF",
  cardBackground: "#FFFFFF",
  inputBackground: "#E8EAFC",
  textPrimary: "#10163B",
  textSecondary: "#515A80",
};

// Reserve serif type for book artwork and quoted text.
export const serif = Platform.OS === "ios" ? "Georgia" : "serif";
export const heading = {
  fontSize: 28,
  fontWeight: "800" as const,
  letterSpacing: -0.85,
  color: Colors.textPrimary,
};
export const eyebrow = {
  color: Colors.primary,
  fontSize: 11,
  fontWeight: "800" as const,
  letterSpacing: 1.3,
  textTransform: "uppercase" as const,
};
export const surface = {
  backgroundColor: "#FFFFFFB8",
  borderRadius: 22,
  borderWidth: 1,
  borderColor: "#FFFFFF",
  boxShadow: "0 3px 10px rgba(55,49,144,0.08)",
};
export const fieldStyle = {
  backgroundColor: Colors.cardBackground,
  borderWidth: 1,
  borderColor: Colors.border,
  borderRadius: 15,
  paddingHorizontal: 15,
  minHeight: 52,
  fontSize: 16,
  color: Colors.textPrimary,
};
