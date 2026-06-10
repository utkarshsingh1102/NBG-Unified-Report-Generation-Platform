import { parseDocxText } from './parse-docx';
import { parseMarketDocxText } from './parse-market-docx';
import type { TemplateKind } from './types';

export type FormatCheck = { valid: boolean; reason?: string };

// Structural anchors that the parsers key off of.
const PROMISING_CATEGORY = /\(\s*\d+\s+GAMES?\b/i;          // "... (14 GAMES - 23%)"
const PROMISING_CATEGORY_NUM = /^\s*CATEGORY\s+\d+\s*:/im;  // "CATEGORY 1: ..."
const PROMISING_NUMBERED = /^\s*\d+\)\s+\S/m;               // "1) Title"
const HAS_PUBLISHER = /^\s*Publisher\s*:/im;

const MARKET_TREND = /^\s*Trend\s+\d+\s*:/im;
const MARKET_IAP = /^\s*IAPs?\s*:/im;
const MARKET_DOWNLOADS = /^\s*Downloads\s*:/im;

/**
 * Decide whether pasted content already matches the strict format the chosen
 * report parser expects. Reuses the real parsers as the source of truth so the
 * check never drifts from parsing behaviour.
 *
 * We deliberately lean toward "invalid" when the signal is weak: a false
 * "invalid" only triggers the (reviewable) auto-format step, whereas a false
 * "valid" would feed junk straight into the report.
 */
export function validateFormat(content: string, template: TemplateKind): FormatCheck {
  const text = (content ?? '').trim();
  if (!text) return { valid: false, reason: 'empty content' };

  if (template === 'market') {
    const hasAnchor =
      MARKET_TREND.test(text) || MARKET_IAP.test(text) || MARKET_DOWNLOADS.test(text);
    if (!hasAnchor) {
      return { valid: false, reason: 'no Trend/IAPs/Downloads structure found' };
    }
    let games: { publisher?: string; marketMetrics?: unknown }[] = [];
    try {
      games = parseMarketDocxText(text).games;
    } catch {
      return { valid: false, reason: 'market parser could not read the content' };
    }
    if (games.length < 1) return { valid: false, reason: 'no games parsed' };

    // Quality gate (mirrors the promising/failure "most games have a
    // Publisher" rule). The market parser is intentionally lenient — it treats
    // almost any line as a game title — so content that has IAPs/Downloads
    // lines but does NOT use the documented "<Game Name> by <Publisher>"
    // header (e.g. "Marble Sort - VOODOO") would otherwise slip through as
    // "valid" and skip the reformat step. The accepted format in
    // "overall trend report.md" REQUIRES the "by <Publisher>" header, so
    // require that most games actually parse a publisher from it; otherwise
    // treat the content as not-yet-formatted so it gets auto-reformatted to
    // the documented shape first.
    const withPublisher = games.filter((g) => (g.publisher ?? '').trim()).length;
    if (withPublisher < Math.ceil(games.length / 2)) {
      return {
        valid: false,
        reason: 'most games are missing the "<Game> by <Publisher>" header',
      };
    }
    return { valid: true };
  }

  // promising / failure share the same grammar
  const hasAnchor =
    PROMISING_CATEGORY.test(text) ||
    PROMISING_CATEGORY_NUM.test(text) ||
    PROMISING_NUMBERED.test(text);
  if (!hasAnchor) {
    return { valid: false, reason: 'no category / numbered-game structure found' };
  }
  if (!HAS_PUBLISHER.test(text)) {
    return { valid: false, reason: 'no "Publisher:" lines found' };
  }

  let games: { publisher?: string; title?: string }[] = [];
  try {
    games = parseDocxText(text).games;
  } catch {
    return { valid: false, reason: 'parser could not read the content' };
  }
  if (games.length < 1) return { valid: false, reason: 'no games parsed' };

  // Most games should carry a publisher — that's the field that anchors a game
  // block. If barely any do, the structure is probably off.
  const withPublisher = games.filter((g) => (g.publisher ?? '').trim()).length;
  if (withPublisher < Math.ceil(games.length / 2)) {
    return { valid: false, reason: 'most games are missing a Publisher field' };
  }

  return { valid: true };
}
