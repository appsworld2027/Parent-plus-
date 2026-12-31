// The part of listener/modules/coach-voice that needs no phone, compiled from its real place and tested on any computer:
//   gradle -p tests/class-listener/coach-voice/kotlin test
plugins { kotlin("jvm") version "2.2.20" }
repositories { mavenCentral() }
kotlin { jvmToolchain(21) }
sourceSets["main"].kotlin.srcDir("../../../../listener/modules/coach-voice/android/src/main/java/expo/modules/listenercoachvoice/core")
dependencies { implementation("org.json:json:20250517"); testImplementation(kotlin("test-junit")); testImplementation("junit:junit:4.13.2") }
tasks.test { useJUnit(); testLogging { events("passed", "failed", "skipped"); exceptionFormat = org.gradle.api.tasks.testing.logging.TestExceptionFormat.FULL }; outputs.upToDateWhen { false } }
