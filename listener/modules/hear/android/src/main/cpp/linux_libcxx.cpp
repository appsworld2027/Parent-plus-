// Linux tests only, never in the app. The maker's Linux library was made with libc++ 21 or newer and asks for one function that the libc++ of Ubuntu 24.04 lacks:
// the hash behind its tables. Any good hash serves (this is FNV-1a). Weak: a newer libc++ brings its own.
#include <cstddef>
extern "C" __attribute__((weak, visibility("hidden"))) std::size_t shruti_hash_memory(const void* p, std::size_t n) __asm__("_ZNSt3__113__hash_memoryEPKvm");
std::size_t shruti_hash_memory(const void* p, std::size_t n) {
  const unsigned char* b = static_cast<const unsigned char*>(p);
  std::size_t h = 14695981039346656037ull;
  for (std::size_t i = 0; i < n; i++) h = (h ^ b[i]) * 1099511628211ull;
  return h;
}
