#!/usr/bin/env python3
"""Makes /wood-hardness/ and /wood-weight/ from scripts/wood-data.json. Never edit those two pages by hand.
The numbers are copied from the USDA Wood Handbook tables named in the data file; do not add a wood without a
source of the same kind. The page frame (styles, header, footer) is taken from /lumber-sizes/.
Usage: python3 scripts/build_wood.py"""
import html, json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = json.load(open(ROOT + "/scripts/wood-data.json", encoding="utf-8"))["woods"]
base = open(ROOT + "/lumber-sizes/index.html", encoding="utf-8").read()
FONTS = re.search(r'<link rel="preconnect".*?</style>(?=<script type="application/ld)', base, re.S)[0]
HEADER = re.search(r'<header class="top">.*?</header>', base, re.S)[0]
FOOTER = re.search(r'<footer>.*?</footer>', base, re.S)[0]
SRC = "https://ww2.arb.ca.gov/sites/default/files/barcu/regact/2014/capandtradeprf14/usfswoodhandbook2010.pdf"
e = html.escape
BY = {w["n"]: w for w in W}
def slug(n): return re.sub(r"[^a-z0-9]+", "-", n.split(" (")[0].lower()).strip("-")
n_ = lambda v: f"{v:,}"

def page(path, title, desc, name, crumb, h1, lede, body, js, og, alt):
    url = f"https://grainandkerf.com/{path}/"
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "WebApplication", "name": name, "url": url, "description": desc, "applicationCategory": "UtilitiesApplication", "operatingSystem": "Any", "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"}, "publisher": {"@type": "Organization", "name": "Grain & Kerf Woodworking", "url": "https://grainandkerf.com"}},
        {"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": i + 1, "name": a, "item": b} for i, (a, b) in enumerate([("Home", "https://grainandkerf.com/"), ("Tools", "https://grainandkerf.com/tools/"), (name, url)])]}]}
    t, d = e(title), e(desc)
    out = f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{t} | Grain &amp; Kerf</title><meta name="description" content="{d}"><link rel="canonical" href="{url}">
<meta name="theme-color" content="#2a1d15"><link rel="icon" href="/favicon.png"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta property="og:type" content="article"><meta property="og:site_name" content="Grain &amp; Kerf Woodworking"><meta property="og:title" content="{t} | Grain &amp; Kerf">
<meta property="og:description" content="{d}"><meta property="og:url" content="{url}"><meta property="og:image" content="https://grainandkerf.com/img/{og}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="{e(alt)}"><meta name="twitter:card" content="summary_large_image">
{FONTS}<style>.bars,.res ul.bars{{list-style:none;margin:0;padding:0}}.bars li{{display:grid;grid-template-columns:minmax(0,210px) 1fr;gap:4px 14px;align-items:center;padding:5px 0}}.bars i{{display:block;height:20px;border-radius:0 5px 5px 0;background:#8a5a32;min-width:3px}}.bars i.s{{background:#c99a52}}.bars .v{{display:flex;align-items:center;gap:8px}}.bars b{{font-weight:600}}.key{{display:flex;flex-wrap:wrap;gap:6px 20px;font-size:15px;margin:12px 0 0}}.key i{{display:inline-block;width:14px;height:14px;border-radius:3px;background:#8a5a32;vertical-align:-2px;margin-right:6px}}.key i.s{{background:#c99a52}}.tools2{{display:grid;grid-template-columns:2fr 1fr 1fr;gap:14px;margin:0 0 14px}}#t small{{display:block;color:var(--mute);font-size:13.5px}}#t tr[hidden]{{display:none}}.none{{padding:14px 0}}@media(max-width:700px){{#wm .opts{{grid-template-columns:1fr!important}}.tools2{{grid-template-columns:1fr 1fr}}.tools2 label:first-child{{grid-column:1/3}}.bars li{{grid-template-columns:1fr;gap:2px}}}}</style><script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script></head><body>
{HEADER}
<main class="wrap"><div class="crumbs"><a href="/">Home</a> › <a href="/tools/">Tools</a> › {crumb}</div><h1 style="font-size:clamp(34px,4.6vw,52px)">{h1}</h1><p class="lede">{lede}</p>
{body}
</main>{FOOTER}<script>{js}</script></body></html>
'''
    os.makedirs(f"{ROOT}/{path}", exist_ok=True)
    open(f"{ROOT}/{path}/index.html", "w", encoding="utf-8").write(out)

# ---------- hardness ----------
H = sorted((w for w in W if w["h"]), key=lambda w: (-w["h"], w["n"]))
KIND = {"h": "US hardwood", "s": "US softwood", "i": "Imported"}
short = lambda n: n.split(" (")[0]
COMMON = ["Pecan (pecan hickory)", "Shagbark hickory", "Hard maple (sugar maple)", "White oak", "White ash", "American beech", "Red oak (northern)", "Yellow birch", "Black walnut", "Black cherry", "Red maple (soft maple)", "Longleaf pine (southern yellow pine)", "Douglas-fir, coast", "Loblolly pine (southern yellow pine)", "Red alder", "Yellow poplar (tulip poplar)", "Redwood, old-growth", "American basswood", "Eastern white pine", "Western redcedar"]
C = sorted((BY[n] for n in COMMON), key=lambda w: -w["h"]); top = C[0]["h"]
bars = "".join(f'<li><span>{e(w["n"])}</span><span class="v"><i{" class=s" if w["k"]=="s" else ""} style="width:{w["h"]/top*78:.1f}%"></i><b>{n_(w["h"])}</b></span></li>' for w in C)
def lb(w): return "" if not w.get("g") else f'{62.4*w["g"]*1.12:.0f}'
rows = "".join(f'<tr id="{slug(w["n"])}" data-k="{w["k"]}" data-h="{w["h"]}"><td><b>{e(w["n"])}</b><small>{e(KIND[w["k"]])}{", <i>"+e(w["l"])+"</i>" if w.get("l") else ""}{", tested at 15% moisture" if w.get("mc")==15 else ""}</small></td><td class="n">{n_(w["h"])}</td><td class="n">{n_(w["hg"]) if w["hg"] else "—"}</td></tr>' for w in H)
ids = [slug(w["n"]) for w in H]; assert len(ids) == len(set(ids)), "two woods share an address"
opt = lambda sel: "".join(f'<option value="{slug(w["n"])}"{" selected" if w["n"]==sel else ""}>{e(w["n"])}</option>' for w in sorted(H, key=lambda w: w["n"].lower()))
ush = [w for w in H if w["k"] == "h"]; uss = [w for w in H if w["k"] == "s"]; imp = [w for w in H if w["k"] == "i"]
nodry = sorted(short(w["n"]) for w in W if not w["h"] and w["k"] != "i")
li = lambda ws: "".join(f'<li><b>{e(short(w["n"]))}</b>, {n_(w["h"])}</li>' for w in ws)
body = f'''<div class="wm" id="wm"><div class="opts" style="margin:0;grid-template-columns:repeat(2,minmax(0,1fr))"><label>Compare<select id="a">{opt("Hard maple (sugar maple)")}</select></label><label>with<select id="b">{opt("Black walnut")}</select></label></div><div class="res" aria-live="polite"><p class="big" id="big">Hard maple is about 1.4 times as hard as black walnut</p><ul class="bars" id="cb"></ul><p class="calc" id="nt" style="margin-top:8px"></p></div></div>
<section><h2>Common shop woods, hardest first</h2><p>Pounds of force needed to press a small steel ball halfway into dry wood. A bigger number means fewer dents.</p><ul class="bars">{bars}</ul><p class="key"><span><i></i>Hardwood</span><span><i class="s"></i>Softwood</span></p></section>
<section><h2>Full wood hardness chart</h2><p>{len(H)} woods. Dry means air dry, at 12% moisture. Green means fresh cut.</p><div class="wm" style="margin:0 0 14px;padding:16px"><div class="tools2" style="margin:0"><label>Find a wood<input id="q" type="search" placeholder="oak, teak, pine…" autocomplete="off"></label><label>Show<select id="k"><option value="">All woods</option><option value="h">US hardwoods</option><option value="s">US softwoods</option><option value="i">Imported</option></select></label><label>Order<select id="o"><option value="d">Hardest first</option><option value="u">Softest first</option><option value="n">Name, A to Z</option></select></label></div></div><p id="ct" class="calc" aria-live="polite"></p><div class="twrap"><table id="t"><thead><tr><th>Wood</th><th style="text-align:right">Dry, lbf</th><th style="text-align:right">Green, lbf</th></tr></thead><tbody>{rows}</tbody></table></div><p style="font-size:15px;margin-top:10px">Imported figures were gathered from studies around the world, so they are rougher than the US ones. The handbook gives no dry hardness for {", ".join(nodry[:-1])} or {nodry[-1]}. Eastern redcedar is listed green only, at {BY["Eastern redcedar"]["hg"]}.</p></section>
<section><h2>What is the hardest wood?</h2><div class="box4"><div><h3>Hardest in this chart</h3><ol style="margin:0;padding-left:22px">{li(H[:6])}</ol></div><div><h3>Hardest US woods in this chart</h3><ol style="margin:0;padding-left:22px">{li(sorted(ush+uss, key=lambda w:-w["h"])[:6])}</ol></div></div><p style="margin-top:14px">Woods the handbook did not test are not here, so there may be harder ones.</p></section>
<section><h2>Softwood or hardwood: is hardwood always harder?</h2><p><b>No.</b> The names come from the tree, not the feel of the wood. Hardwoods come from broad-leaved trees such as oak and maple. Softwoods come from cone-bearing trees such as pine and fir. Most hardwoods are harder, but the two groups overlap:</p><ul class="list"><li><b>Quaking aspen</b> ({BY["Quaking aspen"]["h"]}) and <b>basswood</b> ({BY["American basswood"]["h"]}) are hardwoods.</li><li><b>Longleaf pine</b> ({BY["Longleaf pine (southern yellow pine)"]["h"]}) and <b>coast Douglas-fir</b> ({BY["Douglas-fir, coast"]["h"]}) are softwoods, and both are harder than those two.</li></ul></section>
<section><h2>Using the numbers</h2><ul class="list"><li><b>Tabletops, benches and floors</b> take knocks, so a higher number helps. A softer wood still works if you like a worn look.</li><li><b>Small gaps do not matter.</b> Boards of one species often differ by 20% or more, so treat 1,290 and 1,360 as the same.</li><li><b>Hard is not the same as strong, stable or rot-resistant.</b> Check <a href="/wood-movement/">how much a wood moves</a> and <a href="/shelf-sag/">how far a shelf sags</a> separately.</li><li><b>Wet wood is usually softer.</b> Compare the green and dry columns.</li><li><b>Cutting boards:</b> hardness is only part of it. See <a href="/blog/best-wood-for-cutting-boards/">the best wood for a cutting board</a>.</li><li><b>Finish does not change the wood underneath.</b> A hard top coat resists scratches, but the wood below can still dent.</li></ul></section>
<section><h2>Build with it</h2><div class="roomnav" style="margin:0"><a href="/plans/2x4-bench/">2×4 workbench</a><a href="/plans/dining-table/">Farmhouse dining table</a><a href="/board-designer/">Cutting board designer</a><a href="/plans/">All plans</a></div></section>
<section><h2>More shop calculators</h2><div class="roomnav" style="margin:0"><a href="/wood-weight/">Wood weight</a><a href="/wood-movement/">Wood movement</a><a href="/shelf-sag/">Shelf sag</a><a href="/board-foot-calculator/">Board feet</a><a href="/lumber-sizes/">Actual lumber sizes</a></div></section>
<section class="src"><h2>Where the numbers come from</h2><p>Every figure is &quot;side hardness&quot; from the US Forest Service's <a href="{SRC}" rel="noopener" target="_blank">Wood Handbook, 2010 edition (PDF)</a>: Table 5-3b for US woods and Table 5-5b for imported ones. The test, a modified Janka test, measures the load needed to push a 0.444&quot; ball into the wood to half its width. Table 5-6 gives the usual spread as 20% (one standard deviation). Other charts can differ because they use other tests or average several sources. There is also a <a href="https://research.fs.usda.gov/treesearch/62244" rel="noopener" target="_blank">2021 edition of the chapter</a>.</p></section>'''
JS = "var D=" + json.dumps({slug(w["n"]): [short(w["n"]), w["h"], 1 if w["k"] == "s" else 0] for w in H}, ensure_ascii=False, separators=(",", ":")) + r''',$=function(i){return document.getElementById(i)},q=new URLSearchParams(location.search);
['a','b'].forEach(function(i){if(D[q.get(i)])$(i).value=q.get(i)});
function low(s){return /^(Douglas|African|American|Mexican|Brazilian|Indian|Caribbean|Virginia|Engelmann|Sitka|Port|Spanish|Santa|Oregon|Pacific|California|Tropical|Atlantic)/.test(s)?s:s.charAt(0).toLowerCase()+s.slice(1)}
function c(){var x=D[$('a').value],y=D[$('b').value],r;if(y[1]>x[1]){r=x;x=y;y=r}r=x[1]/y[1];
$('big').textContent=$('a').value===$('b').value?'Pick two different woods':r<1.2?x[0]+' and '+low(y[0])+' are about as hard as each other':x[0]+' is about '+r.toFixed(1)+' times as hard as '+low(y[0]);
$('cb').innerHTML=[D[$('a').value],D[$('b').value]].map(function(w){return '<li><span>'+w[0]+'</span><span class="v"><i'+(w[2]?' class="s"':'')+' style="width:'+(w[1]/x[1]*78).toFixed(1)+'%"></i><b>'+w[1].toLocaleString('en-US')+'</b></span></li>'}).join('');
$('nt').textContent='Pounds of force, dry wood. These are averages: single boards often differ by 20% or more.'}
$('a').onchange=$('b').onchange=c;
var tb=$('t').tBodies[0],R=[].slice.call(tb.rows);
function f(){var s=$('q').value.trim().toLowerCase().split(/\s+/),k=$('k').value,o=$('o').value,n=0;
R.sort(function(a,b){return o==='n'?a.cells[0].textContent.localeCompare(b.cells[0].textContent):o==='u'?a.dataset.h-b.dataset.h:b.dataset.h-a.dataset.h}).forEach(function(r){var t=r.cells[0].textContent.toLowerCase(),ok=(!k||r.dataset.k===k)&&s.every(function(w){return t.indexOf(w)>=0});r.hidden=!ok;if(ok)n++;tb.appendChild(r)});
$('ct').textContent=n?n+(n===1?' wood':' woods'):'No wood by that name here. Try a shorter word, such as oak.'}
$('q').oninput=$('k').onchange=$('o').onchange=f;if(q.get('q'))$('q').value=q.get('q');c();f()'''
page("wood-hardness", "Janka hardness scale: wood hardness chart", f"How hard is it? Janka hardness of {len(H)} woods from the USDA Wood Handbook: oak, maple, walnut, pine, teak, ipe and more. Search the chart or compare two woods.", "Wood hardness chart", "Wood hardness", "Janka hardness scale: how hard is that wood?", f"Hard maple is <b>1,450</b>, red oak <b>1,290</b>, black walnut <b>1,010</b> and eastern white pine <b>380</b>. Compare any two woods, or search all {len(H)}.", body, "(function(){" + JS + "})()", "og-wood-hardness.jpg", "Hard maple 1,450, red oak 1,290, black walnut 1,010, white pine 380 on the Janka scale")

# ---------- weight ----------
# 1/G runs in a straight line with moisture between 12% and 30% (volume shrinkage is linear, Handbook eq. 4-7)
def dens(w, mc):
    g = 1 / (1 / w["g"] + (mc - 12) / 18 * (1 / w["gg"] - 1 / w["g"]))
    return 62.4 * g * (1 + mc / 100)
P = [w for w in W if w["k"] != "i" and w.get("g")]
popt = lambda k, sel: "".join(f'<option value="{slug(w["n"])}"{" selected" if w["n"]==sel else ""}>{e(w["n"])}</option>' for w in sorted(P, key=lambda w: w["n"].lower()) if w["k"] == k)
SZ = [("1×4", .75, 3.5), ("1×6", .75, 5.5), ("1×8", .75, 7.25), ("1×12", .75, 11.25), ("5/4×6", 1, 5.5), ("2×4", 1.5, 3.5), ("2×6", 1.5, 5.5), ("2×8", 1.5, 7.25), ("2×10", 1.5, 9.25), ("2×12", 1.5, 11.25), ("4×4", 3.5, 3.5), ("4×6", 3.5, 5.5), ("6×6", 5.5, 5.5)]
SYP, DF, SPR = BY["Loblolly pine (southern yellow pine)"], BY["Douglas-fir, coast"], BY["White spruce"]
wt = lambda w, t, b, ft, mc: dens(w, mc) * t * b * ft * 12 / 1728
f1 = lambda v: f"{v:.1f}" if v < 100 else f"{v:.0f}"
t1 = "".join(f'<tr><td><b>{n}</b></td>' + "".join(f'<td class="n">{f1(wt(w, t, b, 8, 19))}</td>' for w in (SYP, DF, SPR)) + "</tr>" for n, t, b in SZ)
HW = sorted((BY[n] for n in COMMON + ["American sycamore", "Sweetgum"]), key=lambda w: -w["g"])
t2 = "".join(f'<tr><td>{e(w["n"])}</td><td class="n">{dens(w,12)/12:.1f}</td><td class="n">{dens(w,12):.0f}</td></tr>' for w in HW)
a = wt(SYP, 1.5, 3.5, 8, 19); b_ = wt(SPR, 1.5, 3.5, 8, 19)
size = "".join(f'<option value="{t}x{b}"{" selected" if n=="2×4" else ""}>{n}</option>' for n, t, b in SZ)
body = f'''<div class="wm" id="wm"><div class="f"><label>Wood<select id="s"><optgroup label="Softwoods (framing, boards)">{popt("s", SYP["n"])}</optgroup><optgroup label="Hardwoods">{popt("h", "")}</optgroup></select></label><label>Size<select id="z">{size}<option value="x">Enter my own</option></select><small id="za"></small></label><label>How dry is it?<select id="m"><option value="8">Furniture dry, 8%</option><option value="12">Air dry, 12%</option><option value="19" selected>Store framing lumber, 19%</option></select></label><label class="ow" hidden>Thickness (in)<input id="th" type="number" inputmode="decimal" min="0.05" max="24" step="any" value="1"></label><label class="ow" hidden>Width (in)<input id="wi" type="number" inputmode="decimal" min="0.05" max="96" step="any" value="24"></label><label>Length (ft)<input id="l" type="number" inputmode="decimal" min="0.1" max="60" step="any" value="8"></label><label>How many?<input id="n" type="number" inputmode="numeric" min="1" max="10000" step="1" value="1"></label></div><div class="res" aria-live="polite"><p class="big" id="big">Turn on JavaScript to use the calculator, or use the tables below.</p><p id="tot"></p><p class="calc" id="calc"></p></div></div>
<section><h2>How much does a 2×4 weigh?</h2><p>An 8 ft 2×4 weighs about <b>{f1(a)} lb</b> in southern yellow pine and <b>{f1(b_)} lb</b> in white spruce. This is the weight of one 8 ft piece of common lumber, in pounds, at 19% moisture. That is the wettest that lumber sold as dry can be.</p><div class="twrap"><table><tr><th>8 ft piece</th><th style="text-align:right">Southern pine</th><th style="text-align:right">Douglas-fir</th><th style="text-align:right">White spruce</th></tr>{t1}</table></div><p style="font-size:15px;margin-top:10px">Weights use <a href="/lumber-sizes/">actual lumber sizes</a>, not the size in the name. Southern pine here is loblolly, and Douglas-fir is the coast type. For a 10 ft piece, multiply by 1.25; for 12 ft, by 1.5.</p></section>
<section><h2>Weight of common woods</h2><p>Air dry, at 12% moisture, heaviest first.</p><div class="twrap"><table><tr><th>Wood</th><th style="text-align:right">lb per board foot</th><th style="text-align:right">lb per cubic foot</th></tr>{t2}</table></div><p style="font-size:15px;margin-top:10px">Buying by the board foot? <a href="/board-foot-calculator/">Total your list</a>, then multiply.</p></section>
<section><h2>When the real board is heavier</h2><ul class="list"><li><b>Fresh-cut or wet wood</b> can weigh far more. In some species the water weighs more than the wood.</li><li><b>Pressure-treated lumber</b> is often sold wet, so expect more than the calculator says until it dries.</li><li><b>Every board is different.</b> Wood density commonly varies by about 10% within a species.</li><li><b>Plywood, MDF and particleboard</b> are not covered. Look for the weight on the maker's data sheet.</li></ul><p>Use the answer to plan a delivery, choose casters or decide when to ask for a second pair of hands. For anything that hangs or holds people up, allow extra, and follow the rating on the hardware.</p></section>
<section><h2>More shop calculators</h2><div class="roomnav" style="margin:0"><a href="/wood-hardness/">Wood hardness chart</a><a href="/lumber-sizes/">Actual lumber sizes</a><a href="/board-foot-calculator/">Board feet</a><a href="/shelf-sag/">Shelf sag</a><a href="/wood-movement/">Wood movement</a></div></section>
<section class="src"><h2>Where the numbers come from</h2><p><b>Weight = volume × 62.4 lb per cubic foot × specific gravity × (1 + moisture content).</b></p><ul class="list"><li>Specific gravity, green and at 12% moisture: US Forest Service <a href="{SRC}" rel="noopener" target="_blank">Wood Handbook, 2010 edition (PDF)</a>, Table 5-3b. Between those two points we assume the wood swells evenly as it gets wetter. At 12% the results match the handbook's density table, 4-6b.</li><li>The 10% spread is from Table 5-6 of the same book.</li><li>Lumber sizes and the 19% limit for dry lumber: <a href="https://www.nist.gov/document/ps-20-25-final" rel="noopener" target="_blank">American Softwood Lumber Standard, PS 20-25</a>.</li></ul></section>'''
JS = "var D=" + json.dumps({slug(w["n"]): [w["g"], w["gg"]] for w in P}, separators=(",", ":")) + r''',$=function(i){return document.getElementById(i)},q=new URLSearchParams(location.search);
if(D[q.get('s')])$('s').value=q.get('s');
function p(v){return v<10?v.toFixed(1):v<100?v.toFixed(1):Math.round(v).toLocaleString('en-US')}
function u(){var o=$('z').value==='x',d=o?[parseFloat($('th').value),parseFloat($('wi').value)]:$('z').value.split('x').map(Number),L=parseFloat($('l').value),n=Math.floor(parseFloat($('n').value)),g=D[$('s').value],m=+$('m').value;
[].forEach.call(document.querySelectorAll('.ow'),function(x){x.hidden=!o});$('za').textContent=o?'':'Really '+d[0]+'" × '+d[1]+'"';
if(!(d[0]>0&&d[0]<=24&&d[1]>0&&d[1]<=96&&L>0&&L<=60&&n>=1&&n<=10000)){$('big').textContent='Check the size, length and number of pieces.';$('tot').textContent=$('calc').textContent='';return}
var G=1/(1/g[0]+(m-12)/18*(1/g[1]-1/g[0])),D3=62.4*G*(1+m/100),V=d[0]*d[1]*L*12/1728,w=V*D3;
$('big').textContent='About '+p(w)+' lb each ('+p(w*.45359237)+' kg)';
$('tot').textContent=n>1?n.toLocaleString('en-US')+' pieces: about '+p(w*n)+' lb ('+p(w*n*.45359237)+' kg).':'';
$('calc').textContent=V.toFixed(3)+' cubic feet × '+D3.toFixed(1)+' lb per cubic foot. Expect single boards to be about 10% lighter or heavier.'}
$('wm').addEventListener('input',u);$('wm').addEventListener('change',u);u()'''
page("wood-weight", "Wood weight calculator: how much does lumber weigh?", f"An 8 ft 2×4 weighs about {b_:.0f} to {a:.0f} lb. Work out the weight of any board or stack in {len(P)} US woods, with charts for common lumber and hardwoods per board foot.", "Wood weight calculator", "Wood weight", "How much does that wood weigh?", f"An 8 ft 2×4 weighs about <b>{b_:.0f} to {a:.0f} lb</b>, depending on the wood. Pick a wood and size to get the weight of one piece or a whole stack.", body, "(function(){" + JS + "})()", "og-wood-weight.jpg", "An 8 ft 2 by 4 weighs about 8 to 11 pounds")
print(len(H), "woods with hardness;", len(P), "with weight; 2x4x8:", round(a, 2), round(b_, 2), "| 12% check .50 ->", round(62.4*.5*1.12, 1))
