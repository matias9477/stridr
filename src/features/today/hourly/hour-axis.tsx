import { View } from "react-native";
import { T } from "@/src/ui/typography";

const AXIS = ["00:00", "06:00", "12:00", "18:00", "23:59"];

/**
 * Under the bars: a dot below the current hour (everything right of it hasn't
 * happened yet), then the time labels. `gapClass` must match the chart's so the
 * dot sits under its bar; omit `currentHour` while loading.
 */
export function HourAxis({
  currentHour,
  gapClass = "gap-1",
}: {
  currentHour?: number;
  gapClass?: string;
}) {
  return (
    <View>
      <View className={`h-1 flex-row pt-px ${gapClass}`} accessible={false}>
        {Array.from({ length: 24 }, (_, hour) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: the 24 hours are fixed positions.
          <View key={hour} className="flex-1 items-center">
            {hour === currentHour ? <View className="h-1 w-1 rounded-full bg-accent-fg" /> : null}
          </View>
        ))}
      </View>
      <View className="flex-row justify-between pt-1">
        {AXIS.map((label) => (
          <T key={label} variant="micro" tone="tertiary">
            {label}
          </T>
        ))}
      </View>
    </View>
  );
}
