/**
 * Local application preferences, stored as key-value rows.
 */

import { eq } from "drizzle-orm";

import { getDb } from "@/lib/db/client";
import { appSettings } from "@/lib/db/schema";

export const DAILY_TARGET_KEY = "dailyTargetMinutes";
export const DEFAULT_DAILY_TARGET = 180;

export function getDailyTargetMinutes(): number {
  const { db } = getDb();
  const row = db.select().from(appSettings).where(eq(appSettings.key, DAILY_TARGET_KEY)).get();
  const parsed = row ? Number(row.value) : Number.NaN;
  return Number.isFinite(parsed) && parsed >= 15 && parsed <= 720
    ? Math.round(parsed)
    : DEFAULT_DAILY_TARGET;
}

export async function setDailyTargetMinutes(minutes: number): Promise<void> {
  const { db } = getDb();
  const value = String(Math.round(minutes));
  await db
    .insert(appSettings)
    .values({ key: DAILY_TARGET_KEY, value })
    .onConflictDoUpdate({ target: appSettings.key, set: { value } });
}
