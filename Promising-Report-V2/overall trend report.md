# OVERALL TREND REPORT — FORMAT / SYNTAX

This file defines the exact structure for an **Overall Trend** report. Unlike the
promising/failure reports (which catalog *new clones*), the trend report tracks
the **established, money-making games** that define each mechanic — showing
revenue (IAP) and download trajectories so you can see which inspirations are
scaling, exploding, or sustaining.

---

## TOP-LEVEL STRUCTURE

The report is divided into **PARTs**, each PART is divided into **Trends**, and
each Trend contains a list of **game entries**.

```
PART <N>: <SEGMENT NAME>

Trend <n>: <Trend Name>
<headline summary sentence>

<game entry>
<blank line>
<game entry>
...
```

### PART header

```
PART <N>: <SEGMENT NAME>
```

- `<N>` — part number (1, 2, ...).
- `<SEGMENT NAME>` — the broad segment, uppercase. Conventional split:
  - `PART 1: PUZZLE GAME TRENDS`
  - `PART 2: IDLE/ACTION/STRATEGY GAME TRENDS`

### Trend header + headline

```
Trend <n>: <Trend Name>
<headline summary sentence>
```

- `<n>` — trend number, **resets to 1 inside each PART**.
- `<Trend Name>` — the mechanic/inspiration cluster (e.g. `Sorting Games`,
  `All-in-Hole Inspired Games`, `Screws and Nuts Theme Games`).
- **Headline summary** — exactly one sentence immediately under the trend title.
  It calls out the standout numbers of the trend: the top earners and the biggest
  movers, with concrete figures. Example: *"Sorting mechanics delivered the
  month's most dramatic puzzle scaling, with Marble Sort! crossing $4.7M, Car
  Sort exploding nearly 4,000%, and Packingdom achieving a 2,208% breakout."*

---

## GAME ENTRY SYNTAX

Each game inside a trend is a fixed block (NOT numbered):

```
<Game Name> by <Publisher>
<one-line store description / blurb>
<https://appmagic.rocks/...>
IAPs: <Mon $val> → <Mon $val> → ... → <Mon $val>
Downloads: <Mon val> → <Mon val> → ... → <Mon val>
Growth Rate: <growth statement>
```

### Field definitions

| Line | Rule |
|------|------|
| `<Game Name> by <Publisher>` | Title and publisher joined by ` by `. |
| Description | One sentence (occasionally two) of store-copy describing the game. No label prefix. |
| AppMagic link | Full URL on its own line, no label prefix. |
| `IAPs:` | In-app-purchase revenue over time. Month/value pairs joined with ` → `. **Optional** — omit the whole line for download-only breakouts. |
| `Downloads:` | Download counts over time, same ` → ` chain. **Optional** — omit if only revenue is being tracked. |
| `Growth Rate:` | A summarizing statement of the headline movement (see below). Always present. |

### Money & count formatting

- Revenue: `$` + value with `k`/`m` suffix — `$732k`, `$1.1m`, `$4.7m`, `$391k`.
- Downloads: bare number with `k`/`m` suffix — `740k`, `1.2m`, `28m`.
- Time series: `<Mon> <val>` pairs separated by ` → `, oldest → newest:
  `Feb $732k → Mar $1.1m → Apr $2.4m → May $2.7m`.
- Series can start at any month; only inflection months need to be shown
  (e.g. `Mar 2.1m → May 2.4m` is fine when intermediate months are flat).

### Growth Rate line

States the key delta driving the entry. Patterns seen in real reports:

- `Growth Rate: 13% revenue increase (Apr-May) reaching $2.7M monthly`
- `Growth Rate: 50% revenue increase (Apr-May) reaching $1.8M monthly`
- `Growth Rate: 3,991% revenue explosion with 196% download growth (Apr-May)`
- `Growth Rate: 150% download increase (Apr-May) reaching 24M monthly`
- `Growth Rate: New May entry reaching $115k monthly`
- `Growth Rate: Strong sustained growth (Feb-May) reaching $350k monthly`

Use **"increase"** for modest moves, **"explosion"/"explode"** for triple-digit+
jumps. Always cite the comparison window in parentheses and, where relevant, the
absolute monthly figure reached.

---

## WORKED EXAMPLE

```
PART 1: PUZZLE GAME TRENDS

Trend 1: Arrows and Directions Based Puzzle Games
Arrow-based directional mechanics sustained exceptional May performance with Hexa Away crossing $2.7M, Arrow Out scaling to $1.8M, and multiple implementations achieving viral download momentum past 20M monthly.

Hexa Away by GOODROID (CyberAgent)
An addictive puzzle and brain-training game. Move the Hexa pieces by tapping them, manipulate gimmicks, and clear the board with skillful planning.
https://appmagic.rocks/iphone/hexa-away/6504324020
IAPs: Feb $732k → Mar $1.1m → Apr $2.4m → May $2.7m
Downloads: Jan 740k → May 1.2m
Growth Rate: 13% revenue increase (Apr-May) reaching $2.7M monthly

Arrows GO! by Learnings
A clean arrows puzzle escape built to calm a busy mind. Guide each arrow out without a collision with minimalist design.
https://appmagic.rocks/google-play/arrows-go-/com.oakever.arrows
Downloads: Mar 2m → Apr 16m → May 24m
Growth Rate: 50% download increase (Apr-May) reaching 24M monthly
```

(Note the second entry omits the `IAPs:` line — valid for a download-led breakout.)

---

## CHECKLIST

- [ ] Report is split into `PART <N>: <SEGMENT NAME>` blocks.
- [ ] Each PART contains `Trend <n>: <Name>` blocks; trend numbering resets per PART.
- [ ] Every trend has exactly one headline summary sentence with concrete figures.
- [ ] Each game entry is `<Game> by <Publisher>`, then blurb, then AppMagic URL.
- [ ] `IAPs:` and `Downloads:` use ` → ` chains, oldest→newest, with `$`/`k`/`m` formatting; either may be omitted but not both.
- [ ] Every entry ends with a `Growth Rate:` line citing the window and key figure.
