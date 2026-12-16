import { Colors } from "./Colors";

export const SHELVES = [
  {
    name: "Reading",
    bgColor: Colors.mint,
    iconColor: Colors.green,
    icon: "book-open-page-variant",
  },
  {
    name: "Completed",
    bgColor: "#E8E4FF",
    iconColor: "#5941A0",
    icon: "check-circle",
  },
  {
    name: "Want to Read",
    bgColor: "#FFF0BB",
    iconColor: "#745019",
    icon: "bookmark",
  },
  {
    name: "Favorites",
    bgColor: "#FFDFEB",
    iconColor: "#9C2559",
    icon: "heart",
  },
  {
    name: "DNF",
    bgColor: Colors.peach,
    iconColor: "#94361E",
    icon: "close-circle",
  },
] as const;
