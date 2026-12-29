#!/usr/bin/env node
import { saveRunOutput } from './export.js';
import { scrapePlaces, scrapeReviews } from './scraper.js';
import { getKnownPlaceKeys, syncFromOutputDir, upsertPlaces } from './store.js';

function printHelp() {
  console.log(`
Google Maps Local Scraper CLI

Usage:
  npm run scrape -- "<search query>" [--max 20] [--headed] [--include-existing]
  npm run scrape -- --reviews "<google maps place url>" [--max 30] [--sort newest|relevant|highest|lowest] [--headed]

Examples:
  npm run scrape -- "dentists in Austin TX" --max 15
  npm run scrape -- "coffee shops in Jakarta" --max 10 --headed
  npm run scrape -- --reviews "https://www.google.com/maps/place/..." --max 25 --sort newest
`);
}

function parseArgs(argv) {
  const args = {
    mode: 'places',
    query: '',
    placeUrl: '',
    max: 20,
    sort: 'newest',
    headless: true,
    skipExisting: true,
  };

  const positional = [];
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--help' || token === '-h') {
      args.help = true;
    } else if (token === '--headed') {
      args.headless = false;
    } else if (token === '--include-existing') {
      args.skipExisting = false;
    } else if (token === '--reviews') {
      args.mode = 'reviews';
      args.placeUrl = argv[i + 1] || '';
      i += 1;
    } else if (token === '--max' || token === '-m') {
      args.max = Number(argv[i + 1]) || 20;
      i += 1;
    } else if (token === '--sort') {
      args.sort = argv[i + 1] || 'newest';
      i += 1;
    } else {
      positional.push(token);
    }
  }

  if (args.mode === 'places') {
    args.query = positional.join(' ').trim();
  }
  return args;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || (args.mode === 'places' && !args.query) || (args.mode === 'reviews' && !args.placeUrl)) {
    printHelp();
    process.exit(args.help ? 0 : 1);
  }

  const controller = new AbortController();
  process.on('SIGINT', () => {
    console.log('\nStopping scrape...');
    controller.abort();
  });

  if (args.mode === 'places') {
    syncFromOutputDir();
    const knownPlaceKeys = args.skipExisting ? getKnownPlaceKeys() : new Set();

    const items = await scrapePlaces({
      query: args.query,
      maxResults: args.max,
      headless: args.headless,
      skipExisting: args.skipExisting,
      knownPlaceKeys,
      signal: controller.signal,
      onProgress: (msg) => console.log(`[places] ${msg}`),
    });

    const dbStats = upsertPlaces(items, { query: args.query });
    const saved = saveRunOutput({
      mode: 'places',
      label: args.query,
      items,
      meta: { query: args.query, maxResults: args.max, skippedExisting: items.skippedExisting || 0 },
    });

    console.log(`\nDone! Scraped ${items.length} new places (skipped ${items.skippedExisting || 0} existing).`);
    console.log(`Master DB: ${dbStats.total} total unique places (+${dbStats.added} new).`);
    console.log(`JSON: ${saved.jsonPath}`);
    console.log(`CSV:  ${saved.csvPath}\n`);
  } else {
    const items = await scrapeReviews({
      placeUrl: args.placeUrl,
      maxReviews: args.max,
      sortBy: args.sort,
      headless: args.headless,
      signal: controller.signal,
      onProgress: (msg) => console.log(`[reviews] ${msg}`),
    });

    const saved = saveRunOutput({
      mode: 'reviews',
      label: items[0]?.placeName || 'place-reviews',
      items,
      meta: { placeUrl: args.placeUrl, maxReviews: args.max, sortBy: args.sort },
    });

    console.log(`\nDone! Scraped ${items.length} reviews.`);
    console.log(`JSON: ${saved.jsonPath}`);
    console.log(`CSV:  ${saved.csvPath}\n`);
  }
}

main().catch((err) => {
  console.error(`\nError: ${err.message}`);
  process.exit(1);
});
