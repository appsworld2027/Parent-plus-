package expo.modules.listenerhear.core

import java.io.File

/** The sound of the class as it lies on the phone (the recorder's files). */
interface Recorded { /** Samples that can be read now. */ fun until(): Long; fun samples(first: Long, count: Int): ShortArray; /** Where to go on when nothing can be read at `first`. */ fun past(first: Long): Long = first + 5 * RATE }

/** The same without the places whose sound file is `gone`: they cannot be read, instead of being silence. Sound just before one comes short. */
class Whole(private val files: Recorded, private val gone: () -> List<LongRange>) : Recorded {
  override fun until() = files.until()
  override fun samples(first: Long, count: Int): ShortArray {
    val next = gone().filter { it.first < first + count && it.last >= first }.minOfOrNull { it.first } ?: return files.samples(first, count)
    if (next <= first) throw java.io.IOException("a file is gone")
    return files.samples(first, (next - first).toInt())
  }
  override fun past(first: Long) = gone().firstOrNull { first in it }?.let { it.last + 1 } ?: files.past(first)
}

/** Reads the files ten seconds at a time: each look into them opens the phone's decoder anew, and an engine asks for a tenth of a second. */
class Ahead(private val files: Recorded, seconds: Int = 10) : Recorded {
  private val block = seconds * RATE; private var first = 0L; private var sound = ShortArray(0)
  override fun until() = files.until()
  override fun past(first: Long) = files.past(first)
  @Synchronized override fun samples(first: Long, count: Int): ShortArray {
    if (first < this.first || first + count > this.first + sound.size) {
      val more = minOf(block.toLong(), files.until() - first).toInt()
      // A damaged place in the block: only what was asked for is read, so nothing around it is lost.
      sound = if (more <= count) return files.samples(first, count) else try { files.samples(first, more) } catch (_: Exception) { return files.samples(first, count) }
      this.first = first
      if (sound.size < count) return sound
    }
    val at = (first - this.first).toInt(); return sound.copyOfRange(at, at + count)
  }
}

/** A number that is worked out from files, again only when one of them has changed. */
class Watched(private val files: List<File>, private val work: () -> Long) {
  private var seen: List<Long>? = null; private var last = 0L
  @Synchronized fun get(): Long { val n = files.flatMap { listOf(it.length(), it.lastModified()) }; if (n != seen) { last = work(); seen = n }; return last }
}

/**
 * The sound for one engine, in order, from any place: the last minute from memory, everything older from the files. So a slow or paused engine never holds up the recorder and misses nothing.
 * `add` is called on the recorder's thread: it copies and returns.
 */
class Feed(private val files: Recorded, live: Boolean, seconds: Int = 60) {
  private val ring = if (live) ShortArray(seconds * RATE) else ShortArray(0)
  private var begin = 0L; private var end = 0L
  @Volatile var ended = !live; private set
  /** The files hold all there will ever be. */ @Volatile private var whole = !live
  /** Nothing more is expected; what is there can still be read. `whole` false: we only stop listening, the recorder still writes its last seconds into a file. */
  fun end(whole: Boolean = true) { if (whole) this.whole = true; ended = true }
  /** The same class goes on. */
  fun resume() { whole = false; ended = false }

  @Synchronized fun add(samples: ShortArray, first: Long) {
    if (ring.isEmpty()) return
    // A hole: what lies before it is read from the files.
    if (first != end) { begin = first; end = first }
    var i = maxOf(0, samples.size - ring.size); end += i
    while (i < samples.size) { val at = (end % ring.size).toInt(); val n = minOf(samples.size - i, ring.size - at); samples.copyInto(ring, at, i, i + n); i += n; end += n }
    begin = maxOf(begin, end - ring.size)
  }

  @Synchronized private fun fromMemory(next: Long, most: Int): ShortArray? {
    if (next < begin || next >= end) return null
    val out = ShortArray(minOf(most.toLong(), end - next).toInt())
    for (k in out.indices) out[k] = ring[((next + k) % ring.size).toInt()]
    return out
  }
  @Synchronized private fun memory() = begin to end

  /** The last sample that is there. */
  fun until(): Long = maxOf(files.until(), memory().second)

  /** Where to go on after a place that cannot be read: behind it as far as the files know (five seconds), or where the memory begins again. */
  fun past(next: Long): Long { val (start, stop) = memory(); val on = files.past(next); return if (stop > start && start > next) minOf(start, on) else on }

  /** The next samples from `next`; null: none yet, also while dropped sound is not in a closed file. Throws when the files cannot be read there. */
  fun read(next: Long, most: Int): ShortArray? {
    fromMemory(next, most)?.let { return it }
    val (start, stop) = memory()
    val there = files.until(); val to = if (stop > start && start > next) minOf(start, there) else there
    if (next >= to) { if (stop > start && start > next && whole) throw java.io.IOException("not in the files"); return null }
    return files.samples(next, minOf(most.toLong(), to - next).toInt()).also { if (it.isEmpty()) throw java.io.IOException("no sound") }
  }
}
