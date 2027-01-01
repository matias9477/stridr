import { useRouter } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import Animated, { FadeInDown, FadeOut, LinearTransition } from "react-native-reanimated";
import { ActivityLog } from "@/src/features/activity/activity-log";
import { usePullRefresh } from "@/src/features/health/use-pull-refresh";
import { useIsPro } from "@/src/features/purchases/purchases-store";
import { CustomRangeEditor } from "@/src/features/stats/custom-range/custom-range-form";
import { customChipLabel } from "@/src/features/stats/custom-range/custom-range-label";
import { Milestones } from "@/src/features/stats/milestones";
import { type ChartRange, type CustomRange, rangeLabelKey } from "@/src/features/stats/stats";
import { StatsFooter } from "@/src/features/stats/stats-footer";
import { SummaryTiles } from "@/src/features/stats/summary-tiles";
import { useStepStats } from "@/src/features/stats/use-step-stats";
import { VolumeChartCard } from "@/src/features/stats/volume-chart-card";
import { useNow } from "@/src/lib/use-now";
import { usePreferencesStore } from "@/src/stores/preferences";
import { AppHeader } from "@/src/ui/app-header";
import { DURATION, SPRING } from "@/src/ui/motion";
import { Screen } from "@/src/ui/screen";
import { Segmented } from "@/src/ui/segmented";

// The editor drops out of the range switch on a settling spring; closing is a quick fade.
const EDITOR_IN = FadeInDown.springify()
  .damping(SPRING.settle.damping)
  .stiffness(SPRING.settle.stiffness);
const EDITOR_OUT = FadeOut.duration(DURATION.exit);
const SECTIONS_LAYOUT = LinearTransition.springify()
  .damping(SPRING.settle.damping)
  .stiffness(SPRING.settle.stiffness);

export default function StatsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const stats = useStepStats();
  const now = useNow();
  const pullRefresh = usePullRefresh();
  const isPro = useIsPro();
  const customRange = usePreferencesStore((s) => s.customRange);
  const setCustomRange = usePreferencesStore((s) => s.setCustomRange);
  // `range` only becomes "custom" once one is saved — the chart never charts a draft.
  const [picked, setRange] = useState<ChartRange>("week");
  // Losing Pro (refund, or the dev "simulate free" switch) drops a Pro range back to the week.
  const range: ChartRange = isPro || picked === "week" || picked === "month" ? picked : "week";
  const [editorOpen, setEditorOpen] = useState(false);

  const openCustom = () => {
    if (!isPro) {
      router.push("/paywall?variant=stats");
      return;
    }
    if (customRange) setRange("custom");
    setEditorOpen(true);
  };

  const save = (custom: CustomRange) => {
    setCustomRange(custom);
    setRange("custom");
    setEditorOpen(false);
  };

  return (
    <Screen pullRefresh={pullRefresh}>
      <AppHeader
        section={t("tabs.stats")}
        action={{
          icon: "person",
          label: t("tabs.settings"),
          onPress: () => router.navigate("/settings"),
        }}
      />
      <View className="gap-6">
        <Segmented<ChartRange>
          accessibilityLabel={t("stats.range.a11y")}
          lockedHint={t("stats.range.lockedHint")}
          // While editing, the chip being edited reads as selected even before a first save.
          value={editorOpen && isPro ? "custom" : range}
          onChange={(value) => {
            if (value === "custom") {
              openCustom();
              return;
            }
            // 90D and All are Pro (docs/spec-pro-split.md §2); the chart stays where it was.
            if (!isPro && (value === "quarter" || value === "all")) {
              router.push("/paywall?variant=stats");
              return;
            }
            setRange(value);
            setEditorOpen(false);
          }}
          onReselect={(value) => {
            if (value !== "custom") return;
            if (editorOpen) setEditorOpen(false);
            else openCustom();
          }}
          options={[
            { value: "week", label: t(rangeLabelKey("week", stats.weekView)) },
            { value: "month", label: t("stats.range.month") },
            { value: "quarter", label: t("stats.range.quarter"), locked: !isPro },
            { value: "all", label: t("stats.range.all"), locked: !isPro },
            { value: "custom", label: customChipLabel(customRange, t), locked: !isPro },
          ]}
        />
        {/* Animated wrappers carry no className: NativeWind's interop on the same view
            can swallow Reanimated's entering/exiting/layout animations. */}
        {editorOpen && isPro ? (
          <Animated.View entering={EDITOR_IN} exiting={EDITOR_OUT}>
            {/* Half the column's gap above and below: the editor belongs to the switch. */}
            <View className="-my-3">
              <CustomRangeEditor
                initial={customRange}
                today={stats.today}
                historyFrom={stats.historyFrom}
                onSave={save}
                onCancel={() => setEditorOpen(false)}
              />
            </View>
          </Animated.View>
        ) : null}
        {/* The sections below glide down/up as the editor opens and closes, instead of jumping. */}
        <Animated.View layout={SECTIONS_LAYOUT}>
          <View className="gap-6">
            <VolumeChartCard stats={stats} range={range} custom={customRange} />
            <SummaryTiles stats={stats} range={range} custom={customRange} />
            <Milestones stats={stats} />
            <ActivityLog stats={stats} />
            <StatsFooter stats={stats} now={now} />
          </View>
        </Animated.View>
      </View>
    </Screen>
  );
}
