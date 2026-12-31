import XCTest
@testable import ListenerHear
@testable import ListenerRecorder

private func tone(_ seconds: Double, _ size: Double = 6000) -> [Int16] { (0..<Int(seconds * 16000)).map { Int16(size * sin(Double($0) / 5)) } }
private func quiet(_ seconds: Double) -> [Int16] { (0..<Int(seconds * 16000)).map { Int16($0 % 7) } }

/// The words of a text, small letters, without points and commas.
func spoken(_ text: String) -> [String] { text.lowercased().split { !($0.isLetter || $0.isNumber || $0 == "'") }.map(String.init) }
/// Words put in, left out or changed: the fewest that make one text of the other.
func wrongWords(_ a: [String], _ b: [String]) -> Int {
  var row = Array(0...b.count)
  for (i, x) in a.enumerated() { var next = [i + 1]; for (j, y) in b.enumerated() { next.append(min(row[j] + (x == y ? 0 : 1), row[j + 1] + 1, next[j] + 1)) }; row = next }
  return row[b.count]
}
final class CountTests: XCTestCase {
  func testWrongWordsAreCountedOneByOne() {
    let said = spoken("Good morning everyone. Today we practise the forward roll. Kabir, keep your chin down. Very good jumping, now drink some water."); XCTAssertEqual(said.count, 21)
    XCTAssertEqual(wrongWords(said, said), 0); XCTAssertEqual(wrongWords([], said), 21); XCTAssertEqual(wrongWords(said, []), 21)
    let heard = "good morning everyone to day we practised the forward role kabir keep your chin down very good jumping now drink some water" // Mac run 52917810277
    XCTAssertEqual(wrongWords(spoken(heard), said), 4)
  }
}

/// Where the sound is cut for an engine that hears one stretch at a time.
final class StretchTests: XCTestCase {
  private func all(_ s: [Int16], step: Int = 80_000) -> [(from: Double, to: Double)] {
    var cut = Stretches(), out: [(Double, Double)] = [], i = 0
    while i < s.count { cut.add(Array(s[i..<min(i + step, s.count)])); i += step; while let x = cut.next(over: i >= s.count) { out.append((Double(x.from) / 16000, Double(x.from + x.samples.count) / 16000)) } }
    return out
  }
  func testSilenceIsSkipped() { XCTAssertEqual(all(quiet(60)).count, 0) }
  func testAShortSentenceIsClosedAtItsPause() {
    let r = all(quiet(3) + tone(2) + quiet(20)); XCTAssertEqual(r.count, 1)
    XCTAssertEqual(r[0].from, 2.7, accuracy: 0.1); XCTAssertEqual(r[0].to, 5.3, accuracy: 0.1)
  }
  func testNothingIsLongerThanThirtySecondsAndNothingIsLost() {
    let r = all(tone(95)); XCTAssertEqual(r.first?.from ?? 9, 0, accuracy: 0.01); XCTAssertEqual(r.last?.to ?? 0, 95, accuracy: 0.05)
    for x in r { XCTAssertLessThanOrEqual(x.to - x.from, 30) }; for (a, b) in zip(r, r.dropFirst()) { XCTAssertEqual(a.to, b.from, accuracy: 0.0001) }
  }
  func testSentencesCloseTogetherStayTogetherAndAreCutAtAPause() {
    let r = all((0..<8).flatMap { _ in tone(3) + quiet(0.8) }); XCTAssertGreaterThan(r.count, 1)
    for x in r.dropLast() { let end = x.to.truncatingRemainder(dividingBy: 3.8); XCTAssertTrue(end > 2.99 || end < 0.01, "cut in a word at \(x.to)") }
  }
  func testSpeechOverSteadyNoiseIsHeard() {
    let noise = tone(40, 200), r = all(Array(noise[0..<160_000]) + tone(3) + Array(noise[0..<160_000])); XCTAssertTrue(r.contains { $0.from < 10.1 && $0.to > 12.9 })
  }
  func testTheEndIsHeardWithoutAPause() { XCTAssertEqual(all(quiet(1) + tone(2)).count, 1) }
}

final class WordTests: XCTestCase {
  func testWordsAreParted_atAPauseOnly() {
    let w = [Word("good", 1, 1.4, 0.9), Word("jump", 1.5, 2, 0.4), Word("Meera", 3, 3.4, nil)], u = Words.parted(w)
    XCTAssertEqual(u.map { $0.map(\.text) }, [["good", "jump"], ["Meera"]]); XCTAssertEqual(w.map(\.doubtful), [false, true, false])
  }
  func testTheMakersAnswerIsRead() throws {
    let w = try Words.cactus(#"{"words":[{"word":"शाबाश","start":0.5,"end":1.0,"probability":0.97},{"word":" ","start":1,"end":1,"probability":1}]}"#, after: 10)
    XCTAssertEqual(w, [Word("शाबाश", 10.5, 11, 0.97)]); XCTAssertEqual(try Words.cactus(#"{"words":[]}"#, after: 0), []); XCTAssertThrowsError(try Words.cactus("{", after: 0))
  }
  func testTheShapeIsThatOfTheContract() throws {
    let u = Utterance(id: "u1", from: 1, to: 2, words: [Word("a", 1, 2, nil)]), o = u.json
    XCTAssertEqual(Set(o.keys), ["id", "from", "to", "words", "voice"]); XCTAssertTrue(o["voice"] is NSNull)
    let w = try XCTUnwrap((o["words"] as? [[String: Any]])?.first); XCTAssertEqual(Set(w.keys), ["text", "from", "to", "score", "doubtful"]); XCTAssertTrue(w["score"] is NSNull)
    XCTAssertEqual(try Utterance(json: u.json), u)
  }
}

final class LanguageTests: XCTestCase {
  func testHindiIsTakenOnlyWhenItStandsInTheList() {
    XCTAssertNil(Languages.pick("hi", ["en-US", "en-IN"])); XCTAssertEqual(Languages.pick("hi", ["en-US", "hi-IN"]), "hi-IN")
    XCTAssertEqual(Languages.pick("en", ["en-US", "hi-IN", "en-IN"]), "en-IN"); XCTAssertEqual(Languages.pick("en", ["fr-FR", "en-AU"]), "en-AU")
    XCTAssertEqual(Languages.pick("auto", ["en-US", "hi-IN"]), "hi-IN"); XCTAssertEqual(Languages.pick("hinglish", ["en-US"]), "en-US"); XCTAssertEqual(Languages.pick("hinglish", ["hi-IN", "hi-Latn-IN"]), "hi-Latn-IN")
    XCTAssertNil(Languages.pick("auto", ["fr-FR"]))
  }
  func testEveryLanguageAClassCanHaveIsDownloadedAndNoOther() {
    XCTAssertEqual(Languages.wanted(["de-DE", "en-IN", "en-US", "hi-IN"]), ["hi-IN", "en-IN"]); XCTAssertEqual(Languages.wanted(["en-US", "hi-IN", "hi-Latn-IN"]), ["hi-IN", "en-US", "hi-Latn-IN"])
    XCTAssertEqual(Languages.wanted(["en-US"]), ["en-US"]); XCTAssertEqual(Languages.wanted(["fr-FR"]), [])
  }
}

/// `Ability` of the contract: what an engine can do here, as the screen gets it.
final class AbilityTests: XCTestCase {
  private let keys: Set<String> = ["id", "ready", "why", "runsAs", "stays", "cost", "languages"]
  func testBeforeTheDownloadItIsNotReadyAndSaysSo() {
    let o = Ability.apple("apple-speech", "SpeechTranscriber", supported: ["en-US", "hi-IN"], missing: ["hi-IN"]).json
    XCTAssertEqual(Set(o.keys), keys.union(["needs"])); XCTAssertEqual(o["needs"] as? String, "download"); XCTAssertEqual(o["ready"] as? Bool, false); XCTAssertFalse((o["why"] as? String ?? "").isEmpty)
  }
  func testAfterItItIsReadyAndNeedsNothing() {
    let o = Ability.apple("apple-dictation", "DictationTranscriber", supported: ["en-US", "hi-IN"], missing: []).json
    XCTAssertEqual(Set(o.keys), keys, "`needs` is left out, not null"); XCTAssertEqual(o["ready"] as? Bool, true); XCTAssertTrue(o["why"] is NSNull); XCTAssertEqual(o["stays"] as? String, "phone"); XCTAssertEqual(o["cost"] as? String, "free")
  }
  func testHindiIsToldInTheLanguagesAndNeverInRunsAs() {
    for list in [["en-US", "hi-IN"], ["en-US"]] {
      let o = Ability.apple("apple-speech", "SpeechTranscriber", supported: list, missing: list).json
      XCTAssertEqual(o["languages"] as? [String], list); XCTAssertEqual(o["runsAs"] as? String, "Apple SpeechTranscriber")
    }
  }
  func testWithoutTheToolOrWithoutOurLanguagesThereIsNothingToDownload() {
    for list in [[], ["fr-FR"]] { let o = Ability.apple("apple-speech", "SpeechTranscriber", supported: list, missing: []).json; XCTAssertEqual(o["ready"] as? Bool, false); XCTAssertNil(o["needs"]); XCTAssertFalse((o["why"] as? String ?? "").isEmpty); XCTAssertEqual(o["languages"] as? [String], list) }
  }
}

/// An engine of our own that hears one word a second and fails when told to.
private final class Fake: PhoneEngine {
  var failAt: [Double] = [], error: Error = SoundError("X", "broken"), starts: [Double] = [], names: [String] = []
  /// Happens when the sound is heard and its words are not told yet.
  var midway: ((Double) -> Void)?
  func name(_ language: String) async throws -> String { "fake 1" }
  func hear(_ source: Source, language: String, names: [String], found: @escaping (Heard) -> Void) async throws {
    starts.append(source.from); self.names = names; var at = source.from
    while let s = await source.next() {
      let end = at + Double(s.count) / 16000
      if let i = failAt.firstIndex(where: { $0 >= at && $0 < end }) { failAt.remove(at: i); throw error }
      midway?(at); found(Heard(words: [Word("w\(Int(at))", at, at + 0.5, 1)], to: end, final: false)); found(Heard(words: [Word("w\(Int(at))", at, at + 0.5, 1)], to: end, final: true)); at = end
    }
  }
}

final class FollowTests: XCTestCase {
  var root: URL!, folder: Folder!; private let engine = Fake()
  private var there = 0.0, running = false, awake = true, finals: [String] = [], open = 0
  override func setUpWithError() throws { root = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString).appendingPathComponent("classes"); folder = Folder(root: root); _ = try folder.make("c1") }
  override func tearDown() { try? FileManager.default.removeItem(at: root.deletingLastPathComponent()) }
  /// Seconds of the recording that cannot be read.
  private var broken: [Range<Double>] = []
  private func follow() -> Follow {
    Follow(folder: folder, classId: "c1", id: "shruti", engine: engine, language: "auto", names: ["Meera"], wait: 0.01,
      samples: { [self] a, b in if broken.contains(where: { $0.lowerBound < b && a < $0.upperBound }) { throw SoundError("BAD", "broken file") }; return [Int16](repeating: 0, count: Int(((b - a) * 16000).rounded())) }, there: { [self] in there }, running: { [self] in running }, awake: { [self] in awake },
      found: { [self] u, final in if final { finals.append(u.words[0].text) } else { open += 1 } })
  }
  private func texts(_ t: Transcript) -> [String] { t.utterances.flatMap { $0.words.map(\.text) } }

  func testAStretchIsHeardAndNotKept() async throws {
    there = 60; let t = await follow().stretch(10, 22)
    XCTAssertEqual(texts(t), ["w10", "w15", "w20"]); XCTAssertEqual([t.from, t.to], [10, 22]); XCTAssertEqual(t.runsAs, "fake 1"); XCTAssertEqual(t.gaps, []); XCTAssertEqual(engine.names, ["Meera"])
    XCTAssertNil(try Store(folder, "c1", "shruti").transcript(), "only the running class is kept")
  }
  func testTheRunningClassIsFollowedToItsEndAndKept() async throws {
    running = true; there = 5; let f = follow(), all = Task { await f.live() }
    try await Task.sleep(nanoseconds: 50_000_000); there = 12; try await Task.sleep(nanoseconds: 50_000_000); there = 13; running = false; await all.value
    XCTAssertEqual(try Store(folder, "c1", "shruti").transcript()?.runsAs, "fake 1"); let t = try XCTUnwrap(try Store(folder, "c1", "shruti").transcript()); XCTAssertEqual(t.to, 13, accuracy: 0.01); XCTAssertEqual(t.gaps, []); XCTAssertEqual(texts(t), finals); XCTAssertEqual(finals.first, "w0"); XCTAssertGreaterThan(open, 0)
    XCTAssertEqual(Set(t.utterances.map(\.id)).count, t.utterances.count)
  }
  func testAfterAFaultItGoesOnWhereItStoodAndLosesNothing() async throws {
    there = 30; engine.failAt = [12]; await follow().live(); let t = try XCTUnwrap(try Store(folder, "c1", "shruti").transcript())
    XCTAssertEqual(engine.starts, [0, 10]); XCTAssertEqual(texts(t), ["w0", "w5", "w10", "w15", "w20", "w25"]); XCTAssertEqual(t.gaps, [])
  }
  func testAStretchThatFailsThreeTimesIsAGapWithItsReason() async throws {
    there = 60; engine.failAt = [12, 12, 12]; await follow().live(); let t = try XCTUnwrap(try Store(folder, "c1", "shruti").transcript())
    XCTAssertEqual(t.gaps, [Gap(from: 10, to: 40, why: "broken")]); XCTAssertEqual(texts(t), ["w0", "w5", "w40", "w45", "w50", "w55"])
  }
  func testWithTheScreenLockedAFaultIsWaitedOutAndNoGap() async throws {
    there = 30; awake = false; engine.failAt = [12, 12, 12, 12, 12, 12]; await follow().live(); let t = try XCTUnwrap(try Store(folder, "c1", "shruti").transcript())
    XCTAssertEqual(t.gaps, []); XCTAssertEqual(texts(t).count, 6)
  }
  func testWhatCanNeverWorkIsSaidAtOnce() async throws {
    there = 30; engine.failAt = [0]; engine.error = Never_("No Hindi on this phone."); await follow().live(); XCTAssertEqual(engine.starts, [0])
    XCTAssertEqual(try XCTUnwrap(try Store(folder, "c1", "shruti").transcript()).gaps, [Gap(from: 0, to: 30, why: "No Hindi on this phone.")])
  }
  func testAfterARestartOfTheAppItGoesOnFromTheKeptWords() async throws {
    there = 10; await follow().live(); there = 20; await follow().live(); XCTAssertEqual(engine.starts, [0, 10])
    let t = try XCTUnwrap(try Store(folder, "c1", "shruti").transcript()); XCTAssertEqual(texts(t), ["w0", "w5", "w10", "w15"]); XCTAssertEqual(Set(t.utterances.map(\.id)).count, 4)
  }
  func testStoppedItKeepsWhatItHeard() async throws {
    running = true; there = 10; let f = follow(), all = Task { await f.live() }; try await Task.sleep(nanoseconds: 100_000_000); all.cancel(); await all.value
    let t = try XCTUnwrap(try Store(folder, "c1", "shruti").transcript()); XCTAssertEqual(texts(t), ["w0", "w5"]); XCTAssertEqual(t.gaps, [])
  }
  func testAClassDeletedWhileItIsStillHeardDoesNotComeBack() async throws {
    for all in [false, true] {
      let id = "c1"; there = 20; engine.starts = []; finals = []
      root = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString).appendingPathComponent("classes"); folder = Folder(root: root); try folder.write(id, "class.json", "{}"); let folder = self.folder!
      engine.midway = { at in if at == 10 { do { if all { try folder.removeAll() } else { try folder.remove(id) } } catch { XCTFail("\(error)") } } }
      await follow().live()
      XCTAssertEqual(finals, ["w0", "w5", "w10", "w15"], "the engine went on after the delete"); XCTAssertEqual(folder.classes(), [], all ? "Delete all" : "Delete one"); XCTAssertFalse(FileManager.default.fileExists(atPath: root.appendingPathComponent(id).path)); XCTAssertNil(try Store(folder, id, "shruti").transcript())
      try? FileManager.default.removeItem(at: root.deletingLastPathComponent())
    }
  }
  private let unread = "The recording cannot be read here."
  func testSoundThatCannotBeReadIsAGapWithItsReasonAndNoSilentLoss() async throws {
    there = 30; broken = [12..<14]; await follow().live(); let t = try XCTUnwrap(try Store(folder, "c1", "shruti").transcript())
    XCTAssertEqual(t.gaps, [Gap(from: 12, to: 14, why: unread)]); XCTAssertEqual(texts(t).count, 6); XCTAssertEqual(t.to, 30, accuracy: 0.01)
    let one = await follow().stretch(10, 20); XCTAssertEqual(one.gaps, [Gap(from: 12, to: 14, why: unread)])
  }
  func testAGapIsToldOnceAlsoAfterAFaultAndARestart() async throws {
    there = 15; broken = [12..<14]; engine.failAt = [12]; await follow().live(); there = 30; await follow().live()
    XCTAssertEqual(engine.starts, [0, 10, 15]); XCTAssertEqual(try XCTUnwrap(try Store(folder, "c1", "shruti").transcript()).gaps, [Gap(from: 12, to: 14, why: unread)])
  }
  func testAGapInsideAStretchThatIsLeftOutIsNotToldTwice() async throws {
    there = 30; broken = [12..<14]; engine.failAt = [12, 12, 12]; await follow().live(); let t = try XCTUnwrap(try Store(folder, "c1", "shruti").transcript())
    XCTAssertEqual(t.gaps, [Gap(from: 10, to: 30, why: "broken")], "the stretch that is left out holds it already")
  }
}
