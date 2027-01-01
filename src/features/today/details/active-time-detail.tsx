import { useTranslation } from "react-i18next";
import { ACTIVE_MINUTE_THRESHOLD } from "@/src/features/stats/intraday";
import { useStepStats } from "@/src/features/stats/use-step-stats";
import { formatMinutes, formatSteps } from "@/src/lib/format";
import { T } from "@/src/ui/typography";
import { activeTimeStatus } from "../metric-status";
import { DetailPanel, DetailRow, DetailScreen } from "./detail-screen";

/** Today → active time: the rule, the minutes and the pace inside them. */
export function ActiveTimeDetail() {
  const { t } = useTranslation();
  const stats = useStepStats();
  const activity = stats.activity[stats.today];
  const manual = stats.todayTotal?.manualSteps ?? 0;

  return (
    <DetailScreen intro={t("today.details.active.intro", { value: ACTIVE_MINUTE_THRESHOLD })}>
      <DetailPanel status={activeTimeStatus(stats)}>
        <DetailRow
          label={t("today.metrics.activeTime")}
          value={activity ? formatMinutes(activity.activeMinutes) : "—"}
          strong
        />
        {activity?.cadence != null ? (
          <DetailRow
            label={t("today.details.active.pace")}
            value={t("today.details.active.paceValue", { value: activity.cadence })}
          />
        ) : null}
      </DetailPanel>

      {manual > 0 ? (
        <T variant="bodySm" tone="tertiary">
          {t("today.details.active.manual", { steps: formatSteps(manual) })}
        </T>
      ) : null}
    </DetailScreen>
  );
}
