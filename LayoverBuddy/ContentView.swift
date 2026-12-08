import SwiftUI

/// One airport, shared by every tab. Pick it once — Eat, Stay, Map, and
/// My Flight all follow it.
struct ContentView: View {
    @State private var selectedAirport: Airport? = Airport.find("ATL")
    @State private var showAirportPicker = false

    var body: some View {
        TabView {
            DiscoverView(selectedAirport: $selectedAirport)
                .tabItem {
                    Label("Eat", systemImage: "fork.knife")
                }

            NavigationStack {
                if let airport = selectedAirport {
                    HotelListView(airport: airport)
                        .navigationTitle("stay")
                        .navigationBarTitleDisplayMode(.inline)
                        .toolbar {
                            ToolbarItem(placement: .topBarTrailing) {
                                Button {
                                    showAirportPicker = true
                                } label: {
                                    Label("Change airport", systemImage: "airplane")
                                }
                            }
                        }
                } else {
                    VStack(spacing: Spacing.md) {
                        Text("pick an airport")
                            .font(.teTitle2)
                            .foregroundStyle(Color.tePrimary)
                        Button("Choose airport") { showAirportPicker = true }
                            .buttonStyle(.borderedProminent)
                            .tint(.teAccent)
                    }
                    .navigationTitle("stay")
                    .navigationBarTitleDisplayMode(.inline)
                }
            }
            .sheet(isPresented: $showAirportPicker) {
                AirportPickerView(selectedAirport: $selectedAirport)
            }
            .tabItem {
                Label("Stay", systemImage: "bed.double.fill")
            }

            AirportMapView(selectedAirport: $selectedAirport)
                .tabItem {
                    Label("Map", systemImage: "map")
                }

            MyFlightView(selectedAirport: $selectedAirport)
                .tabItem {
                    Label("My Flight", systemImage: "airplane")
                }

            FavoritesView()
                .tabItem {
                    Label("Favorites", systemImage: "heart.fill")
                }
        }
        .tint(.teAccent)
    }
}
