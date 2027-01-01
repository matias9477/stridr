import { baseCardStatus } from "@/src/features/stats/card-status";
import type { StepStats } from "@/src/features/stats/use-step-stats";
import i18n from "@/src/i18n";
import { type CardStatus, READY } from "@/src/ui/card-state";

/**
 * One status per Today metric, shared by the card and the screen behind it so
 * the two can't disagree about whether there is a number.
 */
const empty = (key: string): CardStatus => ({ kind: "empty", message: i18n.t(key) });

export function averageStatus(stats: StepStats): CardStatus {
  return (
    baseCardStatus(stats) ??
    (stats.sevenDay.average === null ? empty("today.metrics.averageEmpty") : READY)
  );
}

export function distanceStatus(stats: StepStats): CardStatus {
  const total = stats.todayTotal?.total ?? null;
  return (
    baseCardStatus(stats, { today: true }) ??
    (total === null ? empty("today.metrics.noStepsYet") : READY)
  );
}

export function activeTimeStatus(stats: StepStats): CardStatus {
  return (
    baseCardStatus(stats, { healthOnly: true }) ??
    (stats.activity[stats.today] === undefined ? empty("today.metrics.activeEmpty") : READY)
  );
}

export function peakStatus(stats: StepStats): CardStatus {
  return (
    baseCardStatus(stats, { healthOnly: true }) ??
    (stats.peakHour === null ? empty("today.metrics.peakEmpty") : READY)
  );
}
