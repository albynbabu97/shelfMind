import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";
import { useColorScheme, Appearance } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as base from "../constants/Colors";
const light = {
  ...base.Colors,
  button: base.Colors.primary,
  glass: "#FFFFFFB8",
  bar: "#FAFAFFFA",
};
const dark: typeof light = {
  ...light,
  primary: "#BDB3FF",
  button: "#6351D8",
  primaryLight: "#34305E",
  ink: "#E0DEFF",
  mint: "#17463F",
  green: "#78EACA",
  peach: "#403767",
  border: "#3D4165",
  destructive: "#FF96AD",
  success: "#75EBCB",
  starRating: "#FFD187",
  background: "#101127",
  cardBackground: "#202341",
  inputBackground: "#303353",
  textPrimary: "#F5F4FF",
  textSecondary: "#C0C4E4",
  glass: "#202440F2",
  bar: "#1D203DFA",
};
function makeTheme(Colors: typeof light) {
  return {
    Colors,
    dark: Colors === dark,
    heading: { ...base.heading, color: Colors.textPrimary },
    eyebrow: { ...base.eyebrow, color: Colors.primary },
    surface: {
      ...base.surface,
      backgroundColor: Colors.glass,
      borderColor: Colors === dark ? Colors.border : "#FFFFFF",
    },
    fieldStyle: {
      ...base.fieldStyle,
      backgroundColor: Colors.cardBackground,
      borderColor: Colors.border,
      color: Colors.textPrimary,
    },
  };
}
const themes = { dark: makeTheme(dark), light: makeTheme(light) };
export type Theme = typeof themes.dark;
export type Mode = "system" | "dark" | "light";
const Context = createContext<{
  theme: Theme;
  mode: Mode;
  change: (mode: Mode) => void;
}>({ theme: themes.light, mode: "system", change: () => {} });
export const useTheme = () => useContext(Context).theme;
export const useAppearance = () => useContext(Context);
export function themed<T>(build: (theme: Theme) => T) {
  const sheets = { dark: build(themes.dark), light: build(themes.light) };
  return (theme: Theme) => (theme.dark ? sheets.dark : sheets.light);
}
export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [mode, setMode] = useState<Mode>("system");
  useEffect(() => {
    AsyncStorage.getItem("appearance")
      .then((value) => {
        if (value === "light" || value === "dark") setMode(value);
      })
      .catch(() => {});
  }, []);
  useEffect(() => {
    Appearance.setColorScheme(mode === "system" ? "unspecified" : mode);
  }, [mode]);
  const change = (value: Mode) => {
    setMode(value);
    void AsyncStorage.setItem("appearance", value).catch(() => {});
  };
  const theme =
    themes[mode === "system" ? (system === "dark" ? "dark" : "light") : mode];
  return (
    <Context.Provider value={{ theme, mode, change }}>
      {children}
    </Context.Provider>
  );
}
