import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Colors, serif } from "../constants/Colors";
import { getBookShelf, isBookFavorite } from "../constants/Shelves";

type CoverData = { title: string; coverImage?: string };
type Entry = CoverData & {
  id: string;
  author: string;
  shelf: string;
  isFavorite?: boolean;
  rating?: number;
};

const cloth = ["#864A39", "#38536C", "#54533B", "#704262", "#236154"];

export function BookCover({
  book,
  width,
  onImageError,
}: {
  book: CoverData;
  width: number;
  onImageError?: () => void;
}) {
  const [failed, setFailed] = useState<string>();
  const uri = book.coverImage;
  const title = book.title || "Untitled";
  const showArt =
    uri && uri !== failed && !uri.includes("photo-1543002588-bfa74002ed7e");
  return (
    <View
      style={[
        styles.cover,
        {
          width,
          height: width * 1.5,
          backgroundColor: cloth[title.length % cloth.length],
        },
      ]}
    >
      {showArt ? (
        <Image
          source={{ uri }}
          style={StyleSheet.absoluteFill}
          onError={() => {
            setFailed(uri);
            onImageError?.();
          }}
        />
      ) : (
        <View style={styles.frame}>
          <Text
            numberOfLines={3}
            adjustsFontSizeToFit
            maxFontSizeMultiplier={1.2}
            style={{
              fontFamily: serif,
              color: "#FFF6DC",
              fontSize: width * 0.17,
              textAlign: "center",
            }}
          >
            {title}
          </Text>
          <Ionicons
            name="flower-outline"
            size={width * 0.22}
            color={Colors.gold}
          />
        </View>
      )}
      <View style={styles.spine} />
    </View>
  );
}

export function BookRow({ book, excerpt }: { book: Entry; excerpt?: string }) {
  const status = getBookShelf(book);
  return (
    <TouchableOpacity
      accessibilityRole="button"
      style={styles.row}
      onPress={() => router.push(`/book/${book.id}`)}
    >
      <BookCover book={book} width={58} />
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={styles.title} numberOfLines={2}>
          {book.title}
        </Text>
        <Text style={styles.author} numberOfLines={1}>
          {book.author}
        </Text>
        {excerpt ? (
          <Text style={styles.excerpt} numberOfLines={3}>
            {excerpt}
          </Text>
        ) : null}
        <View style={styles.meta}>
          <Text style={styles.status}>
            {status === "DNF" ? "Did not finish" : status}
          </Text>
          {!!book.rating && (
            <View style={styles.rating}>
              <Ionicons name="star" size={14} color={Colors.starRating} />
              <Text style={styles.author}>{book.rating}</Text>
            </View>
          )}
          {isBookFavorite(book) && (
            <Ionicons
              name="heart"
              color={Colors.destructive}
              size={15}
              accessibilityLabel="Favorite"
            />
          )}
        </View>
      </View>
      <Ionicons name="chevron-forward" size={17} color={Colors.textSecondary} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  excerpt: {
    fontFamily: serif,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.primary,
  },
  cover: {
    borderRadius: 5,
    overflow: "hidden",
    boxShadow: "0 3px 6px rgba(18,40,34,0.16)",
  },
  frame: {
    flex: 1,
    margin: "9%",
    borderWidth: 1,
    borderColor: "#D8BF84",
    justifyContent: "space-evenly",
    alignItems: "center",
    padding: "4%",
  },
  spine: {
    position: "absolute",
    left: "4%",
    width: "3%",
    height: "100%",
    backgroundColor: "#0002",
    borderRightColor: "#fff3",
    borderRightWidth: 1,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderColor: Colors.border,
  },
  title: { color: Colors.textPrimary, fontWeight: "700", fontSize: 17 },
  author: { color: Colors.textSecondary, fontSize: 14 },
  meta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flexWrap: "wrap",
    marginTop: 4,
  },
  rating: { flexDirection: "row", alignItems: "center", gap: 3 },
  status: {
    backgroundColor: Colors.primaryLight,
    color: Colors.primary,
    fontSize: 12,
    fontWeight: "600",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
});
