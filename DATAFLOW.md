# Data Flow

How a value travels from `src/data/moves.json` to a rendered pixel. Traced with a
concrete example throughout: the `single-leg-takedown` record.

> **Rendering the diagrams.** GitHub renders the Mermaid blocks inline. VS Code's
> built-in markdown preview does not — install *Markdown Preview Mermaid Support*
> for that. ASCII equivalents follow each diagram, so the file is readable either way.

## The short version

```
moves.json ─build─► inlined object literal ─► Map index ─► sync query fns
   ─► RSC render (server, at build time) ─► 20 static HTML files
   ─► browser paints text; Link clicks fetch RSC payloads
```

Most of the tree is server-only, so what crosses the network is HTML text on a cold
load and a serialized React element tree on a client-side navigation. The one
exception is the search box on the home page: it's a client component, so the move
records it filters *are* serialized into the page payload. See
[Stage 5](#stage-5--the-client-boundary-search) — that boundary is the single most
important thing to understand about this codebase's data flow.

## Stage 1 — Build time: JSON becomes an in-memory index

```mermaid
flowchart TD
    JSON["<b>src/data/moves.json</b><br/>19 records, flat array<br/>id · name · category · position<br/>description · leadsInto · fighters · footage"]

    subgraph LIB["src/lib/moves.ts — evaluated ONCE per process"]
        ARR["moves = rawMoves cast to a Move array<br/><i>types only, zero runtime cost</i>"]
        MAP["byId = new Map of 19 entries<br/><i>O(1) lookup by id</i>"]
    end

    subgraph API["Exported query functions — all synchronous"]
        Q1["getAllMoves"]
        Q2["getMoveById"]
        Q3["getMovesByCategory<br/>4 groups: 4 / 5 / 6 / 4<br/><i>returns MoveSummary — footage stripped</i>"]
        Q4["getLeadsInto"]
        Q5["getSetupsFor<br/><i>reverse edges</i>"]
        Q6["buildComboPath<br/><i>follows the first leadsInto entry, cycle-safe</i>"]
    end

    subgraph SAFE["Data-free modules — safe under a use client boundary"]
        CAT["<b>src/lib/categories.ts</b><br/>CATEGORIES · categoryStyles · categorySlug"]
        SRCH["<b>src/lib/search.ts</b><br/>searchMoves · queryTerms<br/><i>pure, operates on its arguments</i>"]
    end

    JSON -->|"import rawMoves<br/>bundler parses + inlines the literal<br/>no fs · no fetch · no network"| ARR
    ARR --> MAP
    MAP --> Q1 & Q2 & Q3 & Q4 & Q5 & Q6
    CAT -.->|"CATEGORIES drives the grouping order"| ARR
```

The `SAFE` modules import **nothing** from `moves.ts` at runtime — that's the whole
point. A client component that imported `categoryStyles` from `moves.ts` would drag
`moves.json` and the `Map` construction into the browser bundle. Type-only imports
(`import type { MoveSummary } from "@/lib/moves"`) are erased by TypeScript, so those
stay free.

<details>
<summary>ASCII</summary>

```
  src/data/moves.json                             19 records, flat array
  ┌────────────────────────────────────────────────────┐
  │ [                                                  │
  │   { "id": "arm-drag", ... },                       │
  │   { "id": "single-leg-takedown",                   │
  │     "name": "Single Leg Takedown",                 │
  │     "category": "Takedowns",                       │
  │     "description": "Penetrate on one leg...",      │
  │     "leadsInto": ["knee-slice-pass",               │
  │                   "body-lock-pass"],               │
  │     "fighters": [Leandro Lo, Marcelo Garcia],      │
  │     "footage": [{ timestamp: "4:12", ... }] },     │
  │   ... 17 more                                      │
  │ ]                                                  │
  └───────────────────────┬────────────────────────────┘
                          │
                          │  import rawMoves from "@/data/moves.json"
                          │  bundler PARSES the file and INLINES the object
                          │  literal into the server bundle
                          │  ── no fs.readFile, no fetch, no network ──
                          ▼
  src/lib/moves.ts        evaluated ONCE per process, not per request
  ┌────────────────────────────────────────────────────┐
  │  const moves = rawMoves as unknown as Move[]       │  ← types only,
  │                                                    │    zero runtime cost
  │  const byId = new Map([                            │
  │    "arm-drag"            → {…},                    │  ← O(1) index
  │    "single-leg-takedown" → {…},                    │
  │    ... 17 more                                     │
  │  ])                                                │
  └───────────────────────┬────────────────────────────┘
                          │
      ┌───────────────────┼───────────────────┬──────────────────┐
      ▼                   ▼                   ▼                  ▼
 getAllMoves()      getMoveById(id)    getMovesByCategory()  buildComboPath()
 getLeadsInto()     getSetupsFor(id)   → 4 groups            → walks the graph
                                          (4/5/6/4)             via leadsInto[0]
```

</details>

Key files: [moves.json](src/data/moves.json), [moves.ts:1](src/lib/moves.ts#L1) (the
import), [moves.ts:41-43](src/lib/moves.ts#L41-L43) (the cast and the index),
[tsconfig.json:11](tsconfig.json#L11) (`resolveJsonModule`),
[tsconfig.json:17](tsconfig.json#L17) (the `@/` path alias).

Two consequences of the cast on [moves.ts:41](src/lib/moves.ts#L41): nothing validates
the JSON at runtime, so a typo in a `category` value passes silently and only surfaces
as `undefined` when [MoveCard.tsx:19](src/components/MoveCard.tsx#L19) indexes
`categoryStyles[move.category]`.

## Stage 2 — Build time: routes get enumerated and prerendered

```mermaid
flowchart LR
    GSP["<b>generateStaticParams</b><br/>in the dynamic id route, line 19<br/>getAllMoves mapped to ids<br/>→ 19 param objects"]

    R1["render<br/>arm-drag"]
    R2["render<br/>single-leg-takedown"]
    R3["render<br/>knee-slice-pass"]
    RN["…16 more"]

    H1["arm-drag.html"]
    H2["single-leg-takedown.html"]
    H3["knee-slice-pass.html"]
    HN["…16 more"]

    HOME["<b>HomePage</b><br/>src/app/page.tsx<br/>no params, no request data"] --> HH["index.html"]

    GSP --> R1 & R2 & R3 & RN
    R1 --> H1
    R2 --> H2
    R3 --> H3
    RN --> HN
```

<details>
<summary>ASCII</summary>

```
  generateStaticParams()              src/app/moves/[id]/page.tsx:19
  ┌────────────────────────────────────────────────────┐
  │  getAllMoves().map(m => ({ id: m.id }))            │
  │  → [{id:"arm-drag"}, {id:"single-leg-takedown"},…] │  19 param objects
  └───────────────────────┬────────────────────────────┘
                          │  Next renders the page component
                          │  once per param object
                          ▼
      ┌──────────┬──────────┬──────────┬─────  …  ─────┐
      ▼          ▼          ▼          ▼               ▼
   render     render     render     render          render
  arm-drag   single-…   double-…   body-lock-…    tripod-sweep
      │          │          │          │               │
      ▼          ▼          ▼          ▼               ▼
   .html      .html      .html      .html           .html      ← 19 files
                                                               + 1 for  /
```

</details>

`generateMetadata` ([page.tsx:23](src/app/moves/[id]/page.tsx#L23)) queries the same
source to bake `<title>` and `<meta description>` into each file.

**This is the crucial scheduling fact:** the render happens at `next build`, not per
request. In `next dev` it runs per request instead, which is why editing
[moves.json](src/data/moves.json) appears immediately in dev but needs a rebuild in
production.

## Stage 3 — Build time: one render, traced through the component tree

```mermaid
flowchart TD
    URL["URL /moves/single-leg-takedown<br/>→ params.id, via the dynamic id folder"]
    PAGE["<b>MovePage</b> — a Server Component<br/>the dynamic id route, line 34"]

    URL --> PAGE

    PAGE -->|"getMoveById"| MOVE["move<br/><i>Map hit; a miss calls notFound</i>"]
    PAGE -->|"getLeadsInto"| NEXTM["Knee Slice Pass<br/>Body Lock Pass"]
    PAGE -->|"getSetupsFor"| SETUP["Arm Drag"]
    PAGE -->|"buildComboPath"| COMBO["Single Leg Takedown →<br/>Knee Slice Pass →<br/>Mounted Armbar"]

    MOVE --> H1["h1 → 'Single Leg Takedown'"]
    MOVE --> BADGE["<b>CategoryBadge</b><br/>categoryStyles.Takedowns.badge<br/>→ class 'bg-amber-100 …'"]
    MOVE --> DESC["p → 'Penetrate on one leg…'"]
    MOVE --> FIGHT["Leandro Lo · Marcelo Garcia<br/>+ notes"]
    MOVE --> FOOT["<b>footageUrl</b> runs HERE, server-side<br/>youtubeId is null → YouTube <i>search</i> URL<br/>final href baked into the HTML"]

    COMBO --> CP["<b>ComboPath</b><br/>3 pills, active one bg-slate-900"]
    NEXTM --> MC["<b>MoveCard</b> × 2<br/>'Next Moves in Combo'"]
    SETUP --> SL["Link → /moves/arm-drag"]
```

<details>
<summary>ASCII</summary>

```
  MovePage({ params: { id: "single-leg-takedown" } })      ← from the URL
  │                                                          via the [id] folder
  │  ┌─ getMoveById("single-leg-takedown") ──► move  (Map hit; miss → notFound())
  │  ├─ getLeadsInto(move) ─────────────────► [ Knee Slice Pass, Body Lock Pass ]
  │  ├─ getSetupsFor("single-leg-takedown") ► [ Arm Drag ]
  │  └─ buildComboPath("single-leg-takedown")
  │        └─► Single Leg Takedown → Knee Slice Pass → Mounted Armbar
  │
  │   props passed BY REFERENCE in server memory — never serialized
  ▼
  ├── <h1>{move.name}</h1> ─────────────────────► "Single Leg Takedown"
  ├── <CategoryBadge category="Takedowns" />
  │      └─ categoryStyles.Takedowns.badge ────► class="bg-amber-100 …"
  ├── <p>{move.description}</p> ────────────────► "Penetrate on one leg…"
  │
  ├── <ComboPath moves={comboPath} activeId="single-leg-takedown" />
  │      └─ 3 pills, active one styled bg-slate-900
  │
  ├── <MoveCard move={KneeSlicePass} showCategory />   ┐ "Next Moves in Combo"
  ├── <MoveCard move={BodyLockPass}  showCategory />   ┘
  │
  ├── setups.map → <Link href="/moves/arm-drag">Arm Drag</Link>
  ├── fighters.map → Leandro Lo, Marcelo Garcia (+ notes)
  └── footage.map → <a href={footageUrl(clip)}>
                         └─ youtubeId is null, so → YouTube *search* URL
```

</details>

Every component on **this** route is a React Server Component — the detail page has no
`"use client"` anywhere in its tree. "Fetching data" collapses into an ordinary
synchronous function call in the render body, and props travel by reference in server
memory rather than being serialized. The home page is the exception, covered in
[Stage 5](#stage-5--the-client-boundary-search).

Tailwind classes resolve server-side too — which is why the comment at
[moves.ts:122-125](src/lib/moves.ts#L122-L125) insists on complete class literals.
Tailwind scans source text at build time and would never see a dynamically
concatenated class name.

## Stage 4 — Runtime: the browser

### Cold load

```mermaid
sequenceDiagram
    participant U as User
    participant B as Browser
    participant S as Server
    participant D as Disk

    U->>B: navigate to /moves/single-leg-takedown
    B->>S: GET /moves/single-leg-takedown
    S->>D: read the ALREADY-BUILT .html
    Note over S,D: no render · no JSON access · no query
    D-->>S: HTML with the text already inside
    S-->>B: 200 text/html
    B->>U: PAINTED on first parse, before any JS runs
    B->>B: React hydrates
    Note over B: /moves/id — nothing to rehydrate, no client components<br/>/ — the search box hydrates from the move records in the payload
```

What actually arrives on the wire:

```html
<h1 class="text-3xl font-bold…">Single Leg Takedown</h1>
<p class="mt-4 max-w-2xl text-slate-600">Penetrate on one leg, lock the knee
   to your chest…</p>
<span class="…bg-amber-100 text-amber-800…">Takedowns</span>
```

The RSC "flight" payload in the inline `<script>` tags describes the rendered element
tree. On `/moves/[id]` that's all it contains. On `/` it *also* contains the 19
`MoveSummary` records, because they're props to a client component — see Stage 5.

### Client-side navigation

```mermaid
sequenceDiagram
    participant U as User
    participant N as Next router
    participant S as Server
    participant R as React

    Note over N,S: payload often already prefetched on hover / viewport entry
    U->>N: click a MoveCard Link
    N->>N: intercept — no document request
    N->>S: fetch RSC payload for /moves/knee-slice-pass
    S-->>N: serialized element tree
    N->>R: hand off payload
    R->>R: diff into the live tree
    Note over R: header from layout.tsx stays mounted<br/>only main contents swap
    R->>U: updated view — no reload, no CSS re-parse
```

<details>
<summary>ASCII — both paths</summary>

```
 ══ COLD LOAD ── user types /moves/single-leg-takedown ════════════════════

   browser ──GET──► server ──► reads the ALREADY-BUILT .html off disk
                                (no render, no JSON access, no query)
                       │
                       ▼
   HTML arrives with the text already in it
                       │
                       ▼
   PAINTED on first parse ── before any JS runs
                       │
                       ▼
   React hydrates: attaches the runtime, restores NO data


 ══ CLIENT NAVIGATION ── user clicks a MoveCard <Link> ════════════════════

   click ──► Next intercepts (no document request)
               │           (payload often already prefetched on hover)
               ▼
   fetch RSC payload for /moves/knee-slice-pass
               │
               ▼
   React diffs it into the live tree
               │
               ├─ <header> from layout.tsx  ── stays mounted, never re-renders
               └─ <main> contents           ── swapped
                       │
                       ▼
   no reload, no CSS re-parse
```

</details>

## Stage 5 — The client boundary (search)

The search box needs `useState`, so it must run in the browser. That makes the home page
the only route with a server/client split.

```mermaid
flowchart TD
    subgraph SERVER["SERVER — at build time"]
        HP["<b>HomePage</b> — Server Component<br/>src/app/page.tsx"]
        G["getMovesByCategory<br/>→ 4 groups of MoveSummary<br/><i>footage stripped: unused by cards</i>"]
        FC["buildComboPath<br/>→ featured 3-move chain"]
        CP["<b>ComboPath</b> — stays server-side<br/><i>props never serialized</i>"]
    end

    subgraph WIRE["THE WIRE"]
        PAY["<b>RSC flight payload</b><br/>19 MoveSummary records, serialized<br/>~38 kB raw · ~7 kB gzipped<br/>+ prerendered HTML of the initial grid"]
    end

    subgraph CLIENT["BROWSER"]
        TS["<b>TechniqueSearch</b> — use client<br/>owns the query state"]
        SM["searchMoves — runs per keystroke<br/>AND across terms, ranked"]
        MC["<b>MoveCard</b> × N<br/><i>no directive, so it compiles into<br/>the client bundle here</i>"]
    end

    HP --> G
    HP --> FC
    FC --> CP
    G -->|"props to a client component<br/>→ MUST serialize"| PAY
    PAY -->|"hydrate"| TS
    TS --> SM
    SM -->|"filtered + ranked"| MC
```

The important asymmetry: `ComboPath` and `MoveCard` have no `"use client"` directive, so
**the same source file compiles differently depending on who imports it.** Rendered by
`HomePage` (server), `ComboPath` costs nothing on the wire. Rendered by
`TechniqueSearch` (client), `MoveCard` becomes part of the client bundle.

That's why `categoryStyles` had to move out of [moves.ts](src/lib/moves.ts) and into
[categories.ts](src/lib/categories.ts). `MoveCard` needs it, and `MoveCard` is now
client-bundled — so had it still lived beside `import rawMoves from "@/data/moves.json"`,
the entire dataset would have been pulled into the browser JS.

Verified after the change: `grep -rl "Penetrate on one leg" .next/static/` returns
nothing, i.e. no move prose in any client chunk.

### What the query actually does

```
user types "arm"
   │
   ├─ setQuery("arm")  ── React state, no network, no server
   │
   ▼
searchMoves(allMoves, "arm")            src/lib/search.ts
   │
   ├─ haystack(move) = name + category + position + description + fighter names
   │                   joined, lowercased
   ├─ filter: EVERY whitespace-separated term must appear
   └─ rank:   name prefix +8 · name substring +5
              per term: name +3 · position +2 · category +2 · fighter +2
   │
   ▼
8 results, "Arm Drag" first          ← name-prefix hit outranks
                                       "Mounted Armbar" (substring)
```

An empty query short-circuits back to the original category-grouped view, so the
prerendered HTML still contains every card grouped by category exactly as before — a
cold load paints the full library before any JS runs, and the search box only becomes
live once hydration finishes.

## Three things this makes visible

1. **The whole 19-record array sits in the server bundle for every route**, even though
   a detail page reads exactly one record. Fine at this size; wrong at 10,000.
2. **The JSON is a build-time input, not a runtime one.** Swapping it for a real API
   means rewriting only the exported functions in [moves.ts](src/lib/moves.ts) — no
   component imports the JSON directly.
3. **Client-side search trades payload for latency.** Every record ships to the browser
   once, and every keystroke after that is free. `MoveSummary` keeps `footage` out of
   that payload, but the approach still scales linearly — past a few hundred records,
   move the filtering behind a `searchParams`-driven server render or a real search
   endpoint and pay a round trip per query instead.

## File map

| File | Role in the flow |
| --- | --- |
| [src/data/moves.json](src/data/moves.json) | The source. 19 records, flat array. |
| [src/lib/moves.ts](src/lib/moves.ts) | Import, type cast, `Map` index, all query functions. **Server-only** — importing a runtime value from here in a client component ships the dataset to the browser. |
| [src/lib/categories.ts](src/lib/categories.ts) | `CATEGORIES`, `categoryStyles`, `categorySlug`. No data import, so client-safe. |
| [src/lib/search.ts](src/lib/search.ts) | `searchMoves` / `queryTerms`. Pure functions over their arguments, so client-safe. |
| [src/components/TechniqueSearch.tsx](src/components/TechniqueSearch.tsx) | The only `"use client"` component. Owns the query state and the library grid. |
| [src/app/page.tsx](src/app/page.tsx) | Home page. Groups by category, renders the featured combo, hands the groups to the search component. |
| [src/app/moves/[id]/page.tsx](src/app/moves/[id]/page.tsx) | Detail page. `generateStaticParams`, `generateMetadata`, the render traced above. |
| [src/app/moves/[id]/not-found.tsx](src/app/moves/[id]/not-found.tsx) | Rendered when `getMoveById` misses and `notFound()` throws. |
| [src/app/layout.tsx](src/app/layout.tsx) | Shell. Stays mounted across client navigations. |
| [src/components/MoveCard.tsx](src/components/MoveCard.tsx) | Card + the `<Link>` that triggers client navigation. |
| [src/components/ComboPath.tsx](src/components/ComboPath.tsx) | Renders a chain as linked pills. Returns `null` below 2 moves. |
| [src/components/CategoryBadge.tsx](src/components/CategoryBadge.tsx) | Category pill, styled from `categoryStyles`. |
