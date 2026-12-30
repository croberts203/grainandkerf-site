#!/usr/bin/env python3
"""Links plan pages to the shop calculators, in the note under the cut list. Plans in 2x or 4x store
lumber link to /lumber-sizes/; plans that buy hardwood by the board foot link to /board-foot-calculator/.
Safe to run again: run it after adding plan pages. Usage: python3 scripts/add_calc_links.py"""
import glob, os, re
NOTE = "Length runs along the grain.</p>"
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
n = {"sizes": 0, "feet": 0}
for f in sorted(glob.glob(root + "/plans/*/index.html")):
    s = open(f, encoding="utf-8", newline="").read()
    if NOTE not in s or 'href="/lumber-sizes/' in s or 'href="/board-foot-calculator/' in s: continue
    m = re.search(r"<td>((?:1|2|4|6)×(?:2|4|6|8|10|12))</td>", s)
    feet = [float(x) for x in re.findall(r"<span>([\d.]+) bd ft (?!Baltic)", s)]
    if m:
        k, add = "sizes", f'Store lumber is smaller than its name: <a href="/lumber-sizes/?s={m[1].replace("×", "x")}">see what a {m[1]} really measures</a>.'
    elif sum(feet) >= 1:
        k, add = "feet", 'Buying rough hardwood? <a href="/board-foot-calculator/">Total up the board feet</a>.'
    else: continue
    assert s.count(NOTE) == 1, f
    open(f, "w", encoding="utf-8", newline="").write(s.replace(NOTE, NOTE[:-4] + " " + add + "</p>")); n[k] += 1
print("plans linked:", n)
