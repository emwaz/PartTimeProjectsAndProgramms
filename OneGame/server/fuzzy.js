const ALIAS_MAP = {
  gta5: 'Grand Theft Auto V',
  'gta 5': 'Grand Theft Auto V',
  gtav: 'Grand Theft Auto V',
  gta4: 'Grand Theft Auto IV',
  'gta 4': 'Grand Theft Auto IV',
  rdr2: 'Red Dead Redemption 2',
  rdr: 'Red Dead Redemption',
  bg3: "Baldur's Gate 3",
  cs2: 'Counter-Strike 2',
  csgo: 'Counter-Strike 2',
  gow: 'God of War',
  pubg: 'PUBG: BATTLEGROUNDS',
  battleground: 'PUBG: BATTLEGROUNDS',
  battlegrounds: 'PUBG: BATTLEGROUNDS',
  lol: 'League of Legends',
  mc: 'Minecraft',
  hl2: 'Half-Life 2',
  hl: 'Half-Life',
  re4: 'Resident Evil 4',
  re2: 'Resident Evil 2',
  re8: 'Resident Evil Village',
  ds3: 'Dark Souls III',
  ds1: 'Dark Souls',
  er: 'Elden Ring',
  cp2077: 'Cyberpunk 2077',
  tw3: 'The Witcher 3',
  witcher3: 'The Witcher 3',
  hd2: 'Helldivers 2',
  hk: 'Hollow Knight',
  sv: 'Stardew Valley',
  cod: 'Call of Duty',
  bf4: 'Battlefield 4',
  bf1: 'Battlefield 1',
  botw: 'Breath of the Wild',
  totk: 'Tears of the Kingdom',
  mw3: 'Modern Warfare 3',
  mw2: 'Modern Warfare 2',
  got: 'Ghost of Tsushima',
  bmw: 'Black Myth: Wukong',
};

function normalize(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[™®©]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function compact(str) {
  return normalize(str).replace(/\s+/g, '');
}

function acronym(str) {
  return normalize(str)
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .join('');
}

function expandAlias(query) {
  const n = normalize(query);
  const c = compact(query);
  return ALIAS_MAP[n] || ALIAS_MAP[c] || null;
}

function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  const curr = new Array(b.length + 1);
  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return prev[b.length];
}

function diceCoefficient(a, b) {
  if (a.length < 2 || b.length < 2) return a === b ? 1 : 0;
  const map = new Map();
  for (let i = 0; i < a.length - 1; i++) {
    const bg = a.slice(i, i + 2);
    map.set(bg, (map.get(bg) || 0) + 1);
  }
  let hits = 0;
  for (let i = 0; i < b.length - 1; i++) {
    const bg = b.slice(i, i + 2);
    const count = map.get(bg) || 0;
    if (count > 0) {
      map.set(bg, count - 1);
      hits++;
    }
  }
  return (2 * hits) / (a.length - 1 + b.length - 1);
}

function subsequenceRatio(q, t) {
  if (!q || !t) return 0;
  let qi = 0;
  let consecutive = 0;
  let maxConsecutive = 0;
  for (let ti = 0; ti < t.length && qi < q.length; ti++) {
    if (t[ti] === q[qi]) {
      qi++;
      consecutive++;
      if (consecutive > maxConsecutive) maxConsecutive = consecutive;
    } else {
      consecutive = 0;
    }
  }
  if (qi < q.length) return 0;
  // Favor shorter targets and consecutive runs
  return 0.55 + 0.3 * (q.length / t.length) + 0.15 * (maxConsecutive / q.length);
}

function scoreMatch(rawQuery, rawTitle, extraTerms = []) {
  const alias = expandAlias(rawQuery);
  const queries = alias ? [rawQuery, alias] : [rawQuery];

  let best = 0;
  for (const qRaw of queries) {
    const q = normalize(qRaw);
    const qc = compact(qRaw);
    const t = normalize(rawTitle);
    const tc = compact(rawTitle);
    if (!q || !t) continue;

    let s = 0;

    if (t === q || tc === qc) {
      s = 120;
    } else if (t.startsWith(q) || tc.startsWith(qc)) {
      s = 100 - Math.min(18, (t.length - q.length) * 0.35);
    } else if (t.includes(q)) {
      s = 86 - Math.min(20, t.indexOf(q) * 0.4 + (t.length - q.length) * 0.12);
    } else if (tc.includes(qc) && qc.length >= 3) {
      s = 82 - Math.min(18, (tc.length - qc.length) * 0.15);
    } else if (acronym(rawTitle) === qc && qc.length >= 2) {
      s = 88;
    } else {
      // Token-level fuzzy match
      const qTokens = q.split(' ').filter(Boolean);
      const tTokens = t.split(' ').filter(Boolean);
      if (qTokens.length > 0 && tTokens.length > 0) {
        let tokenScore = 0;
        for (const qt of qTokens) {
          let maxT = 0;
          for (const tt of tTokens) {
            if (tt === qt) maxT = 1;
            else if (tt.startsWith(qt)) maxT = Math.max(maxT, 0.9);
            else if (tt.includes(qt) && qt.length >= 2) maxT = Math.max(maxT, 0.78);
            else {
              const dist = levenshtein(qt, tt);
              const maxLen = Math.max(qt.length, tt.length);
              const levSim = 1 - dist / maxLen;
              const dice = diceCoefficient(qt, tt);
              maxT = Math.max(maxT, Math.max(levSim, dice) * 0.85);
            }
          }
          tokenScore += maxT;
        }
        s = Math.max(s, (tokenScore / qTokens.length) * 78);
      }

      // Full-string dice & subsequence fallback
      const diceFull = diceCoefficient(qc, tc);
      if (diceFull > 0.35) s = Math.max(s, diceFull * 76);

      if (qc.length >= 3) {
        const sub = subsequenceRatio(qc, tc);
        if (sub > 0) s = Math.max(s, sub * 68);
      }

      // Full-string Levenshtein for single-word typos (e.g. "bdycam", "witcer")
      if (Math.abs(qc.length - tc.length) <= 4) {
        const dist = levenshtein(qc, tc);
        const sim = 1 - dist / Math.max(qc.length, tc.length);
        if (sim >= 0.55) s = Math.max(s, sim * 82);
      }
    }

    // Small bonus for matching extra terms (e.g. developer / genre)
    if (s < 55 && extraTerms.length > 0) {
      for (const extra of extraTerms) {
        const en = normalize(extra);
        if (!en) continue;
        if (en.includes(q)) s = Math.max(s, 54);
        else {
          const d = diceCoefficient(qc, compact(extra));
          if (d >= 0.5) s = Math.max(s, d * 50);
        }
      }
    }

    // Heavily penalize DLC, soundtracks, demo/playtest, bundles, and microtransaction packs unless searched
    if (
      /\b(soundtrack|ost|sfx|artbook|demo|playtest|dlc|wallpapers|season pass|expansion pass|starter pack|booster pack|coin pack|virtual currency)\b/i.test(
        rawTitle
      ) &&
      !/\b(soundtrack|ost|dlc|demo|playtest|artbook|bundle|pack)\b/i.test(rawQuery)
    ) {
      s -= 38;
    }

    if (s > best) best = s;
  }

  return best;
}

module.exports = { normalize, expandAlias, scoreMatch };
