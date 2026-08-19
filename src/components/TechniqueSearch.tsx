"use client";

import { useMemo, useState } from "react";

import { MoveCard } from "@/components/MoveCard";
import { categorySlug, categoryStyles, type Category } from "@/lib/categories";
import type { MoveSummary } from "@/lib/moves";
import { searchMoves } from "@/lib/search";

export type CategoryGroup = { category: Category; moves: MoveSummary[] };

/**
 * The technique library plus its search box.
 *
 * Filtering happens in the browser against the moves handed down as props — the
 * dataset is small enough that a round trip per keystroke would be slower than
 * the filter itself. With an empty query this renders the same category-grouped
 * grid as before, so the prerendered HTML is unchanged for a cold load.
 */
export function TechniqueSearch({ groups }: { groups: CategoryGroup[] }) {
  const [query, setQuery] = useState("");

  const allMoves = useMemo(
    () => groups.flatMap((group) => group.moves),
    [groups],
  );

  const trimmed = query.trim();
  const searching = trimmed.length > 0;

  const results = useMemo(
    () => (searching ? searchMoves(allMoves, trimmed) : []),
    [allMoves, searching, trimmed],
  );

  return (
    <div className="space-y-8">
      <form
        role="search"
        onSubmit={(event) => event.preventDefault()}
        className="relative"
      >
        <label htmlFor="technique-search" className="sr-only">
          Search techniques
        </label>

        <input
          id="technique-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape") setQuery("");
          }}
          placeholder="Search by name, position, category, or fighter…"
          autoComplete="off"
          spellCheck={false}
          className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-4 pr-20 text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10"
        />

        {searching && (
          <button
            type="button"
            onClick={() => setQuery("")}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
          >
            Clear
          </button>
        )}
      </form>

      <p aria-live="polite" className="sr-only">
        {searching
          ? `${results.length} of ${allMoves.length} techniques match ${trimmed}`
          : ""}
      </p>

      {searching ? (
        <section aria-labelledby="search-results">
          <div className="flex items-baseline gap-3 border-b border-slate-200 pb-2">
            <h2
              id="search-results"
              className="text-xl font-semibold tracking-tight"
            >
              Results
            </h2>
            <span className="text-sm text-slate-400">
              {results.length} of {allMoves.length}
            </span>
          </div>

          {results.length > 0 ? (
            <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {results.map((move) => (
                <li key={move.id}>
                  <MoveCard move={move} showCategory />
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
              No techniques match{" "}
              <span className="font-medium text-slate-900">
                &ldquo;{trimmed}&rdquo;
              </span>
              . Try a position like{" "}
              <span className="font-medium text-slate-700">side control</span>,
              or a category like{" "}
              <span className="font-medium text-slate-700">sweeps</span>.
            </p>
          )}
        </section>
      ) : (
        groups.map(({ category, moves }) => {
          const slug = categorySlug(category);

          return (
            <section key={category} aria-labelledby={`category-${slug}`}>
              <div className="flex items-baseline gap-3 border-b border-slate-200 pb-2">
                <h2
                  id={`category-${slug}`}
                  className={`text-xl font-semibold tracking-tight ${categoryStyles[category].heading}`}
                >
                  {category}
                </h2>
                <span className="text-sm text-slate-400">
                  {moves.length}{" "}
                  {moves.length === 1 ? "technique" : "techniques"}
                </span>
              </div>

              <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {moves.map((move) => (
                  <li key={move.id}>
                    <MoveCard move={move} />
                  </li>
                ))}
              </ul>
            </section>
          );
        })
      )}
    </div>
  );
}
