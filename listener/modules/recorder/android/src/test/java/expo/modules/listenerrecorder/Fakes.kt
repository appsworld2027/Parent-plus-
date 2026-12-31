package expo.modules.listenerrecorder

import java.io.File
import java.nio.file.Files

fun folder(): File = Files.createTempDirectory("recorder").toFile().also { it.deleteOnExit() }

/** Stands for the phone's AAC encoder: a frame holds its 1,024 samples as they are, and like a real encoder the sound comes out `delay` samples late. */
class FakeEncoder(delay: Int = 0, private val breakAfter: Int = Int.MAX_VALUE) : Encoder {
  private val held = ArrayDeque<Short>().apply { repeat(delay) { add(0) } }
  private var calls = 0
  var closed = false
  override fun encode(samples: ShortArray, out: (ByteArray) -> Unit) {
    if (++calls > breakAfter) throw IllegalStateException("the codec was taken away")
    samples.forEach { held.add(it) }
    while (held.size >= FRAME) out(frame())
  }
  override fun finish(out: (ByteArray) -> Unit) { while (held.isNotEmpty()) out(frame()) }
  override fun close() { closed = true }
  private fun frame(): ByteArray { val b = ByteArray(FRAME * 2); for (i in 0 until FRAME) { val v = (held.removeFirstOrNull() ?: 0).toInt(); b[2 * i] = v.toByte(); b[2 * i + 1] = (v shr 8).toByte() }; return b }
}

/** Gives its sound two frames late, as a real decoder does, and all of it at the end. */
class FakeDecoder : Decoder {
  private val held = ArrayDeque<ShortArray>()
  override fun push(frame: ByteArray, out: (ShortArray) -> Unit) { held.add(ShortArray(FRAME) { ((frame[2 * it].toInt() and 255) or (frame[2 * it + 1].toInt() shl 8)).toShort() }); if (held.size > 2) out(held.removeFirst()) }
  override fun finish(out: (ShortArray) -> Unit) { while (held.isNotEmpty()) out(held.removeFirst()) }
  override fun close() {}
}

/** Sound in which every sample tells its own place, never zero. */
fun mark(sample: Long): Short = (sample % 30_011 + 1).toInt().toShort()

class FakeClock { var ms = 1_000L; val now = { ms }; val sleep = { n: Long -> ms += n } }

/** A microphone on a clock of its own. `script` may change the sound, answer null for a lost microphone, or move the clock. */
class FakeMic(private val clock: FakeClock, private val script: (chunk: Int, sound: ShortArray) -> ShortArray? = { _, s -> s }, private val hidden: (chunk: Int) -> Boolean = { false }, private val at: LongArray = longArrayOf(0, 0)) : Source {
  override var silenced = false; override var waited = true; var closed = false
  override fun read(): ShortArray? {
    val chunk = at[1].toInt(); clock.ms += 100
    silenced = hidden(chunk)
    val first = at[0]; at[0] += 1_600; at[1]++
    return script(chunk, ShortArray(1_600) { if (silenced) 0 else mark(first + it) })
  }
  override fun close() { closed = true }
}

/** The engines hear on threads of their own: waits until it is so. */
fun until(what: String, ok: () -> Boolean) { val end = System.nanoTime() + 10_000_000_000L; while (!ok()) { if (System.nanoTime() > end) throw AssertionError("It did not come to this: $what"); Thread.sleep(2) } }

/** Runs a whole class with fakes. */
class Run(val dir: File = folder(), val clock: FakeClock = FakeClock(), chunks: Int = 100, delay: Int = 0, val free: () -> Long = { 1_000_000_000L }, call: () -> Boolean = { false }, look: () -> Long = free, source: ((Int) -> Source)? = null, encoder: ((Int) -> Encoder)? = null, onTell: (ClassRecorder, Progress) -> Unit = { _, _ -> }) {
  val told = mutableListOf<Progress>(); var sources = 0; var encoders = 0
  lateinit var recorder: ClassRecorder
  val reason: StopReason
  init {
    recorder = ClassRecorder("class-1", dir, { val n = sources++; source?.invoke(n) ?: FakeMic(clock) }, { val n = encoders++; encoder?.invoke(n) ?: FakeEncoder(delay) }, free, clock.now, clock.sleep, call, look) { p -> told.add(p); onTell(recorder, p); if (told.size >= chunks) recorder.ask(StopReason.ASKED) }
    reason = recorder.run()
  }
  val pieces get() = Journal(dir).pieces()
}

fun hear(dir: File, from: Long, count: Long, delay: Int = 0, load: (File) -> ByteArray = { if (it.exists()) it.readBytes() else ByteArray(0) }): ShortArray {
  val out = ArrayList<Short>(); Stretch(dir, Journal(dir).pieces(), { FakeDecoder() }, delay, load).read(from, count) { s -> s.forEach { out.add(it) }; true }; return out.toShortArray()
}
