import json,wave,os,subprocess,hashlib,sys
from piper_tts import PiperVoice,SynthesisConfig
V=PiperVoice.load('/tmp/voices/fr_FR-upmc-medium.onnx',config_path='/tmp/voices/fr_FR-upmc-medium.onnx.json')
fr=json.load(open('/tmp/vx/frag.json'))
common=fr['teams']+fr['mins']
sets={'P':(1,0.9,fr['P']+fr['names']+fr['num']+common),'J':(0,0.97,fr['J']+fr['num'][101:]+common)}
for who,(spk,ls,items) in sets.items():
    od=f'/tmp/vx/{who}';os.makedirs(od,exist_ok=True)
    idx={};blob=bytearray()
    seen=set()
    for t in items:
        if t in seen:continue
        seen.add(t)
        h=hashlib.md5(t.encode()).hexdigest()[:10];w=f'{od}/{h}.wav';m=f'{od}/{h}.mp3'
        if not os.path.exists(m):
            with wave.open(w,'wb') as f:
                V.synthesize_wav(t,f,SynthesisConfig(speaker_id=spk,length_scale=ls,noise_scale=.6,noise_w_scale=.7))
            subprocess.run(['ffmpeg','-y','-loglevel','error','-i',w,'-af','silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.04,areverse','-ac','1','-ar','22050','-codec:a','libmp3lame','-b:a','24k',m],check=True)
            os.remove(w)
        b=open(m,'rb').read();idx[t]=[len(blob),len(b)];blob+=b
    open(f'/tmp/vx/{who}.mp3','wb').write(blob);json.dump(idx,open(f'/tmp/vx/{who}.json','w'),ensure_ascii=False)
    print(who,len(idx),len(blob))
