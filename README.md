<div align="center">

<img src="docs/assets/icon.png" width="128" alt="Layover Buddy app icon">

# layover buddy

**eat well and sleep close on your layover.**
terminal eats and layover brain, finally sharing one airport picker.

[![Swift](docs/assets/badges/pill-swift.svg)](https://swift.org)
[![iOS](docs/assets/badges/pill-ios.svg)](https://developer.apple.com/ios/)
[![SwiftUI](docs/assets/badges/pill-swiftui.svg)](https://developer.apple.com/xcode/swiftui/)
[![License](docs/assets/badges/pill-license.svg)](LICENSE)

**12 airports · 236 spots · hotels within 5 miles · zero api keys**

**[Airports](#airports)** · **[Features](#features)** · **[Architecture](#architecture)** · **[Getting Started](#getting-started)** · **[Limits](#limits)**

</div>

---

## what it is

layover buddy is the whole layover in one app. pick an airport once and every tab follows it: eat inside the terminal, sleep outside it, check whether you actually have time for either.

the eat side is hand-seeded — 236 spots across 12 airports, with terminals, walk times, and open-now hours. the stay side is live mapkit — hotels within 5 miles of the airport, plus what's worth doing around them.

no accounts, no keys, no booking flow. just: where do i eat, where do i sleep, and do i have time.

## airports

| Code | City |
|------|------|
| ATL | Atlanta |
| ORD | Chicago O'Hare |
| DEN | Denver |
| SEA | Seattle |
| SFO | San Francisco |
| JFK | New York |
| LAX | Los Angeles |
| MIA | Miami |
| BOS | Boston |
| DFW | Dallas |
| ONT | Ontario |
| PDX | Portland |

same 12 airports, same coordinates, same terminals as the two apps it came from. if an airport isn't on this list, it doesn't exist yet.

## features

**eat**
- **discover** — 236 hand-seeded spots, filterable by open now, quick bite, local favorite, celebrity chef, and mobile order
- **my flight** — enter your flight, gate, and layover window; only the spots you can actually reach show up, same-terminal first, with re-security warnings where terminals aren't connected airside
- **map** — restaurant pins around the airport, tap one for the bottom sheet
- **favorites** — heart a spot and it lives here, saved on-device with swiftdata

**stay**
- **hotels within 5 miles** — straight-line radius from the airport center, nearest first, capped at 20
- **hotel detail** — address, distance from the airport, call and website links, map with the hotel and the airport pinned
- **nearby highlights** — top places around the hotel, grouped by category: things to see, food & drink, parks & viewpoints, up to 5 per group
- **hotel map** — every hotel from the list as pins around the airport

**one airport, everywhere** — change it in any tab and eat, stay, map, and my flight all follow. the map tab used to be stuck on ATL with no picker at all; the shared airport fixed that.

## architecture

```
LayoverBuddy/
├── Domain/
│   ├── Models/            Airport, Restaurant (SwiftData @Model), Hotel, Place
│   └── Services/          HotelSearchService, PlacesService
├── Features/
│   ├── Discover/          DiscoverView, AirportPickerView
│   ├── Hotels/            HotelListView, HotelDetailView
│   ├── Map/               AirportMapView, HotelMapView
│   ├── Detail/            RestaurantDetailView
│   ├── Favorites/         FavoritesView
│   └── MyFlight/          MyFlightView
├── Data/
│   └── Persistence/       SeedLoader
├── Design/
│   ├── Components/        RestaurantCard, CuisineHeroTile, RestaurantImageViews
│   └── Tokens/            Colors, Typography, Spacing
└── Resources/
    ├── Assets.xcassets    AppIcon and color sets
    └── seed_restaurants.json
```

**key choices:**
- `SwiftData` for the eat side — `@Model` restaurants, seeded once from the bundled json on first launch into an empty database
- `MapKit` only for the stay side — `MKLocalSearch` for hotels and places, no third-party deps, no api keys
- one shared airport — a single `@State` in `ContentView`, passed down as a `Binding` to every tab that needs it
- one design system — the te tokens (colors, typography, spacing, radius) across eat and stay, so it reads as one app
- straight-line radius — the 5-mile hotel radius and the 3-mile places radius are tunable constants in `HotelSearchService.searchRadiusMiles` and `PlacesService.searchRadiusMiles`

## getting started

**requirements:** xcode 16+, ios 17+ target, macos sonoma or later.

```bash
git clone https://github.com/jeremedotxyz/layover-buddy.git
cd layover-buddy
open LayoverBuddy.xcodeproj
```

run on a simulator or device. the bundled seed loads automatically on first launch — no api key required to explore the app, and hotels load live from mapkit.

the web frontend lives in `web/`. it uses the same airports and restaurant seed. hotel search stays on iOS.

```bash
cd web
npm install
npm run dev
```

the seed only loads into an empty database. if the seed changes, delete the app from the simulator and reinstall.

## checks

the pull request workflow runs three python checks. no xcode required. When `web/` is present, the same `garden` job also runs `npm run lint` and `npm run build`.

```bash
python3 scripts/check-garden.py --self-test
python3 scripts/check-garden.py
python3 scripts/check-restaurant-images.py
```

`check-garden.py` fails the build when a footgun from this codebase comes back: a no-op seed actor, `try?` around a save or a seed load, a second copy of the mile conversion, a hardcoded editor's-pick list, a full-line `//` comment that doesn't state a constraint (`///` is for real explanations, `// MARK:` for sections), or a second committed copy of the iOS seed or restaurant images under `web/`. The rule list lives in `scripts/garden-rules.md`. `--self-test` replays those old snippets and expects each one to fail.

## limits

honest ones, not fine print.

- **no prices, no star ratings, no review scores on the stay side.** mapkit doesn't provide them, so the app doesn't show them. a field that doesn't exist is omitted, never faked.
- **no booking.** the website link opens the hotel's own site. booking in-app needs a hotel api.
- **distances are straight-line**, not drive time. 5 miles as the crow flies can be 15 minutes of driving, or 40.
- **hotel results depend on apple maps data.** a hotel apple maps doesn't know about won't show up, and coverage varies by airport.
- **places are relevance-ordered by mapkit**, not curated. the "top" in top places is apple's ranking, not an editorial pick.
- **the eat seed is a snapshot.** hours and openings change; a spot that closed since the seed was cut will still show until the seed is refreshed.

## license

mit. see [LICENSE](LICENSE).
