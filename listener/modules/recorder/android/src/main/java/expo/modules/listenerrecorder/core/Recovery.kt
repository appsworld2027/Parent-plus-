package expo.modules.listenerrecorder

import java.io.File

/** Closes a class that a kill, a crash or an empty battery cut off. Safe to be cut off itself: the ledger is written last. */
object Recovery {
  /** True when this class was cut off by a kill or a crash and is now closed. A class that ended with a reason but could not be closed whole is finished too, keeps its reason and gives false. Never call it for the class that is being recorded. */
  fun close(dir: File): Boolean {
    val ledger = Ledger.read(dir); val files = dir.list().orEmpty().filter { PieceWriter.numberOf(it) != null }.sorted()
    if (if (ledger != null) ledger.state != "recording" else files.isEmpty()) return false
    val journal = Journal(dir); val known = journal.pieces().associateBy { it.file }; val all = ArrayList<Piece>()
    for (name in (files + known.keys).distinct().sortedBy { PieceWriter.numberOf(it) }) {
      known[name]?.let { all.add(it) }; if (name in known) continue
      val file = File(dir, name); val found = Adts.scan(file.readBytes())
      if (found.frames.isEmpty()) { file.delete(); continue }
      if (found.end.toLong() != file.length()) java.io.RandomAccessFile(file, "rw").use { it.setLength(found.end.toLong()); it.fd.sync() }
      all.add(Piece(name, all.lastOrNull()?.end ?: 0, found.frames.size * FRAME.toLong(), 0))
    }
    journal.rewrite(all)
    if (ledger?.reason != null) { ledger.copy(state = "stopped").write(dir); return false }
    val empty = Meters(dir).all().lastOrNull()?.let { !it.charging && it.battery in 0.0..EMPTY } == true
    Ledger("stopped", if (empty) StopReason.BATTERY else StopReason.KILLED, seconds(all.lastOrNull()?.end ?: 0), seconds(all.sumOf { it.missing })).write(dir)
    return true
  }
  /** Percent at which the recorder closes the class itself, before the phone goes off. */
  const val EMPTY = 2.0
}
