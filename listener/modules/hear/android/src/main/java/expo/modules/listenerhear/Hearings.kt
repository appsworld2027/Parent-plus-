package expo.modules.listenerhear

import android.content.Context
import expo.modules.listenerhear.core.AndroidEngine
import expo.modules.listenerhear.core.Ahead
import expo.modules.listenerhear.core.ClassPaper
import expo.modules.listenerhear.core.Feed
import expo.modules.listenerhear.core.Follow
import expo.modules.listenerhear.core.Gap
import expo.modules.listenerhear.core.Heard
import expo.modules.listenerhear.core.Live
import expo.modules.listenerhear.core.MemoryPaper
import expo.modules.listenerhear.core.Recorded
import expo.modules.listenerhear.core.Recording
import expo.modules.listenerhear.core.Refusal
import expo.modules.listenerhear.core.Watched
import expo.modules.listenerhear.core.Whole
import expo.modules.listenerhear.core.plain
import expo.modules.listenerhear.core.samplesOf
import expo.modules.listenerhear.core.secondsOf
import expo.modules.listenerrecorder.Journal
import expo.modules.listenerrecorder.PcmTap
import expo.modules.listenerrecorder.Recordings
import java.io.File
import java.util.concurrent.CopyOnWriteArrayList
import java.util.concurrent.atomic.AtomicBoolean

/** The recorder's closed files. How far they reach is read again only when its list or its state has changed. */
private class PhoneFiles(private val c: Context, private val id: String) : Recorded {
  private val end = Watched(listOf("pieces.jsonl", "recorder.json").map { File(Recordings.dir(c, id), it) }) { Recordings.end(c, id) }
  override fun until() = end.get()
  override fun samples(first: Long, count: Int): ShortArray = Recordings.samples(c, id, first, count)
}

private fun files(c: Context, id: String): Recorded = Whole(PhoneFiles(c, id)) { val dir = Recordings.dir(c, id); Journal(dir).pieces().filter { File(dir, it.file).length() == 0L }.map { it.first until it.end } }

/** Everything that hears, for the whole app: it goes on when JavaScript sleeps or is loaded anew. Nothing of it is ever logged. */
internal object Hearings {
  fun interface Listener { fun heard(classId: String, engine: String, u: Heard, final: Boolean) }
  val listeners = CopyOnWriteArrayList<Listener>()
  private fun tell(classId: String, engine: String, u: Heard, final: Boolean) = listeners.forEach { l -> runCatching { l.heard(classId, engine, u, final) } }

  private val live = Live(); private var once: AtomicBoolean? = null
  /** Listens from the start of the app, so that a stretch of another class is not heard in the middle of a recording. */
  private val recording = Recording().also { r -> PcmTap.add(object : PcmTap.Ear { override fun onStart(classId: String) = r.onStart(classId); override fun onPcm(samples: ShortArray, firstSample: Long) {}; override fun onStop() = r.onStop() }) }

  init { Recordings.onDeleted.add(Engines::forgetDeleted) }

  private fun able(c: Context, engine: String) = Engines.of(c, engine).also { if (!it.ready) throw Refusal(it.why!!) }

  fun live(c: Context, classId: String, engine: String, names: List<String>, language: String) {
    recording.why(engine, classId)?.let { throw Refusal(it) }
    live.start(classId, engine) { part(c, classId, engine, names, language) }
  }
  private fun part(c: Context, classId: String, engine: String, names: List<String>, language: String): Live.Part {
    val folder = Recordings.dir(c, classId); if (!folder.isDirectory) throw Refusal("This class is not on this phone")
    val able = able(c, engine); val ready = Engines.ready(c, engine, classId, names, language)
    val paper = ClassPaper(folder, engine, able.runsAs ?: "", able.stays) { u, final -> tell(classId, engine, u, final) }
    val follow = Follow(classId, Ahead(files(c, classId)), { feed ->
      recording.watched(engine, classId, ready.hearer(feed, paper, paper.next, before = ClassPaper.words(folder, engine).flatMap { it.words }.takeLast(60)))
    }, { why -> runCatching { paper.stopped(why) } })
    val ear = object : PcmTap.Ear {
      override fun onStart(classId: String) = follow.onStart(classId)
      override fun onPcm(samples: ShortArray, firstSample: Long) = follow.onPcm(samples, firstSample)
      override fun onStop() = follow.onStop()
    }
    return Live.Part(follow, { PcmTap.add(ear) }, { PcmTap.remove(ear); ready.close() }, { Engines.stuck(c, engine) })
  }
  /** Comes back when all that was recorded is heard. */
  fun stopLive() = live.stop()
  fun cancel() { synchronized(this) { once?.set(true) }; live.cancel() }

  fun run(c: Context, classId: String, engine: String, from: Double, to: Double, names: List<String>, language: String): Map<String, Any?> {
    if (!(from >= 0 && to > from)) throw Refusal("This stretch cannot be heard")
    recording.why(engine, classId)?.let { throw Refusal(it) }
    val stopped = AtomicBoolean(false); synchronized(this) { once?.set(true); once = stopped }
    if (engine == "android" && Engines.androidBusy) throw Refusal("Android's recogniser is still hearing the class")
    val able = able(c, engine); val files = files(c, classId); val until = samplesOf(to)
    val paper = MemoryPaper { u, final -> if (!final) tell(classId, engine, u, false) }
    val why = Engines.ready(c, engine, classId, names, language).use { recording.watched(engine, classId, it.hearer(Feed(Ahead(files), false), paper, samplesOf(from), until)).run { stopped.get() } }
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
    if (engine == "indic" && now.needs == "download") { Engines.indicDownload(c, part); return Engines.of(c, engine).map() }
    if (engine != "android" || now.needs != "download" || android.os.Build.VERSION.SDK_INT < AndroidEngine.SDK) return now.map()
    val missing = AndroidSpeech.lists(c)?.let(AndroidEngine::missing) ?: emptyList()
    missing.forEachIndexed { n, tag -> if (!AndroidSpeech.download(c, tag) { p -> part(p?.let { (n + it) / missing.size }) }) return Engines.of(c, engine).map() }
    return Engines.of(c, engine).map()
  }
}
