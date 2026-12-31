package expo.modules.listenerhear

import android.app.ActivityManager
import android.content.Context
import android.content.pm.ApplicationInfo
import android.content.pm.PackageInfo
import android.os.Build
import android.os.PowerManager
import android.os.Process
import android.provider.Settings
import expo.modules.listenerhear.core.Able
import expo.modules.listenerhear.core.Allowed
import expo.modules.listenerhear.core.AndroidEngine
import expo.modules.listenerhear.core.Ears
import expo.modules.listenerhear.core.Care
import expo.modules.listenerhear.core.Cutter
import expo.modules.listenerhear.core.Exit
import expo.modules.listenerhear.core.Feed
import expo.modules.listenerhear.core.Guard
import expo.modules.listenerhear.core.Guarded
import expo.modules.listenerhear.core.HeardWord
import expo.modules.listenerhear.core.Hearer
import expo.modules.listenerhear.core.Heat
import expo.modules.listenerhear.core.Indic
import expo.modules.listenerhear.core.IndicAble
import expo.modules.listenerhear.core.IndicFiles
import expo.modules.listenerhear.core.Lists
import expo.modules.listenerhear.core.Model
import expo.modules.listenerhear.core.OneEngine
import expo.modules.listenerhear.core.Paper
import expo.modules.listenerhear.core.Past
import expo.modules.listenerhear.core.Program
import expo.modules.listenerhear.core.RATE
import expo.modules.listenerhear.core.Refusal
import expo.modules.listenerhear.core.SessionHearing
import expo.modules.listenerhear.core.Shruti
import expo.modules.listenerhear.core.StandIn
import expo.modules.listenerhear.core.StretchHearing
import expo.modules.listenerhear.core.unless
import expo.modules.listenerhear.indic.IndicEngine
import expo.modules.listenerrecorder.Recordings
import expo.modules.listenerrecorder.Turns
import java.io.Closeable
import java.io.File
import java.io.IOException

/** An engine that can hear now. It gives a hearing for every part of a class; close it when none is wanted any more. */
internal interface Ready : Closeable {
  /** `start`: where to go on, `before`: the last words written there. */
  fun hearer(feed: Feed, paper: Paper, start: Long, until: Long = Long.MAX_VALUE, before: List<HeardWord> = emptyList()): Hearer
}

/** The engines of this phone: what each can do, and how one is started. */
internal object Engines {
  @Volatile private var lists: Lists? = null
  /** Android's recogniser serves one session at a time: while it hears, it is asked nothing else. */ @Volatile var androidBusy = false

  fun all(c: Context): List<Able> = listOf(shruti(c), android(c), indic(c), off("apple-speech", "Only on an iPhone"), off("apple-dictation", "Only on an iPhone")) + if (standIn(c)) listOf(Able("stand-in", null, "Made-up words for tests", "phone", listOf("en"))) else emptyList()
  private fun off(id: String, why: String) = Able(id, why, null, "phone", emptyList())
  fun of(c: Context, id: String): Able = when (id) { "shruti" -> shruti(c); "android" -> android(c); "indic" -> indic(c); else -> all(c).firstOrNull { it.id == id } ?: throw Refusal("This engine does not run on this phone") }

  private val making = Any(); @Volatile private var made: Guard? = null
  /** The one guard of this process. A new version of the app: also the same number installed anew. */
  fun guard(c: Context): Guard = made ?: synchronized(making) {
    made ?: Guard(c.noBackupFilesDir, version(c), past(c)).also { keep(c, it); made = it }
  }
  private fun version(c: Context) = c.packageManager.getPackageInfo(c.packageName, 0).let { "${it.versionName} ${it.longVersion()} ${it.lastUpdateTime}" }
  private fun keep(c: Context, g: Guard) = g.keep { id -> runCatching { Recordings.dir(c, id).isDirectory }.getOrDefault(false) }
  /** Classes were deleted: their date and time stand in the guard's book no more. */
  fun forgetDeleted(c: Context) = listOf(guard(c), indicGuard(c)).forEach { keep(c, it) }
  private fun past(c: Context) = object : Past {
    private val tells = Build.VERSION.SDK_INT >= 30
    override val pid = Process.myPid()
    override val boot = if (tells) runCatching { Settings.Global.getInt(c.contentResolver, Settings.Global.BOOT_COUNT) }.getOrNull() else null
    // The newest comes first; the one that ended the call is the first after it.
    override fun exit(pid: Int, since: Long) = if (!tells) null else runCatching { c.getSystemService(ActivityManager::class.java).getHistoricalProcessExitReasons(c.packageName, pid, 0).lastOrNull { it.timestamp >= since }?.let { Exit(it.reason, it.status, it.timestamp, it.description) } }.getOrNull()
  }
  @Suppress("DEPRECATION") private fun PackageInfo.longVersion() = if (Build.VERSION.SDK_INT >= 28) longVersionCode else versionCode.toLong()

  private fun shruti(c: Context) = Able("shruti", Shruti.missing() ?: guard(c).run { why ?: if (stuck) Guard.HANGS else null }, "Shruti on Cactus 4.2.2" + (guard(c).note?.let { "; $it" } ?: ""), "phone", listOf("hi", "en"))
  private val making2 = Any(); @Volatile private var made2: Guard? = null
  private fun indicGuard(c: Context): Guard = made2 ?: synchronized(making2) { made2 ?: Guard(c.noBackupFilesDir, version(c), past(c), of = Guarded.INDIC).also { keep(c, it); made2 = it } }
  @Volatile private var files: IndicFiles? = null
  private fun indicFiles(c: Context) = files ?: synchronized(making2) { files ?: IndicFiles(File(c.noBackupFilesDir, "indic")).also { files = it } }
  private fun memory(c: Context) = ActivityManager.MemoryInfo().also { c.getSystemService(ActivityManager::class.java).getMemoryInfo(it) }
  @Volatile private var one: OneEngine? = null
  private fun one(c: Context) = one ?: synchronized(making2) { one ?: OneEngine { val (model, signs) = indicFiles(c).checked(); var e: Indic.Engine? = null; indicGuard(c).load { e = IndicEngine(model, signs); 0 }; e!! }.also { one = it } }

  fun indic(c: Context): Able = IndicAble.able(Build.SUPPORTED_64_BIT_ABIS.any { it == "arm64-v8a" || it == "x86_64" }, indicGuard(c).run { why ?: if (stuck) Guarded.INDIC.hangs else null },
    memory(c).let { IndicAble.memory(it.availMem, it.threshold, it.lowMemory, c.getSystemService(ActivityManager::class.java).isLowRamDevice) }, indicFiles(c).here, one(c).open)
  /** After a tap only. */
  fun indicDownload(c: Context, part: (Float?) -> Unit) = indicFiles(c).get(part)
  private fun indicReady(c: Context, classId: String, names: List<String>, language: String, heat: Heat): Ready {
    IndicAble.language(language)?.let { throw Refusal(it) }
    val ears = try { one(c).use() } catch (e: Refusal) { throw e } catch (e: Turns.Busy) { throw Refusal(e.message!!) } catch (_: Exception) { throw Refusal("IndicConformer does not start on this phone") }
    val ready = stretches(c, ears, ears, names, language, heat, indicGuard(c).on(classId), Indic.RULE)
    // Rather its words end than the phone ends the app, and the recording with it.
    return object : Ready by ready { override fun hearer(feed: Feed, paper: Paper, start: Long, until: Long, before: List<HeardWord>) = unless(ready.hearer(feed, paper, start, until, before)) { if (memory(c).lowMemory) IndicAble.SHORT else null } }
  }
  fun stuck(c: Context, engine: String) = when (engine) { "shruti" -> guard(c).stuck; "indic" -> indicGuard(c).stuck; else -> false }

  /** The model stays out of every backup and lies outside the classes. */
  @Synchronized private fun openShruti(c: Context): Shruti {
    val file = Model.put(File(c.noBackupFilesDir, Shruti.MODEL), Shruti.BYTES) { c.assets.open(Shruti.MODEL) }
    return try { Shruti.open(file, guard(c)::load) } catch (e: IOException) { file.delete(); throw Refusal(e.message ?: "Shruti does not start") }
  }

  /** Where no real engine runs (the emulator's own processor, the first in the list, is no arm64; it may translate it) and in a debug build; never in the app on a real phone. */
  private fun standIn(c: Context) = Build.SUPPORTED_ABIS.firstOrNull() != "arm64-v8a" || c.applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE != 0

  fun android(c: Context): Able {
    val there = AndroidSpeech.there(c); val program = if (there) AndroidSpeech.program(c) else Program(null, null); val unread = AndroidSpeech.unread(c)
    // A program that may not hear is not even asked for its languages.
    val may = Build.VERSION.SDK_INT >= AndroidEngine.SDK && there && Allowed.why(program) == null && !unread
    val now = if (!may) null else if (androidBusy) lists else AndroidSpeech.lists(c)?.also { lists = it }
    return AndroidEngine.able(Build.VERSION.SDK_INT, there, program, unread, now)
  }

  /** Everything that can be known before the first sound is asked here: a Refusal carries the real reason. Not on the main thread. */
  fun ready(c: Context, id: String, classId: String, names: List<String>, language: String): Ready {
    val heat = Heat { if (Build.VERSION.SDK_INT >= 29) c.getSystemService(PowerManager::class.java).currentThermalStatus else 0 }
    return when (id) {
      "android" -> androidReady(c, names, language, heat)
      "shruti" -> openShruti(c).let { stretches(c, it, it, names, language, heat, guard(c).on(classId)) }
      "indic" -> indicReady(c, classId, names, language, heat)
      "stand-in" -> stretches(c, StandIn(), {}, names, language, heat)
      else -> throw Refusal("This engine does not run on this phone")
    }
  }

  private fun stretches(c: Context, ears: Ears, end: Closeable, names: List<String>, language: String, heat: Heat, care: Care? = null, rule: Cutter.Rule = Cutter.Rule()): Ready = object : Ready {
    override fun hearer(feed: Feed, paper: Paper, start: Long, until: Long, before: List<HeardWord>) = awake(c, StretchHearing(feed, ears, paper, language, names, start, until, heat::calm, rule = rule, care = care))
    override fun close() = end.close()
  }

  private fun androidReady(c: Context, names: List<String>, language: String, heat: Heat): Ready {
    if (Build.VERSION.SDK_INT < AndroidEngine.SDK) throw Refusal("Needs Android 13 or newer")
    val recogniser = AndroidRecogniser(c, AndroidEngine.need(language, lists))
    return object : Ready {
      override fun hearer(feed: Feed, paper: Paper, start: Long, until: Long, before: List<HeardWord>): Hearer {
        // After a kill or a stop the last two seconds are heard again; what is written already is known by `before`.
        val from = if (before.isEmpty()) start else maxOf(0, start - 2 * RATE)
        val hearing = SessionHearing(feed, recogniser, paper, language, names, from, until, heat::calm, before = before)
        return awake(c) { stop ->
          androidBusy = true
          try { hearing.run(stop).also { if (it == SessionHearing.NOT_READ) AndroidSpeech.notRead(c) } } finally { androidBusy = false }
        }
      }
      override fun close() {}
    }
  }

  /** The recorder keeps the phone awake while it records; after that the rest must still be heard. */
  private fun awake(c: Context, h: Hearer) = Hearer { stop ->
    val lock = c.getSystemService(PowerManager::class.java).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "listener:hear").apply { setReferenceCounted(false) }
    lock.acquire(3 * 3_600_000L); try { h.run(stop) } finally { lock.release() }
  }
}
