#!/usr/bin/env python3
"""Adds an Amazon link beside every Rockler link, with the paid-link note. Safe to run again:
run it after adding plan pages. Usage: python3 scripts/add_amazon.py"""
import glob, os, re
from html import escape, unescape
from urllib.parse import quote_plus, unquote_plus
TAG = "cdrstudios-20"
NOTE = '<p class="amz-note" style="font-size:14px;margin:0 0 12px">Amazon links are paid links. As an Amazon Associate I earn from qualifying purchases.</p>'
PLAIN = re.compile(r"saw|wood|sand|drill|forstner|feet|bolt|hinge|caster|pads|finder|measure|glue|gun|magnet|slide|pull|tape|oil|finish|screw|clock|handle|glasses|shield", re.I)
LINK = re.compile(r'<a (class="chip" )?href="https://www\.rockler\.com/search\?w=([^"]+)" target="_blank" rel="noopener nofollow">Rockler ↗</a>(?! ?<a [^>]*amazon\.com)')

def amazon(q):
    q = unquote_plus(unescape(q)).strip()
    if len(q.split()) <= 2 and not PLAIN.search(q): q += " woodworking"   # "router" alone finds wifi routers
    return "https://www.amazon.com/s?k=" + quote_plus(q) + "&amp;tag=" + TAG

def add(m):
    a = f'<a {m[1] or ""}href="{amazon(m[2])}" target="_blank" rel="noopener sponsored nofollow">Amazon ↗</a>'
    return m[0] + " " + a if m[1] else f'<span style="display:inline-flex;gap:12px;flex:none">{m[0]}{a}</span>'

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
done = 0
for f in glob.glob(root + "/**/*.html", recursive=True):
    s = open(f, encoding="utf-8", newline="").read()
    t, n = LINK.subn(add, s)
    if not n: continue
    if "amz-note" not in t:
        h = "<h2>Suggested tools &amp; supplies</h2>"
        if h in t: t = t.replace(h, h + NOTE, 1)
        t = t.replace("Links search rockler.com. ", "Links search rockler.com and amazon.com. ")
        if "amz-note" not in t: t = re.sub(r"(<table)", lambda m: NOTE + m[1], t, count=1)
    assert "amz-note" in t, f
    open(f, "w", encoding="utf-8", newline="").write(t); done += 1
print("pages updated:", done)
