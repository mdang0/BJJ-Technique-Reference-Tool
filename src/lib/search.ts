/**
 * Query matching for the technique library.
 *
 * Pure functions over data passed in as arguments — no `moves.json` import — so
 * this is safe to use from a client component. See `@/lib/moves` for the note on
 * the client boundary.
 */
import type { MoveSummary } from "@/lib/moves";

/** Every field a query is matched against, lowercased and joined. */
function haystack(move: MoveSummary): string {
  return [
    move.name,
    move.category,
    move.position,
    move.description,
    ...move.fighters.map((fighter) => fighter.name),
  ]
    .join(" ")
    .toLowerCase();
}

/** Splits a raw query into lowercased terms, all of which must match. */
export function queryTerms(query: string): string[] {
  return query.toLowerCase().split(/\s+/).filter(Boolean);
}

/**
 * Higher scores sort first. A name hit beats a fighter hit, which beats a hit
 * buried in the description, so typing "arm" surfaces Arm Drag above techniques
 * that merely mention an arm.
 */
function score(move: MoveSummary, query: string, terms: string[]): number {
  const name = move.name.toLowerCase();
  let total = 0;

  if (name.startsWith(query)) total += 8;
  else if (name.includes(query)) total += 5;

  for (const term of terms) {
    if (name.includes(term)) total += 3;
    if (move.position.toLowerCase().includes(term)) total += 2;
    if (move.category.toLowerCase().includes(term)) total += 2;
    if (move.fighters.some((f) => f.name.toLowerCase().includes(term))) {
      total += 2;
    }
  }

  return total;
}

/**
 * Techniques matching every term in `query`, best match first. An empty or
 * whitespace-only query returns every move in its original order.
 */
export function searchMoves(moves: MoveSummary[], query: string): MoveSummary[] {
  const normalized = query.trim().toLowerCase();
  const terms = queryTerms(normalized);

  if (terms.length === 0) return moves;

  return moves
    .filter((move) => {
      const text = haystack(move);
      return terms.every((term) => text.includes(term));
    })
    .map((move) => ({ move, rank: score(move, normalized, terms) }))
    .sort((a, b) => b.rank - a.rank)
    .map((scored) => scored.move);
}
