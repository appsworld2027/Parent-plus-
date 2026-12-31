// The parts of the recorder that need no phone, tested on plain Java: gradle -p listener/modules/recorder/android/jvm test
pluginManagement { repositories { gradlePluginPortal(); mavenCentral() } }
dependencyResolutionManagement { repositories { mavenCentral() } }
rootProject.name = "recorder-jvm"
