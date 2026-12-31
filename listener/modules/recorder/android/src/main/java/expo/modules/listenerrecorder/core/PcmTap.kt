package expo.modules.listenerrecorder

import java.util.concurrent.CopyOnWriteArrayList

/** The engines listen to the recorder here; none opens the microphone. Called on the recorder's thread: copy and return at once.
 *  An ear added while a class runs gets onStart first, then sound from that moment; what came before is in the files (Recordings.samples). */
object PcmTap {
  interface Ear { fun onStart(classId: String); fun onPcm(samples: ShortArray, firstSample: Long); fun onStop() }
  private val ears = CopyOnWriteArrayList<Ear>()
  private val started = ArrayList<Ear>()

  fun add(e: Ear) { ears.addIfAbsent(e) }
  fun remove(e: Ear) { ears.remove(e) }

  internal fun give(classId: String, samples: ShortArray, first: Long) {
    started.retainAll { it in ears }
    for (e in ears) { if (started.none { it === e }) { started.add(e); safe { e.onStart(classId) } }; safe { e.onPcm(samples, first) } }
  }
  internal fun stop() { val told = started.filter { it in ears }; started.clear(); told.forEach { e -> safe { e.onStop() } } }

  /** An engine that breaks is its own trouble, never the recording's. */
  private inline fun safe(f: () -> Unit) { try { f() } catch (_: Throwable) {} }
}
