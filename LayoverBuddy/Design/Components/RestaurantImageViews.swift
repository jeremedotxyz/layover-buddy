import SwiftUI

/// Loads images bundled under LayoverBuddy/Resources/RestaurantImages.
/// Seed JSON stores bundled filenames (e.g. "shake-shack-logo.png"), never
/// remote URLs — the app stays offline and immune to hotlink rot.
enum BundledRestaurantImage {
    static func uiImage(named filename: String) -> UIImage? {
        let stem = (filename as NSString).deletingPathExtension
        let ext = (filename as NSString).pathExtension
        // Folder reference preserves the subdirectory in the bundle.
        if let url = Bundle.main.url(forResource: stem, withExtension: ext,
                                     subdirectory: "RestaurantImages"),
           let image = UIImage(contentsOfFile: url.path) {
            return image
        }
        // Fallback: flattened group layout (no subdirectory).
        if let url = Bundle.main.url(forResource: stem, withExtension: ext),
           let image = UIImage(contentsOfFile: url.path) {
            return image
        }
        return nil
    }
}

/// Hero for the restaurant detail sheet: an actual photo when bundled,
/// otherwise the restaurant's logo on a white tile, otherwise the
/// generated cuisine hero tile. Never blank — every restaurant shows
/// something above its title.
struct RestaurantDetailHero: View {
    let restaurant: Restaurant
    var height: CGFloat = 240

    var body: some View {
        if let photoFile = restaurant.photoURLs.first,
           let uiImage = BundledRestaurantImage.uiImage(named: photoFile) {
            Image(uiImage: uiImage)
                .resizable()
                .scaledToFill()
                .frame(maxWidth: .infinity)
                .frame(height: height)
                .clipped()
        } else if let logoFile = restaurant.logoURL,
                  let uiImage = BundledRestaurantImage.uiImage(named: logoFile) {
            Image(uiImage: uiImage)
                .resizable()
                .scaledToFit()
                .padding(32)
                .frame(maxWidth: .infinity)
                .frame(height: height)
                .background(.white)
        } else {
            CuisineHeroTile(cuisine: restaurant.cuisine, height: height)
        }
    }
}

/// Thumbnail for a restaurant card: the restaurant's actual logo when bundled,
/// otherwise the generated cuisine gradient tile. Never blank.
struct RestaurantLogoThumbnail: View {
    let restaurant: Restaurant
    var size: CGFloat = 84

    var body: some View {
        if let logoFile = restaurant.logoURL,
           let uiImage = BundledRestaurantImage.uiImage(named: logoFile) {
            Image(uiImage: uiImage)
                .resizable()
                .scaledToFit()
                .padding(8)
                .frame(width: size, height: size)
                .background(.white)
                .clipShape(RoundedRectangle(cornerRadius: Radius.md))
        } else {
            CuisineThumbnail(cuisine: restaurant.cuisine, size: size)
        }
    }
}

/// Hero for the featured (Editor's Pick) card: an actual photo of the
/// restaurant when bundled, otherwise the generated cuisine hero tile.
struct RestaurantPhotoHero: View {
    let restaurant: Restaurant
    var height: CGFloat = 220

    var body: some View {
        if let photoFile = restaurant.photoURLs.first,
           let uiImage = BundledRestaurantImage.uiImage(named: photoFile) {
            Image(uiImage: uiImage)
                .resizable()
                .scaledToFill()
                .frame(maxWidth: .infinity)
                .frame(height: height)
                .clipped()
        } else {
            CuisineHeroTile(cuisine: restaurant.cuisine, height: height)
        }
    }
}
