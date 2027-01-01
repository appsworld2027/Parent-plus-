cd ${REAL_VOICES:?}; P="venv/bin/python -I tools/run.py"
( $P nemotron q30 far20 hall; $P qwen3 clean far20 ) &
( bash tools/shruti.sh hall; bash tools/indic.sh clean sub far20 hall; $P wsmall clean far20 ) & wait; echo LASTDONE
