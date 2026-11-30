import crypto from "crypto";
import fs from "fs";
import path from "path";
import { cookies } from "next/headers";
import { Pool } from "pg";
import type { AuthUser, UserProgressState } from "./types";

const DATA_DIR = path.join(process.cwd(), ".data");
const USERS_FILE = path.join(DATA_DIR, "users.json");
const PROGRESS_DIR = path.join(DATA_DIR, "progress");
const SECRET_FILE = path.join(DATA_DIR, ".session-secret");

export const SESSION_COOKIE_NAME = "mes_cours_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

export class StorageConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StorageConfigError";
  }
}

interface StoredUser extends AuthUser {
  passwordHash: string;
  salt: string;
}

interface UsersDb {
  users: StoredUser[];
}

export const EMPTY_PROGRESS: UserProgressState = {
  version: 1,
  completedLessons: {},
  lastVisited: null,
  quizAnswers: {},
  checklistItems: {},
};

/* ---------- Database / Storage Detection ---------- */

function getDatabaseUrl(): string {
  const direct =
    process.env.DATABASE_URL?.trim() ||
    process.env.POSTGRES_URL?.trim() ||
    process.env.POSTGRES_PRISMA_URL?.trim() ||
    process.env.POSTGRES_URL_NON_POOLING?.trim() ||
    "";
  if (direct) return direct;

  const host = process.env.POSTGRES_POOLER_HOST?.trim() || process.env.POSTGRES_HOST?.trim();
  const password = process.env.POSTGRES_PASSWORD?.trim();
  if (host && password) {
    const user = encodeURIComponent(process.env.POSTGRES_USER?.trim() || "postgres");
    const db = encodeURIComponent(process.env.POSTGRES_DATABASE?.trim() || "postgres");
    const port = process.env.POSTGRES_POOLER_HOST ? "6543" : "5432";
    return `postgresql://${user}:${encodeURIComponent(password)}@${host}:${port}/${db}`;
  }
  return "";
}

function isUsingPostgres(): boolean {
  return getDatabaseUrl().length > 0;
}

const globalForPg = globalThis as unknown as {
  __mesCoursPgPool?: Pool;
  __mesCoursPgPoolUrl?: string;
  __mesCoursSchemaReady?: Promise<void> | null;
};

function getPool(): Pool {
  const rawUrl = getDatabaseUrl();
  if (!rawUrl) {
    throw new StorageConfigError(
      "Variable DATABASE_URL / POSTGRES_URL manquante pour la connexion PostgreSQL."
    );
  }

  if (globalForPg.__mesCoursPgPool && globalForPg.__mesCoursPgPoolUrl === rawUrl) {
    return globalForPg.__mesCoursPgPool;
  }

  const isLocal = /localhost|127\.0\.0\.1/i.test(rawUrl);
  let sslDisabled = /sslmode=disable/i.test(rawUrl);
  let cleanedUrl = rawUrl;

  try {
    const parsed = new URL(rawUrl);
    sslDisabled = parsed.searchParams.get("sslmode") === "disable";
    // Strip sslmode & Prisma/Supavisor params so pg v8 does not override explicit ssl config
    parsed.searchParams.delete("sslmode");
    parsed.searchParams.delete("pgbouncer");
    parsed.searchParams.delete("supa");
    parsed.searchParams.delete("connection_limit");
    cleanedUrl = parsed.toString();
  } catch {
    // Keep rawUrl if URL parsing fails
  }

  const pool = new Pool({
    connectionString: cleanedUrl,
    max: 5,
    idleTimeoutMillis: 20_000,
    connectionTimeoutMillis: 10_000,
    ssl: isLocal || sslDisabled ? undefined : { rejectUnauthorized: false },
  });

  globalForPg.__mesCoursPgPool = pool;
  globalForPg.__mesCoursPgPoolUrl = rawUrl;
  globalForPg.__mesCoursSchemaReady = null;
  return pool;
}

async function ensurePgSchema(): Promise<void> {
  if (!globalForPg.__mesCoursSchemaReady) {
    const pool = getPool();
    globalForPg.__mesCoursSchemaReady = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS public.mes_cours_users (
          id TEXT PRIMARY KEY,
          username TEXT UNIQUE NOT NULL,
          display_name TEXT NOT NULL,
          password_hash TEXT NOT NULL,
          salt TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS public.mes_cours_progress (
          user_id TEXT PRIMARY KEY REFERENCES public.mes_cours_users(id) ON DELETE CASCADE,
          state JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
    })().catch((err) => {
      globalForPg.__mesCoursSchemaReady = null;
      throw err;
    });
  }
  await globalForPg.__mesCoursSchemaReady;
}

/* ---------- Local Filesystem Fallback (Dev / Self-hosted) ---------- */

function ensureLocalStorage() {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    if (!fs.existsSync(PROGRESS_DIR)) fs.mkdirSync(PROGRESS_DIR, { recursive: true });
    if (!fs.existsSync(USERS_FILE)) {
      fs.writeFileSync(USERS_FILE, JSON.stringify({ users: [] }, null, 2), "utf8");
    }
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === "EROFS" || code === "EACCES" || code === "EPERM") {
      throw new StorageConfigError(
        "Stockage serveur en lecture seule : ajoutez une base PostgreSQL / Neon (variable DATABASE_URL) dans Vercel Storage puis redéployez."
      );
    }
    throw err;
  }
}

function readLocalUsersDb(): UsersDb {
  ensureLocalStorage();
  try {
    const raw = fs.readFileSync(USERS_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<UsersDb>;
    return { users: Array.isArray(parsed.users) ? parsed.users : [] };
  } catch {
    return { users: [] };
  }
}

function writeLocalUsersDb(db: UsersDb) {
  ensureLocalStorage();
  fs.writeFileSync(USERS_FILE, JSON.stringify(db, null, 2), "utf8");
}

function progressPathForUser(userId: string): string {
  const safeId = userId.replace(/[^a-zA-Z0-9_-]/g, "");
  return path.join(PROGRESS_DIR, `${safeId}.json`);
}

/* ---------- Crypto & Session Helpers ---------- */

function getSessionSecret(): string {
  if (process.env.MES_COURS_AUTH_SECRET) {
    return process.env.MES_COURS_AUTH_SECRET;
  }
  const dbUrl = getDatabaseUrl();
  if (dbUrl) {
    // Deterministic secret derived from DB credentials across serverless instances
    return crypto
      .createHmac("sha256", "mes-cours-session-secret-v1")
      .update(dbUrl)
      .digest("hex");
  }
  ensureLocalStorage();
  if (fs.existsSync(SECRET_FILE)) {
    return fs.readFileSync(SECRET_FILE, "utf8").trim();
  }
  const secret = crypto.randomBytes(32).toString("hex");
  fs.writeFileSync(SECRET_FILE, secret, { encoding: "utf8", mode: 0o600 });
  return secret;
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString("hex");
}

function toPublicUser(user: StoredUser): AuthUser {
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    createdAt: user.createdAt,
  };
}

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase();
}

export function validateUsername(username: string): boolean {
  return /^[a-z0-9._@-]{3,64}$/.test(username);
}

export function normalizeProgress(raw?: Partial<UserProgressState> | null): UserProgressState {
  if (!raw || typeof raw !== "object") {
    return { ...EMPTY_PROGRESS };
  }
  return {
    version: 1,
    completedLessons:
      raw.completedLessons && typeof raw.completedLessons === "object" ? raw.completedLessons : {},
    lastVisited:
      raw.lastVisited &&
      typeof raw.lastVisited === "object" &&
      typeof raw.lastVisited.courseSlug === "string" &&
      typeof raw.lastVisited.lessonId === "string"
        ? { courseSlug: raw.lastVisited.courseSlug, lessonId: raw.lastVisited.lessonId }
        : null,
    quizAnswers: raw.quizAnswers && typeof raw.quizAnswers === "object" ? raw.quizAnswers : {},
    checklistItems:
      raw.checklistItems && typeof raw.checklistItems === "object" ? raw.checklistItems : {},
  };
}

/* ---------- Auth Operations ---------- */

export async function createUserAccount(params: {
  username: string;
  displayName?: string;
  password: string;
  initialProgress?: Partial<UserProgressState>;
}): Promise<
  { ok: true; user: AuthUser; progress: UserProgressState } | { ok: false; error: string }
> {
  const username = normalizeUsername(params.username);
  if (!validateUsername(username)) {
    return {
      ok: false,
      error: "L'identifiant doit contenir 3 à 64 caractères (lettres, chiffres, ., _, -, @).",
    };
  }
  if (!params.password || params.password.length < 4) {
    return {
      ok: false,
      error: "Le mot de passe doit contenir au moins 4 caractères.",
    };
  }

  const salt = crypto.randomBytes(16).toString("hex");
  const passwordHash = hashPassword(params.password, salt);
  const displayName = ((params.displayName ?? "").trim() || params.username.trim()).slice(0, 64);
  const createdAt = new Date().toISOString();
  const id = crypto.randomUUID();
  const progress = normalizeProgress(params.initialProgress);

  if (isUsingPostgres()) {
    await ensurePgSchema();
    const pool = getPool();
    try {
      await pool.query(
        `INSERT INTO public.mes_cours_users (id, username, display_name, password_hash, salt, created_at)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [id, username, displayName, passwordHash, salt, createdAt]
      );
      await pool.query(
        `INSERT INTO public.mes_cours_progress (user_id, state, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (user_id) DO UPDATE SET state = EXCLUDED.state, updated_at = NOW()`,
        [id, JSON.stringify(progress)]
      );
    } catch (err) {
      const pgCode = (err as { code?: string })?.code;
      if (pgCode === "23505") {
        return { ok: false, error: "Cet identifiant est déjà utilisé." };
      }
      throw err;
    }

    return {
      ok: true,
      user: { id, username, displayName, createdAt },
      progress,
    };
  }

  // Local JSON fallback
  const db = readLocalUsersDb();
  if (db.users.some((u) => u.username === username)) {
    return { ok: false, error: "Cet identifiant est déjà utilisé." };
  }

  const newUser: StoredUser = {
    id,
    username,
    displayName,
    createdAt,
    salt,
    passwordHash,
  };
  db.users.push(newUser);
  writeLocalUsersDb(db);
  await saveUserProgress(id, progress);

  return { ok: true, user: toPublicUser(newUser), progress };
}

export async function authenticateUser(params: {
  username: string;
  password: string;
}): Promise<
  { ok: true; user: AuthUser; progress: UserProgressState } | { ok: false; error: string }
> {
  const username = normalizeUsername(params.username);
  let found: StoredUser | null = null;

  if (isUsingPostgres()) {
    await ensurePgSchema();
    const pool = getPool();
    const res = await pool.query<{
      id: string;
      username: string;
      display_name: string;
      password_hash: string;
      salt: string;
      created_at: Date | string;
    }>(
      `SELECT id, username, display_name, password_hash, salt, created_at
       FROM public.mes_cours_users
       WHERE username = $1
       LIMIT 1`,
      [username]
    );

    const row = res.rows[0];
    if (row) {
      found = {
        id: row.id,
        username: row.username,
        displayName: row.display_name,
        passwordHash: row.password_hash,
        salt: row.salt,
        createdAt:
          row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
      };
    }
  } else {
    const db = readLocalUsersDb();
    found = db.users.find((u) => u.username === username) ?? null;
  }

  if (!found) {
    return { ok: false, error: "Identifiant ou mot de passe incorrect." };
  }

  const candidateHex = hashPassword(params.password, found.salt);
  const expectedBuf = Buffer.from(found.passwordHash, "hex");
  const candidateBuf = Buffer.from(candidateHex, "hex");
  if (
    expectedBuf.length !== candidateBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, candidateBuf)
  ) {
    return { ok: false, error: "Identifiant ou mot de passe incorrect." };
  }

  const progress = await loadUserProgress(found.id);
  return {
    ok: true,
    user: toPublicUser(found),
    progress,
  };
}

export function createSessionToken(userId: string): string {
  const payload = {
    uid: userId,
    exp: Date.now() + SESSION_MAX_AGE_SECONDS * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined): string | null {
  if (!token || !token.includes(".")) return null;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;

  let secret: string;
  try {
    secret = getSessionSecret();
  } catch {
    return null;
  }

  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as {
      uid?: string;
      exp?: number;
    };
    if (!parsed.uid || !parsed.exp || Date.now() > parsed.exp) {
      return null;
    }
    return parsed.uid;
  } catch {
    return null;
  }
}

export async function getSessionUser(): Promise<AuthUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  const uid = verifySessionToken(token);
  if (!uid) return null;

  if (isUsingPostgres()) {
    await ensurePgSchema();
    const pool = getPool();
    const res = await pool.query<{
      id: string;
      username: string;
      display_name: string;
      created_at: Date | string;
    }>(
      `SELECT id, username, display_name, created_at
       FROM public.mes_cours_users
       WHERE id = $1
       LIMIT 1`,
      [uid]
    );
    const row = res.rows[0];
    if (!row) return null;
    return {
      id: row.id,
      username: row.username,
      displayName: row.display_name,
      createdAt:
        row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    };
  }

  try {
    const db = readLocalUsersDb();
    const user = db.users.find((u) => u.id === uid);
    return user ? toPublicUser(user) : null;
  } catch {
    return null;
  }
}

/* ---------- Progress Storage ---------- */

export async function loadUserProgress(userId: string): Promise<UserProgressState> {
  if (isUsingPostgres()) {
    await ensurePgSchema();
    const pool = getPool();
    const res = await pool.query<{ state: Partial<UserProgressState> }>(
      `SELECT state FROM public.mes_cours_progress WHERE user_id = $1 LIMIT 1`,
      [userId]
    );
    return normalizeProgress(res.rows[0]?.state ?? null);
  }

  ensureLocalStorage();
  const file = progressPathForUser(userId);
  if (!fs.existsSync(file)) return { ...EMPTY_PROGRESS };
  try {
    const parsed = JSON.parse(fs.readFileSync(file, "utf8")) as Partial<UserProgressState>;
    return normalizeProgress(parsed);
  } catch {
    return { ...EMPTY_PROGRESS };
  }
}

export async function saveUserProgress(
  userId: string,
  progress: UserProgressState
): Promise<UserProgressState> {
  const normalized = normalizeProgress(progress);

  if (isUsingPostgres()) {
    await ensurePgSchema();
    const pool = getPool();
    await pool.query(
      `INSERT INTO public.mes_cours_progress (user_id, state, updated_at)
       VALUES ($1, $2::jsonb, NOW())
       ON CONFLICT (user_id) DO UPDATE SET state = EXCLUDED.state, updated_at = NOW()`,
      [userId, JSON.stringify(normalized)]
    );
    return normalized;
  }

  ensureLocalStorage();
  fs.writeFileSync(progressPathForUser(userId), JSON.stringify(normalized, null, 2), "utf8");
  return normalized;
}
