import { ImageBackground, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
export default function Goal({
  count,
  target,
}: {
  count: number;
  target: number;
}) {
  const percent = Math.min(
    100,
    Math.round((count / Math.max(1, target)) * 100),
  );
  return (
    <ImageBackground
      source={require("../assets/images/goal.jpg")}
      style={{ borderRadius: 22, overflow: "hidden" }}
    >
      <LinearGradient
        colors={["#3842dfa6", "#37119214"]}
        start={{ x: 0, y: 1 }}
        end={{ x: 1, y: 0 }}
        style={{ padding: 20, gap: 8 }}
      >
        <Text style={{ fontWeight: "600", color: "white" }}>Reading goal</Text>
        <Text style={{ fontSize: 23, fontWeight: "800", color: "white" }}>
          {count} of {target} books
        </Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
          <View
            style={{
              flex: 1,
              height: 10,
              backgroundColor: "#ffffff55",
              borderRadius: 10,
            }}
          >
            <View
              style={{
                height: 10,
                borderRadius: 10,
                backgroundColor: "white",
                width: (percent + "%") as `${number}%`,
              }}
            />
          </View>
          <Text style={{ color: "white", fontWeight: "700" }}>{percent}%</Text>
        </View>
      </LinearGradient>
    </ImageBackground>
  );
}
