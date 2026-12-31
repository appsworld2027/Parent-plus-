import ExpoModulesCore
import ListenerRecorder
import UIKit

/// The iPhone half of `Hearing` (listener/core/types.ts): each name here is a name there. Every engine reads the recorder's files; none opens the microphone.
public class ListenerHearModule: Module {
  private final class Going { var on = true }
  private var live: (task: Task<Void, Never>, going: Going)?, once: Task<Transcript, Never>?
  private var awake = true, seen: [NSObjectProtocol] = []
  private static let others: [(String, String)] = [("android", "Only on an Android phone."), ("indic", "Not built for the iPhone."), ("stand-in", "Only for tests on a computer.")]

  public func definition() -> ModuleDefinition {
    Name("ListenerHear")
    Events("onUtterance")
    OnCreate {
      let c = NotificationCenter.default
      seen = [(UIApplication.didEnterBackgroundNotification, false), (UIApplication.willEnterForegroundNotification, true)].map { n, on in c.addObserver(forName: n, object: nil, queue: nil) { [weak self] _ in self?.awake = on } }
    }
    OnDestroy { live?.task.cancel(); once?.cancel(); seen.forEach(NotificationCenter.default.removeObserver) }
    AsyncFunction("abilities") { () async -> [[String: Any]] in await Self.abilities() }
    AsyncFunction("live") { (id: String, engine: String, names: [String], language: String) async throws in
      let going = Going(), f = try self.follow(id, engine, names, language, going); self.live?.task.cancel(); await self.live?.task.value
      self.live = (Task.detached(priority: .utility) { await f.live() }, going)
    }
    // Hears what is recorded to its end first; cancel() ends at once.
    AsyncFunction("stopLive") { () async in self.live?.going.on = false; await self.live?.task.value; self.live = nil }
    AsyncFunction("run") { (id: String, engine: String, from: Double, to: Double, names: [String], language: String) async throws -> [String: Any] in
      guard from >= 0, to > from else { throw SoundError("BAD_STRETCH", "This stretch cannot be heard.") }
      let f = try self.follow(id, engine, names, language); self.once?.cancel(); let t = Task.detached(priority: .userInitiated) { await f.stretch(from, to) }; self.once = t; let r = await t.value
      if t.isCancelled { throw SoundError("STOPPED", "Stopped.") }
      return r.json
    }
    AsyncFunction("cancel") { self.once?.cancel(); self.live?.task.cancel() }
    AsyncFunction("transcript") { (id: String, engine: String) throws -> [String: Any]? in try Store(.phone, id, engine).transcript()?.json }
  }

  private static var model: URL? { Bundle.main.url(forResource: "shruti", withExtension: "cact") ?? Bundle(for: ListenerHearModule.self).url(forResource: "shruti", withExtension: "cact") }
  private static func engine(_ id: String) throws -> PhoneEngine {
    switch id {
    case "shruti": if let s = Shruti(model) { return s }; throw SoundError("NOT_HERE", Shruti.why ?? "Shruti's file is not in this build.")
    case "apple-speech", "apple-dictation":
      if #available(iOS 26.0, *) { return Apple(id == "apple-speech" ? .speech : .dictation) }; throw SoundError("NOT_HERE", "Needs iOS 26.")
    default: throw SoundError("NOT_HERE", others.first { $0.0 == id }?.1 ?? "This engine does not run on the phone.")
    }
  }
  private func follow(_ id: String, _ engine: String, _ names: [String], _ language: String, _ going: Going = Going()) throws -> Follow {
    let folder = Folder.phone, dir = try folder.at(id)
    return Follow(folder: folder, classId: id, id: engine, engine: try Self.engine(engine), language: language, names: names,
      samples: { try Sound.samples(folder, id, from: $0, to: $1) },
      // The last 0.14 s of a file belong to sound whose other half is in the next one.
      there: { max(0, (Journal.read(dir).last?.to ?? 0) - 0.14) }, running: { going.on && Microphone.shared.running == id }, awake: { [weak self] in self?.awake ?? false },
      found: { [weak self] u, final in self?.sendEvent("onUtterance", ["classId": id, "engine": engine, "utterance": u.json, "final": final]) })
  }

  private static func ability(_ id: String, why: String?, runsAs: String?, languages: [String]) -> [String: Any] {
    ["id": id, "ready": why == nil, "why": why ?? NSNull(), "runsAs": runsAs ?? NSNull(), "stays": "phone", "cost": "free", "languages": languages]
  }
  static func abilities() async -> [[String: Any]] {
    var out = [ability("shruti", why: Shruti.why ?? (model == nil ? "Shruti's file is not in this build." : nil), runsAs: "Shruti on Cactus 4.2.2", languages: ["hi", "en"])]
    for (id, tool) in [("apple-speech", "SpeechTranscriber"), ("apple-dictation", "DictationTranscriber")] {
      guard #available(iOS 26.0, *) else { out.append(ability(id, why: "Needs iOS 26.", runsAs: nil, languages: [])); continue }
      let l = await Apple(id == "apple-speech" ? .speech : .dictation).lists()
      out.append(ability(id, why: l.supported.isEmpty ? "This phone does not have Apple's \(tool)." : nil, runsAs: Languages.told(tool, supported: l.supported, installed: l.installed), languages: l.supported))
    }
    return out + others.map { ability($0.0, why: $0.1, runsAs: nil, languages: []) }
  }
}
