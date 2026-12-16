import { Platform } from "react-native";

export const Colors = {
  primary: "#176555",
  primaryLight: "#DDEFE6",
  ink: "#123C35",
  gold: "#F5C77E",
  border: "#E4E5DB",
  destructive: "#AA3542",
  success: "#257759",
  starRating: "#BD7415",
  background: "#F8F7F1",
  cardBackground: "#FFFFFF",
  inputBackground: "#ECEDE6",
  textPrimary: "#192E29",
  textSecondary: "#566761",
};

export const serif = Platform.OS === "ios" ? "Georgia" : "serif";
export const heading = {
  fontFamily: serif,
  fontSize: 30,
  fontWeight: "700" as const,
  letterSpacing: -0.7,
  color: Colors.textPrimary,
};
export const eyebrow = {
  color: Colors.primary,
  fontSize: 11,
  fontWeight: "700" as const,
  letterSpacing: 1.6,
  textTransform: "uppercase" as const,
};
