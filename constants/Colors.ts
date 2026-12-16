import { Platform } from "react-native";

export const Colors = {
  primary: "#CE3826",
  primaryLight: "#FFF0EA",
  ink: "#074D40",
  mint: "#DCF7EB",
  green: "#087254",
  gold: "#FFD57E",
  peach: "#FFE2CE",
  border: "#E7E6EA",
  destructive: "#B51C42",
  success: "#087254",
  starRating: "#BB6500",
  background: "#F8F8FA",
  cardBackground: "#FFFFFF",
  inputBackground: "#F0F1F4",
  textPrimary: "#22232D",
  textSecondary: "#606371",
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
  backgroundColor: Colors.cardBackground,
  borderRadius: 20,
  borderWidth: 1,
  borderColor: Colors.border,
  boxShadow: "0 3px 10px rgba(31,29,46,0.04)",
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
