package expo.modules.listenerrecorder

import java.io.File
import kotlin.math.log10
import kotlin.math.sqrt

/** Records one class on the thread that calls run(). It ends only with a reason, and every piece written until then is readable. */
class ClassRecorder(
  private val classId: String, private val dir: File, private val openSource: () -> Source, private val openEncoder: () -> Encoder,
  private val free: () -> Long, private val now: () -> Long, private val sleep: (Long) -> Unit,
  /** Is there a call? While there is, a microphone that is away is waited for. */ private val call: () -> Boolean,
  /** Free space, looked up now; `free` may be some seconds old. */ private val look: () -> Long = free, private val tell: (Progress) -> Unit,
) {
  @Volatile private var asked: StopReason? = null
  @Volatile var seconds = 0.0; private set
  fun ask(reason: StopReason) { if (asked == null) asked = reason }

  private class Stop(val reason: StopReason) : Exception()
  private lateinit var writer: PieceWriter
  private lateinit var silence: Silence
  private var encoder: Encoder? = null
  private var base = 0L // place of the first sample of this run
  private var fed = 0L
  private var before = 0.0 // missing seconds of earlier runs of this class
  private var replaced = 0

  fun run(): StopReason {
    var source: Source? = null; var reason = StopReason.ERROR
    try {
      dir.mkdirs(); Recovery.close(dir); val journal = Journal(dir); val old = journal.pieces()
      base = old.lastOrNull()?.end ?: 0; seconds = seconds(base); before = seconds(old.sumOf { it.missing })
      silence = Silence(base); writer = PieceWriter(dir, journal, old.lastOrNull(), silence::missingIn)
      if (free() < START_BYTES) throw Stop(StopReason.PHONE_FULL)
      Ledger("recording", null, seconds, before).write(dir)
      encoder = openEncoder(); source = try { openSource() } catch (e: SecurityException) { throw e } catch (_: Exception) { throw Stop(StopReason.MICROPHONE_LOST) }
      val start = now(); var lag = 0L; var first = true
      while (true) {
        asked?.let { throw Stop(it) }
        val sound = source!!.read()
        if (sound == null) { source!!.close(); source = reopen(); continue }
        // Sound can be lost while the microphone was away or its store ran over. When nothing is left to fetch, the clock tells how much.
        if (source!!.waited) {
          val behind = (now() - start) * RATE / 1_000 - fed - sound.size
          if (!first && behind - lag > RATE) { lost(behind - lag) } else lag = behind
          first = false
        }
        take(sound, source!!.silenced)
      }
    } catch (s: Stop) { reason = s.reason
    } catch (_: SecurityException) { reason = StopReason.REFUSED
    } catch (e: Throwable) { reason = if (full(e) || runCatching { look() }.getOrDefault(Long.MAX_VALUE) < STOP_BYTES) StopReason.PHONE_FULL else StopReason.ERROR
    } finally {
      quiet { source?.close() }
      if (::writer.isInitialized) { quiet { encoder?.finish { writer.add(it) } }; quiet { writer.close() } }
      quiet { encoder?.close() }
      // A class that is not closed whole stays "recording", with its reason: Recovery finishes it at the next start.
      if (::writer.isInitialized) quiet { Ledger(if (writer.whole) "stopped" else "recording", reason, seconds, missing()).write(dir) }
      PcmTap.stop()
    }
    return reason
  }

  /** The disk may fill between two looks: then the phone's own word tells. */
  private fun full(e: Throwable) = generateSequence(e) { it.cause }.take(8).any { val m = it.message ?: ""; "ENOSPC" in m || "No space left" in m }

  private fun missing() = before + (if (::silence.isInitialized) seconds(silence.missing) else 0.0)

  private fun reopen(): Source {
    var until = now() + AWAY_MS
    while (now() < until) {
      if (call()) until = now() + AWAY_MS
      asked?.let { throw Stop(it) }
      tell(Progress(seconds, missing(), 0.0, true)); sleep(500)
      try { return openSource() } catch (_: Exception) {}
    }
    throw Stop(StopReason.MICROPHONE_LOST)
  }

  private fun lost(samples: Long) { var left = samples; while (left > 0) { val n = minOf(left, 1_600L).toInt(); take(ShortArray(n), true); left -= n } }

  private fun take(sound: ShortArray, flagged: Boolean) {
    if (free() < STOP_BYTES) throw Stop(StopReason.PHONE_FULL)
    val first = base + fed
    silence.feed(sound, flagged)
    PcmTap.give(classId, sound, first)
    encode(sound, first)
    fed += sound.size; seconds = seconds(base + fed)
    tell(Progress(seconds, missing(), level(sound), silence.now))
  }

  private fun encode(sound: ShortArray, first: Long) {
    var wrote: Throwable? = null
    try { encoder!!.encode(sound) { f -> try { writer.add(f) } catch (e: Throwable) { wrote = e; throw e } }; return } catch (e: Exception) { if (wrote != null || ++replaced > 3) throw e }
    // The phone took the encoder away. A new one goes on in a new piece at the right place.
    quiet { encoder?.close() }; encoder = null; writer.jumpTo(first)
    encoder = openEncoder(); encoder!!.encode(sound) { writer.add(it) }
  }

  /** 0 is -60 dB or less, 1 is as loud as it can be. */
  private fun level(s: ShortArray): Double { if (s.isEmpty()) return 0.0; val rms = sqrt(s.sumOf { it.toDouble() * it } / s.size) / 32_768; return if (rms <= 0) 0.0 else ((20 * log10(rms) + 60) / 60).coerceIn(0.0, 1.0) }

  private inline fun quiet(f: () -> Unit) { try { f() } catch (_: Throwable) {} }

  companion object {
    /** An hour needs 15 MB; with less than this a class does not begin. */
    const val START_BYTES = 40_000_000L
    /** Enough left to close the last piece, the journal and the words. */
    const val STOP_BYTES = 5_000_000L
    const val AWAY_MS = 20_000L
  }
}
