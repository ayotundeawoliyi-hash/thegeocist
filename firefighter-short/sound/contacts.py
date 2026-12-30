# contacts.py: footfalls from the exported foot tracks: a foot that was moving comes to rest near its lowest height
import json,sys,numpy as np
def falls(d,who):
    r=[]; t=np.array(d['t'])
    for sd in 'LR':
        if f'{who} {sd} Foot' not in d: continue
        a=np.array(d[f'{who} {sd} Foot']); b=np.array(d[f'{who} {sd} Toe0']); v=np.linalg.norm(np.gradient((a+b)/2,t,axis=0),axis=1); z=(a[:,2]+b[:,2])/2; lo=np.percentile(z,3); on=(v<.40)&(z<lo+.055); mv=0
        for i in range(1,len(t)):
            if v[i]>.55: mv=i
            if on[i] and not on[i-1] and mv and i-mv<18: r.append((round(float(t[i]),3),sd,round(float(v[max(0,i-6):i+1].max()),2))); mv=0
    return sorted(r)
if __name__=='__main__':
    for w in sys.argv[1:]:
        D=json.load(open('/work/bl/fire/snd/feet_%s.json'%w))
        for n,d in D.items():
            for who in 'FK':
                if f'{who} L Foot' in d: print(w,n,who,falls(d,who))
