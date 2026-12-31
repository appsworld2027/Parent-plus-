import expo.modules.listenerhear.core.*
import org.json.JSONObject
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import java.io.File
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

class HearingTest {
  @get:Rule val dir = TemporaryFolder()
  private fun ears(s: Script) = Ears { x, _, _ -> s.heard(x).map { HeardWord(it.text, it.at!! / 1000.0, it.at!! / 1000.0 + 0.3, it.score) } }

  @Test fun `a recorded class - every word once, at its time in the class`() {
    val s = talk(300.0); val p = MemoryPaper(); val c = Clock()
    assertNull(StretchHearing(Feed(s, false), ears(s), p, "en", emptyList(), 0, now = c.now, sleep = c.sleep).run { false })
    assertEquals(s.words.map { it.first }, p.words.said()); p.words.flatMap { it.words }.zip(s.words).forEach { (h, w) -> assertEquals(w.second, h.from, 0.002) }
    assertEquals(s.sound.size.toLong(), p.to); assertTrue(p.words.size > 20, "utterances end at a pause")
  }
  @Test fun `a piece of the class - times are those of the class`() {
    val s = talk(300.0); val p = MemoryPaper(); val c = Clock()
    StretchHearing(Feed(s, false), ears(s), p, "en", emptyList(), samplesOf(100.0), samplesOf(130.0), now = c.now, sleep = c.sleep).run { false }
    assertEquals(s.words.filter { it.second >= 100.0 && it.third <= 130.0 }.map { it.first }.toSet(), p.words.said().filter { w -> s.words.any { it.first == w && it.second >= 100 && it.third <= 130 } }.toSet())
    assertTrue(p.words.all { it.from >= 100 && it.to <= 130.1 })
  }
  @Test fun `live, the phone gets hot for four minutes - the recorder is never held up, the words come later from the files`() {
    val s = talk(600.0); s.there = 0; val feed = Feed(s, true); val p = MemoryPaper(); val c = Clock(); var given = 0
    // The recorder: every sleep of the engine is time in which sound arrives; files lag 5 s behind.
    val sleep = { ms: Long -> c.t += ms; val n = minOf(s.sound.size - given, (ms * 16).toInt()); feed.add(s.sound.copyOfRange(given, given + n), given.toLong()); given += n; s.there = maxOf(0, given - 5L * RATE); if (given == s.sound.size) { s.there = given.toLong(); feed.end() } }
    val heat = Heat { if (given in 100 * RATE..340 * RATE) 3 else 0 }
    assertNull(StretchHearing(feed, ears(s), p, "en", emptyList(), 0, calm = heat::calm, now = c.now, sleep = sleep).run { false })
    assertEquals(s.words.map { it.first }, p.words.said()); assertTrue(s.asked > 100 * RATE, "read from the files"); assertTrue(p.gaps.isEmpty())
  }
  @Test fun `heat - stops at severe, goes on only when it is cool again or mild for a minute`() {
    var h = 0; val heat = Heat { h }; assertTrue(heat.calm()); h = 2; assertTrue(heat.calm()); h = 3; assertTrue(!heat.calm()); h = 2; repeat(59) { assertTrue(!heat.calm()) }; assertTrue(heat.calm()); h = 4; assertTrue(!heat.calm()); h = 1; assertTrue(heat.calm())
  }
  @Test fun `one stretch fails - a gap with its reason, the rest is heard - three in a row and it gives up`() {
    val s = talk(300.0); val c = Clock(); var n = 0; val p = MemoryPaper()
    assertNull(StretchHearing(Feed(s, false), { x, l, k -> if (++n == 3) throw RuntimeException("x"); ears(s).hear(x, l, k) }, p, "en", emptyList(), 0, now = c.now, sleep = c.sleep).run { false })
    assertEquals(1, p.gaps.size); val g = p.gaps[0]; assertEquals(s.words.filter { it.second !in g.from..g.to }.map { it.first }, p.words.said())
    n = 0; val q = MemoryPaper(); assertNotNull(StretchHearing(Feed(s, false), { _, _, _ -> n++; throw RuntimeException("x") }, q, "en", emptyList(), 0, now = c.now, sleep = c.sleep).run { false }); assertEquals(3, n)
  }
  @Test fun `a damaged piece of the recording is a gap, the rest is heard`() {
    val s = talk(120.0); s.broken = 50L * RATE until 55L * RATE; val c = Clock(); val p = MemoryPaper()
    assertNull(StretchHearing(Feed(s, false), ears(s), p, "en", emptyList(), 0, now = c.now, sleep = c.sleep).run { false })
    assertTrue(p.gaps.isNotEmpty() && p.gaps.all { it.from >= 49 && it.to <= 61 }); assertTrue(p.words.said().containsAll(s.words.filter { it.third < 48 || it.second > 62 }.map { it.first }))
  }
  @Test fun `killed in the middle - goes on where it was, no word lost, none twice, a half line dropped`() {
    val s = talk(300.0); val c = Clock(); val f = dir.newFolder(); var n = 0
    val p = ClassPaper(f, "shruti", "S", "phone"); StretchHearing(Feed(s, false), { x, l, k -> n++; ears(s).hear(x, l, k) }, p, "en", emptyList(), p.next, now = c.now, sleep = c.sleep).run { n >= 5 }
    File(f, "words-shruti.jsonl").appendText("{\"id\":\"u9\",\"from\":1"); val before = ClassPaper.words(f, "shruti").said(); assertTrue(before.size in 10..200)
    val t = ClassPaper.transcript(f, "c1", "shruti", s.sound.size.toLong())!!; assertEquals("Not heard yet", t.getJSONArray("gaps").getJSONObject(0).getString("why"))
    val q = ClassPaper(f, "shruti", "S", "phone"); StretchHearing(Feed(s, false), ears(s), q, "en", emptyList(), q.next, now = c.now, sleep = c.sleep).run { false }
    assertEquals(s.words.map { it.first }, ClassPaper.words(f, "shruti").said())
    val e = ClassPaper.transcript(f, "c1", "shruti", s.sound.size.toLong())!!; assertEquals(0, e.getJSONArray("gaps").length()); assertEquals("phone", e.getString("stays")); assertEquals(300.0, e.getDouble("to"))
    File(f, "words-shruti.jsonl").readLines().forEach { val o = JSONObject(it); listOf("id", "from", "to", "words", "voice").forEach { k -> assertTrue(o.has(k)) } }
  }
  @Test fun `the words lie on the disk before anybody is told`() {
    val f = dir.newFolder(); val seen = ArrayList<Int>(); val p = ClassPaper(f, "shruti", "S", "phone") { _, _ -> seen += ClassPaper.words(f, "shruti").size }
    p.heard(listOf(Heard("u1", 1.0, 2.0, listOf(HeardWord("good", 1.0, 2.0, 0.5)))), RATE * 2L); assertEquals(listOf(1), seen)
  }
  @Test fun `an engine that never heard this class has no transcript`() = assertNull(ClassPaper.transcript(dir.newFolder(), "c", "android", 100))
  @Test fun `memory over its edge and a hole`() {
    val s = talk(100.0); s.there = 0; val f = Feed(s, true, 10); f.add(s.sound.copyOfRange(0, 15 * RATE), 0); assertNull(f.read(0, 100)); s.there = 6L * RATE
    assertEquals(s.sound.copyOfRange(0, 100).toList(), f.read(0, 100)!!.toList()); assertEquals(s.sound.copyOfRange(9 * RATE, 9 * RATE + 50).toList(), f.read(9L * RATE, 50)!!.toList())
    f.add(s.sound.copyOfRange(20 * RATE, 21 * RATE), 20L * RATE); assertEquals(s.sound.copyOfRange(20 * RATE, 20 * RATE + 9).toList(), f.read(20L * RATE, 9)!!.toList()); s.there = 19L * RATE; assertEquals(5, f.read(16L * RATE, 5)!!.size)
  }
  @Test fun `the stand-in gives fixed words with times inside its stretch`() {
    val w = StandIn().hear(ShortArray(RATE), "en", listOf("Asha")); assertEquals("stand in words Asha good serve", w.joinToString(" ") { it.text }); assertTrue(w.all { it.from >= 0 && it.to <= 1.0 })
  }
  @Test fun `it gave up - the rest is a gap with that reason, also after a new start of the app, until it goes on`() {
    val f = dir.newFolder(); val p = ClassPaper(f, "android", "x", "phone"); p.heard(listOf(Heard("u1", 1.0, 2.0, listOf(HeardWord("good", 1.0, 2.0, 0.5)))), RATE * 5L); p.stopped("It is busy")
    fun gap() = ClassPaper.transcript(f, "c", "android", RATE * 60L)!!.getJSONArray("gaps").getJSONObject(0)
    assertEquals("It is busy", gap().getString("why")); assertEquals(5.0, gap().getDouble("from")); assertEquals(60.0, gap().getDouble("to"))
    ClassPaper(f, "android", "x", "phone").heard(emptyList(), RATE * 6L); assertEquals("Not heard yet", gap().getString("why"))
  }
  @Test fun `reading ahead - the same sound with far fewer looks into the files, a damaged place costs only itself`() {
    val s = talk(100.0); var looks = 0; val a = Ahead(object : Recorded { override fun until() = s.until(); override fun samples(first: Long, count: Int): ShortArray { looks++; return s.samples(first, count) } })
    var at = 0L; while (at < 60L * RATE) { assertTrue(s.sound.copyOfRange(at.toInt(), at.toInt() + 1600).contentEquals(a.samples(at, 1600))); at += 1600 }; assertTrue(looks <= 7, "$looks")
    s.broken = 75L * RATE until 76L * RATE; assertEquals(1600, a.samples(74L * RATE, 1600).size); assertTrue(runCatching { a.samples(75L * RATE, 1600) }.isFailure); assertEquals(1600, a.samples(76L * RATE, 1600).size)
    assertEquals(50, a.samples(100L * RATE - 50, 1600).size)
  }
}
