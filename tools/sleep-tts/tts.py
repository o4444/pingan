import sherpa_onnx,soundfile as sf,numpy as np,opencc,re,json,sys,os,subprocess,time
D='/home/claude/tts/zv/sherpa-onnx-zipvoice-distill-zh-en-emilia/'
cc=opencc.OpenCC('t2s')
def norm(t):
    t=cc.convert(t).replace('〇','零').replace('著','着').replace('石绵','石棉').replace('绵','棉')
    t=t.replace('WBGT',' W B G T ').replace('PPM',' P P M ').replace(' A 权衡',' A 权衡')
    t=re.sub('[「」『』]','',t).replace('；','，').replace('：','，')
    return re.sub(r' +',' ',t)
P=cc.convert('今晚的故事，鎖上的那扇門。一九一一年，紐約三角內衣工廠大火。')
ps,sr=sf.read('/home/claude/tts/prompt.wav',dtype='float32')
def make(th=1):
    m=sherpa_onnx.OfflineTtsModelConfig(zipvoice=sherpa_onnx.OfflineTtsZipvoiceModelConfig(tokens=D+'tokens.txt',encoder=D+'text_encoder_int8.onnx',decoder=D+'fm_decoder_int8.onnx',vocoder=D+'vocos_24khz.onnx',data_dir=D+'espeak-ng-data',lexicon='/home/claude/tts/lexicon.txt'),num_threads=th,provider='cpu')
    return sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=m,max_num_sentences=1))
def gen(tts,t,out,speed=0.95,steps=4):
    a=tts.generate(norm(t),P,ps.tolist(),sr,speed=speed,num_steps=steps); s=np.array(a.samples,dtype='float32')
    w=out+'.wav'; sf.write(w,s,a.sample_rate); os.makedirs(os.path.dirname(out) or '.',exist_ok=True)
    subprocess.run(['ffmpeg','-v','error','-y','-i',w,'-af','loudnorm=I=-18:TP=-2:LRA=11','-ar','24000','-ac','1','-b:a','48k',out],check=True); os.remove(w); return len(s)/a.sample_rate
