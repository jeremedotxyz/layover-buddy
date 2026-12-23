import Link from "next/link";
import { imageSrc } from "@/lib/restaurants";
import { priceSymbol } from "@/lib/hours";
import type { Restaurant } from "@/lib/types";
import { OpenBadge } from "./OpenBadge";

export function RestaurantCard({
  restaurant,
  featured = false,
}: {
  restaurant: Restaurant;
  featured?: boolean;
}) {
  const logo = imageSrc(restaurant.logoURL);
  const photo = imageSrc(restaurant.photoURLs?.[0]);

  return (
    <Link
      href={`/eat/${restaurant.id}`}
      className="flex min-w-0 gap-3 rounded-2xl border border-line bg-surface p-3 transition hover:border-accent"
    >
      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-background">
        {logo || photo ? (
          // Seed images are local files copied from the iOS app.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={logo ?? photo ?? ""}
            alt=""
            className="h-full w-full object-contain"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-muted">
            {restaurant.airportCode}
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1">
        {featured ? (
          <p className="mb-1 text-xs font-medium uppercase tracking-wide text-accent">Editor pick</p>
        ) : null}
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="truncate font-semibold">{restaurant.name}</h2>
          <span className="text-sm text-muted">{priceSymbol(restaurant.priceRange)}</span>
        </div>
        <p className="truncate text-sm text-muted">{restaurant.terminal}</p>
        <div className="mt-1 flex items-center justify-between gap-2 text-sm">
          <span>
            {restaurant.rating.toFixed(1)} · {restaurant.cuisine}
          </span>
          <OpenBadge restaurant={restaurant} />
        </div>
      </div>
    </Link>
  );
}
