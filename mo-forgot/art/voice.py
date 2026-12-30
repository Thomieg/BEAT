# Records every spoken line with Kokoro (Apache-2.0). Usage: voice.py MODEL_DIR OUT_DIR
import sys,json,subprocess,os,numpy as np,soundfile as sf
from kokoro_onnx import Kokoro
M,OUT=sys.argv[1:3]; os.makedirs(OUT,exist_ok=True); k=Kokoro(M+'/kokoro.onnx',M+'/voices.bin')
FR=dict(dot=('Dot','donuts'),zuzu=('Zoozoo','stinky socks'),boing=('Boing','pizza'),pudge=('Pudge','cheese'),noodle=('Noodle','broccoli'),fizz=('Fizz','fish'),gus=('Gus','ice cream'),waffles=('Waffles','bananas'),kiki=('Kiki','watermelon'),blub=('Blub','old boots'),moss=('Moss','carrots'),twig=('Twig','cookies'))
SHOW=dict(zuzu='Zuzu')
FD=dict(banana='A banana',strawberry='A strawberry',cheese='Cheese',carrot='A carrot',pizza='Pizza',donut='A donut',icecream='Ice cream',cookie='A cookie',fish='A fish',broccoli='Broccoli',watermelon='Watermelon',egg='An egg',sock='A stinky sock',boot='An old boot')
CV=dict(dot=('af_heart',1.28),zuzu=('af_bella',1.42),boing=('am_puck',1.25),pudge=('af_heart',1.16),noodle=('bf_emma',1.12),fizz=('af_nicole',1.0),gus=('bm_fable',1.18),waffles=('am_michael',1.0),kiki=('af_bella',1.3),blub=('bf_emma',1.3),moss=('am_puck',1.12),twig=('af_heart',1.42))
CV['fizz']=('af_sarah',1.3)
L={}
def mo(i,t,sp=1.0): L[i]=(t,'am_puck',.87,sp)
for c,(n,f) in FR.items():
    v,p=CV[c]; L['hi-'+c]=(f"Hi! I'm {n}! I love {f}!",v,p,.92)
    mo('where-'+c,f"Where's {n}?"); mo('loves-'+c,f"{n} loves {f}! Remember that for me."); mo('ask-'+c,f"Look, it's {n}! Hmm. What does {n} love to eat?"); mo('who-'+c,f"Which one is {n}?"); mo('yes-'+c,f"Yes! {n} loves {f}!")
for f,t in FD.items(): mo('f-'+f,t+'.',.95)
for i,t in dict(
 hello="Hi! I'm Mo! I'm a mammoth, and I forget everything! Will you be my rememberer?",
 back="You came back! I forgot everything. Let's play!", age="How old are you?",
 egg="Ooh, an egg! Tap it! Tap, tap, tap!", newf="A new friend!",
 hide="My friends are hiding! Watch where they go.", move="Uh oh! They're moving! Keep watching.", all="We found everybody!",
 snack="My tummy is rumbling! Here's what I want to eat.", want="Now, what did I want? I forgot!", order="Feed me in the same order!", yuck="Bleh! I didn't ask for that!", more="Yum! What else?", burp="Oh! Excuse me!", full="Mmm! That was yummy!",
 song="It's music time! Listen to the song.", turn="Your turn! Sing it back!", longer="Let's make it longer!", bravo="Bravo! What a song!",
 stage="Look at everybody on my stage. Remember them!", gone="Somebody sneaked away! Who's missing?", gone2="Two friends sneaked away! Who's missing?", newone="Somebody new sneaked in! Who wasn't here before?",
 visit="Knock, knock! A friend came to visit!", forever="You two are friends forever!",
 bed="What a day! I'm so sleepy. Let's remember our day.", q_ate="What did I eat today?", q_met="Who hatched from the egg today?", q_first="What did we play first today?", q_pot="Which pot did my friend hide in?", q_song="Who sang the very first note?",
 hat="You remembered so much! Pick a hat for me!", hatyes="Ooh la la! I love it!", night="Good night, rememberer. See you tomorrow!",
 yes1="You remembered!", yes2="Wow! What a memory!", yes3="Yes, yes, yes!", yes4="That's it!", yes5="How did you do that? Amazing!",
 no1="Hmm, not that one. Try again!", no2="Nope! Good try.", no3="Almost! One more try.", show="Here it is! Tap this one.", peek="I'll give you a peek!",
 trick="Here's a trick. Say it out loud!", trick2="Here's a trick. Say their names in your head!", tickle1="Hee hee! That tickles!", tickle2="Hey! Who did that? I forgot!", book="These are all my friends!", mystery="Who could this be?").items(): mo(i,t)
man={}
for i,(t,v,p,sp) in L.items():
    fn=f'{OUT}/{i}.mp3'
    s,r=k.create(t,voice=v,speed=min(1.6,max(.6,sp/p*.97)),lang='en-gb' if v[0]=='b' else 'en-us')
    idx=np.where(np.abs(s)>.01)[0]; s=s[max(0,idx[0]-600):idx[-1]+2400]; s=s/np.abs(s).max()*.85
    sf.write('/tmp/x.wav',s,r)
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i','/tmp/x.wav','-af',f'asetrate={int(r*p)},aresample=32000,loudnorm=I=-17:TP=-1.5','-ar','32000','-ac','1','-b:a','56k',fn],check=True)
    cap=t.replace('Zoozoo','Zuzu'); man[i]=[cap,round(len(s)/r/p,2)]
open(OUT+'/../lines.js','w').write('// Written by art/voice.py: id -> [caption, seconds]\nexport const LINES='+json.dumps(man,indent=0)+';\n'); print(len(man),sum(v[1] for v in man.values()))
