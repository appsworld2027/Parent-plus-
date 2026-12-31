package expo.modules.listenerrecorder

import java.io.ByteArrayOutputStream
import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder
import org.junit.Assert.*
import org.junit.Test

class StretchTest {
  private val dir = Run(chunks = 300, delay = 2_048).dir
  private fun same(from: Long, count: Int) = assertArrayEquals(ShortArray(count) { mark(from + it) }, hear(dir, from, count.toLong(), delay = 2_048))

  @Test fun `any stretch begins at its own sample`() { for (from in listOf(0L, 1L, 1_023L, 79_871L, 79_872L, 79_873L, 123_456L, 400_000L)) same(from, 5_000) }
  @Test fun `a stretch over the border of pieces has no gap`() = same(70_000, 100_000)
  @Test fun `only the files that are needed are opened`() { val opened = mutableListOf<String>(); hear(dir, 200_000, 16_000, 2_048) { opened.add(it.name); it.readBytes() }; assertEquals(listOf("000003.aac"), opened) }
  @Test fun `a file that is gone is silence and what follows keeps its place`() { val copy = folder(); dir.copyRecursively(copy, overwrite = true); File(copy, "000002.aac").delete(); val s = hear(copy, 79_872, 100_000, 0); assertTrue(s.take(79_872).all { it == 0.toShort() }); assertEquals(mark(160_000L - 2_048), s[160_000 - 79_872]) }
  @Test fun `a file with a hurt end is silence there and what follows keeps its place`() { val copy = folder(); dir.copyRecursively(copy, overwrite = true); File(copy, "000002.aac").let { it.writeBytes(it.readBytes().copyOf(50_000)) }; assertEquals(mark(170_000L - 2_048), hear(copy, 100_000, 100_000, 0)[70_000]) }
  @Test fun `the listener can end it`() { var n = 0; Stretch(dir, Journal(dir).pieces(), { FakeDecoder() }, 0).read(0, 400_000) { n++; n < 3 }; assertEquals(3, n) }
  @Test fun `past the end there is silence, never less than was asked`() { val s = hear(dir, 470_000, 32_000, 2_048); assertEquals(32_000, s.size); assertEquals(mark(470_000), s[0]); assertEquals(0.toShort(), s.last()) }
  @Test fun `the encoder's own delay is measured`() { for (d in listOf(0, 1_024, 1_600, 2_048, 2_112)) assertEquals(d, Delay.measure({ FakeEncoder(d) }, { FakeDecoder() })) }
  @Test fun `a delay that cannot be true is not used`() { assertEquals(0, Delay.measure({ FakeEncoder(30_000) }, { FakeDecoder() })); assertEquals(0, Delay.measure({ throw IllegalStateException("no codec") }, { FakeDecoder() })) }

  @Test fun `cut writes a WAV of exactly the stretch`() {
    val name = Wav.cut(dir, 1.5, 3.25, Stretch.end(dir, 2_048)) { from, count, sink -> Stretch(dir, Journal(dir).pieces(), { FakeDecoder() }, 2_048).read(from, count, sink) }
    assertEquals("cut-1500-3250.wav", name); val b = ByteBuffer.wrap(File(dir, name).readBytes()).order(ByteOrder.LITTLE_ENDIAN)
    assertEquals(44 + 28_000 * 2, b.capacity()); assertEquals("RIFF", String(b.array(), 0, 4)); assertEquals(36 + 56_000, b.getInt(4)); assertEquals(1, b.getShort(22).toInt()); assertEquals(16_000, b.getInt(24)); assertEquals(16, b.getShort(34).toInt()); assertEquals(56_000, b.getInt(40)); assertEquals(mark(24_000), b.getShort(44))
  }
  @Test fun `cut stops at the end of the class and refuses nonsense`() {
    val read = { from: Long, count: Long, sink: (ShortArray) -> Boolean -> Stretch(dir, Journal(dir).pieces(), { FakeDecoder() }, 2_048).read(from, count, sink) }
    assertTrue(File(dir, Wav.cut(dir, 29.0, 500.0, Stretch.end(dir, 2_048), read)).length() < 44 + 2 * 20_000)
    for ((a, b) in listOf(3.0 to 3.0, 4.0 to 3.0, -1.0 to 2.0, 100.0 to 101.0, Double.NaN to 1.0)) assertThrows(IllegalArgumentException::class.java) { Wav.cut(dir, a, b, Stretch.end(dir, 2_048), read) }
    assertFalse(dir.listFiles()!!.any { it.name.endsWith(".tmp") })
  }

  private fun wav(samples: ShortArray, rate: Int = 16_000, extra: Boolean = false): File { val o = ByteArrayOutputStream(); val body = ByteBuffer.allocate(samples.size * 2).order(ByteOrder.LITTLE_ENDIAN).also { b -> samples.forEach { b.putShort(it) } }.array()
    val h = Wav.header(samples.size.toLong()); ByteBuffer.wrap(h).order(ByteOrder.LITTLE_ENDIAN).putInt(24, rate); if (extra) { o.write(h, 0, 36); o.write("LIST".toByteArray() + byteArrayOf(4, 0, 0, 0, 1, 2, 3, 4)); o.write(h, 36, 8) } else o.write(h); o.write(body); return File(folder(), "test-sound.wav").also { it.writeBytes(o.toByteArray()) } }

  @Test fun `a sound file stands in for the microphone at real pace, again from its start`() {
    val clock = FakeClock(); val s = WavSource(wav(ShortArray(24_000) { mark(it.toLong()) }, extra = true), clock.now, clock.sleep) { false }; val got = ArrayList<Short>(); val t = clock.ms
    repeat(30) { s.read()!!.forEach { v -> got.add(v) } }; assertEquals(3_000.0, (clock.ms - t).toDouble(), 100.0); assertEquals(mark(0), got[24_000]); assertEquals(mark(23_999), got[47_999]); assertTrue(s.waited); s.close()
  }
  @Test fun `quiet of a computer voice is not taken for a call, a real call is`() {
    val clock = FakeClock(); var call = false; val s = WavSource(wav(ShortArray(48_000)), clock.now, clock.sleep) { call }; val m = Silence(0)
    repeat(30) { m.feed(s.read()!!, s.silenced) }; assertEquals(0L, m.missing); call = true; repeat(10) { m.feed(s.read()!!, s.silenced) }; assertEquals(16_000L, m.missing); s.close()
  }
  @Test fun `a call that closes the microphone beside the sound file is written down, and the class goes on after it`() {
    val clock = FakeClock(); val file = wav(ShortArray(32_000) { mark(it.toLong()) }); val inCall = { clock.ms in 11_000 until 31_000 }
    val r = Run(clock = clock, chunks = 420, call = inCall, source = { if (inCall()) throw java.io.IOException("in a call") else WavSource(file, clock.now, clock.sleep, alive = { !inCall() }) { false } })
    assertEquals(StopReason.ASKED, r.reason); assertEquals(20.0, r.told.last().missing, 1.5)
    assertTrue(r.pieces.any { it.silenced && it.first in 176_000L..400_000L }); assertFalse(r.pieces.first().silenced); assertFalse(r.pieces.last().silenced)
  }
  @Test fun `a sound file of another kind is refused`() { assertThrows(IllegalArgumentException::class.java) { WavSource(wav(ShortArray(100), rate = 44_100), { 0L }, {}) { false } } }
  @Test fun `meters come back`() { val m = Meters(folder()); val a = Meter(60.0, 81.0, false, "light", 212); m.append(a); m.append(a.copy(at = 120.0)); assertEquals(listOf(a, a.copy(at = 120.0)), m.all()) }
}
