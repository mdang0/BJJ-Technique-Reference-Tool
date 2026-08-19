import Link from "next/link";

import { CategoryBadge } from "@/components/CategoryBadge";
import { categoryStyles } from "@/lib/categories";
import type { MoveSummary } from "@/lib/moves";

export function MoveCard({
  move,
  showCategory = false,
}: {
  move: MoveSummary;
  /** Home page groups by category already, so the badge is redundant there. */
  showCategory?: boolean;
}) {
  const comboCount = move.leadsInto.length;

  return (
    <Link
      href={`/moves/${move.id}`}
      className={`group flex h-full flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md ${categoryStyles[move.category].card}`}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-semibold text-slate-900 group-hover:underline">
          {move.name}
        </h3>
        {showCategory && <CategoryBadge category={move.category} />}
      </div>

      <p className="mt-1 text-xs font-medium uppercase tracking-wide text-slate-400">
        {move.position}
      </p>

      <p className="mt-2 line-clamp-3 text-sm text-slate-600">
        {move.description}
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-slate-100 pt-3 text-xs text-slate-500">
        <span>
          {comboCount > 0
            ? `${comboCount} combo ${comboCount === 1 ? "follow-up" : "follow-ups"}`
            : "Finishing move"}
        </span>
        {move.fighters.length > 0 && (
          <span className="truncate">{move.fighters[0].name}</span>
        )}
      </div>
    </Link>
  );
}
