import expo.modules.listenerhear.core.*
import org.junit.Test
import java.io.ByteArrayInputStream
import java.io.File
import java.io.IOException
import java.io.InputStream
import kotlin.io.path.createTempDirectory
import kotlin.test.assertContentEquals
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertFalse

/** The model leaves the app's package once and is then used from the disk. */
class ModelTest {
  private val folder = createTempDirectory().toFile(); private val target = File(folder, "m/model"); private val whole = ByteArray(5000) { it.toByte() }; private var opened = 0
  private fun put(from: InputStream = ByteArrayInputStream(whole)) = Model.put(target, 5000) { opened++; from }

  @Test fun `copied once`() { assertContentEquals(whole, put().readBytes()); put(); assertEquals(1, opened); assertEquals(listOf("model"), target.parentFile.list()!!.toList()) }
  @Test fun `half a file of an older copy is replaced`() { target.parentFile.mkdirs(); target.writeBytes(ByteArray(10)); assertContentEquals(whole, put().readBytes()) }
  @Test fun `the phone is full in the middle - nothing stays, the next time it is copied`() {
    val full = object : InputStream() { var n = 0; override fun read() = if (n++ < 100) 1 else throw IOException("secret path") }
    val e = assertFailsWith<Refusal> { put(full) }; assertEquals("Shruti's model could not be put on this phone; is it full?", e.message); assertFalse(target.exists()); assertEquals(0, target.parentFile.list()!!.size); assertContentEquals(whole, put().readBytes())
  }
  @Test fun `a package with another model - refused, nothing stays`() { assertFailsWith<Refusal> { put(ByteArrayInputStream(ByteArray(3))) }; assertFalse(target.exists()) }
}
