import { router, useFocusEffect } from "expo-router";
import { useCallback } from "react";
import {
  AppState,
  BackHandler,
  Keyboard,
  ToastAndroid,
} from "react-native";
import { createExitGuard } from "../utils/exitGuard";

export function useDoubleBackExit() {
  useFocusEffect(
    useCallback(() => {
      let shouldExit = createExitGuard();
      const background = AppState.addEventListener("change", () => {
        shouldExit = createExitGuard();
      });
      const back = BackHandler.addEventListener("hardwareBackPress", () => {
        if (Keyboard.isVisible()) {
          Keyboard.dismiss();
          shouldExit = createExitGuard();
          return true;
        }
        if (router.canGoBack()) return false;
        if (shouldExit(performance.now())) BackHandler.exitApp();
        else
          ToastAndroid.show(
            "Press back again to exit ShelfMind",
            ToastAndroid.SHORT,
          );
        return true;
      });
      return () => {
        back.remove();
        background.remove();
      };
    }, []),
  );
}
