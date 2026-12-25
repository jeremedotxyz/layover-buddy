import { airports } from "@/lib/airports";
import { HOTEL_SEARCH_RADIUS_MILES } from "@/lib/stay";

export default function StayPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-semibold tracking-tight">Stay</h1>
      <p className="max-w-2xl text-muted">
        The iOS app finds hotels within {HOTEL_SEARCH_RADIUS_MILES} miles of the airport with Apple MapKit. This web app has no
        MapKit key and does not invent hotel names, prices, or star ratings.
      </p>
      <p className="max-w-2xl text-muted">
        Straight-line distance is what the phone shows. There is no booking flow on either app.
      </p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {airports.map((airport) => (
          <li key={airport.code} className="rounded-2xl border border-line bg-surface px-4 py-3">
            <p className="font-medium">
              {airport.code} · {airport.city}
            </p>
            <p className="text-sm text-muted">Hotel search stays on the iOS app.</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
