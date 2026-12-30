import { useUpdates } from "@/context/Updates";
import { useKeyboardState } from "react-native-keyboard-controller";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router, Tabs } from "expo-router";
import type { BottomTabBarProps } from "expo-router/build/react-navigation/bottom-tabs";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme, themed } from "@/context/Theme";

const icons: Record<
  string,
  [
    keyof typeof MaterialCommunityIcons.glyphMap,
    keyof typeof MaterialCommunityIcons.glyphMap,
  ]
> = {
  index: ["home-outline", "home"],
  explore: ["compass-outline", "compass"],
  bookmarks: ["book-multiple-outline", "book-multiple"],
  profile: ["account-outline", "account"],
};

function FloatingTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const theme = useTheme();
  const { Colors } = theme;
  const styles = getStyles(theme);
  const { available } = useUpdates();
  const { bottom } = useSafeAreaInsets();
  const keyboardOpen = useKeyboardState((state) => state.isVisible);
  if (keyboardOpen) return null;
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
            {route.name === "profile" && available && (
              <View
                style={{
                  position: "absolute",
                  top: 8,
                  right: "24%",
                  width: 10,
                  height: 10,
                  borderRadius: 5,
                  backgroundColor: Colors.destructive,
                }}
              />
            )}
            {add ? (
              <View style={styles.add}>
                <MaterialCommunityIcons
                  name="plus"
                  size={30}
                  color="white"
                  style={styles.icon}
                />
              </View>
            ) : (
              <>
                <MaterialCommunityIcons
                  name={
                    icons[route.name]?.[active ? 1 : 0] ?? "ellipse-outline"
                  }
                  size={25}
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

const getStyles = themed(({ Colors }) =>
  StyleSheet.create({
    bar: {
      position: "absolute",
      alignSelf: "center",
      width: "93%",
      maxWidth: 580,
      flexDirection: "row",
      minHeight: 68,
      borderRadius: 26,
      paddingHorizontal: 5,
      backgroundColor: Colors.bar,
      borderWidth: 1,
      borderColor: Colors.border,
      boxShadow: "0 4px 20px rgba(38,26,43,0.14)",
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
      fontWeight: "700",
    },
    add: {
      width: 46,
      height: 46,
      borderRadius: 25,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: Colors.button,
      boxShadow: "0 4px 9px rgba(79,63,222,.23)",
    },
  }),
);
