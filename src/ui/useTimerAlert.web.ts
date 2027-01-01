// Mobile browsers have no local notification scheduler for a future wall-clock time.
export function useTimerAlert() {
  return () => false;
}
