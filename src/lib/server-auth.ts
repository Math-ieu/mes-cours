import crypto from "crypto";
import fs from "fs";
import path from "path";
import { cookies } from "next/headers";
import type { AuthUser, UserProgressState } from "./types";

const DATA_DIR = path.join(process.cwd(), ".data");
const USERS_FILE = path.join(DATA_DIR, "users.json");
const PROGRESS_DIR = path.join(DATA_DIR, "progress");
const SECRET_FILE = path.join(DATA_DIR, ".session-secret");

export const SESSION_COOKIE_NAME = "mes_cours_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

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

function ensureStorage() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(PROGRESS_DIR)) fs.mkdirSync(PROGRESS_DIR, { recursive: true });
  if (!fs.existsSync(USERS_FILE)) {
    fs.writeFileSync(USERS_FILE, JSON.stringify({ users: [] }, null, 2), "utf8");
  }
}

function getSessionSecret(): string {
  if (process.env.MES_COURS_AUTH_SECRET) {
    return process.env.MES_COURS_AUTH_SECRET;
  }
  ensureStorage();
  if (fs.existsSync(SECRET_FILE)) {
    return fs.readFileSync(SECRET_FILE, "utf8").trim();
  }
  const secret = crypto.randomBytes(32).toString("hex");
  fs.writeFileSync(SECRET_FILE, secret, { encoding: "utf8", mode: 0o600 });
  return secret;
}

function readUsersDb(): UsersDb {
  ensureStorage();
  try {
    const raw = fs.readFileSync(USERS_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<UsersDb>;
    return { users: Array.isArray(parsed.users) ? parsed.users : [] };
  } catch {
    return { users: [] };
  }
}

function writeUsersDb(db: UsersDb) {
  ensureStorage();
  fs.writeFileSync(USERS_FILE, JSON.stringify(db, null, 2), "utf8");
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

export function createUserAccount(params: {
  username: string;
  displayName?: string;
  password: string;
  initialProgress?: Partial<UserProgressState>;
}): { ok: true; user: AuthUser; progress: UserProgressState } | { ok: false; error: string } {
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

  const db = readUsersDb();
  if (db.users.some((u) => u.username === username)) {
    return { ok: false, error: "Cet identifiant est déjà utilisé." };
  }

  const salt = crypto.randomBytes(16).toString("hex");
  const passwordHash = hashPassword(params.password, salt);
  const displayName = (params.displayName ?? "").trim() || params.username.trim();
  const newUser: StoredUser = {
    id: crypto.randomUUID(),
    username,
    displayName: displayName.slice(0, 64),
    createdAt: new Date().toISOString(),
    salt,
    passwordHash,
  };

  db.users.push(newUser);
  writeUsersDb(db);

  const progress = normalizeProgress(params.initialProgress);
  saveUserProgress(newUser.id, progress);

  return { ok: true, user: toPublicUser(newUser), progress };
}

export function authenticateUser(params: {
  username: string;
  password: string;
}): { ok: true; user: AuthUser; progress: UserProgressState } | { ok: false; error: string } {
  const username = normalizeUsername(params.username);
  const db = readUsersDb();
  const found = db.users.find((u) => u.username === username);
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

  return {
    ok: true,
    user: toPublicUser(found),
    progress: loadUserProgress(found.id),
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

  const expectedSig = crypto
    .createHmac("sha256", getSessionSecret())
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
  const db = readUsersDb();
  const user = db.users.find((u) => u.id === uid);
  return user ? toPublicUser(user) : null;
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

function progressPathForUser(userId: string): string {
  const safeId = userId.replace(/[^a-zA-Z0-9_-]/g, "");
  return path.join(PROGRESS_DIR, `${safeId}.json`);
}

export function loadUserProgress(userId: string): UserProgressState {
  ensureStorage();
  const file = progressPathForUser(userId);
  if (!fs.existsSync(file)) return { ...EMPTY_PROGRESS };
  try {
    const parsed = JSON.parse(fs.readFileSync(file, "utf8")) as Partial<UserProgressState>;
    return normalizeProgress(parsed);
  } catch {
    return { ...EMPTY_PROGRESS };
  }
}

export function saveUserProgress(userId: string, progress: UserProgressState): UserProgressState {
  ensureStorage();
  const normalized = normalizeProgress(progress);
  fs.writeFileSync(progressPathForUser(userId), JSON.stringify(normalized, null, 2), "utf8");
  return normalized;
}
