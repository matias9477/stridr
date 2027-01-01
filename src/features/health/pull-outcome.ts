import type { HealthAccess } from "./healthkit-service";

/**
 * What a finished pull-to-refresh should feel like. `refresh()` never throws,
 * and "ready" without Health access means nothing was read, so neither a
 * resolved call nor the status alone means it worked.
 */
export function pullOutcome(
  status: string,
  access: HealthAccess | null,
): "success" | "failure" | "none" {
  if (status === "error") return "failure";
  return status === "ready" && access === "requested" ? "success" : "none";
}
