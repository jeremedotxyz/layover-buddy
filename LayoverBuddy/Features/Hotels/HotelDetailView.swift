import SwiftUI
import MapKit

struct HotelDetailView: View {
    let hotel: Hotel
    let airport: Airport
    @State private var placesService = PlacesService()
    @State private var mapPosition: MapCameraPosition

    init(hotel: Hotel, airport: Airport) {
        self.hotel = hotel
        self.airport = airport
        self._mapPosition = State(initialValue: .region(MKCoordinateRegion(
            center: hotel.coordinate,
            latitudinalMeters: 8000,
            longitudinalMeters: 8000
        )))
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: Spacing.lg) {
                // MARK: - Hotel info
                VStack(alignment: .leading, spacing: Spacing.sm) {
                    Text(hotel.name)
                        .font(.teTitle)
                        .foregroundStyle(Color.tePrimary)
                    if let address = hotel.address {
                        Text(address)
                            .font(.teCallout)
                            .foregroundStyle(Color.teSecondary)
                    }
                    Text("\(hotel.formattedDistance) from \(airport.code)")
                        .font(.teBodyMedium)
                        .foregroundStyle(Color.teAccent)

                    HStack(spacing: Spacing.md) {
                        if let phoneURL = hotel.phoneURL, let phoneNumber = hotel.phoneNumber {
                            Link(destination: phoneURL) {
                                Label(phoneNumber, systemImage: "phone.fill")
                            }
                            .buttonStyle(.bordered)
                        }
                        if let websiteURL = hotel.websiteURL {
                            Link(destination: websiteURL) {
                                Label("website", systemImage: "safari.fill")
                            }
                            .buttonStyle(.bordered)
                        }
                    }
                    .font(.teBody)
                    .tint(.teAccent)
                    .padding(.top, Spacing.xs)
                }
                .padding(.horizontal, Spacing.base)

                // MARK: - Map
                Map(position: $mapPosition) {
                    Marker(airport.code, systemImage: "airplane", coordinate: airport.coordinate)
                        .tint(.blue)
                    Marker(hotel.name, systemImage: "bed.double.fill", coordinate: hotel.coordinate)
                        .tint(Color.teAccent)
                }
                .frame(height: 180)
                .clipShape(RoundedRectangle(cornerRadius: Radius.md))
                .padding(.horizontal, Spacing.base)

                // MARK: - Nearby highlights
                VStack(alignment: .leading, spacing: Spacing.base) {
                    Text("nearby highlights")
                        .font(.teTitle2)
                        .foregroundStyle(Color.tePrimary)
                        .padding(.horizontal, Spacing.base)

                    switch placesService.state {
                    case .idle, .loading:
                        HStack(spacing: Spacing.sm) {
                            ProgressView()
                            Text("finding what's around here...")
                                .font(.teCallout)
                                .foregroundStyle(Color.teSecondary)
                        }
                        .padding(.horizontal, Spacing.base)

                    case .empty:
                        Text("nothing notable came back nearby. the hotel might just be in a quiet patch.")
                            .font(.teCallout)
                            .foregroundStyle(Color.teSecondary)
                            .padding(.horizontal, Spacing.base)

                    case .failed:
                        Text("couldn't load nearby places right now.")
                            .font(.teCallout)
                            .foregroundStyle(Color.teSecondary)
                            .padding(.horizontal, Spacing.base)

                    case .loaded:
                        ForEach(PlaceCategory.allCases) { category in
                            let places = placesService.highlights.places(for: category)
                            if !places.isEmpty {
                                VStack(alignment: .leading, spacing: Spacing.sm) {
                                    Label(category.title, systemImage: category.systemImage)
                                        .font(.teHeadline)
                                        .foregroundStyle(Color.teAccent)
                                        .padding(.horizontal, Spacing.base)
                                    ForEach(places) { place in
                                        VStack(alignment: .leading, spacing: Spacing.xs) {
                                            HStack(alignment: .firstTextBaseline) {
                                                Text(place.name)
                                                    .font(.teBodyMedium)
                                                    .foregroundStyle(Color.tePrimary)
                                                Spacer()
                                                Text(place.formattedDistance)
                                                    .font(.teCaption)
                                                    .foregroundStyle(Color.teSecondary)
                                            }
                                            if let address = place.address {
                                                Text(address)
                                                    .font(.teCaption)
                                                    .foregroundStyle(Color.teSecondary)
                                                    .lineLimit(1)
                                            }
                                        }
                                        .padding(.horizontal, Spacing.base)
                                    }
                                }
                            }
                        }
                    }
                }
            }
            .padding(.vertical, Spacing.base)
        }
        .background(Color.teBackground)
        .navigationTitle(hotel.name)
        .navigationBarTitleDisplayMode(.inline)
        .task {
            await placesService.search(around: hotel)
        }
    }
}
