// Add your websites here.
// "url" entries are plain clickable links (open the site directly).
// "buildUrl" entries build a search URL from the selected game's title.
// Example:
// { name: 'Example Site', buildUrl: (title) => `https://example.com/search?q=${encodeURIComponent(title)}` }

export const DECIDED_SITES = [
  { name: 'FreeMediaHeckYeah', url: 'https://fmhy.net/gaming', category: 'Discover More' },

  { name: 'AnkerGames', url: 'https://ankergames.net/' },
  { name: 'Firgirl', url: 'https://fitgirl-repacks.site/' },
  { name: 'SteamRip', url: 'https://steamrip.com/top-games/' },


  // --- Search-based entries (kept from before) ---
  {
    name: 'Steam (search)',
    buildUrl: (title) =>
      `https://store.steampowered.com/search/?term=${encodeURIComponent(title)}`,
  },
  {
    name: 'GOG (search)',
    buildUrl: (title) =>
      `https://www.gog.com/en/games?query=${encodeURIComponent(title)}`,
  },
  {
    name: 'IsThereAnyDeal',
    buildUrl: (title) =>
      `https://isthereanydeal.com/search/?q=${encodeURIComponent(title)}`,
  },
];
