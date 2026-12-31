#if canImport(Speech)
import AVFoundation
import ListenerRecorder
import Speech

/// Apple's two tools on the phone itself, SpeechTranscriber (iOS 26) and the older DictationTranscriber. They get our own recording, never the microphone.
@available(iOS 26.0, macOS 26.0, *)
final class Apple: PhoneEngine {
  enum Tool: String { case speech = "SpeechTranscriber", dictation = "DictationTranscriber" }
  private let tool: Tool
  init(_ tool: Tool) { self.tool = tool }

  /// The phone's own lists, read afresh each time.
  func lists() async -> (supported: [String], installed: [String]) {
    let s: [Locale], i: [Locale]
    switch tool {
    case .speech: guard SpeechTranscriber.isAvailable else { return ([], []) }; s = await SpeechTranscriber.supportedLocales; i = await SpeechTranscriber.installedLocales
    case .dictation: s = await DictationTranscriber.supportedLocales; i = await DictationTranscriber.installedLocales
    }
    return (s.map { $0.identifier(.bcp47) }.sorted(), i.map { $0.identifier(.bcp47) }.sorted())
  }
  private func locale(_ language: String) async throws -> String {
    let all = await lists().supported; if all.isEmpty { throw Never_("This phone does not have Apple's \(tool.rawValue).") }
    guard let l = Languages.pick(language, all) else { throw Never_(language == "hi" ? "Apple's \(tool.rawValue) has no Hindi on this phone." : "Apple's \(tool.rawValue) does not have this language on this phone.") }
    return l
  }
  private static func speech(_ l: Locale) -> SpeechTranscriber { SpeechTranscriber(locale: l, transcriptionOptions: [], reportingOptions: [.volatileResults], attributeOptions: [.audioTimeRange, .transcriptionConfidence]) }
  private static func dictation(_ l: Locale) -> DictationTranscriber { DictationTranscriber(locale: l, contentHints: [.farField], transcriptionOptions: [.punctuation], reportingOptions: [.volatileResults, .frequentFinalization], attributeOptions: [.audioTimeRange, .transcriptionConfidence]) }
  /// Just as it hears later: iOS says for exactly this shape whether its files are there.
  private func module(_ l: String) -> any SpeechModule { switch tool { case .speech: return Self.speech(Locale(identifier: l)); case .dictation: return Self.dictation(Locale(identifier: l)) } }

  /// The languages a class can need that are not on the phone yet.
  func missing() async -> [String] {
    var out: [String] = []
    for l in Languages.wanted(await lists().supported) { let state = await AssetInventory.status(forModules: [module(l)]); if state != .installed { out.append(l) } }
    return out
  }
  /// After a tap only: the languages come once from Apple and are kept by iOS; nothing of ours is sent. `part`: 0 to 1.
  func download(_ part: @escaping (Double) -> Void) async throws {
    let all = await missing(); if all.isEmpty { return }
    guard let r = try await AssetInventory.assetInstallationRequest(supporting: all.map { module($0) }) else { return }
    let watch = r.progress.observe(\.fractionCompleted, options: [.initial]) { p, _ in part(min(1, max(0, p.fractionCompleted))) }; defer { watch.invalidate() }
    try await r.downloadAndInstall()
  }

  func name(_ language: String) async throws -> String { "Apple \(tool.rawValue), \(try await locale(language))" }

  func hear(_ source: Source, language: String, names: [String], found: @escaping (Heard) -> Void) async throws {
    let id = try await locale(language), locale = Locale(identifier: id)
    let state = await AssetInventory.status(forModules: [module(id)]); guard state == .installed else { throw Never_("Apple's \(id) must first be downloaded.") }
    _ = try? await AssetInventory.reserve(locale: locale) // so that iOS does not take the files away
    switch tool {
    case .speech:
      let t = Self.speech(locale)
      try await run(t, source, names) { for try await r in t.results { found(Self.heard(r.text, r.range, r.isFinal)) } }
    case .dictation:
      let t = Self.dictation(locale)
      try await run(t, source, names) { for try await r in t.results { found(Self.heard(r.text, r.range, r.isFinal)) } }
    }
  }

  private func run(_ module: any SpeechModule, _ source: Source, _ names: [String], _ results: @escaping () async throws -> Void) async throws {
    guard let format = await SpeechAnalyzer.bestAvailableAudioFormat(compatibleWith: [module]) else { throw Never_("Apple's \(tool.rawValue) takes no sound on this phone.") }
    let analyzer = SpeechAnalyzer(modules: [module]), context = AnalysisContext(); context.contextualStrings[.general] = names; try await analyzer.setContext(context)
    let feed = Feed(source, format)
    // Asked for by the analyzer, so an hour is never in memory at once.
    let input = AsyncStream<AnalyzerInput>(unfolding: { await feed.next() })
    let reading = Task { try await results() }
    try await withTaskCancellationHandler {
      do {
        if let last = try await analyzer.analyzeSequence(input) { try await analyzer.finalizeAndFinish(through: last) } else { await analyzer.cancelAndFinishNow() }
        try await reading.value; try Task.checkCancellation()
      } catch { await analyzer.cancelAndFinishNow(); reading.cancel(); throw error }
    } onCancel: { reading.cancel(); Task { await analyzer.cancelAndFinishNow() } }
  }

  /// Turns our samples into the shape Apple wants, each with its place in the class.
  private final class Feed: @unchecked Sendable {
    private let source: Source, format: AVAudioFormat, converter: AVAudioConverter?; private var at: Int
    init(_ s: Source, _ f: AVAudioFormat) { source = s; format = f; at = Int((s.from * Double(RATE)).rounded()); let ours = pcmBuffer([]).format; converter = f == ours ? nil : AVAudioConverter(from: ours, to: f) }
    func next() async -> AnalyzerInput? {
      guard let s = await source.next() else { return nil }
      let b = pcmBuffer(s[...]), start = CMTime(value: CMTimeValue(at), timescale: CMTimeScale(RATE)); at += s.count
      guard let c = converter else { return AnalyzerInput(buffer: b, bufferStartTime: start) }
      var given = false, e: NSError?
      guard let out = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: AVAudioFrameCount(Double(s.count) * format.sampleRate / Double(RATE)) + 1024) else { return nil }
      c.convert(to: out, error: &e) { _, state in if given { state.pointee = .noDataNow; return nil }; given = true; state.pointee = .haveData; return b }
      return AnalyzerInput(buffer: out, bufferStartTime: start)
    }
  }

  static func heard(_ text: AttributedString, _ range: CMTimeRange, _ final: Bool) -> Heard {
    var words: [Word] = []
    for run in text.runs {
      let r = run.audioTimeRange ?? range, said = String(text[run.range].characters).split(whereSeparator: \.isWhitespace), step = r.duration.seconds / Double(max(1, said.count))
      // One run is mostly one word; more than one share its time evenly.
      for (i, w) in said.enumerated() { words.append(Word(String(w), r.start.seconds + step * Double(i), r.start.seconds + step * Double(i + 1), run.transcriptionConfidence)) }
    }
    return Heard(words: words, to: range.end.seconds, final: final)
  }
}
#endif
