import re,json,wave,sys
from pocketsphinx import Decoder
P=["There were six million presents on this ship. One of them was barking. It's 1914. There's a war in Europe, so children in America send presents across the ocean. One night, a sailor hears a noise. A box is moving. He opens it. It's a puppy. With a note. \"He keeps me brave at night. You need him more than me.\"",
"But the captain has one rule. No animals. So the sailors hide him. The puppy eats the cookies. He steals a boot. He sleeps in a pile of teddy bears. Every morning, the captain finds a clue. A chewed hat. A paw print on his map. He says nothing.",
"Finally, they reach England. Every child gets a present. Except one boy at the back. His dad is away at war. And the boxes are empty. The captain walks over. He opens his coat. And out pops the puppy. \"You knew?\" \"Since the first night.\"",
"That night, the boy lies in the dark. The puppy curls up next to him. And he isn't scared anymore. Far away, a little girl looks at the empty spot on her bed. She smiles. And for the first time, she turns off the light by herself."]
SUB={"1914":["nineteen","fourteen"]}; GAP=.28; off=0; R=[]
for i,p in enumerate(P,1):
    w=wave.open(f"v/{i}.wav"); raw=w.readframes(w.getnframes()); T=p.split()
    g=[SUB.get(k,[k]) for k in (re.sub(r"[^\w']","",t.lower()) for t in T)]
    d=Decoder(samprate=16000,bestpath=False); d.set_align_text(" ".join(x for y in g for x in y)); d.start_utt(); d.process_raw(raw,full_utt=True); d.end_utt()
    s=[x for x in d.seg() if not x.word.startswith(("<","["))]; assert len(s)==sum(map(len,g)),(i,len(s)); k=0
    for t,x in zip(T,g): R.append({"w":t,"s":round(off+s[k].start_frame/100,2),"e":round(off+(s[k+len(x)-1].end_frame+1)/100,2)}); k+=len(x)
    # free recognition as a content check
    f=Decoder(samprate=16000); f.start_utt(); f.process_raw(raw,full_utt=True); f.end_utt(); print(i,'heard:',f.hyp().hypstr if f.hyp() else None)
    off+=w.getnframes()/16000+GAP
json.dump(R,open("words.json","w"),indent=0); print(len(R),round(off-GAP,2)); print(" ".join(f"{r['w']}@{r['s']}" for r in R))
