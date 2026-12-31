plugins { kotlin("jvm") version "2.0.21" }
dependencies {
  implementation("org.json:json:20250517") // Android has it built in
  testImplementation("junit:junit:4.13.2")
}
sourceSets {
  main { kotlin.setSrcDirs(listOf("../src/main/java/expo/modules/listenerrecorder/core")) }
  test { kotlin.setSrcDirs(listOf("../src/test/java")) }
}
tasks.test { useJUnit(); testLogging { events("passed", "failed", "skipped"); exceptionFormat = org.gradle.api.tasks.testing.logging.TestExceptionFormat.FULL } }
