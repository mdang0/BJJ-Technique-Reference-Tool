import Link from "next/link";

import { categoryStyles } from "@/lib/categories";
import type { Move } from "@/lib/moves";

/**
 * Renders a combo chain as a horizontal sequence of linked pills:
 * Single Leg Takedown -> Knee Slice Pass -> Kimura
 *
 * A chain of one move is not a combo, so nothing is rendered.
 */
export function ComboPath({
  moves,
  activeId,
  className = "",
}: {
  moves: Move[];
  /** Highlights the move the user is currently viewing. */
  activeId?: string;
  className?: string;
}) {
  if (moves.length < 2) return null;

  return (
    <ol
      className={`flex flex-wrap items-center gap-y-2 ${className}`}
      aria-label="Combo path"
    >
      {moves.map((move, index) => {
        const isActive = move.id === activeId;

        return (
          <li key={move.id} className="flex items-center">
            {index > 0 && (
              <span
                aria-hidden="true"
                className="mx-1.5 select-none text-slate-300 sm:mx-2"
              >
                &rarr;
              </span>
            )}

            <Link
              href={`/moves/${move.id}`}
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition ${
                isActive
                  ? "border-slate-900 bg-slate-900 font-medium text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50"
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 shrink-0 rounded-full ${categoryStyles[move.category].dot}`}
              />
              {move.name}
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
