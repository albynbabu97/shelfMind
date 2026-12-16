import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import type { ScrollViewProps } from "react-native";

// Keep the active caret clear of the keyboard, including in multiline notes.
export default function FormScroll(props: ScrollViewProps) {
  return (
    <KeyboardAwareScrollView
      bottomOffset={28}
      extraKeyboardSpace={28}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      {...props}
    />
  );
}
