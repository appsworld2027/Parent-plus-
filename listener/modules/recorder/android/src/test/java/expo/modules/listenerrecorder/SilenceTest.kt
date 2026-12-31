package expo.modules.listenerrecorder

import org.junit.Assert.*
import org.junit.Test

class SilenceTest {
  private fun Silence.feed(vararg parts: Triple<Int, Short, Boolean>) = parts.forEach { (n, v, flag) -> repeat(n) { feed(ShortArray(1_600) { v }, flag) } }

  @Test fun `quiet is not missing`() { val s = Silence(0); s.feed(Triple(50, 1, false)); assertEquals(0L, s.missing); assertFalse(s.now) }
  @Test fun `what the phone says is silenced counts at once`() { val s = Silence(0); s.feed(Triple(10, 5, false), Triple(3, 0, true)); assertTrue(s.now); assertEquals(4_800L, s.missing); s.feed(Triple(1, 5, false)); assertFalse(s.now); assertEquals(4_800L, s.missing) }
  @Test fun `nothing but zeros for a second counts from its first zero`() { val s = Silence(0); s.feed(Triple(5, 5, false), Triple(9, 0, false)); assertFalse(s.now); assertEquals(0L, s.missing); s.feed(Triple(1, 0, false)); assertTrue(s.now); assertEquals(16_000L, s.missing); s.feed(Triple(5, 0, false)); assertEquals(24_000L, s.missing) }
  @Test fun `half a second of zeros is not a call`() { val s = Silence(0); repeat(20) { s.feed(Triple(5, 0, false), Triple(1, 9, false)) }; assertEquals(0L, s.missing) }
  @Test fun `zeros and then the phone's word count once`() { val s = Silence(0); s.feed(Triple(4, 0, false), Triple(20, 0, true), Triple(3, 0, false), Triple(1, 9, false)); assertEquals(27 * 1_600L, s.missing) }
  @Test fun `each piece knows its own share`() { val s = Silence(1_000); s.feed(Triple(10, 5, false), Triple(10, 0, true), Triple(10, 5, false)); assertEquals(0L, s.missingIn(1_000, 17_000)); assertEquals(8_000L, s.missingIn(9_000, 25_000)); assertEquals(16_000L, s.missingIn(0, 1_000_000)) }
}
