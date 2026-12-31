#!/usr/bin/env bash
# The proof on Linux: the real engine and model, called from the app's own Kotlin, on computer voices. By hand, never in CI. From the root:
#   tests/class-listener/hear/real/real.sh <work folder> ["whole cut cut:short=20,pause=0.7 cut+names"]
# Needs: clang, libc++-18-dev, libc++abi-18-dev, cmake, a JDK, gradle, node 22, and the recordings (testing/v6/ai-measure/voices.py). TURNS="3 4" makes other orders and pauses.
set -euo pipefail
here=tests/class-listener/hear work=$(mkdir -p "$1" && cd "$1" && pwd) how=${2:-"whole cut"}
node scripts/listener/fetch-native.mjs --linux
cmake -S listener/modules/hear/android/src/main/cpp -B "$work/lib" -DCMAKE_BUILD_TYPE=Release -DCMAKE_CXX_COMPILER=clang++ >/dev/null
cmake --build "$work/lib"
[ -f "$work/list.json" ] || node $here/real/sounds.mts "$work" ${TURNS:-1 2}
LISTENER_REAL=$work LISTENER_LIB=$work/lib LISTENER_HOW=$how gradle --console=plain ${GRADLE_MORE:-} -p $here/kotlin test --tests RealShrutiTest
node $here/real/count.mts "$work"
