# Integrated development edition — implementation and verification

Original requirements and API-Documentation.md remain as historical contracts. This file describes the active implementation; where they conflict, check the new routes before integrating other branches. Frontend active entry: Client/src/App.jsx -> connected/{shell,travel,discover,ui,api}. The previous mock pages are retained as reference, not routed.

## Active API
All paths prefixed `/api/v1`. Success envelope `{success:true,data}`. Protected calls send `Authorization: Bearer <accessToken>`. Refresh/logout use same-site HTTP-only cookie. Access token in memory; refresh tokens hashed in DB. Development password reset uses console-only delivery. Owner IDs never accepted from clients.

- POST `/auth/register` (name,email,password), `/auth/login` (email,password,rememberMe), `/auth/refresh`, `/auth/logout`, `/auth/forgot-password` (email), `/auth/reset-password` (email,code,newPassword); GET `/auth/me` and `/users/me`; PATCH `/users/me` and `/users/me/password`.
- GET/POST `/trips`, GET/PATCH/DELETE `/trips/:tripId`. Create fields: title,destinationId (catalog number),startDate/endDate (YYYY-MM-DD),budget,currency,travelers, optional activities array. Plan confirmation uses the same atomic create endpoint.
- GET/POST `/trips/:tripId/activities`, PATCH/DELETE `/trips/:tripId/activities/:activityId`, PATCH `/trips/:tripId/activities/reorder` with all IDs in order. Activity times are ISO UTC, title, optional location/description/coordinates/estimatedCost/indoor/position. Overlap rejected. Reordering changes display order, not time slots; editing dates moves between days.
- GET/POST `/trips/:tripId/expenses`, PATCH/DELETE `/trips/:tripId/expenses/:expenseId`, GET `/trips/:tripId/budget`. Expenses use trip currency; currency cannot be relabelled once expenses exist. GET `/dashboard` groups totals by currency rather than adding incompatible currencies.
- GET `/destinations`, `/destinations/search?q=...`, `/destinations/:id`; GET/POST `/favorites` (destinationId), DELETE `/favorites/:id`; GET `/notifications`, PATCH `/notifications/read-all`, PATCH `/notifications/:id/read`, DELETE `/notifications/:id`.
- GET `/weather?destinationId=...` live seven-day forecast and curated indoor suggestions. POST `/ai/generate-itinerary` with destinationId,startDate,days,budget,currency,travelers,interests. Gemini optional; validates attraction names against catalog. No provider-generated cost claims. Catalog-only fallback explicitly marked.

## Test on a new development database before merging
1. Install both dependency trees and generate/migrate Prisma; run `npm test`, `npm run test:domain` in Server and `npm run build` in Client.
2. Create users A and B. Register, logout, login, refresh browser with/without Remember Me. Attempt to access A's trip, expenses, notifications, favorites as B using API requests; expect denial or scoped lists. Change password; all sessions should be revoked. Verify invalid and reused reset codes fail.
3. Create/edit/delete trip; confirm a generated plan; reload page; verify persistence. Check same-day overlapping activity fails, adjacent activities work, out-of-range times fail, drag and move-up persist. Check map only displays activities with coordinates.
4. Add, edit and delete expenses; verify budget, remaining, overspend, zero-budget, category totals, currency isolation, dashboard refresh. Test duplicate favorites, compare exactly two, remove favorites, and read/delete notifications.
5. Check live forecast and unavailable provider behavior; test Gemini with valid configured model and without a key. Verify generated activities and edits retain only correct coordinates.
6. Test keyboard navigation, contrast, touch/desktop at 320/375/768/1024/1440 px; verify map tiles, image URLs, forms and no overflow. Run lint and review legacy code separately. No browser test was executed in the authoring environment.

## Deferred / not production-certified
- Actual SMTP/email service, uploaded avatar storage, email ownership verification, distributed rate limiter, full session replay review and production deployment. Original server intentionally refuses console/local drivers in production.
- AI assistant chat, PDF export endpoint, live OpenTripMap/geocoding, real navigation routes, full worldwide destination coverage, automatic insertion of weather alternatives, multi-day schedule optimization and destination-local timezone conversion. These were not implemented. Alternative weather suggestions are advisory; itinerary must be edited by user. Notifications are generated on trip creation and overspend on adding expenses; no scheduled reminders yet.
- Pagination for trips and expenses, automated end-to-end/browser coverage, full accessibility audit, dependency security audit, database load tests, real provider tests and all API contract reconciliation remain open. Original frontend sources should be reconciled with team branches before merging.
