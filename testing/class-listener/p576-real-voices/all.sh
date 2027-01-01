cd ${REAL_VOICES:?}; P="venv/bin/python -I tools/run.py"
bash tools/shruti.sh clean sub q20 q30 far far20 far20up
for e in indic nemotron qwen3 wsmall; do $P $e clean q20 q30 far far20 far20up q30up; done
echo ALLDONE
