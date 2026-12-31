import Foundation

/// One file of about five seconds. `from` and `to` in seconds of the class.
public struct Piece: Codable, Equatable { public let file: String, from: Double, to: Double, silenced: Bool }

/// pieces.jsonl: one line for each piece that is whole on the disk.
public enum Journal {
  static let name = "pieces.jsonl"
  /// A line that a crash cut in half is left out.
  public static func read(_ dir: URL) -> [Piece] {
    guard let d = try? Data(contentsOf: dir.appendingPathComponent(name)) else { return [] }
    return d.split(separator: 10).compactMap { try? JSONDecoder().decode(Piece.self, from: Data($0)) }
  }
  static func line<T: Encodable>(_ x: T) throws -> Data { let e = JSONEncoder(); e.outputFormatting = .sortedKeys; return try e.encode(x) + [10] }
  /// Adds a line and does not come back before it is on the disk.
  public static func append<T: Encodable>(_ x: T, to file: URL) throws {
    if !FileManager.default.fileExists(atPath: file.path) { try Data().write(to: file) }
    let h = try FileHandle(forWritingTo: file); defer { try? h.close() }
    _ = try h.seekToEnd(); try h.write(contentsOf: line(x)); try h.synchronize()
  }
  /// After a kill: the file that was open is shortened to its last whole frame and gets its line.
  static func repair(_ dir: URL) throws {
    let files = FileManager.default; var pieces = read(dir); let known = Set(pieces.map(\.file))
    for f in try files.contentsOfDirectory(atPath: dir.path).filter({ $0.hasSuffix(".aac") && !known.contains($0) }).sorted() {
      let u = dir.appendingPathComponent(f), d = try Data(contentsOf: u), frames = Adts.frames(in: d).count, from = pieces.last?.to ?? 0
      guard frames > 0 else { try files.removeItem(at: u); continue }
      let h = try FileHandle(forWritingTo: u); try h.truncate(atOffset: UInt64(Adts.whole(in: d))); try h.close()
      pieces.append(Piece(file: f, from: from, to: from + Double(frames * Adts.samples) / Double(RATE), silenced: false))
    }
    try pieces.reduce(into: Data()) { $0 += try line($1) }.write(to: dir.appendingPathComponent(name), options: .atomic)
  }
}

/// Puts the frames of one encoder into files of 78 frames (4.992 s): each on the disk at once, in the journal when it is full.
final class PieceWriter {
  static let full = 78
  private let dir: URL
  private var file: FileHandle?, name = "", count = 0, silenced = false, number = 0, frames = 0
  /// The sample of the class at which this writer begins.
  let start: Int
  /// A class that has sound already goes on directly behind it.
  init(_ dir: URL) throws {
    self.dir = dir; let last = Journal.read(dir).last
    number = last.flatMap { Int($0.file.prefix(6)) } ?? 0; frames = Int(((last?.to ?? 0) * Double(RATE) / Double(Adts.samples)).rounded()); start = frames * Adts.samples
  }
  func add(_ aac: Data, silenced now: Bool) throws {
    if file != nil, now != silenced { try finish() }
    if file == nil {
      number += 1; name = String(format: "%06d.aac", number); silenced = now; let u = dir.appendingPathComponent(name)
      try Data().write(to: u); file = try FileHandle(forWritingTo: u)
    }
    try file?.write(contentsOf: Adts.frame(aac)); count += 1
    if count == Self.full { try finish() }
  }
  func finish() throws {
    guard let f = file else { return }
    try f.synchronize(); try f.close(); file = nil
    let from = frames; frames += count; count = 0; func at(_ n: Int) -> Double { Double(n * Adts.samples) / Double(RATE) }
    try Journal.append(Piece(file: name, from: at(from), to: at(frames), silenced: silenced), to: dir.appendingPathComponent(Journal.name))
  }
}
