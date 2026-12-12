import Foundation
import CoreLocation
import MapKit

/// Statute miles. MapKit and CoreLocation report meters.
enum Miles {
    static let meters: CLLocationDistance = 1609.34
}

/// Identity for a MapKit result: name plus coordinates rounded to ~10 meters.
/// Shared by hotel and place search so the two dedupe keys can't drift.
func mapItemKey(name: String, latitude: Double, longitude: Double) -> String {
    let lat = String(format: "%.4f", latitude)
    let lon = String(format: "%.4f", longitude)
    return "\(name.lowercased())|\(lat)|\(lon)"
}

/// A hotel near an airport, as MapKit sees it.
///
/// Deliberately thin: MapKit provides no prices, star ratings, or review
/// scores, so this model has none. Never add a price, rating, or review
/// count field here — a missing field is omitted in the UI, never faked.
struct Hotel: Identifiable, Hashable {
    var id: String { mapItemKey(name: name, latitude: latitude, longitude: longitude) }
    let name: String
    let address: String?
    let phoneNumber: String?
    let websiteURL: URL?
    let latitude: Double
    let longitude: Double
    /// Straight-line distance from the airport center, in miles.
    let distanceMiles: Double

    var coordinate: CLLocationCoordinate2D {
        CLLocationCoordinate2D(latitude: latitude, longitude: longitude)
    }

    /// `tel:` link for the phone number, digits only. Nil when no number.
    var phoneURL: URL? {
        guard let phoneNumber else { return nil }
        let digits = phoneNumber.filter(\.isNumber)
        guard !digits.isEmpty else { return nil }
        return URL(string: "tel:\(digits)")
    }

    var formattedDistance: String {
        String(format: "%.1f mi", distanceMiles)
    }

    init(mapItem: MKMapItem, airport: Airport) {
        self.name = mapItem.name ?? "Unnamed hotel"
        self.address = Self.formattedAddress(from: mapItem.placemark)
        self.phoneNumber = mapItem.phoneNumber
        self.websiteURL = mapItem.url
        self.latitude = mapItem.placemark.coordinate.latitude
        self.longitude = mapItem.placemark.coordinate.longitude

        let hotelLocation = CLLocation(latitude: latitude, longitude: longitude)
        let airportLocation = CLLocation(latitude: airport.latitude, longitude: airport.longitude)
        self.distanceMiles = hotelLocation.distance(from: airportLocation) / Miles.meters
    }

    private static func formattedAddress(from placemark: MKPlacemark) -> String? {
        var parts: [String] = []
        if let thoroughfare = placemark.thoroughfare {
            if let number = placemark.subThoroughfare {
                parts.append("\(number) \(thoroughfare)")
            } else {
                parts.append(thoroughfare)
            }
        }
        var cityState: [String] = []
        if let locality = placemark.locality { cityState.append(locality) }
        if let region = placemark.administrativeArea { cityState.append(region) }
        if !cityState.isEmpty { parts.append(cityState.joined(separator: ", ")) }
        if parts.isEmpty { return placemark.title }
        return parts.joined(separator: ", ")
    }
}
