package expo.modules.listenerrecorder

import java.io.File
import java.io.IOException
import org.junit.After
import org.junit.Assert.*
import org.junit.Test

class RecordingTest {
  private class Ears : PcmTap.Ear { val got = ArrayList<Short>(); var next: Long? = null; var first = -1L; val said = java.util.concurrent.CopyOnWriteArrayList<String>()
    fun done() = also { until("the class ended for this engine") { "stop" in said } }
    override fun onStart(classId: String) { said.add("start $classId") }
    override fun onPcm(samples: ShortArray, firstSample: Long) { if (next == null) first = firstSample else assertEquals(next, firstSample); next = firstSample + samples.size; samples.forEach { got.add(it) } }
    override fun onStop() { said.add("stop") } }
  private val ears = mutableListOf<PcmTap.Ear>()
  private fun <E : PcmTap.Ear> listen(e: E): E { ears.add(e); PcmTap.add(e); return e }
  @After fun away() = ears.forEach { PcmTap.remove(it) }

  @Test fun `pieces are 78 frames, follow each other without a gap and stand in the journal`() {
    val r = Run(chunks = 200) // 20 s
    assertEquals(StopReason.ASKED, r.reason); val p = r.pieces
    assertEquals(listOf("000001.aac", "000002.aac", "000003.aac", "000004.aac", "000005.aac"), p.map { it.file })
    assertEquals(0L, p[0].first); p.zipWithNext().forEach { (a, b) -> assertEquals(a.end, b.first) }; p.dropLast(1).forEach { assertEquals(78 * 1_024L, it.samples) }
    p.forEach { assertEquals(it.samples / 1_024, Adts.scan(File(r.dir, it.file).readBytes()).frames.size.toLong()) }
    assertTrue(p.last().end >= 320_000); assertEquals("""{"file":"000001.aac","from":0,"to":4.992,"silenced":false,"missing":0}""", File(r.dir, "pieces.jsonl").readLines()[0])
  }
  @Test fun `every sample of the class comes back from the files`() { val r = Run(chunks = 200, delay = 1_600); assertArrayEquals(ShortArray(320_000) { mark(it.toLong()) }, hear(r.dir, 0, 320_000, delay = 1_600)) }
  @Test fun `the engines hear every sample once, with its place`() { val e = listen(Ears()); Run(chunks = 50); e.done(); assertEquals(listOf("start class-1", "stop"), e.said); assertArrayEquals(ShortArray(80_000) { mark(it.toLong()) }, e.got.toShortArray()) }
  @Test fun `an engine that comes late is told which class it is and where it starts`() {
    val late = Ears(); Run(chunks = 30, onTell = { r, _ -> if (r.seconds >= 1.0 && ears.isEmpty()) listen(late) }); late.done(); assertEquals(listOf("start class-1", "stop"), late.said); assertTrue(late.first >= 16_000)
  }
  @Test fun `an engine that breaks never stops the class nor the other engines`() {
    listen(object : PcmTap.Ear { override fun onStart(classId: String) = throw IllegalStateException("x"); override fun onPcm(samples: ShortArray, firstSample: Long) = throw OutOfMemoryError("x"); override fun onStop() = throw IllegalStateException("x") })
    val good = listen(Ears()); val r = Run(chunks = 50); assertEquals(StopReason.ASKED, r.reason); assertEquals(80_000, good.done().got.size)
  }
  @Test fun `a call is counted as missing, keeps its time and the class goes on after it`() {
    val clock = FakeClock(); val r = Run(clock = clock, chunks = 300, source = { FakeMic(clock, hidden = { it in 100 until 160 }) })
    assertEquals(StopReason.ASKED, r.reason); assertEquals(30.0, r.told.last().seconds, 0.001); assertEquals(6.0, r.told.last().missing, 0.001)
    assertTrue(r.told[120].silenced); assertFalse(r.told.last().silenced); assertTrue(r.pieces[2].silenced); assertFalse(r.pieces[0].silenced); assertFalse(r.pieces.last().silenced)
    assertArrayEquals(ShortArray(16_000) { mark(400_000L + it) }, hear(r.dir, 400_000, 16_000))
  }
  @Test fun `a microphone that is lost for three seconds is opened again and the lost time is filled`() {
    val clock = FakeClock(); val at = longArrayOf(0, 0)
    val r = Run(clock = clock, chunks = 100, source = { n -> if (n in 1..5) throw IOException("busy") else FakeMic(clock, { c, s -> if (c == 40 && n == 0) null else s }, at = at) })
    assertEquals(StopReason.ASKED, r.reason); assertTrue(r.sources >= 7); val p = r.told.last()
    assertEquals((clock.ms - 1_000) / 1000.0, p.seconds, 0.3); assertTrue("missing ${p.missing}", p.missing in 2.0..4.0)
    assertEquals(p.missing, r.pieces.sumOf { it.missing } / 16_000.0, 0.001)
  }
  @Test fun `a microphone that stays away ends the class clearly`() {
    val clock = FakeClock(); val r = Run(clock = clock, source = { n -> if (n > 0) throw IOException("busy") else FakeMic(clock, { c, s -> if (c == 60) null else s }) })
    assertEquals(StopReason.MICROPHONE_LOST, r.reason); assertEquals("stopped", Ledger.read(r.dir)!!.state); assertEquals(StopReason.MICROPHONE_LOST, Ledger.read(r.dir)!!.reason); assertTrue(r.pieces.last().end >= 60 * 1_600)
  }
  @Test fun `a long call that takes the microphone away altogether does not end the class`() {
    val clock = FakeClock(); val r = Run(clock = clock, chunks = 1_000, call = { clock.ms < 91_000 }, source = { n -> if (n > 0 && clock.ms < 91_000) throw IOException("in a call") else FakeMic(clock, { c, s -> if (c == 10 && n == 0) null else s }) })
    assertEquals(StopReason.ASKED, r.reason); assertEquals(89.0, r.told.last().missing, 1.5); assertFalse(r.told.last().silenced)
    assertTrue("the screen hears of it while it lasts", r.told.count { it.silenced && it.seconds < 1.5 } > 50)
  }
  @Test fun `a microphone that cannot be opened at the start is named`() { val r = Run(source = { throw IOException("busy") }); assertEquals(StopReason.MICROPHONE_LOST, r.reason) }
  @Test fun `no microphone at the start is refused, not lost`() { val r = Run(source = { throw SecurityException("no") }); assertEquals(StopReason.REFUSED, r.reason); assertEquals(0, r.pieces.size) }
  @Test fun `sound that ran over while the phone was busy keeps the clock right`() {
    val clock = FakeClock(); val r = Run(clock = clock, chunks = 220, source = { FakeMic(clock, { c, s -> if (c == 50) clock.ms += 12_000; s }) })
    assertEquals(22.0, r.told.last().seconds, 0.2); assertEquals(12.0, r.told.last().missing, 0.2)
  }
  @Test fun `a slow phone that catches up loses nothing`() {
    val clock = FakeClock()
    class Slow : Source { val mic = FakeMic(clock); var n = 0; override val silenced = false; override val waited get() = n !in 50..80; override fun read(): ShortArray? { if (++n == 50) clock.ms += 3_000 else if (n in 51..80) clock.ms -= 100; return mic.read() }; override fun close() {} }
    val r = Run(clock = clock, source = { Slow() }); assertEquals(0.0, r.told.last().missing, 0.0); assertEquals(10.0, r.told.last().seconds, 0.001)
  }
  @Test fun `a clock that runs a little differently from the microphone is not a gap`() { val clock = FakeClock(); val r = Run(clock = clock, chunks = 20_000, source = { FakeMic(clock, { c, s -> if (c % 500 == 0) clock.ms += 100; s }) }, encoder = { object : Encoder { override fun encode(samples: ShortArray, out: (ByteArray) -> Unit) {}; override fun finish(out: (ByteArray) -> Unit) {}; override fun close() {} } }); assertEquals(0.0, r.told.last().missing, 0.0) }
  @Test fun `a phone that is full stops the class with all pieces readable`() {
    var free = 1_000_000_000L; val r = Run(free = { free }, onTell = { r, _ -> if (r.seconds > 6) free = 1_000 })
    assertEquals(StopReason.PHONE_FULL, r.reason); assertEquals(2, r.pieces.size); assertEquals(StopReason.PHONE_FULL, Ledger.read(r.dir)!!.reason); assertEquals(16_000, hear(r.dir, 80_000, 16_000).count { it != 0.toShort() })
  }
  @Test fun `an encoder that is taken away is replaced and later sound keeps its place`() {
    val r = Run(chunks = 200, encoder = { n -> FakeEncoder(breakAfter = if (n == 0) 77 else Int.MAX_VALUE) })
    assertEquals(StopReason.ASKED, r.reason); assertEquals(2, r.encoders); assertArrayEquals(ShortArray(16_000) { mark(240_000L + it) }, hear(r.dir, 240_000, 16_000))
  }
  @Test fun `encoders that keep breaking end the class with a reason`() { val r = Run(chunks = 500, encoder = { FakeEncoder(breakAfter = 5) }); assertEquals(StopReason.ERROR, r.reason); assertEquals("stopped", Ledger.read(r.dir)!!.state) }
  @Test fun `a class can go on after it was stopped`() {
    val a = Run(chunks = 73); val end = a.pieces.last().end; val e = listen(Ears()); val b = Run(dir = a.dir, chunks = 80)
    assertEquals(end, e.done().first); assertEquals("000003.aac", b.pieces[2].file); assertEquals(end, b.pieces[2].first); assertArrayEquals(ShortArray(8_000) { mark(it + 100L) }, hear(a.dir, end + 100, 8_000)); assertEquals(end / 16_000.0 + 8.0, b.told.last().seconds, 0.001)
  }
  @Test fun `what is read back during a class is what was said, although the encoder gives its sound late`() {
    for (delay in listOf(0, 1_600, 2_048)) {
      val dir = folder(); var read = 0L; var wrong = 0; var looks = 0; var back = false
      val more = { val end = Stretch.end(dir, delay); if (end < read) back = true; if (end > read) { hear(dir, read, end - read, delay).forEachIndexed { i, v -> if (v != mark(read + i)) wrong++ }; read = end; looks++ } }
      val r = Run(dir = dir, chunks = 300, delay = delay, onTell = { _, _ -> more() })
      assertEquals(StopReason.ASKED, r.reason); assertEquals("wrong samples with a delay of $delay", 0, wrong); assertEquals(6, looks); assertFalse(back)
      assertEquals("when the class is closed the files hold all of it", r.pieces.last().end, Stretch.end(dir, delay)); assertArrayEquals(ShortArray((480_000 - read).toInt()) { mark(read + it) }, hear(dir, read, 480_000 - read, delay))
    }
  }
  @Test fun `a class that has hardly begun has no end below nothing`() {
    val dir = folder(); assertEquals(0L, Stretch.end(dir, 2_048)); Ledger("recording", null, 0.0, 0.0).write(dir); Journal(dir).append(Piece("000001.aac", 0, 1_024, 0)); assertEquals(0L, Stretch.end(dir, 2_048)); assertEquals(1_024L, Stretch.end(dir, 0))
  }
  @Test fun `an hour has 722 pieces, no gap and the right last second`() {
    val clock = FakeClock(); var calls = 0
    // Each frame carries only its number: an hour of whole sound would be 115 MB.
    val r = Run(clock = clock, chunks = 36_000, encoder = { object : Encoder { var fed = 0L; var n = 0L; override fun encode(samples: ShortArray, out: (ByteArray) -> Unit) { calls++; fed += samples.size; while ((n + 1) * 1_024 <= fed) out(byteArrayOf((n shr 16).toByte(), (n shr 8).toByte(), (n++).toByte())) }; override fun finish(out: (ByteArray) -> Unit) {}; override fun close() {} } })
    val p = r.pieces; assertEquals(722, p.size); p.zipWithNext().forEach { (a, b) -> assertEquals(a.end, b.first) }; assertEquals(3_600.0, p.last().end / 16_000.0, 0.064)
    val f = Adts.scan(File(r.dir, p[700].file).readBytes()).frames[0]; assertEquals(p[700].first / 1_024, ((f[0].toLong() and 255) shl 16) or ((f[1].toLong() and 255) shl 8) or (f[2].toLong() and 255))
  }
}
