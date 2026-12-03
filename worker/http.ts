import type { Context } from 'hono';
import type { SessionUser } from './auth.ts';
import type { Env } from './db.ts';

export type AppEnv = { Bindings: Env; Variables: { user: SessionUser } };

export function fail(c: Context<any, any, any>, status: 400 | 401 | 403 | 404 | 409 | 422 | 429 | 500, message: string, extra?: Record<string, unknown>) {
  return c.json({ error: message, ...extra }, status);
}

export async function body<T = Record<string, unknown>>(c: Context<any, any, any>): Promise<T | null> {
  try {
    const parsed = await c.req.json();
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    return parsed as T;
  } catch {
    return null;
  }
}

export function str(value: unknown, max = 500): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

export function num(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) return Number(value);
  return null;
}

export function validEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 160;
}

export function validPassword(password: string): boolean {
  return password.length >= 8 && password.length <= 200;
}

export function requireUser(c: Context<AppEnv>): SessionUser {
  const user = c.get('user');
  if (!user) throw new HttpError(401, 'Sign in required');
  return user;
}

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function clientError(c: Context<AppEnv>, error: unknown) {
  if (error instanceof HttpError) {
    return c.json({ error: error.message }, error.status as 400);
  }
  console.error('api error', error);
  return c.json({ error: 'Something went wrong on the server.' }, 500);
}
