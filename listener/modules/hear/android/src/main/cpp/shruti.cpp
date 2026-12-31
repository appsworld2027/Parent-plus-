// Shruti's engine behind three calls for Kotlin (core/Shruti.kt, object ShrutiNative). The same file builds for the phone, for Linux (tests) and, with SHRUTI_STUB, as an empty part
// for Android on Intel, where the maker has no build. Nothing here writes a log. Kotlin sees to it that one call runs at a time.
#include <jni.h>

#include <string>
#include <vector>

#define KOTLIN(type, name) extern "C" JNIEXPORT type JNICALL Java_expo_modules_listenerhear_core_ShrutiNative_##name

#ifdef SHRUTI_STUB

KOTLIN(jboolean, built)(JNIEnv*, jobject) { return JNI_FALSE; }
KOTLIN(jint, load)(JNIEnv*, jobject, jbyteArray) { return 1; }
KOTLIN(jbyteArray, hear)(JNIEnv* env, jobject, jshortArray, jbyteArray, jbyteArray) {
  if (jclass c = env->FindClass("java/io/IOException")) env->ThrowNew(c, "Shruti has no build for this processor");
  return nullptr;
}

#else

#include <fcntl.h>
#include <sys/mman.h>
#include <sys/stat.h>
#include <unistd.h>

#include "cactus.h"

namespace {
constexpr int kThreads = 2;
constexpr size_t kAnswer = 1 << 20;

jbyteArray fail(JNIEnv* env, const char* why) {
  if (!env->ExceptionCheck())
    if (jclass c = env->FindClass("java/io/IOException")) env->ThrowNew(c, why);
  return nullptr;
}
/** A text of Kotlin; `there` is false for null. */
std::string text(JNIEnv* env, jbyteArray a, bool& there) {
  there = a != nullptr;
  if (!there) return {};
  std::string s(static_cast<size_t>(env->GetArrayLength(a)), '\0');
  env->GetByteArrayRegion(a, 0, static_cast<jsize>(s.size()), reinterpret_cast<jbyte*>(&s[0]));
  return s;
}
}  // namespace

KOTLIN(jboolean, built)(JNIEnv*, jobject) { return JNI_TRUE; }

// The engine reads the model where it lies, so the file stays mapped until the process ends; the pages are clean, so the phone can take them back at any time.
KOTLIN(jint, load)(JNIEnv* env, jobject, jbyteArray path) {
  bool there;
  const std::string name = text(env, path, there);
  const int file = there ? open(name.c_str(), O_RDONLY | O_CLOEXEC) : -1;
  if (file < 0) return 2;
  struct stat s {};
  void* model = fstat(file, &s) == 0 && s.st_size > 0 ? mmap(nullptr, static_cast<size_t>(s.st_size), PROT_READ, MAP_PRIVATE, file, 0) : MAP_FAILED;
  close(file);
  if (model == MAP_FAILED) return 3;
  cactus_set_threads(kThreads);
  if (cactus_load(static_cast<const unsigned char*>(model), static_cast<unsigned long long>(s.st_size)) < 0) return 4;
  return (cactus_models() & CACTUS_SPEECH) ? 0 : 5;
}

KOTLIN(jbyteArray, hear)(JNIEnv* env, jobject, jshortArray samples, jbyteArray language, jbyteArray names) try {
  std::vector<jshort> in(static_cast<size_t>(env->GetArrayLength(samples)));
  env->GetShortArrayRegion(samples, 0, static_cast<jsize>(in.size()), in.data());
  std::vector<float> pcm(in.size());
  for (size_t i = 0; i < in.size(); i++) pcm[i] = static_cast<float>(in[i]) / 32768.0f;
  bool l, n;
  const std::string spoken = text(env, language, l), listed = text(env, names, n);
  std::vector<char> out(kAnswer);
  // Its message is not passed on: it might hold a name.
  if (cactus_transcribe(pcm.data(), static_cast<int>(pcm.size()), l ? spoken.c_str() : nullptr, n ? listed.c_str() : nullptr, 1, out.data(), static_cast<int>(out.size())) < 0) return fail(env, "Shruti's engine failed");
  size_t size = 0;
  while (size < out.size() && out[size] != '\0') size++;
  if (size == out.size()) return fail(env, "Shruti's answer is too long");
  jbyteArray answer = env->NewByteArray(static_cast<jsize>(size));
  if (answer) env->SetByteArrayRegion(answer, 0, static_cast<jsize>(size), reinterpret_cast<const jbyte*>(out.data()));
  return answer;
} catch (...) { return fail(env, "Shruti's engine failed"); }

#endif
