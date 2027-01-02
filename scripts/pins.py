"""Pinterest pictures (img/pins/*.jpg, 1000x1500) that show each plan's real cut list, and the CSV for Pinterest's bulk upload.
python3 scripts/pins.py START_DATE(YYYY-MM-DD) OUT.csv   Needs google-chrome and Pillow. Facts are read from the plan pages."""
import csv, datetime as dt, html, os, re, subprocess, sys, tempfile
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); DOM = 'https://grainandkerf.com/'
G, W, F, K = 'Garden Woodworking Plans', 'Workshop Storage and Jigs', 'Easy Furniture Plans', 'Woodworking Gift Ideas'
P = [('raised-bed', G, 'raised garden bed plans'), ('2x4-bench', W, '2x4 workbench plans'), ('end-grain-board', K, 'end grain cutting board'), ('farmhouse-bench', F, 'farmhouse bench plans'),
 ('elevated-planter', G, 'elevated planter box plans'), ('garage-shelves', W, 'garage shelves diy'), ('charcuterie-board', K, 'charcuterie board diy'), ('shoe-rack', F, 'shoe rack diy'),
 ('potting-bench', G, 'potting bench plans'), ('crosscut-sled', W, 'table saw crosscut sled'), ('spice-rack', K, 'spice rack diy'), ('platform-bed', F, 'platform bed plans'),
 ('tiered-planter', G, 'tiered planter diy'), ('miter-saw-station', W, 'miter saw station plans'), ('edge-grain-board', K, 'cutting board plans'), ('kids-table', F, 'kids table and chairs plans'),
 ('compost-bin', G, 'compost bin diy'), ('birdhouse', G, 'birdhouse plans'), ('adirondack-chair', F, 'adirondack chair plans'), ('picnic-table', F, 'picnic table plans')]
def one(rx, t): return re.search(rx, t, re.S).group(1)
def plan(s):
    t = open(f'{R}/plans/{s}/index.html', encoding='utf-8').read()
    facts = dict(re.findall(r'<dt>(.*?)</dt><dd>(.*?)</dd>', t)); body = one(r'<h2>Cut list</h2>.*?<tbody>(.*?)</tbody>', t)
    return dict(h1=one(r'<h1>(.*?)</h1>', t), lede=html.unescape(one(r'<p class="lede">(.*?)</p>', t)), facts=facts, rows=[re.findall(r'<td[^>]*>(.*?)</td>', r) for r in body.split('</tr>') if '<td' in r])
def draw(s, p, dst):
    f = p['facts']; rows = p['rows']; show = rows if len(rows) <= 7 else rows[:6]; more = len(rows) - len(show)
    tr = ''.join(f'<tr><td>{r[0]}</td><td class="q">{r[1]}</td><td class="s">{r[2]}</td></tr>' for r in show) + (f'<tr><td colspan="3" class="m">+ {more} more parts on the free plan</td></tr>' if more else '')
    doc = f'''<meta charset="utf-8"><style>*{{box-sizing:border-box;margin:0}}body{{width:1000px;height:1500px;background:#f7f4ed;color:#2a1d15;font-family:"Fira Sans";display:flex;flex-direction:column}}
.t{{background:#2a1d15;color:#fff6e6;padding:44px 60px 40px}}.k{{font-size:34px;font-weight:600;color:#f0c987}}h1{{font-size:{84 if len(html.unescape(p['h1'])) < 24 else 70}px;line-height:1.05;font-weight:800;margin-top:10px;text-wrap:balance}}
.i{{flex:1;min-height:0;display:flex;justify-content:center;align-items:center;padding:16px}}.i img{{height:100%;max-width:940px;object-fit:contain}}
.f{{display:flex;gap:14px 44px;flex-wrap:wrap;padding:0 60px 22px;font-size:32px}}.f b{{font-weight:700}}table{{width:880px;margin:0 60px 30px;border-collapse:collapse;font-size:31px}}td{{padding:9px 0;border-top:2px solid #d9ccb4}}.q{{text-align:center;width:80px;font-weight:700}}.s{{text-align:right;white-space:nowrap}}.m{{color:#6a5238}}
.b{{height:104px;background:#c23b22;color:#fff;display:flex;align-items:center;gap:20px;padding:0 60px;font-size:36px;font-weight:700}}.b img{{height:72px}}.b span:last-child{{margin-left:auto}}</style>
<div class="t"><div class="k">Free plan with cut list</div><h1>{p['h1']}</h1></div><div class="i"><img src="file://{R}/plans/img/{s}.jpg"></div>
<div class="f"><span><b>{f['Skill level']}</b>, {f['Build time']}</span><span><b>{f['Finished size']}</b></span><span>about <b>{f['Est. wood cost'].lstrip('~')}</b> in wood</span></div><table>{tr}</table><div class="b"><img src="file://{R}/favicon.png"><span>Grain &amp; Kerf Woodworking</span><span>grainandkerf.com</span></div>'''
    with tempfile.TemporaryDirectory() as d:
        open(d + '/p.html', 'w', encoding='utf-8').write(doc)
        subprocess.run(['google-chrome', '--headless', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', '--window-size=1000,1500', f'--screenshot={d}/p.png', f'file://{d}/p.html'], check=True, stderr=subprocess.DEVNULL)
        Image.open(d + '/p.png').convert('RGB').crop((0, 0, 1000, 1500)).save(dst, quality=86)
if __name__ == '__main__':
    day = dt.date.fromisoformat(sys.argv[1]); out = []; os.makedirs(f'{R}/img/pins', exist_ok=True)
    for i, (s, board, kw) in enumerate(P):
        p = plan(s); draw(s, p, f'{R}/img/pins/{s}.jpg'); f = p['facts']; name = html.unescape(p['h1'])
        title = f'{name}: free plans with cut list'; desc = f"{p['lede']} Free plan with a cut list, shopping list, cutting plan and steps. Finished size {html.unescape(f['Finished size'])}. {f['Skill level']}, {f['Build time']}."
        assert len(title) <= 100 and len(desc) <= 500, s
        out.append([title, f'{DOM}img/pins/{s}.jpg', board, '', desc, f'{DOM}plans/{s}/', f'{day + dt.timedelta(days=i)}T01:00:00', kw + ', woodworking plans'])
    with open(sys.argv[2], 'w', newline='', encoding='utf-8') as o:
        w = csv.writer(o); w.writerow(['Title', 'Media URL', 'Pinterest board', 'Thumbnail', 'Description', 'Link', 'Publish date', 'Keywords']); w.writerows(out)
