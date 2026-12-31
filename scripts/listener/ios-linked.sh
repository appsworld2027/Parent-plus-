#!/usr/bin/env bash
# Is our own code really in the app? Reads the app's symbols (nm, in plain words by swift-demangle) and fails when a module of ours or Shruti's engine is not among them.
set -euo pipefail
all=$(cat) bad=0
for x in 'ListenerRecorder=ListenerRecorder\.ListenerRecorderModule' 'ListenerHear=ListenerHear\.ListenerHearModule' 'cactus_transcribe=_cactus_transcribe'; do
  n=$(grep -c -E "${x#*=}" <<<"$all" || true); if [ "$n" = 0 ]; then echo "${x%%=*} is not linked: FAIL"; bad=1; else echo "${x%%=*} is linked, $n symbols"; fi
done
exit $bad
