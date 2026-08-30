/**
 * Database client. SQLite on the local disk — student data never leaves the
 * machine by design (ADR-003 in docs/decisions.md).
 *
 * `getDb()` is the only supported way to obtain a connection: it is lazy,
 * runs pending migrations exactly once per process, and returns a shared
 * singleton. Always call it from server code (route handlers, server
 * components, server actions) — never from client components.
 */

import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import * as schema from "./schema";

export type Database = ReturnType<typeof createDb>;

function resolveDatabasePath(): string {
  const configured = process.env.DATABASE_PATH ?? "data/studyos.db";
  return path.isAbsolute(configured) ? configured : path.resolve(configured);
}

function createDb() {
  const filePath = resolveDatabasePath();
  fs.mkdirSync(path.dirname(filePath), { recursive: true });

  const sqlite = new Database(filePath);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");

  const db = drizzle(sqlite, { schema });

  return { db, sqlite, filePath };
}

let instance: Database | null = null;

export function getDb(): Database {
  if (!instance) {
    instance = createDb();
    migrate(instance.db, { migrationsFolder: "drizzle" });
  }
  return instance;
}
