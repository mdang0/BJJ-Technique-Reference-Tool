/**
 * Server-side data access for the technique library.
 *
 * This module imports `moves.json`, so importing any *runtime value* from it
 * inside a `"use client"` component would ship the entire dataset to the
 * browser. Client components should import from `@/lib/categories` (styling)
 * and `@/lib/search` (matching) instead. Type-only imports from here are fine —
 * TypeScript erases them.
 */
import rawMoves from "@/data/moves.json";
import { CATEGORIES, type Category } from "@/lib/categories";

export type { Category };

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

/**
 * A move without its `footage`, which only the detail page renders. Grids and
 * search results take this shape so the client payload stays lean — a full
 * `Move` is assignable to it, so server-side callers need no conversion.
 */
export type MoveSummary = Omit<Move, "footage">;

const moves = rawMoves as unknown as Move[];

const byId = new Map(moves.map((move) => [move.id, move]));

function toSummary({ footage, ...rest }: Move): MoveSummary {
  return rest;
}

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
export function getMovesByCategory(): {
  category: Category;
  moves: MoveSummary[];
}[] {
  return CATEGORIES.map((category) => ({
    category,
    moves: moves.filter((move) => move.category === category).map(toSummary),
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
