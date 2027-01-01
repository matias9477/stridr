import { useCallback, useState } from "react";
import { haptics } from "@/src/features/haptics/haptics";
import { DURATION } from "@/src/ui/motion";
import type { PullRefresh } from "@/src/ui/screen";
import { useHealthStore } from "./health-store";
import { pullOutcome } from "./pull-outcome";

/**
 * Pull to refresh for the screens showing live step data. The spinner belongs
 * to the pull alone: automatic refreshes never show it or buzz.
 */
export function usePullRefresh(): PullRefresh {
  const [refreshing, setRefreshing] = useState(false);

  const onPull = useCallback(() => {
    setRefreshing(true);
    haptics.pullArmed();
  }, []);

  const onRelease = useCallback(async () => {
    const hold = new Promise((resolve) => setTimeout(resolve, DURATION.refreshHold));
    await Promise.all([useHealthStore.getState().refresh(), hold]);
    setRefreshing(false);
    const { status, access } = useHealthStore.getState();
    const outcome = pullOutcome(status, access);
    if (outcome === "success") haptics.refreshed();
    else if (outcome === "failure") haptics.warning();
  }, []);

  return { refreshing, onPull, onRelease };
}
