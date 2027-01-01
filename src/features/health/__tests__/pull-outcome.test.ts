import { pullOutcome } from "../pull-outcome";

describe("pullOutcome", () => {
  it("confirms only a read that happened", () => {
    expect(pullOutcome("ready", "requested")).toBe("success");
    expect(pullOutcome("ready", "notRequested")).toBe("none");
    expect(pullOutcome("ready", "unavailable")).toBe("none");
  });

  it("warns on failure", () => {
    expect(pullOutcome("error", "requested")).toBe("failure");
    expect(pullOutcome("error", null)).toBe("failure");
  });

  it("stays quiet when the outcome is unknown", () => {
    expect(pullOutcome("idle", "requested")).toBe("none");
  });
});
