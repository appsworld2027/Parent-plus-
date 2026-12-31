// swift-tools-version: 6.2
// Only for the tests. scripts/listener/ios-tests.sh copies the two Core folders of the app beside this file as Sources/ and runs them, on a Mac with Apple's own sound and speech tools, on Linux without.
import Foundation
import PackageDescription

let engine = FileManager.default.fileExists(atPath: Context.packageDirectory + "/Cactus.xcframework")
let package = Package(
  name: "ClassListener", platforms: [.macOS("26.0")],
  targets: [
    .target(name: "ListenerRecorder", swiftSettings: [.swiftLanguageMode(.v5)]),
    .target(name: "ListenerHear", dependencies: ["ListenerRecorder"] + (engine ? ["Cactus"] : []), swiftSettings: [.swiftLanguageMode(.v5)], linkerSettings: engine ? [.linkedLibrary("c++")] : []),
    .testTarget(name: "SoundTests", dependencies: ["ListenerRecorder"], swiftSettings: [.swiftLanguageMode(.v5)]),
    .testTarget(name: "HearTests", dependencies: ["ListenerHear", "ListenerRecorder"], swiftSettings: [.swiftLanguageMode(.v5)]),
  ] + (engine ? [.binaryTarget(name: "Cactus", path: "Cactus.xcframework")] : [])
)
