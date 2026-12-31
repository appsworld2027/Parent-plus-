import AVFoundation

/// Plays a class from any second on, across its files without a gap.
final class Player {
  static let shared = Player()
  private static let step = 4.0
  private let queue = DispatchQueue(label: "listener.player", qos: .userInitiated)
  private var engine: AVAudioEngine?, node: AVAudioPlayerNode?, timer: DispatchSourceTimer?, id = "", from = 0.0, to = 0.0, next = 0.0, turn = 0, at = 0.0
  var onPlay: ((Double, Bool) -> Void)?

  func play(_ classId: String, from start: Double, to end: Double?) throws {
    guard Microphone.shared.running == nil else { throw SoundError("RECORDING", "A class is being recorded. Listen when it has ended.") }
    try queue.sync {
      halt(); let all = Journal.read(try Folder.phone.at(classId)).last?.to ?? 0
      id = classId; from = max(0, start); to = min(end ?? all, all); next = from; at = from; guard to > from else { throw SoundError("BAD_STRETCH", "There is no sound here.") }
      let s = AVAudioSession.sharedInstance(); try s.setCategory(.playback); try s.setActive(true)
      let e = AVAudioEngine(), n = AVAudioPlayerNode(); e.attach(n); e.connect(n, to: e.mainMixerNode, format: AVAudioFormat(standardFormatWithSampleRate: Double(RATE), channels: 1))
      engine = e; node = n; turn += 1; do { try fill(); try fill(); try e.start() } catch { halt(); throw error }
      n.play(); let t = DispatchSource.makeTimerSource(queue: queue); t.schedule(deadline: .now(), repeating: 0.2); t.setEventHandler { [weak self] in self?.tick() }; t.resume(); timer = t
    }
  }
  func pause() { queue.sync { if node != nil { halt(); onPlay?(at, false) } } }

  private func halt() { turn += 1; timer?.cancel(); timer = nil; node?.stop(); engine?.stop(); node = nil; engine = nil }
  /// Puts the next few seconds behind those that play now.
  private func fill() throws {
    guard let n = node, next < to else { return }
    let end = min(to, next + Self.step), s = try Sound.samples(.phone, id, from: next, to: end), mine = turn; next = end; guard !s.isEmpty else { return }
    let b = AVAudioPCMBuffer(pcmFormat: AVAudioFormat(standardFormatWithSampleRate: Double(RATE), channels: 1)!, frameCapacity: AVAudioFrameCount(s.count))!
    for i in s.indices { b.floatChannelData![0][i] = Float(s[i]) / 32768 }; b.frameLength = AVAudioFrameCount(s.count)
    n.scheduleBuffer(b) { [weak self] in self?.queue.async { if let self, self.turn == mine { try? self.fill() } } }
  }
  private func tick() {
    guard let n = node else { return }
    if engine?.isRunning != true { halt(); onPlay?(at, false); return } // a call
    if let t = n.lastRenderTime, let p = n.playerTime(forNodeTime: t) { at = min(to, max(at, from + Double(p.sampleTime) / p.sampleRate)) }
    if at >= to { halt(); onPlay?(to, false) } else { onPlay?(at, true) }
  }
}
