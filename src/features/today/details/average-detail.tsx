import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { type DayValue, sevenDayBreakdown } from "@/src/features/stats/stats";
import { useStepStats } from "@/src/features/stats/use-step-stats";
import { dayLabel, formatSignedPercent, formatSteps } from "@/src/lib/format";
import { PanelHeader } from "@/src/ui/panel";
import { averageStatus } from "../metric-status";
import { DetailPanel, DetailRow, DetailScreen } from "./detail-screen";

/** Today → 7-day average: the days behind the number and the days it's compared with. */
export function AverageDetail() {
  const { t } = useTranslation();
  const stats = useStepStats();
  const { average, baseline, changePct } = stats.sevenDay;
  const { current, previous } = sevenDayBreakdown(stats.index, stats.today);
  const status = averageStatus(stats);

  return (
    <DetailScreen intro={t("today.details.average.intro")}>
      <DetailPanel status={status}>
        <PanelHeader label={t("today.details.average.current")} />
        <Days days={current} />
        <View className="my-1 h-px bg-surface-raised" />
        <DetailRow
          label={t("today.details.average.average")}
          value={average === null ? "—" : formatSteps(average)}
          strong
        />
        {changePct !== null ? (
          <DetailRow
            label={t("today.details.average.change")}
            value={formatSignedPercent(changePct)}
          />
        ) : null}
      </DetailPanel>

      {status.kind === "ready" && baseline !== null ? (
        <DetailPanel status={status}>
          <PanelHeader label={t("today.details.average.previous")} />
          <Days days={previous} />
          <View className="my-1 h-px bg-surface-raised" />
          <DetailRow
            label={t("today.details.average.average")}
            value={formatSteps(baseline)}
            strong
          />
        </DetailPanel>
      ) : null}
    </DetailScreen>
  );
}

function Days({ days }: { days: DayValue[] }) {
  const { t } = useTranslation();
  return days.map(({ day, total }) => (
    <DetailRow
      key={day}
      label={dayLabel(day, "EEE, MMM d")}
      value={total === null ? t("stats.log.noData") : formatSteps(total)}
    />
  ));
}
