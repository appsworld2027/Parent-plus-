// The part of listener/modules/hear that needs no phone, compiled from its real place and tested on any computer:
//   gradle -p tests/class-listener/hear/kotlin test
// With LISTENER_REAL=<folder of testing/real.sh> also the real Shruti engine on computer voices (never in CI).
plugins { kotlin("jvm") version "2.2.20" }
repositories { mavenCentral() }
kotlin { jvmToolchain(21) }
sourceSets["main"].kotlin.srcDir("../../../../listener/modules/hear/android/src/main/java/expo/modules/listenerhear/core")
dependencies { implementation("org.json:json:20250517"); testImplementation(kotlin("test-junit")); testImplementation("junit:junit:4.13.2") }
tasks.test { useJUnit(); testLogging { events("passed", "failed", "skipped"); exceptionFormat = org.gradle.api.tasks.testing.logging.TestExceptionFormat.FULL; showStandardStreams = true }; outputs.upToDateWhen { false } }
