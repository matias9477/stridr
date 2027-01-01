import { type DayKey, isDayKey } from "@/src/lib/day";
import type { MinuteSteps } from "./healthkit-service";

/**
 * The last successful Health read, saved so the next launch shows numbers
 * before HealthKit answers — or when it can't (locked phone). For display
 * only: Apple Health stays the source of truth. Pure; health-store.ts does the
 * I/O.
 */
export interface HealthSnapshot {
  /** The local day the read was for. An earlier day means today is unknown. */
  day: DayKey;
  syncedAt: number;
  daily: Record<DayKey, number>;
  minutes: MinuteSteps[];
  limitedFrom: DayKey | null;
}

/** Bump when the shape changes; an old copy is simply discarded. */
const VERSION = 1;

export function serializeSnapshot(snapshot: HealthSnapshot): string {
  return JSON.stringify({ version: VERSION, ...snapshot });
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Null for anything that isn't a complete, current-version snapshot. */
export function parseSnapshot(raw: string | null): HealthSnapshot | null {
  if (raw === null) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(data) || data.version !== VERSION) return null;
  const { day, syncedAt, daily, minutes, limitedFrom } = data;
  if (typeof day !== "string" || !isDayKey(day)) return null;
  if (typeof syncedAt !== "number" || !isRecord(daily) || !Array.isArray(minutes)) return null;
  if (limitedFrom !== null && typeof limitedFrom !== "string") return null;
  if (!Object.values(daily).every((v) => typeof v === "number")) return null;
  if (
    !minutes.every((m) => isRecord(m) && typeof m.start === "number" && typeof m.steps === "number")
  ) {
    return null;
  }
  return {
    day,
    syncedAt,
    daily: daily as Record<DayKey, number>,
    minutes: minutes as MinuteSteps[],
    limitedFrom,
  };
}
