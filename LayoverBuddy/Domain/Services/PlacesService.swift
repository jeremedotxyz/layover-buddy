import Foundation
import MapKit

/// Finds the top places to go around a hotel, grouped by category.
///
/// One MapKit search per `PlaceCategory`, in parallel, so a new case is
/// searched automatically. Results keep MapKit's relevance order within
/// each category — that ordering is the "top" in "top places". No ratings
/// or review counts anywhere: MapKit doesn't provide them.
@MainActor
@Observable
final class PlacesService {
    /// Tunable: places must be within this many miles of the hotel.
    static let searchRadiusMiles = 3.0

    /// Cap per category. Fewer, better picks beat a long tail.
    static let maxResultsPerCategory = 5

    enum State: Equatable {
        case idle
        case loading
        case loaded
        case empty
        case failed(String)
    }

    var highlights = NearbyHighlights()
    var state: State = .idle

    func search(around hotel: Hotel) async {
        state = .loading
        highlights = NearbyHighlights()

        let outcome = await searchAllCategories(around: hotel)
        highlights = NearbyHighlights(grouped: outcome.places)
        if highlights.isEmpty, let message = outcome.failure {
            state = .failed(message)
        } else {
            state = highlights.isEmpty ? .empty : .loaded
        }
    }

    /// Successful categories are kept. When nothing came back and at least
    /// one category threw, the search fails — a MapKit error used to look
    /// like "nothing nearby".
    private func searchAllCategories(around hotel: Hotel) async -> (places: [PlaceCategory: [Place]], failure: String?) {
        await withTaskGroup(of: (PlaceCategory, [Place]?, String?).self) { group in
            for category in PlaceCategory.allCases {
                group.addTask { @MainActor in
                    do {
                        return (category, try await self.fetchCategory(category, around: hotel), nil)
                    } catch {
                        return (category, nil, error.localizedDescription)
                    }
                }
            }
            var places: [PlaceCategory: [Place]] = [:]
            var failure: String?
            for await (category, found, message) in group {
                if let found {
                    places[category] = found
                } else if failure == nil {
                    failure = message
                }
            }
            return (places, failure)
        }
    }

    private func fetchCategory(_ category: PlaceCategory, around hotel: Hotel) async throws -> [Place] {
        let meters = Self.searchRadiusMiles * Miles.meters
        let region = MKCoordinateRegion(
            center: hotel.coordinate,
            latitudinalMeters: meters * 2,
            longitudinalMeters: meters * 2
        )

        let request = MKLocalSearch.Request()
        request.naturalLanguageQuery = category.searchQuery
        request.region = region
        request.resultTypes = .pointOfInterest

        let response = try await MKLocalSearch(request: request).start()
        var found: [Place] = []
        var seen = Set<String>()
        for item in response.mapItems {
            let place = Place(mapItem: item, category: category, hotel: hotel)
            guard place.distanceMiles <= Self.searchRadiusMiles else { continue }
            let key = mapItemKey(name: place.name, latitude: place.latitude, longitude: place.longitude)
            guard seen.insert(key).inserted else { continue }
            found.append(place)
            if found.count >= Self.maxResultsPerCategory { break }
        }
        return found
    }
}
