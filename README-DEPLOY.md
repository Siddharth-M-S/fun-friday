# Fun Friday App — Cloudflare Pages static bundle

Prepared 2027-01-01 from the latest Fun Friday App artifact (v9: Friday 4PM Club
redesign + deploy hardening + local fallback). This folder is the complete
deployable site. No build step, no server, no API keys, no secrets.

## Files

| File | Size | Notes |
| --- | --- | --- |
| `index.html` | 2,710 B | Entry page. Asset paths are relative (`./assets/...`), so it works at a domain root or under a subpath. Favicon + PWA manifest are inline data URIs. |
| `assets/index-8ytgr9eg.js` | 468,096 B | Whole app: 32 games, 1,002 curated prompts, Voice Planner, planner/content/safety/host/reel agents (local), host mode, reel studio. |
| `assets/index-t457kaze.css` | 158,380 B | Styles + self-hosted fonts (Anton, Archivo, JetBrains Mono) inlined as data URIs — zero external font requests. |
| `_headers` | 381 B | Cloudflare Pages headers: immutable caching for hashed `/assets/*`, `no-cache` for HTML, `nosniff`, referrer policy, `Permissions-Policy: microphone=(self)` so voice input is allowed. |
| `README-DEPLOY.md` | this file | Not needed by the site; safe to deploy or exclude. |

Total site payload ≈ 629 KB (≈ 245 KB gzipped). The only network
requests the page makes are `index.html`, the JS, the CSS, and one probe
`POST ./actions` (see below). No external URLs, no analytics, no trackers.

## Deploy (Cloudflare Pages)

Direct upload / Wrangler, project name `fun-friday`:

```sh
npx wrangler pages deploy ~/workspace/fun-friday-cloudflare --project-name fun-friday
```

or drag-and-drop this folder in the Cloudflare dashboard
(Workers & Pages → Create → Pages → Upload assets).
No build command, no environment variables, no bindings needed.

Do **not** add an SPA fallback `_redirects` rule (`/* /index.html 200`):
the app has no client-side routes, and a fallback would turn the
`./actions` probe into an HTML 200 (the app handles that too, but a clean
404 trips the offline switch faster).

## How local fallback works (no backend)

The original artifact has server actions at `./actions` (AI model prompts,
server-side sessions). On Cloudflare Pages that endpoint does not exist, so:

1. On load the app probes `./actions` once. A 404 (Pages default) trips a
   circuit breaker in `api.ts`: per-action timeouts + 30 s cooldown, so the
   dead endpoint is hit ~1–2 times per session, never per click, and nothing
   ever hangs waiting for a server.
2. The honest banner appears immediately:
   "📴 Offline/local mode — server unavailable, so everything runs on this
   device … AI buttons use the labelled local fallback."
3. Everything then runs on-device:
   - **Voice Planner**: local parser (English/Tanglish/Hinglish keywords) +
     local planner → 3 plans (Best Match / High Laugh / Calm & Seated).
     Browser speech recognition still works where the browser supports it
     (Chrome/Edge; audio may go to the browser vendor's cloud, as the in-app
     privacy note says). Typing always works.
   - **Content Agent button**: labelled local generator (per-game templates,
     safety-checked on device), auto-picks into the session; generated
     prompts still need the host's Approve tap before host mode.
   - **Planner form, Safety check, Reel caption**: local logic, labelled.
   - **Sessions / generated prompts / approvals / used history**: saved in
     `localStorage` (key `ff-local-v1`) in that browser only. Export JSON +
     Clear my data are in the Saved tab. If storage is blocked (private
     mode), the app says so instead of claiming a save.
   - **Host mode + reel video**: fully local; the animated 9:16 reel is
     generated in-browser (WebM, or MP4 where supported) and downloaded.

## Known limits of this static deploy

- **No real AI model**: Content/Reel/Voice-refine use the labelled local
  fallback. Real AI on the public site needs a Cloudflare Worker holding a
  Gemini key server-side (never put a key in this bundle) — planned, not in
  this deploy.
- **Data is per-browser**: sessions don't sync across devices or people.
  Clearing site data deletes them (Export first).
- **Voice input** depends on the browser (best in Chrome/Edge, needs HTTPS —
  Pages provides it — and mic permission). Real-mic proof on Sid's phone is
  still pending; typed input is fully tested.
- Reel generation records in real time (~30 s); keep the tab open.

## Test evidence (2027-01-01, this exact bundle)

Served statically with `POST ./actions` → 404 (Cloudflare Pages behaviour),
driven in headless Chromium at phone viewport 390×844 (Playwright route
fulfilment from this folder; requests observed: only `/`, JS, CSS, one
`POST /actions`). **18/18 checks passed:**

- Catalog loads (~0.7 s): Sid's selected 7 + library, 32 games / 1,002
  prompts; no horizontal overflow at 390 px.
- Offline/local banner + honest AI-local wording appear immediately.
- Voice typed ("18 people, 45 minutes, small room, shy team, no camera,
  Tanglish, want a reel") → 3 plans → Choose Plan A → saved to localStorage.
- Builder: Clear → Local generator → auto-picked prompts visible in
  "✓ Picked for …" list → Approve ✓ (5–6 prompts) → Save session
  ("saved in this browser").
- Host mode: opens, Skip/Pass advances, Next advances, walks to finish.
- Reel: caption via local fallback with hashtags; "Generate video file"
  produces `fun-friday-reel.webm` download link.
- Reload → Saved tab still shows the session (offline/local, this browser),
  with Open in Builder / Host now / Export / Clear.
- Console: only the intentional `./actions` 404 probe errors; no page errors.

SHA-256 (verify after upload if desired):
- `index.html` `771c77f93558c9791407f028d107e3e3d4eb25f6493ecd34c1cca72a9165eb14`
- `assets/index-8ytgr9eg.js` `524b76de3d09b684767e9677b51c7594bf565c0e66d31303e2f3584ee55d41f7`
- `assets/index-t457kaze.css` `31692778d189a86dbb77b9331c5e4252229aff83c2026670b1cf634e66405ba8`

## Gemini AI backend (Pages Functions, deployed 2027-01-01)
`functions/api/content.js`, `functions/api/plan.js`, `functions/actions.js`,
shared `functions/_lib/gemini.js`. Key ONLY from `GEMINI_API_KEY` secret env.
Without secret: graceful labelled local fallback (verified live).
Add secret: Cloudflare dashboard -> Workers & Pages -> fun-friday -> Settings
-> Variables and Secrets -> Production -> Add -> Secret `GEMINI_API_KEY`,
then redeploy. Never paste the key in chat or frontend code.
