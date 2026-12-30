import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X, CornerDownLeft, Loader2, TrendingUp } from 'lucide-react';
import { GAMES_CATALOG } from './data/games.js';
import { scoreMatch } from './utils/fuzzy.js';
import LuffyLogo from './components/LuffyLogo.jsx';
import GamePage from './components/GamePage.jsx';

function ResultThumb({ src }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="result-thumb">
        <LuffyLogo size={24} />
      </div>
    );
  }

  return (
    <div className="result-thumb">
      <img
        src={src}
        alt=""
        loading="lazy"
        onError={() => setFailed(true)}
      />
    </div>
  );
}

const RECENT_KEY = 'onegame_recent_v1';

function loadRecent() {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    const arr = JSON.parse(raw || '[]');
    return Array.isArray(arr) ? arr.slice(0, 4) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [query, setQuery] = useState('');
  const [selectedGame, setSelectedGame] = useState(null);
  const [liveState, setLiveState] = useState({ query: '', items: [], correctedQuery: null });
  const [searchingLive, setSearchingLive] = useState(false);
  const [apiOffline, setApiOffline] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [recentGames, setRecentGames] = useState(loadRecent);
  const searchRef = useRef(null);
  const rowRefs = useRef([]);

  // Sync URL hash (#/game/:id) for browser back/forward (popstate + hashchange)
  useEffect(() => {
    const syncFromUrl = () => {
      const match = window.location.hash.match(/^#\/game\/(.+)$/);
      if (match) {
        const rawId = decodeURIComponent(match[1]);
        const numId = Number(rawId);
        const found = Number.isInteger(numId)
          ? GAMES_CATALOG.find((g) => g.appid === numId)
          : null;
        setSelectedGame((prev) => {
          if (prev && String(prev.appid) === String(rawId)) return prev;
          return found || { appid: rawId };
        });
      } else {
        setSelectedGame((prev) => (prev === null ? prev : null));
      }
    };
    syncFromUrl();
    window.addEventListener('hashchange', syncFromUrl);
    window.addEventListener('popstate', syncFromUrl);
    return () => {
      window.removeEventListener('hashchange', syncFromUrl);
      window.removeEventListener('popstate', syncFromUrl);
    };
  }, []);

  // Auto-focus search bar when returning from a game page
  useEffect(() => {
    if (!selectedGame) {
      searchRef.current?.focus();
    }
  }, [selectedGame]);

  const openGame = (game) => {
    setSelectedGame(game);
    if (game?.appid && game?.title) {
      setRecentGames((prev) => {
        const next = [
          { appid: game.appid, title: game.title, source: game.source || 'steam' },
          ...prev.filter((item) => String(item.appid) !== String(game.appid)),
        ].slice(0, 4);
        try {
          localStorage.setItem(RECENT_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
    }
    const nextHash = `#/game/${encodeURIComponent(game.appid)}`;
    if (window.location.hash !== nextHash) {
      window.history.pushState(null, '', nextHash);
    }
  };

  const closeGame = () => {
    setSelectedGame(null);
    if (window.location.hash) {
      window.history.pushState(null, '', window.location.pathname + window.location.search);
    }
  };

  // Keyboard shortcuts: '/' or Cmd/Ctrl+K focuses search, Escape clears
  useEffect(() => {
    const onKeyDown = (e) => {
      if (
        (e.key === '/' && document.activeElement !== searchRef.current) ||
        ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')
      ) {
        e.preventDefault();
        if (selectedGame) closeGame();
        setTimeout(() => searchRef.current?.focus(), 0);
      } else if (e.key === 'Escape' && document.activeElement === searchRef.current && query) {
        setQuery('');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedGame, query]);

  // Debounced live fuzzy search (aborts immediately if user opens a game)
  useEffect(() => {
    const q = query.trim();
    if (selectedGame || q.length < 2) {
      setSearchingLive(false);
      if (q.length < 2) {
        setLiveState({ query: '', items: [], correctedQuery: null });
        setApiOffline(false);
      }
      return;
    }

    const controller = new AbortController();
    let cancelled = false;

    const timer = setTimeout(async () => {
      if (cancelled) return;
      setSearchingLive(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, {
          signal: controller.signal,
        });
        if (res.ok) {
          const data = await res.json();
          if (!cancelled) {
            setLiveState({
              query: q,
              items: data.items || [],
              correctedQuery: data.correctedQuery || null,
            });
            setApiOffline(false);
          }
        } else if (!cancelled) {
          setApiOffline(true);
        }
      } catch (err) {
        if (!cancelled && err?.name !== 'AbortError') {
          setApiOffline(true);
        }
      } finally {
        if (!cancelled) {
          setSearchingLive(false);
        }
      }
    }, 200);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
      setSearchingLive(false);
    };
  }, [query, selectedGame]);

  // Keep already-visible local matches pinned in place so live results never shift items under your cursor
  const mergedResults = useMemo(() => {
    const q = query.trim();
    if (!q) return [];

    const seenKeys = new Set();
    const localMatches = [];

    GAMES_CATALOG.forEach((g, idx) => {
      const s = scoreMatch(q, g.title, [g.developer, ...(g.genres || [])]);
      if (s >= 48) {
        const key = g.title.toLowerCase().replace(/[^a-z0-9]/g, '');
        seenKeys.add(key);
        const popularity = (g.metacritic || 75) + (g.surfTags?.includes('popular') ? 20 : 0) - idx * 0.2;
        localMatches.push({ ...g, source: g.source || 'steam', _score: s, popularity });
      }
    });

    const hasStrongLocal = localMatches.some((item) => item._score >= 78);
    const minLocalKeep = hasStrongLocal ? 58 : 48;
    const pinnedLocal = localMatches
      .filter((item) => item._score >= minLocalKeep)
      .sort((a, b) => {
        const tierA = a._score >= 85 ? 2 : a._score >= 60 ? 1 : 0;
        const tierB = b._score >= 85 ? 2 : b._score >= 60 ? 1 : 0;
        if (tierB !== tierA) return tierB - tierA;
        return (b.popularity || 0) - (a.popularity || 0) || b._score - a._score;
      });

    // Only merge live results that belong strictly to the exact current query
    const freshLive = liveState.query === q ? liveState.items : [];
    const extraLive = [];

    for (const item of freshLive) {
      const key = item.title.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);
      const s = item.score ?? scoreMatch(liveState.correctedQuery || q, item.title);
      extraLive.push({ ...item, _score: s, popularity: item.popularity ?? 50 });
    }

    const hasStrongLive = extraLive.some((item) => item._score >= 78) || hasStrongLocal;
    const minLiveKeep = hasStrongLive ? 58 : 48;
    const sortedLive = extraLive
      .filter((item) => item._score >= minLiveKeep)
      .sort((a, b) => {
        const tierA = a._score >= 85 ? 2 : a._score >= 60 ? 1 : 0;
        const tierB = b._score >= 85 ? 2 : b._score >= 60 ? 1 : 0;
        if (tierB !== tierA) return tierB - tierA;
        return (b.popularity || 0) - (a.popularity || 0) || b._score - a._score;
      });

    return [...pinnedLocal, ...sortedLive].slice(0, 24);
  }, [query, liveState]);

  const correctedQuery = liveState.query === query.trim() ? liveState.correctedQuery : null;

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    rowRefs.current = rowRefs.current.slice(0, mergedResults.length);
  }, [mergedResults.length]);

  useEffect(() => {
    const el = rowRefs.current[activeIndex];
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex]);

  const handleSearchKeyDown = (e) => {
    if (mergedResults.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % mergedResults.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => (i - 1 + mergedResults.length) % mergedResults.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = mergedResults[activeIndex] || mergedResults[0];
      if (target) openGame(target);
    }
  };

  const isHome = !selectedGame && !query.trim();

  return (
    <div className={isHome ? 'app-shell is-home' : 'app-shell'}>
      <header className={`topbar ${isHome ? 'topbar-hidden' : ''}`}>
        <div className="topbar-inner">
          <a
            href="#/"
            className="brand"
            onClick={(e) => {
              e.preventDefault();
              setQuery('');
              closeGame();
            }}
          >
            <LuffyLogo size={32} />
            <span className="brand-text">OneGame</span>
          </a>

          {!selectedGame && (
            <div className="topbar-hints">
              <span className="hint-item">
                <kbd className="keycap">↑</kbd>
                <kbd className="keycap">↓</kbd>
                Navigate
              </span>
              <span className="hint-item">
                <kbd className="keycap">↵</kbd>
                Open
              </span>
              <span className="hint-item">
                <kbd className="keycap">Esc</kbd>
                Clear
              </span>
            </div>
          )}
        </div>
      </header>

      {selectedGame ? (
        <main className="game-view-transition">
          <GamePage game={selectedGame} onBack={closeGame} />
        </main>
      ) : (
        <main className={`search-stage ${isHome ? 'stage-home' : 'stage-active'}`}>
          <div className={`home-brand ${isHome ? 'brand-visible' : 'brand-collapsed'}`}>
            <LuffyLogo size={64} />
            <h1 className="home-title">OneGame</h1>
          </div>

          <section className={`search-box-container ${isHome ? 'is-centered' : 'panel search-section'}`}>
            {!isHome && (
              <div className="section-header" style={{ marginBottom: 12 }}>
                <div className="section-title">
                  <Search size={13} /> Search Games
                </div>
                <span className="popular-pill">
                  <TrendingUp size={11} /> Most Popular
                </span>
              </div>
            )}
            <div className="search-wrap">
              <Search size={isHome ? 18 : 16} className="search-icon" />
              <input
                ref={searchRef}
                type="text"
                className={isHome ? 'search-input home-search-input' : 'search-input'}
                placeholder={isHome ? 'Search any game…' : 'Type any game name (fuzzy search)…'}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                autoFocus
              />
              {query ? (
                <button
                  className="search-clear"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setQuery('');
                    searchRef.current?.focus();
                  }}
                  aria-label="Clear search"
                >
                  <X size={14} />
                </button>
              ) : (
                <span className="search-kbd mono">/</span>
              )}
            </div>

            {isHome && recentGames.length > 0 && (
              <div className="recent-row" aria-label="Recent games">
                <span className="recent-label">Recent</span>
                {recentGames.map((item) => (
                  <button
                    key={String(item.appid)}
                    type="button"
                    className="recent-chip"
                    onClick={() => openGame(item)}
                  >
                    {item.title}
                  </button>
                ))}
              </div>
            )}
          </section>

          <div className={`results-shell ${isHome ? 'results-hidden' : 'results-visible'}`}>
            <div className="results-inner">
              {!isHome && (
                <>
                  <div className="results-meta">
                    <span className="results-status">
                      {correctedQuery ? (
                        <>
                          Showing popular matches for <strong>{correctedQuery}</strong>
                        </>
                      ) : (
                        <>
                          <strong>{mergedResults.length}</strong>{' '}
                          {mergedResults.length === 1 ? 'result' : 'results'}
                        </>
                      )}
                      {searchingLive && (
                        <span className="inline-loading">
                          <Loader2 size={12} className="spin" /> Updating
                        </span>
                      )}
                    </span>
                    {apiOffline && <span className="offline-note">Live search offline — run npm start</span>}
                  </div>

                  {mergedResults.length > 0 ? (
                    <ul className="results-list" role="listbox">
                      {mergedResults.map((item, idx) => {
                        const sourceLabel =
                          item.source === 'gog'
                            ? 'GOG'
                            : item.source === 'cheapshark'
                              ? 'PC Store'
                              : item.source === 'wiki'
                                ? 'PC'
                                : 'Steam';
                        return (
                          <li
                            key={`${item.source || 'game'}-${item.appid}`}
                            ref={(el) => {
                              rowRefs.current[idx] = el;
                            }}
                            className={`result-row ${idx === activeIndex ? 'active' : ''} ${idx < 3 ? 'rank-top' : ''}`}
                            onMouseMove={() => {
                              if (activeIndex !== idx) setActiveIndex(idx);
                            }}
                            onClick={() => openGame(item)}
                            role="option"
                            aria-selected={idx === activeIndex}
                          >
                            <span className="result-rank mono">
                              {String(idx + 1).padStart(2, '0')}
                            </span>

                            <ResultThumb src={item.cover} />

                            <div className="result-info">
                              <span className="result-title">{item.title}</span>
                              <span className="result-sub">
                                {item.developer ? (
                                  <span>
                                    {item.developer}
                                    {item.releaseYear ? ` · ${item.releaseYear}` : ''}
                                  </span>
                                ) : (
                                  <span className="source-tag">{sourceLabel}</span>
                                )}
                              </span>
                            </div>

                            <span className="result-enter">
                              <CornerDownLeft size={14} />
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  ) : !searchingLive ? (
                    <div className="empty-state">No matches found for "{query}".</div>
                  ) : null}
                </>
              )}
            </div>
          </div>
        </main>
      )}
    </div>
  );
}
