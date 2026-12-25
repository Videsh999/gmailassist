# Gmail Assist

Production-ready Gmail Automation & Control Dashboard for Videsh (`videshthota889@gmail.com`).

Gmail Assist is a Next.js App Router command centre for inbox triage, Hot Mail scoring, AI summaries, reply drafting, spam cleanup, and on-demand automations. It deploys on Vercel Hobby without sub-daily cron jobs.

## Features

- Command overview with KPIs, category charts, and **Run All Automations**
- Priority Agent with 0–100 scores, urgency badges, and quick actions
- AI thread summaries and daily digest briefs
- Reply Studio with tone control and a customer support composer
- Full inbox search, bulk actions, spam deletion, and newsletter cleanup
- Automation Hub with toggles, Run Now, and activity history
- Google sign-in required on Vercel, restricted to `videshthota889@gmail.com`
- Live Gmail OAuth when credentials are set, otherwise a fully interactive Demo Mode after login

## Local development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). On Vercel the app requires Google sign-in. Locally, without Google OAuth keys, you can continue in Interactive Demo Mode.

## Environment variables

Copy `.env.example` to `.env.local` and fill in values as needed:

| Variable | Purpose |
| --- | --- |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret |
| `GOOGLE_REDIRECT_URI` | Optional fallback callback URL. The app uses the current host plus `/api/auth/callback`. |
| `NEXTAUTH_SECRET` or `AUTH_SECRET` | Encrypts the session and Gmail token cookies |
| `ALLOWED_EMAILS` | Optional extra Google accounts allowed to sign in |
| `OPENAI_API_KEY` | Optional live summarisation and drafting |
| `XAI_API_KEY` | Optional xAI summarisation and drafting |
| `AI_GATEWAY_API_KEY` | Optional Vercel AI Gateway key |

Enable the Gmail API in Google Cloud and add the redirect URI to the OAuth client.

## Deploy on Vercel

1. Import `Videsh999/gmailassist` into Vercel.
2. Keep the default Next.js build (`npm run build`).
3. Add `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `AUTH_SECRET`.
4. In Google Cloud, add `https://<your-deployment>/api/auth/callback` as an authorised redirect URI.
5. Deploy. Hobby plan is supported because automations run on demand rather than via sub-daily crons.

## Scripts

- `npm run dev` — start the local server
- `npm run build` — production build
- `npm start` — serve the production build
- `npm run lint` — ESLint
