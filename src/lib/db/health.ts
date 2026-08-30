/**
 * Database status reporting used by /api/health and Settings.
 * Reads real values — no synthetic "OK" states.
 */

import { sql } from "drizzle-orm";
import { getDb } from "./client";

export interface DatabaseStatus {
  ok: boolean;
  engine: "SQLite";
  filePath: string;
  journalMode: string;
  migrationCount: number;
  userVersion: number;
  /** Row counts per table, for the system panel. */
  tables: Record<string, number>;
  error?: string;
}

export function readDatabaseStatus(): DatabaseStatus {
  const { db, sqlite, filePath } = getDb();

  const journalMode = sqlite.prepare("PRAGMA journal_mode").get() as
    { journal_mode: string } | undefined;

  const migrationCount = (
    db.all(sql`SELECT count(*) AS count FROM __drizzle_migrations`) as {
      count: number;
    }[]
  )[0]?.count;

  const userVersion = sqlite.prepare("PRAGMA user_version").get() as
    | {
        user_version: number;
      }
    | undefined;

  const tables: Record<string, number> = {};
  const names = [
    "subjects",
    "topics",
    "tasks",
    "study_sessions",
    "review_state",
    "practice_attempts",
    "goals",
  ];
  for (const name of names) {
    const row = sqlite.prepare(`SELECT count(*) AS count FROM ${name}`).get() as {
      count: number;
    };
    tables[name] = row.count;
  }

  return {
    ok: true,
    engine: "SQLite",
    filePath,
    journalMode: journalMode?.journal_mode ?? "unknown",
    migrationCount: migrationCount ?? 0,
    userVersion: userVersion?.user_version ?? 0,
    tables,
  };
}

export function readDatabaseStatusSafe(): DatabaseStatus {
  try {
    return readDatabaseStatus();
  } catch (error) {
    return {
      ok: false,
      engine: "SQLite",
      filePath: "unresolved",
      journalMode: "unknown",
      migrationCount: 0,
      userVersion: 0,
      tables: {},
      error: error instanceof Error ? error.message : String(error),
    };
  }
}
