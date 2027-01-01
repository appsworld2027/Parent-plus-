package expo.modules.listenerhear.core

import org.json.JSONArray
import org.json.JSONObject

/** The program behind Android's recogniser. internet: may it use the network, as this phone says; null: the phone does not tell. */
data class Program(val name: String?, val internet: Boolean?)

/** Who may hear (CONTRACT.md, decision 5): another program's traffic cannot be watched, so in doubt nobody. */
object Allowed {
  const val GOOGLE = "com.google.android.as"
  /** null: it may hear. Any other than Google's own: its sound does not surely stay on the phone (decision 21), whatever it may or may not do. */
  fun why(p: Program): String? = when {
    p.name == GOOGLE -> null
    p.name == null -> "This phone does not say which program would listen, so it hears nothing"
    p.internet == true -> "${p.name} may use the internet, so it hears nothing"
    else -> "Nobody can say whether the sound stays on the phone with ${p.name}, so it hears nothing"
  }
}

/** One engine as the app shows it: `Ability` of listener/core/types.ts. Everything here is free. */
class Able(val id: String, off: String?, val runsAs: String?, val stays: String, val languages: List<String>, val needs: String? = null, /** Size of the download, when it is known. */ val mb: Int? = null) {
  /** null: it can hear. What does not surely stay on the phone never can (decision 21). */
  val why: String? = off ?: if (stays != "phone") "Nobody can say whether the sound stays on the phone, so it hears nothing" else null
  val ready get() = why == null
  fun map(): Map<String, Any?> = mapOf("id" to id, "ready" to ready, "why" to why, "runsAs" to runsAs, "stays" to stays, "cost" to "free", "languages" to languages) + listOf("needs" to needs, "mb" to mb).filter { it.second != null }
}

/** Languages of Android's recogniser as this phone lists them: there, on their way, can be downloaded. */
data class Lists(val installed: List<String>, val pending: List<String>, val offered: List<String>)
/** What one session listens for. */
data class Speech(val main: String, val all: List<String>)

object AndroidEngine {
  /** The first Android whose recogniser takes our sound instead of the microphone. */
  const val SDK = 33
  private val WANTED = listOf("hi" to "Hindi", "en" to "English")

  fun able(sdk: Int, there: Boolean, program: Program, unread: Boolean, lists: Lists?): Able {
    val stays = if (program.name == Allowed.GOOGLE) "phone" else "unknown"
    val all = lists?.run { (installed + pending + offered).distinct().sorted() } ?: emptyList()
    fun off(why: String, needs: String? = null) = Able("android", why, program.name, stays, all, needs)
    if (sdk < SDK) return off("Needs Android 13 or newer")
    if (!there) return off("This phone has no recogniser of its own")
    Allowed.why(program)?.let { return off(it) }
    if (unread) return off(SessionHearing.NOT_READ)
    if (lists == null) return off(SILENT)
    val missing = missing(lists)
    if (missing.isNotEmpty()) return off(WANTED.filter { (l, _) -> missing.any { of(l, it) } }.joinToString(" and ") { it.second } + " must first be downloaded", "download")
    if (speech("auto", lists) == null) return off(NEITHER)
    return Able("android", null, program.name, stays, all)
  }

  /** What a download would bring: Hindi and English, as far as this phone offers them and has them not yet. */
  fun missing(l: Lists): List<String> = WANTED.mapNotNull { (w, _) -> if (pick(w, l.installed) != null) null else pick(w, l.pending + l.offered) }

  /** null: that language is not installed. Mixed speech: Hindi leads, the recogniser changes to English by itself. */
  fun speech(language: String, l: Lists): Speech? {
    val hi = pick("hi", l.installed); val en = pick("en", l.installed)
    val list = when (language) { "en" -> listOfNotNull(en); "hi" -> listOfNotNull(hi); else -> listOfNotNull(hi, en) }
    return list.firstOrNull()?.let { Speech(it, list) }
  }
  /** What a hearing starts with; refuses with the real reason before anything runs. */
  fun need(language: String, l: Lists?): Speech {
    if (l == null) throw Refusal(SILENT)
    return speech(language, l) ?: throw Refusal(WANTED.firstOrNull { it.first == language }?.let { "Android's recogniser has no ${it.second} on this phone" } ?: NEITHER)
  }
  private const val SILENT = "Android's recogniser does not answer"
  private const val NEITHER = "Android's recogniser has neither Hindi nor English on this phone"
  private fun of(language: String, tag: String) = tag.split('-', '_')[0].equals(language, true)
  /** India's own first. */
  private fun pick(language: String, tags: List<String>) = tags.filter { of(language, it) }.let { l -> l.firstOrNull { it.endsWith("IN", true) } ?: l.firstOrNull() }
}

/** For the way to JavaScript: maps, lists, text, numbers, null. */
fun JSONObject.plain(): Map<String, Any?> = keys().asSequence().associateWith { plain(get(it)) }
private fun plain(x: Any?): Any? = when (x) { null, JSONObject.NULL -> null; is JSONObject -> x.plain(); is JSONArray -> (0 until x.length()).map { plain(x.get(it)) }; is Long -> x.toDouble(); else -> x }
