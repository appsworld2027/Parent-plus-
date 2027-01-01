# Real human voices, measured by P576's helper (1 Jan 2027)
Report only, never joined; independent review: NOT RUN. Not on a phone. 160 recordings, 1,332 s, adults, public sets. No sound and no model is here.
**Run again:** set REAL_VOICES to an empty folder and put these scripts in its `tools`; python needs soundfile, scipy, pyarrow, fsspec, sherpa-onnx 1.13.8. `get.sh` models, `edacc.py` list, `build.py` sounds (fixed seed), `hall.py`, `drop.py` (10 whose text does not fit), `run.py`, `shruti.sh`, `indic.sh`, `score.py`, `table.py`. In the .py files REAL_VOICES_FOLDER stands for that folder. The recordings chosen: IDS.txt.
**Sources** (licences as the sets say; check before any other use):
- google/fleurs, hi_in test, 70bb2e84b976, CC-BY-4.0: `data/fleurs/test.tsv`, `test.tar.gz`
- changelinglab/edacc-l1cls, 1468c67aede8, CC-BY-SA-4.0: read from its address by the scripts
- dianavdavidson/MUCS-Hinglish (a copy of OpenSLR 104): read from its address; licence NOT confirmed
- humyn-labs, talks h13_9702, h13_1955, h14_9725, CC-BY-4.0 as the helper read it; fetched by hand into `data/humyn/<name>.wav` and `.json`. Files found by these numbers:

**Counting rule** (`score.py`): case, punctuation, digits, fillers and spelling variants evened out; across scripts a word is right when its sound matches. It can favour Shruti in mixed speech. "strict" in TABLE.txt is without that.
**Result:** TABLE.txt (wrong/total words; in brackets processor seconds per second of sound and MB). Whisper small in Hindi and mixed: invalid, broken letters.
**PhonePathTest.kt.txt:** the phone path with a slow engine; belongs in `tests/class-listener/hear/kotlin/src/test/kotlin`.
