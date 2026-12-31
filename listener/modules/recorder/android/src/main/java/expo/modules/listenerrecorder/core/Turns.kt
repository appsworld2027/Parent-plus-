package expo.modules.listenerrecorder

import java.util.concurrent.TimeUnit
import java.util.concurrent.locks.ReentrantLock
import kotlin.concurrent.withLock

/**
 * One library, two users that must not work in it at the same moment: IndicConformer, which writes the words of a class (`first`), and the coach's voice, which marks who spoke (`second`).
 * A turn is one call into the library, never a whole class. Whoever asked earlier, the words go before the marks; a turn within a turn of the same thread is the same turn. However the work ends, the library is free again.
 * Take the turn before anything else is locked and before a marker for a crash is written: so only the one that works can be blamed for a crash.
 * The recorder never comes here. On its threads and on the main one nobody waits: `Busy` at once.
 */
class Turns(firstWaits: Long = 15_000, secondWaits: Long = 20_000, private val mayWait: () -> Boolean = { Turns.mayWait() }) {
  /** The other one did not come out of the library in time. */
  class Busy : Exception("The phone is still working on another recording. Try again in a moment.")
  private val patience = mapOf(true to firstWaits, false to secondWaits)
  private val lock = ReentrantLock(); private val free = lock.newCondition()
  private var owner: Thread? = null; private var firsts = 0
  val taken: Boolean get() = lock.withLock { owner != null }

  fun <T> first(work: () -> T): T = turn(true, work)
  fun <T> second(work: () -> T): T = turn(false, work)

  private fun <T> turn(first: Boolean, work: () -> T): T {
    if (!take(first)) return work()
    try { return work() } finally { lock.withLock { owner = null; free.signalAll() } }
  }
  /** false: this thread has the turn already. */
  private fun take(first: Boolean): Boolean = lock.withLock {
    val me = Thread.currentThread(); if (owner === me) return false
    if (first) firsts++
    try {
      var left = if (mayWait()) TimeUnit.MILLISECONDS.toNanos(patience.getValue(first)) else 0
      while (owner != null || (!first && firsts > 0)) { if (left <= 0) throw Busy(); left = free.awaitNanos(left) }
      owner = me
    } finally { if (first) { firsts--; if (owner !== me) free.signalAll() } }
    true
  }

  companion object {
    /** sherpa-onnx, for the whole app. */
    val SHERPA = Turns()
    private val NEVER = setOf("main", "listener-recorder", "listener-ear")
    internal fun mayWait() = Thread.currentThread().name !in NEVER
  }
}
