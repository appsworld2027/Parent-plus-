import ExpoModulesCore

/// The iPhone half of `Recorder` (listener/core/types.ts): each name here is a name there.
public class ListenerRecorderModule: Module {
  private var closed: [String] = []
  private var folder: Folder { .phone }
  private func json(_ d: Data) throws -> Any { try JSONSerialization.jsonObject(with: d) }

  public func definition() -> ModuleDefinition {
    Name("ListenerRecorder")
    Events("status", "play")
    OnCreate {
      try? folder.protect()
      closed = (try? folder.recover(except: Microphone.shared.running)) ?? []
      Microphone.shared.onStatus = { [weak self] s in self?.sendEvent("status", s) }
      Player.shared.onPlay = { [weak self] at, playing in self?.sendEvent("play", ["at": at, "playing": playing]) }
    }
    AsyncFunction("permission") { Microphone.permission() }
    AsyncFunction("ask") { () async -> String in await Microphone.ask() }
    AsyncFunction("start") { (id: String) in Player.shared.pause(); try Microphone.shared.start(id) }
    AsyncFunction("stop") { Microphone.shared.stop() }
    AsyncFunction("status") { Microphone.shared.status }
    AsyncFunction("recovered") { closed }
    AsyncFunction("pieces") { (id: String) in try Journal.read(folder.at(id)).map { ["file": $0.file, "from": $0.from, "to": $0.to, "silenced": $0.silenced] as [String: Any] } }
    AsyncFunction("meters") { (id: String) in (try folder.read(id, "meters.jsonl") ?? "").split(separator: "\n").compactMap { try? json(Data($0.utf8)) as? [String: Any] } }
    AsyncFunction("cut") { (id: String, from: Double, to: Double) in try Sound.cut(folder, id, from: from, to: to) }
    AsyncFunction("play") { (id: String, from: Double, to: Double?) in try Player.shared.play(id, from: from, to: to) }
    AsyncFunction("pause") { Player.shared.pause() }
    AsyncFunction("read") { (id: String, name: String) in try folder.read(id, name) }
    AsyncFunction("write") { (id: String, name: String, text: String) in try folder.write(id, name, text) }
    AsyncFunction("bytes") { (id: String, name: String) in try folder.bytes(id, name) }
    AsyncFunction("drop") { (id: String, name: String) in try folder.drop(id, name) }
    AsyncFunction("classes") { folder.classes() }
    AsyncFunction("remove") { (id: String) in
      guard Microphone.shared.running != id else { throw SoundError("RECORDING", "This class is being recorded. Stop it first.") }
      Player.shared.pause(); try folder.remove(id); closed.removeAll { $0 == id }
    }
    AsyncFunction("removeAll") {
      guard Microphone.shared.running == nil else { throw SoundError("RECORDING", "A class is being recorded. Stop it first.") }
      Player.shared.pause(); try folder.removeAll(); closed = []
    }
  }
}
