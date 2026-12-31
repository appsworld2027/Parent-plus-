import Foundation

public let RATE = 16000

/// What went wrong, in words a screen can show. Never a name, a word of the class or a path.
public struct SoundError: LocalizedError, Equatable {
  public let code: String, said: String
  public init(_ code: String, _ said: String) { self.code = code; self.said = said }
  public var errorDescription: String? { said }
}

/// `classes/<id>/`: everything of one class, in the app's own space, left out of every backup, writable while the screen is locked.
public struct Folder {
  public let root: URL
  private static let mark = ".recording", ours = ["pieces.jsonl", "meters.jsonl"]
  private var files: FileManager { .default }
  /// Classes deleted since the app began: an engine that is still at work never brings one back. `lock` stands between a write and a delete.
  private static let lock = NSRecursiveLock(); private static var gone: Set<String> = []
  public init(root: URL) { self.root = root }
  /// The one folder of the app.
  public static let phone = Folder(root: FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("classes", isDirectory: true))

  public func at(_ id: String) throws -> URL {
    guard id.range(of: "^[A-Za-z0-9_-]{1,64}$", options: .regularExpression) != nil else { throw SoundError("BAD_ID", "This class cannot be opened.") }
    return root.appendingPathComponent(id, isDirectory: true)
  }
  /// `coach-voice/` beside `classes/`: the sample of the coach's voice.
  private var voice: URL { root.deletingLastPathComponent().appendingPathComponent("coach-voice", isDirectory: true) }
  /// The folder of the coach's voice, made if it is not there. Only through here, so that it is never in a backup.
  public func coachVoice() throws -> URL { try keepHere(voice, voice); return voice }
  /// Makes both folders and marks them, before anything is in them.
  public func protect() throws { try keepHere(root, root); try keepHere(voice, voice) }
  /// The folder, made if it is not there.
  public func make(_ id: String) throws -> URL { try Self.lock.withLock { let dir = try kept(id); try keepHere(root, dir); return dir } }
  /// The folder of a class that was not deleted.
  private func kept(_ id: String) throws -> URL { let dir = try at(id); guard !Self.gone.contains(dir.path) else { throw SoundError("DELETED", "This class was deleted.") }; return dir }
  /// The place of a file in a class that is there; nothing is made. Only inside `lock`.
  private func place(_ id: String, _ name: String) throws -> URL {
    let dir = try kept(id), u = try file(id, name); guard files.fileExists(atPath: dir.path) else { throw SoundError("NO_CLASS", "This class is not on the phone.") }; return u
  }
  /// Makes `dir`, which is `top` or stands in it; `top` is left out of every backup, with all that is in it.
  private func keepHere(_ top: URL, _ dir: URL) throws {
    try files.createDirectory(at: dir, withIntermediateDirectories: true)
    #if os(iOS)
    // Not "complete": iOS would then stop the writing as soon as the screen locks.
    for u in [top, dir] { try files.setAttributes([.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication], ofItemAtPath: u.path) }
    #endif
    #if canImport(Darwin)
    var marked = top, none = URLResourceValues(); none.isExcludedFromBackup = true; try marked.setResourceValues(none)
    #endif
  }
  public func classes() -> [String] {
    ((try? files.contentsOfDirectory(at: root, includingPropertiesForKeys: [.isDirectoryKey])) ?? []).filter { $0.hasDirectoryPath && (try? at($0.lastPathComponent)) != nil }.map(\.lastPathComponent).sorted()
  }
  private func file(_ id: String, _ name: String) throws -> URL {
    guard name.range(of: "^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$", options: .regularExpression) != nil else { throw SoundError("BAD_NAME", "This file cannot be opened.") }
    return try at(id).appendingPathComponent(name)
  }
  public func read(_ id: String, _ name: String) throws -> String? {
    let u = try file(id, name); return files.fileExists(atPath: u.path) ? try String(contentsOf: u, encoding: .utf8) : nil
  }
  /// Whole or not at all. The recorder's own files are not written from outside. class.json begins a class; any other file comes into one that is there.
  public func write(_ id: String, _ name: String, _ text: String) throws {
    let u = try file(id, name); guard !Self.ours.contains(name), !name.hasSuffix(".aac") else { throw SoundError("BAD_NAME", "This file belongs to the recorder.") }
    try Self.lock.withLock { if name == "class.json" { _ = try make(id) }; _ = try place(id, name); try Data(text.utf8).write(to: u, options: .atomic) }
  }
  /// Adds a line to a file of a class that is there; it is on the disk when this comes back.
  public func append<T: Encodable>(_ id: String, _ name: String, _ x: T) throws { try Self.lock.withLock { try Journal.append(x, to: place(id, name)) } }
  public func cutName(from: Double, to: Double) throws -> String {
    guard from.isFinite, to.isFinite, from >= 0, to > from, to < 1_000_000 else { throw SoundError("BAD_STRETCH", "This stretch cannot be cut.") }
    return "cut-\(Int((from * 1000).rounded()))-\(Int((to * 1000).rounded())).wav"
  }
  private func cut(_ id: String, _ name: String) throws -> URL {
    guard name.range(of: "^cut-[0-9]+-[0-9]+\\.wav$", options: .regularExpression) != nil else { throw SoundError("NOT_A_CUT", "Only a piece that was cut can be read or removed.") }
    return try file(id, name)
  }
  public func bytes(_ id: String, _ name: String) throws -> Data { try Data(contentsOf: cut(id, name)) }
  /// Removes a piece that was cut; one that is gone already is no fault.
  public func drop(_ id: String, _ name: String) throws { let u = try cut(id, name); if files.fileExists(atPath: u.path) { try files.removeItem(at: u) } }
  public func remove(_ id: String) throws { let u = try at(id); try Self.lock.withLock { Self.gone.insert(u.path); if files.fileExists(atPath: u.path) { try files.removeItem(at: u) } } }
  /// Every class and the coach's voice. A fault with one does not leave the other where it is.
  public func removeAll() throws {
    Self.lock.lock(); defer { Self.lock.unlock() }; for id in classes() { Self.gone.insert(try at(id).path) }
    let faults = [root, voice].compactMap { u -> Error? in do { if files.fileExists(atPath: u.path) { try files.removeItem(at: u) }; return nil } catch { return error } }
    if let e = faults.first { throw e }; try protect()
  }

  /// Stands in the folder from the start to the end of the recording; found later, the class was cut off.
  public func mark(_ id: String) throws { try Data().write(to: make(id).appendingPathComponent(Self.mark)) }
  public func unmark(_ id: String) { if let u = try? at(id) { try? files.removeItem(at: u.appendingPathComponent(Self.mark)) } }
  /// Closes every class that was cut off by a kill or a crash. `except`: the one that is recording now.
  public func recover(except running: String?) throws -> [String] {
    try classes().filter { id in
      guard id != running, files.fileExists(atPath: try at(id).appendingPathComponent(Self.mark).path) else { return false }
      try Journal.repair(at(id)); unmark(id); return true
    }
  }
}
