# TripCraft

TripCraft is a bilingual travel planner for discovering destinations, building itineraries, comparing routes, and tracking trip spending. The interface supports English and Arabic with left-to-right and right-to-left layouts.

## What you can do

- Build a multi-city itinerary from mapped places. Add visits yourself or review suggestions before saving.
- View each saved trip in the dashboard, itinerary, map, budget, and travel studio.
- Compare routes by distance and duration. Approve a new order after reviewing fixed activities, time gaps, and available opening hours.
- Preview an indoor alternative when the forecast flags a planned outdoor activity.
- Track actual spending separately from estimates and keep an opt-in trip snapshot for offline viewing.

The client is built with React, Vite, and Leaflet. The Express API uses PostgreSQL through Prisma. Geoapify, OSRM, Overpass, Open-Meteo, and Gemini are used where configured or available. Unverified prices, opening hours, and provider outages are surfaced in the product.

## Get started

Use Node.js 22.12 or newer and a dedicated development PostgreSQL database. A Neon development branch also works.

```powershell
cd Server
npm ci
Copy-Item .env.example .env
```

Set `DATABASE_URL` and a `JWT_SECRET` of at least 32 characters in `Server/.env`. Optional provider settings are documented in the example file. Keep credentials in the local environment or the deployment secret store.

```powershell
# In Server, after confirming DATABASE_URL points to your development database
npm run db:generate
npm run db:migrate
npm run dev
```

In a second terminal, run:

```powershell
cd Client
npm ci
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). Vite proxies `/api` to the server on port 5000. For a separate frontend deployment, set `VITE_API_BASE_URL` and configure the backend's allowed origins.

## Verification

| Area | Commands |
| --- | --- |
| Server | `npm test`, `npm run test:domain`, `npm run test:tz`, `npx prisma validate` |
| Client | `npm run lint`, `npm run build`, `node --test tests/*.test.mjs src/pages/GlobalJourney/journeyReview.test.mjs` |

Run each command from its corresponding directory. Live provider checks in `Server/scripts` are opt-in and may consume API quota. Use a disposable database for tests that write data.

See [architecture](Docs/Architecture.md), [API notes](Docs/API-Documentation.md), and the [verification log](EXECUTION-QUEUE.md).
