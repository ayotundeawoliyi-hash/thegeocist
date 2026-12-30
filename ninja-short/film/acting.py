"""The acting of every figure, shot by shot (plan.py hands these to card(act=...)). Each is t -> pose for cast.RIG, built
from rig.py's poses and cycles: every figure moves its arms, legs, body and props on every frame (Rick's Clips P076),
hits land in 1-4 frames (P082), big moves take about a second and settle with overshoot (P084), idle bodies sway (P081)."""
import math
from rig import P, keys, ARM, lerp

def fn(base, **mods):
    """a pose that changes with time: base pose + per-key functions of t"""
    return lambda t: {**base, **{k: f(t) for k, f in mods.items()}}

def seq(*segs):
    """[(t_start, track)...] -> the track whose start is the last one <= t"""
    def f(t):
        tr = [s for s in segs if s[0] <= t]
        return (tr[-1] if tr else segs[0])[1](t)
    return f

def chain(*ks):
    return keys(*ks)

SNEAK = dict(a0="sneak", a1="sneak", bob=14, lean=-4)
ASLEEP_LYING = lambda c, s=0: keys((0, P(c, a0="belly", a1="belly", head=(-10, 0, 6), feet=((-24, 0), (30, 14)),
                                      **({"spear": -40} if c.startswith("guard") else {}), **({"tray": "off"} if c.startswith("servant") else {}))))
FAR_EYE = ((60, -8), (-50, -112))   # the far hand pulling the far eyelid open

def fanning(t, rate=11):
    w = math.sin(t * rate)
    return dict(P("shogun", a0="belly"), a1=((54, 52), (80 + 8 * w, 0 - 6 * w)), fan=18 + 22 * w)

def nod(c, t, seed=0, base=None):
    """dozing on his feet: the head sinks, catches itself, sinks again"""
    ph = (t * 0.7 + seed * 0.37) % 1
    dy = 14 * min(1, ph / 0.8) if ph < 0.8 else 14 * (1 - (ph - 0.8) / 0.2)
    p = base or P(c, a0="hang")
    return dict(p, head=(-10 * dy / 14, 0, dy), lean=3 * dy / 14)

def spear_stamp(c, t0):
    """lifts the spear and thumps its butt on the floor (hand rises, drops in 3 frames)"""
    return keys((0, P(c)), (t0, P(c)), (t0 + 0.22, P(c, a1=((48, 30), (70, -10)), head=(3, 0, -2)), "out"),
                (t0 + 0.32, P(c, a1=((48, 50), (68, 20)), bob=4), "snap"), (t0 + 0.7, P(c), "back"))
