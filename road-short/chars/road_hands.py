"""Hands for the stolen-road cast, as separate layers so that a hand is always right for the way its owner faces.
Every glove is drawn once in one frame: wrist at 0,0, fingers along +x, thumb on the -y side. Two real drawings of each: the palm side and the back of the hand
(suffix b). The rig (rpuppet.ts) turns the glove along the forearm, picks palm or back from the way the body faces, and mirrors it by which hand it is, so the
thumb can never end up on the wrong side. A held thing is its own sprite, with 0,0 where the fist closes on it; the grip has an under layer (behind the thing)
and an over layer (in front of it)."""
from road_cast import V, INK, mix, ink
import road_cast as RC, road_backs as RB
HX = (-24, -64, 132, 128)
def frame(d, b): d.add(f'<path d="M {b[0]+1},{b[1]+1} L {b[0]+b[2]-1},{b[1]+b[3]-1}" fill="none" stroke="{INK}" stroke-width="1" opacity="0.004"/>')   # keeps the soft-edge filter from cutting fingertips off
def _g(d, c): return d.lin([(0, mix(c, "#ffffff", .22)), (.55, c), (1, mix(c, INK, .34))], 0, 0, 0, 1)
def _cuff(cf): return f'<path d="M -8,-19 L 11,-21 L 12,21 L -8,19 Q -12,0 -8,-19 Z" fill="{cf}" {ink(7.5)}/><path d="M 1,-12 L 2,12" stroke="{mix(cf, INK, .4)}" stroke-width="2.8" stroke-linecap="round"/>'
def _darts(c, x0=22, x1=38): return "".join(f'<path d="M {x0},{y} L {x1},{y*1.12:.1f}" stroke="{mix(c, INK, .5)}" stroke-width="2.6" stroke-dasharray="5 4" stroke-linecap="round"/>' for y in (-9, 0, 9))
def _bars(d, F, c, w=14.5): d.add("".join(f'<path d="M {a[0]},{a[1]} L {b[0]},{b[1]}" fill="none" stroke="{INK}" stroke-width="{w+9}" stroke-linecap="round"/>' for a, b in F)); return "".join(f'<path d="M {a[0]},{a[1]} L {b[0]},{b[1]}" fill="none" stroke="{mix(c, "#ffffff", .1)}" stroke-width="{w}" stroke-linecap="round"/>' for a, b in F)
FING = [((30, -13), (57, -24)), ((34, -5), (68, -9)), ((34, 5), (68, 7)), ((30, 13), (57, 22))]
def loose(d, q, kind, back):
    c, cf = q["glove"]; g = _g(d, c); dk = mix(c, INK, .5)
    if kind == "open":
        F = FING + [((22, -13), (33, -41))]; top = _bars(d, F, c); d.add(f'<circle cx="25" cy="0" r="26.5" fill="{INK}"/>{top}<circle cx="25" cy="0" r="22" fill="{g}"/>')
        d.add(_darts(c, 24, 42) if back else f'<path d="M 17,-13 Q 31,-6 26,13" fill="none" stroke="{dk}" stroke-width="3" stroke-linecap="round"/><path d="M 34,-11 Q 40,0 35,11" fill="none" stroke="{dk}" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>')
    else:
        P = [((30, -10), (75, -11))] if kind == "point" else []; top = _bars(d, P, c) if P else ""
        if back:   # knuckles at the front edge, seams on the back; only the tip of the thumb shows
            d.add(f'<path d="M 24,-16 C 26,-30 40,-32 44,-22" fill="{g}" {ink(8)}/><path d="M 8,-17 C 20,-25 38,-25 46,-21 C 55,-19 56,-10 53,-6 C 58,-3 58,5 53,8 C 56,13 51,21 43,20 C 34,25 18,23 8,17 Z" fill="{g}" {ink(8.5)}/>{top}' + _darts(c) + f'<path d="M 53,-6 L 45,-5 M 53,8 L 45,7" stroke="{dk}" stroke-width="3" stroke-linecap="round"/>')
        else:      # fingers folded into the palm, the thumb lying over them
            d.add(f'<path d="M 8,-17 C 20,-26 42,-26 50,-14 C 57,-4 55,12 46,19 C 34,25 18,23 8,17 Z" fill="{g}" {ink(8.5)}/>{top}<path d="M 51,-3 L 36,-3 M 52,7 L 37,7" stroke="{dk}" stroke-width="3" stroke-linecap="round"/><path d="M 14,-17 C 12,-31 28,-34 36,-22 C 42,-13 41,-3 34,2 C 28,4 25,-1 27,-6" fill="{g}" {ink(7)}/>')
    d.add(_cuff(cf))
def grip(d, q, layer):
    """u / o: palm side seen, thumb pressed over the thing.  bu / bo: back of the hand seen, four fingers closing over it, thumb underneath"""
    c, cf = q["glove"]; g = _g(d, c); dk = mix(c, INK, .5); T = '<g transform="translate(43,0) rotate(90) scale(1.08)">'
    if layer == "u": d.add(T + f'<path d="M -21,26 C -27,8 -27,-22 -19,-33 C -14,-42 -5,-40 -3,-34 C 0,-43 11,-42 13,-33 C 18,-39 27,-32 26,-20 C 27,-4 26,12 21,26 Z" fill="{g}" {ink(7.5)}/></g>')
    if layer == "o": d.add(T + f'<path d="M -21,20 C -28,4 -24,-12 -13,-21 C -4,-28 7,-22 5,-12 C 3,-3 -1,4 2,14" fill="{g}" {ink(7)}/><path d="M -20,14 C -25,4 -22,-8 -13,-15 L 1,-12 C -2,-3 -4,4 -1,14 L 0,24 L -19,24 Z" fill="{g}"/></g>' + _cuff(cf))
    if layer == "bu": d.add(f'<path d="M 16,-14 C 18,-36 40,-42 52,-32 C 58,-25 50,-17 40,-16 Z" fill="{g}" {ink(7.5)}/>')
    if layer == "bo":
        F = [((30, -17), (55, -19)), ((32, -6), (62, -6.5)), ((32, 6), (62, 6.5)), ((30, 17), (55, 18))]; top = _bars(d, F, c, 9.5)
        d.add(f'<path d="M 8,-17 C 18,-25 34,-27 42,-22 L 42,22 C 34,26 18,23 8,17 Z" fill="{g}" {ink(8)}/>{top}<path d="M 36,-19 L 46,-19 L 46,19 L 36,19 Z" fill="{mix(c, "#ffffff", .1)}"/><path d="M 10,-14 C 18,-21 32,-22 42,-19 L 42,19 C 32,22 18,20 10,14 Z" fill="{mix(c, "#ffffff", .1)}"/><path d="M 44,-12 L 56,-13 M 44,0 L 60,0 M 44,12 L 56,12" {ink(4)}/>' + _darts(c, 18, 33) + _cuff(cf))
def hold(d, q, layer):
    """holding a picture by its side: the edge runs up the page at x = 38. o: the back of the hand stays outside the edge and four bent fingers close round it onto the front.
    u: the thumb, which goes up behind the frame, and the ball of the thumb"""
    c, cf = q["glove"]; g = _g(d, c); dk = mix(c, INK, .5); hi = mix(c, "#ffffff", .1)
    if layer == "u": d.add(f'<path d="M 11,-6 C 8,-24 12,-45 24,-49 C 35,-52 42,-43 39,-31 C 37,-22 38,-14 38,-6 Z" fill="{g}" {ink(7.5)}/>'); return
    F = [((36, -16), (57, -17)), ((37, -5.4), (62, -5.8)), ((37, 5.4), (61, 5.4)), ((35, 16), (54, 16))]; top = _bars(d, F, c, 9)
    d.add(f'<path d="M 8,-15 C 14,-23 29,-26 38,-21 L 38,21 C 30,25 16,22 8,16 Z" fill="{g}" {ink(8)}/>{top}<path d="M 10,-13 C 17,-20 29,-22 41,-18 L 41,18 C 30,22 18,19 10,13 Z" fill="{hi}"/><path d="M 42,-10.6 L 53,-11 M 42,0 L 57,0 M 42,10.6 L 53,10.6" {ink(3.6)}/><path d="M 33,-16 Q 37,-15 37,-12 M 34,-5 Q 38,-4 38,-1 M 34,6 Q 38,7 37,10" fill="none" stroke="{dk}" stroke-width="2.4" stroke-linecap="round" opacity=".75"/>' + _cuff(cf))
def tray(d, q, layer):
    """carrying a box: the flat hand lies under it, palm up. The bottom edge of the box runs along y = 0 (contact at x = 38).
    u: palm and fingers below the edge; o: the thumb, bent up over the edge onto the face of the box"""
    c, cf = q["glove"]; g = _g(d, c); dk = mix(c, INK, .5); hi = mix(c, "#ffffff", .1)
    if layer == "u":
        F = [((38, 21), (62, 22)), ((40, 9), (72, 9.5))]; top = _bars(d, F, c, 11)
        d.add(f'<path d="M 6,-6 C 14,-1 30,0 46,1 L 47,27 C 34,34 16,31 6,26 Z" fill="{g}" {ink(8)}/>{top}<path d="M 9,-2 C 18,2 32,3 50,4.5 L 50,25 C 36,30 18,28 9,23 Z" fill="{hi}"/><path d="M 45,15.4 L 60,15.8" {ink(3.6)}/><path d="M 50,4.6 Q 53,9 50,13" fill="none" stroke="{dk}" stroke-width="2.4" stroke-linecap="round" opacity=".7"/><g transform="translate(0,10)">' + _cuff(cf) + '</g>'); return
    d.add(f'<path d="M 17,10 C 17,-6 22,-24 32,-31 C 40,-36 48,-29 45,-20 C 42,-11 38,-4 37,12" fill="{g}" {ink(7)}/><path d="M 18,14 L 20.5,2 L 35,2 L 35,16 Z" fill="{hi}"/><path d="M 35,-26 Q 40,-26 40,-20" fill="none" stroke="{dk}" stroke-width="2.4" stroke-linecap="round" opacity=".6"/>')
def cap(d, q, back):
    """a hand resting on top of a stick's handle, drawn for the hand on the right of the picture (body to the left). 0,0 = the top of the handle under the palm.
    The back of the hand faces UP. Front: four fingers close over the handle, the thumb comes round from the body side. Back view: heel of the hand and the thumb."""
    c, cf = q["glove"]; g = _g(d, c); dk = mix(c, INK, .5); hi = mix(c, "#ffffff", .1)
    dome = "M -31,4 C -35,-18 -22,-33 0,-34 C 22,-35 36,-20 34,2 C 33,9 -29,11 -31,4 Z"
    if back:
        d.add(f'<path d="{dome}" fill="{g}" {ink(8)}/><path d="M -29,2 C -28,17 -14,23 6,21 C 18,20 20,8 9,6 C -2,5 -10,2 -14,-6" fill="{g}" {ink(7)}/><path d="M -28,1 C -24,-4 -18,-8 -13,-8 L -6,3 L -14,14 C -22,14 -27,8 -28,1 Z" fill="{g}"/><path d="M 4,-22 Q 18,-20 24,-8" fill="none" stroke="{dk}" stroke-width="2.6" stroke-dasharray="5 4" stroke-linecap="round"/>')
    else:
        d.add(f'<path d="M -24,4 C -42,2 -44,19 -31,23 C -22,26 -14,22 -12,14 Z" fill="{g}" {ink(7)}/><path d="{dome}" fill="{g}" {ink(8)}/>')
        F = [((-19, -6), (-19, 15)), ((-6, -7), (-6, 19)), ((7, -7), (7, 19)), ((20, -6), (20, 15))]; top = _bars(d, F, c, 9.5)
        d.add(top + f'<path d="M -27,2 C -30,-16 -19,-28 0,-29 C 19,-30 31,-17 29,1 C 14,-4 -12,-4 -27,2 Z" fill="{g}"/><path d="M -19,-17 L -18,-8 M -6,-20 L -6,-10 M 7,-20 L 7,-10 M 20,-17 L 19,-8" stroke="{dk}" stroke-width="2.6" stroke-dasharray="5 4" stroke-linecap="round"/>')
def cane(d):   # as tall as his hip: the palm rests on the top of the crook
    P = "M -25,254 L -25,24 C -25,-16 27,-16 25,30"
    d.add(f'<path d="{P}" fill="none" {ink(22)} stroke-linecap="round"/><path d="{P}" fill="none" stroke="#8A5630" stroke-width="12" stroke-linecap="round"/><path d="M -28,236 L -28,34" stroke="#C08A56" stroke-width="3"/><path d="M -25,244 L -25,256" stroke="{INK}" stroke-width="21"/>')
def letter_b(d):   # the back of the envelope: flap and seal
    d.add(f'<g transform="translate(144,98) rotate(12)"><rect x="-48" y="-32" width="96" height="64" rx="2" fill="#FBF3E2" {ink(6)}/><path d="M -46,-30 L 0,8 L 46,-30 M -46,30 L -10,0 M 46,30 L 10,0" fill="none" stroke="#B9AE9C" stroke-width="3.4" stroke-linejoin="round"/><circle cx="0" cy="5" r="7" fill="#C8352B" {ink(3)}/></g>')
def clipboard_b(d):
    d.add(f'<g transform="translate(-138,128) rotate(-8)"><rect x="-50" y="-66" width="100" height="130" rx="7" fill="#9A6A3C" {ink(8)}/><path d="M -34,-46 L -30,48 M 6,-50 L 10,46 M 30,-40 L 32,30" stroke="#7E532C" stroke-width="3" stroke-linecap="round"/><path d="M -16,-74 L 16,-74" {ink(9)}/></g>')
def remote_b(d):
    d.add(f'<g transform="translate(140,96) rotate(8)"><path d="M -24,-40 L -30,-86" {ink(7)}/><circle cx="-30" cy="-88" r="6" fill="#C8352B" {ink(4)}/><rect x="-38" y="-44" width="76" height="86" rx="10" fill="#E2B232" {ink(8)}/><rect x="-24" y="-28" width="48" height="50" rx="5" fill="none" stroke="#A87F1C" stroke-width="3.4"/></g>')
BACKS = {"letter": letter_b, "clipboard": clipboard_b, "remote": remote_b}
