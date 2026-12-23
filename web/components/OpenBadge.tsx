"use client";

import { useSyncExternalStore } from "react";
import { isOpenAt } from "@/lib/hours";
import type { Restaurant } from "@/lib/types";

function subscribe(listener: () => void) {
  const timer = window.setInterval(listener, 30_000);
  return () => window.clearInterval(timer);
}

function minuteSnapshot() {
  return Math.floor(Date.now() / 60_000);
}

export function useNow(): Date | null {
  const minute = useSyncExternalStore(subscribe, minuteSnapshot, () => 0);
  if (minute === 0) return null;
  return new Date(minute * 60_000);
}

export function OpenBadge({ restaurant }: { restaurant: Restaurant }) {
  const now = useNow();
  if (!now) {
    return <span className="text-xs text-muted">Hours</span>;
  }
  const open = isOpenAt(restaurant, now);
  return (
    <span className={`text-xs font-medium ${open ? "text-open" : "text-closed"}`}>
      {open ? "Open" : "Closed"}
    </span>
  );
}
