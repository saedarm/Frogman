"""Record every Command and Overseer line in js/story.js into audio/voice.mp3 and js/voice.js.
Needs kokoro-onnx, soundfile, ffmpeg and node. Usage: python tools/voices.py <folder with the kokoro model files>"""
import json, subprocess, sys, numpy as np, soundfile as sf
from pathlib import Path
from kokoro_onnx import Kokoro
root, m = Path(__file__).parent.parent, Path(sys.argv[1])
dump = "const s=require('fs').readFileSync(process.argv[1],'utf8');const S=new Function(s+';return SAY')();const o=[];(function w(a){typeof a[0]==='string'?o.push(a):a.forEach(w)})(Object.values(S));console.log(JSON.stringify(o))"
lines = json.loads(subprocess.check_output(['node', '-e', dump, str(root / 'js/story.js')]))
k = Kokoro(str(m / 'kokoro-v1.0.int8.onnx'), str(m / 'voices-v1.0.bin')); clips, at, t = [], {}, 0.0
radio = 'highpass=f=320,lowpass=f=3300,acompressor=threshold=-20dB:ratio=5:makeup=6,volume=1.1'
robot = "asetrate=24000*0.86,aresample=24000,tremolo=f=38:d=0.6,highpass=f=180,aecho=0.8:0.5:45:0.35,volume=1.6"
for who, text in lines:
    if who not in ('Command', 'The Overseer') or text in at: continue
    boss = who != 'Command'; a, r = k.create(text.capitalize() if boss else text, voice='am_onyx' if boss else 'am_michael', speed=1.0 if boss else 1.08)
    sf.write('/tmp/v.wav', a, r); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', '/tmp/v.wav', '-af', robot if boss else radio, '-ar', '24000', '-ac', '1', '/tmp/w.wav'], check=True)
    a, r = sf.read('/tmp/w.wav'); a = a / max(1e-6, abs(a).max()) * .85; at[text] = [round(t, 2), round(len(a) / r, 2)]; clips += [a, np.zeros(int(r * .25))]; t += len(a) / r + .25
sf.write('/tmp/all.wav', np.concatenate(clips), 24000); (root / 'audio').mkdir(exist_ok=True)
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', '/tmp/all.wav', '-b:a', '56k', str(root / 'audio/voice.mp3')], check=True)
(root / 'js/voice.js').write_text('// Written by tools/voices.py: where each line starts in audio/voice.mp3, and how long it is, in seconds.\nconst VOICE = ' + json.dumps(at, indent=1) + ';\n'); print(len(at), 'lines', round(t), 'seconds')
