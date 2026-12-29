# Running Locally (Standalone Google Maps Scraper)

This project includes a standalone local Google Maps scraper powered by Node.js, Express, and `playwright-core` using your locally installed Google Chrome — no Apify account or API key required.

## Prerequisites

- **Node.js** v18+ (tested on v24)
- **Google Chrome** (or Chromium/Brave/Edge). Auto-detected on macOS, Linux, and Windows, or override with `CHROME_PATH=/path/to/chrome`.

## 1. Install Dependencies

```bash
npm install
```

## 2. Run the Local Web Dashboard

```bash
npm start
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

From the dashboard you can:
- **Scrape Places & Leads**: Search any query (e.g., `"dentists in Austin TX"`) and stream business names, categories, ratings, review counts, phones, websites, addresses, and GPS coordinates in real time.
- **Interactive Location Map Preview**: Automatically opens an interactive Leaflet/OpenStreetMap preview after a places scrape completes (or when loading a saved run), pinning all scraped locations with color-coded markers, business detail popups, filter sync, and row-to-map locate buttons.
- **Filter Leads**: One-click filters for **No Website**, **Rating < 4.0**, **Has Phone**, or full-text search.
- **Scrape Reviews**: Click **Reviews** on any scraped place (or paste any Google Maps place URL) to extract reviewer names, star ratings, dates, review text, and owner replies.
- **Export & History**: Download filtered or full results as **CSV** or **JSON**. Every completed run is automatically saved in `output/`.

To change the port:

```bash
PORT=4000 npm start
```

## 3. Run from the CLI

Scrape places:

```bash
npm run scrape -- "dentists in Austin TX" --max 20
```

Scrape reviews for a place URL:

```bash
npm run scrape -- --reviews "https://www.google.com/maps/place/..." --max 30 --sort newest
```

Add `--headed` to watch Chrome run visibly (helpful if Google displays a region/consent prompt):

```bash
npm run scrape -- "coffee shops in Austin TX" --max 10 --headed
```

Outputs are automatically saved as both `.json` and `.csv` in `output/`.
