import { useRouter } from "expo-router";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { ActionButton } from "@/src/ui/action-button";
import { CardStateBody, type CardStatus } from "@/src/ui/card-state";
import { Panel } from "@/src/ui/panel";
import { Screen } from "@/src/ui/screen";
import { T } from "@/src/ui/typography";

/**
 * Layout shared by the screens behind the Today cards: what the number is, the
 * numbers behind it, and one button out (swipe-down works too).
 */
export function DetailScreen({ intro, children }: { intro: string; children: ReactNode }) {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <Screen>
      <View className="gap-4">
        <T variant="bodyMd" tone="secondary">
          {intro}
        </T>
        {children}
        <ActionButton label={t("common.done")} variant="secondary" onPress={() => router.back()} />
      </View>
    </Screen>
  );
}

/** A data panel with the card's loading / empty / error states. */
export function DetailPanel({ status, children }: { status: CardStatus; children: ReactNode }) {
  return (
    <Panel surface="sunken">
      <CardStateBody status={status} minHeightClass="min-h-24" centered>
        {children}
      </CardStateBody>
    </Panel>
  );
}

/** One label–value line inside a detail panel. */
export function DetailRow({
  label,
  value,
  strong = false,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <View className="flex-row items-center justify-between gap-3 py-2" accessible>
      <T variant="bodyMd" tone={strong ? "primary" : "secondary"} className="flex-1">
        {label}
      </T>
      <T variant="label" tone={strong ? "primary" : "secondary"}>
        {value}
      </T>
    </View>
  );
}
