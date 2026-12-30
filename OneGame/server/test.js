const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { scoreMatch, expandAlias } = require('./fuzzy');

function runFuzzyTests() {
  assert.strictEqual(expandAlias('gta5'), 'Grand Theft Auto V');
  assert.strictEqual(expandAlias('rdr2'), 'Red Dead Redemption 2');
  assert.ok(scoreMatch('bdycm', 'Bodycam') >= 50, 'bdycm should match Bodycam');
  assert.ok(scoreMatch('eldn rng', 'ELDEN RING') >= 55, 'eldn rng should match ELDEN RING');
  assert.ok(scoreMatch('cybrpnk', 'Cyberpunk 2077') >= 48, 'cybrpnk should match Cyberpunk 2077');
  assert.ok(
    scoreMatch('elden ring', 'ELDEN RING') > scoreMatch('elden ring', 'ELDEN RING Soundtrack'),
    'Core title must outrank soundtrack'
  );
}

function runBuildCheck() {
  const assetsDir = path.join(__dirname, '..', 'dist', 'assets');
  if (fs.existsSync(assetsDir)) {
    const files = fs.readdirSync(assetsDir);
    assert.ok(!files.some((f) => f.endsWith('.map')), 'Production dist/assets must not contain sourcemaps');
  }
}

async function runServerSecurityTests() {
  const port = 3098;
  const srv = spawn('node', [path.join(__dirname, 'index.js')], {
    env: { ...process.env, PORT: String(port) },
  });

  await new Promise((r) => setTimeout(r, 600));

  try {
    const base = `http://localhost:${port}`;

    const h = await fetch(`${base}/api/health`);
    assert.strictEqual(h.status, 200);
    assert.strictEqual(h.headers.get('x-powered-by'), null);
    assert.strictEqual(h.headers.get('x-content-type-options'), 'nosniff');
    assert.strictEqual(h.headers.get('x-frame-options'), 'DENY');
    assert.strictEqual(h.headers.get('referrer-policy'), 'no-referrer');
    assert.ok(h.headers.get('content-security-policy')?.includes("object-src 'none'"));

    const badCors = await fetch(`${base}/api/health`, { headers: { Origin: 'https://evil.example' } });
    assert.strictEqual(badCors.status, 403);

    const goodCors = await fetch(`${base}/api/health`, { headers: { Origin: 'http://localhost:5173' } });
    assert.strictEqual(goodCors.status, 200);
    assert.strictEqual(goodCors.headers.get('access-control-allow-origin'), 'http://localhost:5173');

    const sameOriginHosted = await fetch(`${base}/api/health`, {
      headers: { Origin: `http://localhost:${port}` },
    });
    assert.strictEqual(sameOriginHosted.status, 200);

    const indexHtml = await fetch(`${base}/`);
    assert.strictEqual(indexHtml.status, 200);
    assert.strictEqual(indexHtml.headers.get('cache-control'), 'no-cache');

    assert.strictEqual((await fetch(`${base}/api/search?q=a&q=b`)).status, 400);
    assert.strictEqual((await fetch(`${base}/api/search?q=${'x'.repeat(120)}`)).status, 400);
    assert.strictEqual((await fetch(`${base}/api/game/wiki%3A..%2Fetc%2Fpasswd`)).status, 400);
    assert.strictEqual((await fetch(`${base}/api/game/gog:bad$id`)).status, 400);
    assert.strictEqual((await fetch(`${base}/api/game/123;whoami`)).status, 400);

    const api404 = await fetch(`${base}/api/nonexistent`);
    assert.strictEqual(api404.status, 404);
    assert.strictEqual((await api404.json()).error, 'API endpoint not found');

    const gogTest = await fetch(
      `${base}/api/game/gog:123?title=${encodeURIComponent('<script>alert(1)</script>TestGame')}`
    );
    assert.strictEqual(gogTest.status, 200);
    const gogJson = await gogTest.json();
    assert.strictEqual(gogJson.title, 'alert(1)TestGame');

    let got429 = false;
    for (let i = 0; i < 95; i++) {
      const r = await fetch(`${base}/api/search?q=a`);
      if (r.status === 429) {
        got429 = true;
        break;
      }
    }
    assert.ok(got429, 'Rate limiter should trigger 429');
  } finally {
    srv.kill();
  }
}

(async () => {
  try {
    runFuzzyTests();
    runBuildCheck();
    await runServerSecurityTests();
    console.log('OneGame tests passed (fuzzy + build + OWASP security).');
  } catch (err) {
    console.error('TEST FAILED:', err);
    process.exit(1);
  }
})();
