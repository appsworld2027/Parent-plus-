package expo.modules.listenerrecorder

import java.io.File
import org.junit.Assert.*
import org.junit.Test

class FilesTest {
  private val root = folder(); private val store = ClassStore(root)
  private fun refused(f: () -> Unit) = assertThrows(IllegalArgumentException::class.java) { f() }

  @Test fun `no name leads out of the class folder`() {
    store.write("c1", "class.json", "{}")
    File(root, "secret.json").writeText("secret")
    for (id in listOf("..", ".", "", "a/b", "../c1", "c1/..", "a\\b", "a\u0000b", "x".repeat(65))) refused { store.read(id, "class.json") }
    for (name in listOf("../secret.json", "..", "", "/etc/hosts", "a/b.json", ".hidden", "a\u0000.json", "x".repeat(90))) { refused { store.read("c1", name) }; refused { store.write("c1", name, "x") } }
  }
  @Test fun `a link in the class folder is not followed out of it`() {
    store.write("c1", "class.json", "{}"); val out = File(root, "secret.json").apply { writeText("secret") }
    java.nio.file.Files.createSymbolicLink(File(store.dir("c1"), "link.json").toPath(), out.toPath())
    refused { store.read("c1", "link.json") }
  }
  @Test fun `text comes back as written and null when it is not there`() {
    assertNull(store.read("c1", "class.json"))
    store.write("c1", "class.json", "{\"name\":\"नमस्ते\"}"); assertEquals("{\"name\":\"नमस्ते\"}", store.read("c1", "class.json"))
  }
  @Test fun `a small file is written whole or not at all`() {
    store.write("c1", "class.json", "{}"); store.write("c1", "ratings.json", "old")
    File(store.dir("c1"), ".ratings.json.tmp").writeText("ha") // a write that was cut off
    assertEquals("old", store.read("c1", "ratings.json"))
    store.write("c1", "ratings.json", "new"); assertEquals("new", store.read("c1", "ratings.json"))
    assertFalse(File(store.dir("c1"), ".ratings.json.tmp").exists())
  }
  @Test fun `the recorder's own files cannot be written over`() { for (n in listOf("pieces.jsonl", "meters.jsonl", "recorder.json", "000001.aac", "cut-0-1000.wav")) refused { store.write("c1", n, "x") } }
  @Test fun `bytes gives only what cut made`() {
    store.write("c1", "class.json", "{}"); File(store.dir("c1"), "000001.aac").writeBytes(byteArrayOf(1)); File(store.dir("c1"), "cut-0-1000.wav").writeBytes(byteArrayOf(1, 2))
    assertArrayEquals(byteArrayOf(1, 2), store.bytes("c1", "cut-0-1000.wav"))
    refused { store.bytes("c1", "000001.aac") }; refused { store.bytes("c1", "class.json") }
  }
  @Test fun `drop takes away only what cut made`() {
    store.write("c1", "class.json", "{}"); val cut = File(store.dir("c1"), "cut-0-1000.wav").apply { writeBytes(byteArrayOf(1)) }; val piece = File(store.dir("c1"), "000001.aac").apply { writeBytes(byteArrayOf(1)) }
    for (name in listOf("000001.aac", "class.json", "pieces.jsonl", "recorder.json", "../c1/cut-0-1000.wav", "cut-0-1000.wav/..", "cut-a-b.wav", "")) refused { store.drop("c1", name) }
    assertTrue(cut.isFile); assertTrue(piece.isFile); store.drop("c1", "cut-0-1000.wav"); assertFalse(cut.exists()); store.drop("c1", "cut-0-1000.wav"); assertTrue(piece.isFile)
    val stubborn = ClassStore(root) { false }; cut.writeBytes(byteArrayOf(1)); assertThrows(IllegalStateException::class.java) { stubborn.drop("c1", "cut-0-1000.wav") }
  }
  @Test fun `no write after a delete makes the class again`() {
    val names = listOf("summary-a-b.json", "ratings.json", "class.json")
    store.write("c1", "class.json", "{}"); store.remove("c1"); for (n in names) { assertThrows(n, IllegalStateException::class.java) { ClassStore(root).write("c1", n, "x") }; assertFalse(store.dir("c1").exists()) }
    store.write("c2", "class.json", "{}"); store.removeAll(); for (n in names) { assertThrows(n, IllegalStateException::class.java) { store.write("c2", n, "x") }; assertFalse(store.dir("c2").exists()) }
    assertThrows(IllegalStateException::class.java) { store.write("never", "summary-a-b.json", "x") }; assertFalse(store.dir("never").exists())
    store.write("c3", "class.json", "{}"); store.write("c3", "ratings.json", "[]"); assertEquals("[]", store.read("c3", "ratings.json"))
  }
  @Test fun `a delete that cannot be finished never breaks the start, but is told to the one who asked`() {
    val gone = File(root, "classes/.gone-c1").apply { mkdirs() }; store.write("c2", "class.json", "{}")
    ClassStore(root) { false }.sweep(); ClassStore(root) { throw SecurityException("no") }.sweep(); assertTrue(gone.exists())
    assertThrows(IllegalStateException::class.java) { ClassStore(root) { false }.removeAll() }; store.sweep(); assertFalse(gone.exists())
  }
  @Test fun `delete one takes the whole folder, delete all takes everything and the voice sample`() {
    store.write("c1", "class.json", "{}"); store.write("c2", "class.json", "{}"); File(root, "coach-voice").apply { mkdirs() }.resolve("sample.bin").writeText("v")
    assertEquals(listOf("c1", "c2"), store.classes())
    store.remove("c1"); assertEquals(listOf("c2"), store.classes()); store.remove("c1")
    store.removeAll(); assertEquals(emptyList<String>(), store.classes()); assertFalse(File(root, "coach-voice").exists())
    assertTrue(File(root, "classes").listFiles().isNullOrEmpty())
  }
  @Test fun `a delete that was cut off is finished at the next start and never shows as a class`() {
    File(root, "classes/.gone-c1").mkdirs(); File(root, "classes/.gone-c1/000001.aac").writeText("x")
    assertEquals(emptyList<String>(), store.classes()); store.sweep(); assertFalse(File(root, "classes/.gone-c1").exists())
  }
}
