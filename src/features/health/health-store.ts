import AsyncStorage from "@react-native-async-storage/async-storage";
import { AppState } from "react-native";
import { create } from "zustand";
import { addDaysToKey, type DayKey, fromDayKey, todayKey } from "@/src/lib/day";
import { type HealthSnapshot, parseSnapshot, serializeSnapshot } from "./health-snapshot";
import {
  enableBackgroundStepDelivery,
  getHealthAccess,
  getLimitedHistoryStart,
  HEALTHKIT_EPOCH,
  type HealthAccess,
  type MinuteSteps,
  queryDailySteps,
  queryMinuteSteps,
  requestHealthAccess,
} from "./healthkit-service";

/**
 * Mirror of HealthKit query results. HealthKit is the source of truth (spec
 * §9); this store holds the latest answer so every screen renders from one
 * fetch. The last successful read is also saved to the device and restored at
 * launch, so the app opens on numbers instead of a blank (spec fresh-today §1).
 * Refreshed by HealthSync.
 *
 * Full history loads once per calendar day; later refreshes re-query only the
 * trailing window, because HealthKit back-fills late data (Apple Watch syncs
 * can land hours later) but never rewrites last year.
 */

/** Days re-queried on incremental refreshes (and the span of per-minute data). */
export const RECENT_WINDOW_DAYS = 8;

/** AsyncStorage is left out of device backups, which keeps health data out of iCloud. */
export const SNAPSHOT_KEY = "health-snapshot";

type LoadStatus = "idle" | "loading" | "ready" | "error";

interface HealthState {
  /** Null until the first check. */
  access: HealthAccess | null;
  /** Steps per local day. A missing key means "no data", never zero. */
  daily: Record<DayKey, number>;
  /** Per-minute steps for the last RECENT_WINDOW_DAYS — intraday chart, active time. */
  minutes: MinuteSteps[];
  /** iOS 27 limited-access lower bound (spec §6.6). */
  limitedFrom: DayKey | null;
  status: LoadStatus;
  error: string | null;
  lastSyncedAt: number | null;
  /** The local day the data was computed for — drives midnight rollover. */
  today: DayKey;
  /** The day the numbers held here were read for (restored or live). Null = none. */
  syncedDay: DayKey | null;
  /**
   * The day of the last successful read by THIS process. Widgets, the nudge
   * and the goal haptic act only on this, never on a restored copy.
   */
  liveDay: DayKey | null;
  /** True once background delivery is configured and it's safe to subscribe. */
  observersReady: boolean;
  initialize: () => Promise<void>;
  requestAccess: () => Promise<void>;
  refresh: () => Promise<void>;
  /** Dev-only: pin fake data (simulators have no steps); `null` returns to HealthKit. */
  setMockData: (mock: { daily: Record<DayKey, number>; minutes: MinuteSteps[] } | null) => void;
}

let historyLoadedFor: DayKey | null = null;
let inFlight: Promise<void> | null = null;
let rerunRequested = false;
let restoring: Promise<void> | null = null;
let observers: Promise<void> | null = null;
/** While set, refreshes keep the mock instead of re-querying HealthKit. */
let mocked = false;

async function saveSnapshot(snapshot: HealthSnapshot | null): Promise<void> {
  try {
    if (snapshot) await AsyncStorage.setItem(SNAPSHOT_KEY, serializeSnapshot(snapshot));
    else await AsyncStorage.removeItem(SNAPSHOT_KEY);
  } catch (error) {
    console.warn("[health/saveSnapshot] failed", error);
  }
}

export const useHealthStore = create<HealthState>()((set, get) => {
  /**
   * Subscribing before this resolves loses the callback: configuring tears
   * down whatever was registered for the type, and later background wakes
   * would queue natively without ever reaching JS.
   */
  function ensureObservers(): Promise<void> {
    observers ??= enableBackgroundStepDelivery().then(() => set({ observersReady: true }));
    return observers;
  }

  function restore(): Promise<void> {
    restoring ??= (async () => {
      let snapshot: HealthSnapshot | null = null;
      try {
        snapshot = parseSnapshot(await AsyncStorage.getItem(SNAPSHOT_KEY));
      } catch (error) {
        console.warn("[health/restore] failed", error);
      }
      if (!snapshot || mocked) return;
      set({
        // A copy is only ever saved with access requested.
        access: "requested",
        daily: snapshot.daily,
        minutes: snapshot.minutes,
        limitedFrom: snapshot.limitedFrom,
        lastSyncedAt: snapshot.syncedAt,
        syncedDay: snapshot.day,
      });
      void ensureObservers();
    })();
    return restoring;
  }

  async function load(): Promise<void> {
    const today = get().today;
    if (mocked) {
      set({ syncedDay: today, liveDay: today });
      return;
    }
    const access = await getHealthAccess();
    set({ access });
    if (access !== "requested") {
      set({
        daily: {},
        minutes: [],
        status: "ready",
        error: null,
        lastSyncedAt: null,
        syncedDay: today,
        liveDay: today,
      });
      await saveSnapshot(null);
      return;
    }
    void ensureObservers();

    const tomorrow = fromDayKey(addDaysToKey(today, 1));
    const windowStartKey = addDaysToKey(today, -(RECENT_WINDOW_DAYS - 1));
    const windowStart = fromDayKey(windowStartKey);
    const full = historyLoadedFor !== today;

    const [daily, minutes, limitedFrom] = await Promise.all([
      queryDailySteps(full ? HEALTHKIT_EPOCH : windowStart, tomorrow),
      queryMinuteSteps(windowStart, tomorrow),
      full ? getLimitedHistoryStart() : Promise.resolve(get().limitedFrom),
    ]);

    let merged = daily;
    if (!full) {
      // Drop the window's old keys first: a day can go from data to no data
      // (samples deleted in the Health app).
      merged = { ...get().daily };
      for (const key of Object.keys(merged)) {
        if (key >= windowStartKey) delete merged[key];
      }
      Object.assign(merged, daily);
    }
    historyLoadedFor = today;
    const syncedAt = Date.now();
    set({
      daily: merged,
      minutes,
      limitedFrom,
      status: "ready",
      error: null,
      lastSyncedAt: syncedAt,
      syncedDay: today,
      liveDay: today,
    });
    await saveSnapshot({ day: today, syncedAt, daily: merged, minutes, limitedFrom });
  }

  async function run(): Promise<void> {
    await restore();
    const previous = get().status;
    // The day rolls over before the read, so yesterday is never labelled today.
    set({ today: todayKey(), ...(previous === "ready" ? {} : { status: "loading" as const }) });
    try {
      await load();
    } catch (error) {
      // A locked phone can't be read: in the background that is "unknown", and a
      // queued re-run will answer for itself. Neither is an error to show.
      if (AppState.currentState === "background" || rerunRequested) {
        console.warn("[health/refresh] skipped, will read again", error);
        set({ status: previous });
        return;
      }
      console.error("[health/refresh] failed", error);
      set({ status: "error", error: error instanceof Error ? error.message : String(error) });
    }
  }

  return {
    access: null,
    daily: {},
    minutes: [],
    limitedFrom: null,
    status: "idle",
    error: null,
    lastSyncedAt: null,
    today: todayKey(),
    syncedDay: null,
    liveDay: null,
    observersReady: false,

    initialize: () => get().refresh(),

    requestAccess: async () => {
      await requestHealthAccess();
      historyLoadedFor = null;
      await get().refresh();
    },

    setMockData: (mock) => {
      if (!__DEV__) return;
      mocked = mock !== null;
      historyLoadedFor = null;
      if (mock) {
        const today = todayKey();
        set({
          ...mock,
          access: "requested",
          limitedFrom: null,
          status: "ready",
          error: null,
          lastSyncedAt: Date.now(),
          today,
          syncedDay: today,
          liveDay: today,
        });
      } else {
        void get().refresh();
      }
    },

    // Coalesces bursts (observer + foreground firing together) into at most
    // one queued re-run.
    refresh: async () => {
      if (inFlight) {
        rerunRequested = true;
        return inFlight;
      }
      inFlight = (async () => {
        do {
          rerunRequested = false;
          await run();
        } while (rerunRequested);
      })().finally(() => {
        inFlight = null;
      });
      return inFlight;
    },
  };
});
