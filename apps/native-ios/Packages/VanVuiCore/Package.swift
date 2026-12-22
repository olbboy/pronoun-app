// swift-tools-version: 6.0
import PackageDescription

/// Pure logic of the native app: the SGK phonics engine, progress, tracing and audio lookup.
/// It has no UI, so `swift test` runs it on macOS without a simulator.
let package = Package(
    name: "VanVuiCore",
    platforms: [.iOS(.v18), .macOS(.v15)],
    products: [.library(name: "VanVuiCore", targets: ["VanVuiCore"])],
    targets: [
        .target(name: "VanVuiCore", resources: [.copy("Resources/phonics-engine.js")]),
        .testTarget(name: "VanVuiCoreTests", dependencies: ["VanVuiCore"]),
    ]
)
