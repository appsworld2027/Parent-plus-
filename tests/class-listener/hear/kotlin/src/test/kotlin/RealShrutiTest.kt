import expo.modules.listenerhear.core.*
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assume.assumeTrue
import org.junit.Before
import org.junit.Test
import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertNull
import kotlin.test.assertTrue

/** The real engine and model on computer voices, on Linux: ../real/real.sh. Never in CI. LISTENER_REAL: the folder of sounds.mts. LISTENER_HOW: what to measure, several parted by a space. */
class RealShrutiTest {
  private val folder get() = File(System.getenv("LISTENER_REAL")!!)
  private val model = File("../../../../listener/modules/hear/native/assets", Shruti.MODEL)
  @Before fun real() { assumeTrue("only by hand", System.getenv("LISTENER_REAL") != null); assertNull(Shruti.missing()) }

  private fun list() = JSONArray(File(folder, "list.json").readText()).let { a -> (0 until a.length()).map(a::getJSONObject) }
  private fun sound(id: String): ShortArray { val b = File(folder, "$id.pcm").readBytes(); return ShortArray(b.size / 2).also { ByteBuffer.wrap(b).order(ByteOrder.LITTLE_ENDIAN).asShortBuffer().get(it) } }
  private fun status(key: String) = File("/proc/self/status").readLines().first { it.startsWith("$key:") }.filter(Char::isDigit).toInt()

  @Test fun `hears a sentence with times inside the sound, twice alike, and again after closing`() {
    val s = sound("en02"); val one = Shruti.open(model); val words = one.hear(s, "en", emptyList())
    assertTrue(words.size > 8); assertTrue(words.zipWithNext().all { (a, b) -> a.from <= b.from }); assertTrue(words.all { it.score!! in 0.0..1.0 && it.to <= s.size.toDouble() / RATE })
    assertEquals(words, one.hear(s, "en", emptyList())); one.close(); assertFailsWith<java.io.IOException> { one.hear(s, "en", emptyList()) }
    assertEquals(words, Shruti.open(model).use { it.hear(s, "en", emptyList()) })
  }
  @Test fun `odd sounds do no harm`() {
    Shruti.open(model).use { e -> for (n in listOf(1, 100, 399, 1600, 8000, 30 * RATE)) for (l in listOf("en", "hi", "mixed")) e.hear(ShortArray(n), l, listOf("Asha", "😀", "मीरा")); e.hear(ShortArray(16000) { if (it % 2 == 0) Short.MAX_VALUE else Short.MIN_VALUE }, "en", emptyList()) }
  }
  @Test fun `two threads work - a computer with more has the rest free`() {
    assumeTrue(Runtime.getRuntime().availableProcessors() >= 4); val cpu = java.lang.management.ManagementFactory.getOperatingSystemMXBean() as com.sun.management.OperatingSystemMXBean
    Shruti.open(model).use { e -> val s = sound(list().first { it.getString("kind") == "class" }.getString("id")); e.hear(s, "en", emptyList())
      val c = cpu.processCpuTime; val t = System.nanoTime(); e.hear(s, "en", emptyList()); val busy = (cpu.processCpuTime - c).toDouble() / (System.nanoTime() - t); println("cores busy: %.2f".format(busy)); assertTrue(busy in 1.2..2.3, "$busy") }
  }
  @Test fun `the whole way - files, cutter, engine, paper on the disk`() {
    val s = sound(list().first { it.getString("id").startsWith("en-quiet") }.getString("id")); val at = java.nio.file.Files.createTempDirectory("class").toFile()
    try {
      val files = object : Recorded { override fun until() = s.size.toLong(); override fun samples(first: Long, count: Int) = s.copyOfRange(first.toInt(), first.toInt() + count) }
      val paper = ClassPaper(at, "shruti", "Shruti", "phone")
      Shruti.open(model).use { assertNull(StretchHearing(Feed(files, false), it, paper, "en", emptyList(), 0).run { false }) }
      assertEquals(s.size.toLong(), paper.next); assertTrue(File(at, "words-shruti.jsonl").readLines().size > 5)
    } finally { at.deleteRecursively() }
  }

  /** whole | cut | cut:short=..,pause=..,long=..,silence=..,edge=..,over=.. ; "+names" with names as keywords. One file with the words of each. */
  @Test fun `measure`() {
    val names = File("../../../../testing/v6/ai-measure/notes.json").readText().let { JSONObject(it).getJSONArray("children") }.let { a -> (0 until a.length()).map(a::getString) }
    val how = System.getenv("LISTENER_HOW").orEmpty().split(' ').filter { it.isNotBlank() }; if (how.isEmpty()) return
    Shruti.open(model).use { e -> for (h in how) {
      val told = if (h.endsWith("+names")) names else emptyList(); val rule = rule(h.removeSuffix("+names")); val rows = JSONArray(); var took = 0L; var seconds = 0.0; var most = 0L
      for (x in list()) {
        if (rule != null && x.getString("kind") == "note" && x.getString("language") != "none") continue
        val s = sound(x.getString("id")); val loud = LoudSeconds().also { it.add(s, 0) }
        val parts = if (rule == null) listOf(Stretch(0, s)) else Cutter(rule).let { c -> (s.indices step 1600).flatMap { c.add(s.copyOfRange(it, minOf(s.size, it + 1600)), it.toLong()) } + c.finish() }
        val words = parts.flatMap { p -> val t = System.nanoTime(); val w = e.hear(p.samples, x.getString("told"), told); val ms = (System.nanoTime() - t) / 1_000_000; took += ms; most = maxOf(most, ms); seconds += p.samples.size.toDouble() / RATE; val at = p.first.toDouble() / RATE; w.map { it.copy(from = it.from + at, to = it.to + at) } }
        rows.put(JSONObject().put("id", x.getString("id")).put("parts", JSONArray(parts.map { JSONArray(listOf(it.first.toDouble() / RATE, it.end.toDouble() / RATE)) })).put("loud", JSONArray(loud.within(0.0, 1e6)))
          .put("words", JSONArray(words.map { JSONObject().put("text", it.text).put("from", it.from).put("to", it.to).put("score", it.score) })))
      }
      File(folder, "heard-${h.replace(Regex("[^a-z0-9.+=-]"), "_")}.json").writeText(JSONObject().put("how", h).put("ms", took).put("seconds", seconds).put("longestCallMs", most).put("memoryMb", status("VmHWM") / 1024).put("rows", rows).toString())
    } }
  }
  private fun rule(h: String): Cutter.Rule? {
    if (h == "whole") return null
    val o = h.substringAfter(':', "").split(',').filter { '=' in it }.associate { it.substringBefore('=') to it.substringAfter('=').toDouble() }; val d = Cutter.Rule()
    return Cutter.Rule(o["short"] ?: d.short, o["pause"] ?: d.pause, o["long"] ?: d.long, o["silence"] ?: d.silence, o["edge"] ?: d.edge, o["over"] ?: d.over, o["still"] ?: d.still)
  }
}
