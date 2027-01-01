# Fun Friday App

Office Fun Friday host app: 32 games, 1,002 curated prompts, Voice Planner,
planner/content/safety/host/reel agents, host mode, and reel studio.

Live: https://fun-friday.pages.dev/

## Deploy

Standard route only: GitHub repo -> Cloudflare Pages auto-deploy from `main`.
No build command; output directory is repository root. Pages Functions in
`functions/` provide Gemini-backed AI endpoints.

`GEMINI_API_KEY` is a Cloudflare Pages Production secret only. Never commit
it, put it in frontend code, or paste it in chat. Without the secret, the app
uses labelled local fallback.

See `README-DEPLOY.md` for architecture, fallback behavior, and test evidence.
