import Foundation
import ListenerRecorder

/// A part of a sentence. `to`: everything before this second is heard.
struct Heard { let words: [Word], to: Double, final: Bool }
/// A fault that trying again does not mend.
struct Never_: LocalizedError { let said: String; init(_ s: String) { said = s }; var errorDescription: String? { said } }
/// Gives the sound in pieces when it is asked for, so that an engine never has more in memory than it needs. nil: the end.
struct Source { let from: Double, next: () async -> [Int16]? }
protocol PhoneEngine: AnyObject {
  /// The program that will do it, in words for the screen. Throws `Never_` when it cannot be done on this phone.
  func name(_ language: String) async throws -> String
  /// Hears the source to its end.
  func hear(_ source: Source, language: String, names: [String], found: @escaping (Heard) -> Void) async throws
}

/// What one engine heard of one class: words-<engine>.jsonl, a line for each sentence, and hear-<engine>.json, how far it is.
struct Store {
  struct State: Codable { var runsAs = "", to = 0.0, ms = 0, gaps: [Gap] = [] }
  let folder: Folder, classId: String, engine: String
  init(_ folder: Folder, _ classId: String, _ engine: String) { self.folder = folder; self.classId = classId; self.engine = engine }
  var state: State { (try? folder.read(classId, "hear-\(engine).json")).flatMap { try? JSONDecoder().decode(State.self, from: Data($0.utf8)) } ?? State() }
  func keep(_ s: State) throws { try folder.write(classId, "hear-\(engine).json", String(decoding: JSONEncoder().encode(s), as: UTF8.self)) }
  func add(_ u: Utterance) throws { try folder.append(classId, "words-\(engine).jsonl", u) }
  func utterances() throws -> [Utterance] { (try folder.read(classId, "words-\(engine).jsonl") ?? "").split(separator: "\n").compactMap { try? JSONDecoder().decode(Utterance.self, from: Data($0.utf8)) } }
  func transcript() throws -> Transcript? {
    let s = state, u = try utterances(); guard s.to > 0 || !u.isEmpty else { return nil }
    return Transcript(classId: classId, engine: engine, runsAs: s.runsAs, from: 0, to: max(s.to, u.last?.to ?? 0), utterances: u, ms: s.ms, gaps: s.gaps)
  }
}

/// Leads one engine through the files of a class: behind the recording, over faults and locked screens, to the end.
struct Follow {
  let folder: Folder, classId: String, id: String, engine: PhoneEngine, language: String, names: [String]
  /// Seconds between two looks at the files.
  var wait = 2.0
  let samples: (Double, Double) throws -> [Int16], there: () -> Double, running: () -> Bool, awake: () -> Bool, found: (Utterance, Bool) -> Void

  /// A stretch that is recorded already. Nothing is kept.
  func stretch(_ from: Double, _ to: Double) async -> Transcript {
    var all: [Utterance] = []; let s = await go(from, to: to, number: 0) { u, _ in all.append(u) }
    return Transcript(classId: classId, engine: id, runsAs: s.runsAs, from: from, to: to, utterances: all, ms: s.ms, gaps: s.gaps)
  }
  /// The class that is recorded now, and what is left of it afterwards. Each sentence is on the disk before the screen shows it.
  func live() async {
    let store = Store(folder, classId, id), before = store.state
    let s = await go(before.to, to: nil, number: (try? store.utterances().count) ?? 0) { u, so in
      try? store.add(u); try? store.keep(.init(runsAs: so.runsAs, to: so.to, ms: before.ms + so.ms, gaps: before.gaps + so.gaps))
    }
    try? store.keep(.init(runsAs: s.runsAs.isEmpty ? before.runsAs : s.runsAs, to: s.to, ms: before.ms + s.ms, gaps: before.gaps + s.gaps))
  }

  /// Shared between the engine's two sides: how far the sound is given and how far it is heard.
  private final class Place: @unchecked Sendable {
    private let lock = NSLock(); private var _heard: Double, _waited = 0.0, _new = false, unread: [Gap] = []
    init(_ at: Double) { _heard = at }
    var heard: Double { get { lock.withLock { _heard } } set { lock.withLock { if newValue > _heard { _heard = newValue; _new = true } } } }
    var waited: Double { get { lock.withLock { _waited } } set { lock.withLock { _waited = newValue } } }
    /// Was anything heard since the last question?
    func moved() -> Bool { lock.withLock { defer { _new = false }; return _new } }
    /// Sound that could not be read. An engine that begins again asks for it again; it is told once.
    func lost(_ from: Double, _ to: Double) {
      lock.withLock {
        if unread.contains(where: { $0.from <= from && to <= $0.to }) { return }
        if let l = unread.last, l.to == from { unread[unread.count - 1] = Gap(from: l.from, to: to, why: l.why) } else { unread.append(Gap(from: from, to: to, why: "The recording cannot be read here.")) }
      }
    }
    /// These gaps and what could not be read, as far as is heard: what is behind is asked for again. `left`: stretches that are left out hold their own.
    func gaps(_ left: [Gap], to end: Double) -> [Gap] {
      let more = lock.withLock { unread }.filter { g in g.from < end && !left.contains { $0.from <= g.from && g.from < $0.to } }.map { Gap(from: $0.from, to: min($0.to, end), why: $0.why) }
      return (left + more).sorted { $0.from < $1.from }
    }
  }
  private func rest(_ s: Double) async { try? await Task.sleep(nanoseconds: UInt64(s * 1e9)) }

  /// What cannot be read is a gap with its reason, second by second, so that the good sound beside it is still heard; quiet keeps its place.
  private func sound(_ from: Double, _ to: Double, _ place: Place) -> [Int16] {
    if let s = try? samples(from, to) { return s }
    var out: [Int16] = [], a = from; func n(_ x: Double) -> Int { Int((x * Double(RATE)).rounded()) }
    while a < to { let b = min(to, a + 1); if let s = try? samples(a, b) { out += s } else { place.lost(a, b); out += [Int16](repeating: 0, count: n(b) - n(a)) }; a = b }
    return out
  }

  private func go(_ from: Double, to: Double?, number: Int, keep: @escaping (Utterance, Store.State) -> Void) async -> Store.State {
    let place = Place(from), begun = Date(); var state = Store.State(to: from), n = number, faults = 0
    let ms = { Int((Date().timeIntervalSince(begun) - place.waited) * 1000) }
    while !Task.isCancelled {
      let start = place.heard; var at = start; let gaps = state.gaps
      let source = Source(from: start) {
        while !Task.isCancelled {
          let more = to == nil && running(), end = min(to ?? .infinity, there())
          if end - at >= 5 || (!more && end - at > 0.01) { let a = at; at = min(end, a + 5); return sound(a, at, place) }
          if !more { return nil }
          await rest(wait); place.waited += wait
        }
        return nil
      }
      do {
        state.runsAs = try await engine.name(language); let runsAs = state.runsAs
        try await engine.hear(source, language: language, names: names) { h in
          for w in Words.parted(h.words) {
            if h.final { n += 1 }; let u = Utterance(id: "\(to == nil ? "u" : "r")\(h.final ? n : n + 1)", from: w[0].from, to: max(w[0].from, w[w.count - 1].to), words: w)
            if h.final { keep(u, .init(runsAs: runsAs, to: h.to, ms: ms(), gaps: place.gaps(gaps, to: h.to))) }; found(u, h.final)
          }
          if h.final { place.heard = h.to }
        }
        if Task.isCancelled { break }
        place.heard = max(place.heard, at); break
      } catch {
        if Task.isCancelled || error is CancellationError { break }
        let end = min(to ?? .infinity, there()), at = place.heard, why = error.localizedDescription
        if error is Never_ { if end > at { state.gaps.append(Gap(from: at, to: end, why: why)) }; place.heard = end; break }
        faults = place.moved() ? 1 : faults + 1
        if faults >= 3, awake() { // the same stretch three times, with the app in front: leave it out and go on behind it
          let over = min(end, at + 30); if over > at { state.gaps.append(Gap(from: at, to: over, why: why)) }; place.heard = over; _ = place.moved(); faults = 0
          if over >= end, !(to == nil && running()) { break }
        }
        await rest(wait * Double(min(max(faults, 1), 15)))
      }
    }
    state.to = place.heard; state.ms = ms(); state.gaps = place.gaps(state.gaps, to: state.to); return state
  }
}
