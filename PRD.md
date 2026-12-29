# Product Requirements Document (PRD) — Maps Scraper Console

- **Product Name:** Maps Scraper Console (Standalone Local Google Maps Scraper & Location Intelligence Platform)
- **Author / Owner:** Daniel
- **Version:** 2.0
- **Last Updated:** 2026-12-29
- **Status:** Production-ready (Local / Shared LAN Deployment)

---

## 1. Product Overview & Goals

**Maps Scraper Console** is a self-hosted, standalone Google Maps scraping and location intelligence web application (with CLI support) that runs locally using Node.js and a locally installed Chrome browser—requiring **no Apify account or external scraping API fees**.

### Core Objectives
1. **Zero-Dependency Local Scraping:** Extract Google Maps business leads and reviews locally via `playwright-core` + local Google Chrome, with real-time Server-Sent Events (SSE) streaming and CSV/JSON export.
2. **Speed & Zero Redundancy:** Maintain a shared global master database (`data/places-db.json`) so previously scraped places are reused instantly across users, while still allowing on-demand live re-checks that compare **old vs. updated** data field-by-field.
3. **Visual Location Intelligence:** Provide interactive maps for picking target scrape areas, showing the user's live location, overlaying multiple scrape runs on one map, and analyzing regional demographics (population, regional GDP/PDRB, campus & housing density, and AI-generated narratives with verified sources).
4. **Safe Multi-User Sharing (RBAC):** Enable the owner to share access with friends/team members using dynamic Role-Based Access Control (`superadmin`, `admin`, `general_user`, and custom roles), configurable per-role quotas, strict Super Admin protection, and isolated per-user scrape histories.
5. **Enterprise Console UX:** Deliver a 100% full-width Google Cloud Console-inspired interface with dedicated views, split-screen login, and persistent Light/Dark mode.

---

## 2. System Architecture & Tech Stack

### Tech Stack
| Layer | Technology | Purpose |
|---|---|---|
| **Runtime** | Node.js (v18+, tested on v24, ESM) | Backend server, CLI, built-in `node:crypto` (`scryptSync`, `timingSafeEqual`) |
| **Web Server** | Express 5 (`express`) | REST API, SSE job streaming, static file hosting |
| **Browser Automation** | `playwright-core` + local Google Chrome | Headless/headed Google Maps scraping without downloading bundled browsers |
| **Frontend** | Vanilla HTML5, CSS3, ES Modules | Zero-build, fast, Google Cloud Console-inspired UI |
| **Mapping** | Leaflet (`leaflet`, served locally via `/vendor/leaflet`) + OpenStreetMap tiles | Interactive Target Area Picker, Results Map, Multi-Run Overlay |
| **Geo & Stats APIs** | Nominatim (reverse geocode), Overpass API (campuses & housing), Wikidata + BPS Indonesia reference | Location naming and regional demographic/economic metrics |
| **AI Narrative (Optional)** | Gemini API (`gemini-2.5-flash`) or OpenAI API (`gpt-4o-mini`) + rule-based fallback | Automated Indonesian market & location potential narrative |
| **Storage** | Atomic JSON databases (`data/*.json`) + CSV/JSON run exports (`output/`) | Transparent, portable, zero-setup local persistence |

### High-Level Architecture

```mermaid
flowchart TB
    User["Browser UI (Light/Dark Console + Leaflet)"] -->|HTTP / SSE + HttpOnly Cookie| Server["Express Server (src/server.js)"]
    CLI["CLI Runner (src/cli.js)"] --> Scraper["Playwright Engine (src/scraper.js)"]

    Server --> Auth["RBAC & Sessions (src/auth.js)"]
    Server --> Scraper
    Server --> Store["Master DB & Diff Engine (src/store.js)"]
    Server --> Stats["Area Stats & AI Narrative (src/area-stats.js)"]
    Server --> Export["Run History & CSV/JSON (src/export.js)"]

    Scraper -->|Local Chrome| GMaps["Google Maps"]
    Stats --> Overpass["OSM Overpass API"]
    Stats --> WikiBPS["Wikidata + BPS Reference"]
    Stats --> AI["Gemini / OpenAI API (Optional)"]

    Auth --> UsersDB[("data/users-db.json")]
    Store --> PlacesDB[("data/places-db.json")]
    Stats --> StatsDB[("data/area-stats-db.json")]
    Export --> OutputDir[("output/*.json & *.csv")]
```

---

## 3. Repository Structure

| Path | Responsibility |
|---|---|
| `src/server.js` | Express app, `.env` loader, auth/RBAC middleware wiring, REST + SSE endpoints, startup DB sync & admin bootstrap |
| `src/auth.js` | Scrypt password hashing, `HttpOnly` session store, dynamic Roles CRUD, per-role daily quota tracking, Super Admin protection |
| `src/scraper.js` | Playwright scraping for Places & Reviews, consent handling, CAPTCHA detection, coordinate search (`/@lat,lng,zoomz`), fast cache reuse |
| `src/store.js` | Global master place database (`data/places-db.json`), `placeKey` extraction, auto-categorization, old-vs-new field diffing, user-scoped queries |
| `src/area-stats.js` | Reverse-geocoded region analytics (Wikidata, BPS Indonesia, Overpass API), Gemini/OpenAI/fallback narrative, persistent stats cache (`data/area-stats-db.json`) |
| `src/export.js` | RFC 4180 CSV/JSON export, per-user run history listing & saving to `output/` |
| `src/chrome.js` | Cross-platform local Chrome/Chromium/Brave/Edge executable auto-detection (`CHROME_PATH` override) |
| `src/cli.js` | Terminal CLI for scraping places and reviews (`npm run scrape`) |
| `public/index.html` | Split-screen Login page + 100% full-width Console shell (`#viewScraper`, `#viewExplorer`, `#viewUsers`) |
| `public/styles.css` | Light & Dark CSS token system (`data-theme`), Google Console styling, dark-mode Leaflet controls, responsive layouts |
| `public/app.js` | Client state management, SSE streaming, Leaflet maps (Picker + Results + Multi-Run Overlay), Area Stats UI, RBAC/IAM management UI |
| `public/assets/login-hero.jpg` | Custom isometric geospatial illustration for the split-screen login page |
| `.env.example` | Template for `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `GEMINI_API_KEY`, `OPENAI_API_KEY`, `PORT`, `CHROME_PATH` |
| `LOCAL_SETUP.md` | Quick-start guide for running locally |
| `PRD.md` | This Product Requirements Document |

---

## 4. Functional Requirements

### 4.1 Standalone Google Maps Scraper (Places & Reviews)
- **Places Scraping:**
  - Accepts `query`, `maxResults` (1–200, bounded by role limit), `headless` toggle, `skipExisting`, `compareUpdates`, and optional `location` (`{ latitude, longitude, zoom, label, source }`).
  - When `location` is supplied, opens `https://www.google.com/maps/search/<query>/@<lat>,<lng>,<zoom>z?hl=en` to center results directly on the selected area.
  - Scrolls `div[role="feed"]`, collects unique `/maps/place/` URLs, and extracts: `name`, `category`, `rating`, `reviewCount`, `priceLevel`, `address`, `phone`, `website`, `plusCode`, `hours`, `latitude`, `longitude`, `placeUrl`.
- **Reviews Scraping:**
  - Accepts a Google Maps place URL, `maxReviews` (1–300, bounded by role limit), `sortBy` (`newest`, `relevant`, `highest`, `lowest`), and `headless`.
  - Expands truncated review text (`More` buttons) and extracts `placeName`, `author`, `rating`, `date`, `text`, `ownerResponse`, `reviewId`.
- **Resilience & Safety:**
  - Handles Google cookie/consent screens automatically.
  - Detects `/sorry/` or CAPTCHA pages and stops cleanly with a clear user-facing error (never attempts to bypass CAPTCHAs).
  - Supports graceful mid-run cancellation via `AbortController` (`POST /api/jobs/:jobId/cancel`) and saves partial results.

### 4.2 Fast Global Cache Reuse & Old-vs-New Data Comparison
- **Unique Place Identity (`placeKey`):** Derived in priority order from Google Place ID (`pid:ChIJ...`), hex CID (`cid:0x...:0x...`), URL slug + rounded coordinates, or normalized `name::address`.
- **Fast Mode (Default — `skipExisting: true, compareUpdates: false`):**
  - Places already in the **current user's** history are skipped before opening their detail page.
  - Places already scraped by **another user** (present in `data/places-db.json`) are **reused instantly from cache** (0ms, no Google Maps request), tagged `changeStatus: "cached"`, `reusedFromCache: true`, and linked to the current user via `scrapedBy[]`.
- **Compare & Refresh Mode (`compareUpdates: true`):**
  - Re-scrapes discovered places live and compares **9 tracked fields** (`name`, `category`, `rating`, `reviewCount`, `priceLevel`, `address`, `phone`, `website`, `hours`) against stored values.
  - Preserves existing non-empty fields if a live scrape omits them.
  - Records `changeStatus` (`new` | `updated` | `unchanged`), `lastChanges` (`[{ field, oldValue, newValue }]`), and a rolling 10-entry `changeHistory` with timestamps and actor username.
  - Surfaces **`Updated (N)`** and **`Cached`** badges, inline `old → new` diff details, live console diff logs, and an **`Updated`** filter chip in the Explorer table.

### 4.3 Automatic Categorization & Master Database
- Every scraped place is automatically assigned:
  - **`autoCategory`:** Normalized Google Maps category, or inferred from name/query if empty (`Uncategorized` fallback).
  - **`autoGroup`:** High-level business vertical (`Health & Medical`, `Food & Beverage`, `Meat, Poultry & Fresh Supply`, `Beauty & Wellness`, `Automotive & Repair`, `Property & Construction`, `Hospitality & Travel`, `Education`, `Retail & Shopping`, `Professional Services`, `Other`) using bilingual (Indonesian + English) keyword rules.
- On server startup (and via `POST /api/places/sync`), all `output/*.json` place runs are automatically synced into `data/places-db.json`.

### 4.4 Interactive Mapping & Multi-Run Overlay
- **Target Area Map (Always Visible in Scraper View):**
  - Side-by-side inside `runner-panel` (left: controls & Selected Location card; right: always-visible Leaflet map).
  - Displays a **3-step instruction strip** directly above the map explaining how to select a location.
  - Shows the user's live GPS position as a **pulsing blue dot** (`Your Location` — clickable to select) and the chosen scrape center as a **draggable red pin** (`Selected Point`) with a dynamic translucent radius circle (`~2 km`, `~5 km`, `~10 km`, `~20 km`).
  - Reverse-geocodes selected coordinates via `GET /api/reverse-geocode` (Nominatim) to display area name, full address, coordinates, and radius.
- **Data Explorer Display Modes (`Table | Map | Split`):**
  - **Table:** Full-width filterable data table with instant search, category dropdown, and filter chips (`All`, `Updated`, `No Website`, `Rating < 4.0`, `Has Phone`).
  - **Map:** Full-height interactive Leaflet map with color-coded pins, rich business popups, `◎ My Location` button, and `Fit All Pins`.
  - **Split:** Side-by-side Table (left) and sticky Map (right).
- **Scrape History Multi-Run Map Overlay:**
  - The **History** tab lists runs with checkboxes and distinct color dots.
  - Checking multiple runs (or clicking **🗺️ Overlay All on Map**) stacks all selected runs onto **one unified map**, displaying a color-coded **Overlay Legend Bar** with per-run counts and `×` remove buttons, plus dashed target-area circles for runs that had target coordinates.

### 4.5 Area Intelligence, Regional Statistics & AI Narrative
- Triggered automatically when a user selects a target location (or changes radius) on the Scraper map, and cached permanently in `data/area-stats-db.json` keyed by `area_<lat3>_<lng3>_<radius>`.
- **Metrics Collected (with Verified Sources):**
  1. **Total Penduduk (Population):** City/regency entity from **Wikidata** (`P1082`) with fallback to **BPS Indonesia** provincial projection reference (2023).
  2. **PDB / PDRB Daerah (Regional GDP):** **Wikidata** (`P2131`) or **BPS Indonesia** PDRB ADHB 2023 provincial reference.
  3. **Jumlah Kampus & Hunian:** Live **OpenStreetMap Overpass API** (`out count` + sample names, with automatic backup mirror `overpass.kumi.systems`) counting `amenity=university|college`, `landuse=residential`, and `building=apartments|dormitory` within the selected radius.
  4. **Narasi Analisis Lokasi (AI):** Calls **Gemini API** (`GEMINI_API_KEY`) or **OpenAI API** (`OPENAI_API_KEY`) with strictly grounded verified metrics to produce an actionable Indonesian market narrative; falls back to a factual data-driven summary when no API key is configured.
- Includes clickable source links, a **Riwayat Statistik Tersimpan** selector dropdown, and a **↻ Refresh Statistik** button.

### 4.6 Dynamic RBAC, Authentication & Per-User Isolation
- **Authentication:**
  - Passwords hashed with `crypto.scryptSync` + 16-byte random salt, verified with `crypto.timingSafeEqual`.
  - Sessions stored server-side with 7-day TTL and delivered via `HttpOnly; SameSite=Lax` cookie (`gm_session`).
  - Default `superadmin` account (`admin` / `admin123`, configurable via `ADMIN_USERNAME` / `ADMIN_PASSWORD` in `.env`) is created automatically on first run.
- **Granular Permissions (7):**
  - `data:read`, `data:export`, `scrape:run`, `stats:analyze`, `db:sync`, `users:manage`, `roles:manage`.
- **Built-in & Custom Roles:**
  - **`superadmin` (Protected):** All permissions, all limits = `0` (unlimited). Cannot be edited or deleted.
  - **`admin` (Editable):** Default permissions `data:read`, `data:export`, `scrape:run`, `stats:analyze`, `db:sync`, `users:manage`; default limits `100` places, `150` reviews, `50` daily scrapes, `50` daily stats.
  - **`general_user` (Editable):** Default permissions `data:read`, `data:export`, `scrape:run`, `stats:analyze`; default limits `20` places, `30` reviews, `5` daily scrapes, `10` daily stats.
  - **Custom Roles:** Anyone with `roles:manage` (Super Admin by default) can create, update, or delete custom roles with any combination of permissions and limits.
- **Strict Super Admin Protection Rules:**
  - Non-Super Admin users (including `admin`) **cannot** delete a `superadmin`, reset/change a `superadmin`'s password, demote/disable a `superadmin`, or create/promote a `superadmin` (enforced via `403 Forbidden` on backend and `🔒 Protected` in UI).
  - The last active `superadmin` cannot be deleted, disabled, or demoted.
- **Per-User History Isolation:**
  - Every run stores `ownerUserId` and `ownerUsername`.
  - Non-Super Admin users only see their own runs (`GET /api/runs`) and their own collected places/categories (`GET /api/places`, `GET /api/categories`). Accessing or exporting another user's run returns `403 Forbidden`.
  - `superadmin` can inspect all runs (labeled with `@username`).

### 4.7 UI/UX & Theme System
- **Split-Screen Login Page:** Custom geospatial hero artwork (`/assets/login-hero.jpg`), feature badges, username/password form with Show/Hide toggle, Light/Dark switch, and **"Created by Daniel"** branding.
- **100% Full-Width Console Layout:** Sticky topbar, fixed left sidebar (`Scraper`, `Administration`, `Database & History`), and dedicated non-overlapping views (`#viewScraper`, `#viewExplorer`, `#viewUsers`).
- **Light & Dark Theme Switch:** Explicit toggle button in both the Login screen and Console topbar, persisted in `localStorage` (`gm_theme`), applied pre-paint to prevent theme flash, with dark-mode styling for Leaflet popups, zoom controls, and tiles.

---

## 5. Data Models & Local Storage Schemas

All persistent state is stored under `data/` and `output/` (both git-ignored).

### 5.1 `data/places-db.json`
```json
{
  "version": 1,
  "updatedAt": "2026-12-29T05:00:00.000Z",
  "places": {
    "pid:ChIJ...": {
      "placeKey": "pid:ChIJ...",
      "name": "Jo's Coffee",
      "category": "Coffee shop",
      "autoCategory": "Coffee shop",
      "autoGroup": "Food & Beverage",
      "rating": 4.5,
      "reviewCount": 2050,
      "address": "1300 S Congress Ave, Austin, TX",
      "phone": "+1 512-852-2300",
      "website": "https://www.joscoffee.com/",
      "latitude": 30.2510458,
      "longitude": -97.7493717,
      "placeUrl": "https://www.google.com/maps/place/...",
      "sourceQueries": ["coffee shops in Austin TX"],
      "scrapedBy": ["<userId-1>", "<userId-2>"],
      "firstScrapedBy": "admin",
      "firstScrapedAt": "2026-12-28T08:10:06.000Z",
      "lastScrapedAt": "2026-12-29T05:00:00.000Z",
      "changeStatus": "updated",
      "lastChanges": [
        { "field": "rating", "oldValue": 4.4, "newValue": 4.5 }
      ],
      "changeHistory": [
        { "at": "2026-12-29T05:00:00.000Z", "by": "admin", "changes": [...] }
      ]
    }
  }
}
```

### 5.2 `data/users-db.json`
```json
{
  "version": 2,
  "updatedAt": "2026-12-29T05:00:00.000Z",
  "roles": {
    "superadmin": { "id": "superadmin", "name": "Super Admin", "system": true, "protected": true, "permissions": [...], "limits": { "maxPlacesPerScrape": 0, "maxReviewsPerScrape": 0, "dailyScrapeLimit": 0, "dailyAreaStatsLimit": 0 } },
    "admin": { "...": "..." },
    "general_user": { "...": "..." }
  },
  "users": [
    {
      "id": "<uuid>",
      "username": "admin",
      "displayName": "Super Admin",
      "role": "superadmin",
      "active": true,
      "salt": "<hex>",
      "passwordHash": "<scrypt-hex>",
      "createdAt": "...",
      "lastLoginAt": "..."
    }
  ],
  "usage": {
    "<userId>": {
      "2026-12-29": { "scrapes": 2, "areaStats": 1 }
    }
  }
}
```

### 5.3 `data/area-stats-db.json`
Stores cached regional analysis records keyed by `area_<lat3>_<lng3>_<radius>`, containing `population`, `gdp`, `poi` (`campuses`, `residentialZones`, `apartments`, `totalHousing`, samples), `narrative` (`text`, `provider`, `model`, `aiGenerated`), and `sources[]`.

---

## 6. API Contract Reference

| Method & Endpoint | Permission | Description |
|---|---|---|
| `GET /api/health` | Public | Server & local Chrome detection status |
| `POST /api/auth/login` | Public | Authenticate user, set `gm_session` `HttpOnly` cookie |
| `POST /api/auth/logout` | Public | Destroy session & clear cookie |
| `GET /api/auth/me` | Authenticated | Return current user, role limits, today's usage, roles list |
| `POST /api/auth/change-password` | Authenticated | Change own password |
| `GET /api/roles` | Authenticated | List all roles & available permission definitions |
| `POST /api/roles` | `roles:manage` | Create a custom role with permissions & limits |
| `PATCH /api/roles/:id` | `roles:manage` | Update permissions & limits of a non-superadmin role |
| `DELETE /api/roles/:id` | `roles:manage` | Delete an unused custom role |
| `GET /api/users` | `users:manage` | List all users (sanitized, no password hashes) |
| `POST /api/users` | `users:manage` | Create user (only `superadmin` can create `superadmin`) |
| `PATCH /api/users/:id` | `users:manage` | Update user role/status/password (`superadmin` protected) |
| `DELETE /api/users/:id` | `users:manage` | Delete user (`superadmin` & self protected) |
| `GET /api/places` | `data:read` | Query saved places (user-scoped for non-superadmin) |
| `GET /api/categories` | `data:read` | Auto-category & auto-group counts (user-scoped) |
| `POST /api/places/sync` | `db:sync` | Sync `output/*.json` runs into `data/places-db.json` |
| `GET /api/runs` | `data:read` | List scrape runs (user-scoped for non-superadmin) |
| `GET /api/runs/:id` | `data:read` | Get full run details (`403` if owned by another user) |
| `GET /api/runs/:id/export` | `data:export` | Download run as CSV or JSON (`?format=csv\|json`) |
| `POST /api/jobs/places` | `scrape:run` | Start async places scrape (enforces `maxPlacesPerScrape` & `dailyScrapeLimit`) |
| `POST /api/jobs/reviews` | `scrape:run` | Start async reviews scrape (enforces `maxReviewsPerScrape` & `dailyScrapeLimit`) |
| `GET /api/jobs/:jobId/stream` | `scrape:run` | SSE stream (`progress`, `item`, `done`, `error`) |
| `POST /api/jobs/:jobId/cancel` | `scrape:run` | Abort active scrape job |
| `GET /api/reverse-geocode` | `data:read` | Reverse geocode `lat`/`lng` via Nominatim |
| `GET /api/area-stats` | `data:read` | List saved regional statistics records |
| `GET /api/area-stats/:id` | `data:read` | Get a specific cached regional statistics record |
| `POST /api/area-stats/analyze` | `stats:analyze` | Analyze or load cached area stats + AI narrative (enforces `dailyAreaStatsLimit` on non-cached runs) |

---

## 7. Configuration & Local Operations

### Environment Variables (`.env`)
Copy `.env.example` to `.env`:
- `PORT=3000` — Server port
- `CHROME_PATH=...` — Optional override if Chrome is in a non-standard location
- `ADMIN_USERNAME=admin` / `ADMIN_PASSWORD=...` — Initial Super Admin credentials (used only when `data/users-db.json` does not yet exist)
- `GEMINI_API_KEY=...` (`GEMINI_MODEL=gemini-2.5-flash`) — Enables Gemini AI narratives
- `OPENAI_API_KEY=...` (`OPENAI_MODEL=gpt-4o-mini`) — Enables OpenAI narratives

### Commands
```bash
npm install                                      # Install Express, Playwright-core, Leaflet
npm start                                        # Start web console at http://localhost:3000
npm run dev                                      # Start with auto-reload (node --watch)
npm run scrape -- "dentists in Austin TX" --max 20
npm run scrape -- --reviews "<maps-url>" --max 30 --sort newest
```

---

## 8. Maintenance & Future Roadmap

### Maintenance Checklist
1. **Google Maps DOM Selectors (`src/scraper.js`):** Google periodically changes class names (e.g., `h1.DUwDvf`, `.F7nice`, `div[data-review-id].jftiEf`). Keep extraction isolated in `extractPlaceDetails` and `scrapeReviews` for fast updates.
2. **Backups:** Periodically back up `data/` (`places-db.json`, `users-db.json`, `area-stats-db.json`) and `output/`. All JSON writes use atomic `.tmp` + rename to prevent corruption.
3. **Sharing Over Network:** If exposing beyond `localhost` (e.g., via Cloudflare Tunnel, Tailscale, or Nginx), place the server behind HTTPS and add `; Secure` to the session cookie in `src/auth.js`.
4. **Updating BPS Reference Data (`src/area-stats.js`):** Update `BPS_PROVINCE_REF` annually when BPS publishes new PDRB/population figures, or expand with city/regency-level BPS tables.

### Potential Future Enhancements
- Migrate JSON stores to SQLite (`node:sqlite`) or PostgreSQL when scaling beyond ~50,000 places or high concurrent multi-user traffic.
- Persistent session store (currently in-memory, so server restarts require re-login).
- Scheduled recurring scrapes (cron) with webhook/email alerts for review monitoring or place-change diffs.
- City/kabupaten-level BPS API integration (`webapi.bps.go.id`) for granular Indonesian municipal statistics.
