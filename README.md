# Matrix Market Hunter AI

A separate Netlify-ready starter application for Deriv volatility market tick monitoring.

## Included now
- Live public tick subscriptions for 10 Deriv volatility indices using the Deriv WebSocket v3 feed.
- Last-digit extraction and 0–9 frequency distribution.
- Digit Over and Digit Under historical sample rates.
- Market readiness ranking and automatic market recommendation/switching.
- Adjustable analysis window and Over/Under barriers.
- Black/emerald mobile-responsive UI.
- OAuth 2.0 Authorization Code + PKCE callback scaffold with a Netlify Function for code exchange.

## Important limitations
This starter is a live market-data scanner and demo analytics interface. It does **not** place Deriv demo orders yet. It does not claim that recent digit frequencies predict the next tick or create a guaranteed entry. Demo order execution requires the correct authenticated Deriv WebSocket/OTP workflow and explicit trade controls, which should be added and tested separately before enabling any order placement.

The market readiness score is a data-readiness / descriptive ranking, not a profitability score.

## Deploy on Netlify
1. Create a new GitHub repository, e.g. `matrix-market-hunter-ai`.
2. Upload the contents of this folder to the repository root.
3. In Netlify, choose **Add new site → Import an existing project** and connect the repository.
4. Build command: `npm run build`; publish directory: `dist`. `netlify.toml` already supplies these.
5. In Netlify site environment variables add:
   - `VITE_DERIV_APP_ID` = your Deriv application ID
   - `DERIV_CLIENT_ID` = the OAuth client ID for the Deriv app
   - `DERIV_CLIENT_SECRET` = only if Deriv provides a client secret for the app type; keep it server-side, never in a `VITE_` variable.
6. Deploy once. Copy the exact Netlify site URL.
7. Add that exact URL as an OAuth redirect URL in your Deriv application settings. If the callback uses the root URL, register the root URL exactly, including https.
8. Redeploy and test Deriv login.

## Existing Deriv app ID
The app ID you previously supplied was `34EJlkvx1mLbmCB0lGEtn`. Do not assume its OAuth client settings or redirect allowlist are correct for this new Netlify site. Add the new Netlify redirect URL first. If Deriv requires a separate OAuth client/app registration, create one for this project and use its client ID instead.

## Local preview
Install Node.js 20+ then run:
```bash
npm install
npm run dev
```

## Security
Never paste your Deriv password or a long-lived API token into source code or GitHub. The OAuth access token is kept in memory in this starter; the backend exchange endpoint does not log it.
