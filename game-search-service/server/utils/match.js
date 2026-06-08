function normalize(s) {
  return (s || '').toString().toLowerCase().replace(/[^a-z0-9]/g, '');
}

function bigrams(s) {
  if (s.length < 2) return new Map([[s, 1]]);
  const m = new Map();
  for (let i = 0; i < s.length - 1; i++) {
    const bg = s.slice(i, i + 2);
    m.set(bg, (m.get(bg) || 0) + 1);
  }
  return m;
}

function similarity(a, b) {
  const A = normalize(a);
  const B = normalize(b);
  if (!A || !B) return 0;
  if (A === B) return 1;

  const aB = bigrams(A);
  const bB = bigrams(B);
  let intersection = 0;
  for (const [k, v] of aB) {
    if (bB.has(k)) intersection += Math.min(v, bB.get(k));
  }
  let total = 0;
  for (const v of aB.values()) total += v;
  for (const v of bB.values()) total += v;
  return total > 0 ? (2 * intersection) / total : 0;
}

function pickBestCandidate(candidates, query, { isGame, getName }) {
  if (!Array.isArray(candidates) || candidates.length === 0) return null;

  const games = candidates.filter(isGame);
  if (games.length === 0) return null;
  if (games.length === 1) return games[0];

  let best = games[0];
  let bestScore = similarity(getName(games[0]), query);
  for (let i = 1; i < games.length; i++) {
    const score = similarity(getName(games[i]), query);
    if (score > bestScore) {
      bestScore = score;
      best = games[i];
    }
  }
  return best;
}

module.exports = { similarity, pickBestCandidate, normalize };
