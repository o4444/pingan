import sherpa_onnx as s
W='/home/claude/eng/model/sherpa-onnx-whisper-base.en/'; _a=None
def hear(x,r=24000):
    global _a
    if _a is None: _a=s.OfflineRecognizer.from_whisper(encoder=W+'base.en-encoder.int8.onnx',decoder=W+'base.en-decoder.int8.onnx',tokens=W+'base.en-tokens.txt',num_threads=1)
    st=_a.create_stream(); st.accept_waveform(r,x); _a.decode_stream(st); return st.result.text.strip()
