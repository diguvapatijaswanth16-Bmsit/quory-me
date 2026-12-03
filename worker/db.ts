import schemaSql from '../db/schema.sql';
import { seedDatabase } from './seed.ts';
import { DEMO_PASSWORD_HASH } from './demo-credentials.ts';

export type Env = {
  DB: D1Database;
  ASSETS: Fetcher;
  APP_NAME?: string;
  OPENAI_API_KEY?: string;
  OPENAI_BASE_URL?: string;
  OPENAI_MODEL?: string;
};

// Bumped when the curriculum or demo data changes; a new value re-runs the
// idempotent seed so deployed databases pick up new chapters and demo classes.
const SCHEMA_VERSION = 'personallearn-2.3.0';

let initPromise: Promise<void> | null = null;

async function init(db: D1Database): Promise<void> {
  // Run each DDL statement separately: D1's exec parser is strict about
  // multi-line scripts and comment lines.
  const statements = schemaSql
    .split('\n')
    .filter((line) => !line.trim().startsWith('--'))
    .join('\n')
    .split(';')
    .map((statement) => statement.trim())
    .filter(Boolean);
  await db.batch(statements.map((statement) => db.prepare(statement)));
  // The version is part of the key, so a new curriculum version re-runs the
  // idempotent seed on databases that already hold an older version.
  const versionKey = `seed_version:${SCHEMA_VERSION}`;
  const claim = await db
    .prepare('INSERT OR IGNORE INTO meta (k, v) VALUES (?, ?)')
    .bind(versionKey, 'seeding')
    .run();
  if ((claim.meta.changes ?? 0) > 0) {
    await seedDatabase(db);
    await db.prepare('INSERT OR REPLACE INTO meta (k, v) VALUES (?, ?)').bind(`${versionKey}:status`, 'complete').run();
    await db.prepare("INSERT OR REPLACE INTO meta (k, v) VALUES ('seed_status', 'complete')").run();
  } else {
    // Another isolate may be seeding right now: wait for it rather than serving
    // a half-built demonstration database.
    for (let attempt = 0; attempt < 40; attempt++) {
      const status = await db.prepare('SELECT v FROM meta WHERE k = ?').bind(`${versionKey}:status`).first<{ v: string }>();
      if (status?.v === 'complete') break;
      await new Promise((resolve) => setTimeout(resolve, 150));
    }
  }
  // Keep the fictional demo accounts on the current work factor.
  await db.prepare('UPDATE users SET password_hash = ? WHERE is_demo = 1 AND password_hash <> ?').bind(DEMO_PASSWORD_HASH, DEMO_PASSWORD_HASH).run();
}

/** Apply the schema and seed demo data exactly once per database. */
export async function ensureDb(db: D1Database): Promise<void> {
  if (!initPromise) {
    initPromise = init(db).catch((error) => {
      initPromise = null;
      throw error;
    });
  }
  return initPromise;
}

export function id(prefix: string): string {
  const bytes = new Uint8Array(9);
  crypto.getRandomValues(bytes);
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
  return `${prefix}_${hex}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}

export async function all<T>(db: D1Database, sql: string, ...params: unknown[]): Promise<T[]> {
  const result = await db.prepare(sql).bind(...params).all<T>();
  return result.results ?? [];
}

export async function one<T>(db: D1Database, sql: string, ...params: unknown[]): Promise<T | null> {
  const row = await db.prepare(sql).bind(...params).first<T>();
  return row ?? null;
}

export async function run(db: D1Database, sql: string, ...params: unknown[]): Promise<D1Result> {
  return db.prepare(sql).bind(...params).run();
}

export function randomCode(len = 6): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  return [...bytes].map((b) => alphabet[b % alphabet.length]).join('');
}
