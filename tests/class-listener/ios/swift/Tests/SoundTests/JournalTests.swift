import XCTest
@testable import ListenerRecorder

/// The folder of a class, its journal and what a crash leaves behind. No sound tools needed: runs on Linux too.
final class JournalTests: XCTestCase {
  var root: URL!, folder: Folder!, dir: URL!
  override func setUpWithError() throws {
    root = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString).appendingPathComponent("classes")
    folder = Folder(root: root); dir = try folder.make("c1")
  }
  override func tearDown() { try? FileManager.default.removeItem(at: root.deletingLastPathComponent()) }
  private func frame(_ n: Int) -> Data { Data(repeating: UInt8(n % 200), count: 100 + n % 50) }
  private func write(_ n: Int, silenced: Bool = false, to w: PieceWriter) throws { for i in 0..<n { try w.add(frame(i), silenced: silenced) } }
  private func size(_ name: String) -> Int { (try? Data(contentsOf: dir.appendingPathComponent(name)).count) ?? -1 }

  func testAFrameCarriesItsLengthAndTheSoundsShape() {
    let f = Adts.frame(Data(repeating: 7, count: 300))
    XCTAssertEqual(f.count, 307); XCTAssertEqual([f[0], f[1]], [0xFF, 0xF1])
    XCTAssertEqual(f[2] >> 6, 1, "AAC-LC"); XCTAssertEqual((f[2] >> 2) & 15, 8, "16 kHz"); XCTAssertEqual((Int(f[2] & 1) << 2) | Int(f[3] >> 6), 1, "one channel")
    XCTAssertEqual(Adts.frames(in: f + f), [7..<307, 314..<614])
  }
  func testAHalfFrameAtTheEndIsNotRead() {
    let two = Adts.frame(frame(1)) + Adts.frame(frame(2))
    XCTAssertEqual(Adts.frames(in: two.dropLast()).count, 1)
    XCTAssertEqual(Adts.whole(in: two + Data([0xFF, 0xF1, 3])), two.count)
    XCTAssertEqual(Adts.frames(in: Data([1, 2, 3, 4, 5, 6, 7, 8, 9])).count, 0)
  }
  func testPiecesOfFiveSecondsJoinWithoutAGap() throws {
    let w = try PieceWriter(dir); try write(200, to: w)
    XCTAssertEqual(Journal.read(dir).map(\.file), ["000001.aac", "000002.aac"], "a piece is in the journal as soon as it is full")
    try w.finish()
    let p = Journal.read(dir); XCTAssertEqual(p.map(\.file), ["000001.aac", "000002.aac", "000003.aac"])
    XCTAssertEqual(p[0], Piece(file: "000001.aac", from: 0, to: 4.992, silenced: false))
    for (a, b) in zip(p, p.dropFirst()) { XCTAssertEqual(a.to, b.from) }
    XCTAssertEqual(p[2].to, 200 * 1024 / 16000, accuracy: 0.0001)
  }
  func testSilencedStretchHasPiecesOfItsOwn() throws {
    let w = try PieceWriter(dir); try write(10, to: w); try write(100, silenced: true, to: w); try write(5, to: w); try w.finish()
    XCTAssertEqual(Journal.read(dir).map(\.silenced), [false, true, true, false])
  }
  func testALineIsPlainJsonWithTheFourFields() throws {
    let w = try PieceWriter(dir); try write(78, to: w)
    let o = try XCTUnwrap(JSONSerialization.jsonObject(with: Data(contentsOf: dir.appendingPathComponent("pieces.jsonl"))) as? [String: Any])
    XCTAssertEqual(Set(o.keys), ["file", "from", "to", "silenced"])
  }
  func testAfterAKillTheOpenPieceIsClosedAndCounted() throws {
    let w = try PieceWriter(dir); try folder.mark("c1"); try write(100, to: w) // killed here: no finish
    let h = try FileHandle(forWritingTo: dir.appendingPathComponent("000002.aac")); h.seekToEndOfFile(); h.write(Data([0xFF, 0xF1, 0x60, 0x40, 0x10])); try h.close()
    let j = try FileHandle(forWritingTo: dir.appendingPathComponent("pieces.jsonl")); j.seekToEndOfFile(); j.write(Data("{\"file\":\"0000".utf8)); try j.close()
    let before = size("000001.aac")
    XCTAssertEqual(try folder.recover(except: nil), ["c1"])
    let p = Journal.read(dir); XCTAssertEqual(p.count, 2); XCTAssertEqual(p[1].to, 6.4, accuracy: 0.0001); XCTAssertEqual(p[1].from, p[0].to)
    XCTAssertEqual(size("000001.aac"), before)
    XCTAssertEqual(Adts.whole(in: try Data(contentsOf: dir.appendingPathComponent("000002.aac"))), size("000002.aac"), "no half frame is left")
    XCTAssertEqual(try folder.recover(except: nil), [], "closed once")
    let text = try String(contentsOf: dir.appendingPathComponent("pieces.jsonl"), encoding: .utf8); XCTAssertEqual(text.split(separator: "\n").count, 2); XCTAssertTrue(text.hasSuffix("\n"))
  }
  func testAFileThatHoldsNothingWholeIsNotAPiece() throws {
    try folder.mark("c1"); try Data([0xFF, 0xF1]).write(to: dir.appendingPathComponent("000001.aac"))
    XCTAssertEqual(try folder.recover(except: nil), ["c1"]); XCTAssertEqual(Journal.read(dir), []); XCTAssertEqual(size("000001.aac"), -1)
  }
  func testTheRunningClassIsNotTouchedByRecovery() throws {
    try folder.mark("c1"); let w = try PieceWriter(dir); try write(10, to: w)
    XCTAssertEqual(try folder.recover(except: "c1"), []); XCTAssertEqual(Journal.read(dir), []); try w.finish(); XCTAssertEqual(Journal.read(dir).count, 1)
  }
  func testAClassThatWasCutOffGoesOnBehindItsLastSecond() throws {
    try folder.mark("c1"); try write(100, to: PieceWriter(dir)); _ = try folder.recover(except: nil)
    let w = try PieceWriter(dir); XCTAssertEqual(w.start, 100 * 1024); try write(10, to: w); try w.finish()
    let p = Journal.read(dir); XCTAssertEqual(p.map(\.file), ["000001.aac", "000002.aac", "000003.aac"]); XCTAssertEqual(p[2].from, p[1].to); XCTAssertEqual(p[2].to, 7.04, accuracy: 0.0001)
  }
  func testNamesCannotLeaveTheFolder() throws {
    for id in ["", "..", ".", "a/b", "../x", ".c", "a b", String(repeating: "a", count: 65)] { XCTAssertThrowsError(try folder.make(id), id) }
    for name in ["", "../c2/class.json", "/etc/passwd", ".recording", "a/b.json", "pieces.jsonl", "000001.aac"] { XCTAssertThrowsError(try folder.write("c1", name, "x"), name) }
    XCTAssertThrowsError(try folder.read("c1", "../../x"))
  }
  func testTextIsWrittenWholeAndReadBack() throws {
    XCTAssertNil(try folder.read("c1", "class.json")); XCTAssertNil(try folder.read("c9", "class.json"))
    try folder.write("c1", "class.json", "कक्षा"); try folder.write("c1", "class.json", "{}"); XCTAssertEqual(try folder.read("c1", "class.json"), "{}")
  }
  func testOnlyACutPieceGivesItsBytes() throws {
    let name = try folder.cutName(from: 1, to: 2.5); XCTAssertEqual(name, "cut-1000-2500.wav")
    try Wav.write([1, -1], to: dir.appendingPathComponent(name)); XCTAssertEqual(try folder.bytes("c1", name).count, 48)
    try folder.write("c1", "class.json", "{}"); for n in ["class.json", "000001.aac", "cut-../x.wav"] { XCTAssertThrowsError(try folder.bytes("c1", n), n) }
  }
  func testOnlyACutPieceIsDropped() throws {
    let name = try folder.cutName(from: 0, to: 1), u = dir.appendingPathComponent(name); try Wav.write([1], to: u); try folder.write("c1", "class.json", "{}"); try Data([1]).write(to: dir.appendingPathComponent("000001.aac"))
    for n in ["class.json", "000001.aac", "pieces.jsonl", "../c1/\(name)", "cut-0-1000.wav/..", ""] { XCTAssertThrowsError(try folder.drop("c1", n), n) }
    XCTAssertNotNil(try folder.read("c1", "class.json")); XCTAssertEqual(size("000001.aac"), 1); try folder.drop("c1", name); XCTAssertEqual(size(name), -1); try folder.drop("c1", name)
  }
  func testAWavSaysWhatItIs() throws {
    let u = dir.appendingPathComponent("cut-0-1.wav"); try Wav.write([256, -2], to: u); let d = try Data(contentsOf: u)
    XCTAssertEqual(Array(d.prefix(4)), Array("RIFF".utf8)); XCTAssertEqual(Array(d[24..<28]), [0x80, 0x3E, 0, 0]); XCTAssertEqual(Array(d[40..<48]), [4, 0, 0, 0, 0, 1, 0xFE, 0xFF])
  }
  func testDeleteOneAndDeleteAll() throws {
    _ = try folder.make("c2"); try folder.write("c2", "class.json", "{}"); XCTAssertEqual(folder.classes().sorted(), ["c1", "c2"])
    try folder.remove("c1"); XCTAssertEqual(folder.classes(), ["c2"]); try folder.remove("c1")
    try folder.removeAll(); XCTAssertEqual(folder.classes(), []); XCTAssertFalse(FileManager.default.fileExists(atPath: root.appendingPathComponent("c2").path))
  }
  func testADeletedClassIsNeverWrittenAgain() throws {
    try folder.write("c1", "class.json", "{}"); try folder.remove("c1")
    for name in ["class.json", "hear-shruti.json", "summary-shruti-rules.json"] { XCTAssertThrowsError(try folder.write("c1", name, "{}"), name) }
    XCTAssertThrowsError(try folder.make("c1")); XCTAssertThrowsError(try folder.append("c1", "words-shruti.jsonl", ["a"])); XCTAssertEqual(folder.classes(), [])
    try folder.write("c2", "class.json", "{}"); try folder.removeAll(); XCTAssertThrowsError(try folder.write("c2", "class.json", "{}")); XCTAssertEqual(folder.classes(), [])
    try folder.write("c3", "class.json", "{}"); XCTAssertEqual(folder.classes(), ["c3"], "a new class can begin")
  }
  func testOnlyTheStartOfAClassMakesItsFolder() throws {
    XCTAssertThrowsError(try folder.write("c9", "hear-shruti.json", "{}")); XCTAssertThrowsError(try folder.append("c9", "words-shruti.jsonl", ["a"])); XCTAssertEqual(folder.classes(), ["c1"])
    try folder.append("c1", "words-shruti.jsonl", ["a"]); try folder.append("c1", "words-shruti.jsonl", ["b"]); XCTAssertEqual(try folder.read("c1", "words-shruti.jsonl"), "[\"a\"]\n[\"b\"]\n")
  }
  func testDeleteAllTakesTheCoachsVoiceToo() throws {
    let voice = try folder.coachVoice(); XCTAssertEqual(voice.lastPathComponent, "coach-voice"); XCTAssertEqual(voice.deletingLastPathComponent().path, root.deletingLastPathComponent().path, "beside classes/")
    let sample = voice.appendingPathComponent("sample-1.wav"); try Data([1]).write(to: sample); try folder.remove("c1"); XCTAssertTrue(FileManager.default.fileExists(atPath: sample.path), "one class deleted: the voice stays")
    try folder.removeAll(); XCTAssertFalse(FileManager.default.fileExists(atPath: sample.path)); XCTAssertEqual(folder.classes(), []); try folder.removeAll()
  }
  func testTheVoiceIsDeletedAlsoWhenThereIsNoClass() throws {
    let sample = try folder.coachVoice().appendingPathComponent("sample-1.wav"); try Data([1]).write(to: sample); try FileManager.default.removeItem(at: root)
    try folder.removeAll(); XCTAssertFalse(FileManager.default.fileExists(atPath: sample.path))
  }
  #if canImport(Darwin)
  private func leftOut(_ u: URL) throws -> Bool { try URL(fileURLWithPath: u.path).resourceValues(forKeys: [.isExcludedFromBackupKey]).isExcludedFromBackup == true }
  func testClassesAndVoiceStayOutOfTheBackupAlsoAfterDeleteAll() throws {
    let voice = root.deletingLastPathComponent().appendingPathComponent("coach-voice"); try folder.protect(); XCTAssertTrue(try leftOut(root)); XCTAssertTrue(try leftOut(voice))
    try folder.removeAll(); XCTAssertTrue(try leftOut(root)); XCTAssertTrue(try leftOut(voice))
  }
  #endif
}
