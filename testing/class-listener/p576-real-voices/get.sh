cd ${REAL_VOICES:?}/models
g(){ mkdir -p $2; curl -sSL --retry 3 -f -o $2/$(basename $3) https://huggingface.co/$1/resolve/main/$3 || echo FAIL $1 $3; }
for f in small-decoder.int8.onnx small-encoder.int8.onnx small-tokens.txt; do g csukuangfj/sherpa-onnx-whisper-small wsmall $f; done
g altslate/whisper-small-hinglish hinglish ggml-q5_0.bin
for f in model.int8.onnx tokens.txt; do g daxpatel235/sherpa-onnx-indicconformer-hi-ctc-int8 indic $f; done
for m in csukuangfj2/sherpa-onnx-nemotron-3.5-asr-streaming-0.6b-560ms-int8-2026-06-11:nemotron csukuangfj2/sherpa-onnx-qwen3-asr-0.6B-int8-2026-03-25:qwen3; do
 for f in $(curl -sL "https://huggingface.co/api/models/${m%%:*}/tree/main?recursive=true" | python3 -I -c "import json,sys;[print(x['path']) for x in json.load(sys.stdin) if x['type']=='file' and 'test_wavs' not in x['path']]"); do g ${m%%:*} ${m##*:}/$(dirname $f) $f; done; done
du -ah . ; echo DONE
