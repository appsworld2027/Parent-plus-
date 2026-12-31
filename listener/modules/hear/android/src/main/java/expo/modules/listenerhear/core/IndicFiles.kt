package expo.modules.listenerhear.core

import expo.modules.listenercoachvoice.core.Model
import java.io.File
import expo.modules.listenercoachvoice.core.Refusal as Said

/** The model and its signs: got once, after a tap, with the loader of the coach's voice (goes on by Range, checks length and SHA-256, only receives). MIT; made by AI4Bharat, packed for sherpa-onnx by another. `folder`: outside every backup and outside the classes. */
class IndicFiles(private val folder: File, all: List<One> = ALL) {
  class One(val name: String, val address: String, val bytes: Long, val sha256: String)
  private val total = all.sumOf { it.bytes }
  private val each = all.map { it to Model(File(folder, it.name), it.address, it.bytes, it.sha256) }

  val here: Boolean get() = each.all { (_, m) -> m.here }
  /** Model and signs, both read through and compared before every start; a file that differs is thrown away. */
  fun checked(): Pair<File, File> = said { each.map { (_, m) -> if (!m.here) throw Refusal("IndicConformer's file is not on this phone yet"); m.file() }.let { it[0] to it[1] } }
  /** 0 to 1 over both. */
  @Synchronized fun get(progress: (Float) -> Unit) { var before = 0L; said { for ((f, m) in each) { m.get { p -> progress(((before + p * f.bytes) / total).toFloat()) }; before += f.bytes } }; progress(1f) }
  private fun <T> said(f: () -> T): T = try { f() } catch (e: Said) { throw Refusal(if ("damaged" in e.message!!) "IndicConformer's file was damaged. Get it again" else e.message!!) }

  companion object {
    val ALL = listOf(
      One("model", "https://huggingface.co/daxpatel235/sherpa-onnx-indicconformer-hi-ctc-int8/resolve/a8ffc1367991f55519533c4f83f5bc383a7a35a4/model.int8.onnx", 137_507_239L, "00da0b531b40ca5e85047d228be4737d3d2b2a7c3b02cb47b43c74a512a7db3e"),
      One("signs", "https://huggingface.co/daxpatel235/sherpa-onnx-indicconformer-hi-ctc-int8/resolve/a8ffc1367991f55519533c4f83f5bc383a7a35a4/tokens.txt", 2_700L, "152e58dc9469feb8f74fb006245616ad7cd91b3f7a5ace72ec53f970db10c981"),
    )
  }
}
