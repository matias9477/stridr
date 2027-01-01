import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { distanceForSteps } from "@/src/features/activity/estimate";
import { useEstimationSettings } from "@/src/features/activity/use-estimation-settings";
import { useStepStats } from "@/src/features/stats/use-step-stats";
import { formatDistance, formatSteps } from "@/src/lib/format";
import { type DistanceUnit, usePreferencesStore } from "@/src/stores/preferences";
import { ActionButton } from "@/src/ui/action-button";
import { Panel, PanelHeader } from "@/src/ui/panel";
import { Segmented } from "@/src/ui/segmented";
import { T } from "@/src/ui/typography";
import { distanceStatus } from "../metric-status";
import { DetailPanel, DetailRow, DetailScreen } from "./detail-screen";

/** Today → distance: the multiplication, where the step length comes from, and both settings. */
export function DistanceDetail() {
  const { t } = useTranslation();
  const router = useRouter();
  const stats = useStepStats();
  const unit = usePreferencesStore((s) => s.distanceUnit);
  const setUnit = usePreferencesStore((s) => s.setDistanceUnit);
  const heightCm = usePreferencesStore((s) => s.heightCm);
  const { strideMeters, strideSource } = useEstimationSettings();
  const total = stats.todayTotal?.total ?? null;

  return (
    <DetailScreen intro={t("today.details.distance.intro")}>
      <DetailPanel status={distanceStatus(stats)}>
        <DetailRow
          label={t("today.details.distance.steps")}
          value={total === null ? "—" : formatSteps(total)}
        />
        <DetailRow
          label={t("today.details.distance.stride")}
          value={`× ${Math.round(strideMeters * 100)} CM`}
        />
        <View className="my-1 h-px bg-surface-raised" />
        <DetailRow
          label={t("today.details.distance.result")}
          value={
            total === null
              ? "—"
              : `${formatDistance(distanceForSteps(total, strideMeters), unit)} ${unit === "km" ? "KM" : "MI"}`
          }
          strong
        />
      </DetailPanel>

      <Panel surface="sunken" className="gap-3">
        <PanelHeader label={t("today.details.distance.stride")} />
        <T variant="bodySm" tone="tertiary">
          {t(`today.stride.${strideSource}`, { height: heightCm })}
        </T>
        <ActionButton
          label={t("today.details.distance.changeStride")}
          variant="secondary"
          onPress={() => router.push("/stride")}
        />
        <PanelHeader label={t("settings.metrics.unit")} />
        <Segmented<DistanceUnit>
          accessibilityLabel={t("settings.metrics.unit")}
          value={unit}
          onChange={setUnit}
          options={[
            { value: "km", label: "KM" },
            { value: "mi", label: t("settings.metrics.miles") },
          ]}
        />
      </Panel>
    </DetailScreen>
  );
}
