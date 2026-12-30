const express = require('express');
const path = require('path');
const { normalize, expandAlias, scoreMatch } = require('./fuzzy');

const app = express();
const PORT = Number(process.env.PORT) || 3001;
const HOST = process.env.HOST || '0.0.0.0';

// A05: Hide Express fingerprint & trust first reverse proxy hop (Nginx/Caddy/Cloudflare/PaaS)
app.disable('x-powered-by');
app.set('trust proxy', 1);

// A05 & A03: Strict HTTP security headers & Content-Security-Policy
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  if (req.secure) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      "img-src 'self' https: data:",
      "connect-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      "frame-ancestors 'none'",
    ].join('; ')
  );
  next();
});

// A01: Restrict CORS to same-origin, localhost dev, or explicit ALLOWED_ORIGINS env list
const EXTRA_ORIGINS = String(process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

const ALLOWED_CORS_ORIGINS = new Set([
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  `http://localhost:${PORT}`,
  `http://127.0.0.1:${PORT}`,
  ...EXTRA_ORIGINS,
]);

app.use('/api', (req, res, next) => {
  const origin = req.headers.origin;
  if (origin) {
    const hostHeader = req.get('host');
    const sameOrigin = hostHeader ? origin === `${req.protocol}://${hostHeader}` : false;
    if (!sameOrigin && !ALLOWED_CORS_ORIGINS.has(origin)) {
      return res.status(403).json({ error: 'Origin not allowed' });
    }
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    if (req.method === 'OPTIONS') {
      return res.sendStatus(204);
    }
  }
  next();
});

app.use(express.json({ limit: '16kb' }));

// A04: Per-IP sliding-window rate limiter on API routes
const rateHits = new Map();
const RATE_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX = 90;

app.use('/api', (req, res, next) => {
  if (req.path === '/health') return next();
  const ip = req.ip || req.socket?.remoteAddress || 'unknown';
  const now = Date.now();
  const record = rateHits.get(ip);

  if (!record || now > record.resetAt) {
    if (rateHits.size >= 2000) rateHits.clear();
    rateHits.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return next();
  }

  record.count += 1;
  if (record.count > RATE_LIMIT_MAX) {
    res.setHeader('Retry-After', String(Math.ceil((record.resetAt - now) / 1000)));
    return res.status(429).json({ error: 'Too many requests' });
  }
  next();
});

// A04: Bounded in-memory TTL cache (prevents memory exhaustion DoS)
const cache = new Map();
const CACHE_TTL_MS = 1000 * 60 * 10;
const MAX_CACHE_ENTRIES = 500;

function getCached(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.value;
}

function setCached(key, value) {
  if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) cache.delete(oldestKey);
  }
  cache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
}

// A10: Strict outbound host allowlist + redirect verification (SSRF protection)
const ALLOWED_UPSTREAM_HOSTS = new Set([
  'store.steampowered.com',
  'catalog.gog.com',
  'www.cheapshark.com',
  'en.wikipedia.org',
  'www.protondb.com',
  'raw.githubusercontent.com',
]);

const MAX_RESPONSE_BYTES = 4 * 1024 * 1024; // 4 MB cap (supports AWACY games.json)

function isAllowedUpstream(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' && ALLOWED_UPSTREAM_HOSTS.has(parsed.hostname);
  } catch {
    return false;
  }
}

async function fetchJson(url, timeoutMs = 4500, redirectsLeft = 2) {
  if (!isAllowedUpstream(url)) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: 'manual',
      headers: {
        'User-Agent': 'OneGame/1.0',
        Accept: 'application/json',
      },
    });

    if (res.status >= 300 && res.status < 400 && redirectsLeft > 0) {
      const location = res.headers.get('location');
      if (!location) return null;
      const nextUrl = new URL(location, url).toString();
      if (!isAllowedUpstream(nextUrl)) return null;
      return fetchJson(nextUrl, timeoutMs, redirectsLeft - 1);
    }

    if (!res.ok) return null;
    const len = Number(res.headers.get('content-length') || 0);
    if (len > MAX_RESPONSE_BYTES) return null;

    const text = await res.text();
    if (text.length > MAX_RESPONSE_BYTES) return null;
    return JSON.parse(text);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// A03: Strip HTML tags, control chars, and entities
function cleanText(raw, maxLen = 1500) {
  return String(raw || '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&trade;/gi, '™')
    .replace(/&reg;/gi, '®')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

// A03: Validate external HTTPS URLs before returning to client
function safeHttpsUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl) return '';
  try {
    const u = new URL(rawUrl);
    return u.protocol === 'https:' ? u.toString() : '';
  } catch {
    return '';
  }
}

function validateStringParam(val, maxLen = 100) {
  if (typeof val !== 'string') return null;
  const cleaned = val.replace(/[\u0000-\u001F\u007F]/g, '').trim();
  if (!cleaned || cleaned.length > maxLen) return null;
  return cleaned;
}

// Live AreWeAntiCheatYet index (cached 6 hours)
let awacyIndex = null;
let awacyExpiresAt = 0;

async function lookupAntiCheat(title) {
  const key = normalize(title);
  if (!key) return null;

  if (!awacyIndex || Date.now() > awacyExpiresAt) {
    const list = await fetchJson(
      'https://raw.githubusercontent.com/AreWeAntiCheatYet/AreWeAntiCheatYet/HEAD/games.json',
      6000
    );
    if (Array.isArray(list)) {
      const map = new Map();
      for (const g of list) {
        if (!g?.name) continue;
        const k = normalize(g.name);
        if (k) {
          map.set(k, {
            name: Array.isArray(g.anticheats) && g.anticheats.length
              ? g.anticheats.map((a) => cleanText(a, 40)).join(', ')
              : 'Anti-Cheat',
            status: cleanText(g.status || 'Unknown', 24),
            note: `Reported by AreWeAntiCheatYet (${cleanText(g.status || 'Unknown', 24)} on Linux).`,
          });
        }
      }
      awacyIndex = map;
      awacyExpiresAt = Date.now() + 1000 * 60 * 60 * 6;
    }
  }

  return awacyIndex?.get(key) || null;
}

async function queryStorefronts(term) {
  const [steamData, gogData, csData] = await Promise.all([
    fetchJson(
      `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(term)}&l=english&cc=US&mature=1`
    ),
    fetchJson(
      `https://catalog.gog.com/v1/catalog?limit=10&query=like:${encodeURIComponent(term)}`
    ),
    fetchJson(
      `https://www.cheapshark.com/api/1.0/games?title=${encodeURIComponent(term)}&limit=12`
    ),
  ]);

  const results = [];

  const steamItems = (steamData?.items || []).slice(0, 20);
  steamItems.forEach((item, index) => {
    const idNum = Number(item?.id);
    if (!item?.name || !Number.isInteger(idNum) || idNum <= 0) return;
    results.push({
      id: String(idNum),
      appid: idNum,
      source: 'steam',
      title: cleanText(item.name, 160),
      popularity: 100 - index * 3,
      cover: `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${idNum}/header.jpg`,
    });
  });

  if (Array.isArray(csData)) {
    csData.forEach((item, index) => {
      if (!item?.external) return;
      const steamId = item.steamAppID ? Number(item.steamAppID) : null;
      const validSteamId = Number.isInteger(steamId) && steamId > 0 ? steamId : null;
      const csId = validateStringParam(String(item.gameID || ''), 30);
      if (!validSteamId && !csId) return;
      results.push({
        id: validSteamId ? String(validSteamId) : `cs:${csId}`,
        appid: validSteamId || `cs:${csId}`,
        source: validSteamId ? 'steam' : 'cheapshark',
        title: cleanText(item.external, 160),
        popularity: 70 - index * 3,
        cover: validSteamId
          ? `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${validSteamId}/header.jpg`
          : safeHttpsUrl(item.thumb),
      });
    });
  }

  (gogData?.products || []).forEach((p, index) => {
    const gogId = validateStringParam(String(p?.id || ''), 30);
    if (!p?.title || !gogId) return;
    const storeLink = typeof p.storeLink === 'string' && p.storeLink.startsWith('/') ? p.storeLink : '';
    results.push({
      id: `gog:${gogId}`,
      appid: `gog:${gogId}`,
      source: 'gog',
      title: cleanText(p.title, 160),
      popularity: 65 - index * 3,
      cover: safeHttpsUrl(p.coverHorizontal || p.coverVertical),
      storeUrl: storeLink
        ? `https://www.gog.com${storeLink}`
        : `https://www.gog.com/en/games?query=${encodeURIComponent(p.title)}`,
    });
  });

  return results;
}

async function suggestCorrection(rawQuery) {
  const fuzzyWords = normalize(rawQuery)
    .split(' ')
    .filter(Boolean)
    .slice(0, 8)
    .map((w) => (w.length >= 4 ? `${w}~2` : w))
    .join(' ');

  if (!fuzzyWords) return { suggested: null, wikiItems: [] };

  const wikiRes = await fetchJson(
    `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
      `${fuzzyWords} video game`
    )}&srinfo=suggestion&srlimit=8&format=json`,
    3500
  );

  const searchHits = wikiRes?.query?.search || [];
  let suggested = null;

  if (wikiRes?.query?.searchinfo?.suggestion) {
    suggested = cleanText(
      wikiRes.query.searchinfo.suggestion
        .replace(/\s*video\s*game\s*/gi, ' ')
        .replace(/~/g, ''),
      100
    );
  }

  const wikiItems = searchHits
    .filter(
      (w) =>
        w?.title &&
        !/\b(championship|tournament|esports|season|league of legends world|soundtrack|list of)\b/i.test(
          w.title
        )
    )
    .map((w) => {
      const cleanTitle = cleanText(
        w.title.replace(/\s*\(video game\)$/i, '').replace(/\s*\(\d{4} video game\)$/i, ''),
        160
      );
      return {
        id: `wiki:${encodeURIComponent(w.title)}`,
        appid: `wiki:${encodeURIComponent(w.title)}`,
        source: 'wiki',
        title: cleanTitle,
        wikiTitle: w.title,
        cover: '',
      };
    });

  if (!suggested && wikiItems.length > 0) {
    const scoredWiki = wikiItems
      .map((w) => ({ title: w.title, score: scoreMatch(rawQuery, w.title) }))
      .sort((a, b) => b.score - a.score);
    if (scoredWiki[0] && scoredWiki[0].score >= 42) {
      suggested = scoredWiki[0].title;
    }
  }

  return { suggested, wikiItems };
}

function dedupeAndRank(query, rawItems) {
  const byKey = new Map();

  for (const item of rawItems) {
    const key = normalize(item.title);
    if (!key) continue;
    const score = scoreMatch(query, item.title);
    const existing = byKey.get(key);

    const sourceRank = { steam: 4, gog: 3, cheapshark: 2, wiki: 1 };
    if (!existing) {
      byKey.set(key, { ...item, _score: score, _srcRank: sourceRank[item.source] || 0 });
    } else {
      const curRank = sourceRank[item.source] || 0;
      if (score > existing._score + 1 || (Math.abs(score - existing._score) <= 1 && curRank > existing._srcRank)) {
        byKey.set(key, { ...item, _score: Math.max(score, existing._score), _srcRank: curRank });
      }
    }
  }

  return Array.from(byKey.values())
    .sort((a, b) => {
      const tierA = a._score >= 85 ? 2 : a._score >= 55 ? 1 : 0;
      const tierB = b._score >= 85 ? 2 : b._score >= 55 ? 1 : 0;
      if (tierB !== tierA) return tierB - tierA;
      const popA = a.popularity ?? (a.source === 'steam' ? 80 : a.source === 'gog' ? 60 : a.source === 'cheapshark' ? 55 : 30);
      const popB = b.popularity ?? (b.source === 'steam' ? 80 : b.source === 'gog' ? 60 : b.source === 'cheapshark' ? 55 : 30);
      return popB - popA || b._score - a._score || b._srcRank - a._srcRank;
    })
    .map(({ _score, _srcRank, ...rest }) => ({ ...rest, score: Math.round(_score) }));
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'onegame-api' });
});

// Fuzzy universal live search with strict input validation
app.get('/api/search', async (req, res) => {
  if (req.query.q !== undefined && typeof req.query.q !== 'string') {
    return res.status(400).json({ error: 'Invalid query parameter' });
  }
  const rawQuery = typeof req.query.q === 'string' ? req.query.q.replace(/[\u0000-\u001F\u007F]/g, '').trim() : '';
  if (!rawQuery || rawQuery.length < 2) {
    return res.json({ items: [], correctedQuery: null });
  }
  if (rawQuery.length > 100) {
    return res.status(400).json({ error: 'Query too long (max 100 chars)' });
  }

  const cacheKey = `search:${normalize(rawQuery)}`;
  const cached = getCached(cacheKey);
  if (cached) return res.json(cached);

  const alias = expandAlias(rawQuery);
  const primaryTerm = alias || rawQuery;
  let correctedQuery = alias && normalize(alias) !== normalize(rawQuery) ? alias : null;

  const collected = await queryStorefronts(primaryTerm);
  let ranked = dedupeAndRank(rawQuery, collected);

  const topScore = ranked[0]?.score || 0;
  const needsFuzzyRecovery = ranked.length < 3 || topScore < 65;

  if (needsFuzzyRecovery) {
    const { suggested, wikiItems } = await suggestCorrection(primaryTerm);
    collected.push(...wikiItems);

    if (suggested && normalize(suggested) !== normalize(primaryTerm)) {
      const extra = await queryStorefronts(suggested);
      if (extra.length > 0) {
        collected.push(...extra);
        correctedQuery = suggested;
      }
    }

    const scoreAgainst = correctedQuery || rawQuery;
    ranked = dedupeAndRank(scoreAgainst, collected);
  }

  const hasStrongMatches = ranked.some((item) => item.score >= 78);
  const minScore = hasStrongMatches ? 60 : 50;
  const finalItems = ranked.filter((item) => item.score >= minScore).slice(0, 24);

  const payload = {
    items: finalItems,
    correctedQuery: correctedQuery && normalize(correctedQuery) !== normalize(rawQuery) ? correctedQuery : null,
  };
  setCached(cacheKey, payload);
  res.json(payload);
});

// Universal game details with input validation and safe URL output
app.get('/api/game/:id', async (req, res) => {
  const rawId = validateStringParam(req.params.id, 140);
  if (!rawId) {
    return res.status(400).json({ error: 'Invalid Game ID' });
  }

  const cacheKey = `game:${rawId}`;
  const cached = getCached(cacheKey);
  if (cached) return res.json(cached);

  if (rawId.startsWith('wiki:')) {
    let wikiTitle = '';
    try {
      wikiTitle = validateStringParam(decodeURIComponent(rawId.slice(5)), 120) || '';
    } catch {
      return res.status(400).json({ error: 'Invalid wiki identifier' });
    }
    if (!wikiTitle || wikiTitle.includes('/') || wikiTitle.includes('..')) {
      return res.status(400).json({ error: 'Invalid wiki title' });
    }

    const [summary, antiCheat] = await Promise.all([
      fetchJson(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(wikiTitle)}`),
      lookupAntiCheat(wikiTitle.replace(/\s*\(video game\)$/i, '')),
    ]);
    const cleanTitle = cleanText(
      (summary?.title || wikiTitle).replace(/\s*\(video game\)$/i, ''),
      160
    );
    const acMatch = antiCheat || (await lookupAntiCheat(cleanTitle));
    const isBlocked = acMatch && /^(denied|broken)$/i.test(acMatch.status);
    const result = {
      appid: rawId,
      title: cleanTitle,
      shortDescription: cleanText(summary?.extract, 1200) || 'PC / Multi-platform video game.',
      headerImage: safeHttpsUrl(summary?.originalimage?.source || summary?.thumbnail?.source),
      developers: [],
      publishers: [],
      releaseDate: 'See Wikipedia / PCGamingWiki',
      genres: ['PC Game'],
      metacritic: null,
      platforms: { windows: true, mac: false, linux: false },
      proton: { tier: isBlocked ? 'Borked' : 'Check ProtonDB', total: 0 },
      antiCheat: acMatch,
      externalLinks: {
        protondb: `https://www.protondb.com/search?q=${encodeURIComponent(cleanTitle)}`,
        hltb: `https://howlongtobeat.com/?q=${encodeURIComponent(cleanTitle)}`,
        awacy: `https://areweanticheatyet.com/?search=${encodeURIComponent(cleanTitle)}`,
        pcgamingwiki: `https://www.pcgamingwiki.com/w/index.php?search=${encodeURIComponent(cleanTitle)}`,
        lutris: `https://lutris.net/games?q=${encodeURIComponent(cleanTitle)}`,
      },
    };
    setCached(cacheKey, result);
    return res.json(result);
  }

  if (rawId.startsWith('gog:') || rawId.startsWith('cs:')) {
    if (!/^(gog|cs):[A-Za-z0-9_-]{1,32}$/.test(rawId)) {
      return res.status(400).json({ error: 'Invalid storefront Game ID' });
    }
    const rawTitleHint = typeof req.query.title === 'string' ? req.query.title : 'PC Game';
    const titleHint = cleanText(rawTitleHint, 120) || 'PC Game';
    const result = {
      appid: rawId,
      title: titleHint,
      shortDescription: 'Available on PC storefronts. Check HowLongToBeat and Linux compatibility trackers below.',
      headerImage: '',
      developers: [],
      publishers: [],
      releaseDate: 'PC Release',
      genres: ['PC Game'],
      metacritic: null,
      platforms: { windows: true, mac: false, linux: false },
      proton: { tier: 'Check ProtonDB', total: 0 },
      externalLinks: {
        protondb: `https://www.protondb.com/search?q=${encodeURIComponent(titleHint)}`,
        hltb: `https://howlongtobeat.com/?q=${encodeURIComponent(titleHint)}`,
        awacy: `https://areweanticheatyet.com/?search=${encodeURIComponent(titleHint)}`,
        pcgamingwiki: `https://www.pcgamingwiki.com/w/index.php?search=${encodeURIComponent(titleHint)}`,
        lutris: `https://lutris.net/games?q=${encodeURIComponent(titleHint)}`,
      },
    };
    setCached(cacheKey, result);
    return res.json(result);
  }

  if (!/^\d{1,10}$/.test(rawId)) {
    return res.status(400).json({ error: 'Invalid Game ID' });
  }
  const appid = Number(rawId);
  if (!Number.isInteger(appid) || appid <= 0) {
    return res.status(400).json({ error: 'Invalid Game ID' });
  }

  const [steamRes, protonRes] = await Promise.all([
    fetchJson(`https://store.steampowered.com/api/appdetails?appids=${appid}&l=english&cc=US`),
    fetchJson(`https://www.protondb.com/api/v1/reports/summaries/${appid}.json`),
  ]);

  const steamData = steamRes?.[String(appid)]?.success ? steamRes[String(appid)].data : null;
  if (!steamData) {
    return res.status(404).json({ error: 'Game not found on Steam' });
  }

  const isNativeLinux = Boolean(steamData.platforms?.linux);
  const protonTier = protonRes?.tier
    ? cleanText(protonRes.tier.charAt(0).toUpperCase() + protonRes.tier.slice(1), 24)
    : isNativeLinux
      ? 'Native'
      : 'Unrated';

  const drmNotice = cleanText(steamData.drm_notice, 200);
  const hasDenuvo = /denuvo/i.test(drmNotice);
  const gameTitle = cleanText(steamData.name, 160);
  const antiCheat = await lookupAntiCheat(gameTitle);

  const result = {
    appid,
    title: gameTitle,
    shortDescription: cleanText(steamData.short_description, 1200),
    headerImage: safeHttpsUrl(steamData.header_image),
    developers: (steamData.developers || []).slice(0, 5).map((d) => cleanText(d, 80)),
    publishers: (steamData.publishers || []).slice(0, 5).map((p) => cleanText(p, 80)),
    releaseDate: cleanText(steamData.release_date?.date || 'Unknown', 40),
    genres: (steamData.genres || []).slice(0, 6).map((g) => cleanText(g.description, 40)),
    metacritic: Number.isFinite(steamData.metacritic?.score) ? steamData.metacritic.score : null,
    platforms: {
      windows: Boolean(steamData.platforms?.windows),
      mac: Boolean(steamData.platforms?.mac),
      linux: isNativeLinux,
    },
    proton: {
      tier: protonTier,
      trendingTier: protonRes?.trendingTier ? cleanText(protonRes.trendingTier, 24) : null,
      confidence: protonRes?.confidence ? cleanText(protonRes.confidence, 24) : null,
      score: Number.isFinite(protonRes?.score) ? protonRes.score : null,
      total: Number.isInteger(protonRes?.total) ? protonRes.total : 0,
    },
    antiCheat,
    drm: {
      type: drmNotice || 'Steamworks (No Denuvo)',
      denuvo: hasDenuvo,
      note: hasDenuvo
        ? `Protected by ${drmNotice} (reported by Steam).`
        : drmNotice
          ? `Uses ${drmNotice}.`
          : 'No third-party DRM notice reported on Steam.',
    },
    externalLinks: {
      steam: `https://store.steampowered.com/app/${appid}`,
      protondb: `https://www.protondb.com/app/${appid}`,
      hltb: `https://howlongtobeat.com/?q=${encodeURIComponent(gameTitle)}`,
      awacy: `https://areweanticheatyet.com/?search=${encodeURIComponent(gameTitle)}`,
      pcgamingwiki: `https://www.pcgamingwiki.com/api/appid.php?appid=${appid}`,
      steamdb: `https://steamdb.info/app/${appid}/`,
      lutris: `https://lutris.net/games?q=${encodeURIComponent(gameTitle)}`,
    },
  };

  setCached(cacheKey, result);
  res.json(result);
});

// A01: Unknown /api/* endpoints return JSON 404 rather than falling through to index.html
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found' });
});

const distPath = path.join(__dirname, '..', 'dist');
app.use(
  '/assets',
  express.static(path.join(distPath, 'assets'), {
    dotfiles: 'deny',
    maxAge: '365d',
    immutable: true,
  })
);
app.use(
  express.static(distPath, {
    dotfiles: 'deny',
    setHeaders: (res, filePath) => {
      if (filePath.endsWith('.html')) {
        res.setHeader('Cache-Control', 'no-cache');
      }
    },
  })
);
app.get('/{*splat}', (_req, res, next) => {
  const indexFile = path.join(distPath, 'index.html');
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(indexFile, (err) => {
    if (err) next();
  });
});

// A02/A05: Global error handler without stack-trace exposure
app.use((_err, _req, res, _next) => {
  res.status(500).json({ error: 'Internal server error' });
});

if (require.main === module) {
  const server = app.listen(PORT, HOST, () => {
    console.log(`OneGame listening on http://${HOST}:${PORT}`);
  });

  function shutdown() {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 5000).unref();
  }
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

module.exports = app;
