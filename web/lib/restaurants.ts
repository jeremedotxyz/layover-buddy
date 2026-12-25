import seed from "@/data/seed_restaurants.json";
import type { PriceRange, Restaurant } from "./types";

function isPriceRange(value: unknown): value is PriceRange {
  return value === 1 || value === 2 || value === 3 || value === 4;
}

function parseRestaurant(value: unknown, index: number): Restaurant {
  if (!value || typeof value !== "object") {
    throw new Error(`seed restaurant ${index} is not an object`);
  }
  const row = value as Record<string, unknown>;
  if (!isPriceRange(row.priceRange)) {
    throw new Error(`seed restaurant ${index} has an unknown price tier`);
  }
  const photos = row.photoURLs;
  return {
    id: String(row.id),
    name: String(row.name),
    airportCode: String(row.airportCode),
    terminal: String(row.terminal),
    nearGates: Array.isArray(row.nearGates) ? row.nearGates.map(String) : [],
    cuisine: String(row.cuisine),
    cuisineTags: Array.isArray(row.cuisineTags) ? row.cuisineTags.map(String) : [],
    priceRange: row.priceRange,
    rating: Number(row.rating),
    reviewCount: Number(row.reviewCount),
    walkMinutesFromSecurity:
      row.walkMinutesFromSecurity == null ? null : Number(row.walkMinutesFromSecurity),
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    logoURL: row.logoURL == null ? null : String(row.logoURL),
    photoURLs: Array.isArray(photos) ? photos.map(String) : [],
    openingHours: Array.isArray(row.openingHours)
      ? row.openingHours.map((hours) => {
          const item = hours as Record<string, unknown>;
          return {
            dayIndex: Number(item.dayIndex),
            openHour: Number(item.openHour),
            openMinute: Number(item.openMinute),
            closeHour: Number(item.closeHour),
            closeMinute: Number(item.closeMinute),
          };
        })
      : [],
    isMobileOrder: Boolean(row.isMobileOrder),
    isLocalFavorite: Boolean(row.isLocalFavorite),
    isCelebrityChef: Boolean(row.isCelebrityChef),
    isQuickBite: Boolean(row.isQuickBite),
    editorialNote: row.editorialNote == null ? null : String(row.editorialNote),
    chefName: row.chefName == null ? null : String(row.chefName),
  };
}

function parseRestaurants(value: unknown): Restaurant[] {
  if (!Array.isArray(value)) {
    throw new Error("seed_restaurants.json must be an array");
  }
  return value.map(parseRestaurant);
}

export const restaurants = parseRestaurants(seed);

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
