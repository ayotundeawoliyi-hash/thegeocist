# Word timings for voice_raw.wav with faster-whisper (word_timestamps). usage: python3 words.py <model_dir>
import json, subprocess, sys, numpy as np
from faster_whisper import WhisperModel
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", sys.argv[2], "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True, check=True).stdout
m = WhisperModel(sys.argv[1], device="cpu", compute_type="int8")
segs, _ = m.transcribe(np.frombuffer(raw, np.float32), word_timestamps=True, language="en", beam_size=5,
    initial_prompt="This café is in two countries. Closing time! Belgium, the Netherlands. Wait, a country inside a country? It is called an enclave.")
words = [{"w": w.word.strip(), "s": round(w.start, 3), "e": round(w.end, 3), "p": round(w.probability, 3)} for s in segs for w in s.words]
json.dump(words, open("words.json", "w"), indent=0)
print(len(words), "words, last ends", words[-1]["e"]); print(" ".join(w["w"] for w in words))
print("low-confidence:", [(w["w"], w["s"], w["p"]) for w in words if w["p"] < 0.6])
