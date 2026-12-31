#!/usr/bin/env bash
# IndicConformer on Linux: the app's own Kotlin, the same version of its library, the same model. By hand, never in CI. From the root, after real.sh (its folder holds the sounds):
#   tests/class-listener/hear/real/indic.sh <work folder of real.sh> <folder with model.int8.onnx and tokens.txt> <folder of the Linux libraries of sherpa-onnx 1.13.8 (…-linux-x64-jni.tar.bz2)> ["cut whole cut:short=5,long=8"]
# silence.py puts 100 clips without speech into the work folder. One run for one line: the memory is its own.
set -euo pipefail
here=tests/class-listener/hear
work=$(cd "$1" && pwd) model=$(cd "$2" && pwd) lib=$(cd "$3" && pwd)
node scripts/listener/fetch-native.mjs >/dev/null; unzip -qo listener/modules/coach-voice/native/sherpa-onnx.aar classes.jar -d "$work"
for how in ${4:-cut whole}; do LISTENER_REAL=$work LISTENER_INDIC=$model LISTENER_LIB=$lib LISTENER_SHERPA=$work/classes.jar LISTENER_HOW=$how gradle --console=plain ${GRADLE_MORE:-} -p $here/kotlin test --tests RealIndicTest | grep -v '^$\|^> Task\|Picked up'; done
node $here/real/count.mts "$work" 2>/dev/null
