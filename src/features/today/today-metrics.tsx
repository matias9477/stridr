import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { distanceForSteps } from "@/src/features/activity/estimate";
import { useEstimationSettings } from "@/src/features/activity/use-estimation-settings";
import { ACTIVE_MINUTE_THRESHOLD } from "@/src/features/stats/intraday";
import { STATS_RULES } from "@/src/features/stats/stats";
import type { StepStats } from "@/src/features/stats/use-step-stats";
import {
  formatCompact,
  formatDistance,
  formatMinutes,
  formatSignedPercent,
  formatSteps,
  hourLabel,
  hourRange,
} from "@/src/lib/format";
import { usePreferencesStore } from "@/src/stores/preferences";
import { StatTile } from "@/src/ui/stat-tile";
import { useThemeColors } from "@/src/ui/theme-colors";
import { T } from "@/src/ui/typography";
import { activeTimeStatus, averageStatus, distanceStatus, peakStatus } from "./metric-status";

/** The 2×2 bento under the hero: 7-day average, distance, active time, busiest hour. */
export function TodayMetrics({ stats }: { stats: StepStats }) {
  return (
    <View className="gap-3">
      <View className="flex-row gap-3">
        <AverageTile stats={stats} />
        <DistanceTile stats={stats} />
      </View>
      <View className="flex-row gap-3">
        <ActiveTimeTile stats={stats} />
        <BusiestHourTile stats={stats} />
      </View>
    </View>
  );
}

function Icon({ name }: { name: keyof typeof MaterialIcons.glyphMap }) {
  const c = useThemeColors();
  return <MaterialIcons name={name} size={14} color={c.textTertiary} />;
}

function AverageTile({ stats }: { stats: StepStats }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { average, changePct, baseline, baselineDays } = stats.sevenDay;
  const value = average === null ? "—" : formatSteps(average);
  const change = changePct === null ? null : formatSignedPercent(changePct);
  const caption =
    baseline !== null
      ? baselineDays < STATS_RULES.averageWindowDays
        ? t("today.metrics.baselinePartial", {
            value: formatCompact(baseline),
            days: baselineDays,
          })
        : t("today.metrics.baseline", { value: formatCompact(baseline) })
      : t("today.metrics.averageDays", { count: stats.sevenDay.validDays });
  return (
    <StatTile
      surface="sunken"
      label={t("today.metrics.average")}
      accessory={
        change !== null ? (
          <T variant="micro" tone="primary">
            {change}
          </T>
        ) : undefined
      }
      value={value}
      caption={caption}
      status={averageStatus(stats)}
      accessibilityLabel={[t("today.metrics.average"), value, change, caption]
        .filter(Boolean)
        .join(", ")}
      onPress={() => router.push("/details/average")}
    />
  );
}

function DistanceTile({ stats }: { stats: StepStats }) {
  const { t } = useTranslation();
  const router = useRouter();
  const unit = usePreferencesStore((s) => s.distanceUnit);
  const { strideMeters } = useEstimationSettings();
  const total = stats.todayTotal?.total ?? null;
  return (
    <StatTile
      surface="sunken"
      label={t("today.metrics.distance")}
      icon={<Icon name="straighten" />}
      value={total === null ? "—" : formatDistance(distanceForSteps(total, strideMeters), unit)}
      unit={unit === "km" ? "KM" : "MI"}
      caption={t("today.metrics.stride", { value: Math.round(strideMeters * 100) })}
      status={distanceStatus(stats)}
      onPress={() => router.push("/details/distance")}
    />
  );
}

function ActiveTimeTile({ stats }: { stats: StepStats }) {
  const { t } = useTranslation();
  const router = useRouter();
  const activity = stats.activity[stats.today];
  return (
    <StatTile
      surface="sunken"
      label={t("today.metrics.activeTime")}
      icon={<Icon name="timer" />}
      value={activity ? formatMinutes(activity.activeMinutes) : "—"}
      caption={t("today.metrics.activeCaption", { value: ACTIVE_MINUTE_THRESHOLD })}
      status={activeTimeStatus(stats)}
      onPress={() => router.push("/details/active-time")}
    />
  );
}

function BusiestHourTile({ stats }: { stats: StepStats }) {
  const { t } = useTranslation();
  const router = useRouter();
  const peak = stats.peakHour;
  const caption = peak
    ? t("today.metrics.peakCaption", { steps: formatSteps(peak.steps) })
    : undefined;
  return (
    <StatTile
      surface="sunken"
      label={t("today.metrics.peak")}
      icon={<Icon name="bolt" />}
      // The full range is too wide at value size, so the end time takes the small unit slot.
      value={peak ? hourLabel(peak.hour) : "—"}
      unit={peak ? `–${hourLabel(peak.hour + 1)}` : undefined}
      caption={caption}
      status={peakStatus(stats)}
      accessibilityLabel={[t("today.metrics.peak"), peak && hourRange(peak.hour), caption]
        .filter(Boolean)
        .join(", ")}
      onPress={() => router.push("/details/hourly")}
    />
  );
}
