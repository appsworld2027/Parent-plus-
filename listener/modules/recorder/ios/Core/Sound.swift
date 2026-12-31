#if canImport(AVFoundation)
import AVFoundation

private let pcm = AVAudioFormat(commonFormat: .pcmFormatInt16, sampleRate: Double(RATE), channels: 1, interleaved: true)!
/// Any small buffer of ours.
public func pcmBuffer(_ s: ArraySlice<Int16>) -> AVAudioPCMBuffer {
  let b = AVAudioPCMBuffer(pcmFormat: pcm, frameCapacity: AVAudioFrameCount(max(1, s.count)))!
  s.withUnsafeBufferPointer { if let p = $0.baseAddress { b.int16ChannelData![0].update(from: p, count: s.count) } }
  b.frameLength = AVAudioFrameCount(s.count); return b
}
private func aacFormat() -> AVAudioFormat {
  var d = AudioStreamBasicDescription(mSampleRate: Double(RATE), mFormatID: kAudioFormatMPEG4AAC, mFormatFlags: AudioFormatFlags(MPEG4ObjectID.AAC_LC.rawValue), mBytesPerPacket: 0, mFramesPerPacket: UInt32(Adts.samples), mBytesPerFrame: 0, mChannelsPerFrame: 1, mBitsPerChannel: 0, mReserved: 0)
  return AVAudioFormat(streamDescription: &d)!
}

/// One encoder for the whole class, so that its files join without a gap.
final class Encoder {
  private let c: AVAudioConverter
  /// Apple's converter does not keep the buffer it was given: it must live until the next one is asked for.
  private var held: AVAudioPCMBuffer?
  init() throws {
    guard let c = AVAudioConverter(from: pcm, to: aacFormat()) else { throw SoundError("NO_ENCODER", "This phone cannot compress the sound.") }
    c.bitRate = 32000; self.c = c
  }
  /// nil: the sound is over; the rest comes out.
  func add(_ s: [Int16]?) throws -> [Data] {
    var input = s.map { pcmBuffer($0[...]) }, out: [Data] = []
    while true {
      let b = AVAudioCompressedBuffer(format: c.outputFormat, packetCapacity: 16, maximumPacketSize: c.maximumOutputPacketSize); var e: NSError?
      let status = c.convert(to: b, error: &e) { _, state in
        if let x = input { self.held = x; input = nil; state.pointee = .haveData; return x }
        state.pointee = s == nil ? .endOfStream : .noDataNow; return nil
      }
      if let e { throw e }
      for i in 0..<Int(b.packetCount) { let p = b.packetDescriptions![i]; out.append(Data(bytes: b.data + Int(p.mStartOffset), count: Int(p.mDataByteSize))) }
      if status != .haveData || b.packetCount == 0 { return out }
    }
  }
}

/// The clock and the files of a running class. Every sample is counted, also those a call took away.
final class Recording {
  private let writer: PieceWriter, encoder = try? Encoder()
  private var lost = 0
  private(set) var samples = 0
  var seconds: Double { Double(samples) / Double(RATE) }
  var missing: Double { Double(lost) / Double(RATE) }
  init(_ dir: URL) throws { writer = try PieceWriter(dir); samples = writer.start; if encoder == nil { throw SoundError("NO_ENCODER", "This phone cannot compress the sound.") } }
  private func put(_ s: [Int16]?, silenced: Bool) throws {
    for f in try encoder!.add(s) { try writer.add(f, silenced: silenced) }; samples += s?.count ?? 0
  }
  func add(_ s: [Int16]) throws { if !s.isEmpty { try put(s, silenced: false) } }
  /// The microphone was away for so many samples.
  func silence(_ n: Int) throws {
    var left = n; let quiet = [Int16](repeating: 0, count: RATE)
    while left > 0 { let k = min(left, RATE); try put(Array(quiet[0..<k]), silenced: true); left -= k; lost += k }
  }
  func finish() throws { try put(nil, silenced: false); try writer.finish() }
}

public enum Sound {
  /// Samples that Apple's encoder puts before the first one.
  static let delay = 2112
  /// The samples of a stretch, from the files. What is not there (yet) is quiet.
  public static func samples(_ folder: Folder, _ id: String, from: Double, to: Double) throws -> [Int16] {
    guard from.isFinite, to.isFinite, from >= 0, to > from, to - from <= 7200 else { throw SoundError("BAD_STRETCH", "This stretch cannot be opened.") }
    let dir = try folder.at(id), start = Int((from * Double(RATE)).rounded()), count = Int((to * Double(RATE)).rounded()) - start
    // Two frames more at the beginning: each needs the one before it to sound right.
    let first = max(0, (start + delay) / Adts.samples - 2), last = (start + count + delay) / Adts.samples
    var packets: [Data] = [], begun: Int?
    for p in Journal.read(dir) {
      let at = Int((p.from * Double(RATE) / Double(Adts.samples)).rounded()), end = Int((p.to * Double(RATE) / Double(Adts.samples)).rounded()); guard end > first, at <= last else { continue }
      let d = try Data(contentsOf: dir.appendingPathComponent(p.file))
      for (i, r) in Adts.frames(in: d).enumerated() where at + i >= first && at + i <= last { if begun == nil { begun = at + i }; packets.append(d.subdata(in: r)) }
    }
    var out = [Int16](repeating: 0, count: count); guard let begun else { return out }
    let decoded = try decode(packets), shift = begun * Adts.samples - delay - start // where the first decoded sample stands in `out`
    for i in max(0, -shift)..<max(max(0, -shift), min(decoded.count, count - shift)) { out[i + shift] = decoded[i] }
    return out
  }
  public static func cut(_ folder: Folder, _ id: String, from: Double, to: Double) throws -> String {
    let name = try folder.cutName(from: from, to: to); try Wav.write(samples(folder, id, from: from, to: to), to: folder.at(id).appendingPathComponent(name)); return name
  }
  private static func decode(_ packets: [Data]) throws -> [Int16] {
    guard let c = AVAudioConverter(from: aacFormat(), to: pcm) else { throw SoundError("NO_DECODER", "This phone cannot open the sound.") }
    c.primeMethod = .none
    var next = 0, out: [Int16] = [], held: AVAudioCompressedBuffer? /* as in Encoder */; defer { withExtendedLifetime(held) {} }; out.reserveCapacity(packets.count * Adts.samples)
    while true {
      let b = AVAudioPCMBuffer(pcmFormat: pcm, frameCapacity: 16384)!; var e: NSError?
      let status = c.convert(to: b, error: &e) { _, state in
        guard next < packets.count else { state.pointee = .endOfStream; return nil }
        let p = packets[next], x = AVAudioCompressedBuffer(format: c.inputFormat, packetCapacity: 1, maximumPacketSize: p.count); next += 1
        p.copyBytes(to: x.data.assumingMemoryBound(to: UInt8.self), count: p.count); x.byteLength = UInt32(p.count); x.packetCount = 1
        x.packetDescriptions![0] = AudioStreamPacketDescription(mStartOffset: 0, mVariableFramesInPacket: 0, mDataByteSize: UInt32(p.count)); held = x; state.pointee = .haveData; return x
      }
      if let e { throw e }
      out.append(contentsOf: UnsafeBufferPointer(start: b.int16ChannelData![0], count: Int(b.frameLength)))
      if status == .endOfStream || b.frameLength == 0 { return out }
    }
  }
}
#endif
