/* Grain & Kerf segmented turning designer.
 * Shared by the app (Turning tab) and grainandkerf.com/turning/.
 * GKTurn.mount(el, { load: () => state|null, save: state => void, hashAfter: '#turning' })
 * Units: inches. A vessel is a solid base disc plus rings of mitred segments, stacked and turned.
 */
(function (root) {
  'use strict';

  const WOODS = [
    ['maple', 'Hard maple', '#ead7af'], ['walnut', 'Black walnut', '#5b3b27'], ['cherry', 'Black cherry', '#b0643f'],
    ['padauk', 'Padauk', '#c4492c'], ['purpleheart', 'Purpleheart', '#71345c'], ['yellowheart', 'Yellowheart', '#e1b840'],
    ['white-oak', 'White oak', '#cba978'], ['ash', 'White ash', '#e4d1a6'], ['hickory', 'Hickory', '#d3b68e'],
    ['mahogany', 'Mahogany', '#8e4b2f'], ['sapele', 'Sapele', '#9b4f2d'], ['bloodwood', 'Bloodwood', '#8b211d'],
    ['wenge', 'Wenge', '#3c2b21'], ['beech', 'Beech', '#dcb98f'], ['zebrawood', 'Zebrawood', '#c9a46b']];
  const WN = Object.fromEntries(WOODS.map(w => [w[0], w[1]]));
  const WC = Object.fromEntries(WOODS.map(w => [w[0], w[2]]));

  const SHAPES = [
    ['bowl', 'Bowl', { H: 4.5, D: 8, rim: 7.5, foot: 4, belly: 0.75 }],
    ['open', 'Open bowl', { H: 3, D: 10, rim: 10, foot: 4.5, belly: 1 }],
    ['vase', 'Vase', { H: 9, D: 6, rim: 3.5, foot: 3.5, belly: 0.4 }],
    ['hollow', 'Hollow form', { H: 7.5, D: 7.5, rim: 2.75, foot: 3, belly: 0.5 }],
    ['vessel', 'Straight vessel', { H: 6, D: 5, rim: 5, foot: 5, belly: 0.5 }],
    ['platter', 'Platter', { H: 2.25, D: 12, rim: 12, foot: 5.5, belly: 1 }]];

  const DEF = { shape: 'bowl', H: 4.5, D: 8, rim: 7.5, foot: 4, belly: 0.75, ringH: 0.75, segs: 12, wall: 0.3125, kerf: 0.125, offset: true,
    pal: ['maple', 'walnut', 'padauk'], base: 0, cur: 1, preset: 'feature', grid: null, phase: 0 };

  // pattern presets: f(c, r, C, R, n) -> wood index. c = segment, r = ring (0 = bottom ring above the base)
  const PRESETS = [
    ['feature', 'Feature band', (c, r, C, R, n) => (r === Math.floor(R / 2) ? Math.min(2, n - 1) : r % 2)],
    ['bands', 'Alternating rings', (c, r) => r % 2],
    ['checker', 'Checker', (c, r) => (c + r) % 2],
    ['staves', 'Staves', c => c % 2],
    ['spiral', 'Spiral', (c, r, C) => ((c - r + C * 10) % 4 === 0 ? 1 : 0)],
    ['zigzag', 'Zigzag', (c, r) => ((Math.abs((c % 6) - 3) + r) % 4 === 0 ? 1 : 0)],
    ['diamonds', 'Diamonds', (c, r, C, R, n) => { const k = (Math.abs((c % 6) - 3) + Math.abs((r % 6) - 3)); return k === 3 ? 1 : k === 1 && n > 2 ? 2 : 0; }],
    ['rimband', 'Rim and foot bands', (c, r, C, R, n) => (r === R - 1 || r === 0 ? 1 : r === R - 2 && n > 2 ? 2 : 0)],
    ['dots', 'Dots', (c, r) => (c % 3 === 1 && r % 2 === 1 ? 1 : 0)],
    ['solid', 'Blank (paint your own)', () => 0]];

  const CSS = `
.td{--tdi:var(--ink,#1e1915);--tdm:var(--mute,#6b6157);--tdl:var(--line,#e3dcd2);--tdp:var(--panel,#f7f3ed);color:var(--tdi);font-size:16px}
.td *{box-sizing:border-box}.td [hidden]{display:none!important}.td h3{font-size:22px;margin:26px 0 10px}
.td-grid{display:grid;grid-template-columns:minmax(280px,360px) minmax(0,1fr);grid-template-areas:'ctl view' 'ctl res';grid-template-rows:auto 1fr;gap:20px 28px;align-items:start}.td-panel{grid-area:ctl}.td-view{grid-area:view}.td-out{grid-area:res}
.td-panel{background:var(--tdp);border:1px solid var(--tdl);border-radius:14px;padding:18px}
.td-row{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:0 0 12px}
.td label.f{display:flex;flex-direction:column;gap:4px;font-size:14px;color:var(--tdm);margin:0;font-weight:500}
.td label.f input,.td label.f select{font:inherit;font-size:16px;color:var(--tdi);background:var(--bg,#fff);border:1px solid var(--tdl);border-radius:8px;padding:8px 10px;min-height:40px;width:100%}
.td label.ck{display:flex;gap:8px;align-items:center;font-size:15px;margin:0 0 12px;cursor:pointer}.td label.ck input{width:20px;height:20px;accent-color:#2a1d15}
.td-lbl{font-size:14px;color:var(--tdm);margin:4px 0 6px;font-weight:500}.td-lbl span{font-weight:400}
.td-gal{display:grid;grid-template-columns:repeat(auto-fill,minmax(74px,1fr));gap:6px;margin:0 0 12px;padding:2px}
.td-gal button{display:flex;flex-direction:column;align-items:center;gap:3px;padding:5px 3px;border:1px solid var(--tdl);border-radius:10px;background:var(--bg,#fff);color:var(--tdi);font:500 12px/1.15 inherit;font-family:inherit;cursor:pointer;min-height:0}
.td-gal button[aria-pressed=true]{border-color:#2a1d15;box-shadow:0 0 0 2px #2a1d15 inset}
.td-gal svg{width:54px;height:54px;display:block}
.td-sw{display:flex;flex-direction:column;gap:8px;margin:0 0 12px}.td-sw .w{display:flex;align-items:center;gap:8px}
.td-sw button.pick{width:38px;height:38px;border-radius:8px;border:2px solid transparent;cursor:pointer;flex:none;padding:0;min-height:0}
.td-sw button.pick[aria-pressed=true]{border-color:var(--tdi);box-shadow:0 0 0 2px var(--tdp) inset}
.td-sw select{flex:1;font:inherit;font-size:15px;padding:7px 8px;border:1px solid var(--tdl);border-radius:8px;background:var(--bg,#fff);color:var(--tdi);min-height:38px}
.td-sw .x{border:0;background:none;color:var(--tdm);font-size:20px;cursor:pointer;padding:4px 6px;min-height:0}
.td .tools{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 0}
.td .tools button,.td .sm{font:600 14px inherit;font-family:inherit;padding:7px 11px;border-radius:8px;border:1px solid var(--tdl);background:var(--bg,#fff);color:var(--tdi);cursor:pointer;min-height:36px}
.td .pri{background:#2a1d15;color:#f4ead8;border-color:#2a1d15}
.td-views{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:14px}
.td-cv{width:100%;background:#efe7da;border-radius:14px;border:1px solid var(--tdl);display:block;touch-action:none}
.td-cv.side{cursor:grab}.td-cv.flat{cursor:crosshair}
.td .cap{font-size:13px;color:var(--tdm);margin:4px 2px 0}
.td .note{font-size:14px;color:var(--tdm);margin:6px 0 0}
.td-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:10px;margin:14px 0 0}
.td-stats div{background:var(--tdp);border:1px solid var(--tdl);border-radius:10px;padding:10px 12px}.td-stats span{display:block;font-size:13px;color:var(--tdm)}.td-stats b{font-size:18px}
.td table{width:100%;border-collapse:collapse;font-size:15px}.td th,.td td{text-align:left;padding:8px;border-bottom:1px solid var(--tdl);vertical-align:top}.td th{font-size:13px;color:var(--tdm);font-weight:600}.td td.n{text-align:right;white-space:nowrap}
.td .tbl{overflow-x:auto}
.td .chip{display:inline-block;width:14px;height:14px;border-radius:4px;vertical-align:-2px;margin-right:5px;border:1px solid #0002}
.td ol.td-steps{list-style:none;counter-reset:s;padding:0;margin:0}
.td ol.td-steps li{counter-increment:s;position:relative;padding:12px 14px 12px 54px;border:1px solid var(--tdl);border-radius:12px;margin:0 0 10px;background:var(--bg,#fff)}
.td ol.td-steps li::before{content:counter(s);position:absolute;left:14px;top:12px;width:28px;height:28px;border-radius:50%;background:#2a1d15;color:#f4ead8;font-weight:700;display:grid;place-items:center;font-size:14px}
.td ol.td-steps b{display:block;margin-bottom:2px}
.td ol.td-steps label{display:flex;gap:10px;align-items:flex-start;cursor:pointer;margin:0;font-weight:400;color:inherit}
.td ol.td-steps input{width:20px;height:20px;min-height:0;margin:2px 0 0;flex:none;accent-color:#2a1d15}
.td ol.td-steps input:checked~div{opacity:.55;text-decoration:line-through}
.td .how{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px}.td .how figure{margin:0;background:var(--tdp);border:1px solid var(--tdl);border-radius:12px;padding:12px 14px}
.td .how figcaption{font-size:14px;color:var(--tdm);margin:0 0 8px}.td .how figcaption b{color:var(--tdi);font-size:15px}.td .how svg{display:block;max-width:100%;height:auto;margin:0 auto}
.td .warn{border-left:4px solid #e0301e;background:#e0301e14;padding:10px 14px;border-radius:0 8px 8px 0;font-size:15px;margin:12px 0 0}
.td .tipbox{border-left:4px solid #2a1d15;background:var(--tdp);padding:10px 14px;border-radius:0 8px 8px 0;font-size:15px;margin:10px 0 0}
.td .acts{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0 0}
@media(max-width:820px){.td-grid{grid-template-columns:minmax(0,1fr);grid-template-areas:'view' 'ctl' 'res';grid-template-rows:auto}.td-views{grid-template-columns:minmax(0,1fr)}}
@media print{body.td-printing *{visibility:hidden!important}body.td-printing .td-print,body.td-printing .td-print *{visibility:visible!important}body.td-printing .td-grid{display:block}body.td-printing .td-panel{display:none}.td .acts,.td ol.td-steps input{display:none!important}}
`;

  function frac(v) { // nearest 1/16"
    if (!isFinite(v)) return '';
    let n = Math.round(v * 16), whole = Math.floor(n / 16), f = n % 16;
    if (!f) return whole + '"';
    let d = 16; while (f % 2 === 0) { f /= 2; d /= 2; }
    return (whole ? whole + ' ' : '') + f + '/' + d + '"';
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const up16 = v => Math.ceil(v * 16 - 1e-6) / 16;
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const shade = (h, k) => { const c = hex(h); return `rgb(${c.map(v => Math.max(0, Math.min(255, Math.round(v * k)))).join(',')})`; };

  function encode(s) {
    const o = { v: 1, sh: s.shape, H: s.H, D: s.D, r: s.rim, f: s.foot, b: s.belly, h: s.ringH, n: s.segs, w: s.wall, k: s.kerf, o: s.offset ? 1 : 0, p: s.pal, bs: s.base, pr: s.preset, g: s.grid.map(r => r.join('')).join('.') };
    const b = btoa(unescape(encodeURIComponent(JSON.stringify(o))));
    return b.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function decode(t) {
    try {
      const o = JSON.parse(decodeURIComponent(escape(atob(t.replace(/-/g, '+').replace(/_/g, '/')))));
      return { shape: o.sh, H: o.H, D: o.D, rim: o.r, foot: o.f, belly: o.b, ringH: o.h, segs: o.n, wall: o.w, kerf: o.k, offset: !!o.o, pal: o.p, base: o.bs || 0, preset: o.pr, grid: String(o.g || '').split('.').map(r => r.split('').map(Number)) };
    } catch (e) { return null; }
  }

  // outer radius at height z: rises from the foot to the widest point (belly), then eases to the rim
  function radius(s, z) {
    const H = s.H, zb = Math.max(0, Math.min(1, s.belly)) * H, R = s.D / 2, f = s.foot / 2, rim = s.rim / 2;
    if (z <= zb) return zb <= 0 ? R : f + (R - f) * Math.sin(Math.min(1, z / zb) * Math.PI / 2);
    return H - zb <= 0 ? R : R - (R - rim) * (1 - Math.cos(Math.min(1, (z - zb) / (H - zb)) * Math.PI / 2));
  }

  // all the numbers: rings, segment sizes, strips per wood
  function plan(s) {
    const h = s.ringH, R = Math.max(2, Math.round(s.H / h)), H = R * h, n = s.segs, allow = 0.125, tn = Math.tan(Math.PI / n);
    const rs = Object.assign({}, s, { H });
    const rings = [], warn = [];
    const bMax = Math.max(radius(rs, 0), radius(rs, h));
    const base = { d: up16(2 * (bMax + allow)), sp: s.pal[s.base] || s.pal[0] };
    for (let k = 1; k < R; k++) {
      const z0 = k * h, z1 = z0 + h; let ro = 0, ri = 1e9;
      for (let i = 0; i <= 8; i++) { const z = z0 + h * i / 8, r = radius(rs, z); ro = Math.max(ro, r); ri = Math.min(ri, r - s.wall); }
      const Ro = ro + allow, Ri = Math.max(0.25, ri - allow), row = s.grid[k - 1] || [];
      const Lo = 2 * Ro * tn, Li = 2 * Ri * tn, w = up16(Ro - Ri);
      const count = {}; for (let c = 0; c < n; c++) { const sp = s.pal[row[c]] || s.pal[0]; count[sp] = (count[sp] || 0) + 1; }
      rings.push({ k, z0, z1, Ro, Ri, Lo, Li, w, count, dOut: 2 * ro });
    }
    // strips: each wood is milled to ring height + 1/16" (for flattening) at the widest ring it is used in
    const woods = {};
    for (const g of rings) for (const sp in g.count) {
      const W = woods[sp] || (woods[sp] = { sp, w: 0, len: 0, segs: 0 }); W.w = Math.max(W.w, g.w); W.segs += g.count[sp];
      W.len += g.count[sp] * ((g.Lo + g.Li) / 2 + s.kerf); }
    for (const sp in woods) { const W = woods[sp]; W.len = Math.ceil((W.len * 1.15 + 4) / 2) * 2; W.T = up16(h + 0.0625); W.bf = W.len * W.w * W.T / 144; }
    const bw = woods[base.sp] || (woods[base.sp] = { sp: base.sp, w: 0, len: 0, segs: 0, T: up16(h + 0.0625), bf: 0 });
    bw.base = base.d; bw.bf += base.d * base.d * bw.T / 144;
    const small = rings.filter(g => g.Li < 0.4), wide = rings.filter(g => g.w > 3.5), tiny = rings.filter(g => g.Lo < 0.6);
    if (tiny.length) warn.push(`Ring${tiny.length > 1 ? 's' : ''} ${tiny.map(g => g.k).join(', ')}: segments under 5/8" long are hard to cut and clamp safely. Use fewer segments or a bigger diameter.`);
    if (wide.length) warn.push(`Ring${wide.length > 1 ? 's' : ''} ${wide.map(g => g.k).join(', ')} need strips wider than 3 1/2" because the wall flares a lot in one ring. Use a thinner ring height, or glue a narrower ring inside it.`);
    if (small.length) warn.push(`Ring${small.length > 1 ? 's' : ''} ${small.map(g => g.k).join(', ')} close up almost to the centre. Make those a solid disc instead of segments, or open the rim a little.`);
    if (s.rim / 2 - s.wall < 0.6) warn.push('The opening is very small for hollowing. You will need hollowing tools with a bent shaft, or glue the top rings on after hollowing the lower part.');
    return { R, H, h, n, rings, base, woods: Object.values(woods), warn, ang: 180 / n };
  }

  function mount(el, opt) {
    opt = opt || {};
    if (!document.getElementById('td-css')) { const st = document.createElement('style'); st.id = 'td-css'; st.textContent = CSS; document.head.appendChild(st); }
    let s = Object.assign({}, DEF, (opt.load && opt.load()) || {}), shared = false;
    const hm = /[#&]turn=([A-Za-z0-9_-]+)/.exec(location.hash);
    if (hm) { const d = decode(hm[1]); if (d) { s = Object.assign({}, DEF, d); shared = true; } try { history.replaceState(null, '', location.pathname + location.search + (opt.hashAfter || '')); } catch (e) {} }
    s.pal = (s.pal || DEF.pal).filter(id => WN[id]).slice(0, 4); if (s.pal.length < 2) s.pal = DEF.pal.slice();
    const nRings = () => Math.max(1, Math.round(s.H / s.ringH) - 1);
    function sizeGrid() { const g = s.grid || [], R = nRings();
      s.grid = Array.from({ length: R }, (_, r) => Array.from({ length: s.segs }, (_, c) => { const v = (g[r] || [])[c]; return v != null && v < s.pal.length ? v : 0; })); }
    function applyPreset(id) { const p = PRESETS.find(x => x[0] === id) || PRESETS[0], R = nRings(); s.preset = p[0];
      s.grid = Array.from({ length: R }, (_, r) => Array.from({ length: s.segs }, (_, c) => Math.min(s.pal.length - 1, p[2](c, r, s.segs, R, s.pal.length)))); }
    if (!s.grid) applyPreset(s.preset); else sizeGrid();
    const save = () => { try { const o = JSON.parse(JSON.stringify(s)); delete o.phase; opt.save && opt.save(o); } catch (e) {} };

    el.classList.add('td');
    el.innerHTML = `<div class="td-grid">
      <div class="td-panel">
        <div class="td-lbl">Shape</div>
        <div class="td-gal" data-g="shape" role="group" aria-label="Shape"></div>
        <div class="td-row"><label class="f">Height (in)<input type="number" data-k="H" min="1.5" max="16" step="0.25"></label><label class="f">Widest diameter (in)<input type="number" data-k="D" min="2" max="16" step="0.25"></label></div>
        <div class="td-row"><label class="f">Rim diameter (in)<input type="number" data-k="rim" min="1" max="16" step="0.25"></label><label class="f">Foot diameter (in)<input type="number" data-k="foot" min="1" max="12" step="0.25"></label></div>
        <div class="td-row"><label class="f">Widest point (% of height)<input type="number" data-k="bellyP" min="0" max="100" step="5"></label><label class="f">Wall when turned (in)<input type="number" data-k="wall" min="0.1875" max="0.75" step="0.0625"></label></div>
        <div class="td-row"><label class="f">Ring height (in)<input type="number" data-k="ringH" min="0.25" max="1.5" step="0.125"></label><label class="f">Segments per ring<select data-k="segs">${[6, 8, 10, 12, 14, 16, 18, 20, 24].map(v => `<option>${v}</option>`).join('')}</select></label></div>
        <label class="ck"><input type="checkbox" data-k="offset"> Offset each ring by half a segment (brick joints)</label>
        <div class="td-lbl">Pattern <span>(tap one to start from it)</span></div>
        <div class="td-gal" data-g="pat" role="group" aria-label="Patterns"></div>
        <div class="td-lbl">Woods <span>(tap one, then tap segments on the flat pattern to paint)</span></div>
        <div class="td-sw"></div>
        <button type="button" class="sm" data-act="addwood">+ Add a wood</button>
        <div class="td-row" style="margin-top:12px"><label class="f">Base disc wood<select data-k="base"></select></label><label class="f">Saw kerf (in)<input type="number" data-k="kerf" min="0.0625" max="0.25" step="0.03125"></label></div>
        <div class="tools"><button type="button" data-act="fill">Fill with selected</button><button type="button" data-act="flip">Flip pattern upside down</button><button type="button" data-act="shift">Twist rings</button></div>
      </div>
      <div class="td-view td-print">
        <div class="td-views"><div><canvas class="td-cv side" aria-label="Preview of the turned piece. Drag sideways to spin it."></canvas><p class="cap">Drag to spin it</p></div>
          <div><canvas class="td-cv flat" aria-label="Flat pattern: each row is a ring, each square is a segment. Tap or drag to paint."></canvas><p class="cap">Flat pattern: rim at the top, base at the bottom. Tap or drag to paint.</p></div></div>
        <div class="td-hint"></div>
        <div class="td-stats"></div>
      </div>
      <div class="td-out td-print">
        <div class="td-res"></div>
        <div class="acts"><button type="button" class="sm pri" data-act="print">Print the plan</button><button type="button" class="sm" data-act="copy">Copy cut list &amp; steps</button><button type="button" class="sm" data-act="share">🔗 Share this design</button></div>
        <div class="td-share" hidden></div>
      </div></div>`;
    const $ = q => el.querySelector(q), $$ = q => [...el.querySelectorAll(q)];
    const cvS = $('.td-cv.side'), cxS = cvS.getContext('2d'), cvF = $('.td-cv.flat'), cxF = cvF.getContext('2d');

    function shapeIcon(v) {
      const t = Object.assign({}, s, v), W = 54, sc = 46 / Math.max(t.H, t.D), pts = [];
      for (let i = 0; i <= 20; i++) { const z = t.H * i / 20; pts.push([radius(t, z) * sc, z * sc]); }
      const L = pts.map(p => `${(W / 2 - p[0]).toFixed(1)},${(50 - p[1]).toFixed(1)}`), Rr = pts.slice().reverse().map(p => `${(W / 2 + p[0]).toFixed(1)},${(50 - p[1]).toFixed(1)}`);
      return `<svg viewBox="0 0 ${W} 54" aria-hidden="true"><polygon points="${L.concat(Rr).join(' ')}" fill="#b98d5e" stroke="#5b3b27" stroke-width="1"/></svg>`;
    }
    function patIcon(p) {
      const R = 6, C = 12, cw = 54 / C, ch = 54 / R, n = s.pal.length; let o = '';
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const v = Math.min(n - 1, p[2](c, r, C, R, n)), x = (c + (s.offset && r % 2 ? 0.5 : 0)) % C;
        o += `<rect x="${(x * cw).toFixed(2)}" y="${((R - 1 - r) * ch).toFixed(2)}" width="${(cw + .3).toFixed(2)}" height="${(ch + .3).toFixed(2)}" fill="${WC[s.pal[v]]}"/>`; }
      return `<svg viewBox="0 0 54 54" aria-hidden="true">${o}</svg>`;
    }
    function controls() {
      $('[data-g=shape]').innerHTML = SHAPES.map(x => `<button type="button" data-shape="${x[0]}" aria-pressed="${x[0] === s.shape}">${shapeIcon(x[2])}<span>${esc(x[1])}</span></button>`).join('')
        + (s.shape === 'custom' ? `<button type="button" aria-pressed="true">${shapeIcon({})}<span>Your shape</span></button>` : '');
      $('[data-g=pat]').innerHTML = PRESETS.filter(p => p[0] !== 'solid').map(p => `<button type="button" data-preset="${p[0]}" aria-pressed="${p[0] === s.preset}">${patIcon(p)}<span>${esc(p[1])}</span></button>`).join('')
        + (s.preset === 'custom' ? `<button type="button" aria-pressed="true" data-preset="custom"><svg viewBox="0 0 54 54"><rect width="54" height="54" fill="${WC[s.pal[s.cur]]}"/><text x="27" y="34" font-size="20" text-anchor="middle" fill="#fff">✎</text></svg><span>Your design</span></button>` : '');
      const vals = { H: s.H, D: s.D, rim: s.rim, foot: s.foot, bellyP: Math.round(s.belly * 100), wall: s.wall, ringH: s.ringH, kerf: s.kerf };
      for (const k in vals) { const i = $(`[data-k=${k}]`); if (i && document.activeElement !== i) i.value = vals[k]; }
      $('[data-k=segs]').value = s.segs; $('[data-k=offset]').checked = !!s.offset;
      $('.td-sw').innerHTML = s.pal.map((id, i) => `<div class="w"><button type="button" class="pick" data-pick="${i}" aria-pressed="${s.cur === i}" style="background:${WC[id]}" aria-label="Paint with ${esc(WN[id])}"></button>
        <select data-wood="${i}" aria-label="Wood ${i + 1}">${WOODS.map(w => `<option value="${w[0]}"${w[0] === id ? ' selected' : ''}>${esc(w[1])}</option>`).join('')}</select>${s.pal.length > 2 ? `<button type="button" class="x" data-del="${i}" aria-label="Remove ${esc(WN[id])}">×</button>` : ''}</div>`).join('');
      $('[data-act=addwood]').hidden = s.pal.length >= 4;
      $('[data-k=base]').innerHTML = s.pal.map((id, i) => `<option value="${i}"${i === s.base ? ' selected' : ''}>${esc(WN[id])}</option>`).join('');
    }

    // ---- side preview: the turned piece seen from slightly above, built from its segments
    function drawSide() {
      const P = plan(s), H = P.H, h = P.h, n = s.segs, R = P.R, rs = Object.assign({}, s, { H });
      const W = cvS.clientWidth || 420, dpr = window.devicePixelRatio || 1, el2 = 0.38, ce = Math.cos(el2), se = Math.sin(el2);
      const Rmax = Math.max(...Array.from({ length: 41 }, (_, i) => radius(rs, H * i / 40)));
      const sc = Math.min((W - 40) / (2 * Rmax), 340 / (H * ce + 2 * Rmax * se)), Hc = Math.round((H * ce + 2 * Rmax * se) * sc + 46);
      cvS.width = W * dpr; cvS.height = Hc * dpr; cvS.style.height = Hc + 'px'; cxS.setTransform(dpr, 0, 0, dpr, 0, 0); cxS.clearRect(0, 0, W, Hc);
      const ox = W / 2, oy = Hc - 22 - Rmax * se * sc;
      const pj = (r, a, z) => [ox + r * Math.sin(a) * sc, oy - (z * ce - r * Math.cos(a) * se) * sc];
      const colOf = (k, c) => k === 0 ? s.pal[s.base] || s.pal[0] : s.pal[(s.grid[k - 1] || [])[c]] || s.pal[0];
      const segA = (k, c) => ((c + (s.offset && k % 2 ? 0.5 : 0)) / n) * 2 * Math.PI + s.phase;
      const quad = (p, fill) => { cxS.beginPath(); cxS.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) cxS.lineTo(p[i][0], p[i][1]); cxS.closePath(); cxS.fillStyle = fill; cxS.fill(); cxS.strokeStyle = fill; cxS.lineWidth = 0.7; cxS.stroke(); };
      const SUB = 4, inner = z => Math.max(0.05, radius(rs, z) - s.wall);
      // shadow
      cxS.fillStyle = '#00000018'; cxS.beginPath(); cxS.ellipse(ox + 6, oy + 4, radius(rs, 0) * sc * 1.05, radius(rs, 0) * sc * se * 1.05 + 3, 0, 0, 7); cxS.fill();
      // inside: floor and the back half of the inner wall, seen through the opening
      const fl = h; cxS.save();
      const rimR = inner(H);
      cxS.beginPath(); for (let i = 0; i <= 64; i++) { const a = i / 64 * 2 * Math.PI, q = pj(rimR, a, H); i ? cxS.lineTo(q[0], q[1]) : cxS.moveTo(q[0], q[1]); } cxS.clip();
      for (let k = R - 1; k >= 1; k--) for (let c = 0; c < n; c++) for (let j = 0; j < SUB; j++) {
        const a0 = segA(k, c) + (j / SUB) * 2 * Math.PI / n, a1 = segA(k, c) + ((j + 1) / SUB) * 2 * Math.PI / n, am = (a0 + a1) / 2; if (Math.cos(am) > 0.05) continue;
        const z0 = Math.max(fl, k * h), z1 = (k + 1) * h; if (z1 <= z0) continue;
        quad([pj(inner(z0), a0, z0), pj(inner(z0), a1, z0), pj(inner(z1), a1, z1), pj(inner(z1), a0, z1)], shade(WC[colOf(k, c)], 0.5 + 0.18 * Math.sin(am + 0.8)));
      }
      cxS.beginPath(); for (let i = 0; i <= 48; i++) { const a = i / 48 * 2 * Math.PI, q = pj(inner(fl), a, fl); i ? cxS.lineTo(q[0], q[1]) : cxS.moveTo(q[0], q[1]); } cxS.fillStyle = shade(WC[colOf(0, 0)], 0.62); cxS.fill();
      cxS.restore();
      // outside: the front half of every ring, base first
      for (let k = 0; k < R; k++) { const z0 = k * h, z1 = (k + 1) * h, segN = k === 0 ? 1 : n;
        for (let c = 0; c < segN; c++) { const A0 = k === 0 ? 0 : segA(k, c), span = k === 0 ? 2 * Math.PI : 2 * Math.PI / n, sub = k === 0 ? 48 : SUB;
          for (let j = 0; j < sub; j++) { const a0 = A0 + span * j / sub, a1 = A0 + span * (j + 1) / sub, am = (a0 + a1) / 2; if (Math.cos(am) < -0.05) continue;
            const lit = 0.62 + 0.38 * Math.max(0, Math.cos(am) * 0.7 - Math.sin(am) * 0.45);
            quad([pj(radius(rs, z0), a0, z0), pj(radius(rs, z0), a1, z0), pj(radius(rs, z1), a1, z1), pj(radius(rs, z1), a0, z1)], shade(WC[colOf(k, c)], lit)); }
          if (k > 0 && Math.cos(A0) > 0) { cxS.strokeStyle = 'rgba(0,0,0,.28)'; cxS.lineWidth = 0.8; cxS.beginPath(); const p0 = pj(radius(rs, z0), A0, z0), p1 = pj(radius(rs, z1), A0, z1); cxS.moveTo(p0[0], p0[1]); cxS.lineTo(p1[0], p1[1]); cxS.stroke(); } }
        cxS.strokeStyle = 'rgba(0,0,0,.22)'; cxS.lineWidth = 0.8; cxS.beginPath();
        for (let i = 0; i <= 32; i++) { const a = -Math.PI / 2 + i / 32 * Math.PI, q = pj(radius(rs, z1), a, z1); i ? cxS.lineTo(q[0], q[1]) : cxS.moveTo(q[0], q[1]); } if (k < R - 1) cxS.stroke(); }
      // rim: the top of the wall
      for (let c = 0; c < n; c++) for (let j = 0; j < SUB; j++) { const k = R - 1, a0 = segA(k, c) + (j / SUB) * 2 * Math.PI / n, a1 = segA(k, c) + ((j + 1) / SUB) * 2 * Math.PI / n;
        quad([pj(radius(rs, H), a0, H), pj(radius(rs, H), a1, H), pj(inner(H), a1, H), pj(inner(H), a0, H)], shade(WC[colOf(k, c)], 1.05)); }
      cxS.fillStyle = '#6b6157'; cxS.font = '13px system-ui, sans-serif'; cxS.textAlign = 'center';
      cxS.fillText(`${frac(H)} tall · ${frac(2 * Rmax)} across`, W / 2, Hc - 6);
    }

    // ---- flat pattern editor: rows are rings (rim at top), squares are segments
    let geo = null;
    function drawFlat() {
      const n = s.segs, R = s.grid.length, W = cvF.clientWidth || 360, dpr = window.devicePixelRatio || 1;
      const cw = Math.min(30, (W - 70) / (n + 0.5)), ch = Math.max(14, Math.min(28, cw * s.ringH / 0.75)), Hc = Math.round((R + 1) * ch + 34);
      cvF.width = W * dpr; cvF.height = Hc * dpr; cvF.style.height = Hc + 'px'; cxF.setTransform(dpr, 0, 0, dpr, 0, 0); cxF.clearRect(0, 0, W, Hc);
      const ox = 50 + (W - 60 - (n + 0.5) * cw) / 2, oy = 12; geo = { ox, oy, cw, ch, n, R };
      cxF.font = '11px system-ui, sans-serif'; cxF.textAlign = 'right'; cxF.textBaseline = 'middle';
      for (let r = 0; r < R; r++) { const y = oy + (R - 1 - r) * ch, sh = s.offset && (r + 1) % 2 ? cw / 2 : 0;
        cxF.fillStyle = '#6b6157'; cxF.fillText(r === R - 1 ? 'Rim' : 'Ring ' + (r + 1), ox - 6, y + ch / 2);
        for (let c = 0; c < n; c++) { const x = ox + sh + c * cw; cxF.fillStyle = WC[s.pal[s.grid[r][c]] || s.pal[0]]; cxF.fillRect(x, y, cw - 1, ch - 1); } }
      const yb = oy + R * ch; cxF.fillStyle = '#6b6157'; cxF.fillText('Base', ox - 6, yb + ch / 2);
      cxF.fillStyle = WC[s.pal[s.base] || s.pal[0]]; cxF.fillRect(ox, yb, n * cw + (s.offset ? cw / 2 : 0) - 1, ch - 1);
      cxF.textAlign = 'center'; cxF.fillStyle = '#6b6157'; cxF.fillText(`${n} segments around · ${R} rings + base`, W / 2, Hc - 10);
    }
    function cellAt(e) { if (!geo) return null; const b = cvF.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
      const rr = Math.floor((y - geo.oy) / geo.ch); if (rr < 0 || rr > geo.R) return null; if (rr === geo.R) return { base: true };
      const r = geo.R - 1 - rr, sh = s.offset && (r + 1) % 2 ? geo.cw / 2 : 0, c = Math.floor((x - geo.ox - sh) / geo.cw); return c >= 0 && c < geo.n ? { r, c } : null; }

    function results() {
      const P = plan(s), n = s.segs, ang = P.ang;
      const nm = id => WN[id] || id, chip = id => `<span class="chip" style="background:${WC[id]}"></span>`;
      const segsTotal = P.rings.length * n;
      $('.td-stats').innerHTML = `<div><span>Finished size</span><b>${frac(P.H)} × ${frac(Math.max(...P.rings.map(g => g.dOut), s.foot))}</b></div><div><span>Rings</span><b>${P.rings.length} + base</b></div><div><span>Segments</span><b>${segsTotal}</b></div><div><span>Saw angle</span><b>${ang % 1 ? ang.toFixed(2) : ang}°</b></div><div><span>Wood</span><b>${P.woods.reduce((a, w) => a + w.bf, 0).toFixed(1)} bd ft</b></div>`;
      const ringRows = P.rings.slice().reverse().map(g => `<tr><td>${g.k === P.rings.length ? 'Rim (' + g.k + ')' : g.k}</td><td>${Object.entries(g.count).map(([sp, c]) => `${chip(sp)}${c} ${esc(nm(sp))}`).join('<br>')}</td><td class="n">${frac(g.Lo)}</td><td class="n">${frac(g.Li)}</td><td class="n">${frac(g.w)}</td><td class="n">${frac(2 * g.Ro)}</td></tr>`).join('');
      const tbl = `<div class="tbl"><table><thead><tr><th>Ring</th><th>Segments</th><th class="n">Long side</th><th class="n">Short side</th><th class="n">Strip width</th><th class="n">Ring across</th></tr></thead><tbody>${ringRows}
        <tr><td>Base</td><td>${chip(P.base.sp)}Solid disc, ${esc(nm(P.base.sp))}</td><td class="n" colspan="3">${frac(P.base.d)} square, ${frac(up16(s.ringH + 0.0625))} thick</td><td class="n">${frac(P.base.d)}</td></tr></tbody></table></div>`;
      const shop = `<div class="tbl"><table><thead><tr><th>Wood</th><th class="n">Mill strips to</th><th class="n">Total strip length</th><th class="n">Segments</th><th class="n">Board feet</th></tr></thead><tbody>${P.woods.map(w => `<tr><td>${chip(w.sp)}${esc(nm(w.sp))}${w.base ? ` <span class="note">(+ base ${frac(w.base)} square)</span>` : ''}</td><td class="n">${w.w ? frac(w.T) + ' × ' + frac(w.w) : '–'}</td><td class="n">${w.len ? w.len + '"' : '–'}</td><td class="n">${w.segs}</td><td class="n">${w.bf.toFixed(2)}</td></tr>`).join('')}</tbody></table></div>
        <p class="note">Strip lengths include 15% spare and the saw kerf. Buy a little extra of each: a test ring always eats a few segments.</p>`;
      const ex = P.rings.reduce((a, g) => (g.w > a.w ? g : a), P.rings[0]);
      const S = [
        ['Mill the strips', `Plane every strip to exactly ${frac(up16(s.ringH + 0.0625))} thick and rip it to the widths in the table. The extra 1/16" is for flattening each ring. Consistent thickness matters more than anything else.`],
        ['Set the saw to ' + (ang % 1 ? ang.toFixed(2) : ang) + '°', `Each segment end is cut ${ang % 1 ? ang.toFixed(2) : ang}° off square (180 ÷ ${n}). Use a segment sled or a miter saw with a stop block. Cut two test segments, then a full test ring of ${n}, and adjust until it closes with no gap. Small errors multiply by ${2 * n}.`],
        ['Cut the segments', `For each ring, set the stop to that ring's long side and cut, flipping the strip over between cuts so the trapezoids nest. Cut the colours each ring needs and keep every ring in its own labelled bag.`],
        ['Glue each ring', `Lay out each ring in pattern order using the flat pattern. Glue it as two half rings, sand the joining faces flat on a sanding board so the halves meet perfectly, then glue the halves together with a band clamp or hose clamp.`],
        ['Flatten the rings', `Flatten both faces of every ring on a disc sander, a sanding board or on the lathe, until it sits dead flat with no light under a straightedge. Flat rings give invisible glue lines.`],
        ['Glue the base', `Cut the ${esc(nm(P.base.sp))} base disc round on the bandsaw and glue it to a waste block screwed to a faceplate. True its face on the lathe.`],
        ['Stack the rings', `Glue on one ring at a time, bottom to top, centred on the one below${s.offset ? ' and turned half a segment so the joints are staggered like bricks' : ' with the joints lined up, so the segments form straight staves'}. Use the tailstock or a press to clamp, and let each joint set before the next.`],
        ['Turn it', `Turn the outside to shape first, then hollow it to an even ${frac(s.wall)} wall, checking with calipers. Light cuts, a sharp gouge and a moderate speed: a segmented piece has a lot of end grain.`],
        ['Finish', `Sand through the grits with the lathe slowed down, part it off the waste block, and finish it. A food-safe oil suits a bowl that will be used.`]];
      const steps = `<ol class="td-steps">${S.map((x, i) => `<li><label><input type="checkbox" data-step="${i}"><div><b>${esc(x[0])}</b>${x[1]}</div></label></li>`).join('')}</ol>`;
      const sc = Math.min(120 / Math.max(ex.Lo, 0.5), 90 / Math.max(ex.w, 0.25));
      const Lo = ex.Lo * sc, Li = ex.Li * sc, Wd = ex.w * sc, off = (Lo - Li) / 2, VW = 230, x0 = (VW - Lo) / 2, a2 = ang % 1 ? ang.toFixed(2) : ang;
      const seg = `<svg viewBox="0 0 ${VW} ${Wd + 50}" width="${VW}"><g transform="translate(${x0},22)"><polygon points="0,0 ${Lo},0 ${Lo - off},${Wd} ${off},${Wd}" fill="${WC[s.pal[1]]}" stroke="#2a1d15" stroke-width="1"/>
        <line x1="0" y1="0" x2="0" y2="${Wd}" stroke="#6b6157" stroke-dasharray="3 3"/><path d="M0,${Math.min(Wd, 26)} A${Math.min(Wd, 26)},${Math.min(Wd, 26)} 0 0 0 ${off * Math.min(Wd, 26) / Wd},${Math.min(Wd, 26) * Wd / Math.hypot(off, Wd)}" fill="none" stroke="#e0301e" stroke-width="1.2"/></g>
        <text x="${VW / 2}" y="14" font-size="12" text-anchor="middle" fill="#2a1d15">long side ${frac(ex.Lo)}</text><text x="${VW / 2}" y="${Wd + 40}" font-size="12" text-anchor="middle" fill="#2a1d15">short side ${frac(ex.Li)} · width ${frac(ex.w)}</text>
        <text x="${x0 - 6}" y="${22 + Wd / 2 + 4}" font-size="13" font-weight="700" text-anchor="end" fill="#e0301e">${a2}°</text></svg>`;
      let ring = ''; const rr = 70, ri = rr * ex.Ri / ex.Ro, row = s.grid[ex.k - 1] || [];
      for (let c = 0; c < n; c++) { const a0 = c / n * 2 * Math.PI, a1 = (c + 1) / n * 2 * Math.PI, A = rr / Math.cos(Math.PI / n), Bi = ri / Math.cos(Math.PI / n);
        const p = [[A * Math.cos(a0), A * Math.sin(a0)], [A * Math.cos(a1), A * Math.sin(a1)], [Bi * Math.cos(a1), Bi * Math.sin(a1)], [Bi * Math.cos(a0), Bi * Math.sin(a0)]];
        ring += `<polygon points="${p.map(q => q.map(v => v.toFixed(1)).join(',')).join(' ')}" fill="${WC[s.pal[row[c]] || s.pal[0]]}" stroke="#2a1d15" stroke-width=".8"/>`; }
      ring += `<circle r="${rr}" fill="none" stroke="#e0301e" stroke-width="1.2" stroke-dasharray="4 3"/>`;
      const strip = (() => { const k = 280 / (5 * (ex.Lo + ex.Li) / 2 + 5 * s.kerf), L = ex.Lo * k, l = ex.Li * k, w = ex.w * k, o = (L - l) / 2; let x = 0, o2 = '';
        for (let i = 0; i < 5; i++) { const up = i % 2 === 0, pts = up ? [[x, 0], [x + L, 0], [x + L - o, w], [x + o, w]] : [[x + o, 0], [x + L - o, 0], [x + L, w], [x, w]];
          o2 += `<polygon points="${pts.map(q => q.join(',')).join(' ')}" fill="${WC[s.pal[1]]}" stroke="#2a1d15" stroke-width=".8"/>`; x += (L + l) / 2 + s.kerf * k; }
        return `<svg viewBox="-4 -4 ${x + 8} ${w + 8}" width="${Math.min(300, x + 8)}"><rect x="-2" y="0" width="${x + 4}" height="${w}" fill="none" stroke="#6b6157" stroke-dasharray="3 3"/>${o2}</svg>`; })();
      const how = `<h3>How to make it</h3><div class="how">
        <figure><figcaption><b>One segment from ring ${ex.k}</b> (the widest strip). Both ends cut at ${ang % 1 ? ang.toFixed(2) : ang}°. Every ring uses the same angle, only the lengths change.</figcaption>${seg}</figure>
        <figure><figcaption><b>Ring ${ex.k} glued up.</b> ${n} segments. The red line is the finished outside after turning.</figcaption><svg viewBox="-84 -84 168 168" width="170">${ring}</svg></figure>
        <figure><figcaption><b>Cutting a strip.</b> Flip the strip over after every cut so the segments nest with no waste between them.</figcaption>${strip}</figure></div>`;
      $('.td-res').innerHTML = (P.warn.length ? `<div class="warn">${P.warn.map(esc).join('<br>')}</div>` : '') + how + `<h3>Cut list by ring</h3>${tbl}<h3>Wood to buy</h3>${shop}<h3>Step by step</h3>${steps}`;
      return { P, S };
    }

    function render(all) { if (all) controls(); drawSide(); drawFlat(); results(); save();
      $('.td-hint').innerHTML = s.tip !== false ? '<p class="tipbox"><b>Design your own:</b> pick a shape, then a wood on the left, and tap segments on the flat pattern to paint them. The cut list, the saw angle and the steps update as you go.</p>' : ''; }

    el.addEventListener('click', e => {
      const t = e.target.closest('button'); if (!t || !el.contains(t)) return;
      if (t.dataset.shape) { const x = SHAPES.find(v => v[0] === t.dataset.shape); Object.assign(s, x[2]); s.shape = x[0]; if (s.preset !== 'custom') applyPreset(s.preset); else sizeGrid(); return render(true); }
      if (t.dataset.preset && t.dataset.preset !== 'custom') { applyPreset(t.dataset.preset); return render(true); }
      if (t.dataset.pick != null) { s.cur = +t.dataset.pick; return controls(); }
      if (t.dataset.del != null) { const i = +t.dataset.del; s.pal.splice(i, 1); s.grid = s.grid.map(r => r.map(v => (v === i ? 0 : v > i ? v - 1 : v))); if (s.base >= s.pal.length) s.base = 0; s.cur = Math.min(s.cur, s.pal.length - 1); return render(true); }
      const a = t.dataset.act; if (!a) return;
      if (a === 'addwood') { const nx = WOODS.find(w => !s.pal.includes(w[0])); if (nx && s.pal.length < 4) { s.pal.push(nx[0]); s.cur = s.pal.length - 1; } return render(true); }
      if (a === 'fill') { s.grid = s.grid.map(r => r.map(() => s.cur)); s.preset = 'custom'; return render(true); }
      if (a === 'flip') { s.grid.reverse(); s.preset = 'custom'; return render(true); }
      if (a === 'shift') { s.grid = s.grid.map((r, i) => r.map((_, c) => r[(c + i) % r.length])); s.preset = 'custom'; return render(true); }
      if (a === 'print') { document.body.classList.add('td-printing'); const off = () => { document.body.classList.remove('td-printing'); removeEventListener('afterprint', off); }; addEventListener('afterprint', off); setTimeout(() => { try { window.print(); } catch (x) {} setTimeout(off, 1500); }, 50); return; }
      if (a === 'copy') { const { P, S } = results(); const txt = [`Segmented ${(SHAPES.find(x => x[0] === s.shape) || ['', 'piece'])[1].toLowerCase()}: ${frac(P.H)} tall, ${P.rings.length} rings of ${s.segs} segments, saw angle ${P.ang % 1 ? P.ang.toFixed(2) : P.ang}°`, '',
          'CUT LIST (ring: segments, long side, short side, strip width)', ...P.rings.slice().reverse().map(g => `Ring ${g.k}: ${Object.entries(g.count).map(([sp, c]) => c + ' ' + WN[sp]).join(', ')}; ${frac(g.Lo)}, ${frac(g.Li)}, ${frac(g.w)}`),
          `Base: ${WN[P.base.sp]} disc, ${frac(P.base.d)} square`, '', 'WOOD', ...P.woods.map(w => `${WN[w.sp]}: ${w.w ? frac(w.T) + ' x ' + frac(w.w) + ', ' + w.len + '" of strip' : ''}${w.base ? ' + base ' + frac(w.base) + ' square' : ''}`), '',
          'STEPS', ...S.map((x, i) => `${i + 1}. ${x[0]}: ${x[1]}`)].join('\n');
        try { navigator.clipboard.writeText(txt); t.textContent = 'Copied ✓'; setTimeout(() => { t.innerHTML = 'Copy cut list &amp; steps'; }, 1800); } catch (x) {} return; }
      if (a === 'share') { const base = opt.shareBase || (location.origin + location.pathname), u = base + '#turn=' + encode(s), box = $('.td-share');
        box.hidden = false; box.innerHTML = `<p class="note" style="margin:10px 0 4px">Anyone with this link sees your exact shape, woods and pattern, with the cut list and steps:</p><input readonly value="${esc(u)}" style="width:100%;font:inherit;font-size:14px;padding:8px;border:1px solid var(--tdl);border-radius:8px">`;
        const i = box.querySelector('input'); i.select(); try { navigator.clipboard.writeText(u); } catch (x) {} return; }
    });
    el.addEventListener('change', e => {
      const t = e.target;
      if (t.dataset.wood != null) { s.pal[+t.dataset.wood] = t.value; return render(true); }
      if (t.dataset.k === 'segs') { s.segs = +t.value; if (s.preset !== 'custom') applyPreset(s.preset); else sizeGrid(); return render(true); }
      if (t.dataset.k === 'offset') { s.offset = t.checked; return render(true); }
      if (t.dataset.k === 'base') { s.base = +t.value; return render(false); }
    });
    el.addEventListener('input', e => {
      const t = e.target, k = t.dataset.k; if (!k || ['segs', 'offset', 'base'].includes(k)) return;
      if (t.value === '' || !isFinite(+t.value)) return;
      const lim = { H: [1.5, 16], D: [2, 16], rim: [1, 16], foot: [1, 12], bellyP: [0, 100], wall: [0.1875, 0.75], ringH: [0.25, 1.5], kerf: [0.0625, 0.25] }[k];
      const v = Math.min(lim[1], Math.max(lim[0], +t.value));
      if (k === 'bellyP') s.belly = v / 100; else s[k] = v;
      if (['H', 'D', 'rim', 'foot', 'bellyP'].includes(k) && s.shape !== 'custom') { s.shape = 'custom'; }
      if (k === 'H' || k === 'ringH') { if (s.preset !== 'custom') applyPreset(s.preset); else sizeGrid(); }
      render(k === 'H' || k === 'ringH' || s.shape === 'custom');
    });
    let painting = false;
    const paint = e => { const k = cellAt(e); if (!k) return; if (k.base) { if (e.type === 'pointerdown') { s.base = s.cur; render(true); } return; }
      if (s.grid[k.r][k.c] === s.cur) return; s.grid[k.r][k.c] = s.cur; if (s.preset !== 'custom') { s.preset = 'custom'; controls(); } s.tip = false; drawFlat(); drawSide(); results(); };
    cvF.addEventListener('pointerdown', e => { painting = true; try { cvF.setPointerCapture(e.pointerId); } catch (x) {} paint(e); });
    cvF.addEventListener('pointermove', e => { if (painting) paint(e); });
    const stop = () => { if (painting) { painting = false; save(); } };
    cvF.addEventListener('pointerup', stop); cvF.addEventListener('pointercancel', stop);
    let spin = null;
    cvS.addEventListener('pointerdown', e => { spin = e.clientX; try { cvS.setPointerCapture(e.pointerId); } catch (x) {} cvS.style.cursor = 'grabbing'; });
    cvS.addEventListener('pointermove', e => { if (spin == null) return; s.phase += (e.clientX - spin) * 0.012; spin = e.clientX; drawSide(); });
    const sEnd = () => { spin = null; cvS.style.cursor = ''; }; cvS.addEventListener('pointerup', sEnd); cvS.addEventListener('pointercancel', sEnd);
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (el.offsetParent) { drawSide(); drawFlat(); } }, 120); });
    if (shared) s.tip = false;
    render(true);
    if (shared) $('.td-hint').innerHTML = '<p class="tipbox"><b>Shared design.</b> Someone sent you this piece. Change anything you like: it saves as your own copy.</p>';
    return { redraw: () => { drawSide(); drawFlat(); } };
  }

  root.GKTurn = { mount, plan, radius, encode, decode, WOODS, SHAPES, PRESETS };
})(typeof globalThis !== 'undefined' ? globalThis : this);
