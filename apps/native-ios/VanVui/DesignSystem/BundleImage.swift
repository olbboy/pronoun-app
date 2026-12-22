import ImageIO
import SwiftUI
import UIKit

/// Pictures shipped in the app's folder resources (`illustrations/`, `parallax/`, `relight/`).
/// They are decoded once, downsampled to the size asked for, and kept in a memory cache.
enum ImageStore {
    private static let cache: NSCache<NSString, UIImage> = {
        let cache = NSCache<NSString, UIImage>()
        cache.totalCostLimit = 96 * 1024 * 1024
        return cache
    }()

    static func url(_ path: String) -> URL? {
        let url = Bundle.main.bundleURL.appending(path: path)
        return FileManager.default.fileExists(atPath: url.path) ? url : nil
    }

    /// - Parameter paperToWhite: turns the picture's own paper transparent. The watercolours are
    ///   opaque files on a slightly cream sheet, which would otherwise show as a box on every surface.
    static func image(_ path: String, maxPixel: Int = 1200, paperToWhite: Bool = false) -> UIImage? {
        let key = "\(path)#\(maxPixel)#\(paperToWhite)" as NSString
        if let cached = cache.object(forKey: key) { return cached }
        guard let url = url(path), let source = CGImageSourceCreateWithURL(url as CFURL, nil) else { return nil }
        let options: [CFString: Any] = [
            kCGImageSourceCreateThumbnailFromImageAlways: true,
            kCGImageSourceCreateThumbnailWithTransform: true,
            kCGImageSourceShouldCacheImmediately: true,
            kCGImageSourceThumbnailMaxPixelSize: maxPixel,
        ]
        guard var cgImage = CGImageSourceCreateThumbnailAtIndex(source, 0, options as CFDictionary) else { return nil }
        if paperToWhite, let whitened = whitenPaper(of: cgImage) { cgImage = whitened }
        let image = UIImage(cgImage: cgImage)
        cache.setObject(image, forKey: key, cost: cgImage.bytesPerRow * cgImage.height)
        return image
    }

    /// Redraws the picture with its paper removed: each channel is divided by the paper colour found
    /// in the corners (paper becomes white), then white is turned into transparency. Over a white
    /// surface the result is identical to the original paint; over a tinted card the card shows through.
    /// Unlike a multiply blend this needs nothing from the views around it.
    /// Returns nil when the corners are not light, even paper (a full-bleed scene), leaving it as is.
    private static func whitenPaper(of image: CGImage) -> CGImage? {
        let width = image.width, height = image.height
        guard width > 8, height > 8 else { return nil }
        let bytesPerRow = width * 4
        var pixels = [UInt8](repeating: 0, count: bytesPerRow * height)
        let space = CGColorSpaceCreateDeviceRGB()
        let info = CGImageAlphaInfo.noneSkipLast.rawValue
        let drawn: Bool = pixels.withUnsafeMutableBytes { buffer in
            guard let context = CGContext(data: buffer.baseAddress, width: width, height: height, bitsPerComponent: 8, bytesPerRow: bytesPerRow, space: space, bitmapInfo: info) else { return false }
            context.draw(image, in: CGRect(x: 0, y: 0, width: width, height: height))
            return true
        }
        guard drawn else { return nil }

        var sums = [Double](repeating: 0, count: 3)
        var lowest = 255.0, highest = 0.0
        var count = 0.0
        for (cornerX, cornerY) in [(2, 2), (width - 5, 2), (2, height - 5), (width - 5, height - 5)] {
            for y in cornerY..<(cornerY + 3) {
                for x in cornerX..<(cornerX + 3) {
                    let offset = y * bytesPerRow + x * 4
                    for channel in 0..<3 {
                        let value = Double(pixels[offset + channel])
                        sums[channel] += value
                        lowest = min(lowest, value)
                        highest = max(highest, value)
                    }
                    count += 1
                }
            }
        }
        let paper = sums.map { $0 / count }
        // Light and even in all four corners.
        guard lowest > 205, highest - lowest < 40 else { return nil }

        // The grain of the paper is a little darker than its average; without the margin it stays as a faint box.
        let tables: [[UInt8]] = paper.map { level in (0...255).map { UInt8(min(255, (Double($0) * 255 / (level * 0.97)).rounded())) } }
        for index in stride(from: 0, to: pixels.count, by: 4) {
            let red = tables[0][Int(pixels[index])]
            let green = tables[1][Int(pixels[index + 1])]
            let blue = tables[2][Int(pixels[index + 2])]
            // White to transparency, stored premultiplied: colour = paint × alpha + white × (1 − alpha).
            let alpha = 255 - min(red, green, blue)
            let white = 255 - alpha
            pixels[index] = red - white
            pixels[index + 1] = green - white
            pixels[index + 2] = blue - white
            pixels[index + 3] = alpha
        }
        let premultiplied = CGImageAlphaInfo.premultipliedLast.rawValue

        // Trim the empty paper around the paint, so a picture fills the frame it is given
        // instead of sitting small in the middle of its own margin.
        var minX = width, minY = height, maxX = -1, maxY = -1
        for y in 0..<height {
            let row = y * bytesPerRow
            for x in 0..<width where pixels[row + x * 4 + 3] > 20 {
                if x < minX { minX = x }
                if x > maxX { maxX = x }
                if y < minY { minY = y }
                if y > maxY { maxY = y }
            }
        }
        var crop = CGRect(x: 0, y: 0, width: width, height: height)
        if maxX > minX, maxY > minY {
            let margin = max(width, height) / 40
            crop = CGRect(x: minX - margin, y: minY - margin, width: maxX - minX + 1 + margin * 2, height: maxY - minY + 1 + margin * 2)
                .intersection(crop)
        }
        return pixels.withUnsafeMutableBytes { buffer in
            CGContext(data: buffer.baseAddress, width: width, height: height, bitsPerComponent: 8, bytesPerRow: bytesPerRow, space: space, bitmapInfo: premultiplied)?.makeImage()?.cropping(to: crop)
        }
    }
}

/// An illustration by its key in the phonics engine (`ca`, `mascot-ga-nang`, …).
struct Illustration: View {
    let key: String?
    var maxPixel = 900
    /// The pictures are watercolours on paper with no transparency. This removes the paper so the
    /// paint sits on the app's own surface instead of showing as a box.
    var meltsIntoPaper = true
    /// Width of the soft fade at the picture's edge, which hides the last trace of its paper.
    var feather: CGFloat = 6

    var body: some View {
        if let key, let image = ImageStore.image("illustrations/\(key).webp", maxPixel: maxPixel, paperToWhite: meltsIntoPaper) {
            // A picture whose paper was removed has real transparency and needs no fade at its edge.
            let paperRemoved = image.cgImage?.alphaInfo == .premultipliedLast
            Image(uiImage: image)
                .resizable()
                .aspectRatio(contentMode: .fit)
                .mask {
                    if meltsIntoPaper && !paperRemoved {
                        Rectangle().padding(feather * 1.5).blur(radius: feather)
                    } else {
                        Rectangle()
                    }
                }
                .accessibilityHidden(true)
        } else {
            RoundedRectangle(cornerRadius: Metrics.radius, style: .continuous)
                .fill(Palette.muted)
                .overlay(Image(systemName: "photo").font(.title).foregroundStyle(Palette.mutedForeground))
                .accessibilityHidden(true)
        }
    }
}
