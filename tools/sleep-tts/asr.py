import sherpa_onnx,subprocess,numpy as np,glob,re,opencc
A=glob.glob('/home/claude/tts/asr/*/')[0]
R=sherpa_onnx.OfflineRecognizer.from_paraformer(paraformer=A+'model.int8.onnx',tokens=A+'tokens.txt',num_threads=1)
def load(f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout,dtype=np.float32)
def hear(f):
    x=load(f); s=R.create_stream(); s.accept_waveform(16000,x); R.decode_stream(s); return s.result.text,len(x)/16000
def cer(a,b):
    d=list(range(len(b)+1))
    for i,c in enumerate(a,1):
        p,d[0]=d[0],i
        for j,e in enumerate(b,1): p,d[j]=d[j],min(d[j]+1,d[j-1]+1,p+(c!=e))
    return d[-1]/max(1,len(a))
from pypinyin import lazy_pinyin
def clean(t): return re.sub(r'[^\u4e00-\u9fffA-Za-z]','',t).lower()
def pcer(a,b): return cer(lazy_pinyin(clean(a)),lazy_pinyin(clean(b)))  # 用無聲調拼音比，同音字不算錯
