import Foundation

enum Wav {
  /// PCM16, one channel, 16 kHz.
  static func write(_ s: [Int16], to u: URL) throws {
    func n(_ x: Int, _ bytes: Int) -> Data { Data((0..<bytes).map { UInt8(x >> (8 * $0) & 0xFF) }) }
    let size = s.count * 2
    var d = Data("RIFF".utf8) + n(36 + size, 4) + Data("WAVEfmt ".utf8) + n(16, 4) + n(1, 2) + n(1, 2) + n(RATE, 4) + n(RATE * 2, 4) + n(2, 2) + n(16, 2) + Data("data".utf8) + n(size, 4)
    s.map(\.littleEndian).withUnsafeBytes { d.append(contentsOf: $0) }
    try d.write(to: u, options: .atomic)
  }
}
