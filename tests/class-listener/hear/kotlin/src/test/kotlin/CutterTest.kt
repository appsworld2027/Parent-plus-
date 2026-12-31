import expo.modules.listenerhear.core.*
import org.junit.Test
import kotlin.random.Random
import kotlin.test.assertContentEquals
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class CutterTest {
  private fun all(s: ShortArray, first: Long = 0, part: () -> Int = { 1600 }): List<Stretch> { val c = Cutter(); val out = ArrayList<Stretch>(); var i = 0; while (i < s.size) { val n = minOf(part(), s.size - i); out += c.add(s.copyOfRange(i, i + n), first + i); i += n }; return out + c.finish() }

  @Test fun `an hour of talk - no stretch above 30 s, none cuts a word, every word is in exactly one`() {
    val s = talk(600.0); val out = all(s.sound)
    assertTrue(out.all { it.samples.size <= 30 * RATE }); assertTrue(out.zipWithNext().all { (a, b) -> a.end <= b.first })
    assertEquals(s.words.map { it.first }, out.flatMap { s.heard(it.samples).map(RawWord::text) })
    assertTrue(out.dropLast(1).all { it.samples.size >= 15 * RATE }, "short stretches cost words: hear README, the proof")
  }
  @Test fun `nobody pauses for two minutes - cut at the quietest moment, still at most 30 s, no sample lost`() {
    val loud = ArrayList<ShortArray>(); repeat(24) { loud += syllables(4.7, 9000); loud += syllables(0.3, 2000) }
    val s = loud.reduce { a, b -> a + b }; val out = all(s)
    assertTrue(out.size > 3); assertTrue(out.all { it.samples.size <= 30 * RATE }); assertEquals(0, out.first().first); assertEquals(s.size.toLong(), out.last().end)
    out.zipWithNext().forEach { (a, b) -> assertEquals(a.end, b.first); val at = a.end.toDouble() / RATE % 5; assertTrue(at in 4.7..5.0, "cut at $at of a sentence") }
  }
  @Test fun `ten minutes of a quiet room give nothing, and the place goes on`() {
    val c = Cutter(); var i = 0L; repeat(600) { assertTrue(c.add(hiss(1.0, 40, it), i).isEmpty()); i += RATE }
    assertTrue(c.done > i - 3 * RATE); assertTrue(c.finish().isEmpty())
  }
  @Test fun `lenient - speech only a little louder than a noisy gym is kept`() {
    val s = hiss(20.0, 1500) + (hiss(4.0, 1500).let { h -> val t = tone(4.0, 1700); ShortArray(h.size) { (h[it] + t[it]).toShort() } }) + hiss(10.0, 1500, 3)
    val out = all(s); assertTrue(out.any { it.first <= 20 * RATE && it.end >= 24 * RATE }, out.joinToString { "${it.first / RATE}-${it.end / RATE}" })
    assertTrue(out.sumOf { it.samples.size } < 20 * RATE, "the noise alone is mostly left out")
  }
  @Test fun `half a second stays before and after the speech`() {
    val out = all(hiss(8.0, 3) + tone(2.0, 8000) + hiss(8.0, 3)); assertEquals(1, out.size)
    assertTrue(out[0].first <= 7.52 * RATE); assertTrue(out[0].first >= 5.9 * RATE); assertTrue(out[0].end >= 10.48 * RATE && out[0].end < 11 * RATE)
  }
  @Test fun `the size of the parts changes nothing`() {
    val s = talk(120.0).sound; val r = Random(5); val a = all(s); val b = all(s) { r.nextInt(1, 5000) }
    assertEquals(a.map { it.first to it.samples.size }, b.map { it.first to it.samples.size }); a.zip(b).forEach { (x, y) -> assertContentEquals(x.samples, y.samples) }
  }
  @Test fun `a hole in the sound closes the stretch, times stay right`() {
    val c = Cutter(); val one = c.add(tone(3.0, 8000), 0); val two = c.add(tone(3.0, 8000), 100L * RATE); val end = c.finish()
    assertEquals(listOf(0L, 100L * RATE), (one + two + end).map { it.first })
  }
  @Test fun `loud seconds by the rule of the lab`() {
    val l = LoudSeconds(); val s = hiss(3.0, 30) + hiss(2.0, 6000) + tone(1.0, 9000).also { it.fill(0, 4000, 6000) } + hiss(2.0, 30)
    var i = 0; while (i < s.size) { val n = minOf(777, s.size - i); l.add(s.copyOfRange(i, i + n), i.toLong()); i += n }
    assertEquals(listOf(3, 4), l.within(0.0, 8.0)); assertEquals(emptyList(), l.within(6.5, 7.0))
  }
  @Test fun `after any pause the next words have half a second of room before them`() {
    // At 2 s of silence the stretch ends; who speaks just then lost the room, and with it a name.
    for (p in 80..130) { val pause = p / 50.0; val a = hiss(1.0, 30) + tone(4.0, 8000); val b = a.size + (pause * RATE).toInt(); val s = a + hiss(pause, 30, p) + tone(2.0, 8000) + hiss(3.0, 30, 7)
      val at = all(s).single { it.first <= b && it.end >= b + 2 * RATE }; assertTrue(b - at.first >= 0.45 * RATE, "a pause of $pause s leaves ${(b - at.first).toDouble() / RATE} s") }
  }
}
