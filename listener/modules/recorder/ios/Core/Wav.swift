import Foundation

enum Wav {
  /// PCM16, one channel, 16 kHz.
  static func write(_ s: [Int16], to u: URL) throws {
    func n(_ x: Int, _ bytes: Int) -> Data { Data((0..<bytes).map { UInt8(x >> (8 * $0) & 0xFF) }) }
    let size = s.count * 2
    // One part at a time: as a single sum the Mac's compiler gives up on it.
    var d = Data("RIFF".utf8); d += n(36 + size, 4); d += Data("WAVEfmt ".utf8); d += n(16, 4)
    for (x, bytes) in [(1, 2), (1, 2), (RATE, 4), (RATE * 2, 4), (2, 2), (16, 2)] { d += n(x, bytes) }
    d += Data("data".utf8); d += n(size, 4)
    s.map(\.littleEndian).withUnsafeBytes { d.append(contentsOf: $0) }
    try d.write(to: u, options: .atomic)
  }
}
