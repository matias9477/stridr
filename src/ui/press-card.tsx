import type { ReactNode } from "react";
import { Pressable } from "react-native";
import Animated from "react-native-reanimated";
import { haptics } from "@/src/features/haptics/haptics";
import { usePressScale } from "./use-press-scale";

interface PressCardProps {
  children: ReactNode;
  onPress: () => void;
  /** The whole card reads as one button, so this has to say everything it shows. */
  accessibilityLabel: string;
  accessibilityHint?: string;
  /** Layout of the wrapper (e.g. flex-1 in a row); the card inside draws itself. */
  className?: string;
}

/** Makes a whole card pressable, with the shared press feel. */
export function PressCard({
  children,
  onPress,
  accessibilityLabel,
  accessibilityHint,
  className = "",
}: PressCardProps) {
  const press = usePressScale(0.97);
  return (
    <Animated.View style={press.style} className={className}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
        onPress={onPress}
        onPressIn={() => {
          press.handlers.onPressIn();
          haptics.press();
        }}
        onPressOut={press.handlers.onPressOut}
        // Grows with the wrapper so tiles sharing a row stay the same height.
        className="grow"
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}
