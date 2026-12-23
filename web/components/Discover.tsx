"use client";

import { useMemo, useState } from "react";
import { findAirport } from "@/lib/airports";
import { isOpenAt } from "@/lib/hours";
import { featuredRestaurant, restaurantsForAirport } from "@/lib/restaurants";
import { useStore } from "@/lib/store";
import type { DiscoverFilter } from "@/lib/types";
import { RestaurantCard } from "./RestaurantCard";
import { useNow } from "./OpenBadge";

const FILTERS: { id: DiscoverFilter; label: string }[] = [
  { id: "openNow", label: "Open now" },
  { id: "quickBite", label: "Quick bite" },
  { id: "localFavorite", label: "Local favorite" },
  { id: "celebrityChef", label: "Celebrity chef" },
  { id: "mobileOrder", label: "Mobile order" },
];

export function Discover() {
  const { airportCode } = useStore();
  const airport = findAirport(airportCode);
  const now = useNow();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<DiscoverFilter[]>([]);

  const list = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return restaurantsForAirport(airportCode)
      .filter((restaurant) => {
        if (!needle) return true;
        const haystack = [restaurant.name, restaurant.cuisine, ...restaurant.cuisineTags]
          .join(" ")
          .toLowerCase();
        return haystack.includes(needle);
      })
      .filter((restaurant) => {
        if (active.includes("openNow")) {
          if (!now || !isOpenAt(restaurant, now)) return false;
        }
        if (active.includes("quickBite") && !restaurant.isQuickBite) return false;
        if (active.includes("localFavorite") && !restaurant.isLocalFavorite) return false;
        if (active.includes("celebrityChef") && !restaurant.isCelebrityChef) return false;
        if (active.includes("mobileOrder") && !restaurant.isMobileOrder) return false;
        return true;
      })
      .sort((a, b) => b.rating - a.rating);
  }, [active, airportCode, now, query]);

  const featured = featuredRestaurant(airportCode);
  const showFeatured = featured && !query && active.length === 0;

  return (
    <div className="flex flex-col gap-5">
      <section>
        <p className="text-sm text-muted">Terminal eats</p>
        <h1 className="text-3xl font-semibold tracking-tight">
          {airport ? `${airport.city} layover` : "Layover eats"}
        </h1>
        <p className="mt-2 max-w-2xl text-muted">
          {restaurantsForAirport(airportCode).length} seeded spots at {airport?.name}. Walk times are
          from security. Open now uses your device clock, same as the iOS app.
        </p>
        {airport?.resecurityNote ? (
          <p className="mt-3 rounded-2xl border border-line bg-surface px-4 py-3 text-sm">
            {airport.resecurityNote}
          </p>
        ) : null}
      </section>

      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search name, cuisine, or tag"
        className="w-full rounded-2xl border border-line bg-surface px-4 py-3"
      />

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((filter) => {
          const on = active.includes(filter.id);
          return (
            <button
              key={filter.id}
              type="button"
              onClick={() =>
                setActive((current) =>
                  current.includes(filter.id)
                    ? current.filter((item) => item !== filter.id)
                    : [...current, filter.id],
                )
              }
              aria-pressed={on}
              className={`rounded-full px-3 py-1.5 text-sm ${
                on ? "bg-accent text-black" : "border border-line bg-surface"
              }`}
            >
              {filter.label}
            </button>
          );
        })}
      </div>

      {showFeatured && featured ? <RestaurantCard restaurant={featured} featured /> : null}

      <div className="grid min-w-0 gap-3">
        {list
          .filter((restaurant) => !(showFeatured && restaurant.id === featured?.id))
          .map((restaurant) => (
            <RestaurantCard key={restaurant.id} restaurant={restaurant} />
          ))}
      </div>

      {list.length === 0 ? (
        <p className="rounded-2xl border border-line bg-surface px-4 py-6 text-muted">
          No spots match those filters.
        </p>
      ) : null}
    </div>
  );
}
