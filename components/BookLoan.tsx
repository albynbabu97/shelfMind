import { Ionicons } from "@expo/vector-icons";
import {
  deleteField,
  doc,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import { useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Colors, eyebrow } from "../constants/Colors";
import { useAuth } from "../context/AuthContext";
import { useDialog } from "../context/DialogContext";
import { db } from "../firebaseConfig";
import {
  displayDay,
  dueLabel,
  loanError,
  localDay,
  type Loan,
} from "../utils/loans";
import LoanDate from "./LoanDate";

export default function BookLoan({ id, loan }: { id: string; loan?: Loan }) {
  const { user } = useAuth();
  const { showDialog } = useDialog();
  const [draft, setDraft] = useState<Loan | null>(null);
  const [picker, setPicker] = useState<"lentOn" | "dueOn" | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const today = localDay();

  const close = () => {
    setDraft(null);
    setPicker(null);
    setError("");
  };
  const save = async (next: Loan | null) => {
    if (!user || saving) return;
    if (next) {
      const invalid = loanError(next);
      if (invalid) {
        setError(invalid);
        return;
      }
    }
    Keyboard.dismiss();
    setSaving(true);
    try {
      const data = next
        ? {
            borrower: next.borrower.trim(),
            lentOn: next.lentOn,
            ...(next.dueOn ? { dueOn: next.dueOn } : {}),
          }
        : deleteField();
      await updateDoc(doc(db, "users", user.uid, "books", id), {
        loan: data,
        updatedAt: serverTimestamp(),
      });
      close();
    } catch {
      setError("Couldn’t save the loan. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.card}>
      {draft ? (
        <>
          <Text style={eyebrow}>Loan details</Text>
          <TextInput
            accessibilityLabel="Borrower name"
            placeholder="Borrower’s name"
            placeholderTextColor={Colors.textSecondary}
            autoCapitalize="words"
            maxLength={80}
            editable={!saving}
            style={styles.input}
            value={draft.borrower}
            onChangeText={(borrower) => setDraft({ ...draft, borrower })}
          />
          {(["lentOn", "dueOn"] as const).map((field) => {
            const value = draft[field];
            const due = field === "dueOn";
            return (
              <View key={field}>
                <View style={styles.row}>
                  <Pressable
                    accessibilityRole="button"
                    disabled={saving}
                    style={styles.date}
                    onPress={() => {
                      Keyboard.dismiss();
                      if (picker === field) {
                        setPicker(null);
                        return;
                      }
                      if (Platform.OS === "ios" && due && !value)
                        setDraft({ ...draft, dueOn: today });
                      setPicker(field);
                    }}
                  >
                    <Ionicons
                      name="calendar-outline"
                      size={19}
                      color={Colors.primary}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.caption}>
                        {due ? "Due date" : "Lent on"}
                      </Text>
                      <Text style={styles.action}>
                        {value ? displayDay(value) : "Add date (optional)"}
                      </Text>
                    </View>
                  </Pressable>
                  {due && !!value && (
                    <Pressable
                      accessibilityLabel="Clear due date"
                      disabled={saving}
                      style={styles.icon}
                      onPress={() => {
                        setDraft({ ...draft, dueOn: "" });
                        setPicker(null);
                      }}
                    >
                      <Ionicons
                        name="close-circle-outline"
                        size={22}
                        color={Colors.textSecondary}
                      />
                    </Pressable>
                  )}
                </View>
                {picker === field && (
                  <LoanDate
                    value={value || ""}
                    minimum={due ? draft.lentOn : undefined}
                    maximum={due ? undefined : today}
                    onClose={() => setPicker(null)}
                    onSelect={(day) => setDraft({ ...draft, [field]: day })}
                  />
                )}
              </View>
            );
          })}
          <View style={styles.row}>
            <Pressable
              style={styles.secondary}
              disabled={saving}
              onPress={close}
            >
              <Text style={styles.action}>Cancel</Text>
            </Pressable>
            <Pressable
              style={styles.primary}
              disabled={saving}
              onPress={() => save(draft)}
            >
              {saving ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text style={styles.white}>Save loan</Text>
              )}
            </Pressable>
          </View>
        </>
      ) : saving ? (
        <ActivityIndicator color={Colors.primary} />
      ) : loan ? (
        <>
          <View style={styles.row}>
            <View style={{ flex: 1, gap: 5 }}>
              <Text style={eyebrow}>On loan</Text>
              <Text style={styles.name}>{loan.borrower}</Text>
              <Text style={styles.caption}>Lent {displayDay(loan.lentOn)}</Text>
              {!!loan.dueOn && (
                <Text
                  style={[
                    styles.action,
                    loan.dueOn < today && { color: Colors.destructive },
                  ]}
                >
                  {dueLabel(loan, today)}
                </Text>
              )}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Edit loan"
              style={styles.icon}
              onPress={() => setDraft(loan)}
            >
              <Ionicons
                name="pencil-outline"
                size={19}
                color={Colors.primary}
              />
            </Pressable>
          </View>
          <Pressable
            style={styles.secondary}
            onPress={() =>
              showDialog({
                title: "Mark as returned?",
                message: `This will clear the loan to ${loan.borrower} and remove its reminder.`,
                actions: [
                  { label: "Cancel", style: "cancel" },
                  { label: "Mark returned", onPress: () => save(null) },
                ],
              })
            }
          >
            <Ionicons
              name="checkmark-circle-outline"
              size={20}
              color={Colors.primary}
            />
            <Text style={styles.action}>Mark returned</Text>
          </Pressable>
        </>
      ) : (
        <Pressable
          accessibilityRole="button"
          style={styles.row}
          onPress={() => setDraft({ borrower: "", lentOn: localDay() })}
        >
          <View style={styles.icon}>
            <Ionicons name="people-outline" size={22} color={Colors.primary} />
          </View>
          <Text style={[styles.action, { flex: 1 }]}>Lend book</Text>
          <Ionicons name="chevron-forward" size={18} color={Colors.primary} />
        </Pressable>
      )}
      {!!error && (
        <Text
          accessibilityLiveRegion="polite"
          style={{ color: Colors.destructive }}
        >
          {error}
        </Text>
      )}
    </View>
  );
}
const button = {
  flexDirection: "row" as const,
  justifyContent: "center" as const,
  alignItems: "center" as const,
  minHeight: 46,
  gap: 6,
  paddingHorizontal: 12,
  borderRadius: 14,
};
const styles = StyleSheet.create({
  card: {
    marginHorizontal: 24,
    marginBottom: 24,
    padding: 16,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.cardBackground,
    gap: 12,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flexWrap: "wrap",
  },
  icon: {
    height: 44,
    width: 44,
    borderRadius: 22,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  input: {
    minHeight: 48,
    paddingHorizontal: 12,
    color: Colors.textPrimary,
    backgroundColor: Colors.inputBackground,
    borderRadius: 12,
    fontSize: 16,
  },
  date: {
    flex: 1,
    minHeight: 48,
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
  },
  caption: { color: Colors.textSecondary, fontSize: 14 },
  action: { color: Colors.primary, fontSize: 15, fontWeight: "600" },
  name: { color: Colors.ink, fontSize: 19, fontWeight: "700" },
  primary: { ...button, backgroundColor: Colors.primary, flexGrow: 1 },
  white: { color: Colors.cardBackground, fontWeight: "700", fontSize: 15 },
  secondary: { ...button, backgroundColor: Colors.primaryLight },
});
