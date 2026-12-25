import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FavoriteButton } from "@/components/FavoriteButton";
import { OpenBadge } from "@/components/OpenBadge";
import { dayName, formatHours, priceLabel, priceSymbol } from "@/lib/hours";
import { findRestaurant, imageSrc, restaurants } from "@/lib/restaurants";

export function generateStaticParams() {
  return restaurants.map((restaurant) => ({ id: restaurant.id }));
}

export default async function RestaurantPage({ params }: PageProps<"/eat/[id]">) {
  const { id } = await params;
  const restaurant = findRestaurant(id);
  if (!restaurant) notFound();

  const photo = imageSrc(restaurant.photoURLs?.[0] ?? restaurant.logoURL);
  const tags = [
    restaurant.isQuickBite ? "Quick bite" : null,
    restaurant.isLocalFavorite ? "Local favorite" : null,
    restaurant.isCelebrityChef ? "Celebrity chef" : null,
    restaurant.isMobileOrder ? "Mobile order" : null,
  ].filter((tag): tag is string => Boolean(tag));

  return (
    <article className="flex flex-col gap-5">
      <Link href="/" className="text-sm text-muted">
        Back to eat
      </Link>
      {photo ? (
        <div className="relative h-56 w-full overflow-hidden rounded-3xl sm:h-72">
          <Image src={photo} alt="" fill sizes="100vw" className="object-cover" />
        </div>
      ) : null}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm text-muted">
            {restaurant.airportCode} · {restaurant.terminal}
          </p>
          <h1 className="text-3xl font-semibold tracking-tight">{restaurant.name}</h1>
          <p className="mt-1 text-muted">
            {restaurant.cuisine} · {priceSymbol(restaurant.priceRange)} · {priceLabel(restaurant.priceRange)}
          </p>
        </div>
        <FavoriteButton id={restaurant.id} />
      </div>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span>
          {restaurant.rating.toFixed(1)} · {restaurant.reviewCount.toLocaleString()} reviews
        </span>
        <OpenBadge restaurant={restaurant} />
        {restaurant.walkMinutesFromSecurity != null ? (
          <span className="text-muted">{restaurant.walkMinutesFromSecurity} min walk from security</span>
        ) : null}
      </div>
      {restaurant.editorialNote ? <p className="max-w-2xl">{restaurant.editorialNote}</p> : null}
      {restaurant.chefName ? <p className="text-sm text-muted">Chef {restaurant.chefName}</p> : null}
      {tags.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {tags.map((tag) => (
            <span key={tag} className="rounded-full border border-line px-3 py-1 text-sm">
              {tag}
            </span>
          ))}
        </div>
      ) : null}
      {restaurant.nearGates.length > 0 ? (
        <p className="text-sm text-muted">Near gates {restaurant.nearGates.join(", ")}</p>
      ) : null}
      <section className="rounded-2xl border border-line bg-surface p-4">
        <h2 className="font-semibold">Hours</h2>
        <ul className="mt-2 grid gap-1 text-sm">
          {restaurant.openingHours
            .slice()
            .sort((a, b) => a.dayIndex - b.dayIndex)
            .map((hours) => (
              <li key={hours.dayIndex} className="flex justify-between gap-4">
                <span>{dayName(hours.dayIndex)}</span>
                <span className="text-muted">{formatHours(hours)}</span>
              </li>
            ))}
        </ul>
        <p className="mt-3 text-xs text-muted">Open now uses your device clock.</p>
      </section>
    </article>
  );
}
