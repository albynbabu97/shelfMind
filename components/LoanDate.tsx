import DateTimePicker from "@react-native-community/datetimepicker";
import { Platform } from "react-native";
import { useTheme } from "@/context/Theme";
import { calendarDate, localDay } from "../utils/loans";

export type Props = {
  value: string;
  minimum?: string;
  maximum?: string;
  onSelect: (day: string) => void;
  onClose: () => void;
};

export default function LoanDate({
  value,
  minimum,
  maximum,
  onSelect,
  onClose,
}: Props) {
  const theme = useTheme();
  const { Colors } = theme;
  return (
    <DateTimePicker
      mode="date"
      display={Platform.OS === "ios" ? "spinner" : "default"}
      value={value ? calendarDate(value) : new Date()}
      minimumDate={minimum ? calendarDate(minimum) : undefined}
      maximumDate={maximum ? calendarDate(maximum) : undefined}
      accentColor={Colors.primary}
      themeVariant={theme.dark ? "dark" : "light"}
      onDismiss={onClose}
      onValueChange={(_, date) => {
        onSelect(localDay(date));
        if (Platform.OS === "android") onClose();
      }}
    />
  );
}
