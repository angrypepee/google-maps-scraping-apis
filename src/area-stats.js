import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DATA_DIR } from './store.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const AREA_STATS_DB_PATH = path.join(DATA_DIR, 'area-stats-db.json');

// Official BPS Indonesia reference (PDRB Atas Dasar Harga Berlaku 2023 & Penduduk Sensus/Proyeksi 2023)
// Used as verified fallback when Wikidata lacks regional PDRB for Indonesian provinces/cities.
const BPS_PROVINCE_REF = {
  'jakarta': {
    name: 'DKI Jakarta',
    population: 10672100,
    populationYear: 2023,
    gdpFormatted: 'Rp 3.442,98 Triliun (PDRB ADHB 2023)',
    gdpYear: 2023,
    sourceUrl: 'https://www.bps.go.id/id/statistics-table/2/Mjg2IzI=/produk-domestik-regional-bruto-atas-dasar-harga-berlaku-menurut-provinsi--miliar-rupiah-.html',
  },
  'jawa barat': {
    name: 'Jawa Barat',
    population: 49860300,
    populationYear: 2023,
    gdpFormatted: 'Rp 2.625,22 Triliun (PDRB ADHB 2023)',
    gdpYear: 2023,
    sourceUrl: 'https://www.bps.go.id/id/statistics-table/2/Mjg2IzI=/produk-domestik-regional-bruto-atas-dasar-harga-berlaku-menurut-provinsi--miliar-rupiah-.html',
  },
  'west java': { alias: 'jawa barat' },
  'jawa tengah': {
    name: 'Jawa Tengah',
    population: 37540960,
    populationYear: 2023,
    gdpFormatted: 'Rp 1.695,60 Triliun (PDRB ADHB 2023)',
    gdpYear: 2023,
    sourceUrl: 'https://www.bps.go.id/id/statistics-table/2/Mjg2IzI=/produk-domestik-regional-bruto-atas-dasar-harga-berlaku-menurut-provinsi--miliar-rupiah-.html',
  },
  'central java': { alias: 'jawa tengah' },
  'jawa timur': {
    name: 'Jawa Timur',
    population: 41527930,
    populationYear: 2023,
    gdpFormatted: 'Rp 2.953,55 Triliun (PDRB ADHB 2023)',
    gdpYear: 2023,
    sourceUrl: 'https://www.bps.go.id/id/statistics-table/2/Mjg2IzI=/produk-domestik-regional-bruto-atas-dasar-harga-berlaku-menurut-provinsi--miliar-rupiah-.html',
  },
  'east java': { alias: 'jawa timur' },
  'banten': {
    name: 'Banten',
    population: 12307730,
    populationYear: 2023,
    gdpFormatted: 'Rp 814,12 Triliun (PDRB ADHB 2023)',
    gdpYear: 2023,
    sourceUrl: 'https://www.bps.go.id/id/statistics-table/2/Mjg2IzI=/produk-domestik-regional-bruto-atas-dasar-harga-berlaku-menurut-provinsi--miliar-rupiah-.html',
  },
  'yogyakarta': {
    name: 'DI Yogyakarta',
    population: 3736490,
    populationYear: 2023,
    gdpFormatted: 'Rp 180,69 Triliun (PDRB ADHB 2023)',
    gdpYear: 2023,
    sourceUrl: 'https://www.bps.go.id/id/statistics-table/2/Mjg2IzI=/produk-domestik-regional-bruto-atas-dasar-harga-berlaku-menurut-provinsi--miliar-rupiah-.html',
  },
  'bali': {
    name: 'Bali',
    population: 4404300,
    populationYear: 2023,
    gdpFormatted: 'Rp 274,36 Triliun (PDRB ADHB 2023)',
    gdpYear: 2023,
    sourceUrl: 'https://www.bps.go.id/id/statistics-table/2/Mjg2IzI=/produk-domestik-regional-bruto-atas-dasar-harga-berlaku-menurut-provinsi--miliar-rupiah-.html',
  },
  'sumatera utara': {
    name: 'Sumatera Utara',
    population: 15386640,
    populationYear: 2023,
    gdpFormatted: 'Rp 1.050,99 Triliun (PDRB ADHB 2023)',
    gdpYear: 2023,
    sourceUrl: 'https://www.bps.go.id/id/statistics-table/2/Mjg2IzI=/produk-domestik-regional-bruto-atas-dasar-harga-berlaku-menurut-provinsi--miliar-rupiah-.html',
  },
  'north sumatra': { alias: 'sumatera utara' },
  'sulawesi selatan': {
    name: 'Sulawesi Selatan',
    population: 9362290,
    populationYear: 2023,
    gdpFormatted: 'Rp 652,57 Triliun (PDRB ADHB 2023)',
    gdpYear: 2023,
    sourceUrl: 'https://www.bps.go.id/id/statistics-table/2/Mjg2IzI=/produk-domestik-regional-bruto-atas-dasar-harga-berlaku-menurut-provinsi--miliar-rupiah-.html',
  },
  'south sulawesi': { alias: 'sulawesi selatan' },
  'kalimantan timur': {
    name: 'Kalimantan Timur',
    population: 3909740,
    populationYear: 2023,
    gdpFormatted: 'Rp 843,57 Triliun (PDRB ADHB 2023)',
    gdpYear: 2023,
    sourceUrl: 'https://www.bps.go.id/id/statistics-table/2/Mjg2IzI=/produk-domestik-regional-bruto-atas-dasar-harga-berlaku-menurut-provinsi--miliar-rupiah-.html',
  },
  'east kalimantan': { alias: 'kalimantan timur' },
};

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadAreaStatsDb() {
  ensureDataDir();
  if (!fs.existsSync(AREA_STATS_DB_PATH)) {
    return { version: 1, updatedAt: new Date().toISOString(), records: {} };
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(AREA_STATS_DB_PATH, 'utf8'));
    if (!parsed || typeof parsed.records !== 'object') {
      return { version: 1, updatedAt: new Date().toISOString(), records: {} };
    }
    return parsed;
  } catch {
    return { version: 1, updatedAt: new Date().toISOString(), records: {} };
  }
}

function saveAreaStatsDb(db) {
  ensureDataDir();
  db.updatedAt = new Date().toISOString();
  const tmpPath = `${AREA_STATS_DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpPath, AREA_STATS_DB_PATH);
}

export function buildAreaStatsId(lat, lng, radiusMeters) {
  return `area_${Number(lat).toFixed(3)}_${Number(lng).toFixed(3)}_${Math.round(Number(radiusMeters) || 5000)}`;
}

export function listSavedAreaStats() {
  const db = loadAreaStatsDb();
  return Object.values(db.records).sort((a, b) =>
    String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || ''))
  );
}

export function getSavedAreaStat(id) {
  const db = loadAreaStatsDb();
  return db.records[id] || null;
}

function lookupBpsProvince(stateName = '', displayName = '') {
  const haystack = `${stateName} ${displayName}`.toLowerCase();
  for (const [key, entry] of Object.entries(BPS_PROVINCE_REF)) {
    if (haystack.includes(key)) {
      return entry.alias ? BPS_PROVINCE_REF[entry.alias] : entry;
    }
  }
  return null;
}

function formatNumberId(num) {
  if (typeof num !== 'number' || !Number.isFinite(num)) return null;
  return new Intl.NumberFormat('id-ID').format(Math.round(num));
}

function formatCurrencyGdp(amount) {
  if (typeof amount !== 'number' || !Number.isFinite(amount)) return null;
  if (amount >= 1e12) return `$${(amount / 1e12).toFixed(2)} Trillion (USD)`;
  if (amount >= 1e9) return `$${(amount / 1e9).toFixed(2)} Billion (USD)`;
  if (amount >= 1e6) return `$${(amount / 1e6).toFixed(2)} Million (USD)`;
  return `$${formatNumberId(amount)}`;
}

function extractLatestQuantityClaim(claims, propId) {
  const list = claims?.[propId];
  if (!Array.isArray(list) || list.length === 0) return null;

  let best = null;
  for (const stmt of list) {
    const val = stmt?.mainsnak?.datavalue?.value;
    if (!val || val.amount === undefined) continue;
    const numeric = Number(String(val.amount).replace(/^\+/, ''));
    if (!Number.isFinite(numeric)) continue;

    let year = 0;
    const pit = stmt?.qualifiers?.P585?.[0]?.datavalue?.value?.time;
    if (pit) {
      const m = String(pit).match(/(\d{4})/);
      if (m) year = Number(m[1]);
    }
    const isPreferred = stmt?.rank === 'preferred';

    if (
      !best ||
      year > best.year ||
      (year === best.year && isPreferred && !best.isPreferred)
    ) {
      best = { value: numeric, year: year || null, isPreferred };
    }
  }
  return best;
}

async function fetchWikidataRegionStats(regionName, countryName = '') {
  if (!regionName) return null;
  const searchQuery = countryName ? `${regionName} ${countryName}` : regionName;

  try {
    const searchUrl = `https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(
      searchQuery
    )}&language=en&limit=3&format=json`;
    const searchRes = await fetch(searchUrl, {
      headers: { 'User-Agent': 'GoogleMapsLocalScraper/1.0 (local-dev)' },
      signal: AbortSignal.timeout(6000),
    });
    if (!searchRes.ok) return null;
    const searchData = await searchRes.json();
    const candidates = searchData?.search || [];
    if (candidates.length === 0) return null;

    const entityId = candidates[0].id;
    const entityLabel = candidates[0].label || regionName;
    const entityUrl = `https://www.wikidata.org/wiki/Special:EntityData/${entityId}.json`;
    const entityRes = await fetch(entityUrl, {
      headers: { 'User-Agent': 'GoogleMapsLocalScraper/1.0 (local-dev)' },
      signal: AbortSignal.timeout(6000),
    });
    if (!entityRes.ok) return null;
    const entityData = await entityRes.json();
    const claims = entityData?.entities?.[entityId]?.claims;
    if (!claims) return null;

    const population = extractLatestQuantityClaim(claims, 'P1082');
    const gdp = extractLatestQuantityClaim(claims, 'P2131');

    return {
      entityId,
      entityLabel,
      wikiUrl: `https://www.wikidata.org/wiki/${entityId}`,
      population,
      gdp,
    };
  } catch {
    return null;
  }
}

async function fetchOverpassCampusAndHousing(lat, lng, radiusMeters) {
  const radius = Math.max(500, Math.min(Number(radiusMeters) || 5000, 20000));
  const query = `
[out:json][timeout:10];
nwr["amenity"~"^(university|college)$"](around:${radius},${lat},${lng})->.campuses;
.campuses out tags 10;
.campuses out count;
(
  way["landuse"="residential"](around:${radius},${lat},${lng});
  relation["landuse"="residential"](around:${radius},${lat},${lng});
)->.zones;
.zones out tags 10;
.zones out count;
nwr["building"~"^(apartments|dormitory)$"](around:${radius},${lat},${lng})->.apts;
.apts out count;
`;

  const endpoints = [
    'https://overpass-api.de/api/interpreter',
    'https://overpass.kumi.systems/api/interpreter',
  ];

  let lastError = null;
  for (const endpoint of endpoints) {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': 'GoogleMapsLocalScraper/1.0 (local-dev)',
        },
        body: `data=${encodeURIComponent(query)}`,
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) throw new Error(`Overpass HTTP ${res.status}`);
      const data = await res.json();
      const elements = data?.elements || [];

      const campusNames = new Set();
      const housingNames = new Set();
      const countTotals = [];

      for (const el of elements) {
        if (el.type === 'count') {
          countTotals.push(Number(el.tags?.total || 0));
          continue;
        }
        const tags = el.tags || {};
        const name = tags.name || tags['name:id'] || tags['name:en'] || '';
        if (tags.amenity === 'university' || tags.amenity === 'college') {
          if (name && campusNames.size < 6) campusNames.add(name);
        } else if (tags.landuse === 'residential') {
          if (name && housingNames.size < 6) housingNames.add(name);
        }
      }

      const campusCount = countTotals[0] ?? campusNames.size;
      const residentialZoneCount = countTotals[1] ?? housingNames.size;
      const apartmentBuildingCount = countTotals[2] ?? 0;

      return {
        ok: true,
        radiusMeters: radius,
        campuses: campusCount,
        campusSamples: Array.from(campusNames),
        residentialZones: residentialZoneCount,
        apartments: apartmentBuildingCount,
        totalHousing: residentialZoneCount + apartmentBuildingCount,
        housingSamples: Array.from(housingNames),
        source: 'OpenStreetMap (Overpass API)',
        sourceUrl: `https://www.openstreetmap.org/#map=14/${lat}/${lng}`,
      };
    } catch (err) {
      lastError = err;
    }
  }

  return {
    ok: false,
    radiusMeters: radius,
    campuses: null,
    campusSamples: [],
    residentialZones: null,
    apartments: null,
    totalHousing: null,
    housingSamples: [],
    error: lastError?.message || 'Overpass timeout',
    source: 'OpenStreetMap (Overpass API)',
    sourceUrl: `https://www.openstreetmap.org/#map=14/${lat}/${lng}`,
  };
}

async function generateAreaNarrative(stats) {
  const prompt = `Anda adalah analis lokasi bisnis & demografi. Buat narasi ringkas (3-4 kalimat dalam Bahasa Indonesia profesional) berdasarkan data terverifikasi berikut — JANGAN mengarang angka baru di luar data ini:
- Area: ${stats.areaName} (Kota/Kab: ${stats.city || '-'}, Provinsi: ${stats.province || '-'}, Negara: ${stats.country || '-'})
- Radius analisis: ${(stats.radiusMeters / 1000).toFixed(1)} km
- Total Penduduk: ${stats.population.formatted || 'Tidak tersedia'} (${stats.population.scope || '-'}, tahun ${stats.population.year || '-'})
- PDB / PDRB Daerah: ${stats.gdp.formatted || 'Tidak tersedia'} (${stats.gdp.scope || '-'})
- Jumlah Kampus/Perguruan Tinggi dalam radius: ${stats.poi.campuses ?? 'Tidak tersedia'} ${stats.poi.campusSamples?.length ? `(contoh: ${stats.poi.campusSamples.slice(0, 3).join(', ')})` : ''}
- Jumlah Kawasan Hunian/Apartemen dalam radius: ${stats.poi.totalHousing ?? 'Tidak tersedia'} (kawasan perumahan: ${stats.poi.residentialZones ?? '-'}, apartemen/asrama: ${stats.poi.apartments ?? '-'})

Jelaskan potensi pasar lokal, profil demografi, serta rekomendasi strategi bisnis/lead generation di area ini.`;

  // 1. Try Gemini API if GEMINI_API_KEY is set
  const geminiKey = process.env.GEMINI_API_KEY;
  if (geminiKey) {
    try {
      const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(geminiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
        signal: AbortSignal.timeout(15000),
      });
      if (res.ok) {
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (text) {
          return {
            text,
            provider: 'Gemini AI',
            model,
            aiGenerated: true,
            generatedAt: new Date().toISOString(),
          };
        }
      }
    } catch {
      // Fall through to OpenAI or rule-based summary
    }
  }

  // 2. Try OpenAI API if OPENAI_API_KEY is set
  const openaiKey = process.env.OPENAI_API_KEY;
  if (openaiKey) {
    try {
      const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.4,
        }),
        signal: AbortSignal.timeout(15000),
      });
      if (res.ok) {
        const data = await res.json();
        const text = data?.choices?.[0]?.message?.content?.trim();
        if (text) {
          return {
            text,
            provider: 'OpenAI',
            model,
            aiGenerated: true,
            generatedAt: new Date().toISOString(),
          };
        }
      }
    } catch {
      // Fall through to rule-based summary
    }
  }

  // 3. Factual data-driven fallback narrative when no AI API key is configured
  const radiusKm = (stats.radiusMeters / 1000).toFixed(1);
  const parts = [];
  parts.push(
    `Wilayah ${stats.areaName} (radius analisis ${radiusKm} km) berada di kawasan ${stats.city || stats.province || stats.country || 'terpilih'}.`
  );
  if (stats.population.formatted) {
    parts.push(
      `Dengan total penduduk sekitar ${stats.population.formatted} jiwa (${stats.population.scope}${stats.population.year ? `, ${stats.population.year}` : ''})${
        stats.gdp.formatted ? ` dan skala ekonomi ${stats.gdp.formatted}` : ''
      }, kawasan ini memiliki basis pasar lokal yang terukur.`
    );
  }
  if (typeof stats.poi.campuses === 'number' || typeof stats.poi.totalHousing === 'number') {
    const campusPart =
      typeof stats.poi.campuses === 'number'
        ? `${stats.poi.campuses} titik kampus/perguruan tinggi${
            stats.poi.campusSamples.length ? ` (seperti ${stats.poi.campusSamples.slice(0, 2).join(', ')})` : ''
          }`
        : null;
    const housingPart =
      typeof stats.poi.totalHousing === 'number'
        ? `${stats.poi.totalHousing} area/bangunan hunian (${stats.poi.residentialZones ?? 0} kawasan perumahan & ${stats.poi.apartments ?? 0} apartemen/asrama)`
        : null;
    const densityNote =
      (stats.poi.campuses || 0) >= 3 || (stats.poi.totalHousing || 0) >= 20
        ? 'Kepadatan ini menunjukkan potensi tinggi untuk bisnis kuliner, layanan harian, kesehatan, dan ritel lokal.'
        : 'Area ini cocok untuk pendekatan bisnis tersegmentasi sesuai karakter lingkungan sekitar.';
    parts.push(
      `Dalam radius ${radiusKm} km terdeteksi ${[campusPart, housingPart].filter(Boolean).join(' serta ')}. ${densityNote}`
    );
  }

  return {
    text: parts.join(' '),
    provider: 'Auto Summary (Tambahkan GEMINI_API_KEY atau OPENAI_API_KEY di .env untuk narasi AI)',
    model: 'rule-based',
    aiGenerated: false,
    generatedAt: new Date().toISOString(),
  };
}

export async function analyzeAreaStatistics({
  latitude,
  longitude,
  radiusMeters = 5000,
  areaName = '',
  city = '',
  province = '',
  country = '',
  displayName = '',
  forceRefresh = false,
}) {
  const lat = Number(latitude);
  const lng = Number(longitude);
  const radius = Math.max(500, Math.min(Number(radiusMeters) || 5000, 20000));
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    throw new Error('Valid latitude and longitude are required.');
  }

  const id = buildAreaStatsId(lat, lng, radius);
  const db = loadAreaStatsDb();
  if (!forceRefresh && db.records[id]) {
    return { cached: true, record: db.records[id] };
  }

  // Fetch Wikidata (city + province) and Overpass POI counts in parallel
  const [cityWiki, provinceWiki, poi] = await Promise.all([
    city ? fetchWikidataRegionStats(city, country) : Promise.resolve(null),
    province && province !== city ? fetchWikidataRegionStats(province, country) : Promise.resolve(null),
    fetchOverpassCampusAndHousing(lat, lng, radius),
  ]);

  const bpsRef = lookupBpsProvince(province, `${areaName} ${displayName}`);
  const sources = [];

  // 1. Population
  let population = {
    value: null,
    formatted: null,
    year: null,
    scope: city || province || areaName,
    source: 'Tidak tersedia di sumber terbuka',
    sourceUrl: null,
  };

  if (cityWiki?.population?.value) {
    population = {
      value: cityWiki.population.value,
      formatted: formatNumberId(cityWiki.population.value),
      year: cityWiki.population.year,
      scope: cityWiki.entityLabel,
      source: `Wikidata (${cityWiki.entityId})`,
      sourceUrl: cityWiki.wikiUrl,
    };
    sources.push({
      name: `Wikidata — ${cityWiki.entityLabel}`,
      url: cityWiki.wikiUrl,
      note: 'Data demografi / populasi wilayah',
    });
  } else if (bpsRef?.population) {
    population = {
      value: bpsRef.population,
      formatted: formatNumberId(bpsRef.population),
      year: bpsRef.populationYear,
      scope: `Provinsi ${bpsRef.name}`,
      source: 'BPS Indonesia (Proyeksi Penduduk 2023)',
      sourceUrl: bpsRef.sourceUrl,
    };
  } else if (provinceWiki?.population?.value) {
    population = {
      value: provinceWiki.population.value,
      formatted: formatNumberId(provinceWiki.population.value),
      year: provinceWiki.population.year,
      scope: provinceWiki.entityLabel,
      source: `Wikidata (${provinceWiki.entityId})`,
      sourceUrl: provinceWiki.wikiUrl,
    };
  }

  // 2. Regional GDP / PDRB
  let gdp = {
    value: null,
    formatted: null,
    year: null,
    scope: city || province || areaName,
    source: 'Tidak tersedia di sumber terbuka',
    sourceUrl: null,
  };

  if (cityWiki?.gdp?.value) {
    gdp = {
      value: cityWiki.gdp.value,
      formatted: formatCurrencyGdp(cityWiki.gdp.value),
      year: cityWiki.gdp.year,
      scope: cityWiki.entityLabel,
      source: `Wikidata (${cityWiki.entityId})`,
      sourceUrl: cityWiki.wikiUrl,
    };
  } else if (bpsRef?.gdpFormatted) {
    gdp = {
      value: null,
      formatted: bpsRef.gdpFormatted,
      year: bpsRef.gdpYear,
      scope: `Provinsi ${bpsRef.name}`,
      source: 'BPS Indonesia (PDRB ADHB)',
      sourceUrl: bpsRef.sourceUrl,
    };
    sources.push({
      name: `BPS Indonesia — PDRB Provinsi ${bpsRef.name}`,
      url: bpsRef.sourceUrl,
      note: 'Produk Domestik Regional Bruto Atas Dasar Harga Berlaku',
    });
  } else if (provinceWiki?.gdp?.value) {
    gdp = {
      value: provinceWiki.gdp.value,
      formatted: formatCurrencyGdp(provinceWiki.gdp.value),
      year: provinceWiki.gdp.year,
      scope: provinceWiki.entityLabel,
      source: `Wikidata (${provinceWiki.entityId})`,
      sourceUrl: provinceWiki.wikiUrl,
    };
    sources.push({
      name: `Wikidata — ${provinceWiki.entityLabel}`,
      url: provinceWiki.wikiUrl,
      note: 'Data ekonomi / GDP wilayah',
    });
  }

  sources.push({
    name: 'OpenStreetMap / Overpass API',
    url: poi.sourceUrl,
    note: `Hitungan kampus & kawasan hunian dalam radius ${(radius / 1000).toFixed(1)} km`,
  });

  const baseRecord = {
    id,
    areaName: areaName || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
    displayName: displayName || areaName || '',
    city: city || '',
    province: province || '',
    country: country || '',
    latitude: lat,
    longitude: lng,
    radiusMeters: radius,
    population,
    gdp,
    poi,
    sources,
    createdAt: db.records[id]?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const narrative = await generateAreaNarrative(baseRecord);
  const record = {
    ...baseRecord,
    narrative,
  };

  db.records[id] = record;
  saveAreaStatsDb(db);

  return { cached: false, record };
}
