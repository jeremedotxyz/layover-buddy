import seed from "@/data/seed_restaurants.json";
import type { Restaurant } from "./types";

export const restaurants = seed as Restaurant[];

export function restaurantsForAirport(code: string): Restaurant[] {
  return restaurants.filter((restaurant) => restaurant.airportCode === code);
}

export function findRestaurant(id: string): Restaurant | undefined {
  return restaurants.find((restaurant) => restaurant.id === id);
}

/** Highest rating, then seed order. Same rule as the iOS featured pick. */
export function featuredRestaurant(code: string): Restaurant | undefined {
  const list = restaurantsForAirport(code);
  let best: Restaurant | undefined;
  let bestIndex = -1;
  list.forEach((restaurant, index) => {
    if (!best || restaurant.rating > best.rating) {
      best = restaurant;
      bestIndex = index;
    } else if (restaurant.rating === best.rating && index < bestIndex) {
      best = restaurant;
      bestIndex = index;
    }
  });
  return best;
}

export function imageSrc(filename: string | null | undefined): string | null {
  if (!filename) return null;
  return `/restaurants/${filename}`;
}
