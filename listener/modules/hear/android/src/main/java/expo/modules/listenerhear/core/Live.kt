package expo.modules.listenerhear.core

import kotlin.concurrent.thread

/** Said to the coach as it is; so it never holds a heard word, a name or a path. */
class Refusal(message: String) : Exception(message)

/** The one engine that hears the running class, on a thread of its own. A new engine is made ready before the old one is stopped: when it cannot start, its reason comes back at once and the old one goes on. */
class Live {
  /** on, off: puts its ear to the recorder and takes it away again. stuck: its engine does not come back any more. */
  class Part(val follow: Follow, val on: () -> Unit, val off: () -> Unit, val stuck: () -> Boolean = { false })
  private class Now(val classId: String, val engine: String, val part: Part) { @Volatile var over = false; val thread = thread(start = false, name = "listener-hear") { try { part.follow.run() } finally { over = true; part.off() } } }
  private val starting = Any(); @Volatile private var now: Now? = null

  /** `ready` throws a Refusal with the real reason when this engine cannot hear this class. */
  fun start(classId: String, engine: String, ready: () -> Part) = synchronized(starting) {
    now?.let { if (it.classId == classId && it.engine == engine && !it.over) return }
    val part = ready(); cancel()
    val n = Now(classId, engine, part); now = n; part.on(); n.thread.start()
  }
  /** Comes back when all that was recorded is heard, or when the engine hangs: then it hears no more, should it ever come back. */
  fun stop() {
    val n = now ?: return; n.part.follow.finish()
    while (n.thread.isAlive) { n.thread.join(500); if (n.thread.isAlive && n.part.stuck()) { n.part.follow.cancel(); break } }
    if (now === n) now = null
  }
  fun cancel() { val n = now ?: return; n.part.follow.cancel(); n.thread.join(20_000); if (now === n) now = null }
}
