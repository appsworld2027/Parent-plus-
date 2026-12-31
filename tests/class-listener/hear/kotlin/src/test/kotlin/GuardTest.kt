import expo.modules.listenerhear.core.*
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import java.io.File
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import kotlin.concurrent.thread
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue

/** An app that really dies in the middle of Shruti, without any `finally`: folder, class, first, end; or folder, "load". */
object Dies { @JvmStatic fun main(a: Array<String>) { val g = Guard(File(a[0]), "1", Ended(5)); if (a[1] == "load") g.load { Runtime.getRuntime().halt(134); 0 } else g.on(a[1]).during(a[2].toLong(), a[3].toLong()) { Runtime.getRuntime().halt(134) } } }

/** What the phone tells of the app that ended: Android's reason (5: a crash in C++), its status, how long after the marker; null: nothing. */
class Ended(private val reason: Int?, private val status: Int = 0, private val after: Long = 1000, override val boot: Int? = 1, private val note: String? = null) : Past { override val pid = 77; override fun exit(pid: Int, since: Long) = if (pid == 77) reason?.let { Exit(it, status, since + after, note) } else null }

/** A crash inside Shruti's C++ ends the whole app. What the next start knows of it. */
class GuardTest {
  @get:Rule val dir = TemporaryFolder()
  private val second = RATE.toLong()
  private fun die(vararg a: String) { val p = ProcessBuilder(File(System.getProperty("java.home"), "bin/java").path, "-cp", System.getProperty("java.class.path"), "Dies", *a).redirectErrorStream(true).start(); p.inputStream.readBytes(); assertEquals(134, p.waitFor()) }
  /** What lies on the disk at this moment, as an app that died now would leave it. */
  private fun left(f: File) = dir.newFolder().also { f.copyRecursively(it, overwrite = true) }
  private fun ears(s: Script) = Ears { x, _, _ -> s.heard(x).map { HeardWord(it.text, it.at!! / 1000.0, it.at!! / 1000.0 + 0.3, it.score) } }

  @Test fun `the marker is there while she works and gone afterwards, after a fault and out of memory too - then nothing is blamed`() {
    val f = dir.newFolder(); val g = Guard(f, "1", Ended(5)); val c = g.on("c1")
    assertEquals(7, c.during(0, second) { assertTrue(f.list()!!.isNotEmpty()); 7 }); assertEquals(0, f.list()!!.size)
    for (e in listOf(java.io.IOException("x"), OutOfMemoryError())) { assertTrue(runCatching { c.during(0, second) { throw e } }.isFailure); assertTrue(runCatching { g.load { throw e } }.isFailure) }
    assertEquals(0, f.list()!!.size); val next = Guard(f, "1", Ended(5)); assertNull(next.why); assertTrue(next.on("c1").broken.isEmpty())
  }
  @Test fun `the marker holds the class, the place and the version, nothing that was said and no name`() {
    val f = dir.newFolder(); val s = talk(30.0); var text = ""
    StretchHearing(Feed(s, false), { _, _, _ -> text = f.listFiles()!!.joinToString { it.name + it.readText() }; listOf(HeardWord("secret", 0.0, 1.0, null)) }, MemoryPaper(), "en", listOf("Asha"), 0, care = Guard(f, "7.1", Ended(5)).on("c1")).run { false }
    for (x in listOf("c1", "7.1", "first", "end")) assertTrue(x in text, text); for (x in listOf("Asha", "secret", "word")) assertFalse(x in text, text)
  }
  @Test fun `the app really dies in one stretch - next time that stretch is a gap with its reason, everything around it is heard, and it stays so`() {
    val f = dir.newFolder(); val s = talk(120.0); die(f.path, "c1", "${40 * second}", "${55 * second}")
    repeat(2) {
      val g = Guard(f, "1", Ended(5)); assertNull(g.why); assertEquals(listOf(40 * second until 55 * second), g.on("c1").broken); assertTrue(g.on("c2").broken.isEmpty())
      val p = MemoryPaper(); val given = ArrayList<Pair<Long, Long>>()
      val care = object : Care { val c = g.on("c1"); override val broken get() = c.broken; override fun <T> during(first: Long, end: Long, f: () -> T): T { given += first to end; return c.during(first, end, f) } }
      val c = Clock(); assertNull(StretchHearing(Feed(s, false), ears(s), p, "en", emptyList(), 0, now = c.now, sleep = c.sleep, care = care).run { false })
      assertEquals(listOf(Gap(40.0, 55.0, "Shruti broke the app off here")), p.gaps); assertTrue(given.isNotEmpty() && given.all { (a, b) -> b <= 40 * second || a >= 55 * second }, "$given")
      assertTrue(p.words.said().containsAll(s.words.filter { it.third < 40 || it.second > 55 }.map { it.first })); assertEquals(s.sound.size.toLong(), p.to)
    }
  }
  @Test fun `hearing a piece again that lies half or whole in the broken stretch`() {
    val f = dir.newFolder(); val s = talk(120.0); die(f.path, "c1", "${40 * second}", "${55 * second}"); val care = Guard(f, "1", Ended(5)).on("c1")
    for ((from, to, gap) in listOf(Triple(50, 70, 50.0 to 55.0), Triple(30, 45, 40.0 to 45.0), Triple(42, 50, 42.0 to 50.0))) {
      val p = MemoryPaper(); assertNull(StretchHearing(Feed(s, false), ears(s), p, "en", emptyList(), from * second, to * second, care = care).run { false })
      assertEquals(listOf(gap), p.gaps.map { it.from to it.to }); assertEquals(to * second, p.to)
    }
  }
  @Test fun `live after the crash - the class that goes on is heard on from the files and from the recorder, the gap once, also after one more start`() {
    val f = dir.newFolder(); val folder = dir.newFolder(); val s = talk(120.0); die(f.path, "c1", "${20 * second}", "${35 * second}"); s.there = 32 * second
    ClassPaper(folder, "shruti", "S", "phone").heard(emptyList(), 20 * second); val feed = Feed(s, true); var given = 32 * RATE; val c = Clock()
    val sleep = { ms: Long -> c.t += ms; val n = minOf(s.sound.size - given, (ms * 16).toInt()); feed.add(s.sound.copyOfRange(given, given + n), given.toLong()); given += n; if (given == s.sound.size) { s.there = given.toLong(); feed.end() } }
    val p = ClassPaper(folder, "shruti", "S", "phone"); assertNull(StretchHearing(feed, ears(s), p, "en", emptyList(), p.next, now = c.now, sleep = sleep, care = Guard(f, "1", Ended(5)).on("c1")).run { false })
    val q = ClassPaper(folder, "shruti", "S", "phone"); StretchHearing(Feed(s, false), ears(s), q, "en", emptyList(), q.next, care = Guard(f, "1", Ended(5)).on("c1")).run { false }
    assertEquals(listOf(Gap(20.0, 35.0, "Shruti broke the app off here")), ClassPaper.about(folder, "shruti")!!.gaps); assertTrue(ClassPaper.words(folder, "shruti").said().containsAll(s.words.filter { it.second > 35 }.map { it.first }))
  }
  @Test fun `the recording ends inside the broken stretch - the gap ends there too`() {
    val f = dir.newFolder(); val s = talk(40.0); die(f.path, "c1", "${30 * second}", "${50 * second}"); val p = MemoryPaper(); val c = Clock()
    assertNull(StretchHearing(Feed(s, false), ears(s), p, "en", emptyList(), 0, now = c.now, sleep = c.sleep, care = Guard(f, "1", Ended(5)).on("c1")).run { false }); assertEquals(listOf(30.0 to 40.0), p.gaps.map { it.from to it.to }); assertEquals(40 * second, p.to)
  }
  @Test fun `a second crash - she rests with the reason until a new version of the app, both stretches stay left out`() {
    val f = dir.newFolder(); die(f.path, "c1", "0", "$second"); assertNull(Guard(f, "1", Ended(5)).why); die(f.path, "c2", "0", "$second")
    val g = Guard(f, "1", Ended(5)); assertTrue(g.why!!.startsWith("Shruti broke the app off")); assertEquals(g.why, Guard(f, "1", Ended(5)).why); assertEquals(g.why, assertFailsWith<Refusal> { g.load { 0 } }.message)
    val new = Guard(f, "2", Ended(5)); assertNull(new.why); assertEquals(1, new.on("c1").broken.size); assertEquals(1, new.on("c2").broken.size); assertEquals(0, new.load { 0 })
  }
  @Test fun `a crash while she is loaded - she rests at once, and not in the next version`() { val f = dir.newFolder(); die(f.path, "load"); assertTrue(Guard(f, "1", Ended(5)).why!!.startsWith("Shruti broke the app off")); assertNull(Guard(f, "2", Ended(5)).why) }
  @Test fun `a crash that only the next version finds is not its fault, but the stretch is left out`() {
    val f = dir.newFolder(); die(f.path, "c1", "0", "$second"); val g = Guard(f, "2", Ended(5)); assertNull(g.why); assertEquals(1, g.on("c1").broken.size)
    val new = left(f); die(new.path, "c3", "0", "$second"); assertNull(Guard(new, "1", Ended(5)).why)
  }
  @Test fun `the marker cannot be written - she does not hear, rather than hear unguarded`() {
    val f = dir.newFolder(); val g = Guard(f, "1", Ended(5)); f.deleteRecursively(); f.writeText("no folder"); var asked = false
    assertFailsWith<Refusal> { g.on("c1").during(0, second) { asked = true } }; assertFailsWith<Refusal> { g.load { asked = true; 0 } }; assertFalse(asked)
  }
  @Test fun `one marker at a time - two hearings never write over each other's`() {
    val f = dir.newFolder(); val g = Guard(f, "1", Ended(5)); val inside = CountDownLatch(1); val go = CountDownLatch(1); var other = false
    val a = thread { g.on("c1").during(0, second) { inside.countDown(); go.await() } }; inside.await(); val b = thread { g.on("c2").during(5, 9) { other = true } }
    Thread.sleep(50); assertFalse(other); assertTrue(f.listFiles()!!.single().readText().contains("c1"))
    val asked = CountDownLatch(1); thread { g.why; g.on("c2").broken; asked.countDown() }; assertTrue(asked.await(2, TimeUnit.SECONDS), "asking does not wait"); go.countDown(); a.join(); b.join(); assertTrue(other)
  }
  @Test fun `she hangs - known after two minutes of one call, over when it comes back`() {
    var t = 5L; val g = Guard(dir.newFolder(), "1", Ended(5)) { t }; assertFalse(g.stuck); g.on("c1").during(0, second) { t += 119_000_000_000; assertFalse(g.stuck); t += 2_000_000_000; assertTrue(g.stuck) }; assertFalse(g.stuck)
  }

  @Test fun `the coach, the phone or our own Java ended the app - nothing is blamed however often, the stretch is heard again`() {
    // Killed by a signal from outside, too little memory, a Java crash, not answering, a permission, too much power, swiped away, force stopped, another part died, the system, the freezer, a change of the app, an update.
    for (e in listOf(Ended(2, 9), Ended(2, 15), Ended(3), Ended(4), Ended(6), Ended(8), Ended(9), Ended(10), Ended(11), Ended(12), Ended(13), Ended(14), Ended(15), Ended(16))) {
      val f = dir.newFolder(); repeat(3) { die(f, e, "c1") { it.during(0, second) { left(f) } }; val g = Guard(f, "1", e); assertNull(g.why); assertTrue(g.on("c1").broken.isEmpty()); assertFalse(File(f, "shruti-now.json").exists()) }
    }
    for (e in listOf(Ended(4), Ended(10), Ended(16))) { val f = dir.newFolder(); repeat(3) { dieLoading(f, e) }; assertNull(Guard(f, "1", e).why) }
  }
  @Test fun `every way in which C++ crashes counts`() {
    for (e in listOf(Ended(5), Ended(2, 11), Ended(2, 6), Ended(2, 7), Ended(2, 4), Ended(2, 8))) { val f = dir.newFolder(); die(f, e, "c1") { it.during(0, second) { left(f) } }; assertEquals(1, Guard(f, "1", e).on("c1").broken.size); die(f, e, "c2") { it.during(0, second) { left(f) } }; assertEquals(Guard.RESTS, Guard(f, "1", e).why) }
  }
  @Test fun `nobody knows why, or Android older than 11 - that stretch is a gap, she is never greyed out by it`() {
    for (e in listOf(Ended(null), Ended(0), Ended(1), Ended(99), Ended(null, boot = null))) { val f = dir.newFolder(); repeat(4) { n -> die(f, e, "c$n") { it.during(0, second) { left(f) } } }; val g = Guard(f, "1", e); assertNull(g.why); repeat(4) { assertEquals(1, g.on("c$it").broken.size) } }
  }
  @Test fun `loading ends without a known reason, or for want of memory - once is nothing, twice running she rests, a load that came back in between wipes it out`() {
    for (e in listOf(Ended(null), Ended(3), Ended(2, 9))) {
      val f = dir.newFolder(); dieLoading(f, e); assertNull(Guard(f, "1", e).why); Guard(f, "1", e).load { 0 }; dieLoading(f, e); val g = Guard(f, "1", e); assertNull(g.why)
      dieLoading(f, e); assertEquals(Guard.RESTS, Guard(f, "1", e).why); assertNull(Guard(f, "2", e).why)
    }
  }
  @Test fun `the battery was empty or the phone switched off - no reason, but the phone was started since, so it is heard again`() {
    val f = dir.newFolder(); die(f, Ended(null, boot = 4), "c1") { it.during(0, second) { left(f) } }; assertTrue(Guard(f, "1", Ended(null, boot = 5)).on("c1").broken.isEmpty())
    val h = dir.newFolder(); die(h, Ended(5, boot = 4), "c1") { it.during(0, second) { left(h) } }; assertEquals(1, Guard(h, "1", Ended(5, boot = 5)).on("c1").broken.size, "a crash that is known stays one")
  }
  @Test fun `she hung and the coach closed the app - that stretch is left out, or she would hang there again, but she is not greyed out`() {
    val f = dir.newFolder(); val e = Ended(10, after = 150_000); repeat(3) { n -> die(f, e, "c$n") { it.during(0, second) { left(f) } } }; val g = Guard(f, "1", e); assertNull(g.why); assertEquals(1, g.on("c0").broken.size)
  }
  /** The files as they lie while the call runs are put back afterwards: as if the app had died in it. */
  private fun die(f: File, e: Past, id: String, call: (Care) -> File) { val l = call(Guard(f, "1", e).on(id)); f.deleteRecursively(); l.copyRecursively(f) }
  private fun dieLoading(f: File, e: Past) { lateinit var l: File; Guard(f, "1", e).load { l = left(f); 0 }; f.deleteRecursively(); l.copyRecursively(f) }

  private fun crashedOnce(f: File, id: String) = die(f, Ended(5), id) { it.during(0, second) { left(f) } }
  private val book get() = "shruti-broke.json"

  @Test fun `a marker that is no marker, valid JSON of the wrong shape too - nothing breaks, she says so and goes on`() {
    val app = "\"app\":\"1\",\"pid\":77,\"at\":5"
    for (text in listOf("", "no json", "{}", "[]", "{\"app\":7}", "{\"app\":\"1\"}", "{\"app\":\"1\",\"pid\":\"x\",\"at\":5}", "{\"app\":\"1\",\"pid\":{},\"at\":[]}", "{$app,\"boot\":\"x\"}", "{$app,\"class\":\"c1\"}", "{$app,\"class\":\"c1\",\"first\":\"a\",\"end\":[]}", "{$app,\"class\":\"c1\",\"first\":9,\"end\":2}")) {
      val f = dir.newFolder(); File(f, "shruti-now.json").writeText(text); val g = Guard(f, "1", Ended(5))
      assertNull(g.why, text); assertEquals(Guard.UNREAD, g.note, text); assertTrue(g.on("c1").broken.isEmpty(), text); assertFalse(File(f, "shruti-now.json").exists(), text); assertEquals(3, g.on("c1").during(0, second) { 3 }, text)
      assertNull(Guard(f, "1", Ended(5)).note, "said by the start that found it, not for ever: $text")
      // As a load that ended for no known reason: twice running she rests, or there would be no end to it.
      File(f, "shruti-now.json").writeText(text); assertEquals(Guard.RESTS, Guard(f, "1", Ended(5)).why, text)
    }
  }
  @Test fun `a book of the wrong shape - nothing breaks, she says so, and what can still be read is kept`() {
    for (text in listOf("", "no json", "{}", "[]", "{\"app\":\"1\"}", "{\"app\":[],\"places\":{},\"crashes\":\"x\",\"unsure\":{},\"rests\":7}")) {
      val f = dir.newFolder(); File(f, book).writeText(text); val g = Guard(f, "1", Ended(5)); assertNull(g.why, text); assertEquals(Guard.UNREAD, g.note, text); assertEquals(0, g.load { 0 }, text); assertNull(Guard(f, "1", Ended(5)).note, text)
    }
    val f = dir.newFolder(); File(f, book).writeText("{\"app\":\"1\",\"crashes\":\"x\",\"rests\":true,\"places\":[7,{\"class\":\"c1\"},{\"class\":\"c2\",\"first\":0,\"end\":16000}]}")
    val g = Guard(f, "1", Ended(5)); assertEquals(Guard.RESTS, g.why); assertEquals(Guard.UNREAD, g.note); assertEquals(1, g.on("c2").broken.size); assertTrue(g.on("c1").broken.isEmpty())
  }
  @Test fun `nothing wrong with the files - nothing is said`() { val f = dir.newFolder(); assertNull(Guard(f, "1", Ended(5)).note); crashedOnce(f, "c1"); assertNull(Guard(f, "1", Ended(5)).note); assertNull(Guard(f, "1", Ended(5)).note) }

  @Test fun `a deleted class leaves no trace, and that she must rest is not forgotten`() {
    val f = dir.newFolder(); crashedOnce(f, "c-20261231-101500"); crashedOnce(f, "c-20261231-111500"); val g = Guard(f, "1", Ended(5)); assertEquals(Guard.RESTS, g.why)
    g.keep { it == "c-20261231-111500" }; assertFalse("101500" in File(f, book).readText()); assertEquals(1, g.on("c-20261231-111500").broken.size)
    g.keep { false }; assertFalse("c-2026" in f.listFiles()!!.joinToString { it.name + it.readText() }); assertTrue(g.on("c-20261231-111500").broken.isEmpty()); assertEquals(Guard.RESTS, g.why)
    val next = Guard(f, "1", Ended(5)); assertEquals(Guard.RESTS, next.why); assertNull(next.note)
  }
  @Test fun `one crash is still counted after Delete all - the second one makes her rest`() { val f = dir.newFolder(); crashedOnce(f, "c1"); Guard(f, "1", Ended(5)).keep { false }; crashedOnce(f, "c2"); assertEquals(Guard.RESTS, Guard(f, "1", Ended(5)).why) }
  @Test fun `Delete all while she works - the marker of that call stays, and nobody waits for her`() {
    val f = dir.newFolder(); crashedOnce(f, "c1"); val g = Guard(f, "1", Ended(5)); val inside = CountDownLatch(1); val go = CountDownLatch(1); val a = thread { g.on("c2").during(0, second) { inside.countDown(); go.await() } }; inside.await()
    val done = CountDownLatch(1); thread { g.keep { false }; done.countDown() }
    try { assertTrue(done.await(2, TimeUnit.SECONDS)); assertTrue(File(f, "shruti-now.json").exists()); assertFalse("c1" in File(f, book).readText()) } finally { go.countDown(); a.join() }
    assertFalse(File(f, "shruti-now.json").exists())
  }
  @Test fun `the book cannot be written at Delete all - it is written before she hears again`() {
    val f = dir.newFolder(); crashedOnce(f, "c1"); val g = Guard(f, "1", Ended(5)); val block = File(f, "$book.part").apply { mkdir() }; g.keep { false }; assertTrue("c1" in File(f, book).readText()); block.delete(); g.on("c2").during(0, second) {}; assertFalse("c1" in File(f, book).readText())
  }

  @Test fun `Shruti hears no other class while one is recorded, every other engine and the class itself may`() {
    val r = Recording(); assertNull(r.why("shruti", "c1")); r.onStart("c2"); val why = r.why("shruti", "c1"); assertTrue(!why.isNullOrBlank() && "c1" !in why && "c2" !in why)
    assertNull(r.why("shruti", "c2")); assertNull(r.why("android", "c1")); assertNull(r.why("stand-in", "c1")); r.onStop(); assertNull(r.why("shruti", "c1"))
  }
  @Test fun `live on an old class, then another one is recorded - she stops before the next stretch and says why, what was heard stays, other engines go on`() {
    for ((engine, ends) in listOf("shruti" to true, "android" to false)) {
      val r = Recording(); val s = talk(120.0); val folder = dir.newFolder(); val p = ClassPaper(folder, engine, "S", "phone"); val c = Clock(); var n = 0; var why: String? = null; lateinit var f: Follow
      f = Follow("c1", s, { feed -> r.watched(engine, "c1", StretchHearing(feed, { x, l, k -> if (++n == 2) r.onStart("c2"); ears(s).hear(x, l, k) }, p, "en", emptyList(), p.next, now = c.now, sleep = c.sleep)) }, { why = it; p.stopped(it) }, c.now, { c.t += it; if (it == 200L) f.finish() }); f.run()
      val said = ClassPaper.words(folder, engine).said(); if (ends) { assertEquals(2, n); assertEquals(r.why("shruti", "c1"), why); assertTrue(said.isNotEmpty() && said.size < s.words.size); assertEquals(why, ClassPaper.transcript(folder, "c1", engine, s.sound.size.toLong())!!.getJSONArray("gaps").getJSONObject(0).getString("why")) } else { assertNull(why); assertEquals(s.words.map { it.first }, said) }
    }
  }
  @Test fun `the class itself is recorded - its own hearing is not stopped`() { val r = Recording(); r.onStart("c1"); assertNull(r.watched("shruti", "c1", Hearer { stop -> if (stop()) "stopped" else null }).run { false }) }
}
