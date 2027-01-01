import { type HealthSnapshot, parseSnapshot, serializeSnapshot } from "../health-snapshot";

const snapshot: HealthSnapshot = {
  day: "2026-12-30",
  syncedAt: 1_798_650_000_000,
  daily: { "2026-12-29": 8200, "2026-12-30": 3100 },
  minutes: [{ start: 1_798_646_400_000, steps: 88 }],
  limitedFrom: null,
};

describe("health snapshot", () => {
  it("reads back what it saved", () => {
    expect(parseSnapshot(serializeSnapshot(snapshot))).toEqual(snapshot);
  });

  it.each([
    ["nothing saved", null],
    ["broken JSON", "{"],
    ["another version", JSON.stringify({ ...snapshot, version: 0 })],
    ["a bad day", JSON.stringify({ version: 1, ...snapshot, day: "today" })],
    ["a bad total", JSON.stringify({ version: 1, ...snapshot, daily: { "2026-12-30": "3100" } })],
    ["a bad minute", JSON.stringify({ version: 1, ...snapshot, minutes: [null] })],
  ])("discards %s", (_name, raw) => {
    expect(parseSnapshot(raw)).toBeNull();
  });
});
