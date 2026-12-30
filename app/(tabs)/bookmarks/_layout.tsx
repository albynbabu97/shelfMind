import { Stack } from "expo-router";
import { useEffect, useState, type ContextType } from "react";
import { ActivityIndicator } from "react-native";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { useAuth } from "../../../context/AuthContext";
import { ShelfBooks } from "../../../context/ShelfBooks";
import { db } from "../../../firebaseConfig";
import { useTheme } from "@/context/Theme";
import Screen from "../../../components/Screen";

export const unstable_settings = { initialRouteName: "index" };

export default function ShelfLayout() {
  const theme = useTheme();
  const { Colors } = theme;
  const { user } = useAuth();

  const [books, setBooks] = useState<ContextType<typeof ShelfBooks>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const booksRef = collection(db, "users", user.uid, "books");
    const q = query(booksRef, orderBy("createdAt", "desc"));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedBooks = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as ContextType<typeof ShelfBooks>;
      setBooks(fetchedBooks);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  if (loading) {
    return (
      <Screen style={{ justifyContent: "center" }}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </Screen>
    );
  }

  return (
    <ShelfBooks.Provider value={books}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: Colors.background },
        }}
      />
    </ShelfBooks.Provider>
  );
}
