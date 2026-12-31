package expo.modules.listenerrecorder

import java.util.concurrent.CopyOnWriteArrayList
import java.util.concurrent.locks.ReentrantLock
import kotlin.concurrent.thread
import kotlin.concurrent.withLock

/** The engines listen to the recorder here; none opens the microphone. Each ear is called on a thread of its own with its own copy of the sound, so it may be slow, hang, break or write into it: the recording goes on.
 *  Up to WAITING samples wait for a slow ear. When there are more, all that wait are dropped at once: `firstSample` jumps, and what was left out is in the files (Recordings.samples).
 *  An ear added while a class runs gets onStart first, then sound from that moment. When onStop comes, the files hold the whole class. After `remove` nothing more is said to it, but a call that has begun may still be running. */
object PcmTap {
  interface Ear { fun onStart(classId: String); fun onPcm(samples: ShortArray, firstSample: Long); fun onStop() }
  /** Half a minute, 1 MB: more than the five seconds that are not in a file yet. */
  private const val WAITING = 30 * RATE
  private val lines = CopyOnWriteArrayList<Line>()
  /** Ears taken off whose last call has not returned yet. */
  private val leaving = ArrayList<Line>()

  @Synchronized fun add(e: Ear) { if (lines.any { it.ear === e }) return; leaving.removeAll { !it.worker.isAlive }; lines.add(Line(e, leaving.lastOrNull { it.ear === e }?.worker)) }
  @Synchronized fun remove(e: Ear) { val l = lines.firstOrNull { it.ear === e } ?: return; lines.remove(l); l.end(); leaving.add(l) }

  internal fun give(classId: String, samples: ShortArray, first: Long) = lines.forEach { l -> safe { l.sound(classId, samples.copyOf(), first) } }
  internal fun stop() = lines.forEach { l -> safe { l.stop() } }

  /** What waits for one ear. `size`: samples, 0 for a start or a stop. */
  private class Word(val size: Int, val say: (Ear) -> Unit)

  /** `before`: the thread this ear had until it was taken off; it is never called on two at once. */
  private class Line(val ear: Ear, private val before: Thread?) {
    private val lock = ReentrantLock(); private val more = lock.newCondition()
    private val queue = ArrayDeque<Word>(); private var waiting = 0; private var told = false; private var on = true
    // Not the recorder's own high priority: hearing never comes before recording.
    val worker = thread(name = "listener-ear", isDaemon = true, priority = Thread.NORM_PRIORITY) { before?.join(); while (true) { val w = next() ?: break; safe { w.say(ear) } } }

    private fun next(): Word? = lock.withLock { while (on && queue.isEmpty()) more.awaitUninterruptibly(); if (on) queue.removeFirst().also { waiting -= it.size } else null }

    fun sound(classId: String, own: ShortArray, first: Long) = lock.withLock {
      if (!told) { told = true; queue.add(Word(0) { it.onStart(classId) }) }
      if (waiting + own.size > WAITING) { queue.removeAll { it.size > 0 }; waiting = 0 }
      queue.add(Word(own.size) { it.onPcm(own, first) }); waiting += own.size; more.signal()
    }
    fun stop() = lock.withLock { if (told) { told = false; queue.add(Word(0) { it.onStop() }); more.signal() } }
    fun end() = lock.withLock { on = false; queue.clear(); more.signal() }
  }

  /** An engine that breaks is its own trouble, never the recording's. */
  private inline fun safe(f: () -> Unit) { try { f() } catch (_: Throwable) {} }
}
