import { Modal, Text, ScrollView, TouchableOpacity, View } from "react-native";
import { useTheme } from "@/context/Theme";
import { serif } from "@/constants/Colors";
import Screen from "./Screen";
import ShareArt from "./ShareArt";
export default function QuoteCard({
  title,
  author,
  quote,
  close,
}: {
  title: string;
  author: string;
  quote: string;
  close: () => void;
}) {
  const { Colors, heading } = useTheme();
  return (
    <Modal visible animationType="slide" onRequestClose={close}>
      <Screen edges={["top", "bottom"]}>
        <ScrollView contentContainerStyle={{ padding: 20, gap: 20 }}>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <Text style={heading}>Quote card</Text>
            <TouchableOpacity onPress={close}>
              <Text
                style={{ color: Colors.primary, fontWeight: "700", padding: 8 }}
              >
                Done
              </Text>
            </TouchableOpacity>
          </View>
          <ShareArt label="Share quote card">
            <Text
              style={{
                fontSize: quote.length > 250 ? 19 : 26,
                fontFamily: serif,
                color: "white",
                lineHeight: quote.length > 250 ? 29 : 36,
              }}
            >
              “{quote.trim()}”
            </Text>
            <View style={{ gap: 4 }}>
              <Text style={{ color: "white", fontWeight: "800", fontSize: 17 }}>
                {author}
              </Text>
              <Text style={{ color: "#FFF8FF", fontStyle: "italic" }}>
                {title}
              </Text>
            </View>
          </ShareArt>
        </ScrollView>
      </Screen>
    </Modal>
  );
}
