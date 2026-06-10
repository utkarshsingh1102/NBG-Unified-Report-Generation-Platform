# PROMISING REPORT — FORMAT / SYNTAX

This file defines the exact structure for a **Promising** report. A promising
report lists newly launched games that show genuine post-launch commitment
(consistent updates, real content additions, live-ops, publisher backing) and
are therefore worth watching as rising clones/derivatives.

---

## TOP-LEVEL STRUCTURE

A report is a flat list of **categories**. Each category is a block of games
that share an inspiration source or genre. Categories are numbered sequentially.

```
CATEGORY <n>: <CATEGORY NAME> (PROMISING) — <X> GAMES (<P>%)
<game block>
<blank line>
<game block>
...
```

- `<n>` — category number, starting at 1.
- `<CATEGORY NAME>` — uppercase. Either a genre (e.g. `TOWER DEFENSE`) or an
  inspiration cluster (e.g. `THIS IS BLAST & PIXEL FLOW INSPIRED GAMES`).
- `(PROMISING)` — fixed tier tag, always present in parentheses.
- `<X> GAMES` — count of games in this category.
- `(<P>%)` — that count as a percentage of all games in the report (rounded).
- The final category is conventionally `OTHERS (PROMISING)` for games that do
  not fit a named cluster.

---

## GAME BLOCK SYNTAX

Each game is a numbered block. Game numbering is **continuous across the whole
report** (it does NOT reset per category).

```
<g>) <Game Name>
Publisher: <Publisher Name>
Inspirations: <Inspiration A> + <Inspiration B> [+ <Inspiration C> ...]
Description: <2-4 sentence description of gameplay and why it qualifies as promising>
AppMagic Link: <https://appmagic.rocks/...>
Update History:
Version <ver> - <Mon DD, YYYY>: <changelog text>
Version <ver> - <Mon DD, YYYY>: <changelog text>
...
```

### Field definitions

| Field | Rule |
|-------|------|
| `<g>)` | Continuous game number followed by `)` and a space. |
| `Game Name` | The store title of the game. |
| `Publisher` | Exact publisher/developer name as on the store. |
| `Inspirations` | One or more source games/themes joined with ` + `. Reference titles use the form `<Game> by <Studio>` (e.g. `Lucky Defense by 111%`). Generic descriptors are allowed (`Another Attempt`, `Unique Attempt`, `Zombie Theme`). |
| `Description` | Gameplay summary. For promising entries, weave in the evidence of commitment: update cadence, new systems/modes, publisher credibility, live-ops events, ratings. Cross-reference other entries where relevant (e.g. "same publisher behind X in the Puzzle Promising list"). |
| `AppMagic Link` | Full AppMagic URL. Platform segment is `iphone`, `ipad`, or `google-play`. |
| `Update History` | Header line literally `Update History:` followed by one `Version` line per release, newest first. |

### Version line format

```
Version <ver> - <Mon DD, YYYY>: <changelog>
```

- `<ver>` — store version string. Ranges allowed (`1.2-1.3`), and
  `Version (unlabeled)` when no number is shown.
- Date — `Mon DD, YYYY` (e.g. `May 22, 2026`). Partial dates allowed
  (`Version 1.1.0 - Mar:` when only a month is known).
- Changelog — verbatim release notes, or `No release description` when blank.

---

## WORKED EXAMPLE

```
CATEGORY 1: TOWER DEFENSE (PROMISING) — 12 GAMES (19%)
1) Serpent Chain Defense
Publisher: AymGame
Inspirations: Cell Survivor by Snapbrain Games + Another Attempt
Description: Defend desert oasis against Ancient Serpent Gods and cursed mummies in this roguelike strategy survival, combine heroes like Sand Archer and Sun Priest for devastating elemental combos, stop coiling beasts before they reach your sanctuary through sandstorms and mummy ambushes.
AppMagic Link: https://appmagic.rocks/iphone/serpent-chain-defense/6761447552
Update History:
Version 116 - Jun 01, 2026: Fix known bugs
Version 113 - May 30, 2026: Fix known bugs
Version 108 - Apr 28, 2026: Fix known bugs

2) Endless Puncher
Publisher: FUBU GAMES
Inspirations: Tower Defense + Boxing Theme
Description: Defeat enemies with your fists, choose and use abilities, build your home, equip items, and survive increasingly demanding waves in this boxing-meets-tower-defense action. FUBU Games — which appeared in the April failure report — showing a completely different level of post-launch commitment with new talent systems, dungeon modes, and pet systems.
AppMagic Link: https://appmagic.rocks/iphone/endless-puncher/6758237144
Update History:
Version 1.3.4 - May 24, 2026: Minor bug fixes
Version 1.3 - May 22, 2026: New pet system, new dungeon system, new zones, minor bug fixes
Version 1.0 - Feb 21, 2026: No release description
```

---

## CHECKLIST

- [ ] Every category header ends with `(PROMISING) — <X> GAMES (<P>%)`.
- [ ] Game numbers are continuous across categories.
- [ ] Each game has all five fields in order: Publisher, Inspirations, Description, AppMagic Link, Update History.
- [ ] Inspirations are joined with ` + ` and reference titles use `<Game> by <Studio>`.
- [ ] Versions are listed newest-first under `Update History:`.
- [ ] One blank line separates game blocks; the last category is `OTHERS (PROMISING)`.
