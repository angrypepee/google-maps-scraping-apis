import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import {
  analyzeAreaStatistics,
  getSavedAreaStat,
  listSavedAreaStats,
} from './area-stats.js';
import {
  ALL_PERMISSIONS,
  authenticateUser,
  changeOwnPassword,
  checkUserLimit,
  createRole,
  createSession,
  createUser,
  deleteRole,
  deleteUser,
  destroySession,
  ensureDefaultAdmin,
  getUserFromRequest,
  incrementUserUsage,
  listRoles,
  listUsers,
  parseCookies,
  requireAuth,
  requirePermission,
  SESSION_COOKIE_NAME,
  updateRole,
  updateUser,
} from './auth.js';
import { findChromeExecutable } from './chrome.js';
import { listSavedRuns, readSavedRun, saveRunOutput, toCsv } from './export.js';
import { scrapePlaces, scrapeReviews } from './scraper.js';
import {
  attachUserToCachedPlace,
  getCategorySummary,
  getKnownPlaceKeys,
  querySavedPlaces,
  syncFromOutputDir,
  upsertPlaces,
} from './store.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ENV_PATH = path.resolve(__dirname, '..', '.env');
if (fs.existsSync(ENV_PATH) && typeof process.loadEnvFile === 'function') {
  try {
    process.loadEnvFile(ENV_PATH);
  } catch {
    // Ignore malformed .env
  }
}
const PUBLIC_DIR = path.resolve(__dirname, '..', 'public');
const LEAFLET_DIR = path.resolve(__dirname, '..', 'node_modules', 'leaflet', 'dist');
const PORT = Number(process.env.PORT) || 3000;

const app = express();
app.use(express.json());
app.use('/vendor/leaflet', express.static(LEAFLET_DIR));
app.use(express.static(PUBLIC_DIR));

const jobs = new Map();

function createJob(mode, label) {
  const id = crypto.randomUUID();
  const controller = new AbortController();
  const job = {
    id,
    mode,
    label,
    status: 'running',
    logs: [],
    items: [],
    savedRun: null,
    error: null,
    controller,
    clients: new Set(),
  };
  jobs.set(id, job);
  return job;
}

function broadcast(job, event, data) {
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of job.clients) {
    res.write(payload);
  }
}

app.get('/api/health', (_req, res) => {
  const chromePath = findChromeExecutable();
  res.json({
    ok: true,
    chromeFound: Boolean(chromePath),
    chromePath,
  });
});

// ==================== AUTH & RBAC ENDPOINTS ====================

app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body || {};
  const user = authenticateUser(username, password);
  if (!user) {
    res.status(401).json({ error: 'Invalid username or password, or account disabled.' });
    return;
  }
  const token = createSession(user.id);
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${7 * 24 * 60 * 60}`
  );
  res.json({ ok: true, user });
});

app.post('/api/auth/logout', (req, res) => {
  const cookies = parseCookies(req.headers.cookie || '');
  destroySession(cookies[SESSION_COOKIE_NAME]);
  res.setHeader('Set-Cookie', `${SESSION_COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`);
  res.json({ ok: true });
});

app.get('/api/auth/me', (req, res) => {
  const user = getUserFromRequest(req);
  if (!user) {
    res.status(401).json({ error: 'Not authenticated' });
    return;
  }
  res.json({ user, roles: listRoles(), allPermissions: ALL_PERMISSIONS });
});

app.post('/api/auth/change-password', requireAuth, (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    changeOwnPassword(req.user.id, currentPassword, newPassword);
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Roles & Limits Management
app.get('/api/roles', requireAuth, (_req, res) => {
  res.json({ roles: listRoles(), allPermissions: ALL_PERMISSIONS });
});

app.post('/api/roles', requirePermission('roles:manage'), (req, res) => {
  try {
    const role = createRole(req.body || {});
    res.status(201).json({ ok: true, role });
  } catch (err) {
    res.status(err.status || 400).json({ error: err.message });
  }
});

app.patch('/api/roles/:id', requirePermission('roles:manage'), (req, res) => {
  try {
    const role = updateRole(req.params.id, req.body || {});
    res.json({ ok: true, role });
  } catch (err) {
    res.status(err.status || 400).json({ error: err.message });
  }
});

app.delete('/api/roles/:id', requirePermission('roles:manage'), (req, res) => {
  try {
    deleteRole(req.params.id);
    res.json({ ok: true });
  } catch (err) {
    res.status(err.status || 400).json({ error: err.message });
  }
});

// IAM / User Management (with strict Super Admin protection)
app.get('/api/users', requirePermission('users:manage'), (_req, res) => {
  res.json({ users: listUsers(), roles: listRoles(), allPermissions: ALL_PERMISSIONS });
});

app.post('/api/users', requirePermission('users:manage'), (req, res) => {
  try {
    const user = createUser(req.body || {}, req.user);
    res.status(201).json({ ok: true, user });
  } catch (err) {
    res.status(err.status || 400).json({ error: err.message });
  }
});

app.patch('/api/users/:id', requirePermission('users:manage'), (req, res) => {
  try {
    const user = updateUser(req.params.id, req.body || {}, req.user);
    res.json({ ok: true, user });
  } catch (err) {
    res.status(err.status || 400).json({ error: err.message });
  }
});

app.delete('/api/users/:id', requirePermission('users:manage'), (req, res) => {
  try {
    deleteUser(req.params.id, req.user);
    res.json({ ok: true });
  } catch (err) {
    res.status(err.status || 400).json({ error: err.message });
  }
});

// ==================== PROTECTED DATA & SCRAPER ENDPOINTS ====================

app.get('/api/runs', requirePermission('data:read'), (req, res) => {
  const isSuperadmin = req.user.role === 'superadmin';
  const includeAll = isSuperadmin && req.query.scope !== 'mine';
  res.json({
    runs: listSavedRuns({
      ownerUserId: req.user.id,
      includeAll,
    }),
    scope: includeAll ? 'all' : 'mine',
  });
});

app.get('/api/places', requirePermission('data:read'), (req, res) => {
  const { search = '', category = '', group = '', filter = 'all', scope = '' } = req.query || {};
  const isSuperadmin = req.user.role === 'superadmin';
  const includeAll = isSuperadmin && scope !== 'mine';
  res.json(
    querySavedPlaces({
      search: String(search),
      category: String(category),
      group: String(group),
      filter: String(filter),
      ownerUserId: req.user.id,
      includeAll,
    })
  );
});

app.get('/api/categories', requirePermission('data:read'), (req, res) => {
  const isSuperadmin = req.user.role === 'superadmin';
  const includeAll = isSuperadmin && req.query.scope !== 'mine';
  const result = querySavedPlaces({
    ownerUserId: req.user.id,
    includeAll,
  });
  res.json({
    total: result.totalAll,
    categories: result.categories,
    groups: result.groups,
  });
});

app.post('/api/places/sync', requirePermission('db:sync'), (_req, res) => {
  const stats = syncFromOutputDir();
  const summary = getCategorySummary();
  res.json({ ok: true, ...stats, ...summary });
});

app.get('/api/reverse-geocode', requirePermission('data:read'), async (req, res) => {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    res.status(400).json({ error: 'Valid lat and lng query parameters are required.' });
    return;
  }

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&zoom=16&addressdetails=1`;
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'GoogleMapsLocalScraper/1.0 (local-dev)',
        'Accept-Language': 'en,id',
      },
      signal: AbortSignal.timeout(6000),
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const data = await response.json();
    const addr = data.address || {};
    const shortParts = [
      addr.suburb || addr.neighbourhood || addr.village || addr.town || addr.city_district,
      addr.city || addr.county || addr.state_district,
      addr.state,
      addr.country,
    ].filter(Boolean);

    res.json({
      ok: true,
      latitude: lat,
      longitude: lng,
      label: shortParts.slice(0, 3).join(', ') || data.display_name || `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
      displayName: data.display_name || `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
      city: addr.city || addr.town || addr.county || addr.state_district || '',
      province: addr.state || addr.region || '',
      country: addr.country || '',
      address: addr,
    });
  } catch {
    res.json({
      ok: true,
      latitude: lat,
      longitude: lng,
      label: `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
      displayName: `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
      city: '',
      province: '',
      country: '',
      address: {},
    });
  }
});

app.get('/api/area-stats', requirePermission('data:read'), (_req, res) => {
  res.json({ records: listSavedAreaStats() });
});

app.get('/api/area-stats/:id', requirePermission('data:read'), (req, res) => {
  const record = getSavedAreaStat(req.params.id);
  if (!record) {
    res.status(404).json({ error: 'Area statistics record not found.' });
    return;
  }
  res.json(record);
});

app.post('/api/area-stats/analyze', requirePermission('stats:analyze'), async (req, res) => {
  try {
    const limitCheck = checkUserLimit(req.user, 'areaStats', 1);
    if (!limitCheck.allowed && req.body?.forceRefresh) {
      res.status(limitCheck.status || 429).json({ error: limitCheck.error });
      return;
    }
    const result = await analyzeAreaStatistics(req.body || {});
    if (!result.cached) {
      if (!limitCheck.allowed) {
        res.status(limitCheck.status || 429).json({ error: limitCheck.error });
        return;
      }
      incrementUserUsage(req.user.id, 'areaStats');
    }
    res.json({ ok: true, ...result });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/runs/:id', requirePermission('data:read'), (req, res) => {
  const run = readSavedRun(req.params.id);
  if (!run) {
    res.status(404).json({ error: 'Run not found' });
    return;
  }
  const runOwnerId = run.ownerUserId || run.meta?.ownerUserId || null;
  if (req.user.role !== 'superadmin' && runOwnerId !== req.user.id) {
    res.status(403).json({ error: 'Forbidden: you can only access your own scrape history.' });
    return;
  }
  res.json(run);
});

app.get('/api/runs/:id/export', requirePermission('data:export'), (req, res) => {
  const run = readSavedRun(req.params.id);
  if (!run) {
    res.status(404).json({ error: 'Run not found' });
    return;
  }
  const runOwnerId = run.ownerUserId || run.meta?.ownerUserId || null;
  if (req.user.role !== 'superadmin' && runOwnerId !== req.user.id) {
    res.status(403).json({ error: 'Forbidden: you can only export your own scrape history.' });
    return;
  }
  const format = req.query.format === 'json' ? 'json' : 'csv';
  if (format === 'json') {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${run.id}.json"`);
    res.send(JSON.stringify(run.items, null, 2));
    return;
  }
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${run.id}.csv"`);
  res.send(toCsv(run.items));
});

app.post('/api/jobs/places', requirePermission('scrape:run'), (req, res) => {
  const {
    query,
    maxResults = 20,
    headless = true,
    skipExisting = true,
    compareUpdates = false,
    location = null,
  } = req.body || {};
  if (!query || !String(query).trim()) {
    res.status(400).json({ error: 'Search query is required.' });
    return;
  }

  const requestedMax = Number(maxResults) || 20;
  const limitCheck = checkUserLimit(req.user, 'places', requestedMax);
  if (!limitCheck.allowed) {
    res.status(limitCheck.status || 403).json({ error: limitCheck.error });
    return;
  }
  incrementUserUsage(req.user.id, 'scrapes');

  const normalizedLocation =
    location &&
    Number.isFinite(Number(location.latitude)) &&
    Number.isFinite(Number(location.longitude))
      ? {
          latitude: Number(location.latitude),
          longitude: Number(location.longitude),
          zoom: Number(location.zoom) || 14,
          label: String(location.label || '').trim(),
          source: String(location.source || 'map'),
        }
      : null;

  const cleanQuery = String(query).trim();
  const ownerUserId = req.user.id;
  const ownerUsername = req.user.username;
  const job = createJob('places', cleanQuery);
  job.ownerUserId = ownerUserId;
  res.status(202).json({ jobId: job.id });

  // Only skip places already in THIS user's own history; other users' places will be reused from global cache
  const knownPlaceKeys = skipExisting && !compareUpdates ? getKnownPlaceKeys({ ownerUserId }) : new Set();
  const diffCounters = { added: 0, updated: 0, unchanged: 0, reusedFromCache: 0 };

  const logProgress = (message) => {
    const entry = { ts: new Date().toISOString(), message };
    job.logs.push(entry);
    broadcast(job, 'progress', entry);
  };

  scrapePlaces({
    query: cleanQuery,
    maxResults: Number(maxResults) || 20,
    headless: Boolean(headless),
    skipExisting: Boolean(skipExisting),
    compareUpdates: Boolean(compareUpdates),
    knownPlaceKeys,
    resolveGlobalCachedPlace: (urlKey) =>
      attachUserToCachedPlace(urlKey, { query: cleanQuery, ownerUserId, ownerUsername }),
    location: normalizedLocation,
    signal: job.controller.signal,
    onProgress: logProgress,
    onItem: (item, current, total) => {
      if (item.reusedFromCache) {
        diffCounters.reusedFromCache += 1;
        job.items.push(item);
        broadcast(job, 'item', { item, current, total });
        return;
      }

      const upsertRes = upsertPlaces([item], {
        query: cleanQuery,
        ownerUserId,
        ownerUsername,
      });
      diffCounters.added += upsertRes.added;
      diffCounters.updated += upsertRes.updated;
      diffCounters.unchanged += upsertRes.unchanged;

      const enriched = upsertRes.enrichedItems[0] || item;
      if (enriched.changeStatus === 'updated' && enriched.lastChanges?.length) {
        const diffDesc = enriched.lastChanges
          .map((c) => `${c.field}: "${c.oldValue}" → "${c.newValue}"`)
          .join(', ');
        logProgress(`↻ Updated "${enriched.name}": ${diffDesc}`);
      }
      job.items.push(enriched);
      broadcast(job, 'item', { item: enriched, current, total });
    },
  })
    .then((items) => {
      job.status = 'done';
      const skippedExisting = items.skippedExisting || 0;
      const diffSummary = {
        ...diffCounters,
        skippedExisting,
      };
      if (job.items.length > 0) {
        job.savedRun = saveRunOutput({
          mode: 'places',
          label: job.label,
          items: job.items,
          ownerUserId,
          ownerUsername,
          meta: {
            query: job.label,
            maxResults: Number(maxResults) || 20,
            skippedExisting,
            compareUpdates: Boolean(compareUpdates),
            diffSummary,
            location: normalizedLocation,
          },
        });
      }
      broadcast(job, 'done', {
        count: job.items.length,
        skippedExisting,
        diffSummary,
        savedRun: job.savedRun,
      });
    })
    .catch((err) => {
      job.status = job.controller.signal.aborted ? 'cancelled' : 'error';
      job.error = err.message;
      if (job.items.length > 0) {
        job.savedRun = saveRunOutput({
          mode: 'places',
          label: `${job.label}-partial`,
          items: job.items,
          ownerUserId,
          ownerUsername,
          meta: { query: job.label, partial: true, error: err.message, diffSummary: diffCounters },
        });
      }
      broadcast(job, 'error', {
        error: err.message,
        cancelled: job.controller.signal.aborted,
        savedRun: job.savedRun,
      });
    });
});

app.post('/api/jobs/reviews', requirePermission('scrape:run'), (req, res) => {
  const { placeUrl, maxReviews = 30, sortBy = 'newest', headless = true } = req.body || {};
  if (!placeUrl || !String(placeUrl).includes('google.com/maps')) {
    res.status(400).json({ error: 'A valid Google Maps place URL is required.' });
    return;
  }

  const requestedReviews = Number(maxReviews) || 30;
  const limitCheck = checkUserLimit(req.user, 'reviews', requestedReviews);
  if (!limitCheck.allowed) {
    res.status(limitCheck.status || 403).json({ error: limitCheck.error });
    return;
  }
  incrementUserUsage(req.user.id, 'scrapes');

  const job = createJob('reviews', 'reviews');
  res.status(202).json({ jobId: job.id });

  scrapeReviews({
    placeUrl: String(placeUrl).trim(),
    maxReviews: Number(maxReviews) || 30,
    sortBy: String(sortBy || 'newest'),
    headless: Boolean(headless),
    signal: job.controller.signal,
    onProgress: (message) => {
      const entry = { ts: new Date().toISOString(), message };
      job.logs.push(entry);
      broadcast(job, 'progress', entry);
    },
    onItem: (item, current, total) => {
      job.items.push(item);
      broadcast(job, 'item', { item, current, total });
    },
  })
    .then((items) => {
      job.status = 'done';
      const label = items[0]?.placeName || 'place-reviews';
      job.label = label;
      job.savedRun = saveRunOutput({
        mode: 'reviews',
        label,
        items,
        ownerUserId: req.user.id,
        ownerUsername: req.user.username,
        meta: { placeUrl, maxReviews: Number(maxReviews) || 30, sortBy },
      });
      broadcast(job, 'done', {
        count: items.length,
        savedRun: job.savedRun,
      });
    })
    .catch((err) => {
      job.status = job.controller.signal.aborted ? 'cancelled' : 'error';
      job.error = err.message;
      broadcast(job, 'error', {
        error: err.message,
        cancelled: job.controller.signal.aborted,
      });
    });
});

app.get('/api/jobs/:jobId/stream', requirePermission('scrape:run'), (req, res) => {
  const job = jobs.get(req.params.jobId);
  if (!job) {
    res.status(404).json({ error: 'Job not found' });
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  // Replay current state
  for (const log of job.logs) {
    res.write(`event: progress\ndata: ${JSON.stringify(log)}\n\n`);
  }
  job.items.forEach((item, idx) => {
    res.write(`event: item\ndata: ${JSON.stringify({ item, current: idx + 1, total: job.items.length })}\n\n`);
  });

  if (job.status === 'done') {
    res.write(`event: done\ndata: ${JSON.stringify({ count: job.items.length, savedRun: job.savedRun })}\n\n`);
    res.end();
    return;
  }
  if (job.status === 'error' || job.status === 'cancelled') {
    res.write(
      `event: error\ndata: ${JSON.stringify({
        error: job.error,
        cancelled: job.status === 'cancelled',
        savedRun: job.savedRun,
      })}\n\n`
    );
    res.end();
    return;
  }

  job.clients.add(res);
  req.on('close', () => {
    job.clients.delete(res);
  });
});

app.post('/api/jobs/:jobId/cancel', requirePermission('scrape:run'), (req, res) => {
  const job = jobs.get(req.params.jobId);
  if (!job) {
    res.status(404).json({ error: 'Job not found' });
    return;
  }
  job.controller.abort();
  res.json({ ok: true });
});

const initialSync = syncFromOutputDir();
const adminBootstrap = ensureDefaultAdmin();

app.listen(PORT, () => {
  const chromePath = findChromeExecutable();
  console.log(`\n🗺️  Google Maps Local Scraper running at http://localhost:${PORT}`);
  console.log(`   Chrome executable: ${chromePath || 'NOT FOUND (set CHROME_PATH)'}`);
  console.log(`   Saved Places DB: ${initialSync.total} unique places synced (${initialSync.filesScanned} run files)`);
  if (adminBootstrap.created) {
    console.log(`   🔐 Default Admin created -> username: "${adminBootstrap.username}" | password: "${adminBootstrap.password}"`);
    console.log(`      (Change password in IAM & Users or set ADMIN_USERNAME / ADMIN_PASSWORD in .env)`);
  }
  console.log('');
});
