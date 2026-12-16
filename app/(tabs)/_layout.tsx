import { Ionicons } from "@expo/vector-icons";
import { router, Tabs } from "expo-router";
import type { BottomTabBarProps } from "expo-router/build/react-navigation/bottom-tabs";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Colors } from "../../constants/Colors";

const icons: Record<
  string,
  [keyof typeof Ionicons.glyphMap, keyof typeof Ionicons.glyphMap]
> = {
  index: ["home-outline", "home"],
  explore: ["compass-outline", "compass"],
  bookmarks: ["library-outline", "library"],
  profile: ["person-outline", "person"],
};

function FloatingTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const { bottom } = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { bottom: Math.max(bottom, 12) }]}>
      {state.routes.map((route, index) => {
        const active = state.index === index;
        const add = route.name === "add";
        const color = active ? Colors.primary : Colors.textSecondary;
        const label = descriptors[route.key].options.title ?? route.name;
        return (
          <TouchableOpacity
            key={route.key}
            style={styles.cell}
            accessibilityRole={add ? "button" : "tab"}
            accessibilityLabel={label}
            accessibilityState={{ selected: active }}
            onLongPress={() =>
              navigation.emit({ type: "tabLongPress", target: route.key })
            }
            onPress={() => {
              const event = navigation.emit({
                type: "tabPress",
                target: route.key,
                canPreventDefault: true,
              });
              if (event.defaultPrevented) return;
              if (add) router.push("/add-book");
              else if (!active) navigation.navigate(route.name, route.params);
            }}
          >
            {add ? (
              <View style={styles.add}>
                <Ionicons
                  name="add"
                  size={28}
                  color="white"
                  style={styles.icon}
                />
              </View>
            ) : (
              <>
                <Ionicons
                  name={
                    icons[route.name]?.[active ? 1 : 0] ?? "ellipse-outline"
                  }
                  size={23}
                  color={color}
                  style={styles.icon}
                />
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  maxFontSizeMultiplier={1.25}
                  style={[styles.label, { color }]}
                >
                  {label}
                </Text>
              </>
            )}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="index" options={{ title: "Home" }} />
      <Tabs.Screen name="explore" options={{ title: "Explore" }} />
      <Tabs.Screen name="add" options={{ title: "Add book" }} />
      <Tabs.Screen name="bookmarks" options={{ title: "Shelves" }} />
      <Tabs.Screen name="profile" options={{ title: "Profile" }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: "absolute",
    alignSelf: "center",
    width: "90%",
    maxWidth: 580,
    flexDirection: "row",
    minHeight: 68,
    borderRadius: 32,
    paddingHorizontal: 5,
    backgroundColor: Colors.cardBackground,
    borderWidth: 1,
    borderColor: Colors.border,
    boxShadow: "0 5px 18px rgba(18,60,53,0.12)",
  },
  cell: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    paddingVertical: 8,
  },
  icon: { includeFontPadding: false, textAlignVertical: "center" },
  label: {
    includeFontPadding: false,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "600",
  },
  add: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.primary,
  },
});
