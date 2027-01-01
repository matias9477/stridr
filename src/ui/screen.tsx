import { type ReactNode, useRef } from "react";
import { Platform, RefreshControl, ScrollView, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useThemeColors } from "./theme-colors";

export interface PullRefresh {
  /** Shows the spinner. Set it in `onPull`, or the native control snaps shut. */
  refreshing: boolean;
  /** The pull passed the threshold; the finger may still be down. */
  onPull: () => void;
  /** The finger lifted after a full pull — do the work now. */
  onRelease: () => void;
}

interface ScreenProps {
  /** Adds pull to refresh to a scrolling screen. */
  pullRefresh?: PullRefresh;
  children: ReactNode;
  /**
   * Scrollable content (default). Set false for screens that manage their own
   * list — that list must set contentInsetAdjustmentBehavior="automatic" too.
   */
  scroll?: boolean;
  className?: string;
}

/**
 * Page wrapper: themed background + insets. Native headers and the native tab
 * bar float over content (liquid glass on iOS 26), so on iOS the scroll view's
 * automatic inset adjustment clears them instead of hardcoded padding.
 */
export function Screen({ children, scroll = true, className = "", pullRefresh }: ScreenProps) {
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  // UIKit starts refreshing the moment the threshold is crossed, mid-drag. The
  // work waits for the release.
  const dragging = useRef(false);
  const awaitingRelease = useRef(false);
  if (!scroll) {
    // Native SafeAreaView reads this view's own safe area, which includes the
    // tab bar — so bottom-pinned content sits above it, not under it.
    return (
      <View className={`flex-1 bg-surface-page ${className}`}>
        <SafeAreaView edges={["bottom"]} style={{ flex: 1 }}>
          {children}
        </SafeAreaView>
      </View>
    );
  }
  return (
    <ScrollView
      className={`flex-1 bg-surface-page ${className}`}
      contentContainerClassName="p-4"
      contentInsetAdjustmentBehavior="automatic"
      // Runtime safe-area value — the one allowed numeric style (DESIGN.md).
      // iOS already adds the bottom inset via contentInsetAdjustmentBehavior.
      contentContainerStyle={{ paddingBottom: (Platform.OS === "ios" ? 0 : insets.bottom) + 24 }}
      keyboardShouldPersistTaps="handled"
      onScrollBeginDrag={() => {
        dragging.current = true;
      }}
      onScrollEndDrag={() => {
        dragging.current = false;
        if (!awaitingRelease.current) return;
        awaitingRelease.current = false;
        pullRefresh?.onRelease();
      }}
      refreshControl={
        pullRefresh ? (
          <RefreshControl
            refreshing={pullRefresh.refreshing}
            onRefresh={() => {
              pullRefresh.onPull();
              if (dragging.current) awaitingRelease.current = true;
              else pullRefresh.onRelease();
            }}
            tintColor={c.textPrimary}
            colors={[c.textPrimary]}
            progressBackgroundColor={c.surfaceCard}
          />
        ) : undefined
      }
    >
      {children}
    </ScrollView>
  );
}
