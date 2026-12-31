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
  public init(root: URL) { self.root = root }
  /// The one folder of the app.
  public static let phone = Folder(root: FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("classes", isDirectory: true))

  public func at(_ id: String) throws -> URL {
    guard id.range(of: "^[A-Za-z0-9_-]{1,64}$", options: .regularExpression) != nil else { throw SoundError("BAD_ID", "This class cannot be opened.") }
    return root.appendingPathComponent(id, isDirectory: true)
  }
  /// The folder, made if it is not there.
  public func make(_ id: String) throws -> URL {
    let dir = try at(id); try files.createDirectory(at: dir, withIntermediateDirectories: true)
    #if os(iOS)
    // Not "complete": iOS would then stop the writing as soon as the screen locks.
    for u in [root, dir] { try files.setAttributes([.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication], ofItemAtPath: u.path) }
    #endif
    #if canImport(Darwin)
    var top = root, none = URLResourceValues(); none.isExcludedFromBackup = true; try top.setResourceValues(none)
    #endif
    return dir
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
  /// Whole or not at all. The recorder's own files are not written from outside.
  public func write(_ id: String, _ name: String, _ text: String) throws {
    let u = try file(id, name); guard !Self.ours.contains(name), !name.hasSuffix(".aac") else { throw SoundError("BAD_NAME", "This file belongs to the recorder.") }
    _ = try make(id); try Data(text.utf8).write(to: u, options: .atomic)
  }
  public func cutName(from: Double, to: Double) throws -> String {
    guard from.isFinite, to.isFinite, from >= 0, to > from, to < 1_000_000 else { throw SoundError("BAD_STRETCH", "This stretch cannot be cut.") }
    return "cut-\(Int((from * 1000).rounded()))-\(Int((to * 1000).rounded())).wav"
  }
  public func bytes(_ id: String, _ name: String) throws -> Data {
    guard name.range(of: "^cut-[0-9]+-[0-9]+\\.wav$", options: .regularExpression) != nil else { throw SoundError("NOT_A_CUT", "Only a piece that was cut can be read.") }
    return try Data(contentsOf: file(id, name))
  }
  public func remove(_ id: String) throws { let u = try at(id); if files.fileExists(atPath: u.path) { try files.removeItem(at: u) } }
  public func removeAll() throws { if files.fileExists(atPath: root.path) { try files.removeItem(at: root) } }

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
