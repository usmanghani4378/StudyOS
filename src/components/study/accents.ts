import type { Subject } from "@/lib/db/schema";

/** Text-safe accent references: subject accents are dark enough for text. */
export function accentText(accent: Subject["accent"] | undefined): string {
  switch (accent) {
    case "blue":
      return "text-subject-blue";
    case "green":
      return "text-subject-green";
    case "plum":
      return "text-subject-plum";
    case "rust":
      return "text-subject-rust";
    default:
      return "text-subject-slate";
  }
}
