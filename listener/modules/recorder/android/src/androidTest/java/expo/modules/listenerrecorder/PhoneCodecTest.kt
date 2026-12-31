package expo.modules.listenerrecorder

import android.os.SystemClock
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import java.io.File
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.sin
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

/** The real encoder and decoder of the phone or emulator: what plain Java cannot show. No microphone and no sound file. */
@RunWith(AndroidJUnit4::class)
class PhoneCodecTest {
  private val dir = File(InstrumentationRegistry.getInstrumentation().targetContext.cacheDir, "codec-${SystemClock.elapsedRealtime()}")

  /** A click at each whole second, on a quiet hum. */
  private fun sound(sample: Long): Short { val i = (sample % RATE).toInt(); return if (i < 64) (24_000 * sin(PI * i / 64)).toInt().toShort() else (200 * sin(2 * PI * 200 * i / RATE)).toInt().toShort() }

  @Test fun a_click_is_found_where_it_was_said_at_any_second() {
    var at = 0L; var clock = 0L; var recorder: ClassRecorder? = null
    val source = object : Source { override val waited = true; override val silenced = false; override fun read(): ShortArray { clock += 100; return ShortArray(1_600) { sound(at + it) }.also { at += 1_600 } }; override fun close() {} }
    recorder = ClassRecorder("codec", dir, { source }, { AacEncoder() }, { Long.MAX_VALUE }, { clock }, {}, { false }) { if (it.seconds >= 120) recorder!!.ask(StopReason.ASKED) }
    assertEquals(StopReason.ASKED, recorder.run())
    val pieces = Journal(dir).pieces(); assertEquals(120.0, seconds(pieces.last().end), 0.3)
    pieces.zipWithNext().forEach { (a, b) -> assertEquals(a.end, b.first) }
    val size = pieces.sumOf { File(dir, it.file).length() }; assertTrue("120 s took $size bytes", size in 200_000..700_000)
    for (second in listOf(1, 5, 37, 60, 118)) {
      val heard = ArrayList<Short>(); Recordings.read(dir, second * RATE - 4_000L, 8_000) { s -> s.forEach { heard.add(it) }; true }
      assertEquals(8_000, heard.size); val peak = heard.indices.maxByOrNull { abs(heard[it].toInt()) }!!
      assertTrue("second $second: the click is ${peak - 4_032} samples off", abs(peak - 4_032) < 160) // a hundredth of a second
    }
    dir.deleteRecursively()
  }
}
