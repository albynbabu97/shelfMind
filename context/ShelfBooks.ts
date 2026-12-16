import { createContext } from "react";

export const SHELVES = [
  {
    name: "Reading",
    bgColor: "#DFEBF1",
    iconColor: "#284D62",
    icon: "book",
  },
  {
    name: "Completed",
    bgColor: "#DDEFE6",
    iconColor: "#165946",
    icon: "checkmark-circle",
  },
  {
    name: "Want to Read",
    bgColor: "#F6E7CF",
    iconColor: "#774519",
    icon: "bookmark",
  },
  {
    name: "Favorites",
    bgColor: "#F4DFDA",
    iconColor: "#873F41",
    icon: "heart",
  },
  {
    name: "DNF",
    bgColor: "#E8E4ED",
    iconColor: "#5D4669",
    icon: "close-circle",
  },
];

interface Book {
  id: string;
  title: string;
  author: string;
  coverImage: string;
  shelf: string;
  isFavorite?: boolean;
  rating: number;
}

export const ShelfBooks = createContext<Book[]>([]);
