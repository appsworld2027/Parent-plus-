import expo.modules.listenerhear.indic.IndicEngine
import expo.modules.listenerhear.core.*
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assume.assumeTrue
import org.junit.Test
import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.test.assertEquals
import kotlin.test.assertTrue

/** The real IndicConformer on computer voices, on Linux: ../real/indic.sh. Never in CI. Counted by count.mts beside Shruti. */
class RealIndicTest {
  private val folder = File(System.getenv("LISTENER_REAL") ?: "."); private val model = File(System.getenv("LISTENER_INDIC") ?: ".")
  private fun open(threads: Int = 2) = Indic(IndicEngine(File(model, "model.int8.onnx"), File(model, "tokens.txt"), threads))
  private fun list() = JSONArray(File(folder, "list.json").readText()).let { a -> (0 until a.length()).map(a::getJSONObject) }
  private fun sound(id: String): ShortArray { val b = File(folder, "$id.pcm").readBytes(); return ShortArray(b.size / 2).also { ByteBuffer.wrap(b).order(ByteOrder.LITTLE_ENDIAN).asShortBuffer().get(it) } }
  private fun status(key: String) = File("/proc/self/status").readLines().first { it.startsWith("$key:") }.filter(Char::isDigit).toInt() / 1024
  private val real get() = System.getenv("LISTENER_INDIC") != null

  @Test fun `words with times in order, twice alike, and odd sounds do no harm`() { assumeTrue("only by hand", real)
    open().use { e -> val s = sound(list().first { it.getString("language") == "hi" }.getString("id")); val w = e.hear(s, "hi", emptyList())
      assertTrue(w.size > 4); assertTrue(w.zipWithNext().all { (a, b) -> a.from <= b.from && a.to <= b.from + .05 }); assertTrue(w.all { it.score == null && it.to <= s.size.toDouble() / RATE }); assertEquals(w, e.hear(s, "hi", emptyList()))
      for (n in listOf(0, 1, 400, 1600, 8000, 10 * RATE)) e.hear(ShortArray(n), "hi", emptyList()); e.hear(ShortArray(16000) { if (it % 2 == 0) Short.MAX_VALUE else Short.MIN_VALUE }, "hi", emptyList()) }
  }

  /** LISTENER_HOW: whole | cut | cut:short=..,long=.. ; one run for one line, so that the memory is its own. */
  @Test fun `measure`() { assumeTrue("only by hand", real)
    val how = System.getenv("LISTENER_HOW") ?: "cut"; val o = how.substringAfter(':', "").split(',').filter { '=' in it }.associate { it.substringBefore('=') to it.substringAfter('=').toDouble() }
    val rule = if (how == "whole") null else Indic.RULE.let { it.copy(short = o["short"] ?: it.short, long = o["long"] ?: it.long, silence = o["silence"] ?: it.silence, over = o["over"] ?: it.over) }
    val before = status("VmRSS"); val t0 = System.nanoTime(); open().use { e -> val load = (System.nanoTime() - t0) / 1_000_000; val loaded = status("VmRSS"); val rows = JSONArray(); var took = 0L; var seconds = 0.0; var most = 0L
      for (x in list()) { if (x.getString("language") == "en" || (rule == null && x.getString("kind") == "class")) continue
        val s = sound(x.getString("id")); val loud = LoudSeconds().also { it.add(s, 0) }
        val parts = if (rule == null) listOf(Stretch(0, s)) else Cutter(rule).let { c -> (s.indices step 1600).flatMap { c.add(s.copyOfRange(it, minOf(s.size, it + 1600)), it.toLong()) } + c.finish() }
        val words = parts.flatMap { p -> val t = System.nanoTime(); val w = e.hear(p.samples, "hi", emptyList()); val ms = (System.nanoTime() - t) / 1_000_000; took += ms; most = maxOf(most, ms); seconds += p.samples.size.toDouble() / RATE; val at = p.first.toDouble() / RATE; w.map { it.copy(from = it.from + at, to = it.to + at) } }
        rows.put(JSONObject().put("id", x.getString("id")).put("parts", JSONArray(parts.map { JSONArray(listOf(it.first.toDouble() / RATE, it.end.toDouble() / RATE)) })).put("loud", JSONArray(loud.within(0.0, 1e6))).put("words", JSONArray(words.map { JSONObject().put("text", it.text).put("from", it.from).put("to", it.to) })))
      }
      println("$how: before $before MB, loaded $loaded MB in $load ms, most ${status("VmHWM")} MB")
      File(folder, "heard-indic-${how.replace(Regex("[^a-z0-9.=-]"), "_")}.json").writeText(JSONObject().put("how", "indic $how").put("ms", took).put("seconds", seconds).put("longestCallMs", most).put("memoryMb", status("VmHWM")).put("rows", rows).toString()) }
  }
}
