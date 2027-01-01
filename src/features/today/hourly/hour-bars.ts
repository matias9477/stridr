import { useTranslation } from "react-i18next";
import { type HourState, hourStates } from "@/src/features/stats/intraday";
import { formatSteps, hourLabel } from "@/src/lib/format";
import type { Bar, BarTone } from "@/src/ui/bar-chart";

const TONE: Record<HourState, BarTone> = {
  peak: "peak",
  steps: "base",
  empty: "muted",
  future: "none",
};

/** The day's 24 bars, shared by the Today card and the hourly screen. */
export function useHourBars(hourly: readonly (number | null)[], currentHour: number): Bar[] {
  const { t } = useTranslation();
  const states = hourStates(hourly, currentHour);
  return hourly.map((steps, hour) => {
    const time = hourLabel(hour);
    return {
      key: String(hour),
      value: steps !== null && steps > 0 ? steps : null,
      tone: TONE[states[hour] ?? "empty"],
      accessibilityLabel:
        steps === null || steps === 0
          ? t("today.cadence.barEmptyA11y", { time })
          : t("today.cadence.barA11y", { time, steps: formatSteps(steps) }),
    };
  });
}
