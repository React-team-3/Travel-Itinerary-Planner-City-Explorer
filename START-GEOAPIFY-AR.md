# TripCraft — Geoapify & Provider Engine

## Windows / Development
1. Close old frontend/backend windows. Extract this full ZIP separately. Open `TripCraft` and double-click `Setup-TripCraft.cmd`.
2. Select the existing **development** `.env` by its numbered path, confirm `DEV`; retain Neon data. Use Enter to skip the optional demo if you already have an account. Configure Gemini only if necessary.
3. When asked, type `MAP` and paste the Geoapify key at the hidden prompt. The script verifies real search, nearby places, OSM-ID lookup and walking route before saving the key. If it fails, run `Configure-Geoapify.cmd` again; the previous configuration is preserved.
4. Type `START`. Use `http://localhost:5173/journey` for global planning, `/map` for saved trips, `/intelligence` and `/workspace` for connected tools.

## Integration
- Geoapify search supplements GeoNames/Open-Meteo; numeric GeoNames IDs remain supported and Geoapify destination IDs are namespaced in the JSON journey payload, so no migration is added for this release.
- Geoapify nearby places and details use validated OSM identities; fallback to existing Overpass instances; existing radius, name and stale-result rules remain. Route, trip map, intelligence review and route optimization share the server-side routing module. Driving falls back to OSRM; walking/cycling never fall back to driving. Forecast data is shared by legacy weather and workspace weather checks, with per-stay checks for global trips. Saved trip data and expenses remain the existing authenticated database source.
- Provider Engine: process-local bounded cache, request coalescing, deadlines, cooldown/backoff. Geoapify uses a conservative local weighted allowance and pacing (not exact billing, not a distributed or persistent quota). No persistent GPS cache. Actual credits/availability depend on Geoapify account and providers. Attribution must remain visible. Public map tiles remain OpenStreetMap; live data completeness is not guaranteed. International flights, public transit, full translation of provider-generated text and visual E2E verification are outside this update.
- Key is server-only, never included in ZIP or frontend. `.env` ignored by Git. Use test data only with free-tier AI.

## Verification
78 server Node domain tests + 20 client logic tests pass locally, including 10 new fixture-based provider tests. npm registry DNS was unavailable (`EAI_AGAIN`); no real HTTP integration, live external service, frontend build or browser visual test was completed here. Setup must pass full Vitest and build before applying existing migrations. Live provider check runs on your machine with your own key. Existing earlier test reports are historical, not fresh results.

## Test matrix after setup
Search المنصورة / الشرقية / الزقازيق / القاهرة and a global address; choose a city, search attractions/restaurants/hotels, inspect source and hours, schedule an activity, save trip, open itinerary and map, switch between driving/walking/cycling, run intelligence review and workspace forecast, add an expense and check Dashboard. Test Arabic RTL and English LTR and unavailable provider states. Verify no invented POIs/route; missing hours stay unknown. If the provider check fails, do not send the key or `.env`; share only the redacted error message.
