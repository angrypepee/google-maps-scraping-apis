import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DATA_DIR } from './store.js';

export const USERS_DB_PATH = path.join(DATA_DIR, 'users-db.json');
export const SESSION_COOKIE_NAME = 'gm_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export const ALL_PERMISSIONS = [
  { id: 'data:read', label: 'Read Data & Maps', description: 'View saved places, categories, history, and map overlays' },
  { id: 'data:export', label: 'Export CSV / JSON', description: 'Download scraped datasets as CSV or JSON' },
  { id: 'scrape:run', label: 'Run Scraper', description: 'Start and cancel Google Maps Places & Reviews scrapes' },
  { id: 'stats:analyze', label: 'Area Statistics & AI', description: 'Generate demographic/GDP stats and AI narratives' },
  { id: 'db:sync', label: 'Sync Database', description: 'Re-sync output files into the master database' },
  { id: 'users:manage', label: 'Manage Users', description: 'Create, edit, disable, or delete non-superadmin accounts' },
  { id: 'roles:manage', label: 'Manage Roles & Limits', description: 'Create and update custom roles, permissions, and quotas' },
];

export const ALL_PERMISSION_IDS = ALL_PERMISSIONS.map((p) => p.id);

export const DEFAULT_ROLES = {
  superadmin: {
    id: 'superadmin',
    name: 'Super Admin',
    description: 'Unrestricted owner access to all features, users, and role definitions. Cannot be deleted or modified by other roles.',
    system: true,
    protected: true,
    permissions: [...ALL_PERMISSION_IDS],
    limits: {
      maxPlacesPerScrape: 0, // 0 = unlimited
      maxReviewsPerScrape: 0,
      dailyScrapeLimit: 0,
      dailyAreaStatsLimit: 0,
    },
  },
  admin: {
    id: 'admin',
    name: 'Admin',
    description: 'Can run scrapes, analyze areas, and manage non-superadmin users. Cannot edit, reset password, or delete Super Admin.',
    system: true,
    protected: false,
    permissions: ['data:read', 'data:export', 'scrape:run', 'stats:analyze', 'db:sync', 'users:manage'],
    limits: {
      maxPlacesPerScrape: 100,
      maxReviewsPerScrape: 150,
      dailyScrapeLimit: 50,
      dailyAreaStatsLimit: 50,
    },
  },
  general_user: {
    id: 'general_user',
    name: 'General User',
    description: 'Standard shared access with configurable scrape and analysis limits.',
    system: true,
    protected: false,
    permissions: ['data:read', 'data:export', 'scrape:run', 'stats:analyze'],
    limits: {
      maxPlacesPerScrape: 20,
      maxReviewsPerScrape: 30,
      dailyScrapeLimit: 5,
      dailyAreaStatsLimit: 10,
    },
  },
};

const sessions = new Map();

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return { salt, hash };
}

function verifyPassword(password, salt, expectedHash) {
  if (!salt || !expectedHash) return false;
  const derived = crypto.scryptSync(String(password), salt, 64);
  const expected = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function normalizeLimits(limits = {}) {
  const num = (v, fallback = 0) => {
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : fallback;
  };
  return {
    maxPlacesPerScrape: num(limits.maxPlacesPerScrape, 0),
    maxReviewsPerScrape: num(limits.maxReviewsPerScrape, 0),
    dailyScrapeLimit: num(limits.dailyScrapeLimit, 0),
    dailyAreaStatsLimit: num(limits.dailyAreaStatsLimit, 0),
  };
}

function normalizePermissions(perms = []) {
  const allowed = new Set(ALL_PERMISSION_IDS);
  return Array.from(new Set((Array.isArray(perms) ? perms : []).filter((p) => allowed.has(p))));
}

function getTodayKey() {
  return new Date().toISOString().slice(0, 10);
}

function loadUsersDb() {
  ensureDataDir();
  if (!fs.existsSync(USERS_DB_PATH)) {
    return {
      version: 2,
      updatedAt: new Date().toISOString(),
      roles: structuredClone(DEFAULT_ROLES),
      users: [],
      usage: {},
    };
  }

  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(USERS_DB_PATH, 'utf8'));
  } catch {
    parsed = null;
  }

  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.users)) {
    return {
      version: 2,
      updatedAt: new Date().toISOString(),
      roles: structuredClone(DEFAULT_ROLES),
      users: [],
      usage: {},
    };
  }

  let mutated = false;
  if (!parsed.roles || typeof parsed.roles !== 'object') {
    parsed.roles = structuredClone(DEFAULT_ROLES);
    mutated = true;
  } else {
    // Ensure built-in roles always exist and superadmin stays immutable
    parsed.roles.superadmin = structuredClone(DEFAULT_ROLES.superadmin);
    if (!parsed.roles.admin) {
      parsed.roles.admin = structuredClone(DEFAULT_ROLES.admin);
      mutated = true;
    }
    if (!parsed.roles.general_user) {
      parsed.roles.general_user = structuredClone(DEFAULT_ROLES.general_user);
      mutated = true;
    }
  }

  if (!parsed.usage || typeof parsed.usage !== 'object') {
    parsed.usage = {};
    mutated = true;
  }

  // Migrate v1 -> v2: promote primary admin to superadmin if no superadmin exists yet
  const hasSuperadmin = parsed.users.some((u) => u.role === 'superadmin');
  if (!hasSuperadmin && parsed.users.length > 0) {
    const firstAdmin =
      parsed.users.find((u) => u.username === 'admin') ||
      parsed.users.find((u) => u.role === 'admin');
    if (firstAdmin) {
      firstAdmin.role = 'superadmin';
      firstAdmin.displayName = firstAdmin.displayName === 'Administrator' ? 'Super Admin' : firstAdmin.displayName;
      mutated = true;
    }
  }

  // Migrate legacy v1 roles (operator/viewer -> general_user) if those role definitions don't exist
  for (const u of parsed.users) {
    if (!parsed.roles[u.role]) {
      u.role = 'general_user';
      mutated = true;
    }
  }

  if (parsed.version !== 2) {
    parsed.version = 2;
    mutated = true;
  }

  if (mutated) {
    saveUsersDb(parsed);
  }
  return parsed;
}

function saveUsersDb(db) {
  ensureDataDir();
  db.updatedAt = new Date().toISOString();
  const tmpPath = `${USERS_DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpPath, USERS_DB_PATH);
}

export function getRoleDefinition(roleId, db = loadUsersDb()) {
  if (roleId === 'superadmin') return structuredClone(DEFAULT_ROLES.superadmin);
  return db.roles[roleId] || db.roles.general_user;
}

export function getUserUsageToday(userId, db = loadUsersDb()) {
  const day = getTodayKey();
  const entry = db.usage?.[userId]?.[day] || { scrapes: 0, areaStats: 0 };
  return {
    date: day,
    scrapes: Number(entry.scrapes) || 0,
    areaStats: Number(entry.areaStats) || 0,
  };
}

export function incrementUserUsage(userId, field) {
  const db = loadUsersDb();
  const day = getTodayKey();
  if (!db.usage[userId]) db.usage[userId] = {};
  if (!db.usage[userId][day]) db.usage[userId][day] = { scrapes: 0, areaStats: 0 };
  db.usage[userId][day][field] = (Number(db.usage[userId][day][field]) || 0) + 1;
  saveUsersDb(db);
  return db.usage[userId][day];
}

export function checkUserLimit(user, limitType, requestedAmount = 1) {
  if (!user || user.role === 'superadmin') {
    return { allowed: true, limits: DEFAULT_ROLES.superadmin.limits };
  }
  const db = loadUsersDb();
  const roleDef = getRoleDefinition(user.role, db);
  const limits = normalizeLimits(roleDef?.limits);
  const usage = getUserUsageToday(user.id, db);

  if (limitType === 'places') {
    if (limits.maxPlacesPerScrape > 0 && requestedAmount > limits.maxPlacesPerScrape) {
      return {
        allowed: false,
        status: 403,
        error: `Role "${roleDef.name}" is limited to max ${limits.maxPlacesPerScrape} places per scrape.`,
      };
    }
    if (limits.dailyScrapeLimit > 0 && usage.scrapes >= limits.dailyScrapeLimit) {
      return {
        allowed: false,
        status: 429,
        error: `Daily scrape limit reached (${usage.scrapes}/${limits.dailyScrapeLimit}) for role "${roleDef.name}".`,
      };
    }
  }

  if (limitType === 'reviews') {
    if (limits.maxReviewsPerScrape > 0 && requestedAmount > limits.maxReviewsPerScrape) {
      return {
        allowed: false,
        status: 403,
        error: `Role "${roleDef.name}" is limited to max ${limits.maxReviewsPerScrape} reviews per scrape.`,
      };
    }
    if (limits.dailyScrapeLimit > 0 && usage.scrapes >= limits.dailyScrapeLimit) {
      return {
        allowed: false,
        status: 429,
        error: `Daily scrape limit reached (${usage.scrapes}/${limits.dailyScrapeLimit}) for role "${roleDef.name}".`,
      };
    }
  }

  if (limitType === 'areaStats') {
    if (limits.dailyAreaStatsLimit > 0 && usage.areaStats >= limits.dailyAreaStatsLimit) {
      return {
        allowed: false,
        status: 429,
        error: `Daily area analysis limit reached (${usage.areaStats}/${limits.dailyAreaStatsLimit}) for role "${roleDef.name}".`,
      };
    }
  }

  return { allowed: true, limits, usage };
}

export function sanitizeUser(user, db = loadUsersDb()) {
  if (!user) return null;
  const roleDef = getRoleDefinition(user.role, db);
  const permissions = user.role === 'superadmin' ? [...ALL_PERMISSION_IDS] : normalizePermissions(roleDef?.permissions);
  const limits = user.role === 'superadmin' ? DEFAULT_ROLES.superadmin.limits : normalizeLimits(roleDef?.limits);
  const usageToday = getUserUsageToday(user.id, db);

  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName || user.username,
    role: user.role,
    roleName: roleDef?.name || user.role,
    active: user.active !== false,
    permissions,
    limits,
    usageToday,
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt || null,
  };
}

export function ensureDefaultAdmin() {
  const db = loadUsersDb();
  if (db.users.length > 0) {
    return { created: false, username: null, password: null };
  }

  const username = (process.env.ADMIN_USERNAME || 'admin').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || 'admin123';
  const { salt, hash } = hashPassword(password);

  db.users.push({
    id: crypto.randomUUID(),
    username,
    displayName: 'Super Admin',
    role: 'superadmin',
    active: true,
    salt,
    passwordHash: hash,
    createdAt: new Date().toISOString(),
    lastLoginAt: null,
  });
  saveUsersDb(db);

  return { created: true, username, password };
}

export function authenticateUser(username, password) {
  const cleanUsername = String(username || '').trim().toLowerCase();
  if (!cleanUsername || !password) return null;

  const db = loadUsersDb();
  const user = db.users.find((u) => u.username.toLowerCase() === cleanUsername);
  if (!user || user.active === false) return null;

  if (!verifyPassword(password, user.salt, user.passwordHash)) {
    return null;
  }

  user.lastLoginAt = new Date().toISOString();
  saveUsersDb(db);
  return sanitizeUser(user, db);
}

export function createSession(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, {
    userId,
    expiresAt: Date.now() + SESSION_TTL_MS,
  });
  return token;
}

export function destroySession(token) {
  if (token) sessions.delete(token);
}

export function destroyUserSessions(userId) {
  for (const [token, session] of sessions.entries()) {
    if (session.userId === userId) {
      sessions.delete(token);
    }
  }
}

export function parseCookies(cookieHeader = '') {
  const out = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    out[key] = decodeURIComponent(val);
  }
  return out;
}

export function getUserFromRequest(req) {
  const cookies = parseCookies(req.headers.cookie || '');
  const token = cookies[SESSION_COOKIE_NAME];
  if (!token) return null;

  const session = sessions.get(token);
  if (!session) return null;
  if (Date.now() > session.expiresAt) {
    sessions.delete(token);
    return null;
  }

  const db = loadUsersDb();
  const user = db.users.find((u) => u.id === session.userId);
  if (!user || user.active === false) {
    sessions.delete(token);
    return null;
  }
  return sanitizeUser(user, db);
}

export function hasPermission(user, permission) {
  if (!user || !user.role) return false;
  if (user.role === 'superadmin') return true;
  return Array.isArray(user.permissions) && user.permissions.includes(permission);
}

export function requireAuth(req, res, next) {
  const user = getUserFromRequest(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  req.user = user;
  next();
}

export function requirePermission(permission) {
  return (req, res, next) => {
    const user = getUserFromRequest(req);
    if (!user) {
      res.status(401).json({ error: 'Authentication required. Please sign in.' });
      return;
    }
    if (!hasPermission(user, permission)) {
      res.status(403).json({
        error: `Forbidden: role "${user.roleName || user.role}" does not have permission "${permission}".`,
      });
      return;
    }
    req.user = user;
    next();
  };
}

// ==================== ROLES CRUD ====================

export function listRoles() {
  const db = loadUsersDb();
  const order = { superadmin: 0, admin: 1, general_user: 2 };
  return Object.values(db.roles).sort((a, b) => {
    const oa = order[a.id] ?? 99;
    const ob = order[b.id] ?? 99;
    if (oa !== ob) return oa - ob;
    return a.name.localeCompare(b.name);
  });
}

export function createRole({ id, name, description = '', permissions = [], limits = {} }) {
  const cleanName = String(name || '').trim();
  if (!cleanName || cleanName.length < 2) {
    throw new Error('Role name must be at least 2 characters.');
  }
  const rawId = String(id || cleanName)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');

  if (!/^[a-z][a-z0-9_]{1,31}$/.test(rawId)) {
    throw new Error('Role ID must start with a letter and be 2–32 lowercase letters, numbers, or underscores.');
  }

  const db = loadUsersDb();
  if (db.roles[rawId]) {
    throw new Error(`Role "${rawId}" already exists.`);
  }

  const newRole = {
    id: rawId,
    name: cleanName,
    description: String(description || '').trim(),
    system: false,
    protected: false,
    permissions: normalizePermissions(permissions),
    limits: normalizeLimits(limits),
  };

  db.roles[rawId] = newRole;
  saveUsersDb(db);
  return newRole;
}

export function updateRole(roleId, { name, description, permissions, limits }) {
  if (roleId === 'superadmin') {
    throw new Error('Super Admin role is protected and always has full unrestricted access.');
  }
  const db = loadUsersDb();
  const role = db.roles[roleId];
  if (!role) {
    throw new Error('Role not found.');
  }

  if (name !== undefined && String(name).trim()) {
    role.name = String(name).trim();
  }
  if (description !== undefined) {
    role.description = String(description).trim();
  }
  if (permissions !== undefined) {
    role.permissions = normalizePermissions(permissions);
  }
  if (limits !== undefined) {
    role.limits = normalizeLimits(limits);
  }

  saveUsersDb(db);
  return role;
}

export function deleteRole(roleId) {
  const db = loadUsersDb();
  const role = db.roles[roleId];
  if (!role) {
    throw new Error('Role not found.');
  }
  if (role.system || role.protected) {
    throw new Error(`Built-in role "${role.name}" cannot be deleted.`);
  }
  const assignedCount = db.users.filter((u) => u.role === roleId).length;
  if (assignedCount > 0) {
    throw new Error(`Cannot delete role "${role.name}" while ${assignedCount} user(s) are assigned to it.`);
  }

  delete db.roles[roleId];
  saveUsersDb(db);
  return true;
}

// ==================== USERS CRUD WITH SUPERADMIN PROTECTION ====================

export function listUsers() {
  const db = loadUsersDb();
  return db.users.map((u) => sanitizeUser(u, db));
}

export function createUser({ username, displayName = '', password, role = 'general_user' }, actingUser) {
  const cleanUsername = String(username || '').trim().toLowerCase();
  if (!/^[a-z0-9._-]{3,32}$/.test(cleanUsername)) {
    throw new Error('Username must be 3–32 characters (letters, numbers, ., _, -).');
  }
  if (!password || String(password).length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }

  const db = loadUsersDb();
  if (!db.roles[role]) {
    throw new Error(`Unknown role "${role}".`);
  }
  if (role === 'superadmin' && actingUser?.role !== 'superadmin') {
    const err = new Error('Forbidden: only Super Admin can create a Super Admin account.');
    err.status = 403;
    throw err;
  }
  if (db.users.some((u) => u.username.toLowerCase() === cleanUsername)) {
    throw new Error(`Username "${cleanUsername}" already exists.`);
  }

  const { salt, hash } = hashPassword(password);
  const newUser = {
    id: crypto.randomUUID(),
    username: cleanUsername,
    displayName: String(displayName || '').trim() || cleanUsername,
    role,
    active: true,
    salt,
    passwordHash: hash,
    createdAt: new Date().toISOString(),
    lastLoginAt: null,
  };

  db.users.push(newUser);
  saveUsersDb(db);
  return sanitizeUser(newUser, db);
}

export function updateUser(id, { displayName, role, active, password }, actingUser) {
  const db = loadUsersDb();
  const user = db.users.find((u) => u.id === id);
  if (!user) {
    throw new Error('User not found.');
  }

  const actingIsSuperadmin = actingUser?.role === 'superadmin';
  const targetIsSuperadmin = user.role === 'superadmin';

  // Strict protection: non-superadmin (including admin) CANNOT modify superadmin or change superadmin password
  if (targetIsSuperadmin && !actingIsSuperadmin) {
    const err = new Error('Forbidden: Admin cannot modify a Super Admin account or change their password.');
    err.status = 403;
    throw err;
  }

  // Non-superadmin cannot promote anyone to superadmin
  if (role === 'superadmin' && !actingIsSuperadmin) {
    const err = new Error('Forbidden: only Super Admin can assign the Super Admin role.');
    err.status = 403;
    throw err;
  }

  const activeSuperadminCount = db.users.filter((u) => u.role === 'superadmin' && u.active !== false).length;

  if (role !== undefined) {
    if (!db.roles[role]) {
      throw new Error(`Unknown role "${role}".`);
    }
    if (targetIsSuperadmin && user.active !== false && role !== 'superadmin' && activeSuperadminCount <= 1) {
      throw new Error('Cannot demote the last active Super Admin.');
    }
    if (user.id === actingUser?.id && role !== user.role) {
      throw new Error('You cannot change your own role.');
    }
    user.role = role;
  }

  if (active !== undefined) {
    const nextActive = Boolean(active);
    if (targetIsSuperadmin && user.active !== false && !nextActive && activeSuperadminCount <= 1) {
      throw new Error('Cannot disable the last active Super Admin.');
    }
    if (user.id === actingUser?.id && !nextActive) {
      throw new Error('You cannot disable your own account.');
    }
    user.active = nextActive;
    if (!nextActive) {
      destroyUserSessions(user.id);
    }
  }

  if (displayName !== undefined && String(displayName).trim()) {
    user.displayName = String(displayName).trim();
  }

  if (password !== undefined && String(password).length > 0) {
    if (String(password).length < 6) {
      throw new Error('Password must be at least 6 characters.');
    }
    const { salt, hash } = hashPassword(password);
    user.salt = salt;
    user.passwordHash = hash;
  }

  saveUsersDb(db);
  return sanitizeUser(user, db);
}

export function deleteUser(id, actingUser) {
  const db = loadUsersDb();
  const idx = db.users.findIndex((u) => u.id === id);
  if (idx === -1) {
    throw new Error('User not found.');
  }
  const target = db.users[idx];

  if (target.id === actingUser?.id) {
    throw new Error('You cannot delete your own account.');
  }

  // Strict protection: non-superadmin (including admin) CANNOT delete superadmin
  if (target.role === 'superadmin' && actingUser?.role !== 'superadmin') {
    const err = new Error('Forbidden: Admin cannot delete a Super Admin account.');
    err.status = 403;
    throw err;
  }

  const activeSuperadminCount = db.users.filter((u) => u.role === 'superadmin' && u.active !== false).length;
  if (target.role === 'superadmin' && target.active !== false && activeSuperadminCount <= 1) {
    throw new Error('Cannot delete the last active Super Admin.');
  }

  db.users.splice(idx, 1);
  destroyUserSessions(target.id);
  saveUsersDb(db);
  return true;
}

export function changeOwnPassword(userId, currentPassword, newPassword) {
  if (!newPassword || String(newPassword).length < 6) {
    throw new Error('New password must be at least 6 characters.');
  }
  const db = loadUsersDb();
  const user = db.users.find((u) => u.id === userId);
  if (!user) throw new Error('User not found.');
  if (!verifyPassword(currentPassword, user.salt, user.passwordHash)) {
    throw new Error('Current password is incorrect.');
  }
  const { salt, hash } = hashPassword(newPassword);
  user.salt = salt;
  user.passwordHash = hash;
  saveUsersDb(db);
  return true;
}
