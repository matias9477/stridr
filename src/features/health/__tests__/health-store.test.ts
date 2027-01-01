import { AppState } from "react-native";
import { serializeSnapshot } from "../health-snapshot";

/**
 * The failure rules of spec fresh-today §1, which can otherwise only be seen by
 * locking a phone at the right moment. The store keeps module-level state, so
 * every test loads a fresh copy.
 */

jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);

jest.mock("../healthkit-service", () => ({
  HEALTHKIT_EPOCH: new Date(2014, 8, 1),
  enableBackgroundStepDelivery: jest.fn(async () => {}),
  getHealthAccess: jest.fn(async () => "requested"),
  getLimitedHistoryStart: jest.fn(async () => null),
  queryDailySteps: jest.fn(),
  queryMinuteSteps: jest.fn(async () => []),
  requestHealthAccess: jest.fn(async () => {}),
}));

const TODAY = "2026-12-30";
const locked = () => Promise.reject(new Error("Protected health data is inaccessible"));

function setup() {
  let modules!: {
    store: typeof import("../health-store");
    service: jest.Mocked<typeof import("../healthkit-service")>;
    storage: typeof import("@react-native-async-storage/async-storage").default;
  };
  jest.isolateModules(() => {
    const storage = require("@react-native-async-storage/async-storage");
    modules = {
      store: require("../health-store"),
      service: require("../healthkit-service"),
      storage: storage.default ?? storage,
    };
  });
  return { ...modules, state: () => modules.store.useHealthStore.getState() };
}

function saved(day: string) {
  return serializeSnapshot({
    day,
    syncedAt: 1000,
    daily: { [day]: 4200 },
    minutes: [],
    limitedFrom: null,
  });
}

const setAppState = (value: "active" | "background") => {
  Object.defineProperty(AppState, "currentState", { configurable: true, get: () => value });
};

beforeEach(async () => {
  jest.useFakeTimers({ now: new Date(2026, 11, 30, 12) });
  jest.spyOn(console, "error").mockImplementation(() => {});
  jest.spyOn(console, "warn").mockImplementation(() => {});
  setAppState("active");
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe("health store", () => {
  it("saves a successful read", async () => {
    const { state, service, storage, store } = setup();
    await storage.clear();
    service.queryDailySteps.mockResolvedValue({ [TODAY]: 5000 });
    await state().refresh();

    expect(state()).toMatchObject({ status: "ready", syncedDay: TODAY, liveDay: TODAY });
    expect(await storage.getItem(store.SNAPSHOT_KEY)).toContain("5000");
  });

  it("treats a failed background read as unknown, not as an error or zero steps", async () => {
    const { state, service, storage } = setup();
    await storage.clear();
    setAppState("background");
    service.queryDailySteps.mockImplementation(locked);
    await state().refresh();

    expect(state()).toMatchObject({ status: "idle", error: null, syncedDay: null, liveDay: null });
  });

  it("keeps the saved numbers through a failure with the app open", async () => {
    const { state, service, storage, store } = setup();
    await storage.setItem(store.SNAPSHOT_KEY, saved(TODAY));
    service.queryDailySteps.mockImplementation(locked);
    await state().refresh();

    expect(state()).toMatchObject({
      status: "error",
      daily: { [TODAY]: 4200 },
      syncedDay: TODAY,
      liveDay: null,
      lastSyncedAt: 1000,
    });
  });

  it("restores an earlier day without claiming today is known", async () => {
    const { state, service, storage, store } = setup();
    await storage.setItem(store.SNAPSHOT_KEY, saved("2026-12-29"));
    setAppState("background");
    service.queryDailySteps.mockImplementation(locked);
    await state().refresh();

    expect(state()).toMatchObject({ today: TODAY, syncedDay: "2026-12-29", liveDay: null });
    expect(state().daily[TODAY]).toBeUndefined();
  });

  it("does not wipe the saved copy when the access check fails", async () => {
    const { state, service, storage, store } = setup();
    await storage.setItem(store.SNAPSHOT_KEY, saved(TODAY));
    service.getHealthAccess.mockImplementation(locked);
    await state().refresh();

    expect(state().daily).toEqual({ [TODAY]: 4200 });
    expect(await storage.getItem(store.SNAPSHOT_KEY)).not.toBeNull();
  });

  it("drops the saved copy once Health access is gone", async () => {
    const { state, service, storage, store } = setup();
    await storage.setItem(store.SNAPSHOT_KEY, saved(TODAY));
    service.getHealthAccess.mockResolvedValue("notRequested");
    await state().refresh();

    expect(state()).toMatchObject({ status: "ready", daily: {} });
    expect(await storage.getItem(store.SNAPSHOT_KEY)).toBeNull();
  });

  it("allows subscribing only once background delivery is configured", async () => {
    const { state, service, storage } = setup();
    await storage.clear();
    let configured!: () => void;
    service.enableBackgroundStepDelivery.mockReturnValue(
      new Promise<void>((resolve) => {
        configured = resolve;
      }),
    );
    service.queryDailySteps.mockResolvedValue({});
    await state().refresh();
    expect(state().observersReady).toBe(false);

    configured();
    await Promise.resolve();
    expect(state().observersReady).toBe(true);
  });
});
