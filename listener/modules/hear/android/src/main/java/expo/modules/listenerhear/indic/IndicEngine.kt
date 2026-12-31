package expo.modules.listenerhear.indic

import com.k2fsa.sherpa.onnx.OfflineModelConfig
import com.k2fsa.sherpa.onnx.OfflineNemoEncDecCtcModelConfig
import com.k2fsa.sherpa.onnx.OfflineRecognizer
import com.k2fsa.sherpa.onnx.OfflineRecognizerConfig
import expo.modules.listenerhear.core.Indic
import expo.modules.listenerhear.core.RATE
import java.io.File

/** sherpa-onnx, the same library that the coach's voice brings into the app: nothing is added to it. No Android in here, so it is also run on a computer (tests/class-listener/hear/real). */
internal class IndicEngine(model: File, signs: File, threads: Int = 2) : Indic.Engine {
  private val r = OfflineRecognizer(null, OfflineRecognizerConfig().apply { modelConfig = OfflineModelConfig().apply { nemo = OfflineNemoEncDecCtcModelConfig(model.path); tokens = signs.path; numThreads = threads; debug = false; provider = "cpu" } })
  override fun hear(sound: FloatArray): Indic.Answer {
    val s = r.createStream(); try { s.acceptWaveform(sound, RATE); r.decode(s); return r.getResult(s).let { Indic.Answer(it.tokens, it.timestamps) } } finally { s.release() }
  }
  override fun close() = r.release()
}
