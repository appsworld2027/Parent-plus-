package expo.modules.listenerrecorder

import java.math.BigDecimal
import java.math.RoundingMode

// This folder needs no phone: it is tested on plain Java. Places are counted in samples from the first sample of the class.
const val RATE = 16_000
/** Samples in one AAC frame. */
const val FRAME = 1_024
/** 78 frames are 4.992 s. */
const val FRAMES_PER_PIECE = 78

enum class StopReason(val word: String) {
  ASKED("asked"), KILLED("killed"), MICROPHONE_LOST("microphone-lost"), PHONE_FULL("phone-full"), BATTERY("battery"), REFUSED("refused"), ERROR("error");
  companion object { fun of(word: String?) = entries.firstOrNull { it.word == word } }
}

/** Where sound comes from: the microphone, or in a test build a sound file. */
interface Source {
  /** The next stretch of sound, or null when the microphone is lost. Waits for it. */
  fun read(): ShortArray?
  /** True when the last read had to wait: nothing older is left to fetch. */
  val waited: Boolean
  /** True when the phone says another app or a call has the microphone. */
  val silenced: Boolean
  fun close()
}

interface Encoder { fun encode(samples: ShortArray, out: (ByteArray) -> Unit); fun finish(out: (ByteArray) -> Unit); fun close() }
/** Gives exactly 1,024 samples for each frame, some of them later; `finish` gives the rest. */
interface Decoder { fun push(frame: ByteArray, out: (ShortArray) -> Unit); fun finish(out: (ShortArray) -> Unit); fun close() }

data class Progress(val seconds: Double, val missing: Double, val level: Double, val silenced: Boolean)

internal fun seconds(samples: Long) = samples / RATE.toDouble()
internal fun samples(seconds: Double) = Math.round(seconds * RATE)
/** Seconds as JSON: 5, 4.992. Seven places hold every sample exactly. */
internal fun plain(value: Double): String = BigDecimal(value).setScale(7, RoundingMode.HALF_UP).stripTrailingZeros().toPlainString()
