import Foundation
import SwiftData

actor SeedLoader {
    static func loadIfNeeded(into modelContext: ModelContext) async throws {
        try loadSync(into: modelContext)
    }

    static func loadSync(into modelContext: ModelContext) throws {
        guard let url = Bundle.main.url(forResource: "seed_restaurants", withExtension: "json") else {
            print("⚠️ seed_restaurants.json not found in bundle")
            return
        }
        let data = try Data(contentsOf: url)
        let seeds = try JSONDecoder().decode([SeedRestaurant].self, from: data)

        // Seed only when the store is empty.
        let descriptor = FetchDescriptor<Restaurant>()
        let count = (try? modelContext.fetchCount(descriptor)) ?? 0
        if count == 0 {
            for seed in seeds {
                modelContext.insert(seed.makeRestaurant())
            }
            try modelContext.save()
            print("✅ Seeded \(seeds.count) restaurants")
        }

        // Backfill imagery on every launch: installs seeded before logos/photos
        // existed get them without the user deleting the app. Only writes when
        // a value actually differs, so this is a no-op once caught up.
        try backfillImages(seeds: seeds, into: modelContext)
    }

    /// Updates logoURL/photoURLs on existing rows from the seed file.
    /// Runs on every launch; cheap no-op when everything already matches.
    private static func backfillImages(seeds: [SeedRestaurant], into modelContext: ModelContext) throws {
        let descriptor = FetchDescriptor<Restaurant>()
        let existing = try modelContext.fetch(descriptor)
        guard !existing.isEmpty else { return }
        let byID = Dictionary(uniqueKeysWithValues: existing.map { ($0.id, $0) })

        var changed = 0
        for seed in seeds {
            guard let restaurant = byID[seed.id] else { continue }
            let newLogo = seed.logoURL
            let newPhotos = seed.photoURLs ?? []
            if restaurant.logoURL != newLogo || restaurant.photoURLs != newPhotos {
                restaurant.logoURL = newLogo
                restaurant.photoURLs = newPhotos
                changed += 1
            }
        }
        if changed > 0 {
            try modelContext.save()
            print("✅ Backfilled images for \(changed) restaurants")
        }
    }
}

// Decodable mirror (flat, matches JSON)
private struct SeedRestaurant: Decodable {
    let id: String
    let name: String
    let airportCode: String
    let terminal: String
    let nearGates: [String]
    let cuisine: String
    let cuisineTags: [String]
    let priceRange: Int
    let rating: Double
    let reviewCount: Int
    let walkMinutesFromSecurity: Int?
    let latitude: Double
    let longitude: Double
    let logoURL: String?
    let photoURLs: [String]?
    let openingHours: [DayHours]
    let isMobileOrder: Bool
    let isLocalFavorite: Bool
    let isCelebrityChef: Bool
    let isQuickBite: Bool
    let editorialNote: String?
    let chefName: String?

    func makeRestaurant() -> Restaurant {
        Restaurant(
            id: id,
            name: name,
            airportCode: airportCode,
            terminal: terminal,
            nearGates: nearGates,
            cuisine: cuisine,
            cuisineTags: cuisineTags,
            priceRange: PriceRange(rawValue: priceRange) ?? .moderate,
            rating: rating,
            reviewCount: reviewCount,
            walkMinutesFromSecurity: walkMinutesFromSecurity,
            latitude: latitude,
            longitude: longitude,
            logoURL: logoURL,
            photoURLs: photoURLs ?? [],
            openingHours: openingHours,
            isMobileOrder: isMobileOrder,
            isLocalFavorite: isLocalFavorite,
            isCelebrityChef: isCelebrityChef,
            isQuickBite: isQuickBite,
            editorialNote: editorialNote,
            chefName: chefName
        )
    }
}
