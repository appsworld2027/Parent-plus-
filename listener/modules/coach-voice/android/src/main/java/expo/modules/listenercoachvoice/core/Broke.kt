package expo.modules.listenercoachvoice.core

import java.io.File

/** The engine is C++: when it crashes the app dies with it. A marker stands on the disk around its work; when the phone says that this process ended in such a crash, the engine rests until another version of the app is there. `crashed`: did the process with this number, since this time, end in a crash of C++? */
class Broke(private val folder: File, private val app: String, private val me: Int, private val now: () -> Long, private val crashed: (Int, Long) -> Boolean) {
  private val at = File(folder, "coach-voice-now"); private val rests = File(folder, "coach-voice-rests")

  @Synchronized fun rests(): Boolean {
    val said = runCatching { at.readText().split(' ') }.getOrNull()
    if (said != null && said.getOrNull(0) != me.toString()) { val pid = said.getOrNull(0)?.toIntOrNull(); val since = said.getOrNull(1)?.toLongOrNull(); if (pid != null && since != null && crashed(pid, since)) rests.writeText(app); at.delete() }
    return runCatching { rests.readText() }.getOrNull() == app
  }
  fun <T> guarded(work: () -> T): T { at.writeText("$me ${now()}"); try { return work() } finally { at.delete() } }
}
