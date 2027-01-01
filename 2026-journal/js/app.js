import { BAD_HABITS, JOURNAL_CHAPTERS, TRIP_MEDIA_1, CAT_QUESTS } from './data.js';
import { createAmbientEngine, HORSE_SVG, CAMEL_SVG, renderChapterVisual } from './visuals.js';

const ambient = createAmbientEngine(document.getElementById('ambient-canvas'));

const state = {
  realm: 'santiniketan',
  mount: 'horse',
  soundOn: true,
  clearedHabits: new Set(),
  metCats: new Set(),
  petCounts: {},
  tripFilter: 'All',
  filteredMedia: [...TRIP_MEDIA_1],
  lightboxIndex: 0
};

// Gentle Web Audio chimes
const Chime = (() => {
  let ctx = null;
  function play(freq, dur = 0.16, type = 'sine', vol = 0.08, slide = null) {
    if (!state.soundOn) return;
    try {
      if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slide) osc.frequency.exponentialRampToValueAtTime(slide, ctx.currentTime + dur);
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch (_) {}
  }
  return {
    pop: () => play(520, 0.14, 'triangle', 0.09, 860),
    clear: () => {
      play(440, 0.18, 'sine', 0.09, 660);
      setTimeout(() => play(660, 0.28, 'triangle', 0.08, 990), 90);
    },
    pet: () => {
      play(580, 0.13, 'sine', 0.08, 760);
      setTimeout(() => play(740, 0.18, 'sine', 0.07, 560), 110);
    },
    swap: () => play(360, 0.18, 'triangle', 0.07, 540),
    unseal: () => {
      play(392, 0.35, 'sine', 0.09);
      setTimeout(() => play(494, 0.38, 'sine', 0.08), 110);
      setTimeout(() => play(587, 0.45, 'triangle', 0.09), 220);
      setTimeout(() => play(784, 0.55, 'sine', 0.09), 340);
    }
  };
})();

// DOM Refs
const chaptersContainer = document.getElementById('chapters-container');
const catsGrid = document.getElementById('cats-grid');
const chapterRail = document.getElementById('chapter-rail');
const drawer = document.getElementById('contents-drawer');
const drawerScrim = document.getElementById('drawer-scrim');
const drawerLinks = document.getElementById('drawer-links');
const heroCompanion = document.getElementById('hero-companion');
const mountEmoji = document.getElementById('mount-emoji');
const mountLabel = document.getElementById('mount-label');
const dockRunner = document.getElementById('dock-runner');
const dockFill = document.getElementById('dock-fill');
const dockPct = document.getElementById('dock-pct');
const dockRealmLabel = document.getElementById('dock-realm-label');
const dockChapterLabel = document.getElementById('dock-chapter-label');
const topProgressFill = document.getElementById('top-progress-fill');
const habitsClearedCount = document.getElementById('habits-cleared-count');
const catsFoundCount = document.getElementById('cats-found-count');
const catBannerProgress = document.getElementById('cat-banner-progress');
const toastEl = document.getElementById('toast');
const switchBtns = document.querySelectorAll('.switch-btn');

// Cat Modal Refs
const catModal = document.getElementById('cat-modal');
const catCard = document.getElementById('cat-card');
const catThemeRain = document.getElementById('cat-theme-rain');
const catViewfinder = document.getElementById('cat-viewfinder');
const catPhoto = document.getElementById('cat-photo');
const catThumbStrip = document.getElementById('cat-thumb-strip');
const catHeartsLayer = document.getElementById('cat-hearts-layer');
const catThemeTag = document.getElementById('cat-theme-tag');
const catName = document.getElementById('cat-name');
const catStory = document.getElementById('cat-story');
const catFunFact = document.getElementById('cat-fun-fact');
const catDeco = document.getElementById('cat-deco');
const petCountEl = document.getElementById('pet-count');

// Lightbox Refs
const lightbox = document.getElementById('lightbox');
const lightboxContent = document.getElementById('lightbox-content');
const lightboxCaption = document.getElementById('lightbox-caption');
const lightboxCounter = document.getElementById('lightbox-counter');

let activeCat = null;

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toastEl.classList.add('hidden'), 2800);
}

function setRealm(realm, scrollToStart = false) {
  if (state.realm !== realm) {
    state.realm = realm;
    document.body.classList.remove('realm-santiniketan', 'realm-alexandria');
    document.body.classList.add(`realm-${realm}`);
    ambient.setMode(realm);
    switchBtns.forEach((btn) => btn.classList.toggle('active', btn.dataset.realm === realm));
    dockRealmLabel.textContent =
      realm === 'santiniketan' ? 'Jan–Jun · Santiniketan' : 'Jul–Dec · Alexandria & Pyramids';
  }
  if (scrollToStart) {
    const id = realm === 'santiniketan' ? 'chapter-0' : 'chapter-4';
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setMount(realm === 'santiniketan' ? 'horse' : 'camel', true);
  }
}

function setMount(mount, silent = false) {
  state.mount = mount;
  const isHorse = mount === 'horse';
  mountEmoji.textContent = isHorse ? '🐎' : '🐪';
  mountLabel.textContent = isHorse ? 'Black Horse' : 'Egyptian Camel';
  dockRunner.textContent = isHorse ? '🐎' : '🐪';
  heroCompanion.innerHTML = isHorse ? HORSE_SVG : CAMEL_SVG;
  if (!silent) {
    Chime.swap();
    showToast(isHorse ? '🐎 Companion switched: Black Horse' : '🐪 Companion switched: Egyptian Camel');
    ambient.burst(window.innerWidth * 0.72, 60, isHorse ? ['#4ade80', '#fde68a'] : ['#38bdf8', '#fbbf24'], 18);
  }
}

function countUniqueHabitsCleared() {
  const unique = new Set();
  state.clearedHabits.forEach((chId) => {
    const key = JOURNAL_CHAPTERS[chId]?.habitKey;
    if (key) unique.add(key);
  });
  return unique.size;
}

function updateHabitCounter() {
  const uniqueCount = countUniqueHabitsCleared();
  habitsClearedCount.textContent = `${uniqueCount}/4`;
}

// Render Chapters + Full-Width (1) Media Mosaic
function renderChapters() {
  chaptersContainer.innerHTML = '';

  JOURNAL_CHAPTERS.forEach((ch, idx) => {
    if (idx === 0) {
      const div = document.createElement('div');
      div.className = 'season-divider reveal';
      div.innerHTML = `
        <div>
          <span class="section-kicker">Part I · Black Horse · Greenery &amp; Sunset</span>
          <h2>January – June · Santiniketan</h2>
        </div>
        <p>Late nights, books at 9 PM, University exams, Freshers meat feasts, and cycling out into endless green paddy fields and red Khoai trails.</p>
      `;
      chaptersContainer.appendChild(div);
    }

    if (idx === 4) {
      const div = document.createElement('div');
      div.className = 'season-divider alex-divider reveal';
      div.innerHTML = `
        <div>
          <span class="section-kicker">Part II · Egyptian Camel · Sea &amp; Pyramids</span>
          <h2>July – December · Alexandria</h2>
        </div>
        <p>First gaming laptop &amp; 1TB upgrade, sorted banned nasheeds, Arabic lessons, Swan’s Grave, meeting you, cybersecurity, and plans for 2027.</p>
      `;
      chaptersContainer.appendChild(div);
    }

    const article = document.createElement('article');
    article.id = `chapter-${ch.id}`;
    article.dataset.realm = ch.realm;
    article.dataset.label = ch.shortTitle;

    const flipClass = !ch.hasTripMedia && idx % 2 === 1 ? 'flip' : '';
    const alexClass = ch.realm === 'alexandria' ? 'alex-spread' : '';
    const mediaClass = ch.hasTripMedia ? 'full-media-spread' : '';
    article.className = `chapter-spread ${flipClass} ${alexClass} ${mediaClass} reveal`;

    const habit = ch.habitKey ? BAD_HABITS[ch.habitKey] : null;
    const habitHtml = habit
      ? `
      <div class="habit-arena" id="habit-arena-${ch.id}">
        <div class="habit-head">
          <span class="habit-title">${habit.icon} Bad Habit: ${habit.name} — Pop all 3 to clear!</span>
          <span class="habit-sub">${habit.subtitle}</span>
        </div>
        <div class="habit-orbs">
          ${habit.orbs
            .map(
              (label) =>
                `<button class="habit-orb" style="--orb-color:${habit.color}" data-ch="${ch.id}">✕ ${label}</button>`
            )
            .join('')}
        </div>
      </div>`
      : '';

    if (ch.hasTripMedia) {
      article.innerHTML = `
        <div class="chapter-story-col">
          <div class="trip-showcase-head">
            <div>
              <div class="chapter-meta-row">
                <span class="chapter-num">0${ch.id + 1}</span>
                <span class="chapter-badge">${ch.badge} · ${ch.month}</span>
              </div>
              <h2>${ch.title}</h2>
              <p class="pull-quote">${ch.pullQuote}</p>
              <p class="chapter-body">${ch.text}</p>
            </div>
            <div class="trip-filters" id="trip-filters">
              ${['All', 'Photos', 'Videos', 'Sunset', 'Paddy', 'Khoai']
                .map((f) => `<button class="filter-chip ${f === 'All' ? 'active' : ''}" data-filter="${f}">${f}</button>`)
                .join('')}
            </div>
          </div>
          ${habitHtml}
        </div>
        <div class="trip-mosaic" id="trip-mosaic"></div>
      `;
    } else {
      article.innerHTML = `
        <div class="chapter-story-col">
          <div class="chapter-meta-row">
            <span class="chapter-num">0${ch.id + 1}</span>
            <span class="chapter-badge">${ch.badge} · ${ch.month}</span>
          </div>
          <h2>${ch.title}</h2>
          <p class="pull-quote">${ch.pullQuote}</p>
          <p class="chapter-body">${ch.text}</p>
          <div class="margin-note">✎ ${ch.marginNote}</div>
          ${habitHtml}
        </div>
        <div class="chapter-visual-col">
          ${renderChapterVisual(ch.visualType)}
        </div>
      `;
    }

    chaptersContainer.appendChild(article);
  });

  bindHabitOrbs();
  renderTripMosaic('All');
  bindTripFilters();
}

function bindHabitOrbs() {
  document.querySelectorAll('.habit-orb').forEach((orb) => {
    orb.addEventListener('click', (e) => {
      const chId = Number(orb.dataset.ch);
      const habit = BAD_HABITS[JOURNAL_CHAPTERS[chId].habitKey];
      const rect = orb.getBoundingClientRect();
      orb.classList.add('popped');
      Chime.pop();
      ambient.burst(rect.left + rect.width / 2, rect.top + rect.height / 2, [habit.color, '#fde68a', '#ffffff'], 20);

      const arena = document.getElementById(`habit-arena-${chId}`);
      const remaining = arena.querySelectorAll('.habit-orb:not(.popped)').length;
      if (remaining === 0) {
        state.clearedHabits.add(chId);
        // Also mark any sister chapter with same habit cleared when checking unique count
        arena.classList.add('cleared');
        arena.querySelector('.habit-title').textContent = `✅ ${habit.clearMsg}`;
        arena.querySelector('.habit-sub').textContent = '';
        Chime.clear();
        updateHabitCounter();
        const unique = countUniqueHabitsCleared();
        if (unique === 4) {
          showToast('🎉 All 4 Bad Habits Cleared! Golden lanterns launched!');
          ambient.fireworks(5);
        } else {
          showToast(`✨ Cleared "${habit.name}" (${unique}/4 unique habits)`);
        }
      }
      e.stopPropagation();
    });
  });
}

function renderTripMosaic(filter) {
  const mosaic = document.getElementById('trip-mosaic');
  if (!mosaic) return;
  state.tripFilter = filter;
  state.filteredMedia = TRIP_MEDIA_1.filter((item) => {
    if (filter === 'All') return true;
    if (filter === 'Photos') return item.type === 'image';
    if (filter === 'Videos') return item.type === 'video';
    return item.tag === filter;
  });

  mosaic.innerHTML = '';
  state.filteredMedia.forEach((item, idx) => {
    const card = document.createElement('div');
    const isWide = filter === 'All' && (idx === 0 || idx === 3 || idx === 8);
    card.className = `trip-card ${isWide ? 'wide' : ''}`;
    card.innerHTML =
      item.type === 'image'
        ? `<span class="media-badge">📷 ${item.tag}</span>
           <img src="${item.src}" alt="${item.caption}" loading="lazy" />
           <div class="trip-overlay"><span>${item.caption}</span><strong>↗</strong></div>`
        : `<span class="media-badge">🎬 ${item.tag}</span>
           <video src="${item.src}" muted loop playsinline preload="metadata"></video>
           <div class="trip-overlay"><span>${item.caption}</span><strong>▶</strong></div>`;

    if (item.type === 'video') {
      const vid = card.querySelector('video');
      card.addEventListener('mouseenter', () => vid.play().catch(() => {}));
      card.addEventListener('mouseleave', () => {
        vid.pause();
        vid.currentTime = 0;
      });
    }

    card.addEventListener('click', () => openLightbox(idx));
    mosaic.appendChild(card);
  });
}

function bindTripFilters() {
  document.querySelectorAll('#trip-filters .filter-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#trip-filters .filter-chip').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      renderTripMosaic(btn.dataset.filter);
    });
  });
}

// Render 4-Column Full-Width Cat Showcase (2)
function renderCats() {
  catsGrid.innerHTML = '';
  CAT_QUESTS.forEach((cq) => {
    const btn = document.createElement('button');
    btn.id = `tile-${cq.id}`;
    btn.className = `cat-card-tile ${state.metCats.has(cq.id) ? 'seen' : ''}`;
    const hoverImg = cq.photos[1] || cq.photos[0];
    btn.innerHTML = `
      <div class="cat-tile-img">
        <span class="cat-seen-pill">${state.metCats.has(cq.id) ? '✓ Met' : 'Tap to meet'}</span>
        <img src="${cq.photos[0]}" alt="${cq.name}" loading="lazy" />
        <img class="hover-photo" src="${hoverImg}" alt="${cq.name} alternate view" loading="lazy" />
      </div>
      <div class="cat-tile-footer">
        <div class="cat-tile-label">${cq.shortLabel}</div>
        <h3>${cq.name}</h3>
        <div class="cat-tile-theme-tag">${cq.themeEmoji} ${cq.themeTag}</div>
      </div>
    `;
    btn.addEventListener('click', () => openCatModal(cq));
    catsGrid.appendChild(btn);
  });
}

function openCatModal(cq) {
  activeCat = cq;
  catCard.className = `modal-card cat-modal-card ${cq.themeClass}`;
  catThemeTag.textContent = `${cq.themeEmoji} ${cq.themeTag}`;
  catName.textContent = cq.name;
  catStory.textContent = cq.story;
  catFunFact.textContent = cq.funFact;
  catDeco.textContent = cq.deco.join(' ');
  catPhoto.src = cq.photos[0];

  // Multi-photo thumbnail strip
  catThumbStrip.innerHTML = '';
  cq.photos.forEach((src, i) => {
    const img = document.createElement('img');
    img.src = src;
    img.className = `cat-mini-thumb ${i === 0 ? 'active' : ''}`;
    img.addEventListener('click', () => {
      catPhoto.src = src;
      catThumbStrip.querySelectorAll('img').forEach((t) => t.classList.remove('active'));
      img.classList.add('active');
    });
    catThumbStrip.appendChild(img);
  });

  // Falling themed emoji rain inside modal
  catThemeRain.innerHTML = '';
  for (let i = 0; i < 14; i++) {
    const el = document.createElement('span');
    el.className = 'rain-item';
    el.textContent = cq.deco[i % cq.deco.length];
    el.style.left = `${(i * 7.5 + 3) % 96}%`;
    el.style.animationDuration = `${4.5 + (i % 4) * 1.4}s`;
    el.style.animationDelay = `-${(i * 0.7) % 5}s`;
    catThemeRain.appendChild(el);
  }

  // Low-key cat playful viewfinder dodge
  catViewfinder.classList.toggle('hidden', cq.id !== 'cat_lowkey');

  state.petCounts[cq.id] = state.petCounts[cq.id] || 0;
  petCountEl.textContent = state.petCounts[cq.id];

  if (!state.metCats.has(cq.id)) {
    state.metCats.add(cq.id);
    catsFoundCount.textContent = `${state.metCats.size}/4`;
    catBannerProgress.textContent = `${state.metCats.size} of 4 discovered`;
    document.getElementById(`tile-${cq.id}`)?.classList.add('seen');
    const pill = document.querySelector(`#tile-${cq.id} .cat-seen-pill`);
    if (pill) pill.textContent = '✓ Met';
    if (state.metCats.size === 4) {
      ambient.fireworks(4);
      showToast('🐾 You met all 4 real-life cats!');
    }
  }

  Chime.pet();
  catModal.classList.remove('hidden');
}

// Pet the Cat Hearts
document.getElementById('btn-pet-cat').addEventListener('click', () => {
  if (!activeCat) return;
  state.petCounts[activeCat.id] = (state.petCounts[activeCat.id] || 0) + 1;
  petCountEl.textContent = state.petCounts[activeCat.id];
  Chime.pet();
  for (let i = 0; i < 6; i++) {
    const h = document.createElement('span');
    h.className = 'heart-pop';
    h.textContent = i % 2 === 0 ? '💖' : '🐾';
    h.style.left = `${15 + Math.random() * 70}%`;
    h.style.bottom = `${15 + Math.random() * 30}%`;
    catHeartsLayer.appendChild(h);
    setTimeout(() => h.remove(), 1250);
  }
});

// Low-key viewfinder dodges cursor
catCard.addEventListener('mousemove', (e) => {
  if (activeCat?.id !== 'cat_lowkey' || catViewfinder.classList.contains('hidden')) return;
  const r = catCard.getBoundingClientRect();
  const relX = (e.clientX - r.left) / r.width;
  const relY = (e.clientY - r.top) / r.height;
  catViewfinder.style.transform = `translate(${relX < 0.5 ? 140 : -10}px, ${relY < 0.5 ? 40 : 0}px)`;
});

// Lightbox
function openLightbox(idx) {
  state.lightboxIndex = idx;
  renderLightbox();
  lightbox.classList.remove('hidden');
}

function renderLightbox() {
  const list = state.filteredMedia;
  const item = list[state.lightboxIndex];
  if (!item) return;
  lightboxContent.innerHTML =
    item.type === 'image'
      ? `<img src="${item.src}" alt="${item.caption}" />`
      : `<video src="${item.src}" controls autoplay></video>`;
  lightboxCaption.textContent = item.caption;
  lightboxCounter.textContent = `${state.lightboxIndex + 1} / ${list.length}`;
}

function stepLightbox(delta) {
  const n = state.filteredMedia.length;
  if (!n) return;
  state.lightboxIndex = (state.lightboxIndex + delta + n) % n;
  renderLightbox();
}

document.getElementById('lb-prev').onclick = () => stepLightbox(-1);
document.getElementById('lb-next').onclick = () => stepLightbox(1);
document.getElementById('close-lightbox').onclick = () => {
  lightbox.classList.add('hidden');
  lightboxContent.innerHTML = '';
};
document.getElementById('close-cat').onclick = () => catModal.classList.add('hidden');

[catModal, lightbox].forEach((m) => {
  m.addEventListener('click', (e) => {
    if (e.target === m) {
      m.classList.add('hidden');
      if (m === lightbox) lightboxContent.innerHTML = '';
    }
  });
});

window.addEventListener('keydown', (e) => {
  if (!lightbox.classList.contains('hidden')) {
    if (e.key === 'ArrowRight') stepLightbox(1);
    if (e.key === 'ArrowLeft') stepLightbox(-1);
    if (e.key === 'Escape') {
      lightbox.classList.add('hidden');
      lightboxContent.innerHTML = '';
    }
  } else if (!catModal.classList.contains('hidden') && e.key === 'Escape') {
    catModal.classList.add('hidden');
  }
});

// Build Floating Right Rail & Contents Drawer
function buildNavigation() {
  const sections = [
    { id: 'hero', label: 'Cover', sub: 'Start' },
    ...JOURNAL_CHAPTERS.map((ch) => ({ id: `chapter-${ch.id}`, label: ch.shortTitle, sub: ch.month })),
    { id: 'cats-section', label: '4 Real-Life Cats (2)', sub: 'Side Quest' },
    { id: 'gift-section', label: 'A Little Gift 💌', sub: 'Finale' }
  ];

  chapterRail.innerHTML = '';
  drawerLinks.innerHTML = '';

  sections.forEach((sec, i) => {
    const dot = document.createElement('button');
    dot.className = `rail-dot ${i === 0 ? 'active' : ''}`;
    dot.dataset.target = sec.id;
    dot.dataset.label = sec.label;
    dot.setAttribute('aria-label', sec.label);
    dot.onclick = () => document.getElementById(sec.id)?.scrollIntoView({ behavior: 'smooth' });
    chapterRail.appendChild(dot);

    const a = document.createElement('a');
    a.href = `#${sec.id}`;
    a.className = 'drawer-link';
    a.innerHTML = `<span>${sec.label}</span><small>${sec.sub}</small>`;
    a.onclick = () => toggleDrawer(false);
    drawerLinks.appendChild(a);
  });
}

function toggleDrawer(open) {
  drawer.classList.toggle('hidden', !open);
  drawerScrim.classList.toggle('hidden', !open);
}

document.getElementById('btn-drawer-toggle').onclick = () => toggleDrawer(true);
document.getElementById('btn-drawer-close').onclick = () => toggleDrawer(false);
drawerScrim.onclick = () => toggleDrawer(false);

// Controls
switchBtns.forEach((btn) => {
  btn.addEventListener('click', () => setRealm(btn.dataset.realm, true));
});
document.getElementById('btn-mount-toggle').onclick = () => {
  setMount(state.mount === 'horse' ? 'camel' : 'horse');
};
document.getElementById('btn-cat-jump').onclick = () => {
  document.getElementById('cats-section').scrollIntoView({ behavior: 'smooth' });
};
document.getElementById('btn-sound-toggle').onclick = (e) => {
  state.soundOn = !state.soundOn;
  e.currentTarget.textContent = state.soundOn ? '🔊' : '🔇';
  showToast(state.soundOn ? 'Sound chimes enabled' : 'Sound muted');
};

// Sealed Final Gift Envelope
function unsealEnvelope() {
  document.getElementById('envelope-closed').classList.add('hidden');
  document.getElementById('envelope-letter').classList.remove('hidden');
  Chime.unseal();
  ambient.fireworks(6);
}
const envClosed = document.getElementById('envelope-closed');
envClosed.addEventListener('click', unsealEnvelope);
envClosed.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') unsealEnvelope();
});
document.getElementById('btn-replay-fireworks').addEventListener('click', () => {
  Chime.unseal();
  ambient.fireworks(5);
});

// Mouse Parallax for Hero Polaroids
const collage = document.getElementById('hero-collage');
document.getElementById('hero').addEventListener('mousemove', (e) => {
  if (!collage) return;
  const cx = window.innerWidth / 2;
  const cy = window.innerHeight / 2;
  const dx = e.clientX - cx;
  const dy = e.clientY - cy;
  collage.querySelectorAll('.polaroid').forEach((p) => {
    const depth = Number(p.dataset.depth || 0.04);
    p.style.marginLeft = `${dx * depth}px`;
    p.style.marginTop = `${dy * depth}px`;
  });
});

// Scroll Reveal Observer
const revealObs = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) entry.target.classList.add('in-view');
    });
  },
  { threshold: 0.1 }
);

// Scroll Progress, Active Rail Dot & Auto-Atmosphere Switch
window.addEventListener('scroll', () => {
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const pct = Math.min(100, Math.max(0, (window.scrollY / maxScroll) * 100));
  topProgressFill.style.width = `${pct}%`;
  dockFill.style.width = `${pct}%`;
  dockRunner.style.left = `${pct}%`;
  dockPct.textContent = `${Math.round(pct)}%`;

  const alexCard = document.getElementById('chapter-4');
  if (alexCard) {
    const rect = alexCard.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.55 && state.realm !== 'alexandria') {
      setRealm('alexandria', false);
    } else if (rect.top >= window.innerHeight * 0.55 && state.realm !== 'santiniketan') {
      setRealm('santiniketan', false);
    }
  }

  // Highlight active section on right rail
  const dots = chapterRail.querySelectorAll('.rail-dot');
  let activeSecId = 'hero';
  dots.forEach((dot) => {
    const el = document.getElementById(dot.dataset.target);
    if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.42) {
      activeSecId = dot.dataset.target;
    }
  });
  dots.forEach((dot) => {
    const isAct = dot.dataset.target === activeSecId;
    dot.classList.toggle('active', isAct);
    if (isAct) dockChapterLabel.textContent = dot.dataset.label;
  });
});

// Init
renderChapters();
renderCats();
buildNavigation();
setMount('horse', true);
document.querySelectorAll('.reveal').forEach((el) => revealObs.observe(el));
