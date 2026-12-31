package expo.modules.listenerhear.core

import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream

/** What an engine that can take the whole app down needs around it, for one class. */
interface Care {
  /** Places (samples of the class) where it did so: never given to it again. */ val broken: List<LongRange>
  /** Works on one stretch; if the app dies in it, the next start knows where. */ fun <T> during(first: Long, end: Long, f: () -> T): T
}

/**
 * A crash inside Shruti's C++ cannot be caught: it ends the app and the recording with it. So before every call into it a marker is written, and removed when the call comes back, also with an error.
 * A marker that is still there at the next start tells what broke the app off: that stretch is left out from then on; after a crash while loading, or a second one, she rests until a new version of the app.
 * Whatever else ends the app during a call (the phone, the coach) looks the same and counts the same. The files hold class, place and version, never a word or a name.
 * Make it once per process, before the first call. `folder`: outside every backup.
 */
class Guard(private val folder: File, private val app: String, private val now: () -> Long = System::nanoTime) {
  private data class Place(val id: String, val first: Long, val end: Long)
  private val marker = File(folder, "shruti-now.json"); private val book = File(folder, "shruti-broke.json")
  @Volatile private var places: List<Place> = emptyList(); private var crashes = 0; private var saved = true
  /** Since when a call runs. */ @Volatile private var since: Long? = null

  /** null: she may hear; otherwise why she rests. Never waits for a running call. */
  @Volatile var why: String? = null; private set
  /** One call has run for two minutes; it hears 30 s of sound at most. */
  val stuck: Boolean get() = since?.let { now() - it > 120_000_000_000 } ?: false

  init {
    read(book)?.let { o ->
      val p = o.getJSONArray("places"); places = (0 until p.length()).map { place(p.getJSONObject(it)) }
      if (o.getString("app") == app) { crashes = o.getInt("crashes"); if (o.getBoolean("rests")) why = RESTS }
    }
    if (marker.exists()) { broke(read(marker)); save() }
  }
  private fun broke(m: JSONObject?) {
    val mine = m == null || m.getString("app") == app; val at = m?.takeIf { it.has("class") }?.let(::place)
    // Written down already, but the marker was not removed any more.
    if (at != null && at in places) return
    if (at != null) places = places + at
    if (mine && (++crashes >= 2 || (m != null && at == null))) why = RESTS
  }

  fun load(f: () -> Int): Int { why?.let { throw Refusal(it) }; return marked(JSONObject(), f) }
  fun on(classId: String): Care = object : Care {
    override val broken get() = places.filter { it.id == classId }.map { it.first until it.end }.sortedBy { it.first }
    override fun <T> during(first: Long, end: Long, f: () -> T): T = marked(json(Place(classId, first, end)), f)
  }

  /** The lock of the engine itself: one call, one marker. */
  private fun <T> marked(what: JSONObject, f: () -> T): T = synchronized(Shruti.ONE) {
    if (!saved) save()
    if (!saved || !write(marker, what.put("app", app))) throw Refusal("Shruti cannot start safely on this phone; is it full?")
    since = now(); try { f() } finally { since = null; marker.delete() }
  }

  /** The marker goes only when the book is safe. */
  private fun save() {
    saved = write(book, JSONObject().put("app", app).put("crashes", crashes).put("rests", why != null).put("places", JSONArray(places.map(::json))))
    if (saved) marker.delete()
  }
  /** Whole or not at all. */
  private fun write(f: File, o: JSONObject): Boolean = try {
    val part = File(f.path + ".part"); FileOutputStream(part).use { it.write(o.toString().toByteArray()); if (f == book) it.fd.sync() }; part.renameTo(f)
  } catch (_: java.io.IOException) { false }
  private fun read(f: File) = try { if (f.isFile) JSONObject(f.readText()) else null } catch (_: Exception) { null }
  private fun json(p: Place) = JSONObject().put("class", p.id).put("first", p.first).put("end", p.end)
  private fun place(o: JSONObject) = Place(o.getString("class"), o.getLong("first"), o.getLong("end"))

  companion object {
    const val HERE = "Shruti broke the app off here"
    const val RESTS = "Shruti broke the app off, so she rests until there is a new version of the app"
    const val HANGS = "Shruti does not answer any more; close the app and open it again"
  }
}

/** Which class is recorded now, as the recorder tells every ear. A crash of Shruti would end it, so she hears no other class meanwhile. */
class Recording {
  @Volatile private var id: String? = null
  fun onStart(id: String) { this.id = id }
  fun onStop() { id = null }
  /** null: this engine may hear this class now. */
  fun why(engine: String, classId: String): String? { val now = id; return if (engine == "shruti" && now != null && now != classId) "Another class is being recorded. Shruti can hear this one when the recording is stopped" else null }
}
