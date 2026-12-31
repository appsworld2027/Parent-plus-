import Foundation

/// The seven bytes before each piece of compressed sound that let a file be read from any frame on, also when its end is missing.
enum Adts {
  static let samples = 1024
  static func frame(_ aac: Data) -> Data {
    let n = aac.count + 7 // AAC-LC, 16 kHz (index 8), one channel, no checksum
    return Data([0xFF, 0xF1, 0x60, UInt8(0x40 | (n >> 11) & 3), UInt8((n >> 3) & 0xFF), UInt8((n & 7) << 5 | 0x1F), 0xFC]) + aac
  }
  /// Where the sound of each whole frame stands, counted from the first byte.
  static func frames(in d: Data) -> [Range<Int>] {
    let b = [UInt8](d); var at = 0, out: [Range<Int>] = []
    while at + 7 <= b.count, b[at] == 0xFF, b[at + 1] & 0xF6 == 0xF0 {
      let n = Int(b[at + 3] & 3) << 11 | Int(b[at + 4]) << 3 | Int(b[at + 5]) >> 5; guard n > 7, at + n <= b.count else { break }
      out.append(at + 7..<at + n); at += n
    }
    return out
  }
  static func whole(in d: Data) -> Int { frames(in: d).last?.upperBound ?? 0 }
}
