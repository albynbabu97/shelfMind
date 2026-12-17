import { useEffect, useState } from "react";
import { AppState } from "react-native";
export function useToday() {
  const [date, setDate] = useState(() => new Date());
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function refresh() {
      clearTimeout(timer);
      const now = new Date();
      setDate(now);
      timer = setTimeout(
        refresh,
        +new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) -
          now.getTime() +
          100,
      );
    }
    refresh();
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });
    return () => {
      clearTimeout(timer);
      listener.remove();
    };
  }, []);
  return date;
}
