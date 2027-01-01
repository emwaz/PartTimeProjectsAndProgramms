export function createAmbientEngine(canvas) {
  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  let mode = 'santiniketan';
  let rafId = null;
  const ambient = [];
  const bursts = [];
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  }

  function seedParticles() {
    ambient.length = 0;
    const count = Math.min(72, Math.floor((window.innerWidth * window.innerHeight) / 22000));
    for (let i = 0; i < count; i++) {
      ambient.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 2.6 + 0.8,
        vx: (Math.random() - 0.5) * 0.45,
        vy: (Math.random() - 0.5) * 0.35 - (mode === 'santiniketan' ? 0.12 : 0.04),
        phase: Math.random() * Math.PI * 2,
        type: i % 5 === 0 ? 'accent' : 'glow'
      });
    }
  }

  function setMode(nextMode) {
    if (mode === nextMode) return;
    mode = nextMode;
    seedParticles();
  }

  function burst(x, y, colors = ['#fbbf24', '#fde68a', '#34d399'], count = 26) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const speed = 2.5 + Math.random() * 6.5;
      bursts.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.5,
        r: 2.5 + Math.random() * 3.8,
        color: colors[i % colors.length],
        life: 1,
        decay: 0.016 + Math.random() * 0.016,
        gravity: 0.12
      });
    }
  }

  function fireworks(count = 4) {
    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        burst(
          width * (0.2 + Math.random() * 0.6),
          height * (0.18 + Math.random() * 0.38),
          ['#fde68a', '#f59e0b', '#fb7185', '#38bdf8', '#4ade80'],
          34
        );
      }, i * 320);
    }
  }

  function trailSparkle(x, y) {
    if (prefersReduced || Math.random() > 0.35) return;
    bursts.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 0.9,
      vy: -Math.random() * 0.8 - 0.2,
      r: 1.5 + Math.random() * 2,
      color: mode === 'santiniketan' ? '#fde68a' : '#7dd3fc',
      life: 0.7,
      decay: 0.025,
      gravity: 0
    });
  }

  function tick(t) {
    ctx.clearRect(0, 0, width, height);
    const time = t * 0.001;

    // Ambient particles
    for (const p of ambient) {
      if (!prefersReduced) {
        p.x += p.vx + Math.sin(time + p.phase) * 0.18;
        p.y += p.vy + Math.cos(time * 0.8 + p.phase) * 0.12;
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;
        if (p.y < -10) p.y = height + 10;
        if (p.y > height + 10) p.y = -10;
      }
      const pulse = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(time * 2.2 + p.phase));
      ctx.beginPath();
      if (mode === 'santiniketan') {
        if (p.type === 'accent') {
          ctx.fillStyle = `rgba(74, 222, 128, ${pulse * 0.45})`;
          ctx.ellipse(p.x, p.y, p.r * 2.1, p.r * 0.9, time * 0.6 + p.phase, 0, Math.PI * 2);
        } else {
          ctx.fillStyle = `rgba(253, 224, 71, ${pulse * 0.72})`;
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        }
      } else {
        if (p.type === 'accent') {
          ctx.fillStyle = `rgba(56, 189, 248, ${pulse * 0.5})`;
          ctx.arc(p.x, p.y, p.r * 1.4, 0, Math.PI * 2);
        } else {
          ctx.fillStyle = `rgba(254, 243, 199, ${pulse * 0.82})`;
          ctx.arc(p.x, p.y, p.r * 0.9, 0, Math.PI * 2);
        }
      }
      ctx.fill();
    }

    // Burst / confetti / sparkle particles
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      b.x += b.vx;
      b.y += b.vy;
      b.vy += b.gravity;
      b.life -= b.decay;
      if (b.life <= 0) {
        bursts.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = Math.max(0, b.life);
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r * Math.max(0.3, b.life), 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    rafId = requestAnimationFrame(tick);
  }

  resize();
  seedParticles();
  window.addEventListener('resize', () => {
    resize();
    seedParticles();
  });
  window.addEventListener('pointermove', (e) => trailSparkle(e.clientX, e.clientY), { passive: true });
  rafId = requestAnimationFrame(tick);

  return {
    setMode,
    burst,
    fireworks,
    destroy: () => cancelAnimationFrame(rafId)
  };
}

export const HORSE_SVG = `
<svg viewBox="0 0 120 80" class="companion-svg horse-svg" aria-hidden="true">
  <g class="stride-back-a">
    <path d="M40 44 L31 66 L26 75" stroke="#0c0f14" stroke-width="5.5" stroke-linecap="round" fill="none"/>
  </g>
  <g class="stride-front-a">
    <path d="M78 44 L86 64 L92 75" stroke="#0c0f14" stroke-width="5.5" stroke-linecap="round" fill="none"/>
  </g>
  <path class="mane-flow" d="M32 34 Q14 30 8 44 Q18 42 29 44 Z" fill="#18181b"/>
  <path d="M29 36 Q55 28 80 34 Q90 36 88 47 Q76 52 54 50 Q35 50 29 42 Z" fill="#111318" stroke="#f59e0b" stroke-opacity="0.45" stroke-width="1.2"/>
  <path d="M75 34 Q82 18 93 13 L103 19 L97 25 L88 23 Q85 32 82 40 Z" fill="#111318" stroke="#f59e0b" stroke-opacity="0.45" stroke-width="1.2"/>
  <path d="M90 14 L92 7 L96 14 Z" fill="#111318"/>
  <path class="scarf-wave" d="M62 28 Q48 22 36 27 Q44 33 58 32 Z" fill="#f59e0b"/>
  <g class="stride-back-b">
    <path d="M45 46 L42 66 L36 75" stroke="#18181b" stroke-width="5" stroke-linecap="round" fill="none"/>
  </g>
  <g class="stride-front-b">
    <path d="M72 46 L74 66 L80 75" stroke="#18181b" stroke-width="5" stroke-linecap="round" fill="none"/>
  </g>
</svg>`;

export const CAMEL_SVG = `
<svg viewBox="0 0 128 86" class="companion-svg camel-svg" aria-hidden="true">
  <g class="pace-a">
    <path d="M38 48 L36 78" stroke="#c89246" stroke-width="5" stroke-linecap="round"/>
    <path d="M78 48 L80 78" stroke="#c89246" stroke-width="5" stroke-linecap="round"/>
  </g>
  <path d="M26 42 Q32 36 42 36 Q50 18 60 18 Q70 18 76 34 Q88 34 95 44 L99 30 Q103 18 112 18 L119 22 L114 28 L108 26 Q104 38 98 48 Q84 54 58 53 Q35 53 26 42 Z" fill="#d9a455"/>
  <path d="M46 31 Q59 18 71 31 L69 40 L48 40 Z" fill="#b91c1c"/>
  <path d="M47 38 L70 38" stroke="#fbbf24" stroke-width="3" stroke-dasharray="4 3"/>
  <path d="M27 42 Q18 48 16 58" stroke="#b9833a" stroke-width="3" stroke-linecap="round" fill="none"/>
  <g class="pace-b">
    <path d="M46 50 L49 78" stroke="#b9833a" stroke-width="5" stroke-linecap="round"/>
    <path d="M70 50 L72 78" stroke="#b9833a" stroke-width="5" stroke-linecap="round"/>
  </g>
</svg>`;

export function renderChapterVisual(type) {
  switch (type) {
    case 'routine_clock':
      return `
      <div class="vis-card vis-routine">
        <div class="vis-tag">24-Hour Loop · Jan–Feb</div>
        <svg viewBox="0 0 360 250" class="vis-svg">
          <defs>
            <radialGradient id="lampGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="#fde68a" stop-opacity="0.45"/>
              <stop offset="100%" stop-color="#fde68a" stop-opacity="0"/>
            </radialGradient>
          </defs>
          <circle cx="180" cy="125" r="108" fill="url(#lampGlow)"/>
          <circle cx="180" cy="125" r="88" fill="rgba(15,23,30,0.65)" stroke="rgba(251,191,36,0.35)" stroke-width="2"/>
          <circle cx="180" cy="125" r="88" fill="none" stroke="#818cf8" stroke-width="8" stroke-dasharray="140 420" stroke-linecap="round" class="clock-arc"/>
          <circle cx="180" cy="125" r="68" fill="none" stroke="rgba(255,255,255,0.08)" stroke-dasharray="4 6"/>
          <g class="clock-hand">
            <line x1="180" y1="125" x2="180" y2="56" stroke="#fbbf24" stroke-width="4" stroke-linecap="round"/>
          </g>
          <circle cx="180" cy="125" r="7" fill="#fbbf24"/>
          <text x="180" y="25" text-anchor="middle" fill="#a5b4fc" font-size="12" font-weight="700">12 AM · Doomscroll</text>
          <text x="315" y="129" text-anchor="middle" fill="#86efac" font-size="12" font-weight="700">1:30 PM · Uni</text>
          <text x="180" y="236" text-anchor="middle" fill="#fde68a" font-size="12" font-weight="700">5 PM · Home</text>
          <text x="48" y="129" text-anchor="middle" fill="#fda4af" font-size="12" font-weight="700">9 PM · Books</text>
        </svg>
        <div class="vis-pills">
          <span class="vis-pill">😴 11 AM Wakeup</span>
          <span class="vis-pill">📚 9 PM Book Plan</span>
          <span class="vis-pill">🤲 Back to Prayer</span>
        </div>
      </div>`;

    case 'exams_freshers':
      return `
      <div class="vis-card vis-split-poster">
        <div class="mini-poster poster-exam">
          <span class="poster-icon">📜</span>
          <h4>University Exams</h4>
          <p>“Day of Judgement” stress level — survived by God’s grace.</p>
          <div class="stress-meter"><div class="stress-fill"></div></div>
        </div>
        <div class="mini-poster poster-food">
          <span class="poster-icon">🍖</span>
          <h4>Freshers Festival</h4>
          <p>Party rating: <strong>Boring</strong></p>
          <p>Meat &amp; Food rating: <strong>10 / 10 :)</strong></p>
          <div class="sizzle-row">🔥 🍗 🥩 ✨</div>
        </div>
      </div>`;

    case 'teachers_day':
      return `
      <div class="vis-card vis-teachers">
        <div class="chalkboard">
          <div class="chalk-kicker">India · September 5 Tribute</div>
          <h4>Sarvapalli Radhakrishnan</h4>
          <p>“Leading a revolution in education.”</p>
          <div class="desk-items">
            <div class="desk-chip">🖊️ Pens</div>
            <div class="desk-chip">📓 Diaries</div>
            <div class="desk-chip">🎂 Cakes</div>
          </div>
        </div>
        <div class="social-badge-card">
          <span>Social Energy Meter</span>
          <div class="energy-bar"><div class="energy-fill"></div></div>
          <small>Skipped New Year party &amp; crowds — happily peaceful.</small>
        </div>
      </div>`;

    case 'laptop_storage':
      return `
      <div class="vis-card vis-hardware">
        <div class="vis-tag">2K26 Hardware Upgrade Arc</div>
        <div class="rig-grid">
          <div class="rig-box">
            <div class="rig-icon">💻</div>
            <div class="rig-name">First Gaming Laptop</div>
            <div class="rig-sub">512 GB → <strong>1000 GB</strong></div>
          </div>
          <div class="rig-arrow">⇄</div>
          <div class="rig-box">
            <div class="rig-icon">🖥️</div>
            <div class="rig-name">Brother’s First PC</div>
            <div class="rig-sub">2–3 months gaming!</div>
          </div>
        </div>
        <div class="price-shock">
          <span>SSD Market Madness</span>
          <div class="price-jump">
            <del>₹8,000</del>
            <span class="jump-arrow">➜</span>
            <strong>₹80,000</strong>
          </div>
        </div>
        <div class="storage-bar-wrap">
          <div class="storage-label"><span>Gaming Laptop Storage</span><span>1000 GB / 1000 GB ✅</span></div>
          <div class="storage-track"><div class="storage-fill"></div></div>
        </div>
      </div>`;

    case 'media_vault':
      return `
      <div class="vis-card vis-culture">
        <div class="vault-card">
          <div class="vault-head">
            <span>🎧</span>
            <div>
              <h4>Banned Nasheeds Vault</h4>
              <small>2–3 months · Sorted &amp; categorised in one place</small>
            </div>
          </div>
          <div class="eq-bars" aria-hidden="true">
            <span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span>
          </div>
        </div>
        <div class="arabic-card">
          <div class="arabic-word" dir="rtl">مَرْحَبًا بِكَ يَا جَمَلِي</div>
          <small>Learning Arabic — goal: talk to my Egyptian camel 🐪</small>
        </div>
        <div class="ticket-row">
          <div class="ticket">🎬 Dead Poets Society</div>
          <div class="ticket">🎬 The Killer</div>
          <div class="ticket">🎬 Victor Frankenstein</div>
          <div class="ticket ticket-manga">📖 Swan’s Grave (Gothic)</div>
        </div>
      </div>`;

    case 'constellation_lessons':
      return `
      <div class="vis-card vis-constellation">
        <svg viewBox="0 0 380 155" class="orbit-svg">
          <ellipse cx="190" cy="78" rx="145" ry="52" fill="none" stroke="rgba(125,211,252,0.28)" stroke-dasharray="5 6"/>
          <ellipse cx="190" cy="78" rx="95" ry="34" fill="none" stroke="rgba(251,191,36,0.3)" stroke-dasharray="4 4"/>
          <circle cx="95" cy="78" r="16" fill="#10b981" opacity="0.25"/>
          <circle cx="95" cy="78" r="7" fill="#34d399"/>
          <text x="95" y="110" text-anchor="middle" fill="#a7f3d0" font-size="11">Santiniketan</text>
          <circle cx="285" cy="78" r="16" fill="#38bdf8" opacity="0.25"/>
          <circle cx="285" cy="78" r="7" fill="#7dd3fc"/>
          <text x="285" y="110" text-anchor="middle" fill="#bae6fd" font-size="11">Afghanistan</text>
          <path d="M102 78 Q190 12 278 78" fill="none" stroke="#fde68a" stroke-width="2" class="orbit-arc"/>
          <text x="190" y="34" text-anchor="middle" fill="#fef08a" font-size="13" font-weight="700">✨ One Comment Changed 2026</text>
        </svg>
        <div class="lessons-bento">
          <div class="lesson-chip"><strong>Web Hacking</strong><span>From software → web (resume ready!)</span></div>
          <div class="lesson-chip"><strong>Debating Religion</strong><span>Studying Hinduism &amp; Islam</span></div>
          <div class="lesson-chip"><strong>Core Lesson</strong><span>“One, and perfect.”</span></div>
          <div class="lesson-chip"><strong>On Love</strong><span>Spiritual for both, not material</span></div>
        </div>
      </div>`;

    case 'roadmap_2027':
      return `
      <div class="vis-card vis-roadmap">
        <div class="road-col">
          <h4>✅ Completed in 2026</h4>
          <ul>
            <li>Cyber Security internship</li>
            <li>Custom workflow projects</li>
            <li>Built personal website</li>
            <li>Joined the gym</li>
          </ul>
        </div>
        <div class="road-col road-next">
          <h4>🚀 Next in 2027</h4>
          <ul>
            <li>Master new hacking field</li>
            <li>Build online challenges</li>
            <li>Write &amp; publish articles</li>
            <li>Fix sleep cycle &amp; learn Arabic</li>
          </ul>
        </div>
        <div class="best-strip">
          <span>Best of 2026:</span>
          <b>1. You (Manal)</b>
          <b>2. Gaming Laptop</b>
          <b>3. 1TB Storage</b>
        </div>
      </div>`;

    default:
      return '';
  }
}
