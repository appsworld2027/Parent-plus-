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
object Dies { @JvmStatic fun main(a: Array<String>) { val g = Guard(File(a[0]), "1"); if (a[1] == "load") g.load { Runtime.getRuntime().halt(134); 0 } else g.on(a[1]).during(a[2].toLong(), a[3].toLong()) { Runtime.getRuntime().halt(134) } } }

/** A crash inside Shruti's C++ ends the whole app. What the next start knows of it. */
class GuardTest {
  @get:Rule val dir = TemporaryFolder()
  private val second = RATE.toLong()
  private fun die(vararg a: String) { val p = ProcessBuilder(File(System.getProperty("java.home"), "bin/java").path, "-cp", System.getProperty("java.class.path"), "Dies", *a).redirectErrorStream(true).start(); p.inputStream.readBytes(); assertEquals(134, p.waitFor()) }
  /** What lies on the disk at this moment, as an app that died now would leave it. */
  private fun left(f: File) = dir.newFolder().also { f.copyRecursively(it, overwrite = true) }
  private fun ears(s: Script) = Ears { x, _, _ -> s.heard(x).map { HeardWord(it.text, it.at!! / 1000.0, it.at!! / 1000.0 + 0.3, it.score) } }

  @Test fun `the marker is there while she works and gone afterwards, after a fault and out of memory too - then nothing is blamed`() {
    val f = dir.newFolder(); val g = Guard(f, "1"); val c = g.on("c1")
    assertEquals(7, c.during(0, second) { assertTrue(f.list()!!.isNotEmpty()); 7 }); assertEquals(0, f.list()!!.size)
    for (e in listOf(java.io.IOException("x"), OutOfMemoryError())) { assertTrue(runCatching { c.during(0, second) { throw e } }.isFailure); assertTrue(runCatching { g.load { throw e } }.isFailure) }
    assertEquals(0, f.list()!!.size); val next = Guard(f, "1"); assertNull(next.why); assertTrue(next.on("c1").broken.isEmpty())
  }
  @Test fun `the marker holds the class, the place and the version, nothing that was said and no name`() {
    val f = dir.newFolder(); val s = talk(30.0); var text = ""
    StretchHearing(Feed(s, false), { _, _, _ -> text = f.listFiles()!!.joinToString { it.name + it.readText() }; listOf(HeardWord("secret", 0.0, 1.0, null)) }, MemoryPaper(), "en", listOf("Asha"), 0, care = Guard(f, "7.1").on("c1")).run { false }
    for (x in listOf("c1", "7.1", "first", "end")) assertTrue(x in text, text); for (x in listOf("Asha", "secret", "word")) assertFalse(x in text, text)
  }
  @Test fun `the app really dies in one stretch - next time that stretch is a gap with its reason, everything around it is heard, and it stays so`() {
    val f = dir.newFolder(); val s = talk(120.0); die(f.path, "c1", "${40 * second}", "${55 * second}")
    repeat(2) {
      val g = Guard(f, "1"); assertNull(g.why); assertEquals(listOf(40 * second until 55 * second), g.on("c1").broken); assertTrue(g.on("c2").broken.isEmpty())
      val p = MemoryPaper(); val given = ArrayList<Pair<Long, Long>>()
      val care = object : Care { val c = g.on("c1"); override val broken get() = c.broken; override fun <T> during(first: Long, end: Long, f: () -> T): T { given += first to end; return c.during(first, end, f) } }
      val c = Clock(); assertNull(StretchHearing(Feed(s, false), ears(s), p, "en", emptyList(), 0, now = c.now, sleep = c.sleep, care = care).run { false })
      assertEquals(listOf(Gap(40.0, 55.0, "Shruti broke the app off here")), p.gaps); assertTrue(given.isNotEmpty() && given.all { (a, b) -> b <= 40 * second || a >= 55 * second }, "$given")
      assertTrue(p.words.said().containsAll(s.words.filter { it.third < 40 || it.second > 55 }.map { it.first })); assertEquals(s.sound.size.toLong(), p.to)
    }
  }
  @Test fun `hearing a piece again that lies half or whole in the broken stretch`() {
    val f = dir.newFolder(); val s = talk(120.0); die(f.path, "c1", "${40 * second}", "${55 * second}"); val care = Guard(f, "1").on("c1")
    for ((from, to, gap) in listOf(Triple(50, 70, 50.0 to 55.0), Triple(30, 45, 40.0 to 45.0), Triple(42, 50, 42.0 to 50.0))) {
      val p = MemoryPaper(); assertNull(StretchHearing(Feed(s, false), ears(s), p, "en", emptyList(), from * second, to * second, care = care).run { false })
      assertEquals(listOf(gap), p.gaps.map { it.from to it.to }); assertEquals(to * second, p.to)
    }
  }
  @Test fun `live after the crash - the class that goes on is heard on from the files and from the recorder, the gap once, also after one more start`() {
    val f = dir.newFolder(); val folder = dir.newFolder(); val s = talk(120.0); die(f.path, "c1", "${20 * second}", "${35 * second}"); s.there = 32 * second
    ClassPaper(folder, "shruti", "S", "phone").heard(emptyList(), 20 * second); val feed = Feed(s, true); var given = 32 * RATE; val c = Clock()
    val sleep = { ms: Long -> c.t += ms; val n = minOf(s.sound.size - given, (ms * 16).toInt()); feed.add(s.sound.copyOfRange(given, given + n), given.toLong()); given += n; if (given == s.sound.size) { s.there = given.toLong(); feed.end() } }
    val p = ClassPaper(folder, "shruti", "S", "phone"); assertNull(StretchHearing(feed, ears(s), p, "en", emptyList(), p.next, now = c.now, sleep = sleep, care = Guard(f, "1").on("c1")).run { false })
    val q = ClassPaper(folder, "shruti", "S", "phone"); StretchHearing(Feed(s, false), ears(s), q, "en", emptyList(), q.next, care = Guard(f, "1").on("c1")).run { false }
    assertEquals(listOf(Gap(20.0, 35.0, "Shruti broke the app off here")), ClassPaper.about(folder, "shruti")!!.gaps); assertTrue(ClassPaper.words(folder, "shruti").said().containsAll(s.words.filter { it.second > 35 }.map { it.first }))
  }
  @Test fun `the recording ends inside the broken stretch - the gap ends there too`() {
    val f = dir.newFolder(); val s = talk(40.0); die(f.path, "c1", "${30 * second}", "${50 * second}"); val p = MemoryPaper(); val c = Clock()
    assertNull(StretchHearing(Feed(s, false), ears(s), p, "en", emptyList(), 0, now = c.now, sleep = c.sleep, care = Guard(f, "1").on("c1")).run { false }); assertEquals(listOf(30.0 to 40.0), p.gaps.map { it.from to it.to }); assertEquals(40 * second, p.to)
  }
  @Test fun `a second crash - she rests with the reason until a new version of the app, both stretches stay left out`() {
    val f = dir.newFolder(); die(f.path, "c1", "0", "$second"); assertNull(Guard(f, "1").why); die(f.path, "c2", "0", "$second")
    val g = Guard(f, "1"); assertTrue(g.why!!.startsWith("Shruti broke the app off")); assertEquals(g.why, Guard(f, "1").why); assertEquals(g.why, assertFailsWith<Refusal> { g.load { 0 } }.message)
    val new = Guard(f, "2"); assertNull(new.why); assertEquals(1, new.on("c1").broken.size); assertEquals(1, new.on("c2").broken.size); assertEquals(0, new.load { 0 })
  }
  @Test fun `a crash while she is loaded - she rests at once, and not in the next version`() { val f = dir.newFolder(); die(f.path, "load"); assertTrue(Guard(f, "1").why!!.startsWith("Shruti broke the app off")); assertNull(Guard(f, "2").why) }
  @Test fun `a crash that only the next version finds is not its fault, but the stretch is left out`() {
    val f = dir.newFolder(); die(f.path, "c1", "0", "$second"); val g = Guard(f, "2"); assertNull(g.why); assertEquals(1, g.on("c1").broken.size)
    val new = left(f); die(new.path, "c3", "0", "$second"); assertNull(Guard(new, "1").why)
  }
  @Test fun `the marker cannot be written - she does not hear, rather than hear unguarded`() {
    val f = dir.newFolder(); val g = Guard(f, "1"); f.deleteRecursively(); f.writeText("no folder"); var asked = false
    assertFailsWith<Refusal> { g.on("c1").during(0, second) { asked = true } }; assertFailsWith<Refusal> { g.load { asked = true; 0 } }; assertFalse(asked)
  }
  @Test fun `one marker at a time - two hearings never write over each other's`() {
    val f = dir.newFolder(); val g = Guard(f, "1"); val inside = CountDownLatch(1); val go = CountDownLatch(1); var other = false
    val a = thread { g.on("c1").during(0, second) { inside.countDown(); go.await() } }; inside.await(); val b = thread { g.on("c2").during(5, 9) { other = true } }
    Thread.sleep(50); assertFalse(other); assertTrue(f.listFiles()!!.single().readText().contains("c1"))
    val asked = CountDownLatch(1); thread { g.why; g.on("c2").broken; asked.countDown() }; assertTrue(asked.await(2, TimeUnit.SECONDS), "asking does not wait"); go.countDown(); a.join(); b.join(); assertTrue(other)
  }
  @Test fun `she hangs - known after two minutes of one call, over when it comes back`() {
    var t = 5L; val g = Guard(dir.newFolder(), "1") { t }; assertFalse(g.stuck); g.on("c1").during(0, second) { t += 119_000_000_000; assertFalse(g.stuck); t += 2_000_000_000; assertTrue(g.stuck) }; assertFalse(g.stuck)
  }

  @Test fun `Shruti hears no other class while one is recorded, every other engine and the class itself may`() {
    val r = Recording(); assertNull(r.why("shruti", "c1")); r.onStart("c2"); val why = r.why("shruti", "c1"); assertTrue(!why.isNullOrBlank() && "c1" !in why && "c2" !in why)
    assertNull(r.why("shruti", "c2")); assertNull(r.why("android", "c1")); assertNull(r.why("stand-in", "c1")); r.onStop(); assertNull(r.why("shruti", "c1"))
  }
}
