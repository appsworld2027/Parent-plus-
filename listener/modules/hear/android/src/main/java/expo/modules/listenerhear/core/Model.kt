package expo.modules.listenerhear.core

import java.io.File
import java.io.FileOutputStream
import java.io.InputStream

/** Shruti reads her model from the disk, so it leaves the app's package once. It gets its name only when it is whole; whether it is the right one, Shruti.open checks by its hash. */
object Model {
  fun put(target: File, bytes: Long, source: () -> InputStream): File {
    if (target.isFile && target.length() == bytes) return target
    val part = File(target.path + ".part")
    try {
      target.parentFile?.mkdirs()
      source().use { i -> FileOutputStream(part).use { o -> i.copyTo(o, 1 shl 16); o.fd.sync() } }
      if (part.length() != bytes) throw java.io.IOException("another length")
      target.delete(); if (!part.renameTo(target)) throw java.io.IOException("no new name")
      return target
    } catch (_: Exception) { part.delete(); throw Refusal("Shruti's model could not be put on this phone; is it full?") }
  }
}
