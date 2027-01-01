import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { CardStateBody, type CardStatus, SkeletonText } from "./card-state";
import { Panel, PanelHeader } from "./panel";
import { PressCard } from "./press-card";
import { RollingNumber } from "./rolling-number";
import { useThemeColors } from "./theme-colors";
import { T } from "./typography";

interface StatTileProps {
  label: string;
  /** Header icon identifying the metric — shown in every state, unlike `accessory`. */
  icon?: ReactNode;
  /** Trailing data-derived header element, like a "+8.4%" delta — shown only when ready. */
  accessory?: ReactNode;
  value: string;
  unit?: string | undefined;
  caption?: string | undefined;
  status: CardStatus;
  /** "stat" = 26px value (Today, Trends totals); "headline" = 16px (streak, trend). */
  size?: "stat" | "headline";
  surface?: "card" | "sunken";
  /** Screen readers get one sentence instead of four fragments. */
  accessibilityLabel?: string;
  /**
   * Makes the tile open something, marked by a chevron. Only when ready or
   * empty: a failed tile's retry must not compete with the tile itself.
   */
  onPress?: () => void;
}

/**
 * Metric tile: micro label on top, tabular value at the bottom, caption under
 * it (DESIGN.md → Stat Cards). Loading/empty/error render inside the same
 * footprint so a 2-column grid stays aligned.
 */
export function StatTile({
  label,
  icon,
  accessory,
  value,
  unit,
  caption,
  status,
  size = "stat",
  surface = "card",
  accessibilityLabel,
  onPress,
}: StatTileProps) {
  const { t } = useTranslation();
  const c = useThemeColors();
  const valueRole = size === "stat" ? "stat" : "headline";
  const captionGap = size === "stat" ? "mt-0.5" : "mt-3";
  const pressable =
    onPress !== undefined && (status.kind === "ready" || status.kind === "empty") ? onPress : null;
  const spoken =
    status.kind === "ready"
      ? (accessibilityLabel ?? `${label} ${value} ${unit ?? ""} ${caption ?? ""}`)
      : status.kind === "loading"
        ? t("common.loading")
        : status.kind === "empty"
          ? `${label}. ${status.message}`
          : undefined;
  const adornment = status.kind === "ready" && accessory ? accessory : icon;

  const tile = (
    // `grow` inside the pressable: flex-1 there would collapse the tile's height.
    <Panel surface={surface} className={`justify-between ${pressable ? "grow" : "flex-1"}`}>
      <PanelHeader
        label={label}
        right={
          pressable ? (
            <View className="flex-row items-center gap-0.5">
              {adornment}
              <MaterialIcons name="chevron-right" size={14} color={c.textTertiary} />
            </View>
          ) : (
            adornment
          )
        }
      />
      <View
        className={size === "stat" ? "mt-4" : "mt-1"}
        // The pressable already reads the whole tile as one button.
        accessible={!pressable}
        accessibilityLabel={status.kind === "empty" ? undefined : spoken}
      >
        {status.kind === "loading" ? (
          // Mirrors the ready layout line for line so the data lands without a jump —
          // bypassing CardStateBody's loading wrapper, whose min-height and gap add space.
          <>
            <View className="flex-row items-baseline gap-1">
              <SkeletonText variant={valueRole} ghost="0,000" />
              {unit ? (
                <T variant="labelPlain" tone="secondary">
                  {unit}
                </T>
              ) : null}
            </View>
            {/* Always reserved: tiles share a row, which sizes to its tallest (captioned) tile. */}
            <View className={captionGap}>
              <SkeletonText variant="micro" ghost="00,000 · 0000" />
            </View>
          </>
        ) : (
          <CardStateBody status={status} minHeightClass={size === "stat" ? "min-h-12" : "min-h-10"}>
            <View className="flex-row items-baseline gap-1">
              {/* The wrapper is already one accessible sentence; the digits stay silent. */}
              <RollingNumber variant={valueRole} value={value} accessibilityLabel="" />
              {unit ? (
                <T variant="labelPlain" tone="secondary">
                  {unit}
                </T>
              ) : null}
            </View>
            {caption ? (
              <T variant="micro" tone="tertiary" className={captionGap} numberOfLines={2}>
                {caption}
              </T>
            ) : null}
          </CardStateBody>
        )}
      </View>
    </Panel>
  );

  if (!pressable) return tile;
  return (
    <PressCard
      className="flex-1"
      onPress={pressable}
      accessibilityLabel={spoken ?? label}
      accessibilityHint={t("today.details.openHint")}
    >
      {tile}
    </PressCard>
  );
}
