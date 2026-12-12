import SwiftUI

struct HotelListView: View {
    let airport: Airport
    @State private var service = HotelSearchService()

    var body: some View {
        Group {
            switch service.state {
            case .idle, .loading:
                VStack(spacing: Spacing.md) {
                    ProgressView()
                    Text("looking for hotels near \(airport.code)...")
                        .font(.teBody)
                        .foregroundStyle(Color.teSecondary)
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity)

            case .loaded:
                List(service.hotels) { hotel in
                    NavigationLink {
                        HotelDetailView(hotel: hotel, airport: airport)
                    } label: {
                        HotelRow(hotel: hotel, airport: airport)
                    }
                    .listRowBackground(Color.teSurface)
                }
                .listStyle(.plain)
                .scrollContentBackground(.hidden)
                .background(Color.teBackground)

            case .empty:
                ContentUnavailableView(
                    "no hotels within \(Int(HotelSearchService.searchRadiusMiles)) miles",
                    systemImage: "bed.double",
                    description: Text("nothing came back for \(airport.code). try another airport — some of them are just far from everything.")
                )

            case .failed(let message):
                ContentUnavailableView(
                    "couldn't search right now",
                    systemImage: "wifi.exclamationmark",
                    description: Text(message)
                )
            }
        }
        .toolbar {
            if case .loaded = service.state, !service.hotels.isEmpty {
                ToolbarItem(placement: .topBarTrailing) {
                    NavigationLink {
                        HotelMapView(airport: airport, hotels: service.hotels)
                    } label: {
                        Label("Map", systemImage: "map")
                    }
                }
            }
        }
        .task(id: airport.code) {
            await service.search(around: airport)
        }
    }
}

private struct HotelRow: View {
    let hotel: Hotel
    let airport: Airport

    var body: some View {
        VStack(alignment: .leading, spacing: Spacing.xs) {
            HStack(alignment: .firstTextBaseline) {
                Text(hotel.name)
                    .font(.teHeadline)
                    .foregroundStyle(Color.tePrimary)
                Spacer()
                Text(hotel.formattedDistance)
                    .font(.teBodyMedium)
                    .foregroundStyle(Color.teAccent)
            }
            if let address = hotel.address {
                Text(address)
                    .font(.teCallout)
                    .foregroundStyle(Color.teSecondary)
                    .lineLimit(1)
            }
            HStack(spacing: Spacing.base) {
                if let phoneURL = hotel.phoneURL, let phoneNumber = hotel.phoneNumber {
                    Link(phoneNumber, destination: phoneURL)
                        .font(.teBody)
                }
                if let websiteURL = hotel.websiteURL {
                    Link("website", destination: websiteURL)
                        .font(.teBody)
                }
            }
        }
        .padding(.vertical, Spacing.xs)
    }
}
