// The part of listener/modules/hear that needs no phone, compiled from its real place and tested on any computer:
//   gradle -p tests/class-listener/hear/kotlin test
// The real Shruti engine on computer voices, by hand and never in CI: ../real/real.sh (LISTENER_REAL: the sounds, LISTENER_LIB: the folder of its library).
plugins { kotlin("jvm") version "2.2.20" }
repositories { mavenCentral() }
kotlin { jvmToolchain(21) }
sourceSets["main"].kotlin.srcDir("../../../../listener/modules/hear/android/src/main/java/expo/modules/listenerhear/core")
// The loader of files, which IndicFiles.kt uses.
sourceSets["main"].kotlin.srcDir("../../../../listener/modules/coach-voice/android/src/main/java/expo/modules/listenercoachvoice/core")
// The turns in the library that both use.
sourceSets["main"].kotlin.srcDir("../../../../listener/modules/recorder/android/src/main/java/expo/modules/listenerrecorder/core")
// The real IndicConformer (../real/indic.sh): LISTENER_SHERPA is the classes.jar of the library the app carries.
System.getenv("LISTENER_SHERPA")?.let { jar ->
  sourceSets["main"].kotlin.srcDirs("src/android/kotlin", "../../../../listener/modules/hear/android/src/main/java/expo/modules/listenerhear/indic")
  sourceSets["test"].kotlin.srcDir("src/real/kotlin")
  dependencies { implementation(files(jar)) }
}
dependencies { implementation("org.json:json:20250517"); testImplementation(kotlin("test-junit")); testImplementation("junit:junit:4.13.2") }
tasks.test { useJUnit(); System.getenv("LISTENER_LIB")?.let { systemProperty("java.library.path", it) }; testLogging { events("passed", "failed", "skipped"); exceptionFormat = org.gradle.api.tasks.testing.logging.TestExceptionFormat.FULL; showStandardStreams = true }; outputs.upToDateWhen { false } }
