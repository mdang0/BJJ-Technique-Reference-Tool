import { ComboPath } from "@/components/ComboPath";
import { TechniqueSearch } from "@/components/TechniqueSearch";
import { buildComboPath, getAllMoves, getMovesByCategory } from "@/lib/moves";

/** Chain shown in the header as an example of how combos read. */
const FEATURED_COMBO_START = "single-leg-takedown";

export default function HomePage() {
  const groups = getMovesByCategory();
  const totalMoves = getAllMoves().length;
  const featuredCombo = buildComboPath(FEATURED_COMBO_START, 3);

  if (groups.length === 0) {
    return (
      <p className="text-slate-500">
        No techniques have been added yet.
      </p>
    );
  }

  return (
    <div className="space-y-10">
      <section>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Technique Library
        </h1>
        <p className="mt-2 max-w-2xl text-slate-600">
          {totalMoves} techniques across {groups.length} categories, with the
          competitors who use them and the combos they chain into.
        </p>

        {featuredCombo.length > 1 && (
          <div className="mt-6 rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Example combo path
            </h2>
            <ComboPath moves={featuredCombo} className="mt-3" />
          </div>
        )}
      </section>

      <TechniqueSearch groups={groups} />
    </div>
  );
}
