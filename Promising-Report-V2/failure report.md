# FAILURE REPORT — FORMAT / SYNTAX

This file defines the exact structure for a **Probable Failure** report. A
failure report lists newly launched games that are expected to fail — abandoned
after launch, thin/boilerplate updates, oversaturated mechanic, no UA/community,
publisher spreading too thin, or a format/audience mismatch.

Structurally it is **identical to the Promising report** except for two things:

1. The tier tag is `(PROBABLE FAILURE)` instead of `(PROMISING)`.
2. Every `Description` ends with one or more **failure-reasoning sentences** that
   explain *why* the game is expected to fail.

---

## TOP-LEVEL STRUCTURE

A report is a flat list of **categories**, numbered sequentially.

```
CATEGORY <n>: <CATEGORY NAME> (PROBABLE FAILURE) — <X> GAMES (<P>%)
<game block>
<blank line>
<game block>
...
```

- `<n>` — category number, starting at 1.
- `<CATEGORY NAME>` — uppercase genre or inspiration cluster.
- `(PROBABLE FAILURE)` — fixed tier tag, always present in parentheses.
- `<X> GAMES (<P>%)` — count, and that count as a percentage of all games in the report.
- The final category is conventionally `OTHERS (PROBABLE FAILURE)`.

---

## GAME BLOCK SYNTAX

Each game is a numbered block. Game numbering is **continuous across the whole
report** (does NOT reset per category).

```
<g>) <Game Name>
Publisher: <Publisher Name>
Inspirations: <Inspiration A> + <Inspiration B> [+ ...]
Description: <gameplay summary>. <failure-reasoning sentence(s)>.
AppMagic Link: <https://appmagic.rocks/...>
Update History:
Version <ver> - <Mon DD, YYYY>: <changelog text>
...
```

### Field definitions

| Field | Rule |
|-------|------|
| `<g>)` | Continuous game number followed by `)` and a space. |
| `Publisher` | Exact publisher/developer name. |
| `Inspirations` | Source games/themes joined with ` + `; reference titles as `<Game> by <Studio>`. |
| `Description` | **Two parts.** First, a neutral gameplay summary. Then the failure verdict (see below). |
| `AppMagic Link` | Full AppMagic URL (`iphone` / `ipad` / `google-play`). |
| `Update History` | Header `Update History:` then one `Version` line per release, newest first. |

### The failure-reasoning sentence (REQUIRED — this is what distinguishes a failure report)

After the gameplay summary, append at least one sentence diagnosing the failure.
It must point to concrete evidence. Common patterns:

- **Abandonment** — "Single day-one launch with no post-launch content." /
  "Four-month abandonment confirms post-launch exit after poor acquisition."
- **Hollow cadence** — "Eight consecutive bug-fix-only updates with zero content
  additions confirm the game launched broken and never received new mechanics."
- **Boilerplate notes** — "Three versions all labeled the same marketing line —
  boilerplate release notes signal an automated publishing pipeline."
- **Publisher spread too thin** — "Publisher's third simultaneous launch this
  month; this title receives the least editorial attention of the three."
- **Oversaturation** — "Liquid sort is the single most oversaturated casual
  puzzle mechanic."
- **Format/audience mismatch** — "2D top-down hotel management is a niche
  mismatch for casual audiences expecting the 3D isometric formula."
- **No UA / anonymous** — "Single launch from a solo developer with no UA or
  community infrastructure." / "Anonymous publisher identity signals no editorial
  foundation regardless of content quality."
- **Repeat offender** — "Same developer behind X in the April failure report
  with identical abandonment pattern."

### Version line format

Same as the promising report:

```
Version <ver> - <Mon DD, YYYY>: <changelog>
```

Ranges (`1.4.3-1.4.2`), `Version (unlabeled)`, partial dates, and
`No release description` are all allowed. Newest first.

---

## WORKED EXAMPLE

```
CATEGORY 2: SORTING GAMES (PROBABLE FAILURE) — 7 GAMES (14%)
7) Dog Sort
Publisher: Pubtrain Games
Inspirations: Hexa Sort by Lion Studios + Gears + Merge 2 + Color Block Jam by Rollic
Description: Move matching-color gears on a board, combine same-color groups to trigger exploding clears in a Hexa Sort and gear-merge hybrid. Single day-one launch — Pubtrain simultaneously releasing Fashion Sort! and Wonder Maze with Dog Sort receiving the least editorial attention of the three.
AppMagic Link: https://appmagic.rocks/google-play/matching-gears/com.Wagoon.MatchingGears
Update History:
Version 1.0.0 - Apr 09, 2026: No release description

8) Bus Loop
Publisher: Yso Corp
Inspirations: Sand Loop by Voodoo + Cars + Passengers
Description: Deploy buses along road routes as passengers hop in matching colors one by one, plan and optimize route decisions to pick up everyone before the loop completes. Eight versions all labeled "Bug fixes" — impressive release cadence but eight consecutive bug-fix-only updates with zero content additions confirm the game launched broken and never received any new mechanics or levels.
AppMagic Link: https://appmagic.rocks/google-play/bus-loop/com.YsoCorp.BusLoop
Update History:
Version 0.1.7 - Mar 23, 2026: Bug fixes
Version 0.1.6 - Mar 20, 2026: Bug fixes
Version 0.1.0 - Feb 13, 2026: Bug fixes
```

---

## CHECKLIST

- [ ] Every category header ends with `(PROBABLE FAILURE) — <X> GAMES (<P>%)`.
- [ ] Game numbers are continuous across categories.
- [ ] Each game has all five fields in order: Publisher, Inspirations, Description, AppMagic Link, Update History.
- [ ] **Every Description ends with an evidence-based failure-reasoning sentence.**
- [ ] Inspirations joined with ` + `; reference titles use `<Game> by <Studio>`.
- [ ] Versions listed newest-first under `Update History:`.
- [ ] Last category is `OTHERS (PROBABLE FAILURE)`.
