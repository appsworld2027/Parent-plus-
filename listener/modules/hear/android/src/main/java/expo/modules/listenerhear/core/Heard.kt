package expo.modules.listenerhear.core

import org.json.JSONArray
import org.json.JSONObject

/** 16 kHz, one channel, 16 bits: what the recorder makes and what every engine here takes. */
const val RATE = 16_000
fun secondsOf(sample: Long): Double = Math.round(sample * 1000.0 / RATE) / 1000.0
fun samplesOf(seconds: Double): Long = Math.round(seconds * RATE)

/** Times in seconds from the first sample of the class. score 0 to 1; null: the engine gives none. */
data class HeardWord(val text: String, val from: Double, val to: Double, val score: Double?)

/** One stretch of speech between two pauses. `loud`: whole seconds of the class in which it was never quiet; the rules for doubtful words (TypeScript) use them. */
data class Heard(val id: String, val from: Double, val to: Double, val words: List<HeardWord>, val loud: List<Int> = emptyList()) {
  fun json(): JSONObject = JSONObject().put("id", id).put("from", from).put("to", to).put("voice", JSONObject.NULL).put("loud", JSONArray(loud))
    .put("words", JSONArray(words.map { JSONObject().put("text", it.text).put("from", it.from).put("to", it.to).put("score", it.score ?: JSONObject.NULL).put("doubtful", false) }))

  companion object {
    fun of(o: JSONObject): Heard {
      val w = o.getJSONArray("words"); val l = o.optJSONArray("loud") ?: JSONArray()
      return Heard(o.getString("id"), o.getDouble("from"), o.getDouble("to"),
        (0 until w.length()).map { i -> w.getJSONObject(i).let { HeardWord(it.getString("text"), it.getDouble("from"), it.getDouble("to"), if (it.isNull("score")) null else it.getDouble("score")) } },
        (0 until l.length()).map { l.getInt(it) })
    }

    /** Words of one hearing, cut into utterances where nobody spoke for 0.6 s, as the Voice lab does. The id comes from the time, so the same words written twice are found. */
    fun split(words: List<HeardWord>, loud: List<Int> = emptyList()): List<Heard> {
      val out = mutableListOf<MutableList<HeardWord>>()
      for (w in words) { val last = out.lastOrNull(); if (last != null && w.from - last.maxOf { it.to } < PAUSE) last.add(w) else out.add(mutableListOf(w)) }
      return out.map { p -> val from = p.first().from; val to = p.maxOf { it.to }; Heard("u${Math.round(from * 1000)}", from, to, p, loud.filter { it + 1 > from - 1 && it < to + 1 }) }
    }
    const val PAUSE = 0.6
  }
}

data class Gap(val from: Double, val to: Double, val why: String) {
  fun json(): JSONObject = JSONObject().put("from", from).put("to", to).put("why", why)
  companion object { fun of(o: JSONObject) = Gap(o.getDouble("from"), o.getDouble("to"), o.getString("why")) }
}
