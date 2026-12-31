import AVFoundation
import UIKit

struct Meter: Encodable { let at: Double, battery: Double, charging: Bool, heat: String, memoryMb: Double }

/// The one microphone of the app and the state of the class that is being recorded. Everything in here happens on `queue`.
public final class Microphone {
  public static let shared = Microphone()
  /// A call longer than this ends the class.
  private static let longest = 3600.0
  private let queue = DispatchQueue(label: "listener.recorder", qos: .userInitiated), folder = Folder.phone, session = AVAudioSession.sharedInstance(), clock = ContinuousClock()
  private var engine: AVAudioEngine?, recording: Recording?, classId: String?, state = "idle", reason: String?, level = 0.0, seconds = 0.0, missing = 0.0
  private var heard: ContinuousClock.Instant, told: ContinuousClock.Instant, measured: ContinuousClock.Instant?, timer: DispatchSourceTimer?, seen: [NSObjectProtocol] = []
  /// Counts the starts of the microphone: sound of an older one is not taken.
  private var turn = 0
  var onStatus: (([String: Any]) -> Void)?

  private init() { heard = clock.now; told = clock.now; listen() }

  // MARK: asked from outside
  var status: [String: Any] { queue.sync { now() } }
  /// The class that is recording now, for the engines and for recovery.
  public var running: String? { queue.sync { recording == nil ? nil : classId } }

  func start(_ id: String) throws { try queue.sync { try begin(id) } }
  func stop() { queue.sync { end("asked") } }

  private func begin(_ id: String) throws {
    guard recording == nil else { throw SoundError("BUSY", "A class is being recorded already.") }
    guard Self.permission() == "granted" else { reason = "refused"; state = "stopped"; tell(); throw SoundError("REFUSED", "The microphone is not allowed.") }
    if roomLeft() < 100_000_000 { reason = "phone-full"; state = "stopped"; tell(); throw SoundError("PHONE_FULL", "The phone is full. A class needs about 15 MB; free some space first.") }
    let dir = try folder.make(id), _ = try folder.recover(except: nil), r = try Recording(dir); try folder.mark(id)
    do { try open() } catch { close(); folder.unmark(id); reason = "error"; state = "stopped"; tell(); throw SoundError("NO_MICROPHONE", "The microphone did not start. Is a call going on?") }
    recording = r; classId = id; state = "recording"; reason = nil; seconds = 0; missing = 0; level = 0; heard = clock.now; measured = nil
    let t = DispatchSource.makeTimerSource(queue: queue); t.schedule(deadline: .now() + 1, repeating: 2); t.setEventHandler { [weak self] in self?.watch() }; t.resume(); timer = t
    measure(); tell()
  }

  private func end(_ why: String) {
    guard let r = recording, let id = classId else { return }
    timer?.cancel(); timer = nil; close()
    var last = why
    do { if state == "silenced", away() <= Self.longest { try r.silence(Int(away() * Double(RATE))) }; try r.finish() } catch { if why == "asked" { last = failure(error) } }
    _ = try? folder.recover(except: nil) // takes the mark away, and closes the last piece if the phone was too full to do it above
    seconds = r.seconds; missing = r.missing; recording = nil; state = "stopped"; reason = last; level = 0
    measure(id, always: true); try? session.setActive(false, options: .notifyOthersOnDeactivation)
    tell()
  }

  // MARK: the microphone
  private func open() throws {
    // Mixing: music or a video in another app does not take the microphone away. The phone's own microphone, never a headset's.
    try session.setCategory(.playAndRecord, mode: .default, options: [.mixWithOthers, .defaultToSpeaker])
    try? session.setPrefersNoInterruptionsFromSystemAlerts(true); try session.setActive(true)
    if let own = session.availableInputs?.first(where: { $0.portType == .builtInMic }) { try? session.setPreferredInput(own) }
    let e = AVAudioEngine(), input = e.inputNode, from = input.outputFormat(forBus: 0)
    guard from.sampleRate > 0, from.channelCount > 0, let to = AVAudioFormat(commonFormat: .pcmFormatInt16, sampleRate: Double(RATE), channels: 1, interleaved: true), let c = AVAudioConverter(from: from, to: to) else { throw SoundError("NO_MICROPHONE", "There is no microphone.") }
    turn += 1; let mine = turn
    input.installTap(onBus: 0, bufferSize: 4096, format: from) { [weak self] b, _ in
      var given = false, e: NSError?
      guard let out = AVAudioPCMBuffer(pcmFormat: to, frameCapacity: AVAudioFrameCount(Double(b.frameLength) * Double(RATE) / from.sampleRate) + 64) else { return }
      c.convert(to: out, error: &e) { _, s in if given { s.pointee = .noDataNow; return nil }; given = true; s.pointee = .haveData; return b }
      guard e == nil, out.frameLength > 0 else { return }
      let samples = Array(UnsafeBufferPointer(start: out.int16ChannelData![0], count: Int(out.frameLength))); self?.queue.async { self?.take(samples, mine) }
    }
    e.prepare(); do { try e.start() } catch { input.removeTap(onBus: 0); throw error }
    engine = e
  }
  private func close() { turn += 1; engine?.inputNode.removeTap(onBus: 0); engine?.stop(); engine = nil }

  private func take(_ s: [Int16], _ mine: Int) {
    guard mine == turn, state == "recording", let r = recording else { return }
    heard = clock.now
    do { try r.add(s) } catch { return end(failure(error)) }
    let power = s.reduce(0.0) { $0 + Double($1) * Double($1) } / Double(s.count), db = 10 * log10(max(power, 1) / (32768 * 32768))
    level = min(1, max(0, (db + 60) / 60)); if clock.now - told > .milliseconds(400) { tell() }
  }

  private func away() -> Double { let d = heard.duration(to: clock.now).components; return Double(d.seconds) + Double(d.attoseconds) / 1e18 }
  /// A call, an alarm or another app has the microphone.
  private func lose() { guard state == "recording" else { return }; close(); state = "silenced"; level = 0; tell() }
  /// Tries to take the microphone back. The time away becomes silence, so that every second of the class keeps its place.
  private func again() {
    guard state == "silenced", let r = recording else { return }
    if away() > Self.longest { return end("microphone-lost") }
    do { try open() } catch { return close() } // the next try comes from the timer, or when the app is opened
    do { try r.silence(Int(away() * Double(RATE))) } catch { return end(failure(error)) }
    heard = clock.now; state = "recording"; tell()
  }
  private func watch() {
    guard recording != nil else { return }
    if state == "recording", away() > 3 { lose() }
    if state == "silenced" { again(); tell() }
    if roomLeft() < 20_000_000 { return end("phone-full") }
    if let m = measured, clock.now - m < .seconds(60) { return }; measure()
  }

  // MARK: what iOS says
  private func listen() {
    func on(_ n: Notification.Name, _ f: @escaping (Notification) -> Void) { seen.append(NotificationCenter.default.addObserver(forName: n, object: nil, queue: nil) { note in f(note) }) }
    let lose: () -> Void = { [weak self] in self?.queue.async { self?.lose() } }, again: () -> Void = { [weak self] in self?.queue.async { self?.again() } }
    on(AVAudioSession.interruptionNotification) { n in
      let type = (n.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt).flatMap(AVAudioSession.InterruptionType.init(rawValue:)); if type == .began { lose() } else { again() }
    }
    // iOS 27 can miss the end of a call in the older message; these two say it as it is.
    if #available(iOS 27.0, *) {
      on(AVAudioSession.didBecomeInactiveNotification) { n in if (n.userInfo?[AVAudioSession.deactivationContextKey] as? AVAudioSession.DeactivationContext)?.source == .system { lose() } }
      on(AVAudioSession.resumptionRecommendationNotification) { _ in again() }
    }
    on(UIApplication.didBecomeActiveNotification) { _ in again() }
    // A headset plugged in or out, or the sound service started anew: the old engine is dead, a new one goes on at once.
    on(.AVAudioEngineConfigurationChange) { [weak self] n in self?.queue.async { if let e = self?.engine, n.object as? AVAudioEngine === e { self?.lose(); self?.again() } } }
    on(AVAudioSession.mediaServicesWereResetNotification) { _ in lose(); again() }
  }

  private func now() -> [String: Any] {
    let out = state == "silenced" ? away() : 0
    return ["state": state, "classId": classId ?? NSNull(), "seconds": (recording?.seconds ?? seconds) + out, "missing": (recording?.missing ?? missing) + out, "level": level, "reason": reason ?? NSNull()]
  }
  private func tell() { told = clock.now; onStatus?(now()) }
  private func failure(_ e: Error) -> String { roomLeft() < 20_000_000 || (e as NSError).code == NSFileWriteOutOfSpaceError ? "phone-full" : "error" }
  private func roomLeft() -> Int64 { (try? URL(fileURLWithPath: NSHomeDirectory()).resourceValues(forKeys: [.volumeAvailableCapacityForImportantUsageKey]))?.volumeAvailableCapacityForImportantUsage ?? .max }

  /// Battery in percent (-1: unknown), heat and memory, once a minute.
  private func measure(_ id: String? = nil, always: Bool = false) {
    guard let id = id ?? classId, let u = try? folder.at(id).appendingPathComponent("meters.jsonl") else { return }
    measured = clock.now; let at = recording?.seconds ?? seconds
    DispatchQueue.main.async { [weak self] in
      let d = UIDevice.current; d.isBatteryMonitoringEnabled = true; let battery = d.batteryLevel < 0 ? -1 : Double((d.batteryLevel * 100).rounded()), charging = d.batteryState == .charging || d.batteryState == .full
      let heat: String; switch ProcessInfo.processInfo.thermalState { case .nominal: heat = "none"; case .fair: heat = "light"; case .serious: heat = "severe"; case .critical: heat = "critical"; @unknown default: heat = "unknown" }
      self?.queue.async {
        guard let self, always || self.classId == id, FileManager.default.fileExists(atPath: u.deletingLastPathComponent().path) else { return }
        try? Journal.append(Meter(at: at, battery: battery, charging: charging, heat: heat, memoryMb: Self.memory()), to: u)
        // iOS switches off without a word at the very end: close the class properly before that.
        if self.recording != nil, !charging, battery >= 0, battery <= 2 { self.end("battery") }
      }
    }
  }
  private static func memory() -> Double {
    var info = task_vm_info_data_t(), n = mach_msg_type_number_t(MemoryLayout<task_vm_info_data_t>.size / MemoryLayout<natural_t>.size)
    let ok = withUnsafeMutablePointer(to: &info) { $0.withMemoryRebound(to: integer_t.self, capacity: Int(n)) { task_info(mach_task_self_, task_flavor_t(TASK_VM_INFO), $0, &n) } }
    return ok == KERN_SUCCESS ? (Double(info.phys_footprint) / 1_048_576).rounded() : 0
  }

  // MARK: the permission
  static func permission() -> String {
    switch AVCaptureDevice.authorizationStatus(for: .audio) { case .authorized: "granted"; case .notDetermined: "refused"; default: "blocked" } // blocked: iOS asks only once, then only its Settings help
  }
  static func ask() async -> String { _ = await AVCaptureDevice.requestAccess(for: .audio); return permission() }
}
