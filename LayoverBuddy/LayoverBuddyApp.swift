import SwiftUI
import SwiftData

@main
struct LayoverBuddyApp: App {

    let container: ModelContainer

    init() {
        do {
            container = try ModelContainer(for: Restaurant.self)
        } catch {
            fatalError("Failed to create ModelContainer: \(error)")
        }
        do {
            try SeedLoader.loadSync(into: container.mainContext)
        } catch {
            fatalError("Failed to load restaurant seed: \(error)")
        }
    }

    var body: some Scene {
        WindowGroup {
            ContentView()
        }
        .modelContainer(container)
    }
}
