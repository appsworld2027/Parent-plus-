package expo.modules.listenerhear.core

import expo.modules.listenerrecorder.Turns
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream

/** What an engine that can take the whole app down needs around it, for one class. */
interface Care {
  /** Places (samples of the class) where it did so: never given to it again. */ val broken: List<LongRange>
  /** What the gap says there. */ val here: String get() = Guard.HERE
  /** Works on one stretch; if the app dies in it, the next start knows where. */ fun <T> during(first: Long, end: Long, f: () -> T): T
}

/** How a process of ours ended, as the phone wrote it down: android.app.ApplicationExitInfo, its reason, status, time and own words. */
class Exit(val reason: Int, val status: Int, val at: Long, val note: String? = null) {
  /** For want of memory: said by the phone, a plain kill from outside where it cannot say so, or the limit for each app of Android 17. */
  val memory get() = reason == 3 || (reason == 2 && status == 9) || note?.startsWith("MemoryLimiter") == true
}
/** What this phone knows of itself and of the app's earlier processes. */
interface Past {
  /** This process. */ val pid: Int
  /** How often the phone was started; null where it does not keep exits either (before Android 11). */ val boot: Int?
  /** null: it does not know. */ fun exit(pid: Int, since: Long): Exit?
}
/** Whose doing it was that a call into Shruti never came back. */
internal enum class Blame { HERS, NOT_HERS, NOBODY_KNOWS;
  companion object {
    private const val SIGNALED = 2; private const val LOW_MEMORY = 3; private const val CRASH_NATIVE = 5
    /** 4 a Java crash, 6 not answering, 7 and 8 start and permission, 9 power, 10 and 11 the coach, 12 another program, 13 and 14 the system, 15 and 16 a change or an update of the app. */ private val OTHERS = setOf(4, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16)
    /** SIGILL, SIGTRAP, SIGABRT, SIGBUS, SIGFPE, SIGSEGV, SIGSYS: a program that breaks by itself. */ private val BREAKS = setOf(4, 5, 6, 7, 8, 11, 31)

    /** `began`: when the call did; `started`: the phone was started since. */
    fun of(e: Exit?, began: Long, loading: Boolean, started: Boolean): Blame = when {
      // No reason, but the phone went off too: an empty battery.
      e == null -> if (started) NOT_HERS else NOBODY_KNOWS
      e.reason == CRASH_NATIVE || (e.reason == SIGNALED && e.status in BREAKS) -> HERS
      // She hung before somebody closed the app, and would hang there again.
      e.at - began > HANGING_MS -> NOBODY_KNOWS
      // Want of memory may come from her model or from the whole phone.
      e.reason == LOW_MEMORY || e.reason == SIGNALED -> if (loading) NOBODY_KNOWS else NOT_HERS
      e.reason in OTHERS -> NOT_HERS
      else -> NOBODY_KNOWS // also 1, the app ended itself: nothing of ours asks for that
    }
    const val HANGING_MS = 120_000L
  }
}

/** An engine that can take the app down. `one`: its lock, one call at a time. `heavy`: its model alone can be too much for the phone, so a kill for want of memory in its work, or one crash, makes it rest. */
class Guarded(val name: String, val file: String, internal val one: Any, val heavy: Boolean, /** It shares its library with the coach's voice. */ internal val turns: Turns? = null) {
  val here = "$name broke the app off here"
  val rests = "$name broke the app off, so ${if (heavy) "it" else "she"} rests until there is a new version of the app"
  val memory = "The phone ended the app for want of memory while $name worked, so it rests until there is a new version of the app"
  val hangs = "$name does not answer any more; close the app and open it again"
  companion object { val SHRUTI = Guarded("Shruti", "shruti", Shruti.ONE, false); val INDIC = Guarded("IndicConformer", "indic", Any(), true, Turns.SHERPA) }
}

/**
 * A crash inside Shruti's C++ cannot be caught: it ends the app and the recording with it. So before every call into it a marker is written, and removed when the call comes back, also with an error.
 * A marker that is still there at the next start tells where the app was broken off, and the phone tells why (Blame):
 * - a crash of hers: that stretch is left out from then on; after a crash while loading, or a second one, she rests until a new version of the app;
 * - the coach, the phone, an update, our own Java: nothing is blamed, the stretch is heard again;
 * - nobody knows: that stretch is left out, but she does not rest for it; only when loading ends so twice running, or there would be no end to it.
 * A file that cannot be read, or holds something else, never throws, or no engine at all would hear: a marker counts as a load that ended for no known reason, the book as empty where it cannot be read, and `note` says so.
 * The files hold class, place, version, process and time, never a word or a name. The places of a deleted class go with it (`keep`); how often she crashed and that she rests stay.
 * IndicConformer has a guard and files of its own (`of`), with the stricter rule of Guarded.heavy.
 * Make it once per process and engine, before the first call. `folder`: outside every backup.
 */
class Guard(private val folder: File, private val app: String, private val past: Past, private val of: Guarded = Guarded.SHRUTI, private val now: () -> Long = System::nanoTime) {
  private data class Place(val id: String, val first: Long, val end: Long)
  private class Mark(val app: String, val pid: Int, val at: Long, val boot: Int?, val place: Place?)
  private val marker = File(folder, "${of.file}-now.json"); private val book = File(folder, "${of.file}-broke.json")
  @Volatile private var places: List<Place> = emptyList(); private var crashes = 0; /** Loads that ended for no known reason since the last one that came back. */ private var unsure = 0; @Volatile private var saved = true
  /** Since when a call runs. */ @Volatile private var since: Long? = null

  /** null: she may hear; otherwise why she rests. Never waits for a running call. */
  @Volatile var why: String? = null; private set
  /** Not null: the files of the last start could not be read. She may hear all the same. */ var note: String? = null; private set
  /** One call has run for two minutes; it hears 30 s of sound at most, and for Shruti also the parts of it that she left out, again. */
  val stuck: Boolean get() = since?.let { now() - it > Blame.HANGING_MS * 1_000_000 } ?: false

  init {
    if (book.exists()) part(null) { JSONObject(book.readText()) }?.let { o ->
      val p = part(JSONArray()) { o.getJSONArray("places") }; places = (0 until p.length()).mapNotNull { part(null) { place(p.getJSONObject(it)) } }
      if (part("") { o.getString("app") } == app) { crashes = part(0) { o.getInt("crashes") }; unsure = part(0) { o.getInt("unsure") }; if (part(false) { o.getBoolean("rests") }) why = if (part(false) { o.optBoolean("memory") }) of.memory else of.rests }
    }
    if (marker.exists()) { broke(part(null) { mark(JSONObject(marker.readText())) }); save() } else if (note != null) save()
  }
  /** What can be read of a file; the rest is `none`, and said. */
  private fun <T> part(none: T, f: () -> T): T = try { f() } catch (_: Exception) { note = UNREAD; none }
  private fun broke(m: Mark?) {
    val mine = m == null || m.app == app; val at = m?.place
    // Written down already, but the marker was not removed any more.
    if (at != null && at in places) return
    val began = m?.at ?: 0; val boot = past.boot
    val exit = m?.let { past.exit(it.pid, began) }
    if (of.heavy && exit?.memory == true) { if (at != null) places = places + at; if (mine) why = of.memory; return }
    val blame = Blame.of(exit, began, at == null, boot != null && m?.boot != null && m.boot != boot)
    if (blame == Blame.NOT_HERS) return
    if (at != null) places = places + at
    if (!mine) return
    if (blame == Blame.HERS) { if (++crashes >= 2 || at == null || of.heavy) why = of.rests } else if (at == null && ++unsure >= 2) why = of.rests
  }

  fun load(f: () -> Int): Int { why?.let { throw Refusal(it) }; return marked(JSONObject(), f).also { if (unsure > 0) { unsure = 0; save() } } }
  fun on(classId: String): Care = object : Care {
    override val here get() = of.here
    override val broken get() = places.filter { it.id == classId }.map { it.first until it.end }.sortedBy { it.first }
    override fun <T> during(first: Long, end: Long, f: () -> T): T = marked(json(Place(classId, first, end)), f)
  }

  /** Forgets the places of classes that are not on the phone any more; when a class was deleted and at every start. Waits for no call and leaves its marker alone. */
  fun keep(exists: (String) -> Boolean) = synchronized(book) {
    val left = places.filter { exists(it.id) }
    // Not written now: before she hears again, or at the next start.
    if (left.size < places.size) { places = left; if (!writeBook()) saved = false }
  }

  /** The lock of the engine itself: one call, one marker; before both the turn in the library, so that a crash of the coach's voice is never laid on this engine. */
  private fun <T> marked(what: JSONObject, f: () -> T): T = if (of.turns == null) alone(what, f) else of.turns.first { alone(what, f) }
  private fun <T> alone(what: JSONObject, f: () -> T): T = synchronized(of.one) {
    if (!saved) save()
    if (!saved || !write(marker, what.put("app", app).put("pid", past.pid).put("at", System.currentTimeMillis()).put("boot", past.boot))) throw Refusal("${of.name} cannot start safely on this phone; is it full?")
    since = now(); try { f() } finally { since = null; marker.delete() }
  }

  /** The marker goes only when the book is safe. */
  private fun save() = synchronized(book) { saved = writeBook(); if (saved) marker.delete() }
  private fun writeBook() = write(book, JSONObject().put("app", app).put("crashes", crashes).put("unsure", unsure).put("rests", why != null).put("memory", why == of.memory).put("places", JSONArray(places.map(::json))))
  /** Whole or not at all. */
  private fun write(f: File, o: JSONObject): Boolean { val part = File(f.path + ".part"); return try {
    FileOutputStream(part).use { it.write(o.toString().toByteArray()); if (f == book) it.fd.sync() }; part.renameTo(f)
  } catch (_: java.io.IOException) { part.delete(); false } }
  private fun json(p: Place) = JSONObject().put("class", p.id).put("first", p.first).put("end", p.end)
  private fun place(o: JSONObject) = Place(o.getString("class"), o.getLong("first"), o.getLong("end")).also { require(it.first in 0 until it.end) }
  private fun mark(o: JSONObject) = Mark(o.getString("app"), o.getInt("pid"), o.getLong("at"), if (o.has("boot")) o.getInt("boot") else null, if (o.has("class")) place(o) else null)

  companion object {
    const val UNREAD = "what was noted of an earlier crash could not be read"
    val HERE = Guarded.SHRUTI.here
    val RESTS = Guarded.SHRUTI.rests
    val HANGS = Guarded.SHRUTI.hangs
  }
}

/** Which class is recorded now, as the recorder tells every ear. A crash of an engine would end it, so Shruti and IndicConformer hear no other class meanwhile. */
class Recording {
  @Volatile private var id: String? = null
  fun onStart(id: String) { this.id = id }
  fun onStop() { id = null }
  /** null: this engine may hear this class now. */
  fun why(engine: String, classId: String): String? { val now = id; val name = listOf(Guarded.SHRUTI, Guarded.INDIC).firstOrNull { it.file == engine }?.name; return if (name != null && now != null && now != classId) "Another class is being recorded. $name can hear this one when the recording is stopped" else null }
  /** The same hearing, but it ends before its next stretch, with the reason, when the recording of another class begins. */
  fun watched(engine: String, classId: String, h: Hearer) = unless(h) { why(engine, classId) }
}

/** The same hearing, but it ends before its next stretch as soon as `why` gives a reason. */
fun unless(h: Hearer, why: () -> String?) = Hearer { stop -> var other: String? = null; h.run { if (other == null) other = why(); other != null || stop() } ?: other }
