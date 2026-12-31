# Shruti for the app (NDK) and for Linux (tests/class-listener/hear/real). Engine and header: scripts/listener/fetch-native.mjs.
cmake_minimum_required(VERSION 3.18)
project(listener_shruti CXX)
set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(NATIVE ${CMAKE_CURRENT_SOURCE_DIR}/../../../../native)

add_library(listener_shruti SHARED shruti.cpp)
target_compile_options(listener_shruti PRIVATE -Wall -Wextra -Werror -fvisibility=hidden -O2)

if(ANDROID AND ANDROID_ABI STREQUAL "arm64-v8a")
  set(ENGINE ${NATIVE}/lib/arm64-v8a/libcactus.a)
elseif(ANDROID)
  # The maker builds for no other phone processor we ship: an empty part that says so.
  target_compile_definitions(listener_shruti PRIVATE SHRUTI_STUB)
else()
  set(ENGINE ${NATIVE}/lib/linux-x86_64/libcactus.a)
  find_package(JNI REQUIRED)
  target_include_directories(listener_shruti PRIVATE ${JAVA_INCLUDE_PATH} ${JAVA_INCLUDE_PATH2})
  # The maker's Linux library was made with libc++, a newer one than many computers have.
  target_sources(listener_shruti PRIVATE linux_libcxx.cpp)
  target_compile_options(listener_shruti PRIVATE -stdlib=libc++)
  target_link_options(listener_shruti PRIVATE -stdlib=libc++ -static-libstdc++)
endif()

if(ENGINE)
  if(NOT EXISTS ${ENGINE})
    message(FATAL_ERROR "Shruti's engine is not there. First: node scripts/listener/fetch-native.mjs (for Linux with --linux)")
  endif()
  target_include_directories(listener_shruti PRIVATE ${NATIVE}/include)
  target_link_libraries(listener_shruti PRIVATE ${ENGINE})
endif()
if(ANDROID)
  # Phones with memory pages of 16 KB; of the engine nothing is visible outside.
  target_link_options(listener_shruti PRIVATE -Wl,-z,max-page-size=16384)
endif()
target_link_options(listener_shruti PRIVATE -Wl,--exclude-libs,ALL -Wl,--no-undefined -Wl,--gc-sections)
