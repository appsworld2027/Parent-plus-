package expo.modules.listenerhear.core

/** The sound of the class as it lies on the phone (the recorder's files). */
interface Recorded { /** Samples that can be read now. */ fun until(): Long; fun samples(first: Long, count: Int): ShortArray }

/** Reads the files ten seconds at a time: each look into them opens the phone's decoder anew, and an engine asks for a tenth of a second. */
class Ahead(private val files: Recorded, seconds: Int = 10) : Recorded {
  private val block = seconds * RATE; private var first = 0L; private var sound = ShortArray(0)
  override fun until() = files.until()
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

/**
 * The sound for one engine, in order, from any place: the last minute from memory, everything older from the files. So a slow or paused engine never holds up the recorder and misses nothing.
 * `add` is called on the recorder's thread: it copies and returns.
 */
class Feed(private val files: Recorded, live: Boolean, seconds: Int = 60) {
  private val ring = if (live) ShortArray(seconds * RATE) else ShortArray(0)
  private var begin = 0L; private var end = 0L
  @Volatile var ended = !live; private set
  /** Nothing more is expected; what is there can still be read. */
  fun end() { ended = true }
  /** The same class goes on. */
  fun resume() { ended = false }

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

  /** The next samples from `next`; null: none yet. Throws when the files cannot be read there. */
  fun read(next: Long, most: Int): ShortArray? {
    fromMemory(next, most)?.let { return it }
    val (start, stop) = memory()
    val there = files.until(); val to = if (stop > start && start > next) minOf(start, there) else there
    if (next >= to) return if (stop > start && start > next && ended) ShortArray(minOf(most.toLong(), start - next).toInt()) else null
    return files.samples(next, minOf(most.toLong(), to - next).toInt()).also { if (it.isEmpty()) throw java.io.IOException("no sound") }
  }
}
