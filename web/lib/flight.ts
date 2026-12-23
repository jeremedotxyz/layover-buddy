import { terminalMatchingGate } from "./airports";
import { isOpenAt } from "./hours";
import type { Airport, Restaurant } from "./types";

export const DEPLANE_MINUTES = 10;
export const BOARDING_BUFFER_MINUTES = 20;
export const RESECURITY_MINUTES = 15;
export const QUICK_BITE_MEAL_MINUTES = 15;
export const SIT_DOWN_MEAL_MINUTES = 40;
export const DEFAULT_WALK_MINUTES = 8;

export type ReachableSpot = {
  restaurant: Restaurant;
  needed: number;
  spare: number;
  sameTerminal: boolean;
  atGate: boolean;
  resecurity: boolean;
};

export function needsResecurity(
  airport: Airport,
  restaurant: Restaurant,
  departingGate: string,
): boolean {
  if (airport.hasConnectedTerminals) {
    // ORD still has a T5 exception recorded on the airport note. The iOS model
    // only adds the re-security penalty when terminals are not connected.
    return false;
  }
  const departure = terminalMatchingGate(airport, departingGate);
  if (!departure) return false;
  return restaurant.terminal !== departure.name;
}

export function minutesNeeded(
  airport: Airport,
  restaurant: Restaurant,
  departingGate: string,
): { needed: number; resecurity: boolean } {
  const walk = restaurant.walkMinutesFromSecurity ?? DEFAULT_WALK_MINUTES;
  const meal = restaurant.isQuickBite ? QUICK_BITE_MEAL_MINUTES : SIT_DOWN_MEAL_MINUTES;
  const resecurity = needsResecurity(airport, restaurant, departingGate);
  const needed =
    DEPLANE_MINUTES +
    walk +
    meal +
    walk +
    BOARDING_BUFFER_MINUTES +
    (resecurity ? RESECURITY_MINUTES : 0);
  return { needed, resecurity };
}

export function reachableSpots(
  airport: Airport,
  restaurants: Restaurant[],
  departingGate: string,
  layoverMinutes: number,
  now: Date,
): ReachableSpot[] {
  const departure = terminalMatchingGate(airport, departingGate);
  const gate = departingGate.trim().toUpperCase();
  return restaurants
    .filter((restaurant) => restaurant.airportCode === airport.code && isOpenAt(restaurant, now))
    .map((restaurant) => {
      const { needed, resecurity } = minutesNeeded(airport, restaurant, departingGate);
      return {
        restaurant,
        needed,
        spare: layoverMinutes - needed,
        sameTerminal: departure?.name === restaurant.terminal,
        atGate: gate.length > 0 && restaurant.nearGates.some((item) => item.toUpperCase() === gate),
        resecurity,
      };
    })
    .filter((spot) => spot.spare >= 0)
    .sort((a, b) => {
      if (a.sameTerminal !== b.sameTerminal) return a.sameTerminal ? -1 : 1;
      if (a.needed !== b.needed) return a.needed - b.needed;
      return b.restaurant.rating - a.restaurant.rating;
    });
}
