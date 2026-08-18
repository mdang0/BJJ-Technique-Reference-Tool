import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { CategoryBadge } from "@/components/CategoryBadge";
import { ComboPath } from "@/components/ComboPath";
import { MoveCard } from "@/components/MoveCard";
import {
  buildComboPath,
  footageUrl,
  getAllMoves,
  getLeadsInto,
  getMoveById,
  getSetupsFor,
} from "@/lib/moves";

type PageProps = { params: { id: string } };

export function generateStaticParams() {
  return getAllMoves().map((move) => ({ id: move.id }));
}

export function generateMetadata({ params }: PageProps): Metadata {
  const move = getMoveById(params.id);

  if (!move) return { title: "Technique not found" };

  return {
    title: `${move.name} — Jiu-Jitsu Technique Reference`,
    description: move.description,
  };
}

export default function MovePage({ params }: PageProps) {
  const move = getMoveById(params.id);

  if (!move) notFound();

  const nextMoves = getLeadsInto(move);
  const setups = getSetupsFor(move.id);
  const comboPath = buildComboPath(move.id);

  return (
    <article className="space-y-10">
      <div>
        <Link
          href="/"
          className="text-sm text-slate-500 transition hover:text-slate-900"
        >
          &larr; All techniques
        </Link>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            {move.name}
          </h1>
          <CategoryBadge category={move.category} />
        </div>

        <p className="mt-1 text-sm font-medium uppercase tracking-wide text-slate-400">
          {move.position}
        </p>

        <p className="mt-4 max-w-2xl text-slate-600">{move.description}</p>
      </div>

      {comboPath.length > 1 && (
        <section aria-labelledby="combo-path">
          <h2
            id="combo-path"
            className="text-xs font-semibold uppercase tracking-wide text-slate-400"
          >
            Combo path
          </h2>
          <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200 bg-white p-4">
            <ComboPath moves={comboPath} activeId={move.id} />
          </div>
        </section>
      )}

      <section aria-labelledby="next-moves">
        <h2 id="next-moves" className="text-xl font-semibold tracking-tight">
          Next Moves in Combo
        </h2>

        {nextMoves.length > 0 ? (
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {nextMoves.map((next) => (
              <li key={next.id}>
                <MoveCard move={next} showCategory />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 rounded-xl border border-dashed border-slate-300 bg-white p-4 text-sm text-slate-500">
            No follow-ups listed — this technique is a finishing position.
          </p>
        )}
      </section>

      {setups.length > 0 && (
        <section aria-labelledby="setups">
          <h2
            id="setups"
            className="text-xs font-semibold uppercase tracking-wide text-slate-400"
          >
            Set up by
          </h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {setups.map((setup) => (
              <li key={setup.id}>
                <Link
                  href={`/moves/${setup.id}`}
                  className="inline-flex rounded-full border border-slate-200 bg-white px-3 py-1 text-sm text-slate-700 transition hover:border-slate-400 hover:bg-slate-50"
                >
                  {setup.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="fighters">
        <h2 id="fighters" className="text-xl font-semibold tracking-tight">
          High-Level Fighters
        </h2>

        {move.fighters.length > 0 ? (
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {move.fighters.map((fighter) => (
              <li
                key={fighter.name}
                className="rounded-xl border border-slate-200 bg-white p-4"
              >
                <p className="font-medium text-slate-900">{fighter.name}</p>
                {fighter.note && (
                  <p className="mt-1 text-sm text-slate-600">{fighter.note}</p>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-slate-500">
            No fighters tagged for this technique yet.
          </p>
        )}
      </section>

      <section aria-labelledby="footage">
        <h2 id="footage" className="text-xl font-semibold tracking-tight">
          Match Footage
        </h2>

        {move.footage.length > 0 ? (
          <ul className="mt-4 divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
            {move.footage.map((clip) => (
              <li key={`${clip.label}-${clip.timestamp}`}>
                <a
                  href={footageUrl(clip)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-4 p-4 transition hover:bg-slate-50"
                >
                  <span>
                    <span className="block font-medium text-slate-900">
                      {clip.label}
                    </span>
                    <span className="block text-sm text-slate-500">
                      {clip.event} {clip.year}
                    </span>
                  </span>

                  <span className="shrink-0 rounded-full bg-slate-900 px-2.5 py-0.5 font-mono text-xs text-white">
                    {clip.timestamp}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-slate-500">
            No footage linked for this technique yet.
          </p>
        )}
      </section>
    </article>
  );
}
