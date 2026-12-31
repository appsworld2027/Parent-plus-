package expo.modules.listenerrecorder

import java.io.File
import java.io.FileOutputStream

/** The class folders. The only place where a name from outside becomes a path. */
class ClassStore(private val root: File) {
  private val classes = File(root, "classes")

  fun dir(id: String): File { require(ID.matches(id)) { "This is not the id of a class." }; return File(classes, id) }

  private fun file(id: String, name: String): File {
    require(NAME.matches(name)) { "This is not the name of a file of a class." }
    val dir = dir(id); val file = File(dir, name)
    require(file.canonicalFile.parentFile == dir.canonicalFile) { "This file is outside the class." }
    return file
  }

  fun read(id: String, name: String): String? = file(id, name).takeIf { it.isFile }?.readText()

  fun write(id: String, name: String, text: String) {
    require(!OWN.matches(name)) { "Only the recorder writes this file." }
    val file = file(id, name); file.parentFile!!.mkdirs(); writeWhole(file, text)
  }

  fun bytes(id: String, name: String): ByteArray { require(CUT.matches(name)) { "Only a stretch that was cut can be taken out." }; return file(id, name).readBytes() }

  fun classes(): List<String> = classes.listFiles { f -> f.isDirectory && ID.matches(f.name) }?.map { it.name }?.sorted() ?: emptyList()

  /** Out of sight in one step, then deleted: a delete that is cut off never leaves half a class. */
  fun remove(id: String) {
    val dir = dir(id); if (!dir.exists()) return
    val gone = File(classes, ".gone-$id"); if (gone.exists()) wipe(gone)
    wipe(if (dir.renameTo(gone)) gone else dir)
  }

  fun removeAll() { classes().forEach { remove(it) }; sweep(); if (classes.exists()) wipe(classes); File(root, VOICE).let { if (it.exists()) wipe(it) } }

  /** Finishes deletes that were cut off. */
  fun sweep() { classes.listFiles { f -> f.name.startsWith(".gone-") }?.forEach { wipe(it) } }

  private fun wipe(f: File) { check(f.deleteRecursively()) { "Not everything could be deleted." } }

  companion object {
    /** The folder of the coach's voice sample, beside `classes`; Delete all takes it along. */
    const val VOICE = "coach-voice"
    private val ID = Regex("[A-Za-z0-9_-]{1,64}")
    private val NAME = Regex("[A-Za-z0-9][A-Za-z0-9._-]{0,79}")
    private val CUT = Regex("cut-\\d+-\\d+\\.wav")
    private val OWN = Regex("pieces\\.jsonl|meters\\.jsonl|recorder\\.json|.*\\.(aac|wav)")
  }
}

/** Whole or not at all: beside it first, on the disk, then in its place. */
internal fun writeWhole(file: File, text: String) = writeWhole(file) { it.write(text.toByteArray()) }
internal fun writeWhole(file: File, fill: (FileOutputStream) -> Unit) {
  val beside = File(file.parentFile, ".${file.name}.tmp")
  try { FileOutputStream(beside).use { fill(it); it.fd.sync() }; check(beside.renameTo(file)) { "The file could not be put in its place." } } finally { beside.delete() }
}
