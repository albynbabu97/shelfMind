import { createContext } from "react";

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
