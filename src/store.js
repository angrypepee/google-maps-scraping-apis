import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { OUTPUT_DIR } from './export.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DATA_DIR = path.resolve(__dirname, '..', 'data');
export const DB_PATH = path.join(DATA_DIR, 'places-db.json');

const GROUP_RULES = [
  {
    group: 'Health & Medical',
    keywords: [
      'dentist', 'dental', 'dokter', 'gigi', 'klinik', 'clinic', 'hospital',
      'rumah sakit', 'apotek', 'pharmacy', 'medical', 'health', 'kesehatan',
      'physiotherap', 'optik', 'optical', 'bidan', 'puskesmas', 'lab',
    ],
  },
  {
    group: 'Food & Beverage',
    keywords: [
      'coffee', 'cafe', 'kafe', 'kopi', 'restaurant', 'restoran', 'warung',
      'bakery', 'roti', 'kuliner', 'makan', 'bistro', 'bar', 'tea', 'teh',
      'dessert', 'pizza', 'sushi', 'noodle', 'mie', 'bakso', 'soto', 'catering',
    ],
  },
  {
    group: 'Meat, Poultry & Fresh Supply',
    keywords: [
      'butcher', 'poultry', 'slaughter', 'pemotongan', 'ayam', 'daging',
      'meat', 'seafood', 'ikan', 'pasar', 'market', 'grocer', 'sembako',
      'supermarket', 'minimarket', 'sayur', 'buah', 'farm', 'peternakan',
    ],
  },
  {
    group: 'Beauty & Wellness',
    keywords: [
      'salon', 'barber', 'pangkas', 'spa', 'massage', 'pijat', 'beauty',
      'kecantikan', 'skincare', 'nail', 'gym', 'fitness', 'yoga', 'pilates',
    ],
  },
  {
    group: 'Automotive & Repair',
    keywords: [
      'auto', 'car', 'mobil', 'motor', 'bengkel', 'repair', 'tire', 'ban',
      'wash', 'cuci', 'dealer', 'showroom', 'sparepart', 'garasi',
    ],
  },
  {
    group: 'Property & Construction',
    keywords: [
      'roof', 'plumb', 'electric', 'hvac', 'contractor', 'kontraktor',
      'bangunan', 'material', 'real estate', 'properti', 'architect',
      'arsitek', 'interior', 'furniture', 'mebel', 'hardware', 'tukang',
    ],
  },
  {
    group: 'Hospitality & Travel',
    keywords: [
      'hotel', 'resort', 'villa', 'hostel', 'homestay', 'penginapan',
      'travel', 'tour', 'wisata', 'lodging', 'inn', 'motel',
    ],
  },
  {
    group: 'Education',
    keywords: [
      'school', 'sekolah', 'university', 'universitas', 'kampus', 'kursus',
      'course', 'academy', 'akademi', 'bimbel', 'tk', 'sd', 'smp', 'sma',
      'daycare', 'preschool', 'training',
    ],
  },
  {
    group: 'Retail & Shopping',
    keywords: [
      'shop', 'store', 'toko', 'boutique', 'butik', 'mall', 'elektronik',
      'electronics', 'phone', 'hp', 'computer', 'komputer', 'clothing',
      'baju', 'sepatu', 'shoes', 'book', 'buku', 'pet shop', 'florist',
    ],
  },
  {
    group: 'Professional Services',
    keywords: [
      'law', 'lawyer', 'hukum', 'notaris', 'notary', 'accountant', 'akuntan',
      'agency', 'agensi', 'consultant', 'konsultan', 'marketing', 'studio',
      'print', 'percetakan', 'laundry', 'tailor', 'penjahit', 'bank', 'koperasi',
    ],
  },
];

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function extractPlaceKeyFromUrl(url) {
  if (!url || typeof url !== 'string') return null;

  const chijMatch = url.match(/!19s(ChIJ[^!&?#]+)/);
  if (chijMatch) return `pid:${chijMatch[1]}`;

  const hexCidMatch = url.match(/!1s(0x[0-9a-fA-F]+:0x[0-9a-fA-F]+)/);
  if (hexCidMatch) return `cid:${hexCidMatch[1].toLowerCase()}`;

  const placeSlugMatch = url.match(/\/maps\/place\/([^/?]+)/);
  const coordMatch = url.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
  if (placeSlugMatch && coordMatch) {
    const slug = decodeURIComponent(placeSlugMatch[1]).toLowerCase().replace(/\s+/g, ' ').trim();
    const lat = Number(coordMatch[1]).toFixed(4);
    const lng = Number(coordMatch[2]).toFixed(4);
    return `slug:${slug}@${lat},${lng}`;
  }

  return null;
}

export function extractPlaceKey(item) {
  if (!item) return null;
  if (typeof item === 'string') return extractPlaceKeyFromUrl(item);

  const fromUrl = extractPlaceKeyFromUrl(item.placeUrl);
  if (fromUrl) return fromUrl;

  const name = String(item.name || '').toLowerCase().trim();
  const address = String(item.address || '').toLowerCase().trim();
  if (name && address) {
    return `na:${name}::${address}`;
  }
  if (name && typeof item.latitude === 'number' && typeof item.longitude === 'number') {
    return `nc:${name}@${item.latitude.toFixed(4)},${item.longitude.toFixed(4)}`;
  }
  return name ? `name:${name}` : null;
}

function normalizeCategoryName(raw) {
  const cleaned = String(raw || '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return '';
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

export function classifyPlace(place, query = '') {
  const rawCategory = normalizeCategoryName(place.category);
  const haystack = `${rawCategory} ${place.name || ''} ${query || ''}`.toLowerCase();

  let autoGroup = 'Other';
  for (const rule of GROUP_RULES) {
    if (rule.keywords.some((kw) => haystack.includes(kw))) {
      autoGroup = rule.group;
      break;
    }
  }

  let autoCategory = rawCategory;
  if (!autoCategory) {
    if (autoGroup !== 'Other') {
      autoCategory = autoGroup;
    } else if (query && query.trim()) {
      autoCategory = normalizeCategoryName(query.trim().slice(0, 40));
    } else {
      autoCategory = 'Uncategorized';
    }
  }

  return { autoCategory, autoGroup };
}

function createEmptyDb() {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    places: {},
  };
}

let cachedDb = null;

export function loadDb() {
  if (cachedDb) return cachedDb;
  ensureDataDir();
  if (!fs.existsSync(DB_PATH)) {
    cachedDb = createEmptyDb();
    return cachedDb;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
    if (!parsed || typeof parsed !== 'object' || typeof parsed.places !== 'object') {
      cachedDb = createEmptyDb();
    } else {
      cachedDb = parsed;
    }
  } catch {
    cachedDb = createEmptyDb();
  }
  return cachedDb;
}

export function saveDb(db = loadDb()) {
  ensureDataDir();
  db.updatedAt = new Date().toISOString();
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_PATH);
}

const COMPARED_FIELDS = [
  'name',
  'category',
  'rating',
  'reviewCount',
  'priceLevel',
  'address',
  'phone',
  'website',
  'hours',
];

function normalizeCompareValue(val) {
  if (val === null || val === undefined) return '';
  if (typeof val === 'number') return Number.isFinite(val) ? val : '';
  return String(val).replace(/\s+/g, ' ').trim();
}

export function comparePlaceData(oldPlace, newPlace) {
  if (!oldPlace) return [];
  const changes = [];
  for (const field of COMPARED_FIELDS) {
    const oldVal = normalizeCompareValue(oldPlace[field]);
    const newVal = normalizeCompareValue(newPlace[field]);
    // Avoid overwriting populated data with empty string unless genuinely different non-empty value
    if (newVal === '' && oldVal !== '') continue;
    if (oldVal !== newVal) {
      changes.push({
        field,
        oldValue: oldPlace[field] ?? '',
        newValue: newPlace[field] ?? '',
      });
    }
  }
  return changes;
}

export function getKnownPlaceKeys({ ownerUserId = null } = {}) {
  const db = loadDb();
  if (!ownerUserId) {
    return new Set(Object.keys(db.places));
  }
  const keys = new Set();
  for (const [key, place] of Object.entries(db.places)) {
    if (Array.isArray(place.scrapedBy) && place.scrapedBy.includes(ownerUserId)) {
      keys.add(key);
    }
  }
  return keys;
}

export function getGlobalPlaceByKey(placeKey) {
  if (!placeKey) return null;
  const db = loadDb();
  return db.places[placeKey] || null;
}

export function attachUserToCachedPlace(placeKey, { query = '', ownerUserId = null, ownerUsername = null } = {}) {
  const db = loadDb();
  const existing = db.places[placeKey];
  if (!existing) return null;

  let mutated = false;
  const scrapedBy = new Set(existing.scrapedBy || []);
  if (ownerUserId && !scrapedBy.has(ownerUserId)) {
    scrapedBy.add(ownerUserId);
    existing.scrapedBy = Array.from(scrapedBy);
    mutated = true;
  }

  const cleanQuery = String(query || '').trim();
  const queries = new Set(existing.sourceQueries || []);
  if (cleanQuery && !queries.has(cleanQuery)) {
    queries.add(cleanQuery);
    existing.sourceQueries = Array.from(queries);
    mutated = true;
  }

  if (mutated) {
    saveDb(db);
  }

  return {
    ...existing,
    changeStatus: 'cached',
    lastChanges: existing.lastChanges || [],
    reusedFromCache: true,
    accessedBy: ownerUsername || ownerUserId || null,
  };
}

export function upsertPlaces(
  items,
  { query = '', scrapedAt = new Date().toISOString(), ownerUserId = null, ownerUsername = null } = {}
) {
  const db = loadDb();
  let added = 0;
  let updated = 0;
  let unchanged = 0;
  const diffs = [];
  const enrichedItems = [];

  for (const item of items || []) {
    const placeKey = extractPlaceKey(item);
    if (!placeKey) continue;

    const existing = db.places[placeKey];
    const { autoCategory, autoGroup } = classifyPlace(item, query);
    const cleanQuery = String(query || '').trim();

    if (existing) {
      const queries = new Set(existing.sourceQueries || []);
      if (cleanQuery) queries.add(cleanQuery);

      const scrapedBy = new Set(existing.scrapedBy || []);
      if (ownerUserId) scrapedBy.add(ownerUserId);

      const changes = comparePlaceData(existing, item);
      const changeStatus = changes.length > 0 ? 'updated' : 'unchanged';

      const prevHistory = Array.isArray(existing.changeHistory) ? existing.changeHistory : [];
      const nextHistory =
        changes.length > 0
          ? [
              {
                at: scrapedAt,
                by: ownerUsername || ownerUserId || 'system',
                changes,
              },
              ...prevHistory,
            ].slice(0, 10)
          : prevHistory;

      // Preserve existing non-empty fields if incoming scrape missed them
      const merged = { ...existing };
      for (const [k, v] of Object.entries(item)) {
        if (v !== '' && v !== null && v !== undefined) {
          merged[k] = v;
        }
      }

      const record = {
        ...merged,
        placeKey,
        autoCategory: item.category ? autoCategory : existing.autoCategory || autoCategory,
        autoGroup: autoGroup !== 'Other' ? autoGroup : existing.autoGroup || autoGroup,
        sourceQueries: Array.from(queries),
        scrapedBy: Array.from(scrapedBy),
        firstScrapedAt: existing.firstScrapedAt || scrapedAt,
        lastScrapedAt: scrapedAt,
        changeStatus,
        lastChanges: changes,
        changeHistory: nextHistory,
      };

      db.places[placeKey] = record;

      if (changes.length > 0) {
        updated += 1;
        diffs.push({ placeKey, name: record.name, changes });
      } else {
        unchanged += 1;
      }

      enrichedItems.push(record);
    } else {
      const record = {
        ...item,
        placeKey,
        autoCategory,
        autoGroup,
        sourceQueries: cleanQuery ? [cleanQuery] : [],
        scrapedBy: ownerUserId ? [ownerUserId] : [],
        firstScrapedBy: ownerUsername || ownerUserId || null,
        firstScrapedAt: scrapedAt,
        lastScrapedAt: scrapedAt,
        changeStatus: 'new',
        lastChanges: [],
        changeHistory: [],
      };
      db.places[placeKey] = record;
      added += 1;
      enrichedItems.push(record);
    }
  }

  if (added > 0 || updated > 0 || unchanged > 0) {
    saveDb(db);
  }

  return {
    added,
    updated,
    unchanged,
    total: Object.keys(db.places).length,
    diffs,
    enrichedItems,
  };
}

export function syncFromOutputDir() {
  if (!fs.existsSync(OUTPUT_DIR)) {
    return { filesScanned: 0, added: 0, updated: 0, total: Object.keys(loadDb().places).length };
  }

  const files = fs
    .readdirSync(OUTPUT_DIR)
    .filter((f) => f.endsWith('.json'))
    .sort();

  let filesScanned = 0;
  let totalAdded = 0;
  let totalUpdated = 0;

  for (const file of files) {
    try {
      const raw = JSON.parse(fs.readFileSync(path.join(OUTPUT_DIR, file), 'utf8'));
      if (raw?.mode !== 'places' || !Array.isArray(raw.items)) continue;
      filesScanned += 1;
      const res = upsertPlaces(raw.items, {
        query: raw.meta?.query || raw.label || '',
        scrapedAt: raw.createdAt || new Date().toISOString(),
        ownerUserId: raw.ownerUserId || raw.meta?.ownerUserId || null,
        ownerUsername: raw.ownerUsername || raw.meta?.ownerUsername || null,
      });
      totalAdded += res.added;
      totalUpdated += res.updated;
    } catch {
      // Ignore malformed files
    }
  }

  return {
    filesScanned,
    added: totalAdded,
    updated: totalUpdated,
    total: Object.keys(loadDb().places).length,
  };
}

export function getAllPlaces({ ownerUserId = null, includeAll = true } = {}) {
  const db = loadDb();
  let list = Object.values(db.places);
  if (!includeAll && ownerUserId) {
    list = list.filter((p) => Array.isArray(p.scrapedBy) && p.scrapedBy.includes(ownerUserId));
  }
  return list.sort((a, b) =>
    String(b.lastScrapedAt || '').localeCompare(String(a.lastScrapedAt || ''))
  );
}

export function getCategorySummary(places = getAllPlaces()) {
  const categoryMap = new Map();
  const groupMap = new Map();

  for (const place of places) {
    const cat = place.autoCategory || 'Uncategorized';
    const grp = place.autoGroup || 'Other';

    const catEntry = categoryMap.get(cat) || { name: cat, group: grp, count: 0 };
    catEntry.count += 1;
    categoryMap.set(cat, catEntry);

    const grpEntry = groupMap.get(grp) || { name: grp, count: 0 };
    grpEntry.count += 1;
    groupMap.set(grp, grpEntry);
  }

  const categories = Array.from(categoryMap.values()).sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name)
  );
  const groups = Array.from(groupMap.values()).sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name)
  );

  return { categories, groups };
}

export function querySavedPlaces({
  search = '',
  category = '',
  group = '',
  filter = 'all',
  ownerUserId = null,
  includeAll = true,
} = {}) {
  const all = getAllPlaces({ ownerUserId, includeAll });
  const summary = getCategorySummary(all);
  const q = String(search || '').trim().toLowerCase();

  const items = all.filter((item) => {
    if (group && item.autoGroup !== group) return false;
    if (category && item.autoCategory !== category) return false;

    if (filter === 'no-website' && item.website) return false;
    if (filter === 'low-rating' && (item.rating === null || item.rating >= 4.0)) return false;
    if (filter === 'has-phone' && !item.phone) return false;
    if (filter === 'updated' && item.changeStatus !== 'updated') return false;

    if (!q) return true;
    return [
      item.name,
      item.category,
      item.autoCategory,
      item.autoGroup,
      item.address,
      item.phone,
      item.website,
      ...(item.sourceQueries || []),
    ].some((val) => String(val ?? '').toLowerCase().includes(q));
  });

  return {
    totalAll: all.length,
    count: items.length,
    categories: summary.categories,
    groups: summary.groups,
    items,
  };
}
