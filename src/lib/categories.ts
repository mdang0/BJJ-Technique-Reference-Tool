/**
 * Category constants and their styling.
 *
 * Deliberately free of any `moves.json` import so client components can style
 * themselves without dragging the whole dataset into the browser bundle. Import
 * runtime values from here, not from `@/lib/moves`, in anything under a
 * `"use client"` boundary. Types are erased at compile time, so
 * `import type { Move } from "@/lib/moves"` is always safe.
 */

/** Display order for the home page. Also the source of truth for valid categories. */
export const CATEGORIES = [
  "Takedowns",
  "Guard Passes",
  "Submissions",
  "Sweeps",
] as const;

export type Category = (typeof CATEGORIES)[number];

/**
 * Per-category Tailwind classes. Written out as complete literals so the JIT
 * compiler can see them — do not build these strings dynamically.
 */
export const categoryStyles: Record<
  Category,
  { badge: string; card: string; dot: string; heading: string }
> = {
  Takedowns: {
    badge: "bg-amber-100 text-amber-800 ring-amber-200",
    card: "hover:border-amber-300 hover:shadow-amber-100",
    dot: "bg-amber-500",
    heading: "text-amber-700",
  },
  "Guard Passes": {
    badge: "bg-sky-100 text-sky-800 ring-sky-200",
    card: "hover:border-sky-300 hover:shadow-sky-100",
    dot: "bg-sky-500",
    heading: "text-sky-700",
  },
  Submissions: {
    badge: "bg-rose-100 text-rose-800 ring-rose-200",
    card: "hover:border-rose-300 hover:shadow-rose-100",
    dot: "bg-rose-500",
    heading: "text-rose-700",
  },
  Sweeps: {
    badge: "bg-emerald-100 text-emerald-800 ring-emerald-200",
    card: "hover:border-emerald-300 hover:shadow-emerald-100",
    dot: "bg-emerald-500",
    heading: "text-emerald-700",
  },
};

/** URL/id-safe form of a category name: "Guard Passes" -> "guard-passes". */
export function categorySlug(category: Category): string {
  return category.toLowerCase().replace(/\s+/g, "-");
}
