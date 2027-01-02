"""英文配音：misaki 轉音 → Kokoro v1.0（Apache 2.0）→ 24 kHz 波形"""
import numpy as np, onnxruntime as ort, re
from misaki import en, espeak
D='/home/claude/eng/model/kokoro-multi-lang-v1_0/'
TOK={}
for l in open(D+'tokens.txt',encoding='utf-8'):
    p=l.rstrip('\n').rsplit(' ',1); TOK[p[0]]=int(p[1])
TOK.setdefault(' ',16)
V=np.fromfile(D+'voices.bin',dtype=np.float32).reshape(54,-1,1,256)
ID=dict(zip('af_alloy af_aoede af_bella af_heart af_jessica af_kore af_nicole af_nova af_river af_sarah af_sky am_adam am_echo am_eric am_fenrir am_liam am_michael am_onyx am_puck am_santa bf_alice bf_emma bf_isabella bf_lily bm_daniel bm_fable bm_george bm_lewis'.split(),range(28)))
_g={}
def g2p(t,gb):
    if gb not in _g: _g[gb]=en.G2P(trf=False,british=gb,fallback=espeak.EspeakFallback(british=gb))
    return _g[gb](t)[0]
_s=None
def sess(n=1):
    global _s
    if _s is None:
        o=ort.SessionOptions(); o.intra_op_num_threads=n; _s=ort.InferenceSession(D+'model.onnx',o)
    return _s
# 念法修正：misaki 念錯的專有名詞、單念時重音不對的動詞
FIX=[('Ms. Hsu','Ms. [Hsu](/ʃˈu/)'),('lockout/tagout','lockout tagout'),('Meyer','[Meyer](/mˈIəɹ/)'),('Arun','[Arun](/ɑɹˈun/)'),('Kaohsiung','[Kaohsiung](/ɡˌWʃˈʊŋ/)')]
ONE={'increase.':'[increase](/ɪnkɹˈis/).','transfer.':'[transfer](/tɹænsfˈɜɹ/).','permit to work.':'[permit](/pˈɜɹmɪt/) to work.','record.':'[record](/ɹˈɛkəɹd/).'}
def say(t,voice,speed=1.0):
    t=ONE.get(t,t)
    for a,b in FIX: t=t.replace(a,b)
    ph=g2p(t,voice[0]=='b'); miss=[c for c in ph if c not in TOK]; ids=[TOK[c] for c in ph if c in TOK][:508]; s=sess(); nm=[i.name for i in s.get_inputs()]
    x=s.run(None,{nm[0]:np.array([[0,*ids,0]],dtype=np.int64),nm[1]:V[ID[voice]][min(len(ids),V.shape[1]-1)],nm[2]:np.array([speed],dtype=np.float32)})[0].reshape(-1)
    return x,ph,miss
