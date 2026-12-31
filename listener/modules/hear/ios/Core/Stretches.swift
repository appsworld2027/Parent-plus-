import Foundation

/// Cuts the sound for an engine that hears one stretch at a time: at a pause, at most 28 s, silence left out.
struct Stretches {
  private static let frame = 320, second = 50 // 20 ms
  private var sound: [Int16] = [], loud: [Double] = [], recent: [Double] = [], base: Int
  init(from: Int = 0) { base = from }
  mutating func add(_ s: [Int16]) { sound += s; measure(whole: true) }
  private mutating func measure(whole: Bool) {
    while (loud.count + 1) * Self.frame <= sound.count || (!whole && loud.count * Self.frame < sound.count) {
      let a = loud.count * Self.frame, part = sound[a..<min(sound.count, a + Self.frame)], power = part.reduce(0.0) { $0 + Double($1) * Double($1) } / Double(part.count)
      let db = 10 * log10(max(power, 1) / (32768 * 32768)); loud.append(db); recent.append(db)
    }
    if recent.count > 60 * Self.second { recent.removeFirst(recent.count - 60 * Self.second) }
  }
  private mutating func drop(_ frames: Int) { let n = min(sound.count, frames * Self.frame); sound.removeFirst(n); loud.removeFirst(min(loud.count, frames)); base += n }

  /// The next stretch and the sample it begins at; nil: not enough sound yet. `over`: no more sound comes.
  mutating func next(over: Bool) -> (from: Int, samples: [Int16])? {
    if over { measure(whole: false) }
    // Speech is louder than the quietest tenth of the last minute; anything clearly loud counts too, so that speech without a pause is never taken for noise.
    let floor = recent.isEmpty ? -90 : recent.sorted()[recent.count / 10], limit = min(-35, max(-55, floor + 6)), s = Self.second
    guard let first = loud.firstIndex(where: { $0 > limit }) else { drop(over ? loud.count : max(0, loud.count - s / 4)); return nil }
    let begin = max(0, first - s / 4); var still = 0, end: Int?
    for i in first..<loud.count {
      still = loud[i] > limit ? 0 : still + 1; let length = i + 1 - begin
      if still >= s * 3 / 2 || (still >= s * 3 / 5 && length >= 10 * s) { end = i + 1 - still + s * 3 / 10; break }
      if length >= 28 * s { end = (i + 1 - 5 * s...i).min { loud[$0] < loud[$1] }; break }
    }
    if end == nil, over { end = loud.count }
    guard let end else { drop(begin); return nil }
    let from = base + begin * Self.frame, out = Array(sound[begin * Self.frame..<min(sound.count, end * Self.frame)]); drop(end); return (from, out)
  }
}
