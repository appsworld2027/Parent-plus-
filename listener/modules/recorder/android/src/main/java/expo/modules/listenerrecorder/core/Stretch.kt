package expo.modules.listenerrecorder

import java.io.File

/** Sound of any stretch of a class, from the right files. `delay`: how many samples late the encoder gives its sound. */
class Stretch(private val dir: File, private val pieces: List<Piece>, private val open: () -> Decoder, private val delay: Int, private val load: (File) -> ByteArray = { if (it.isFile) it.readBytes() else ByteArray(0) }) {
  /** Gives exactly `count` samples to `sink`, in parts; what no file holds is silence. The sink answers false to end it. */
  fun read(from: Long, count: Long, sink: (ShortArray) -> Boolean) {
    val start = from + delay; val end = start + count
    var next = start; var on = true // next sample to give
    var decoder: Decoder? = null; var made = 0L; var due = 0L // places of the decoder's next sample and of the end of what it was given
    fun give(s: ShortArray) { if (on && s.isNotEmpty()) { next += s.size; on = sink(s) } }
    fun zeros(until: Long) { while (on && next < minOf(until, end)) give(ShortArray(minOf(FRAME.toLong(), minOf(until, end) - next).toInt())) }
    fun got(s: ShortArray) { val at = made; made += s.size; val a = maxOf(next, at); val b = minOf(end, made); if (b > a) give(if (a == at && b == made) s else s.copyOfRange((a - at).toInt(), (b - at).toInt())) }
    fun finish() { decoder?.let { d -> decoder = null; try { d.finish(::got) } finally { d.close() }; zeros(due) } }
    try {
      for (p in pieces) {
        if (!on || next >= end) break
        // Two frames earlier than asked: the first frame after an opening is not clean.
        if (p.end <= start - WARM) continue
        if (p.first >= end) break
        val frames = Adts.scan(load(File(dir, p.file))).frames
        for ((i, f) in frames.withIndex()) {
          val at = p.first + i * FRAME; if (at + FRAME <= start - WARM) continue
          if (!on || at >= end || at >= p.end) break
          if (decoder != null && at != due) finish()
          if (decoder == null) { zeros(at); decoder = open(); made = at }
          due = at + FRAME; decoder!!.push(f, ::got)
        }
      }
      if (on) finish()
      zeros(end)
    } finally { decoder?.close() }
  }
  companion object {
    private const val WARM = 2L * FRAME
    /** How far the sound in the closed files reaches. Until the class is closed, the last `delay` samples of a file are still in the encoder.
     *  The ledger is read first: it says "stopped" only when the last line of the journal is written. */
    fun end(dir: File, delay: Int): Long { val closed = Ledger.read(dir)?.state == "stopped"; val end = Journal(dir).pieces().lastOrNull()?.end ?: 0; return if (closed) end else maxOf(0L, end - delay) }
  }
}

object Delay {
  /** Samples between a sound going in and coming out of this phone's encoder and decoder, found with a click. 0 when it cannot be measured. */
  fun measure(encoder: () -> Encoder, decoder: () -> Decoder): Int = try {
    val frames = ArrayList<ByteArray>(); val at = 8 * FRAME; val sound = ShortArray(24 * FRAME); for (i in 0 until 64) sound[at + i] = (24_000 * Math.sin(Math.PI * i / 64)).toInt().toShort()
    encoder().let { e -> try { e.encode(sound) { frames.add(it) }; e.finish { frames.add(it) } } finally { e.close() } }
    var place = 0; var best = 0; var where = 0
    val look = { s: ShortArray -> for (v in s) { val a = kotlin.math.abs(v.toInt()); if (a > best) { best = a; where = place }; place++ } }
    decoder().let { d -> try { frames.forEach { d.push(it, look) }; d.finish(look) } finally { d.close() } }
    (where - (at + 32)).takeIf { best > 2_000 && it in 0..8 * FRAME } ?: 0
  } catch (_: Exception) { 0 }
}
