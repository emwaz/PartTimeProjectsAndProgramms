import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Clock,
  ExternalLink,
  Gamepad2,
  Cpu,
  Shield,
  Monitor,
  Lock,
  RefreshCw,
  Calendar,
  Building2,
  Terminal,
  ArrowUpRight,
  ChevronDown,
  Search,
  Copy,
  Check,
  Database,
  Wrench,
  Layers,
  Compass,
} from 'lucide-react';
import { DECIDED_SITES } from '../data/decidedSites.js';

export function getProtonBadgeClass(tier) {
  const t = (tier || '').toLowerCase();
  if (t === 'native') return 'badge-native';
  if (t === 'platinum') return 'badge-platinum';
  if (t === 'gold') return 'badge-gold';
  if (t === 'silver') return 'badge-silver';
  if (t === 'bronze') return 'badge-bronze';
  if (t === 'borked') return 'badge-borked';
  return 'badge-deck';
}

function getProtonDotClass(tier) {
  const t = (tier || '').toLowerCase();
  if (t === 'native' || t === 'platinum') return 'dot-mint';
  if (t === 'gold') return 'dot-amber';
  if (t === 'borked') return 'dot-crimson';
  return 'dot-slate';
}

function getAntiCheatDotClass(status) {
  const s = (status || '').toLowerCase();
  if (s === 'supported' || s === 'none' || s === 'running') return 'dot-mint';
  if (s === 'planned') return 'dot-amber';
  if (s === 'denied' || s === 'broken') return 'dot-crimson';
  return 'dot-slate';
}

function safeExternalUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl) return null;
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

function parseHours(val) {
  if (!val || typeof val !== 'string') return null;
  const match = val.match(/(\d+(?:\.\d+)?)\s*h/i);
  return match ? Number(match[1]) : null;
}

function copyTextSafe(text) {
  if (navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
  }
  fallbackCopy(text);
  return Promise.resolve();
}

function fallbackCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
  } finally {
    document.body.removeChild(ta);
  }
}

export default function GamePage({ game, onBack }) {
  const [liveData, setLiveData] = useState(null);
  const [loadingLive, setLoadingLive] = useState(false);
  const [liveError, setLiveError] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);
  const [decidedOpen, setDecidedOpen] = useState(false);
  const [copiedTitle, setCopiedTitle] = useState(false);
  const [coverFailed, setCoverFailed] = useState(false);

  const isSteamNumeric = /^\d+$/.test(String(game?.appid ?? ''));

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    setLiveData(null);
    setLiveError(false);
    setDecidedOpen(false);
    setCopiedTitle(false);
    setCoverFailed(false);
  }, [game?.appid]);

  useEffect(() => {
    if (!game?.appid) return;
    let active = true;
    setLoadingLive(true);
    setLiveError(false);

    fetch(`/api/game/${encodeURIComponent(game.appid)}?title=${encodeURIComponent(game.title || '')}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('API error'))))
      .then((data) => {
        if (active) setLiveData(data);
      })
      .catch(() => {
        if (active) setLiveError(true);
      })
      .finally(() => {
        if (active) setLoadingLive(false);
      });

    return () => {
      active = false;
    };
  }, [game?.appid, reloadTick]);

  const title = game?.title || liveData?.title || (game?.appid ? `App #${game.appid}` : 'Game');

  useEffect(() => {
    if (title) {
      document.title = `${title} — OneGame`;
    }
    return () => {
      document.title = 'OneGame';
    };
  }, [title]);

  if (!game) return null;

  const cover =
    game.cover ||
    liveData?.headerImage ||
    (isSteamNumeric
      ? `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${game.appid}/header.jpg`
      : '');
  const description = game.description || liveData?.shortDescription || null;
  const developer = game.developer || liveData?.developers?.join(', ') || 'Unknown Developer';
  const publisher = game.publisher || liveData?.publishers?.join(', ') || 'Unknown Publisher';
  const genres = game.genres?.length ? game.genres : liveData?.genres || [];
  const metacritic = game.metacritic ?? liveData?.metacritic;
  const releaseYear = game.releaseYear || liveData?.releaseDate || '';

  const protonTier =
    liveData?.proton?.tier ||
    game.compatibility?.protonTier ||
    (loadingLive && isSteamNumeric ? 'Checking…' : isSteamNumeric ? 'Unrated' : 'Check ProtonDB');
  const recommendedProton = game.compatibility?.recommendedProton || 'Proton Experimental';
  const steamDeck = game.compatibility?.steamDeck || 'Check ProtonDB';
  const antiCheat =
    game.compatibility?.antiCheat ||
    liveData?.antiCheat || {
      name: loadingLive ? 'Checking…' : 'None Listed',
      status: loadingLive ? 'Syncing' : 'No Anti-Cheat / Unknown',
      note: 'No anti-cheat restriction listed on AreWeAntiCheatYet.',
    };

  const hltb = game.hltb || {
    rush: 'See HLTB',
    main: 'See HLTB',
    mainPlus: 'See HLTB',
    completionist: 'See HLTB',
  };

  const drmInfo = game.drm || liveData?.drm || {
    type: loadingLive && isSteamNumeric ? 'Checking…' : 'Standard Storefront DRM',
    denuvo: false,
    drmFreeAvailable: false,
    preservationNote: 'Check PCGamingWiki for DRM & offline preservation notes.',
  };
  const drmDotClass = drmInfo.denuvo
    ? 'dot-crimson'
    : drmInfo.drmFreeAvailable
      ? 'dot-mint'
      : 'dot-slate';

  const hltbItems = [
    { key: 'rush', label: 'Rush / Speed', value: hltb.rush, barClass: 'hltb-bar-rush' },
    { key: 'main', label: 'Main Story', value: hltb.main, barClass: 'hltb-bar-main' },
    { key: 'plus', label: 'Main + Extras', value: hltb.mainPlus, barClass: 'hltb-bar-plus' },
    { key: 'full', label: '100% Grind', value: hltb.completionist, barClass: 'hltb-bar-full' },
  ];
  const numericHours = hltbItems.map((item) => parseHours(item.value)).filter((n) => n !== null);
  const maxHours = numericHours.length ? Math.max(...numericHours) : 0;

  const externalLinks = liveData?.externalLinks || {
    protondb: isSteamNumeric
      ? `https://www.protondb.com/app/${game.appid}`
      : `https://www.protondb.com/search?q=${encodeURIComponent(title)}`,
    hltb: `https://howlongtobeat.com/?q=${encodeURIComponent(title)}`,
    awacy: `https://areweanticheatyet.com/?search=${encodeURIComponent(title)}`,
    pcgamingwiki: isSteamNumeric
      ? `https://www.pcgamingwiki.com/api/appid.php?appid=${game.appid}`
      : `https://www.pcgamingwiki.com/w/index.php?search=${encodeURIComponent(title)}`,
    steamdb: isSteamNumeric ? `https://steamdb.info/app/${game.appid}/` : null,
    lutris: `https://lutris.net/games?q=${encodeURIComponent(title)}`,
  };

  const handleCopyTitle = () => {
    if (!title) return;
    copyTextSafe(title).then(() => {
      setCopiedTitle(true);
      setTimeout(() => setCopiedTitle(false), 1600);
    });
  };

  const trackers = [
    { name: 'ProtonDB', desc: 'Linux compatibility reports', href: externalLinks.protondb, icon: Terminal },
    { name: 'HowLongToBeat', desc: 'Playtime estimates', href: externalLinks.hltb, icon: Clock },
    { name: 'AreWeAntiCheatYet', desc: 'Anti-cheat Linux status', href: externalLinks.awacy, icon: Shield },
    { name: 'PCGamingWiki', desc: 'DRM, fixes & specs', href: externalLinks.pcgamingwiki, icon: Wrench },
    { name: 'Lutris', desc: 'Linux runners & scripts', href: externalLinks.lutris, icon: Layers },
    externalLinks.steamdb
      ? { name: 'SteamDB', desc: 'App history & metadata', href: externalLinks.steamdb, icon: Database }
      : null,
  ].filter(Boolean);

  const groupedDecidedSites = Object.entries(
    DECIDED_SITES.reduce((acc, site) => {
      const cat =
        site.category ||
        (site.buildUrl ? 'Official Store Search' : site.url ? 'Direct Sites' : 'Unconfigured');
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(site);
      return acc;
    }, {})
  );

  return (
    <div className="game-page">
      <div className="page-nav-wrap">
        <div className="page-nav-bar">
          <button type="button" className="back-btn" onClick={onBack}>
            <ArrowLeft size={15} /> Back to Search
          </button>

          <div className="nav-actions">
            {loadingLive && (
              <span className="sync-pill">
                <span className="sync-dot" /> Syncing live data
              </span>
            )}
            {liveError && !game.hltb && (
              <button type="button" className="back-btn" onClick={() => setReloadTick((t) => t + 1)}>
                <RefreshCw size={14} /> Retry
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Seamless Wide Showcase Banner: Artwork blends top, bottom & right into page canvas */}
      <section className={`showcase-banner ${!cover || coverFailed ? 'showcase-no-media' : ''}`}>
        {cover && !coverFailed && (
          <div className="showcase-media">
            <img
              src={cover}
              alt={title}
              onError={() => setCoverFailed(true)}
            />
            <div className="showcase-blend" />
          </div>
        )}

        <div className="showcase-content">
          <div className="showcase-info">
            {/* Highlighted Platforms (Linux First, Then Steam Deck, Then Windows) */}
            <div className="platform-highlight-row">
              <span className={`platform-chip ${getProtonBadgeClass(protonTier)}`}>
                <Terminal size={13} /> Linux · {protonTier}
              </span>
              <span className="platform-chip platform-chip-deck">
                <Gamepad2 size={13} /> Deck · {steamDeck}
              </span>
              <span className="platform-chip platform-chip-win">
                <Monitor size={13} /> Windows · Supported
              </span>
              {metacritic && <span className="metacritic mono">{metacritic} MC</span>}
            </div>

            <div className="showcase-title-row">
              <h1 className="showcase-title">{title}</h1>
              <button
                type="button"
                className={`title-copy-btn ${copiedTitle ? 'is-copied' : ''}`}
                onClick={handleCopyTitle}
                title="Copy game title"
                aria-label="Copy game title"
              >
                {copiedTitle ? <Check size={13} /> : <Copy size={13} />}
                <span>{copiedTitle ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            <div className="meta-row">
              <span className="meta-item">
                <Building2 size={13} className="meta-icon" />
                <span className="meta-label">Dev</span> {developer}
              </span>
              <span className="meta-sep" aria-hidden="true">·</span>
              <span className="meta-item">
                <span className="meta-label">Pub</span> {publisher}
              </span>
              {releaseYear && (
                <>
                  <span className="meta-sep" aria-hidden="true">·</span>
                  <span className="meta-item">
                    <Calendar size={13} className="meta-icon" />
                    {releaseYear}
                  </span>
                </>
              )}
            </div>

            {genres.length > 0 && (
              <div className="game-header-badges">
                {genres.slice(0, 5).map((g) => (
                  <span key={g} className="badge badge-genre">
                    {g}
                  </span>
                ))}
              </div>
            )}

            {description ? (
              <p className="showcase-description">{description}</p>
            ) : loadingLive ? (
              <div className="skeleton-stack" aria-label="Loading overview">
                <div className="skeleton-line" style={{ width: '92%' }} />
                <div className="skeleton-line" style={{ width: '74%' }} />
              </div>
            ) : (
              <p className="showcase-description">No overview available for this title.</p>
            )}
          </div>
        </div>
      </section>

      {/* Details Below the Wide Showcase */}
      <div className="container game-details-body">
        <div className="page-sections">
          {/* HowLongToBeat */}
          <section className="panel">
            <div className="section-header">
              <div className="section-title">
                <Clock size={14} /> HowLongToBeat
              </div>
              {externalLinks.hltb && safeExternalUrl(externalLinks.hltb) && (
                <a
                  href={safeExternalUrl(externalLinks.hltb)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="section-link"
                >
                  Full breakdown <ExternalLink size={11} />
                </a>
              )}
            </div>
            <div className="hltb-grid">
              {hltbItems.map((item) => {
                const hrs = parseHours(item.value);
                const pct = hrs !== null && maxHours > 0 ? Math.max(12, Math.round((hrs / maxHours) * 100)) : 0;
                return (
                  <div key={item.key} className="hltb-box">
                    <div className="hltb-box-label">{item.label}</div>
                    <div className={`hltb-box-val ${hrs === null && item.value === 'See HLTB' ? 'is-link mono' : ''}`}>
                      {item.value}
                    </div>
                    {pct > 0 && (
                      <div className="hltb-bar-track">
                        <div className={`hltb-bar-fill ${item.barClass}`} style={{ width: `${pct}%` }} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Platform & Linux Compatibility (Linux First, Then Windows) */}
          <section className="panel">
            <div className="section-header">
              <div className="section-title">
                <Cpu size={14} /> Compatibility &amp; DRM Watch
              </div>
            </div>
            <div className="compat-grid">
              <div className="info-box info-box-featured">
                <div className="info-box-head">
                  <Terminal size={14} /> Linux / ProtonDB
                </div>
                <div className="info-box-val">
                  {protonTier}
                  {liveData?.proton?.total ? ` · ${liveData.proton.total} reports` : ''}
                </div>
                <div className="info-box-note">
                  Recommended: {recommendedProton} · Steam Deck: {steamDeck}
                </div>
              </div>

              <div className="info-box">
                <div className="info-box-head">
                  <Shield size={14} /> AreWeAntiCheatYet
                </div>
                <div className="info-box-val">
                  {antiCheat.name} — {antiCheat.status}
                </div>
                <div className="info-box-note">{antiCheat.note}</div>
              </div>

              <div className="info-box">
                <div className="info-box-head">
                  <Monitor size={14} /> Windows
                </div>
                <div className="info-box-val win-supported">Supported (Native PC)</div>
                <div className="info-box-note">Runs natively on Windows 10/11.</div>
              </div>

              <div className="info-box">
                <div className="info-box-head">
                  <Lock size={14} /> DRM &amp; Protection Watch
                </div>
                <div className="info-box-val">{drmInfo.type}</div>
                <div className="info-box-note">
                  {drmInfo.preservationNote || drmInfo.note || 'Check PCGamingWiki for DRM & offline preservation notes.'}
                </div>
              </div>
            </div>
          </section>

          {/* External Databases & Trackers */}
          <section className="panel">
            <div className="section-header">
              <div className="section-title">
                <Compass size={14} /> External Databases &amp; Trackers
              </div>
            </div>
            <div className="tracker-grid">
              {trackers.map((t) => {
                const safeHref = safeExternalUrl(t.href);
                if (!safeHref) return null;
                return (
                  <a
                    key={t.name}
                    className="tracker-tile"
                    href={safeHref}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <div>
                      <span className="tracker-tile-name">{t.name}</span>
                      <span className="tracker-tile-desc">{t.desc}</span>
                    </div>
                    <ArrowUpRight size={15} className="tracker-tile-arrow" />
                  </a>
                );
              })}
            </div>
          </section>

          {/* "You've Decided?" Expandable Section */}
          <section className="panel decided-panel">
            <div className="decided-header">
              <div>
                <div className="decided-heading">You&apos;ve Decided?</div>
                <p className="decided-sub">
                  Open <strong className="decided-game-strong">{title}</strong> across your configured sites.
                </p>
              </div>

              <button
                type="button"
                className={`decided-btn ${decidedOpen ? 'open' : ''}`}
                onClick={() => setDecidedOpen((v) => !v)}
                aria-expanded={decidedOpen}
              >
                Click Here
                <ChevronDown size={15} className="decided-chevron" />
              </button>
            </div>

            <div className={`decided-collapse ${decidedOpen ? 'is-open' : ''}`}>
              <div className="decided-collapse-inner">
                <div className="decided-box">
                  <div className="decided-query-bar">
                    <span className="decided-query-label">Game Title</span>
                    <div className="decided-query-right">
                      <span className="decided-query-title mono">{title}</span>
                      <button
                        type="button"
                        className={`title-copy-btn ${copiedTitle ? 'is-copied' : ''}`}
                        onClick={handleCopyTitle}
                        title="Copy game title"
                      >
                        {copiedTitle ? <Check size={13} /> : <Copy size={13} />}
                        <span>{copiedTitle ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="decided-categories">
                    {groupedDecidedSites.map(([categoryName, sites]) => (
                      <div key={categoryName} className="decided-category-group">
                        <div className="decided-category-label">{categoryName}</div>
                        <div className="decided-sites-grid">
                          {sites.map((site) => {
                            const href = safeExternalUrl(site.buildUrl ? site.buildUrl(title) : site.url);
                            if (!href) {
                              return (
                                <div key={site.name} className="decided-slot-skeleton">
                                  <span className="decided-slot-name">{site.name}</span>
                                  <span className="decided-slot-hint">Ready to embed URL</span>
                                </div>
                              );
                            }
                            return (
                              <a
                                key={site.name}
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="tracker-tile"
                              >
                                <div>
                                  <span className="tracker-tile-name">{site.name}</span>
                                  <span className="tracker-tile-desc">
                                    {site.buildUrl ? `Search “${title}”` : 'Open site'}
                                  </span>
                                </div>
                                <ArrowUpRight size={15} className="tracker-tile-arrow" />
                              </a>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
