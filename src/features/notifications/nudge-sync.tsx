import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useStepStats } from "@/src/features/stats/use-step-stats";
import { usePreferencesStore } from "@/src/stores/preferences";
import {
  cancelPaceNudge,
  getNotificationPermission,
  schedulePaceNudge,
} from "./notifications-service";
import { planPaceNudge } from "./nudge";

/**
 * Invisible: keeps today's single pace nudge in step with the data. Re-runs
 * on every stats change (launch, foreground, HealthKit wakes incl. background
 * delivery, manual edits), on the toggle, and on language change — copy is
 * baked at schedule time, so a new language must reschedule. Mounted once in
 * app/_layout.tsx.
 */
export function NudgeSync(): null {
  const { t } = useTranslation();
  const stats = useStepStats();
  const enabled = usePreferencesStore((s) => s.paceNudgesEnabled);
  const total = stats.todayTotal?.total ?? null;
  const goal = stats.currentGoal;

  useEffect(() => {
    // Without a fresh read today's steps are unknown, not zero: leave the pending
    // nudge alone. Switching nudges off still cancels it.
    if (enabled && !stats.todayLive) return;
    let stale = false;
    void (async () => {
      const plan = enabled ? planPaceNudge({ now: new Date(), total, goal }) : null;
      if (!plan || (await getNotificationPermission()) !== "granted") {
        await cancelPaceNudge();
        return;
      }
      if (stale) return;
      await schedulePaceNudge({
        fireAt: plan.fireAt,
        title: t("nudges.notification.title"),
        body: t("nudges.notification.body"), // No step count: the copy is baked at schedule time and would be stale by 18:00.
        day: stats.today,
      });
    })();
    return () => {
      stale = true;
    };
  }, [stats.todayLive, enabled, total, goal, stats.today, t]);

  return null;
}
