import json, os, sys
sys.path.insert(0, "/home/user/thegeocist/steamboat-short/blender")
SP = "/tmp/claude-0/-home-user-thegeocist/14c48f94-a140-56ed-b6ca-442231532eb8/scratchpad/"
R = "race|"
S = [  # start, end, scene, cam0, cam1 (x,y,z,lx,ly,lz,fov)
 (0.00, 4.30, R+"eng=eng.drill.stern|own=owner.hips.stern", (-3.2,2.3,7.2,-0.6,1.6,2.8,46), (-2.4,2.0,5.8,-0.7,1.55,2.9,42)),
 (4.30, 9.30, R+"eng=eng.plug.smile|riv=rival.cross.smirk|s1=stoker1.shovel.neutral|s2=stoker2.shovel.neutral", (40,34,70,8,0,-10,50), (26,16,44,10,3,0,50)),
 (9.30, 14.05, "vault|min=miner.contract.smile", (0.9,0.42,-1.2,-0.35,1.5,-5.8,60), (0.5,0.7,-2.2,-0.2,1.45,-5.8,56)),
 (14.05, 17.70, R+"eng=eng.plug.smile|own=owner.hips.stern", (-4.6,2.0,6.4,-0.8,1.6,3,44), (-3.4,1.9,5.4,-0.8,1.6,3,40)),
 (17.70, 19.50, R+"eng=eng.plug.worried|own=owner.hips.suspicious|ownd=1", (-4.0,2.3,7.6,-2.1,1.95,4.3,32), (-3.5,2.25,6.8,-2.1,1.95,4.3,30)),
 (19.50, 21.30, R+"eng=eng.plug.worried|own=owner.point_l.angry.p|ownd=1", (-3.6,2.25,7.0,-2.1,1.95,4.3,30), (-3.2,2.2,6.3,-2.1,1.95,4.3,28)),
 (21.30, 22.75, R+"eng=eng.cross.smirk|own=owner.point_l.angry.p", (-3.0,2.1,6.3,-0.8,1.6,3,42), (-2.6,2.0,5.6,-0.8,1.6,3,42)),
 (22.75, 25.10, R+"riv=rival.cross.smirk|s1=stoker1.shovel.neutral|s2=stoker2.shovel.neutral", (44,4,14,20,7,0,50), (40,4.5,8,20,7,0,50)),
 (25.10, 26.60, R+"s1=stoker1.shovel.smile|s2=stoker2.shovel.smile|glow=0.3", (20,2.2,13,20,1.4,6,50), (20,2.0,11.5,20,1.4,6,48)),
 (26.60, 28.30, R+"eng=eng.plug.neutral|own=owner.hips.stern", (-20,4,10,0,3,-2,50), (-18,4,6,0,3,-2,50)),
 (28.30, 33.90, R+"eng=eng.plug.alarmed|own=owner.hips.alarmed|stop=29.3", (-3.6,2.6,8.2,0,1.6,2,50), (-2.8,2.3,6.8,0,1.7,2,48)),
 (33.90, 35.80, "town|eng=eng.plug.unimpressed|min=miner.contract.smile", (-5,5,300,-30,3,268,55), (-9,4.5,292,-30,3,268,55)),
 (35.80, 40.00, R+"eng=eng.plug.suspicious|own=owner.hips.stern|stop=38.2", (-24,3,8,10,5,0,55), (-22,3,-2,10,5,0,55)),
 (40.00, 43.40, R+"eng=eng.plug.worried|own=owner.hips.big_laugh|ownd=1", (-4.0,2.3,7.6,-2.1,1.95,4.3,32), (-3.5,2.25,6.8,-2.1,1.95,4.3,30)),
 (43.40, 46.20, R+"riv=rival.cross.smirk|s1=stoker1.shovel.smile|s2=stoker2.shovel.smile|glow=0.6", (12,8,14,17.5,6.5,4.5,42), (13,7.5,11,17.5,6.3,4.5,40)),
 (46.20, 49.30, R+"s1=stoker1.shovel.content|s2=stoker2.shovel.content|glow=0.7", (20.6,2.0,12.5,20,1.4,6,52), (20.3,1.9,11,20,1.4,6,50)),
 (49.30, 52.40, R+"s1=stoker1.shovel.content|s2=stoker2.shovel.content|glow=1", (20,2.6,12.5,20,1.6,5.8,40), (20,2.3,10.8,20,1.57,5.8,34)),
 (52.40, 55.40, R+"s1=stoker1.shovel.oh|s2=stoker2.shovel.worried|glow=1", (25,1.6,10,20,1.5,5.8,48), (23.5,1.6,9,20,1.5,5.8,44)),
 (55.40, 58.60, R+"eng=eng.plug.stern|riv=rival.cross.smirk|glow=1", (-16,6,42,10,4,0,50), (-12,5,34,10,4,0,50)),
 (58.60, 63.10, R+"eng=eng.plug.alarmed|own=owner.hips.alarmed|stop=59.0|glow=1", (-3.6,2.6,8.2,0,1.6,2,50), (-6,4,12,0,2.5,0,55)),
 (63.10, 67.30, R+"stop=0|qz=140|glow=1|quiet=1|blast=66.4", (-2,4,10,18,8,140,50), (-1.5,4,12,18,10,140,46)),
 (67.30, 71.10, "vault|min=miner.contract.smile|eng=eng.plug.smile", (-0.8,1.2,7.0,0.45,1.85,-1.0,56), (-0.5,1.3,5.6,0.3,1.7,-1.5,52)),
 (71.10, 73.00, R+"wreck=1|eng=eng.plug.smirk|own=owner.hips.smile", (-14,6,30,14,2,0,52), (-12,5.5,26,14,2,0,52)),
]
FPS = 30
shots = []
for i, (a, b, sc, c0, c1) in enumerate(S):
    f0, f1 = round(a * FPS), round(b * FPS)
    if i in (0, 3, 4, 5, 6, 10, 13, 19):  # Wren deck close-ups follow her 0.3 m lift
        c0 = [v + (0.3 if j in (1, 4) else 0) for j, v in enumerate(c0)]; c1 = [v + (0.3 if j in (1, 4) else 0) for j, v in enumerate(c1)]
    shots.append(dict(i=i, scene=sc, f0=f0, f1=f1, c0=c0, c1=c1))
json.dump(shots, open(SP + "film/shots.json", "w"))
if "cards" in sys.argv:
    from sb_cards import composite
    M = json.load(open("/home/user/thegeocist/steamboat-short/chars/sprites.json"))
    need = {kv.split("=")[1] for s in S for kv in s[2].split("|")[1:] if kv.split("=")[0] in ("eng", "own", "riv", "s1", "s2", "min")}
    for v in sorted(need):
        p = v.split("."); cid, pose, face = p[:3]
        if not os.path.exists(f"/home/user/thegeocist/steamboat-short/chars/sprites/{cid}_face_{face}.png"): print("MISSING face", v)
        im = composite(cid, pose, face, flush=1.0 if len(p) > 3 else None); bb = im.getbbox()
        im.crop((bb[0] - 4, bb[1] - 4, bb[2] + 4, bb[3] + 4)).save(SP + "sbweb/cards/" + v + ".png"); print("card", v)
print(len(shots), "shots,", shots[-1]["f1"], "frames")
