import type { TemplateKind } from './types';
import { getOpenAiKey } from './settings';

export type ConvertResult = { text: string } | { error: string };

const OPENAI_URL = 'https://api.openai.com/v1/chat/completions';

// ── Target format specs (what the parsers in parse-docx.ts / parse-market-docx.ts
//    require). Each includes one canonical example so the model copies the shape. ──

const PROMISING_SPEC = `You output a games report in this EXACT line-based format.

Rules:
- Group games under category headers written as:  CATEGORY NAME IN CAPS (N GAMES - P%)
  where N is the number of games in that category and P is its share of the total.
- Number each game within the whole report sequentially: "1) Game Title", "2) ...".
- Under each game, on their own lines, in this order:
    Publisher: <publisher>
    Inspirations: <Game A by Publisher> + <Game B> + <Game C>
    Description: <one paragraph>
    AppMagic Link: <url or leave blank if unknown>
    Update History:
    Version <x.y.z> - <Mon DD, YYYY>: <note>
    (one Version line per release; use "Mon DD, YYYY: <note>" if there is no version number)
- Dates MUST be "Mon DD, YYYY" (3-letter month, e.g. "Apr 28, 2026").
- Separate inspirations with " + ". Leave a blank line between games.

EXAMPLE:
THIS IS BLAST AND PIXEL FLOW INSPIRED GAMES (2 GAMES - 100%)
1) Block Factory!
Publisher: Beijing Quhai Internet Technology Co., Ltd.
Inspirations: Pixel Flow by Loom Games + Puffer Fish + Water
Description: Tap to place eliminators on a conveyor belt that fire marbles at matching colored blocks.
AppMagic Link: https://appmagic.rocks/iphone/block-factory/6757695859
Update History:
Version 1.1.5 - Apr 28, 2026: Add new levels, optimize experience
Version 1.0.0 - Jan 18, 2026: No release description

2) Pencil Loop!
Publisher: Peak Games (Take Two Interactive)
Inspirations: Pixel Flow by Loom Games + Painting + Pencils
Description: Relaxing puzzle game where you sharpen pencils and move objects through a loop.
AppMagic Link:
Update History:
Version 1.3.3 - Apr 01, 2026: New levels, bug fixes`;

const MARKET_SPEC = `You output an overall trend / market report in this EXACT line-based format
(the format documented in "overall trend report.md").

Rules:
- Group trends under part headers written as:  PART N: SECTION NAME  (CAPS).
  Conventional parts: "PART 1: PUZZLE GAME TRENDS" and
  "PART 2: IDLE/ACTION/STRATEGY GAME TRENDS".
- Each trend starts with:  Trend N: <Trend Name>   (numbering RESETS inside each PART)
  followed on the NEXT line by a ONE-SENTENCE headline summarizing the trend's
  standout numbers (top earners + biggest movers, with concrete figures).
- Then list the games for that trend. Each game block, each field on its own line:
    <Game Name> by <Publisher>        <-- REQUIRED header: title, then " by ", then publisher
    <one-paragraph store-style description>
    <AppMagic or store URL>
    IAPs: <Mon $value> -> <Mon $value> -> ...
    Downloads: <Mon value> -> <Mon value> -> ...
    Growth Rate: <short note citing the window, e.g. "(Apr-May)", and the figure reached>
- The "<Game Name> by <Publisher>" header is mandatory — never attach the publisher
  with a dash, parentheses, or colon; always use the word " by ".
- Metric series use month + value separated by " -> " (e.g. "Feb $732k -> Mar $1.1m").
  Revenue values use a leading $ with k/m/b suffixes; downloads are bare numbers with
  k/m/b. Omit the IAPs or Downloads line entirely if unknown (but never both).
- Leave a blank line between game blocks.

EXAMPLE:
PART 1: PUZZLE GAME TRENDS

Trend 1: Arrows and Directions Based Puzzle Games
Arrow-based directional mechanics sustained exceptional May performance, with Hexa Away crossing $2.7M and several titles past 20M monthly downloads.

Hexa Away by GOODROID (CyberAgent)
An addictive puzzle and brain-training game where you move hexa pieces and clear the board.
https://appmagic.rocks/iphone/hexa-away/6504324020
IAPs: Feb $732k -> Mar $1.1m -> Apr $2.4m -> May $2.7m
Downloads: Jan 740k -> May 1.2m
Growth Rate: 13% revenue increase (Apr-May) reaching $2.7M monthly`;

function specFor(template: TemplateKind): string {
  return template === 'market' ? MARKET_SPEC : PROMISING_SPEC;
}

/**
 * Reformat arbitrary pasted content into the strict format the chosen report
 * parser expects, using OpenAI (reuses the existing OPENAI_API_KEY). The model
 * is told to preserve real data and never invent anything; unknown fields are
 * left blank. Returns the formatted text, or an error string.
 */
export async function convertToFormat(
  content: string,
  template: TemplateKind,
): Promise<ConvertResult> {
  // Prefer the key pasted in the UI (stored in app_meta), fall back to env.
  const key = getOpenAiKey();
  if (!key) {
    return {
      error:
        'Auto-formatting needs an OpenAI key. Add one in the launcher settings (or set OPENAI_API_KEY), or paste the content in the required format.',
    };
  }

  const model = process.env.OPENAI_MODEL || 'gpt-4o';
  const reportLabel = template === 'failure' ? 'failure' : template === 'market' ? 'market' : 'promising';

  const system =
    `You convert messy notes about mobile games into a strictly-formatted ${reportLabel} report.\n\n` +
    specFor(template) +
    `\n\nHARD RULES:\n` +
    `- Preserve ALL real data from the input. Do NOT invent games, publishers, versions, dates, or metrics.\n` +
    `- If a field is unknown, leave it blank (keep the label line, e.g. "AppMagic Link:") — never make one up.\n` +
    `- Keep the games and facts the user gave; only change the SHAPE to match the format.\n` +
    `- Output ONLY the formatted report text. No preamble, no explanations, no markdown fences.`;

  try {
    const res = await fetch(OPENAI_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        messages: [
          { role: 'system', content: system },
          {
            role: 'user',
            content: `Convert the following into the required ${reportLabel} report format:\n\n${content}`,
          },
        ],
      }),
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      return { error: `OpenAI request failed (${res.status}). ${detail.slice(0, 200)}` };
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    let text = data.choices?.[0]?.message?.content?.trim() ?? '';
    if (!text) return { error: 'OpenAI returned no content.' };

    // Strip accidental markdown fences if the model added them.
    text = text.replace(/^```[a-z]*\n?/i, '').replace(/\n?```$/i, '').trim();

    return { text };
  } catch (err) {
    return { error: `Auto-format failed: ${err instanceof Error ? err.message : String(err)}` };
  }
}
