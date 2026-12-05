import { drizzle as drizzleNodePg } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema.js";
import { config } from "../config.js";

const { Pool } = pg;

export type AppDatabase = ReturnType<typeof drizzleNodePg<typeof schema>> | any;

let dbInstance: AppDatabase | null = null;
let pgliteInstance: any = null;
let poolInstance: pg.Pool | null = null;

export async function getDb(): Promise<AppDatabase> {
  if (dbInstance) {
    return dbInstance;
  }

  if (config.databaseUrl && config.databaseUrl.trim().length > 0) {
    poolInstance = new Pool({
      connectionString: config.databaseUrl,
      ssl: config.isProduction ? { rejectUnauthorized: false } : undefined,
      max: config.isProduction ? 1 : 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    });
    // Ensure all tables and constraints exist on target database
    await initPostgresSchema(poolInstance);
    dbInstance = drizzleNodePg(poolInstance, { schema });

    // Seed initial baseline records if needed (safe non-blocking on missing admin password)
    try {
      const { seedInitialData } = await import("./seed.js");
      await seedInitialData();
    } catch (seedErr: any) {
      console.warn("[AMTMP DB Init Seed Notice]:", seedErr?.message || seedErr);
    }

    return dbInstance;
  }

  // In production, require PostgreSQL / Netlify Database connection URL
  if (config.isProduction) {
    throw new Error(
      "[Database Error] NETLIFY_DB_URL or DATABASE_URL environment variable is required in production. Embedded database is not allowed."
    );
  }

  // Fallback to embedded PGlite for self-contained testing and zero-setup local dev
  if (!pgliteInstance) {
    const { PGlite } = await import("@electric-sql/pglite");
    const { drizzle: drizzlePglite } = await import("drizzle-orm/pglite");
    pgliteInstance = new PGlite();
    // Initialize schema tables if running on PGlite
    await initPostgresSchema(pgliteInstance);
    dbInstance = drizzlePglite(pgliteInstance, { schema });
    return dbInstance;
  }
  const { drizzle: drizzlePglite } = await import("drizzle-orm/pglite");
  dbInstance = drizzlePglite(pgliteInstance, { schema });
  return dbInstance;
}

export async function initPostgresSchema(client: { query?: (...args: any[]) => Promise<any>; exec?: (sql: string) => Promise<any> }) {
  const ddl = `
    CREATE TABLE IF NOT EXISTS administrators (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      account_status TEXT NOT NULL DEFAULT 'active',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS member_accounts (
      id SERIAL PRIMARY KEY,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT UNIQUE,
      password_hash TEXT NOT NULL,
      membership_status TEXT NOT NULL DEFAULT 'pending',
      rejection_reason TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS members (
      id SERIAL PRIMARY KEY,
      member_account_id INTEGER NOT NULL UNIQUE REFERENCES member_accounts(id) ON DELETE CASCADE,
      registration_number TEXT UNIQUE,
      full_name TEXT NOT NULL,
      passport_photo_ref TEXT,
      approval_date TIMESTAMPTZ,
      member_status TEXT NOT NULL DEFAULT 'active',
      is_currently_practicing BOOLEAN DEFAULT true,
      years_of_experience TEXT,
      practice_type TEXT,
      practice_state TEXT,
      practice_address TEXT,
      has_license BOOLEAN DEFAULT false,
      license_number TEXT,
      license_issuer TEXT,
      license_state TEXT,
      license_document_ref TEXT,
      profile_completed_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    -- Safe migration for existing installations
    ALTER TABLE members ADD COLUMN IF NOT EXISTS is_currently_practicing BOOLEAN DEFAULT true;
    ALTER TABLE members ADD COLUMN IF NOT EXISTS years_of_experience TEXT;
    ALTER TABLE members ADD COLUMN IF NOT EXISTS practice_type TEXT;
    ALTER TABLE members ADD COLUMN IF NOT EXISTS practice_state TEXT;
    ALTER TABLE members ADD COLUMN IF NOT EXISTS practice_address TEXT;
    ALTER TABLE members ADD COLUMN IF NOT EXISTS has_license BOOLEAN DEFAULT false;
    ALTER TABLE members ADD COLUMN IF NOT EXISTS license_number TEXT;
    ALTER TABLE members ADD COLUMN IF NOT EXISTS license_issuer TEXT;
    ALTER TABLE members ADD COLUMN IF NOT EXISTS license_state TEXT;
    ALTER TABLE members ADD COLUMN IF NOT EXISTS license_document_ref TEXT;
    ALTER TABLE members ADD COLUMN IF NOT EXISTS profile_completed_at TIMESTAMPTZ;

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_type TEXT NOT NULL,
      user_id INTEGER NOT NULL,
      ip_address TEXT,
      user_agent TEXT,
      expires_at TIMESTAMPTZ NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS registration_sequences (
      year INTEGER PRIMARY KEY,
      last_sequence INTEGER NOT NULL DEFAULT 0,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS id_cards (
      id SERIAL PRIMARY KEY,
      member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
      card_token TEXT NOT NULL UNIQUE,
      verification_code TEXT NOT NULL UNIQUE,
      status TEXT NOT NULL DEFAULT 'active',
      issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      revoked_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS monthly_dues (
      id SERIAL PRIMARY KEY,
      member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
      month INTEGER NOT NULL,
      year INTEGER NOT NULL,
      amount INTEGER NOT NULL DEFAULT 5000,
      payment_status TEXT NOT NULL DEFAULT 'unpaid',
      payment_date TIMESTAMPTZ,
      notes TEXT,
      recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE (member_id, month, year)
    );

    CREATE TABLE IF NOT EXISTS uploaded_files (
      id SERIAL PRIMARY KEY,
      category TEXT NOT NULL,
      filename TEXT NOT NULL UNIQUE,
      mime_type TEXT NOT NULL,
      size_bytes INTEGER NOT NULL,
      data_base64 TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS password_reset_tokens (
      id SERIAL PRIMARY KEY,
      member_account_id INTEGER NOT NULL REFERENCES member_accounts(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL UNIQUE,
      code_hash TEXT NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL,
      used_at TIMESTAMPTZ,
      attempts INTEGER NOT NULL DEFAULT 0,
      created_by TEXT NOT NULL DEFAULT 'member',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;

  if (typeof client.exec === "function") {
    await client.exec(ddl);
  } else if (typeof client.query === "function") {
    await client.query(ddl);
  }
}

// Alias for backward compatibility
export const initPgliteSchema = initPostgresSchema;

export { schema };
