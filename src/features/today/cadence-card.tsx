import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { baseCardStatus } from "@/src/features/stats/card-status";
import type { StepStats } from "@/src/features/stats/use-step-stats";
import { formatSteps, hourRange, timeLabel } from "@/src/lib/format";
import { BarChart } from "@/src/ui/bar-chart";
import { CardStateBody, type CardStatus, READY, Skeleton } from "@/src/ui/card-state";
import { Panel } from "@/src/ui/panel";
import { PressCard } from "@/src/ui/press-card";
import { useThemeColors } from "@/src/ui/theme-colors";
import { T } from "@/src/ui/typography";
import { HourAxis } from "./hourly/hour-axis";
import { useHourBars } from "./hourly/hour-bars";

/**
 * "Temporal cadence" — today's steps hour by hour: the busiest hour solid, a
 * dot under the current one. Tapping opens the hourly screen.
 */
export function CadenceCard({ stats, now }: { stats: StepStats; now: Date }) {
  const { t } = useTranslation();
  const router = useRouter();
  const c = useThemeColors();
  const peak = stats.peakHour;
  const max = peak?.steps ?? 0;
  const status: CardStatus =
    baseCardStatus(stats, { healthOnly: true }) ??
    (max === 0 ? { kind: "empty", message: t("today.cadence.empty") } : READY);
  const currentHour = now.getHours();
  const bars = useHourBars(stats.hourly, currentHour);
  // Not while loading or failed: the retry must never compete with the card.
  const tappable = status.kind === "ready" || status.kind === "empty";

  const card = (
    <Panel surface="sunken" className="gap-2">
      <View className="flex-row items-center gap-1">
        <View className="flex-1 flex-row items-baseline gap-2">
          <T variant="label" numberOfLines={1}>
            {t("today.cadence.title")}
          </T>
          <T variant="micro" tone="tertiary" numberOfLines={1} className="flex-1">
            {t("today.cadence.subtitle")}
          </T>
          <T variant="micro" tone="tertiary" numberOfLines={1}>
            {t("today.cadence.current", { time: timeLabel(now) })}
          </T>
        </View>
        {tappable ? <MaterialIcons name="chevron-right" size={14} color={c.textTertiary} /> : null}
      </View>
      {status.kind === "loading" ? (
        // Same plot box, baseline and axis as the ready chart (the axis is static copy, so
        // it renders for real) — bypassing CardStateBody's min-height wrapper keeps it exact.
        <>
          <View className="pt-1" accessible accessibilityLabel={t("common.loading")}>
            <Skeleton className="h-12 w-full" />
            <View className="mt-0.5 h-px bg-surface-raised" />
          </View>
          <HourAxis />
        </>
      ) : (
        <CardStateBody status={status} minHeightClass="min-h-16">
          <View className="pt-1">
            <BarChart bars={bars} max={max} heightClass="h-12" gapClass="gap-1" />
            <View className="mt-0.5 h-px bg-surface-raised" />
          </View>
          <HourAxis currentHour={currentHour} />
        </CardStateBody>
      )}
    </Panel>
  );

  if (!tappable) return card;
  return (
    <PressCard
      onPress={() => router.push("/details/hourly")}
      accessibilityLabel={
        status.kind === "empty"
          ? `${t("today.cadence.title")}. ${status.message}`
          : `${t("today.cadence.title")}. ${t("today.cadence.busiestA11y", {
              range: peak ? hourRange(peak.hour) : "",
              steps: formatSteps(max),
            })}`
      }
      accessibilityHint={t("today.details.openHint")}
    >
      {card}
    </PressCard>
  );
}
