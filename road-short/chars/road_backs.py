"""Back views of the stolen-road cast (hat, hair, coat) and the extra things they hold. Drawn in FRONT orientation: the 3D puppet mirrors itself when it turns."""
import road_cast as RC
from road_cast import V, C, INK, mix, ink, clean_shape, GOLD, line, gloss, st, SILVER, side_hair, hard_hat, peaked
def nape(d, c):
    def strands(d):
        for x in range(-84, 90, 21): d.add(f'<path d="M {x},-40 Q {x*1.06:.0f},8 {x*.86:.0f},{58-abs(x)*.18:.0f}" fill="none" stroke="{mix(c, INK, .42)}" stroke-width="3.6" stroke-linecap="round"/>')
        gloss(d, "M -78,-18 C -40,-4 0,-2 40,-8", 5, .35)
    clean_shape(d, "M -99,-62 C -112,-20 -106,22 -84,44 C -70,58 -56,50 -42,62 C -28,52 -12,68 2,60 C 18,68 30,52 44,62 C 58,50 72,58 86,42 C 106,22 112,-20 99,-62 Z", c, light=.25, dark=.38, inner=strands)
def h_peak(c, band, hair, check=False):
    def f(d): nape(d, hair); peaked(d, c, band, hair, None, check=check, back=True)
    return f
def h_hard(c, hair):
    def f(d):
        nape(d, hair); hard_hat(d, c, hair)
        clean_shape(d, "M -20,-62 L -17,-160 Q 0,-172 17,-160 L 20,-62 Z", mix(c, "#ffffff", .12), light=.35, dark=.3)
        clean_shape(d, "M -116,-54 C -110,-72 -60,-78 0,-78 C 60,-78 110,-72 116,-54 C 70,-44 -70,-44 -116,-54 Z", c, light=.3, dark=.4)
        d.add(f'<rect x="-15" y="-58" width="30" height="24" rx="7" fill="#33303C" {ink(5)}/><circle cx="0" cy="-46" r="5" fill="{SILVER}"/>')
    return f
def h_truck(d):
    nape(d, "#6A4A30"); side_hair(d, "#6A4A30")
    clean_shape(d, "M -104,-46 C -114,-122 -66,-158 0,-158 C 66,-158 114,-122 104,-46 C 60,-38 36,-40 30,-46 C 20,-76 -20,-76 -30,-46 C -36,-40 -60,-38 -104,-46 Z", "#EDE6D6", light=.2, dark=.35, inner=lambda d: d.add("".join(f'<path d="M {x},-160 L {x},-30" stroke="#B9AE9C" stroke-width="2.4"/>' for x in range(-110, 112, 13)) + "".join(f'<path d="M -120,{y} L 120,{y}" stroke="#B9AE9C" stroke-width="2.4"/>' for y in range(-150, -34, 13))))
    line(d, "M -34,-46 Q 0,-40 34,-46", "#3E8A5A", 9, 5)
def h_flat(d):
    nape(d, "#D8D2DA"); c = "#7C6A58"
    def tweed(d):
        for x in range(-150, 160, 24): d.add(f'<path d="M {x},-160 L {x+22},-30" stroke="{mix(c, INK, .32)}" stroke-width="3"/><path d="M {x+12},-160 L {x-12},-30" stroke="{mix(c, "#ffffff", .3)}" stroke-width="2.4"/>')
    clean_shape(d, "M -106,-44 C -130,-96 -90,-140 0,-142 C 90,-140 130,-96 106,-44 C 60,-34 -60,-34 -106,-44 Z", c, light=.28, dark=.36, inner=tweed); d.add(f'<circle cx="0" cy="-139" r="8" fill="{c}" {ink(4.5)}/>')
def h_slick(d): nape(d, "#2A2028"); C.slick(d); clean_shape(d, "M -98,-40 C -112,-110 -60,-134 0,-134 C 60,-134 112,-110 98,-40 C 60,-20 -60,-20 -98,-40 Z", "#2A2028", light=.3, dark=.3, inner=lambda d: gloss(d, "M -66,-90 C -40,-112 0,-116 34,-108", 7, .5))
seam = lambda d, p, w=4.5: d.add(f'<path d="{p}" fill="none" {ink(w)}/>')
def folds(d, top, bot):
    for s in (-1, 1): d.add(f'<path d="M {s*66},{top+90} Q {s*44},{top+114} {s*34},{top+150} Q {s*54},{top+122} {s*70},{top+98} Z" fill="{INK}" opacity=".26"/>')
def b_postal(d, top, bot):
    c = "#3F82D6"; dk = mix(c, INK, .3); seam(d, f"M 0,{top+40} L 0,{bot+10}"); folds(d, top, bot)
    clean_shape(d, f"M -60,{top-8} L 60,{top-8} L 64,{top+26} Q 0,{top+48} -64,{top+26} Z", dk, light=.25, dark=.3)
    line(d, f"M -76,{top+176} L 76,{top+176}", dk, 15, 6)
    for x in (-58, 58): d.add(f'<circle cx="{x}" cy="{top+176}" r="6.5" fill="{GOLD}" {ink(3.5)}/>')
    line(d, f"M -170,{bot-28} Q 0,{bot-16} 170,{bot-28}", "#E8C24A", 7, 5); line(d, f"M 82,{top-2} L -98,{top+176}", "#7A4A28", 15, 7); st(d, f"M 82,{top-2} L -98,{top+176}", "#C08A56", 2.6)
def b_vest(o, tape, under, trousers, word=None):
    def f(d, top, bot):
        d.add(f'<rect x="-190" y="{top-10}" width="380" height="{bot-top+40}" fill="{under}"/><rect x="-190" y="{bot-40}" width="380" height="80" fill="{trousers}"/>')
        clean_shape(d, f"M -200,{top-10} L 200,{top-10} L 200,{bot-32} Q 0,{bot-22} -200,{bot-32} Z", o, light=.3, dark=.32)
        for y in (top + 98, top + 156): d.add(f'<path d="M -200,{y-12} Q 0,{y+4} 200,{y-12} L 200,{y+14} Q 0,{y+30} -200,{y+14} Z" fill="{tape}" {ink(4)}/><path d="M -200,{y-4} Q 0,{y+12} 200,{y-4} L 200,{y+6} Q 0,{y+22} -200,{y+6} Z" fill="{SILVER}"/>')
        for s in (-1, 1): line(d, f"M {s*50},{top-8} L {s*48},{top+94}", tape, 15, 6); d.add(f'<path d="M {s*50},{top-6} L {s*48},{top+90}" stroke="{SILVER}" stroke-width="7"/>')
        folds(d, top, bot)
    return f
def b_uniform(d, top, bot):
    c = "#46558A"; dk = mix(c, INK, .3); clean_shape(d, f"M -50,{top-8} L 50,{top-8} L 54,{top+18} Q 0,{top+36} -54,{top+18} Z", mix(c, "#ffffff", .1), light=.25, dark=.3)
    seam(d, f"M -120,{top+62} Q 0,{top+78} 120,{top+62}"); seam(d, f"M 0,{top+72} L 0,{top+166}"); folds(d, top, bot); line(d, f"M -170,{top+172} Q 0,{top+184} 170,{top+172}", "#23202C", 20, 7)
    for x in (-70, 38): d.add(f'<rect x="{x}" y="{top+164}" width="32" height="40" rx="6" fill="#35303E" {ink(5)}/><circle cx="{x+16}" cy="{top+178}" r="4" fill="{SILVER}"/>')
def b_overalls(d, top, bot):
    b = "#3E6AA6"
    for y in range(top - 6, bot, 24): d.add(f'<path d="M -190,{y} L 190,{y}" stroke="#F3E8D2" stroke-width="9"/>')
    clean_shape(d, f"M -190,{top+136} Q 0,{top+124} 190,{top+136} L 190,{bot+30} L -190,{bot+30} Z", b, light=.28, dark=.35)
    for s in (-1, 1): line(d, f"M {s*52},{top-8} L {s*-30},{top+136}", b, 15); d.add(f'<path d="M {s*24},{top+166} l {s*44},-3 l 0,38 l {s*-22},10 l {s*-22},-8 Z" fill="{mix(b, INK, .15)}" {ink(4.5)}/>')
def b_plaid(d, top, bot):
    v = "#4C6C98"; d.add(f'<rect x="-190" y="{bot-46}" width="380" height="90" fill="#3A4668"/>'); clean_shape(d, f"M -200,{top-10} L 200,{top-10} L 200,{bot-34} Q 0,{bot-24} -200,{bot-34} Z", v, light=.28, dark=.34)
    seam(d, f"M -130,{top+50} Q 0,{top+70} 130,{top+50}"); st(d, f"M -130,{top+59} Q 0,{top+79} 130,{top+59}", "#E0B07A"); seam(d, f"M 0,{top+66} L 0,{bot-30}"); folds(d, top, bot); d.add(f'<rect x="-44" y="{top-8}" width="88" height="22" rx="9" fill="#C9553A" {ink(5)}/>')
def b_tunic(d, top, bot): seam(d, f"M 0,{top+20} L 0,{bot}"); folds(d, top, bot); line(d, f"M -60,{top+4} Q 0,{top+24} 60,{top+4}", "#2E9C9A", 9, 5)
def b_cardigan(d, top, bot):
    c = "#8E3B52"
    for x in range(-140, 150, 40):
        for y in range(top + 44, bot - 30, 58): d.add(f'<path d="M {x},{y-22} l 14,22 l -14,22 l -14,-22 Z" fill="{mix(c, "#F3C47A" if (x // 40) % 2 else "#ffffff", .3)}" opacity=".8"/>')
    line(d, f"M -52,{top+2} Q 0,{top+26} 52,{top+2}", mix(c, INK, .28), 13, 6)
    for k in range(-12, 14): d.add(f'<path d="M {k*14},{bot-20} l 0,34" stroke="{mix(c, INK, .45)}" stroke-width="4"/>')
    d.add(f'<path d="M -190,{bot-22} L 190,{bot-22}" {ink(4)}/>')
BACK = {"mailman": (h_peak("#3576CC", "#214A8C", "#B9622C"), b_postal), "boss": (h_hard("#F5B81E", "#2A2028"), b_vest("#FF7422", "#F3E04A", "#EFEAF2", "#3B3F56")), "cop": (h_peak("#35437A", "#232B4C", "#3A2C26", True), b_uniform), "cop2": (h_peak("#35437A", "#232B4C", "#D9A24A", True), b_uniform),
        "digger": (h_hard("#F4F1EA", "#A8562A"), b_vest("#C6DE34", "#F26A21", "#6C7488", "#5A4636")), "crane": (h_hard("#F0702A", "#4A3A30"), b_overalls), "driver": (h_truck, b_plaid), "barber": (h_slick, b_tunic), "neighbor": (h_flat, b_cardigan)}
def cash(d):
    """a fat fan of banknotes with a paper band"""
    for k, a in enumerate((-24, -12, 0, 12, 24)): d.add(f'<g transform="translate(140,152) rotate({a})"><rect x="-23" y="-66" width="46" height="84" rx="4" fill="{["#7FB86A", "#8CC476"][k % 2]}" {ink(5)}/><rect x="-16" y="-59" width="32" height="70" rx="3" fill="none" stroke="#3E7A44" stroke-width="2.6"/><circle cx="0" cy="-30" r="11" fill="#D8EBC0" stroke="#3E7A44" stroke-width="2.6"/><path d="M 0,-37 L 0,-23 M -4,-33 Q 0,-37 4,-33 M -4,-27 Q 0,-23 4,-27" fill="none" stroke="#3E7A44" stroke-width="2.4"/></g>')
    d.add(f'<path d="M 112,150 Q 140,162 168,150 L 164,168 Q 140,178 116,168 Z" fill="#F4EAD0" {ink(4)}/>')
EXTRA = {"mailman": [dict(k="handset", item=RC.handset, g=(142, 96, 4, 1), box=(66, -22, 150, 235))], "driver": [dict(k="cash", item=cash, g=(138, 176, 4, 1), box=(66, 50, 150, 195))], "boss": [dict(k="cash", item=cash, g=(138, 176, 4, 1), box=(66, 50, 150, 195))]}
