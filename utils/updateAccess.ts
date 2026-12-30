import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
export const key = "shelfmind.releaseAccess";
export const access = () =>
  Platform.OS === "android"
    ? SecureStore.getItemAsync(key)
    : Promise.resolve(null);
