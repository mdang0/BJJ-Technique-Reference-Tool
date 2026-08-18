import rawMoves from "@/data/moves.json";

/** Display order for the home page. Also the source of truth for valid categories. */
export const CATEGORIES = [
  "Takedowns",
  "Guard Passes",
  "Submissions",
  "Sweeps",
] as const;

export type Category = (typeof CATEGORIES)[number];

export interface Fighter {
  name: string;
  note?: string;
}

export interface Footage {
  label: string;
  event: string;
  year: number;
  /** Display timestamp, e.g. "4:12". */
  timestamp: string;
  /** Null until a real clip is sourced; see footageUrl(). */
  youtubeId: string | null;
  searchQuery: string;
}

export interface Move {
  id: string;
  name: string;
  category: Category;
  position: string;
  description: string;
  /** Ids of moves this technique chains into. May be empty. */
  leadsInto: string[];
  fighters: Fighter[];
  footage: Footage[];
}

const moves = rawMoves as unknown as Move[];

const byId = new Map(moves.map((move) => [move.id, move]));

export function getAllMoves(): Move[] {
  return moves;
}

export function getMoveById(id: string): Move | undefined {
  return byId.get(id);
}

/**
 * Groups every move under its category, in CATEGORIES order. Categories with no
 * moves are dropped so the home page never renders an empty section.
 */
export function getMovesByCategory(): { category: Category; moves: Move[] }[] {
  return CATEGORIES.map((category) => ({
    category,
    moves: moves.filter((move) => move.category === category),
  })).filter((group) => group.moves.length > 0);
}

/** Resolves `leadsInto` ids to moves, silently skipping ids with no match. */
export function getLeadsInto(move: Move): Move[] {
  return move.leadsInto
    .map((id) => byId.get(id))
    .filter((next): next is Move => next !== undefined);
}

/** Reverse lookup: every move that chains *into* the given move. */
export function getSetupsFor(id: string): Move[] {
  return moves.filter((move) => move.leadsInto.includes(id));
}

/**
 * Walks the combo graph from `startId`, always following the first listed
 * continuation, to produce a representative chain such as
 * Single Leg Takedown -> Knee Slice Pass -> Kimura.
 *
 * Stops at a move with no continuations, at `maxLength`, or on revisiting a
 * move — the graph is allowed to contain cycles.
 */
export function buildComboPath(startId: string, maxLength = 4): Move[] {
  const path: Move[] = [];
  const seen = new Set<string>();
  let current = byId.get(startId);

  while (current && path.length < maxLength && !seen.has(current.id)) {
    path.push(current);
    seen.add(current.id);
    current = getLeadsInto(current)[0];
  }

  return path;
}

/**
 * Real clip if we have the video id, otherwise a YouTube search for the match.
 * Keeps the UI honest instead of linking to a fabricated video.
 */
export function footageUrl(clip: Footage): string {
  if (clip.youtubeId) {
    const seconds = timestampToSeconds(clip.timestamp);
    return `https://www.youtube.com/watch?v=${clip.youtubeId}&t=${seconds}s`;
  }

  return `https://www.youtube.com/results?search_query=${encodeURIComponent(
    clip.searchQuery,
  )}`;
}

/** "4:12" -> 252, "1:02:30" -> 3750. Returns 0 for unparseable input. */
export function timestampToSeconds(timestamp: string): number {
  const parts = timestamp.split(":").map((part) => Number.parseInt(part, 10));

  if (parts.some(Number.isNaN)) return 0;

  return parts.reduce((total, part) => total * 60 + part, 0);
}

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
