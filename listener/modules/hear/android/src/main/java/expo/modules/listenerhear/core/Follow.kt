package expo.modules.listenerhear.core

/**
 * Keeps one engine on one class, on a thread of its own and without JavaScript: while it is recorded, when it is stopped and goes on, and when it is over and only its files are left.
 * onStart, onPcm and onStop come on the recorder's thread and return at once. `hearer` goes on where the last one stopped.
 */
class Follow(
  private val classId: String, files: Recorded, private val hearer: (Feed) -> Hearer, private val gaveUp: (String) -> Unit,
  private val now: () -> Long = System::currentTimeMillis, private val sleep: (Long) -> Unit = Thread::sleep,
) {
  val feed = Feed(files, true)
  @Volatile private var mine = false; @Volatile private var finishing = false; @Volatile private var cancelled = false
  /** How often the recorder began this class. */ @Volatile private var begun = 0

  fun onStart(id: String) { mine = id == classId; if (mine && !finishing) { feed.resume(); begun++ } }
  fun onPcm(samples: ShortArray, first: Long) { if (mine && !finishing) feed.add(samples, first) }
  fun onStop() { if (mine) feed.end(); mine = false }

  /** Hears what is recorded now to its end; `run` comes back after that. */
  fun finish() { finishing = true; feed.end(whole = !mine) }
  fun cancel() { cancelled = true; finish() }

  fun run() {
    val asked = now()
    while (begun == 0 && !finishing && now() - asked < 3000) sleep(100)
    // The recorder is silent: perhaps the class is over. What its files hold is heard; if it begins after all, we go on.
    if (begun == 0) feed.end()
    while (!cancelled) {
      val part = begun
      val why = try { hearer(feed).run { cancelled } } catch (e: Refusal) { e.message } catch (_: Throwable) { BROKE } // Also out of memory: the recorder lives in the same app and goes on.
      if (why != null) { if (!cancelled) gaveUp(why); return }
      while (begun == part && !finishing) sleep(200)
      if (begun == part) return
    }
  }
  companion object { const val BROKE = "The engine broke off on this phone" }
}
