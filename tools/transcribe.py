import json, sys
from faster_whisper import WhisperModel
import numpy as np
src, out = sys.argv[1], sys.argv[2]
audio = np.fromfile(src, dtype=np.int16).astype(np.float32) / 32768.0
model = WhisperModel("small.en", device="cpu", compute_type="int8")
segs, info = model.transcribe(audio, word_timestamps=True, vad_filter=True, beam_size=5)
data = []
for s in segs:
    data.append({"start": s.start, "end": s.end, "text": s.text.strip(),
                 "words": [{"w": w.word, "s": w.start, "e": w.end} for w in s.words]})
    print(f"{s.start:7.1f} {s.text.strip()}", flush=True)
json.dump(data, open(out, "w"))
print("DONE")
