import type { DayHours, PriceRange, Restaurant } from "./types";

/** Seed `dayIndex` values. Sunday is 0, matching `Date.getDay()`. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

const WEEKDAY_SHORT: Record<Weekday, string> = {
  0: "Sun",
  1: "Mon",
  2: "Tue",
  3: "Wed",
  4: "Thu",
  5: "Fri",
  6: "Sat",
};

function isWeekday(dayIndex: number): dayIndex is Weekday {
  return Number.isInteger(dayIndex) && dayIndex >= 0 && dayIndex <= 6;
}

export function dayName(dayIndex: number): string {
  return isWeekday(dayIndex) ? WEEKDAY_SHORT[dayIndex] : "—";
}

export function formatClock(hour: number, minute: number): string {
  const suffix = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${hour12}:${minute.toString().padStart(2, "0")} ${suffix}`;
}

export function formatHours(hours: DayHours): string {
  const open = hours.openHour * 60 + hours.openMinute;
  const close = hours.closeHour * 60 + hours.closeMinute;
  if (open === close) return "Closed";
  return `${formatClock(hours.openHour, hours.openMinute)} – ${formatClock(hours.closeHour, hours.closeMinute)}`;
}

/** Closed when today's hours are missing, matching the iOS app. Uses the device clock. */
export function isOpenAt(restaurant: Restaurant, date: Date): boolean {
  const today = date.getDay();
  const hours = restaurant.openingHours.find((item) => item.dayIndex === today);
  if (!hours) return false;
  const nowMinutes = date.getHours() * 60 + date.getMinutes();
  const openMinutes = hours.openHour * 60 + hours.openMinute;
  const closeMinutes = hours.closeHour * 60 + hours.closeMinute;
  if (openMinutes === closeMinutes) return false;
  if (closeMinutes > openMinutes) {
    return nowMinutes >= openMinutes && nowMinutes < closeMinutes;
  }
  return nowMinutes >= openMinutes || nowMinutes < closeMinutes;
}

export function priceSymbol(priceRange: PriceRange): string {
  return "$".repeat(priceRange);
}

export function priceLabel(priceRange: PriceRange): string {
  switch (priceRange) {
    case 1:
      return "Under $15";
    case 2:
      return "$15–30";
    case 3:
      return "$30–60";
    case 4:
      return "$60+";
  }
}
