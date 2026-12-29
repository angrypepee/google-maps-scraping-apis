import { chromium } from 'playwright-core';
import { findChromeExecutable } from './chrome.js';
import { extractPlaceKey, extractPlaceKeyFromUrl } from './store.js';

function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new Error('Scrape cancelled by user.'));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new Error('Scrape cancelled by user.'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

function checkAborted(signal) {
  if (signal?.aborted) {
    throw new Error('Scrape cancelled by user.');
  }
}

async function launchBrowser({ headless = true } = {}) {
  const executablePath = findChromeExecutable();
  if (!executablePath) {
    throw new Error(
      'Could not find Google Chrome/Chromium on this machine. Set CHROME_PATH in your environment to your Chrome executable.'
    );
  }

  return chromium.launch({
    executablePath,
    headless,
    args: [
      '--disable-blink-features=AutomationControlled',
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--lang=en-US',
    ],
  });
}

async function handleConsentIfPresent(page, onProgress) {
  const url = page.url();
  if (url.includes('consent.google.com')) {
    onProgress?.('Handling Google consent screen...');
    const acceptBtn = page
      .locator('button:has-text("Accept all"), button:has-text("I agree"), form[action*="consent"] button')
      .first();
    if (await acceptBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
      await acceptBtn.click();
      await page.waitForLoadState('domcontentloaded', { timeout: 10000 }).catch(() => {});
    }
  }
}

async function assertNoCaptcha(page) {
  const url = page.url();
  if (url.includes('/sorry/') || url.includes('google.com/sorry')) {
    throw new Error(
      'Google presented an unusual traffic / CAPTCHA check. Stopping cleanly — try again later or run with Headless disabled.'
    );
  }
  const hasCaptcha = await page
    .locator('iframe[src*="recaptcha"], #captcha-form, text="unusual traffic"')
    .first()
    .isVisible({ timeout: 500 })
    .catch(() => false);
  if (hasCaptcha) {
    throw new Error(
      'Google presented a CAPTCHA / verification check. Stopping cleanly — try again later or run with Headless disabled.'
    );
  }
}

function parseCoordsFromUrl(url) {
  const placeMatch = url.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
  if (placeMatch) {
    return { latitude: Number(placeMatch[1]), longitude: Number(placeMatch[2]) };
  }
  const atMatch = url.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (atMatch) {
    return { latitude: Number(atMatch[1]), longitude: Number(atMatch[2]) };
  }
  return { latitude: null, longitude: null };
}

function withEnglishLocale(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (!parsed.searchParams.has('hl')) {
      parsed.searchParams.set('hl', 'en');
    }
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

async function extractPlaceDetails(page) {
  const data = await page.evaluate(() => {
    const textOf = (sel) => {
      const el = document.querySelector(sel);
      return el ? el.textContent.trim() : '';
    };

    const name = textOf('h1.DUwDvf') || textOf('h1');
    const category = textOf('button[jsaction*="category"]') || textOf('button.DkEaL');

    let rating = null;
    let reviewCount = null;
    const ratingBlock = document.querySelector('.F7nice');
    if (ratingBlock) {
      const ratingEl = ratingBlock.querySelector('span[aria-hidden="true"]');
      if (ratingEl) {
        const parsed = parseFloat(ratingEl.textContent.replace(',', '.'));
        if (!Number.isNaN(parsed)) rating = parsed;
      }
      const reviewsSpan = ratingBlock.querySelector('span[aria-label*="review"]');
      if (reviewsSpan) {
        const label = reviewsSpan.getAttribute('aria-label') || '';
        const m = label.replace(/,/g, '').match(/(\d+)/);
        if (m) reviewCount = parseInt(m[1], 10);
      } else {
        const m = ratingBlock.textContent.replace(/,/g, '').match(/\((\d+)\)/);
        if (m) reviewCount = parseInt(m[1], 10);
      }
    }

    let priceLevel = '';
    const priceEl = document.querySelector('span[aria-label^="Price:"]');
    if (priceEl) {
      priceLevel = priceEl.textContent.trim();
    }

    const cleanInfoButton = (selector) => {
      const el = document.querySelector(selector);
      if (!el) return '';
      const aria = el.getAttribute('aria-label') || '';
      if (aria.includes(':')) {
        return aria.split(':').slice(1).join(':').trim();
      }
      return el.textContent.replace(/^[^\w+]+/, '').trim();
    };

    const address = cleanInfoButton('button[data-item-id="address"]');
    const phone = cleanInfoButton('button[data-item-id^="phone:tel:"]');
    const plusCode = cleanInfoButton('button[data-item-id="oloc"]');

    let website = '';
    const webEl = document.querySelector('a[data-item-id="authority"]');
    if (webEl) {
      website = webEl.getAttribute('href') || webEl.textContent.trim();
    }

    let hours = '';
    const hoursEl = document.querySelector('div[aria-label*="Hours"], span.ZDu9vd');
    if (hoursEl) {
      hours = (hoursEl.getAttribute('aria-label') || hoursEl.textContent || '')
        .replace(/\s+/g, ' ')
        .trim();
    }

    return {
      name,
      category,
      rating,
      reviewCount,
      priceLevel,
      address,
      phone,
      website,
      plusCode,
      hours,
    };
  });

  const currentUrl = page.url();
  const { latitude, longitude } = parseCoordsFromUrl(currentUrl);

  return {
    ...data,
    latitude,
    longitude,
    placeUrl: currentUrl,
  };
}

export async function scrapePlaces({
  query,
  maxResults = 20,
  headless = true,
  skipExisting = true,
  compareUpdates = false,
  knownPlaceKeys = new Set(),
  resolveGlobalCachedPlace = null,
  location = null,
  signal,
  onProgress,
  onItem,
}) {
  if (!query || !query.trim()) {
    throw new Error('Search query is required.');
  }

  const limit = Math.max(1, Math.min(Number(maxResults) || 20, 200));
  const shouldSkipOwn = Boolean(skipExisting) && !compareUpdates;
  const known = shouldSkipOwn && knownPlaceKeys instanceof Set ? knownPlaceKeys : new Set();
  onProgress?.(`Launching local Chrome (headless=${headless})...`);
  if (compareUpdates) {
    onProgress?.('Compare & refresh mode active: existing places will be re-checked and diffed against saved data.');
  } else if (shouldSkipOwn && known.size > 0) {
    onProgress?.(`Fast deduplication active: ${known.size} of your saved places will be skipped; global cache will be reused when available.`);
  }
  const browser = await launchBrowser({ headless });

  const items = [];
  let skippedExisting = 0;
  let reusedFromCache = 0;
  try {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 900 },
      locale: 'en-US',
      userAgent:
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    });
    const page = await context.newPage();

    const hasLocation =
      location &&
      typeof location.latitude === 'number' &&
      Number.isFinite(location.latitude) &&
      typeof location.longitude === 'number' &&
      Number.isFinite(location.longitude);
    const zoom = hasLocation ? Math.max(8, Math.min(Number(location.zoom) || 14, 18)) : null;

    const searchUrl = hasLocation
      ? `https://www.google.com/maps/search/${encodeURIComponent(query.trim())}/@${location.latitude},${location.longitude},${zoom}z?hl=en`
      : `https://www.google.com/maps/search/${encodeURIComponent(query.trim())}?hl=en`;

    if (hasLocation) {
      const locDesc = location.label
        ? `${location.label} (${location.latitude.toFixed(5)}, ${location.longitude.toFixed(5)}, ${zoom}z)`
        : `${location.latitude.toFixed(5)}, ${location.longitude.toFixed(5)} (${zoom}z)`;
      onProgress?.(`Opening Google Maps for "${query.trim()}" near ${locDesc}...`);
    } else {
      onProgress?.(`Opening Google Maps for "${query.trim()}"...`);
    }
    await page.goto(searchUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await sleep(2000, signal);

    await handleConsentIfPresent(page, onProgress);
    await assertNoCaptcha(page);

    // Wait for either the results feed or a direct place page
    await Promise.race([
      page.waitForSelector('div[role="feed"]', { timeout: 15000 }).catch(() => null),
      page.waitForSelector('h1.DUwDvf', { timeout: 15000 }).catch(() => null),
    ]);

    const feedLocator = page.locator('div[role="feed"]');
    const hasFeed = await feedLocator.isVisible({ timeout: 2000 }).catch(() => false);

    if (!hasFeed) {
      // Single direct place match
      const singleName = await page.locator('h1.DUwDvf').textContent().catch(() => '');
      if (singleName && singleName.trim()) {
        const directKey = extractPlaceKeyFromUrl(page.url());
        if (directKey && known.has(directKey)) {
          skippedExisting += 1;
          onProgress?.('Direct match already exists in local database — skipped.');
          items.skippedExisting = skippedExisting;
          return items;
        }
        onProgress?.('Found direct place match. Extracting details...');
        const detail = await extractPlaceDetails(page);
        const detailKey = extractPlaceKey(detail);
        if (detailKey && known.has(detailKey)) {
          skippedExisting += 1;
          onProgress?.(`"${detail.name}" already exists in local database — skipped.`);
          items.skippedExisting = skippedExisting;
          return items;
        }
        items.push(detail);
        onItem?.(detail, 1, 1);
        items.skippedExisting = skippedExisting;
        return items;
      }
      onProgress?.('No places found for this query.');
      items.skippedExisting = skippedExisting;
      return items;
    }

    onProgress?.(`Collecting up to ${limit} new place links from results feed...`);
    const placeUrls = new Set();
    const seenFeedUrls = new Set();
    const skippedKeys = new Set();
    const cachedItems = [];
    let stagnantRounds = 0;

    while (placeUrls.size + cachedItems.length < limit && stagnantRounds < 4) {
      checkAborted(signal);

      const hrefs = await page.evaluate(() => {
        const links = Array.from(document.querySelectorAll('div[role="feed"] a[href*="/maps/place/"]'));
        return links.map((a) => a.href).filter(Boolean);
      });

      const prevSeen = seenFeedUrls.size;
      for (const href of hrefs) {
        if (placeUrls.size + cachedItems.length >= limit) break;
        if (seenFeedUrls.has(href)) continue;
        seenFeedUrls.add(href);

        const urlKey = extractPlaceKeyFromUrl(href);
        if (urlKey && known.has(urlKey)) {
          skippedKeys.add(urlKey);
          continue;
        }
        // Fast global cache reuse (when another user already scraped this place and we're not forcing compareUpdates)
        if (!compareUpdates && urlKey && typeof resolveGlobalCachedPlace === 'function') {
          const cached = resolveGlobalCachedPlace(urlKey);
          if (cached) {
            reusedFromCache += 1;
            cachedItems.push(cached);
            items.push(cached);
            onItem?.(cached, items.length, limit);
            onProgress?.(`[cache] Reused saved data: ${cached.name}`);
            continue;
          }
        }
        placeUrls.add(href);
      }

      if (seenFeedUrls.size > prevSeen) {
        stagnantRounds = 0;
        const notes = [];
        if (reusedFromCache > 0) notes.push(`${reusedFromCache} reused from cache`);
        if (skippedKeys.size > 0) notes.push(`${skippedKeys.size} already in your history, skipped`);
        const suffix = notes.length ? ` (${notes.join(', ')})` : '';
        onProgress?.(`Discovered ${placeUrls.size + cachedItems.length}/${limit} places${suffix}...`);
      } else {
        stagnantRounds += 1;
      }

      const endReached = await page
        .locator('text="You\'ve reached the end of the list."')
        .isVisible({ timeout: 300 })
        .catch(() => false);
      if (endReached || placeUrls.size + cachedItems.length >= limit) break;

      await page.evaluate(() => {
        const feed = document.querySelector('div[role="feed"]');
        if (feed) feed.scrollBy(0, feed.scrollHeight);
      });
      await sleep(1600, signal);
    }

    skippedExisting = skippedKeys.size;
    const urlList = Array.from(placeUrls).slice(0, Math.max(0, limit - cachedItems.length));
    if (urlList.length === 0) {
      if (cachedItems.length > 0) {
        onProgress?.(
          `Completed instantly using ${cachedItems.length} cached place(s)${skippedExisting ? ` (${skippedExisting} already in your history)` : ''}.`
        );
      } else {
        onProgress?.(
          skippedExisting > 0
            ? `All ${skippedExisting} discovered places are already in your history. Enable "Compare & refresh" to check for updates.`
            : 'No new places found for this query.'
        );
      }
      items.skippedExisting = skippedExisting;
      items.reusedFromCache = reusedFromCache;
      return items;
    }

    onProgress?.(
      `Collected ${urlList.length} place URLs to scrape live${reusedFromCache ? ` (${reusedFromCache} already reused from cache)` : ''}${skippedExisting ? ` (${skippedExisting} skipped)` : ''}. Extracting details...`
    );

    for (let i = 0; i < urlList.length; i += 1) {
      checkAborted(signal);
      const targetUrl = withEnglishLocale(urlList[i]);
      try {
        await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 25000 });
        await page.waitForSelector('h1.DUwDvf, h1', { timeout: 10000 }).catch(() => {});
        await sleep(700, signal);
        await assertNoCaptcha(page);

        const detail = await extractPlaceDetails(page);
        const detailKey = extractPlaceKey(detail);
        if (detailKey && known.has(detailKey)) {
          skippedExisting += 1;
          onProgress?.(`[${i + 1}/${urlList.length}] Skipped (already in your history): ${detail.name}`);
          continue;
        }
        if (detail.name) {
          if (detailKey && shouldSkipOwn) known.add(detailKey);
          items.push(detail);
          onItem?.(detail, items.length, cachedItems.length + urlList.length);
          onProgress?.(`[${i + 1}/${urlList.length}] Scraped: ${detail.name}`);
        }
      } catch (err) {
        if (err.message.includes('cancelled') || err.message.includes('CAPTCHA')) {
          throw err;
        }
        onProgress?.(`[${i + 1}/${urlList.length}] Skipped due to error: ${err.message}`);
      }
    }

    items.skippedExisting = skippedExisting;
    items.reusedFromCache = reusedFromCache;
    return items;
  } finally {
    await browser.close().catch(() => {});
  }
}

export async function scrapeReviews({
  placeUrl,
  maxReviews = 30,
  sortBy = 'newest',
  headless = true,
  location = null,
  signal,
  onProgress,
  onItem,
}) {
  if (!placeUrl || !placeUrl.includes('google.com/maps')) {
    throw new Error('A valid Google Maps place URL is required.');
  }

  const limit = Math.max(1, Math.min(Number(maxReviews) || 30, 300));
  onProgress?.(`Launching local Chrome (headless=${headless})...`);
  const browser = await launchBrowser({ headless });

  try {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 900 },
      locale: 'en-US',
      userAgent:
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    });
    const page = await context.newPage();

    onProgress?.('Opening Google Maps place page...');
    await page.goto(withEnglishLocale(placeUrl.trim()), { waitUntil: 'domcontentloaded', timeout: 30000 });
    await sleep(2000, signal);
    await handleConsentIfPresent(page, onProgress);
    await assertNoCaptcha(page);

    await page.waitForSelector('h1.DUwDvf, h1', { timeout: 15000 }).catch(() => {});
    const placeName = (await page.locator('h1.DUwDvf, h1').first().textContent().catch(() => ''))?.trim() || 'Unknown Place';
    onProgress?.(`Loaded "${placeName}". Opening Reviews tab...`);

    const reviewsTab = page.locator('button[role="tab"]:has-text("Reviews")').first();
    if (!(await reviewsTab.isVisible({ timeout: 6000 }).catch(() => false))) {
      throw new Error('Could not find the Reviews tab on this Google Maps page.');
    }
    await reviewsTab.click();
    await sleep(1800, signal);

    // Optional sorting
    if (sortBy && sortBy !== 'relevant') {
      const sortBtn = page.locator('button[aria-label="Sort reviews"], button:has-text("Sort")').first();
      if (await sortBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
        await sortBtn.click();
        await sleep(600, signal);
        const sortLabelMap = {
          newest: 'Newest',
          highest: 'Highest rating',
          lowest: 'Lowest rating',
        };
        const targetLabel = sortLabelMap[sortBy];
        if (targetLabel) {
          const option = page.locator(`div[role="menuitemradio"]:has-text("${targetLabel}")`).first();
          if (await option.isVisible({ timeout: 2000 }).catch(() => false)) {
            await option.click();
            onProgress?.(`Sorted reviews by ${targetLabel}.`);
            await sleep(1500, signal);
          }
        }
      }
    }

    onProgress?.(`Scrolling to collect up to ${limit} reviews...`);
    let stagnant = 0;
    let lastCount = 0;

    while (stagnant < 4) {
      checkAborted(signal);
      const count = await page.locator('div[data-review-id].jftiEf').count();
      if (count >= limit) break;
      if (count > lastCount) {
        lastCount = count;
        stagnant = 0;
        onProgress?.(`Loaded ${count}/${limit} reviews...`);
      } else {
        stagnant += 1;
      }

      await page.evaluate(() => {
        const containers = Array.from(document.querySelectorAll('div.m6QErb.DxyBCb'));
        const scrollable = containers.find((el) => el.scrollHeight > el.clientHeight) || containers[containers.length - 1];
        if (scrollable) scrollable.scrollBy(0, scrollable.scrollHeight);
      });
      await sleep(1400, signal);
    }

    // Expand truncated "More" buttons
    const moreButtons = page.locator('div[data-review-id].jftiEf button.w8nwRe');
    const moreCount = await moreButtons.count();
    for (let i = 0; i < Math.min(moreCount, limit); i += 1) {
      await moreButtons.nth(i).click().catch(() => {});
    }
    if (moreCount > 0) await sleep(400, signal);

    const reviews = await page.evaluate(
      ({ maxCount, businessName }) => {
        const nodes = Array.from(document.querySelectorAll('div[data-review-id].jftiEf')).slice(0, maxCount);
        return nodes.map((node) => {
          const reviewId = node.getAttribute('data-review-id') || '';
          const author = node.querySelector('.d4r55')?.textContent?.trim() || '';
          const ratingLabel = node.querySelector('span[role="img"][aria-label*="star"]')?.getAttribute('aria-label') || '';
          const ratingMatch = ratingLabel.match(/(\d+(?:\.\d+)?)/);
          const rating = ratingMatch ? Number(ratingMatch[1]) : null;
          const date = node.querySelector('.rsqaWe')?.textContent?.trim() || '';
          const text = node.querySelector('.wiI7pd')?.textContent?.trim() || '';
          const ownerResponse = node.querySelector('.CDe7pd .wiI7pd')?.textContent?.trim() || '';

          return {
            placeName: businessName,
            author,
            rating,
            date,
            text,
            ownerResponse,
            reviewId,
          };
        });
      },
      { maxCount: limit, businessName: placeName }
    );

    reviews.forEach((rev, idx) => onItem?.(rev, idx + 1, reviews.length));
    onProgress?.(`Extracted ${reviews.length} reviews for "${placeName}".`);
    return reviews;
  } finally {
    await browser.close().catch(() => {});
  }
}
