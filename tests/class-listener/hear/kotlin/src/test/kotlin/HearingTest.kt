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
  @Test fun `stopped at any moment - what was not heard is a gap with its reason, and hearing again fills it`() {
    val s = talk(90.0); val there = s.sound.size.toLong()
    for ((name, rule) in listOf("Shruti" to Cutter.Rule(), "IndicConformer" to Indic.RULE)) {
      fun hear(p: ClassPaper, short: () -> Boolean) = unless(StretchHearing(Feed(s, false), ears(s), p, "hi", emptyList(), p.next, rule = rule)) { if (short()) "Short of memory" else null }.run { false }
      var moments = 0; hear(ClassPaper(dir.newFolder(), "x", "X", "phone")) { moments++; false }; assertTrue(moments > 90, "$name $moments"); val wrong = ArrayList<String>()
      for (at in 0 until moments) {
        val f = dir.newFolder(); val p = ClassPaper(f, "x", "X", "phone"); var n = 0; hear(p) { n++ >= at }?.let(p::stopped)
        val heard = ClassPaper.words(f, "x").said().toSet(); val gaps = ClassPaper.transcript(f, "c", "x", there)!!.getJSONArray("gaps").let { g -> (0 until g.length()).map { Gap.of(g.getJSONObject(it)) } }
        val lost = s.words.filter { w -> w.first !in heard && gaps.none { w.second >= it.from - .001 && w.third <= it.to + .001 && it.why == "Short of memory" } }; if (lost.isNotEmpty()) wrong += "$at: ${lost.first().second} to ${lost.last().third}"
        val q = ClassPaper(f, "x", "X", "phone"); assertNull(hear(q) { false }); val after = ClassPaper.words(f, "x").said(); if (after != s.words.map { it.first }) wrong += "$at: not filled"
      }
      assertEquals(emptyList(), wrong, "$name, ${wrong.size} of $moments moments")
    }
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
  @Test fun `stopped while it is hot and the recording cannot be read - it ends at once`() {
    val s = talk(60.0); s.broken = 5L * RATE..50L * RATE; val c = Clock(); var hot = false; val paper = MemoryPaper(); val began = c.t
    val h = StretchHearing(Feed(object : Recorded { override fun until() = s.until(); override fun samples(first: Long, count: Int) = try { s.samples(first, count) } catch (e: Exception) { hot = true; throw e } }, false), { _, _, _ -> emptyList() }, paper, "en", emptyList(), 0, calm = { !hot }, now = c.now, sleep = { c.t += it; check(c.t - began < 60_000) { "does not end" } })
    h.run { hot && c.t - began > 3000 }; assertTrue(c.t - began < 6000)
  }
  @Test fun `sound was dropped and is not in a closed file yet - it is waited for, never taken as silence`() {
    val s = talk(40.0); s.there = 479_232; val f = Feed(s, true); f.add(s.sound.copyOfRange(0, 160_000), 0); f.add(s.sound.copyOfRange(481_600, 500_000), 481_600)
    assertNull(f.read(479_232, 16_000)); f.end(whole = false); assertNull(f.read(479_232, 16_000), "asked to stop, the recorder still writes")
    s.there = 560_000; assertEquals(s.sound.copyOfRange(479_232, 481_600).toList(), f.read(479_232, 16_000)!!.toList())
  }
  @Test fun `dropped sound that no file ever got is a gap, and what lies behind it is heard`() {
    val s = talk(40.0); s.there = 20L * RATE; val f = Feed(s, true); f.add(s.sound.copyOfRange(22 * RATE, s.sound.size), 22L * RATE); f.end(); val paper = MemoryPaper()
    StretchHearing(f, { x, _, _ -> s.heard(x).map { HeardWord(it.text, it.at!! / 1000.0, it.at!! / 1000.0 + 0.3, 0.9) } }, paper, "en", emptyList(), 0, sleep = { error("waits for nothing") }).run { false }
    assertEquals(listOf(20.0 to 22.0), paper.gaps.map { it.from to it.to }); assertTrue(paper.words.said().containsAll(s.words.filter { it.third < 19.9 || it.second > 22.1 }.map { it.first }))
  }
  @Test fun `a stopped class goes on - the end of the files steps back a little, and nothing is asked for backwards`() {
    val s = talk(20.0); val asked = ArrayList<Int>(); var there = 162_816L
    val files = Ahead(object : Recorded { override fun until() = there; override fun samples(first: Long, count: Int): ShortArray { asked += count; return s.sound.copyOfRange(first.toInt(), first.toInt() + count) } })
    val f = Feed(files, true); assertEquals(s.sound.copyOfRange(162_000, 162_816).toList(), f.read(162_000, 1600)!!.toList()); f.end(); there = 160_768; f.resume(); assertNull(f.read(162_816, 1600)); f.add(s.sound.copyOfRange(170_000, 171_600), 170_000); assertNull(f.read(162_816, 1600))
    there = 200_000; assertEquals(s.sound.copyOfRange(162_816, 164_416).toList(), f.read(162_816, 1600)!!.toList()); assertTrue(asked.all { it > 0 }, "$asked")
  }
  @Test fun `how far the files reach is read anew when the list grows, and when the class is closed without a new line`() {
    val d = dir.newFolder(); val list = java.io.File(d, "pieces.jsonl"); val state = java.io.File(d, "recorder.json"); var reads = 0; val w = Watched(listOf(list, state)) { reads++; reads.toLong() }
    assertEquals(1, w.get()); assertEquals(1, w.get()); list.writeText("a\n"); assertEquals(2, w.get()); state.writeText("recording"); assertEquals(3, w.get()); state.writeText("stopped"); assertEquals(4, w.get()); assertEquals(4, w.get())
  }
  @Test fun `a sound file that is gone or empty is a gap of just its length, never silence, and its neighbours are heard`() {
    val s = talk(120.0); val gone = samplesOf(49.92) until samplesOf(54.912); val files = Whole(s) { listOf(gone) }; val c = Clock(); val p = MemoryPaper()
    assertNull(StretchHearing(Feed(Ahead(files), false), ears(s), p, "en", emptyList(), 0, now = c.now, sleep = c.sleep).run { false })
    assertEquals(listOf(49.92 to 54.912), p.gaps.map { it.from to it.to }); assertTrue(p.words.said().containsAll(s.words.filter { it.third < 49.9 || it.second > 54.92 }.map { it.first }))
  }
}
