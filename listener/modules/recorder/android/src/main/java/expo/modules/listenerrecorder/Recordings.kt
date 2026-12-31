package expo.modules.listenerrecorder

import android.content.Context
import java.io.File
import java.util.concurrent.CopyOnWriteArrayList

/** The recorded classes, for the module, the service and the engines (listener/modules/hear). */
object Recordings {
  /** The one place that knows what is being recorded now; also the lock around starting and recovering. */
  @Volatile internal var running: String? = null
  private val lender = Lender()
  private val cutOff = LinkedHashSet<String>()
  private val delay by lazy { Delay.measure({ AacEncoder() }, { AacDecoder() }) }

  /** Called after one class or all were deleted, so that an engine forgets what it noted of them outside their folders. */
  val onDeleted = CopyOnWriteArrayList<(Context) -> Unit>()
  internal fun deleted(context: Context) = onDeleted.forEach { f -> runCatching { f(context.applicationContext) } }

  fun store(context: Context) = ClassStore(context.applicationContext.filesDir)
  fun dir(context: Context, classId: String): File = store(context).dir(classId)
  /** How far the files can be read; the newest five seconds of a running class are not in them, nor what its encoder still holds. */
  fun end(context: Context, classId: String): Long = end(dir(context, classId))
  internal fun end(dir: File): Long = Stretch.end(dir, delay)

  /** Sound of a recorded stretch in parts, exactly `count` samples, silence where nothing was recorded. The sink answers false to end it. Not on the main thread. */
  fun read(context: Context, classId: String, first: Long, count: Long, sink: (ShortArray) -> Boolean) = read(dir(context, classId), first, count, sink)
  internal fun read(dir: File, first: Long, count: Long, sink: (ShortArray) -> Boolean) = Stretch(dir, Journal(dir).pieces(), { AacDecoder() }, delay).read(first, count, sink)
  /** The same in one piece; for stretches of seconds, not for an hour. */
  fun samples(context: Context, classId: String, first: Long, count: Int): ShortArray { val out = ShortArray(count); var n = 0; read(context, classId, first, count.toLong()) { s -> s.copyInto(out, n); n += s.size; true }; return out }

  /** Closes every class that a kill or a crash cut off. Gives those found since the app's process began. */
  fun recover(context: Context): List<String> = synchronized(this) {
    val store = store(context); store.sweep()
    for (id in store.classes()) if (id != running && runCatching { Recovery.close(store.dir(id)) }.getOrDefault(false)) cutOff.add(id)
    cutOff.toList()
  }
  /** Marks this class as the running one; false when another is running. */
  internal fun claim(id: String): Boolean = synchronized(this) { if (running != null) return false; running = id; lender.take(); true }
  internal fun release() = synchronized(this) { running = null; lender.back() }
  /** From before a class opens the microphone until it is closed again. */
  val recording: Boolean get() = running != null
  /** The microphone for something that is not a class; null while a class has it. Close the loan after the microphone, and at once when it is recalled. */
  fun borrow(): Lender.Loan? = lender.lend()
  internal fun alone() = lender.alone()
  internal fun forget(id: String?) = synchronized(this) { if (id == null) cutOff.clear() else cutOff.remove(id) }
}
