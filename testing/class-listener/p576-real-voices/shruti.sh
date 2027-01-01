cd ${REAL_VOICES:?}/wt; W=${REAL_VOICES:?}; here=tests/class-listener/hear
node scripts/listener/fetch-native.mjs --linux && cmake -S listener/modules/hear/android/src/main/cpp -B $W/lib -DCMAKE_BUILD_TYPE=Release -DCMAKE_CXX_COMPILER=clang++ >/dev/null && cmake --build $W/lib
for s in $*; do echo "## $s"; LISTENER_REAL=$W/sounds/$s LISTENER_LIB=$W/lib LISTENER_HOW="whole cut" gradle --console=plain --no-daemon -p $here/kotlin test --tests 'RealShrutiTest.measure' --rerun-tasks 2>&1| grep -vE '^$|^> Task'|tail -40 | cut -c1-300; ls $W/sounds/$s/heard*; done
echo DONE
