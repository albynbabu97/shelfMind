import { MaterialCommunityIcons } from "@expo/vector-icons";
import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useTheme, themed, type Theme } from "@/context/Theme";

export type DialogActionStyle = "default" | "cancel" | "destructive";

export type DialogAction = {
  label: string;
  style?: DialogActionStyle;
  onPress?: () => void;
};

export type DialogOptions = {
  title: string;
  message: string;
  icon?: keyof typeof MaterialCommunityIcons.glyphMap;
  actions?: DialogAction[];
};

type DialogContextType = {
  showDialog: (options: DialogOptions) => void;
  hideDialog: () => void;
};

const DialogContext = createContext<DialogContextType | null>(null);

function getIconColor(
  Colors: Theme["Colors"],
  icon?: keyof typeof MaterialCommunityIcons.glyphMap,
) {
  if (icon === "alert-circle" || icon === "alert") return Colors.destructive;
  if (icon === "check-circle") return Colors.success;
  return Colors.primary;
}

export function DialogProvider({ children }: { children: React.ReactNode }) {
  const theme = useTheme();
  const { Colors } = theme;
  const styles = getStyles(theme);
  const [visible, setVisible] = useState(false);
  const [options, setOptions] = useState<DialogOptions | null>(null);

  const hideDialog = useCallback(() => {
    setVisible(false);
    setOptions(null);
  }, []);

  const showDialog = useCallback((dialogOptions: DialogOptions) => {
    setOptions(dialogOptions);
    setVisible(true);
  }, []);

  const handleActionPress = (action: DialogAction) => {
    hideDialog();
    action.onPress?.();
  };

  const actions = options?.actions?.length
    ? options.actions
    : [{ label: "OK", style: "default" as const }];

  const value = useMemo(
    () => ({ showDialog, hideDialog }),
    [showDialog, hideDialog],
  );

  return (
    <DialogContext.Provider value={value}>
      {children}

      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={hideDialog}
      >
        <Pressable style={styles.overlay} onPress={hideDialog}>
          <Pressable style={styles.card} onPress={(e) => e.stopPropagation()}>
            {options?.icon && (
              <View
                style={[
                  styles.iconCircle,
                  {
                    backgroundColor: `${getIconColor(Colors, options.icon)}18`,
                  },
                ]}
              >
                <MaterialCommunityIcons
                  name={options.icon}
                  size={28}
                  color={getIconColor(Colors, options.icon)}
                />
              </View>
            )}

            <Text style={styles.title}>{options?.title}</Text>
            <Text style={styles.message}>{options?.message}</Text>

            <View style={styles.actions}>
              {actions.map((action, index) => {
                const isDestructive = action.style === "destructive";
                const isCancel = action.style === "cancel";
                const isPrimary =
                  !isCancel && !isDestructive && index === actions.length - 1;

                return (
                  <TouchableOpacity
                    key={`${action.label}-${index}`}
                    style={[
                      styles.actionButton,
                      isPrimary && styles.actionPrimary,
                      isDestructive && styles.actionDestructive,
                      isCancel && styles.actionCancel,
                      actions.length > 1 && styles.actionHalf,
                    ]}
                    onPress={() => handleActionPress(action)}
                  >
                    <Text
                      style={[
                        styles.actionText,
                        isPrimary && styles.actionTextPrimary,
                        isDestructive && styles.actionTextDestructive,
                        isCancel && styles.actionTextCancel,
                      ]}
                    >
                      {action.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </DialogContext.Provider>
  );
}

export function useDialog() {
  const context = useContext(DialogContext);
  if (!context) {
    throw new Error("useDialog must be used within a DialogProvider");
  }
  return context;
}

const getStyles = themed(({ Colors }) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: "rgba(0, 0, 0, 0.45)",
      justifyContent: "center",
      alignItems: "center",
      padding: 24,
    },
    card: {
      width: "100%",
      maxWidth: 340,
      backgroundColor: Colors.background,
      borderRadius: 20,
      padding: 24,
      alignItems: "center",
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.15,
      shadowRadius: 24,
      elevation: 10,
    },
    iconCircle: {
      width: 56,
      height: 56,
      borderRadius: 28,
      justifyContent: "center",
      alignItems: "center",
      marginBottom: 16,
    },
    title: {
      fontSize: 20,
      fontWeight: "700",
      color: Colors.textPrimary,
      textAlign: "center",
      marginBottom: 8,
    },
    message: {
      fontSize: 15,
      lineHeight: 22,
      color: Colors.textSecondary,
      textAlign: "center",
      marginBottom: 24,
    },
    actions: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 10,
      width: "100%",
    },
    actionButton: {
      flex: 1,
      minHeight: 48,
      borderRadius: 12,
      justifyContent: "center",
      alignItems: "center",
      paddingHorizontal: 16,
      backgroundColor: Colors.inputBackground,
    },
    actionHalf: {
      flexBasis: "45%",
      flexGrow: 1,
    },
    actionPrimary: {
      backgroundColor: Colors.button,
    },
    actionDestructive: {
      backgroundColor: Colors.destructive,
    },
    actionCancel: {
      backgroundColor: Colors.inputBackground,
    },
    actionText: {
      fontSize: 16,
      fontWeight: "600",
      color: Colors.textPrimary,
    },
    actionTextPrimary: {
      color: "#fff",
    },
    actionTextDestructive: {
      color: "#fff",
    },
    actionTextCancel: {
      color: Colors.textSecondary,
    },
  }),
);
