import Foundation
import SwiftData

enum SeedLoadError: Error, CustomStringConvertible {
    case missingResource

    var description: String { "missing bundled seed_restaurants.json" }
}

enum SeedLoader {
    static func loadSync(into modelContext: ModelContext) throws {
        guard let url = Bundle.main.url(forResource: "seed_restaurants", withExtension: "json") else {
            throw SeedLoadError.missingResource
        }
        let data = try Data(contentsOf: url)
        let seeds = try JSONDecoder().decode([SeedRestaurant].self, from: data)

        let descriptor = FetchDescriptor<Restaurant>()
        let count = try modelContext.fetchCount(descriptor)
        if count == 0 {
            for seed in seeds {
                modelContext.insert(seed.makeRestaurant())
            }
            try modelContext.save()
            print("✅ Seeded \(seeds.count) restaurants")
        }

        try backfillImages(seeds: seeds, into: modelContext)
    }

    /// Copies logoURL/photoURLs onto rows seeded before imagery existed,
    /// so those installs pick up photos without deleting the app.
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

/// Flat decode of seed_restaurants.json. `priceRange` is the enum, so an
/// unknown dollar tier fails the load instead of becoming `.moderate`.
private struct SeedRestaurant: Decodable {
    let id: String
    let name: String
    let airportCode: String
    let terminal: String
    let nearGates: [String]
    let cuisine: String
    let cuisineTags: [String]
    let priceRange: PriceRange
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
            priceRange: priceRange,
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
