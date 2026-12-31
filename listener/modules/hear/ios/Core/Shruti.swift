import Foundation
import ListenerRecorder
#if canImport(Cactus)
import Cactus

/// Shruti on its maker's own engine (Cactus 4.2.2, scripts/listener/ios-fetch.sh). The engine is one for the whole app, so everything goes one after the other.
final class Shruti: PhoneEngine {
  static let why: String? = nil
  private static let queue = DispatchQueue(label: "listener.shruti", qos: .utility)
  nonisolated(unsafe) private static var loaded = false
  private let model: URL
  init?(_ model: URL?) { guard let model else { return nil }; self.model = model }
  func name(_ language: String) async throws -> String { "Shruti on Cactus 4.2.2" }

  private static func load(_ model: URL) throws {
    if loaded { return }
    let d = try Data(contentsOf: model, options: .mappedIfSafe), id = d.withUnsafeBytes { cactus_load($0.bindMemory(to: UInt8.self).baseAddress, UInt64(d.count)) }
    guard id >= 0, cactus_models() & CACTUS_SPEECH != 0 else { throw Never_("Shruti's file did not open on this phone.") }
    cactus_set_threads(2); loaded = true
  }
  private func transcribe(_ s: [Int16], _ language: String?, _ names: String?, after: Double) async throws -> [Word] {
    let model = model
    return try await withCheckedThrowingContinuation { done in
      Self.queue.async {
        done.resume(with: Result {
          try Self.load(model); var out = [CChar](repeating: 0, count: 1 << 20); let pcm = s.map { Float($0) / 32768 }
          guard cactus_transcribe(pcm, Int32(pcm.count), language, names, 1, &out, Int32(out.count)) >= 0 else { throw SoundError("ENGINE", "Shruti could not hear this stretch.") }
          return try Words.cactus(String(cString: out), after: after)
        })
      }
    }
  }
  func hear(_ source: Source, language: String, names: [String], found: @escaping (Heard) -> Void) async throws {
    let from = Int((source.from * Double(RATE)).rounded()), keys = names.filter { !$0.isEmpty }.joined(separator: "\n"), only = ["en", "hi"].contains(language) ? language : nil; var cut = Stretches(from: from), over = false
    while !over {
      if let s = await source.next() { cut.add(s) } else { over = true }
      while let x = cut.next(over: over) {
        try Task.checkCancellation(); let at = Double(x.from) / Double(RATE)
        found(Heard(words: try await transcribe(x.samples, only, keys.isEmpty ? nil : keys, after: at), to: at + Double(x.samples.count) / Double(RATE), final: true))
      }
    }
  }
}
#else
/// Built without the maker's library.
final class Shruti: PhoneEngine {
  static let why: String? = "Shruti's engine is not in this build."
  init?(_ model: URL?) { return nil }
  func name(_ language: String) async throws -> String { throw Never_(Self.why!) }
  func hear(_ source: Source, language: String, names: [String], found: @escaping (Heard) -> Void) async throws { throw Never_(Self.why!) }
}
#endif
