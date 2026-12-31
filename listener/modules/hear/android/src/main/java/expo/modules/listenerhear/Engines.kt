package expo.modules.listenerhear

import android.content.Context
import android.content.pm.ApplicationInfo
import android.os.Build
import android.os.PowerManager
import expo.modules.listenerhear.core.Able
import expo.modules.listenerhear.core.AndroidEngine
import expo.modules.listenerhear.core.Ears
import expo.modules.listenerhear.core.Feed
import expo.modules.listenerhear.core.HeardWord
import expo.modules.listenerhear.core.Hearer
import expo.modules.listenerhear.core.Heat
import expo.modules.listenerhear.core.Lists
import expo.modules.listenerhear.core.Paper
import expo.modules.listenerhear.core.Program
import expo.modules.listenerhear.core.RATE
import expo.modules.listenerhear.core.SessionHearing
import expo.modules.listenerhear.core.StandIn
import expo.modules.listenerhear.core.StretchHearing

/** Said to the coach as it is. */
internal class Refusal(message: String) : Exception(message)

/** The engines of this phone: what each can do, and how one is started. */
internal object Engines {
  @Volatile private var lists: Lists? = null
  /** Android's recogniser serves one session at a time: while it hears, it is asked nothing else. */ @Volatile var androidBusy = false

  fun all(c: Context): List<Able> = listOf(shruti(c), android(c), off("indic", "Not built yet"), off("apple-speech", "Only on an iPhone"), off("apple-dictation", "Only on an iPhone")) + if (standIn(c)) listOf(Able("stand-in", null, "Made-up words for tests", "phone", listOf("en"))) else emptyList()
  private fun off(id: String, why: String) = Able(id, why, null, "phone", emptyList())
  fun of(c: Context, id: String): Able = when (id) { "shruti" -> shruti(c); "android" -> android(c); else -> all(c).firstOrNull { it.id == id } ?: throw Refusal("This engine does not run on this phone") }

  // Shruti (P510): her file Shruti.kt takes the place of these two lines.
  private fun shruti(c: Context) = Able("shruti", "Shruti is not in this build", "Shruti on Cactus 4.2.2", "phone", listOf("hi", "en"))
  private fun shrutiEars(c: Context): Ears = throw Refusal("Shruti is not in this build")

  /** Where no real engine runs (the emulator has no arm64) and in a debug build; never in the app on a real phone. */
  private fun standIn(c: Context) = "arm64-v8a" !in Build.SUPPORTED_ABIS || c.applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE != 0

  fun android(c: Context): Able {
    val there = AndroidSpeech.there(c); val program = if (there) AndroidSpeech.program(c) else Program(null, null); val unread = AndroidSpeech.unread(c)
    // A program that may not hear is not even asked for its languages.
    val may = Build.VERSION.SDK_INT >= AndroidEngine.SDK && there && expo.modules.listenerhear.core.Allowed.why(program) == null && !unread
    val now = if (!may) null else if (androidBusy) lists else AndroidSpeech.lists(c)?.also { lists = it }
    return AndroidEngine.able(Build.VERSION.SDK_INT, there, program, unread, now)
  }

  /** `start`: where to go on, `before`: the last words written there. */
  fun hearer(c: Context, id: String, feed: Feed, paper: Paper, names: List<String>, language: String, start: Long, until: Long = Long.MAX_VALUE, before: List<HeardWord> = emptyList()): Hearer {
    val heat = Heat { if (Build.VERSION.SDK_INT >= 29) c.getSystemService(PowerManager::class.java).currentThermalStatus else 0 }
    if (id != "android") {
      val ears = when (id) { "shruti" -> shrutiEars(c); "stand-in" -> StandIn(); else -> throw Refusal("This engine does not run on this phone") }
      return awake(c, StretchHearing(feed, { s, l, n -> synchronized(this) { ears.hear(s, l, n) } }, paper, language, names, start, until, heat::calm))
    }
    val speech = lists?.let { AndroidEngine.speech(language, it) }
    if (Build.VERSION.SDK_INT < AndroidEngine.SDK || speech == null) throw Refusal("This language is not installed on this phone")
    // After a kill or a stop the last two seconds are heard again; what is written already is known by `before`.
    val from = if (before.isEmpty()) start else maxOf(0, start - 2 * RATE)
    val hearing = SessionHearing(feed, AndroidRecogniser(c, speech), paper, language, names, from, until, heat::calm, before = before)
    return awake(c) { stop ->
      androidBusy = true
      try { hearing.run(stop).also { if (it == SessionHearing.NOT_READ) AndroidSpeech.notRead(c) } } finally { androidBusy = false }
    }
  }

  /** The recorder keeps the phone awake while it records; after that the rest must still be heard. */
  private fun awake(c: Context, h: Hearer) = Hearer { stop ->
    val lock = c.getSystemService(PowerManager::class.java).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "listener:hear").apply { setReferenceCounted(false) }
    lock.acquire(3 * 3_600_000L); try { h.run(stop) } finally { lock.release() }
  }
}
