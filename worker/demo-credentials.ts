// Shared demo credentials. The hash is precomputed so seeding never spends CPU
// hashing the same password for every fictional account. Real sign-ups are
// hashed per user (worker/auth.ts), and every stored hash records its own
// iteration count so the work factor can be raised without breaking accounts.

export const DEMO_PASSWORD = 'Demo@2026';
export const DEMO_PASSWORD_HASH = 'pbkdf2$12000$UGVyc29uYUxlYXJuRGVtb1NhbHQ=$SHV9F0TFWh6ptM8lsnWmlCR0Rzq/Y2VtxTPgDOEFgWE=';
