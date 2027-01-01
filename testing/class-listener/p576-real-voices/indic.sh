W=${REAL_VOICES:?}; cd $W/wt; here=tests/class-listener/hear
unzip -qo listener/modules/coach-voice/native/sherpa-onnx.aar classes.jar -d $W/jni
for s in $*; do for how in cut; do echo "## $s $how"; LISTENER_REAL=$W/sounds/$s LISTENER_INDIC=$W/models/indic LISTENER_LIB=$(echo $W/jni/*/lib) LISTENER_SHERPA=$W/jni/classes.jar LISTENER_HOW=$how gradle --console=plain -p $here/kotlin test --tests RealIndicTest 2>&1| grep -v '^$\|^> Task\|Picked up'|cut -c1-300|tail -8; done; done
ls $W/sounds/*/heard*; echo INDICDONE
