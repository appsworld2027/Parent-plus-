import Foundation
import ListenerRecorder

// The shapes of listener/core/types.ts.
public struct Word: Codable, Equatable {
  public let text: String, from: Double, to: Double, score: Double?, doubtful: Bool
  /// Under 0.6 a word is doubtful: the usual step of the Voice lab (admin/voice-lab/doubt/doubts.ts).
  init(_ text: String, _ from: Double, _ to: Double, _ score: Double?) { self.text = text; self.from = from; self.to = to; self.score = score; doubtful = (score ?? 1) < 0.6 }
  var json: [String: Any] { ["text": text, "from": from, "to": to, "score": score ?? NSNull(), "doubtful": doubtful] }
}
/// The coach's voice is not measured on the iPhone, so `voice` is always null.
public struct Utterance: Codable, Equatable {
  public let id: String, from: Double, to: Double, words: [Word]
  public var json: [String: Any] { ["id": id, "from": from, "to": to, "words": words.map(\.json), "voice": NSNull()] }
  init(id: String, from: Double, to: Double, words: [Word]) { self.id = id; self.from = from; self.to = to; self.words = words }
  init(json: [String: Any]) throws { self = try JSONDecoder().decode(Self.self, from: JSONSerialization.data(withJSONObject: json)) }
}
public struct Gap: Codable, Equatable {
  public let from: Double, to: Double, why: String
  var json: [String: Any] { ["from": from, "to": to, "why": why] }
}
public struct Transcript {
  public let classId: String, engine: String, runsAs: String, from: Double, to: Double, utterances: [Utterance], ms: Int, gaps: [Gap]
  public var json: [String: Any] { ["classId": classId, "engine": engine, "runsAs": runsAs, "stays": "phone", "from": from, "to": to, "utterances": utterances.map(\.json), "ms": ms, "gaps": gaps.map(\.json)] }
}

enum Words {
  /// A pause of 0.6 s parts two stretches of speech, as in the lab (hear/shruti.ts).
  static func parted(_ w: [Word]) -> [[Word]] { w.reduce(into: []) { out, x in if let last = out.last?.last, x.from - last.to < 0.6 { out[out.count - 1].append(x) } else { out.append([x]) } } }
  /// The maker's answer: {"words":[{"word","start","end","probability"}]}
  static func cactus(_ answer: String, after: Double) throws -> [Word] {
    struct Said: Decodable { let word: String, start: Double, end: Double, probability: Double? }
    struct Answer: Decodable { let words: [Said]? }
    return (try JSONDecoder().decode(Answer.self, from: Data(answer.utf8)).words ?? []).compactMap {
      let t = $0.word.trimmingCharacters(in: .whitespacesAndNewlines); return t.isEmpty ? nil : Word(t, $0.start + after, $0.end + after, $0.probability.map { min(1, max(0, $0)) })
    }
  }
}

enum Languages {
  /// The entry of the phone's own list, or nil. Never Apple's matching call: it can name a language that is not in the list.
  static func pick(_ language: String, _ list: [String]) -> String? {
    func first(_ starts: [String]) -> String? { starts.lazy.compactMap { s in list.first { $0 == s } ?? list.sorted().first { $0.hasPrefix(s) } }.first }
    switch language { case "hi": return first(["hi-IN", "hi"]); case "en": return first(["en-IN", "en-US", "en"]); case "hinglish": return first(["hi-Latn", "hi-IN", "hi", "en-IN", "en-US", "en"]); default: return first(["hi-IN", "hi", "en-IN", "en-US", "en"]) }
  }
  /// The entries a class can need, from the phone's own list: what is downloaded after a tap.
  static func wanted(_ list: [String]) -> [String] { ["hi", "en", "hinglish"].compactMap { pick($0, list) }.reduce(into: []) { if !$0.contains($1) { $0.append($1) } } }
}

/// What an engine can do on this phone (`Ability`). Whether Hindi is there stands in `languages`.
struct Ability {
  let id: String, why: String?, runsAs: String?, languages: [String]; var needs = false
  var json: [String: Any] {
    var o: [String: Any] = ["id": id, "ready": why == nil && !needs, "why": why ?? NSNull(), "runsAs": runsAs ?? NSNull(), "stays": "phone", "cost": "free", "languages": languages]
    if needs { o["needs"] = "download" }; return o
  }
  /// `missing`: the wanted languages that are not on the phone yet.
  static func apple(_ id: String, _ tool: String, supported: [String], missing: [String]) -> Ability {
    let why = supported.isEmpty ? "This phone does not have Apple's \(tool)." : Languages.wanted(supported).isEmpty ? "Apple's \(tool) has no Hindi and no English on this phone." : missing.isEmpty ? nil : "First download once from Apple: \(missing.joined(separator: ", "))."
    return Ability(id: id, why: why, runsAs: "Apple \(tool)", languages: supported, needs: !missing.isEmpty)
  }
}
