cd ${REAL_VOICES:?}
until grep -q ALLDONE logs/all.log; do sleep 3; done
bash tools/shruti.sh hall; bash tools/indic.sh clean sub far far20 far20up hall
for e in nemotron qwen3 wsmall; do venv/bin/python -I tools/run.py $e hall; done; echo AFTERDONE
