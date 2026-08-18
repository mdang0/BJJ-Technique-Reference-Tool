# Jiu-Jitsu Technique Reference

Next.js 14 (App Router) + TypeScript + Tailwind CSS. Techniques are read from a
single JSON file — no database, no API calls.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build
```

## Routes

| Route         | Contents                                                                                    |
| ------------- | ------------------------------------------------------------------------------------------- |
| `/`           | All techniques grouped by category (Takedowns, Guard Passes, Submissions, Sweeps)            |
| `/moves/[id]` | Description, combo path, next moves, fighters, footage. Statically generated for every move. |

## Data model

`src/data/moves.json` is an array of moves. `src/lib/moves.ts` types it and owns
every query and the per-category Tailwind classes.

```jsonc
{
  "id": "single-leg-takedown",       // also the URL segment
  "name": "Single Leg Takedown",
  "category": "Takedowns",           // must be one of CATEGORIES in src/lib/moves.ts
  "position": "Standing",
  "description": "...",
  "leadsInto": ["knee-slice-pass"],  // ids of follow-up moves; [] for a finish
  "fighters": [{ "name": "Leandro Lo", "note": "..." }],
  "footage": [
    {
      "label": "Single leg into immediate pass",
      "event": "IBJJF World Championship",
      "year": 2017,
      "timestamp": "4:12",
      "youtubeId": null,             // see below
      "searchQuery": "Leandro Lo single leg takedown IBJJF Worlds"
    }
  ]
}
```

### Adding a move

Append an object to `moves.json`. The home page picks it up automatically and
`generateStaticParams` adds its page on the next build. Nothing else to wire up.

### Footage links

`youtubeId` is `null` for every entry in the seed data, so `footageUrl()` links
to a YouTube search for `searchQuery` rather than to an invented video. Fill in
a real `youtubeId` and the link becomes a direct, timestamped
`watch?v=…&t=…s` URL — `timestampToSeconds()` converts `"4:12"` for you.

## Combo chains

`leadsInto` forms a directed graph, and it is allowed to contain cycles
(`triangle-choke → omoplata → knee-slice-pass → …`).

- `getLeadsInto()` resolves ids to moves and **drops ids with no match**, so a
  typo or a deleted move degrades to a missing link instead of a crash.
- `getSetupsFor()` is the reverse lookup, powering the "Set up by" pills.
- `buildComboPath()` walks the first listed continuation from a starting move,
  stopping at a finish, at `maxLength` (default 4), or on revisiting a move.
  Because it follows the *first* entry, the order of `leadsInto` decides the
  representative chain shown on the page.
- `<ComboPath />` renders a chain and returns `null` for fewer than two moves.

## Edge cases handled

- Move with `leadsInto: []` → "this technique is a finishing position" panel, and
  the combo path section is hidden rather than rendered with one node.
- Unknown `/moves/[id]` → `notFound()`, rendering `moves/[id]/not-found.tsx`.
- `leadsInto` id with no matching move → skipped silently.
- Category with no moves → section omitted; empty data set → empty-state message.

## Known issue

`npm audit` reports 2 high-severity advisories against the `postcss` copy nested
inside `next@14`. The only published fix is Next 16, a major upgrade that
conflicts with the Next 14 requirement, so the project stays on 14.2.35 (the
latest patched 14.x). Revisit if the app is ever exposed publicly.
