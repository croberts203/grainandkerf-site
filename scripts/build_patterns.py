#!/usr/bin/env python3
"""Rebuilds the cutting board pattern gallery on /board-designer/ and its pictures (img/patterns/).
Pattern list: scripts/patterns.json. All sizes and counts come from board-designer.js. Usage: python3 scripts/build_patterns.py"""
import json, os, random, re, subprocess
from html import escape as h
from PIL import Image, ImageDraw
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = json.loads(subprocess.check_output(["node", root + "/scripts/patterns_data.js"]))
rgb = lambda c: tuple(int(c[i:i+2], 16) for i in (1, 3, 5))
def picture(p, W=640, H=640, bg=(243, 237, 227)):
    rnd = random.Random(p["id"]); k = 2; im = Image.new("RGB", (W*k, H*k), bg); d = ImageDraw.Draw(im)
    end = p["mode"] == "end"; C, R = p["cols"], len(p["grid"])
    bw, bh = (C*1.5, R*1.5) if end else (18, C*.75)      # edge-grain boards lie on their side
    s = min(W*k*.86/bw, H*k*.86/bh); x0, y0 = (W*k-bw*s)/2, (H*k-bh*s)/2
    d.rounded_rectangle([x0+10, y0+14, x0+bw*s+10, y0+bh*s+14], 22, fill=(214, 203, 186))
    for r in range(R):
        for c in range(C):
            col = rgb(p["colors"][p["grid"][r][c]]); f = 1+rnd.uniform(-.05, .05); base = tuple(min(255, int(v*f)) for v in col); ln = tuple(int(v*.9) for v in base)
            cell = [x0+c*1.5*s, y0+r*1.5*s, x0+(c+1)*1.5*s, y0+(r+1)*1.5*s] if end else [x0, y0+c*.75*s, x0+bw*s, y0+(c+1)*.75*s]
            w, hh = int(round(cell[2])-round(cell[0])), int(round(cell[3])-round(cell[1])); t = Image.new("RGB", (w, hh), base); e = ImageDraw.Draw(t)
            if end:
                cx, cy = rnd.choice([-.6, 1.6])*w, rnd.uniform(-.4, 1.4)*hh
                for q in range(int(w*.3), int(w*2.8), int(w*.13)): e.ellipse([cx-q, cy-q, cx+q, cy+q], outline=ln, width=2)
            else:
                for _ in range(5):
                    y = rnd.uniform(.1, .9)*hh; e.line([(x, y+rnd.uniform(-1.5, 1.5)) for x in range(0, w+60, 60)], fill=ln, width=2)
            im.paste(t, (round(cell[0]), round(cell[1])))
    for i in range(1, C if end else 0): d.line([x0+i*1.5*s, y0, x0+i*1.5*s, y0+bh*s], fill=(60, 40, 28), width=1)
    for i in range(1, R if end else C): d.line([x0, y0+i*(1.5 if end else .75)*s, x0+bw*s, y0+i*(1.5 if end else .75)*s], fill=(60, 40, 28), width=1)
    return im.resize((W, H), Image.LANCZOS)
pics = {}
for p in D: pics[p["id"]] = picture(p); pics[p["id"]].save(f"{root}/img/patterns/{p['id']}.jpg", quality=84, optimize=True)
sheet = Image.new("RGB", (1200, 630), (243, 237, 227))
for i, q in enumerate(["checkerboard", "diamonds", "chevron", "zigzag", "nested-squares", "diagonal", "plaid", "three-wood"]): sheet.paste(pics[q].resize((300, 300), Image.LANCZOS), (i % 4*300, 8+i//4*307))
sheet.save(root + "/img/patterns/cutting-board-patterns.jpg", quality=86, optimize=True)
def level(p): return "Easy" if p["glueups"] <= 2 else "Medium" if p["glueups"] <= 4 else "Takes patience"
def card(p):
    end = p["mode"] == "end"; kind = "end-grain" if end else "edge-grain"; w, l, t = p["size"]
    if end:
        rows = "".join(f"<li><b>Panel {a['id']}</b> ({a['len']} long, cut into {a['slices']} slice{'s' if a['slices']>1 else ''}): " + (f"one solid {a['strips'][0][0].lower()} piece, {a['strips'][0][1]} wide" if len(a['strips']) == 1 else ", ".join(f"{n.lower()} {v}" for n, v in a["strips"])) + "</li>" for a in p["panels"])
        facts = f"{len(p['panels'])} panel{'s' if len(p['panels'])>1 else ''}, {p['glueups']} glue-ups"
        body = f"<p>Strips, left to right, by width:</p><ul>{rows}</ul>" + (f"<p>{p['flips']} of the {p['rows']} slices are turned end for end.</p>" if p["flips"] else "")
    else:
        body = "<ul>" + "".join(f"<li>{q} × {n.lower()}, {W} × {T} × {L} long</li>" for q, n, W, T, L in p["cut"]) + "</ul><p>Order across the board: " + ", ".join(p["woods"][i].lower() for i in p["grid"][0]) + ".</p>"
        facts = f"{p['cols']} strips, 1 glue-up"
    lum = ", ".join(f"{v:g} bd ft {n.lower()}" for n, v in p["bf"])
    dim = f"{w} × {l} × {t}" if end else f"{l} × {w} × {t}"
    return (f'<article class="card pat" id="{p["id"]}"><img src="/img/patterns/{p["id"]}.jpg" width="640" height="640" loading="lazy" alt="{h(p["name"])} {kind} cutting board pattern in {h(" and ".join(p["woods"]).lower())}">'
      f'<div class="t"><h3>{h(p["name"])}</h3><p class="m">{level(p)} · {facts}</p><p>{h(p["note"])}</p><p class="m">Finished about {h(dim)}</p>'
      f'<details><summary>Cut list</summary>{body}<p>Rough lumber, with 25% extra: {lum}.</p></details>'
      f'<a class="go" href="/board-designer/?p={p["id"]}#board={p["code"]}">Open {h(p["name"].lower())} in the designer →</a></div></article>')
E_, G_ = [p for p in D if p["mode"] == "end"], [p for p in D if p["mode"] == "edge"]
easy = "".join(f"<tr><td><a href=\"#{p['id']}\">{h(p['name'])}</a></td><td>{'End grain' if p['mode']=='end' else 'Edge grain'}</td><td class=n>{len(p['panels']) if p['panels'] else 1}</td><td class=n>{p['glueups']}</td><td>{h(', '.join(p['woods']))}</td></tr>" for p in sorted(D, key=lambda p: (p["glueups"], p["mode"] == "end")))
block = f'''<!-- patterns:start (built by scripts/build_patterns.py) --><style>.pat{{display:flex;flex-direction:column}}.pat:hover{{transform:none}}.pat img{{width:100%;height:auto;display:block}}.pat h3{{margin:0 0 2px;font-size:22px}}.pat .t{{display:flex;flex-direction:column;flex:1}}.pat p{{margin:0 0 8px;font-size:15.5px}}.pat .m{{color:var(--mute);font-size:14px}}.pat b{{display:inline;font:600 1em Barlow,sans-serif}}.pat details{{font-size:14.5px;margin:0 0 10px}}.pat details p{{font-size:14.5px}}.pat summary{{cursor:pointer;font-weight:600;padding:6px 0}}.pat ul{{margin:0 0 8px;padding-left:18px}}.pat .go{{margin-top:auto;font-weight:600;padding:8px 0}}.pgrid{{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:18px}}@media(max-width:600px){{.pat{{display:grid;grid-template-columns:118px minmax(0,1fr);align-items:start}}.pgrid{{gap:12px}}}}</style>
<section id="patterns"><h2>End-grain cutting board patterns</h2><p class="lede" style="max-width:46em">{len(E_)} patterns made from 1 1/2" square blocks. Every one uses straight cuts only: glue strips into panels, slice the panels, stand the slices on end and glue again. The fewer panels, the quicker the build.</p><div class="pgrid">{"".join(map(card, E_))}</div></section>
<section><h2>Edge-grain cutting board patterns</h2><p class="lede" style="max-width:46em">{len(G_)} striped patterns from 3/4" strips. One glue-up each, so these are the place to start if you have never made a board.</p><div class="pgrid">{"".join(map(card, G_))}</div></section>
<section><h2>Compare the patterns</h2><p style="max-width:46em">Sorted from least work to most. Sizes and counts are for the versions shown above; change the size or the woods in the designer and they update.</p><div style="overflow-x:auto"><table><thead><tr><th>Pattern</th><th>Type</th><th style="text-align:right">Panels</th><th style="text-align:right">Glue-ups</th><th>Woods shown</th></tr></thead><tbody>{easy}</tbody></table></div></section>
<!-- patterns:end -->'''
f = root + "/board-designer/index.html"; s = open(f, encoding="utf-8", newline="").read()
if "<!-- patterns:start" in s: s = re.sub(r"<!-- patterns:start.*?<!-- patterns:end -->", lambda m: block, s, flags=re.S)
else:
    a = "<section><h2>How it works</h2>"; assert s.count(a) == 1; s = s.replace(a, block + "\n" + a)
open(f, "w", encoding="utf-8", newline="").write(s); print(len(D), "patterns")
