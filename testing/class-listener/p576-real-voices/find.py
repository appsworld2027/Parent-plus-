import json,urllib.request,urllib.parse
for q in ["nemotron-3.5-asr","nemotron-asr sherpa","sherpa-onnx qwen3-asr","sherpa-onnx whisper hindi2hinglish","hindi2hinglish swift","whisper small hinglish"]:
    r=json.loads(urllib.request.urlopen('https://huggingface.co/api/models?limit=14&search='+urllib.parse.quote(q)).read())
    print('==',q,[(x['id'],next((t[8:] for t in x['tags'] if t.startswith('license')),'-')) for x in r])
