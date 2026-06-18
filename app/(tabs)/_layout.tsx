import { Ionicons } from "@expo/vector-icons";
import { router, Tabs } from "expo-router";
import {
  BottomTabBar,
  BottomTabBarProps,
} from "expo-router/build/react-navigation/bottom-tabs";
import {
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { Colors } from "../../constants/Colors";

const TAB_BAR_WIDTH_RATIO = 0.9;

function FloatingTabBar(props: BottomTabBarProps) {
  const { width } = useWindowDimensions();
  const tabBarWidth = width * TAB_BAR_WIDTH_RATIO;

  return (
    <View style={styles.tabBarOuter}>
      <View style={[styles.tabBarInner, { width: tabBarWidth }]}>
        <BottomTabBar {...props} style={styles.tabBar} />
      </View>
    </View>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textSecondary,
        tabBarShowLabel: true,
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: "600",
          paddingBottom: 6,
        },
        // THIS KILLS THE RIPPLE: Replaces the default button with a standard TouchableOpacity
        tabBarButton: (props) => (
          <TouchableOpacity {...(props as any)} activeOpacity={0.6} />
        ),
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ color, focused }) => (
            // Swaps to the filled icon when active, outline when inactive
            <Ionicons
              name={focused ? "home" : "home-outline"}
              size={24}
              color={color}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="explore"
        options={{
          title: "Explore",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? "compass" : "compass-outline"}
              size={24}
              color={color}
            />
          ),
        }}
      />

      {/* THE CENTER ADD BUTTON (+) */}
      <Tabs.Screen
        name="add"
        options={{
          title: "",
          // This custom button overrides the global tabBarButton so it keeps its unique styling
          tabBarButton: () => (
            <View style={styles.centerButtonWrapper}>
              <TouchableOpacity
                style={styles.centerButton}
                onPress={() => router.push("/add-book")}
                activeOpacity={0.8}
              >
                <Ionicons name="add" size={28} color="#fff" />
              </TouchableOpacity>
            </View>
          ),
        }}
      />

      <Tabs.Screen
        name="bookmarks"
        options={{
          title: "Shelves",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? "library" : "library-outline"}
              size={24}
              color={color}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? "person" : "person-outline"}
              size={24}
              color={color}
            />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBarOuter: {
    position: "absolute",
    bottom: 24,
    left: 0,
    right: 0,
    alignItems: "center",
  },
  tabBarInner: {
    borderRadius: 28,
    overflow: "hidden",
    elevation: 10,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 10 },
    shadowRadius: 20,
  },
  tabBar: {
    backgroundColor: "#ffffff",
    height: 56,
    borderTopWidth: 0,
    borderTopColor: "transparent",
  },
  centerButtonWrapper: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingTop: 20,
  },
  centerButton: {
    width: 56,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primary,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 8,
  },
});
