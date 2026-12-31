package expo.modules.listenerhear.core

import java.io.File
import java.io.FileOutputStream
import org.json.JSONArray
import org.json.JSONObject

/** Where an engine writes what it heard. */
interface Paper {
  /** Final words, and the place up to which all was heard. Kept at once and together. */ fun heard(list: List<Heard>, to: Long)
  /** Words that may still change; never kept. */ fun maybe(h: Heard) {}
  fun gap(g: Gap); fun worked(ms: Long)
}

class MemoryPaper(private val tell: (Heard, Boolean) -> Unit = { _, _ -> }) : Paper {
  val words = ArrayList<Heard>(); val gaps = ArrayList<Gap>(); var ms = 0L; private set; var to = 0L; private set
  override fun heard(list: List<Heard>, to: Long) { words += list; this.to = maxOf(this.to, to); list.forEach { tell(it, true) } }
  override fun maybe(h: Heard) = tell(h, false)
  override fun gap(g: Gap) { gaps += g }
  override fun worked(ms: Long) { this.ms += ms }
}

/**
 * words-<engine>.jsonl: one final utterance a line, written to the disk before anybody is told. hear-<engine>.json: how far, how long, what was left out.
 * After a kill it goes on where it stopped: a half line at the end is dropped, a line written twice is read once.
 */
class ClassPaper(private val folder: File, private val engine: String, private val runsAs: String, private val stays: String, private val tell: (Heard, Boolean) -> Unit = { _, _ -> }) : Paper {
  private val lines = File(folder, "words-$engine.jsonl")
  private val about = File(folder, "hear-$engine.json")
  private var to: Long; private var ms: Long; private val gaps: ArrayList<Gap>
  private var last = 0.0
  init {
    val old = about(folder, engine); to = old?.to ?: 0; ms = old?.ms ?: 0; gaps = ArrayList(old?.gaps ?: emptyList())
    mend(); last = words(folder, engine).maxOfOrNull { it.to } ?: 0.0
    to = maxOf(to, samplesOf(last))
  }
  private var why: String? = null
  /** Where to go on. */
  val next: Long get() = to

  @Synchronized override fun heard(list: List<Heard>, to: Long) {
    if (list.isNotEmpty()) FileOutputStream(lines, true).use { f -> f.write(list.joinToString("") { it.json().toString() + "\n" }.toByteArray()); f.fd.sync() }
    if (to > this.to) this.to = to
    why = null; keep(); list.forEach { tell(it, true) }
  }
  override fun maybe(h: Heard) = tell(h, false)
  /** The engine gave up: why the rest was not heard. Forgotten as soon as it goes on. */
  @Synchronized fun stopped(why: String) { this.why = why; keep() }
  @Synchronized override fun gap(g: Gap) { gaps += g; keep() }
  @Synchronized override fun worked(ms: Long) { this.ms += ms }

  private fun keep() {
    val part = File(folder, "hear-$engine.json.part")
    FileOutputStream(part).use { f -> f.write(JSONObject().put("runsAs", runsAs).put("stays", stays).put("to", to).put("ms", ms).put("why", why ?: JSONObject.NULL).put("gaps", JSONArray(gaps.map { it.json() })).toString().toByteArray()); f.fd.sync() }
    if (!part.renameTo(about)) { about.delete(); part.renameTo(about) }
  }
  /** Cuts off a line that a kill left half written. */
  private fun mend() {
    if (!lines.exists() || lines.length() == 0L) return
    val b = lines.readBytes(); if (b.last() == '\n'.code.toByte()) return
    val end = b.lastIndexOf('\n'.code.toByte()) + 1
    java.io.RandomAccessFile(lines, "rw").use { it.setLength(end.toLong()); it.fd.sync() }
  }

  class About(val runsAs: String, val stays: String, val to: Long, val ms: Long, val gaps: List<Gap>, val why: String?)
  companion object {
    fun about(folder: File, engine: String): About? = try {
      val o = JSONObject(File(folder, "hear-$engine.json").readText()); val g = o.getJSONArray("gaps")
      About(o.getString("runsAs"), o.getString("stays"), o.getLong("to"), o.getLong("ms"), (0 until g.length()).map { Gap.of(g.getJSONObject(it)) }, if (o.isNull("why")) null else o.getString("why"))
    } catch (_: Exception) { null }
    fun words(folder: File, engine: String): List<Heard> {
      val f = File(folder, "words-$engine.jsonl"); if (!f.exists()) return emptyList()
      return f.readLines().mapNotNull { try { Heard.of(JSONObject(it)) } catch (_: Exception) { null } }.distinctBy { it.id to it.words }.sortedBy { it.from }
    }
    /** null: this engine never heard this class. `there`: samples recorded so far. */
    fun transcript(folder: File, classId: String, engine: String, there: Long): JSONObject? {
      val a = about(folder, engine); val w = words(folder, engine); if (a == null && w.isEmpty()) return null
      val to = maxOf(a?.to ?: 0, samplesOf(w.maxOfOrNull { it.to } ?: 0.0))
      val gaps = (a?.gaps ?: emptyList()) + if (there - to > RATE) listOf(Gap(secondsOf(to), secondsOf(there), a?.why ?: "Not heard yet")) else emptyList()
      return json(classId, engine, a?.runsAs ?: "", a?.stays ?: "unknown", 0.0, secondsOf(maxOf(to, there)), w, a?.ms ?: 0, gaps)
    }
    fun json(classId: String, engine: String, runsAs: String, stays: String, from: Double, to: Double, words: List<Heard>, ms: Long, gaps: List<Gap>): JSONObject =
      JSONObject().put("classId", classId).put("engine", engine).put("runsAs", runsAs).put("stays", stays).put("from", from).put("to", to)
        .put("utterances", JSONArray(words.sortedBy { it.from }.map { it.json() })).put("ms", ms).put("gaps", JSONArray(gaps.sortedBy { it.from }.map { it.json() }))
  }
}
