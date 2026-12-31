package expo.modules.listenerrecorder

import java.util.concurrent.TimeUnit
import java.util.concurrent.locks.ReentrantLock
import kotlin.concurrent.withLock

/** The one microphone, lent for a moment to who is not a class (the coach's three sentences). A class always wins: it calls the loan back and waits for it `most` milliseconds, no longer. */
class Lender(private val most: Long = 1_000) {
  inner class Loan internal constructor() : AutoCloseable {
    /** A class wants it: close the microphone now. */
    @Volatile var recalled = false; internal set
    /** After the microphone is closed. */
    override fun close() = lock.withLock { if (loan === this) { loan = null; free.signalAll() } }
  }
  private val lock = ReentrantLock()
  private val free = lock.newCondition()
  private var taken = false
  private var loan: Loan? = null

  /** null: a class or another loan has it. */
  fun lend(): Loan? = lock.withLock { if (taken || loan != null) null else Loan().also { loan = it } }
  /** For a class; waits for nothing. */
  internal fun take() = lock.withLock { taken = true; loan?.recalled = true }
  internal fun back() = lock.withLock { taken = false }
  /** Right before a class opens its own. Never on the main thread. */
  internal fun alone() { lock.withLock { var left = TimeUnit.MILLISECONDS.toNanos(most); while (loan != null && left > 0) left = free.awaitNanos(left) } }
}
