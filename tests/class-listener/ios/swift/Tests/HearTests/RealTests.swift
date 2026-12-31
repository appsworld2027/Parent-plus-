#if canImport(Speech)
import AVFoundation
import XCTest
@testable import ListenerHear
@testable import ListenerRecorder

/// A computer voice through the whole way: encoder, files, decoder, engine. Only on a Mac.
private enum Spoken {
  static let text = "Good morning everyone. Today we practise the forward roll. [[slnc 1500]] Kabir, keep your chin down. [[slnc 1500]] Very good jumping, now drink some water."
  static func folder() throws -> (Folder, Double) {
    let root = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString).appendingPathComponent("classes"), f = Folder(root: root), dir = try f.make("c1"), wav = dir.appendingPathComponent("say.wav")
    let p = Process(); p.executableURL = URL(fileURLWithPath: "/usr/bin/say"); p.arguments = ["-o", wav.path, "--data-format=LEI16@16000", text]; try p.run(); p.waitUntilExit()
    let file = try AVAudioFile(forReading: wav, commonFormat: .pcmFormatInt16, interleaved: true), b = AVAudioPCMBuffer(pcmFormat: file.processingFormat, frameCapacity: AVAudioFrameCount(file.length))!; try file.read(into: b)
    let r = try Recording(dir); try r.add(Array(UnsafeBufferPointer(start: b.int16ChannelData![0], count: Int(b.frameLength)))); try r.finish(); return (f, r.seconds)
  }
  static func follow(_ f: Folder, _ e: PhoneEngine, _ end: Double, _ language: String) -> Follow {
    Follow(folder: f, classId: "c1", id: "shruti", engine: e, language: language, names: ["Kabir", "Meera"], wait: 0.1, samples: { try Sound.samples(f, "c1", from: $0, to: $1) }, there: { end }, running: { false }, awake: { true }, found: { _, _ in })
  }
}

final class ShrutiTests: XCTestCase {
  func testShrutiWritesDownAComputerVoiceWithTimes() async throws {
    guard let path = ProcessInfo.processInfo.environment["LISTENER_MODEL"], FileManager.default.fileExists(atPath: path) else { return XCTFail("no model: scripts/listener/ios-fetch.sh first") }
    let (f, end) = try Spoken.folder(), engine = try XCTUnwrap(Shruti(URL(fileURLWithPath: path)), Shruti.why ?? "")
    let t = await Spoken.follow(f, engine, end, "en").stretch(0, end), words = t.utterances.flatMap(\.words)
    print("MEASURED: Shruti, computer voice, \(String(format: "%.1f", end)) s in \(t.ms) ms: \(words.map(\.text).joined(separator: " "))")
    XCTAssertEqual(t.gaps, []); let said = words.map { $0.text.lowercased() }.joined(separator: " ")
    for w in ["forward", "roll", "chin", "jumping", "water"] { XCTAssertTrue(said.contains(w), "\(w) not in: \(said)") }
    XCTAssertGreaterThan(t.utterances.count, 2, "parted at the pauses"); for (a, b) in zip(words, words.dropFirst()) { XCTAssertLessThanOrEqual(a.from, b.from + 0.01) }
    XCTAssertLessThanOrEqual(words.last?.to ?? 99, end + 0.3)
  }
}

final class AppleProbe: XCTestCase {
  func testWhatAppleHasOnThisMac() async throws {
    guard ProcessInfo.processInfo.environment["LISTENER_PROBE"] != nil else { return }
    for tool in [Apple.Tool.speech, .dictation] {
      let a = Apple(tool), l = await a.lists(), wanted = Languages.wanted(l.supported)
      print("MEASURED: this Mac, not an iPhone. \(tool.rawValue): Hindi \(Languages.pick("hi", l.supported) ?? "no"). Wanted: \(wanted). To download: \(await a.missing()). There: \(l.installed). All: \(l.supported.joined(separator: " "))")
      do { try await a.download { _ in }; print("MEASURED: \(tool.rawValue) downloaded, still missing: \(await a.missing())") } catch { print("MEASURED: \(tool.rawValue) not downloaded: \(error.localizedDescription)") }
      let (f, end) = try Spoken.folder(), t = await Spoken.follow(f, a, end, "en").stretch(0, end)
      print("MEASURED: \(t.runsAs), \(String(format: "%.1f", end)) s in \(t.ms) ms, \(t.gaps.map(\.why)): \(t.utterances.map { "[\(String(format: "%.1f", $0.from))] " + $0.words.map(\.text).joined(separator: " ") }.joined(separator: " "))")
    }
  }
}
#endif
