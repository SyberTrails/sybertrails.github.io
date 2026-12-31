# Syber Trails website
Public responsive mountain biking and hiking website, deployed by the existing Cloudflare Pages GitHub integration.

- Homepage: scroll-driven illustrations, accessible reduced-motion behavior, native-app demos and invitation-based installation instructions.
- `signin.html` and `app.html`: existing approved Syber Trails accounts, a read-only web dashboard, authorized activities, community, plans, friends, groups and private backup access.
- `functions/api/[[path]].js`: allowlisted same-origin account gateway, canonical production hostname only, HttpOnly Secure host-only session cookie, no administrative or data-changing actions other than sign-in/sign-out. No new storage or secrets.
- `_routes.json`: only /api/* invokes Pages Functions. Static pages and assets remain static.
- Replay uses recorded authorized GPS tracks and elevation, not simulated actual user activity. Shared clocks are used only when explicitly supplied by the account service. Full terrain, avatars and mobile-only data are not included in this first web release.
- The version-specific privacy pages are release-gate artifacts; do not modify them in a website refresh.

Local gateway and replay logic tests: `node --test tests/web.test.mjs`.
