"use client";

import { RestaurantCard } from "@/components/RestaurantCard";
import { findRestaurant } from "@/lib/restaurants";
import { useStore } from "@/lib/store";

export default function FavoritesPage() {
  const { favoriteIds, ready } = useStore();
  const saved = favoriteIds
    .map((id) => findRestaurant(id))
    .filter((restaurant) => restaurant !== undefined);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-semibold tracking-tight">Favorites</h1>
      {!ready ? <p className="text-muted">Loading saved spots.</p> : null}
      {ready && saved.length === 0 ? (
        <p className="rounded-2xl border border-line bg-surface px-4 py-6 text-muted">
          Save a restaurant from its page. Favorites stay on this device.
        </p>
      ) : null}
      <div className="grid gap-3">
        {saved.map((restaurant) => (
          <RestaurantCard key={restaurant.id} restaurant={restaurant} />
        ))}
      </div>
    </div>
  );
}
