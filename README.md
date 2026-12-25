# Gmail Assist

Private Gmail command centre for Videsh (`videshthota889@gmail.com`).

The published app is private. Grok Bot sign-in controls access. Google Cloud OAuth is optional and is not required to open the dashboard.

## How live mail arrives

Grok Bot can push inbox, spam, alerts, summaries, and stats to `POST /api/sync` with `Authorization: Bearer $SYNC_API_TOKEN`. Until the first sync arrives, the dashboard uses the interactive demo mailbox.

`GET /api/sync/status` returns the current mode, last sync time, and counts.

Real emails are never committed to this repository.

## Local development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Local development uses a simulated private-app viewer and the demo mailbox until a sync payload is posted.

## Scripts

- `npm run dev` — start the local server
- `npm run build` — production build and database migrations
- `npm start` — serve the production build
- `npm run lint` — ESLint
