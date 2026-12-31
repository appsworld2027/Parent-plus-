package expo.modules.listenerhear.core

/** One piece for the engine: at most 30 s. */
class Stretch(val first: Long, val samples: ShortArray) { val end get() = first + samples.size }

/**
 * Cuts the running sound into stretches for an engine that wants at most 30 s at once: at a pause, or, when nobody pauses, at the quietest moment of the last seconds.
 * Silence is left out leniently: only what is hardly louder than the room for a long while, and a second of it stays on both sides of the speech.
 * Same sound in, same stretches out, whatever the size of the parts it comes in.
 */
class Cutter(private val rule: Rule = Rule()) {
  data class Rule(
    /** A stretch may end at a pause from here on. Measured: 15 gives fewer wrong words than 5, 10 or 20 (README). */ val short: Double = 15.0,
    /** This long a pause ends it. */ val pause: Double = 0.4,
    /** From here on it ends in any case, at the quietest moment since `short`. */ val long: Double = 28.0,
    /** Nobody spoke for so long: the stretch ends, however short, and the silence is left out. Without it a fifth more words are wrong. */ val silence: Double = 2.0,
    /** Kept on both sides of the speech. */ val edge: Double = 0.5,
    /** Louder than the room by this many dB counts as speech. */ val over: Double = 5.0,
    /** Below this it is silence in any room. */ val still: Double = -62.0,
  )

  private val frame = RATE / 50
  private var sound = ShortArray(RATE * 40); private var size = 0
  /** Sample of the class at sound[0]. */ private var first = -1L
  private val levels = ArrayList<Double>(); private val spoken = ArrayList<Boolean>()
  private var room = Room(rule.over, rule.still)

  /** Everything before this sample has been given out or was silence. */
  val done: Long get() = if (first < 0) 0 else first + (if (spoken.any { it }) 0 else maxOf(0, size - at(rule.edge) * frame))

  fun add(samples: ShortArray, from: Long): List<Stretch> {
    val out = ArrayList<Stretch>()
    if (first < 0) first = from
    // A hole in the sound (the recorder lost the microphone): what is there is closed, nothing is joined over the hole.
    if (from != first + size) { out += finish(); first = from }
    var i = 0
    while (i < samples.size) {
      if (size == sound.size) sound = sound.copyOf(size * 2)
      val n = minOf(samples.size - i, sound.size - size, frame - size % frame)
      samples.copyInto(sound, size, i, i + n); size += n; i += n
      if (size % frame == 0) { hearFrame(); step()?.let(out::add) }
    }
    return out
  }

  /** The class or the piece is over: what is left, if anybody spoke in it. */
  fun finish(): List<Stretch> {
    if (first < 0) return emptyList()
    val s = if (spoken.any { it }) cut(size, trimmed(size / frame)) else { drop(size); null }
    room = Room(rule.over, rule.still)
    return listOfNotNull(s)
  }

  private fun hearFrame() {
    val l = level(sound, size - frame, size)
    levels.add(l); spoken.add(room.spoken(l))
  }

  private fun at(seconds: Double) = (seconds * 50).toInt()
  private fun step(): Stretch? {
    val n = levels.size
    val start = spoken.indexOf(true)
    if (start < 0) { val keep = at(rule.edge); if (n > keep + 50) drop((n - keep) * frame); return null }
    val quiet = n - 1 - spoken.lastIndexOf(true)
    if (start > at(rule.edge) + 50) { drop((start - at(rule.edge)) * frame); return null }
    // Who speaks at this very moment still gets the room before the first word.
    if (quiet >= at(rule.silence)) return cut((n - at(rule.edge)) * frame, trimmed(n))
    // At the middle of the pause: both sides keep a piece of it.
    if (n >= at(rule.short) && quiet >= at(rule.pause)) { val m = (n - quiet / 2) * frame; return cut(m, m) }
    if (n >= at(rule.long)) { val m = quietest(at(rule.short), n) * frame; return cut(m, m) }
    return null
  }
  private fun trimmed(n: Int) = minOf(n, spoken.lastIndexOf(true) + 1 + at(rule.edge)) * frame
  /** The middle of the quietest 0.2 s. */
  private fun quietest(from: Int, to: Int): Int {
    var best = to; var least = Double.MAX_VALUE
    for (i in from..to - 10) { var s = 0.0; for (k in i until i + 10) s += levels[k]; if (s < least) { least = s; best = i + 5 } }
    return best
  }
  /** Gives out the sound up to `end`; everything before `next` is done with. */
  private fun cut(next: Int, end: Int): Stretch { val s = Stretch(first, sound.copyOf(minOf(end, next))); drop(next); return s }
  private fun drop(n: Int) {
    sound.copyInto(sound, 0, n, size); size -= n; first += n
    val frames = minOf(levels.size, (n + frame - 1) / frame); levels.subList(0, frames).clear(); spoken.subList(0, frames).clear()
  }
}
