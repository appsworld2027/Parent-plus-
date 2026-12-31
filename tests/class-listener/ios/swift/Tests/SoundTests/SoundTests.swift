#if canImport(AVFoundation)
import AVFoundation
import XCTest
@testable import ListenerRecorder

/// Apple's own encoder and decoder, on a Mac: is a moment still where it was said after the way through the files?
final class SoundTests: XCTestCase {
  var root: URL!, folder: Folder!
  override func setUpWithError() throws { root = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString); folder = Folder(root: root) }
  override func tearDown() { try? FileManager.default.removeItem(at: root) }
  /// Quiet, with a tone of 0.1 s that begins at each of these seconds.
  private func sound(_ seconds: Int, tones: [Double]) -> [Int16] {
    var s = [Int16](repeating: 0, count: seconds * 16000)
    for t in tones { for i in 0..<1600 { s[Int(t * 16000) + i] = Int16(12000 * sin(Double(i) * 2 * .pi * 1000 / 16000)) } }
    return s
  }
  private func first(_ s: [Int16]) -> Int? { s.firstIndex { abs(Int($0)) > 3000 } }
  private func record(_ s: [Int16], step: Int = 1601) throws -> Recording {
    let r = try Recording(folder.make("c1")); var i = 0; while i < s.count { try r.add(Array(s[i..<min(s.count, i + step)])); i += step }; return r
  }

  func testAToneIsFoundWhereItWasSaidAlsoAcrossFiles() throws {
    let at = [0.5, 4.95, 9.99, 17.3], r = try record(sound(20, tones: at)); try r.finish()
    let p = Journal.read(try folder.make("c1")); XCTAssertEqual(p.count, 5); XCTAssertEqual(try XCTUnwrap(p.last).to, 20, accuracy: 0.2)
    for t in at { let s = try Sound.samples(folder, "c1", from: t - 0.3, to: t + 0.3); XCTAssertEqual(s.count, 9600); XCTAssertEqual(try XCTUnwrap(first(s)), 4800, accuracy: 80, "tone at \(t)") }
  }
  func testThePartsJoinToTheWhole() throws {
    let r = try record(sound(12, tones: [1, 5, 11])); try r.finish()
    let whole = try Sound.samples(folder, "c1", from: 0, to: 12); XCTAssertEqual(whole.count, 192_000)
    let parts = try stride(from: 0.0, to: 12, by: 1.5).flatMap { try Sound.samples(folder, "c1", from: $0, to: $0 + 1.5) }
    XCTAssertEqual(parts.count, whole.count); XCTAssertLessThan(zip(parts, whole).map { abs(Int($0) - Int($1)) }.max()!, 400)
  }
  func testACallIsSilenceThatKeepsTheClockRight() throws {
    let r = try record(sound(3, tones: [1])); try r.silence(16000 * 7); try r.add(sound(3, tones: [1])); try r.finish()
    XCTAssertEqual(r.seconds, 13, accuracy: 0.001); XCTAssertEqual(r.missing, 7, accuracy: 0.001)
    let s = try Sound.samples(folder, "c1", from: 10.7, to: 11.3); XCTAssertEqual(try XCTUnwrap(first(s)), 4800, accuracy: 80)
    let quiet = Journal.read(try folder.make("c1")).filter(\.silenced); XCTAssertEqual(quiet.reduce(0) { $0 + $1.to - $1.from }, 7, accuracy: 0.2)
  }
  func testAfterAKillTheSoundUpToTheKillIsThere() throws {
    _ = try record(sound(12, tones: [11])); try folder.mark("c1"); XCTAssertEqual(try folder.recover(except: nil), ["c1"])
    XCTAssertGreaterThan(try XCTUnwrap(Journal.read(try folder.make("c1")).last).to, 11.7)
    XCTAssertEqual(try XCTUnwrap(first(try Sound.samples(folder, "c1", from: 10.7, to: 11.3))), 4800, accuracy: 80)
  }
  func testAClassThatGoesOnAfterAKillKeepsItsClock() throws {
    _ = try record(sound(7, tones: [2])); try folder.mark("c1"); _ = try folder.recover(except: nil); let before = try XCTUnwrap(Journal.read(try folder.make("c1")).last).to
    let r = try record(sound(4, tones: [3])); XCTAssertEqual(r.seconds, before + 4, accuracy: 0.001); try r.finish()
    for t in [2, before + 3] { XCTAssertEqual(try XCTUnwrap(first(try Sound.samples(folder, "c1", from: t - 0.3, to: t + 0.3))), 4800, accuracy: 80) }
  }
  func testBeyondTheEndIsQuietAndNotAnError() throws {
    let r = try record(sound(2, tones: [1])); try r.finish(); XCTAssertEqual(try Sound.samples(folder, "c1", from: 1.5, to: 4).count, 40_000)
    XCTAssertThrowsError(try Sound.samples(folder, "c1", from: 5, to: 5)); XCTAssertThrowsError(try Sound.samples(folder, "c1", from: -1, to: 5))
  }
  func testAnHourIsAboutFifteenMegabytes() throws {
    var seed: UInt32 = 1; let noise = (0..<960_000).map { _ -> Int16 in seed = seed &* 1_664_525 &+ 1_013_904_223; return Int16(truncatingIfNeeded: Int(seed >> 20)) }
    let r = try record(noise); try r.finish(); let dir = try folder.make("c1")
    let bytes = try Journal.read(dir).reduce(0) { $0 + (try Data(contentsOf: dir.appendingPathComponent($1.file)).count) }
    print("MEASURED: one minute of noise is \(bytes) bytes, an hour \(bytes * 60 / 1_000_000) MB"); XCTAssertLessThan(bytes * 60, 20_000_000)
  }
  func testACutIsAWavThatApplesPlayerOpens() throws {
    let r = try record(sound(8, tones: [4])); try r.finish(); let name = try Sound.cut(folder, "c1", from: 3.5, to: 6)
    let f = try AVAudioFile(forReading: try folder.make("c1").appendingPathComponent(name)); XCTAssertEqual(f.length, 40_000); XCTAssertEqual(f.fileFormat.sampleRate, 16000); XCTAssertEqual(f.fileFormat.channelCount, 1)
  }
}
#endif
