import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const OUTPUT_DIR = path.resolve(__dirname, '..', 'output');

export function ensureOutputDir() {
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }
}

export function escapeCsvCell(value) {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function toCsv(items, columns) {
  if (!Array.isArray(items) || items.length === 0) {
    return columns ? `${columns.join(',')}\n` : '';
  }
  const cols = columns || Object.keys(items[0]);
  const header = cols.map(escapeCsvCell).join(',');
  const rows = items.map((item) => cols.map((col) => escapeCsvCell(item[col])).join(','));
  return `${header}\n${rows.join('\n')}\n`;
}

export function slugify(text) {
  return String(text || 'scrape')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50) || 'scrape';
}

export function saveRunOutput({ mode, label, items, meta = {}, ownerUserId = null, ownerUsername = null }) {
  ensureOutputDir();
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const id = `${timestamp}_${mode}_${slugify(label)}`;
  const jsonPath = path.join(OUTPUT_DIR, `${id}.json`);
  const csvPath = path.join(OUTPUT_DIR, `${id}.csv`);

  const payload = {
    id,
    mode,
    label,
    ownerUserId: ownerUserId || meta.ownerUserId || null,
    ownerUsername: ownerUsername || meta.ownerUsername || null,
    createdAt: new Date().toISOString(),
    count: items.length,
    meta: {
      ...meta,
      ownerUserId: ownerUserId || meta.ownerUserId || null,
      ownerUsername: ownerUsername || meta.ownerUsername || null,
    },
    items,
  };

  fs.writeFileSync(jsonPath, JSON.stringify(payload, null, 2), 'utf8');
  fs.writeFileSync(csvPath, toCsv(items), 'utf8');

  return { id, jsonPath, csvPath, count: items.length };
}

export function listSavedRuns({ ownerUserId = null, includeAll = false } = {}) {
  ensureOutputDir();
  const files = fs
    .readdirSync(OUTPUT_DIR)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .reverse();

  return files.map((file) => {
    try {
      const raw = JSON.parse(fs.readFileSync(path.join(OUTPUT_DIR, file), 'utf8'));
      const runOwnerId = raw.ownerUserId || raw.meta?.ownerUserId || null;
      const runOwnerName = raw.ownerUsername || raw.meta?.ownerUsername || null;

      if (!includeAll && ownerUserId) {
        if (runOwnerId !== ownerUserId) return null;
      }

      return {
        id: raw.id || file.replace(/\.json$/, ''),
        mode: raw.mode || 'places',
        label: raw.label || file,
        ownerUserId: runOwnerId,
        ownerUsername: runOwnerName,
        createdAt: raw.createdAt || null,
        count: raw.count ?? (Array.isArray(raw.items) ? raw.items.length : 0),
        diffSummary: raw.meta?.diffSummary || null,
      };
    } catch {
      return null;
    }
  }).filter(Boolean);
}

export function readSavedRun(id) {
  const safeId = path.basename(id).replace(/\.(json|csv)$/, '');
  const jsonPath = path.join(OUTPUT_DIR, `${safeId}.json`);
  if (!fs.existsSync(jsonPath)) return null;
  return JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
}
