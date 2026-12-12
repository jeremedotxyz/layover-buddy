import Foundation
import CoreLocation
import MapKit

/// A nearby highlight around a hotel — somewhere worth going, not somewhere
/// to sleep. Same rule as Hotel: no ratings, no review counts. MapKit
/// doesn't provide them, so they don't exist here.
struct Place: Identifiable, Hashable {
    var id: String {
        "\(category.rawValue)|\(mapItemKey(name: name, latitude: latitude, longitude: longitude))"
    }
    let name: String
    let category: PlaceCategory
    let address: String?
    let latitude: Double
    let longitude: Double
    /// Straight-line distance from the hotel, in miles.
    let distanceMiles: Double

    var coordinate: CLLocationCoordinate2D {
        CLLocationCoordinate2D(latitude: latitude, longitude: longitude)
    }

    var formattedDistance: String {
        String(format: "%.1f mi", distanceMiles)
    }

    init(mapItem: MKMapItem, category: PlaceCategory, hotel: Hotel) {
        self.name = mapItem.name ?? "Unnamed place"
        self.category = category
        self.address = mapItem.placemark.title
        self.latitude = mapItem.placemark.coordinate.latitude
        self.longitude = mapItem.placemark.coordinate.longitude

        let placeLocation = CLLocation(latitude: latitude, longitude: longitude)
        let hotelLocation = CLLocation(latitude: hotel.latitude, longitude: hotel.longitude)
        self.distanceMiles = placeLocation.distance(from: hotelLocation) / Miles.meters
    }
}

enum PlaceCategory: String, CaseIterable, Identifiable {
    case attractions
    case foodDrink
    case parks

    var id: String { rawValue }

    var title: String {
        switch self {
        case .attractions: return "things to see"
        case .foodDrink: return "food & drink"
        case .parks: return "parks & viewpoints"
        }
    }

    var systemImage: String {
        switch self {
        case .attractions: return "star.fill"
        case .foodDrink: return "fork.knife"
        case .parks: return "tree.fill"
        }
    }

    /// The natural-language query MapKit gets for this category.
    var searchQuery: String {
        switch self {
        case .attractions: return "tourist attractions"
        case .foodDrink: return "restaurants"
        case .parks: return "parks"
        }
    }
}

/// Places around a hotel, keyed by category so a new `PlaceCategory` case
/// cannot forget its own list.
struct NearbyHighlights {
    private var grouped: [PlaceCategory: [Place]]

    init(grouped: [PlaceCategory: [Place]] = [:]) {
        self.grouped = grouped
    }

    var isEmpty: Bool {
        grouped.values.allSatisfy(\.isEmpty)
    }

    func places(for category: PlaceCategory) -> [Place] {
        grouped[category] ?? []
    }
}
