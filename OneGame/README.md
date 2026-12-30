# OneGame

Fast, minimalist PC game search engine with HowLongToBeat times, Linux compatibility (ProtonDB + AreWeAntiCheatYet), Windows support, DRM & Protection Watch, and customizable quick-search sites.

## Deploy to a Webhost

OneGame includes a Node/Express API (`/api/search`, `/api/game/:id`) to query Steam, GOG, CheapShark, ProtonDB, Wikipedia, and AreWeAntiCheatYet without browser CORS blocks, so deploy it to any Node or serverless host:

### Option 1: Vercel
- Push `OneGame/` to GitHub and import into Vercel (`vercel.json` and `api/index.js` are preconfigured).
- Vercel automatically serves `dist/` and routes `/api/*` to `api/index.js`.

### Option 2: Render (`render.yaml` included)
- Connect your repo on Render (Blueprint or Web Service):
  - **Build Command:** `npm install && npm run build`
  - **Start Command:** `npm start`
  - **Health Check:** `/api/health`

### Option 3: Railway / Fly.io / VPS / Docker
- **Docker:**
  ```bash
  docker build -t onegame .
  docker run -d -p 3001:3001 --name onegame onegame
  ```
- **Node on VPS (behind Nginx/Caddy):**
  ```bash
  npm ci && npm run build && npm start
  ```
  Optional env vars: `PORT` (default `3001`), `HOST` (default `0.0.0.0`), `ALLOWED_ORIGINS` (comma-separated extra CORS origins).

## Tests

```bash
npm test
```
