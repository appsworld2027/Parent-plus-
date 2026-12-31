package expo.modules.listenerhear

import android.content.Context
import expo.modules.listenerhear.core.AndroidEngine
import expo.modules.listenerhear.core.Ahead
import expo.modules.listenerhear.core.ClassPaper
import expo.modules.listenerhear.core.Feed
import expo.modules.listenerhear.core.Follow
import expo.modules.listenerhear.core.Gap
import expo.modules.listenerhear.core.Heard
import expo.modules.listenerhear.core.MemoryPaper
import expo.modules.listenerhear.core.Recorded
import expo.modules.listenerhear.core.plain
import expo.modules.listenerhear.core.samplesOf
import expo.modules.listenerhear.core.secondsOf
import expo.modules.listenerrecorder.PcmTap
import expo.modules.listenerrecorder.Recordings
import java.io.File
import java.util.concurrent.CopyOnWriteArrayList
import java.util.concurrent.atomic.AtomicBoolean
import kotlin.concurrent.thread

/** The recorder's closed files. How far they reach is read again only when its list has changed. */
private class PhoneFiles(private val c: Context, private val id: String) : Recorded {
  private val list = File(Recordings.dir(c, id), "pieces.jsonl"); private var seen = -1L; private var end = 0L
  @Synchronized override fun until(): Long { val n = list.length(); if (n != seen) { end = Recordings.end(c, id); seen = n }; return end }
  override fun samples(first: Long, count: Int): ShortArray = Recordings.samples(c, id, first, count)
}

/** Everything that hears, for the whole app: it goes on when JavaScript sleeps or is loaded anew. Nothing of it is ever logged. */
internal object Hearings {
  fun interface Listener { fun heard(classId: String, engine: String, u: Heard, final: Boolean) }
  val listeners = CopyOnWriteArrayList<Listener>()
  private fun tell(classId: String, engine: String, u: Heard, final: Boolean) = listeners.forEach { l -> runCatching { l.heard(classId, engine, u, final) } }

  private class Live(val classId: String, val engine: String, val follow: Follow, val ear: PcmTap.Ear) { lateinit var thread: Thread }
  private var live: Live? = null; private var once: AtomicBoolean? = null

  private fun ready(c: Context, engine: String) = Engines.of(c, engine).also { if (!it.ready) throw Refusal(it.why!!) }

  fun live(c: Context, classId: String, engine: String, names: List<String>, language: String) {
    val folder = Recordings.dir(c, classId); if (!folder.isDirectory) throw Refusal("This class is not on this phone")
    synchronized(this) { live?.let { if (it.classId == classId && it.engine == engine && it.thread.isAlive) return } }
    cancelLive()
    val able = ready(c, engine)
    val paper = ClassPaper(folder, engine, able.runsAs ?: "", able.stays) { u, final -> tell(classId, engine, u, final) }
    val follow = Follow(classId, Ahead(PhoneFiles(c, classId)), { feed ->
      Engines.hearer(c, engine, feed, paper, names, language, paper.next, before = ClassPaper.words(folder, engine).flatMap { it.words }.takeLast(60))
    }, { why -> runCatching { paper.stopped(why) } })
    val ear = object : PcmTap.Ear {
      override fun onStart(classId: String) = follow.onStart(classId)
      override fun onPcm(samples: ShortArray, firstSample: Long) = follow.onPcm(samples, firstSample)
      override fun onStop() = follow.onStop()
    }
    val l = Live(classId, engine, follow, ear); l.thread = thread(start = false, name = "listener-hear") { try { follow.run() } finally { PcmTap.remove(ear) } }
    synchronized(this) { live = l }
    PcmTap.add(ear); l.thread.start()
  }

  /** Comes back when all that was recorded is heard. */
  fun stopLive() { val l = synchronized(this) { live } ?: return; l.follow.finish(); l.thread.join(); synchronized(this) { if (live === l) live = null } }
  private fun cancelLive() { val l = synchronized(this) { live } ?: return; l.follow.cancel(); l.thread.join(20_000); synchronized(this) { if (live === l) live = null } }
  fun cancel() { synchronized(this) { once?.set(true) }; cancelLive() }

  fun run(c: Context, classId: String, engine: String, from: Double, to: Double, names: List<String>, language: String): Map<String, Any?> {
    if (!(from >= 0 && to > from)) throw Refusal("This stretch cannot be heard")
    val stopped = AtomicBoolean(false); synchronized(this) { once?.set(true); once = stopped }
    if (engine == "android" && Engines.androidBusy) throw Refusal("Android's recogniser is still hearing the class")
    val able = ready(c, engine); val files = PhoneFiles(c, classId); val until = samplesOf(to)
    val paper = MemoryPaper { u, final -> if (!final) tell(classId, engine, u, false) }
    val why = Engines.hearer(c, engine, Feed(Ahead(files), false), paper, names, language, samplesOf(from), until).run { stopped.get() }
    if (stopped.get()) throw Refusal("Stopped")
    if (why != null && paper.words.isEmpty()) throw Refusal(why)
    val heard = maxOf(paper.to, samplesOf(from)); val rest = why ?: "Not recorded, or not yet written down"
    if (until - heard > samplesOf(1.0)) paper.gap(Gap(secondsOf(heard), to, rest))
    return ClassPaper.json(classId, engine, able.runsAs ?: "", able.stays, from, to, paper.words, paper.ms, paper.gaps).plain()
  }

  fun transcript(c: Context, classId: String, engine: String): Map<String, Any?>? {
    if (!Regex("[a-z-]{1,40}").matches(engine)) throw Refusal("There is no such engine")
    return ClassPaper.transcript(Recordings.dir(c, classId), classId, engine, Recordings.end(c, classId))?.plain()
  }

  /** After a tap only. Several languages, one progress over all of them. */
  fun download(c: Context, engine: String, part: (Float?) -> Unit): Map<String, Any?> {
    val now = Engines.of(c, engine)
    if (engine != "android" || now.needs != "download" || android.os.Build.VERSION.SDK_INT < AndroidEngine.SDK) return now.map()
    val missing = AndroidSpeech.lists(c)?.let(AndroidEngine::missing) ?: emptyList()
    missing.forEachIndexed { n, tag -> if (!AndroidSpeech.download(c, tag) { p -> part(p?.let { (n + it) / missing.size }) }) return Engines.of(c, engine).map() }
    return Engines.of(c, engine).map()
  }
}
