import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { baseCardStatus } from "@/src/features/stats/card-status";
import { useStepStats } from "@/src/features/stats/use-step-stats";
import { formatSteps, hourRange } from "@/src/lib/format";
import { useNow } from "@/src/lib/use-now";
import { BarChart } from "@/src/ui/bar-chart";
import { CardStateBody, type CardStatus, READY, Skeleton } from "@/src/ui/card-state";
import { Panel, PanelHeader } from "@/src/ui/panel";
import { T } from "@/src/ui/typography";
import { HourAxis } from "../hourly/hour-axis";
import { useHourBars } from "../hourly/hour-bars";
import { DetailRow, DetailScreen } from "./detail-screen";

/** Today hour by hour: a chart to tap and the same numbers as a list. */
export function HourlyDetail() {
  const { t } = useTranslation();
  const stats = useStepStats();
  const currentHour = useNow().getHours();
  const [picked, setPicked] = useState<number | null>(null);

  const peak = stats.peakHour;
  const status: CardStatus =
    baseCardStatus(stats, { healthOnly: true }) ??
    (peak === null ? { kind: "empty", message: t("today.cadence.empty") } : READY);
  const bars = useHourBars(stats.hourly, currentHour);

  const selected = picked ?? peak?.hour ?? currentHour;
  const selectedSteps = stats.hourly[selected] ?? 0;
  const hours = stats.hourly.flatMap((steps, hour) =>
    steps !== null && steps > 0 ? [{ hour, steps }] : [],
  );

  const total = stats.todayTotal?.total ?? null;
  const manual = stats.todayTotal?.manualSteps ?? 0;
  const showTotal = status.kind !== "loading" && status.kind !== "error" && total !== null;

  return (
    <DetailScreen intro={t("today.details.hourly.intro")}>
      <Panel surface="sunken" className="gap-3">
        <CardStateBody
          status={status}
          minHeightClass="min-h-48"
          centered
          loading={<Skeleton className="h-48 w-full" />}
        >
          <View>
            <BarChart
              bars={bars}
              max={peak?.steps ?? 0}
              heightClass="h-48"
              gapClass="gap-0.5"
              selectedKey={String(selected)}
              onSelect={(key) => setPicked(Number(key))}
            />
            <View className="mt-0.5 h-px bg-surface-raised" />
            <HourAxis currentHour={currentHour} gapClass="gap-0.5" />
          </View>
          <View
            className="rounded-lg bg-surface-raised p-3"
            accessible
            accessibilityLiveRegion="polite"
          >
            <T variant="label">
              {selectedSteps > 0
                ? t("today.details.hourly.selected", {
                    range: hourRange(selected),
                    steps: formatSteps(selectedSteps),
                  })
                : t(
                    selected > currentHour
                      ? "today.details.hourly.selectedFuture"
                      : "today.details.hourly.selectedEmpty",
                    { range: hourRange(selected) },
                  )}
            </T>
          </View>
          <T variant="bodySm" tone="tertiary">
            {t("today.details.hourly.legend")}
          </T>
        </CardStateBody>
      </Panel>

      {status.kind === "ready" ? (
        <Panel surface="sunken">
          <PanelHeader label={t("today.details.hourly.list")} />
          {hours.map(({ hour, steps }) => (
            <DetailRow
              key={hour}
              label={hourRange(hour)}
              value={formatSteps(steps)}
              strong={hour === peak?.hour}
            />
          ))}
        </Panel>
      ) : null}

      {showTotal ? (
        <Panel surface="sunken">
          {manual > 0 ? (
            // No time of day, so no bar — without this line the hours wouldn't add up.
            <DetailRow label={t("today.details.hourly.manual")} value={`+${formatSteps(manual)}`} />
          ) : null}
          <DetailRow label={t("today.details.hourly.total")} value={formatSteps(total)} strong />
        </Panel>
      ) : null}
    </DetailScreen>
  );
}
