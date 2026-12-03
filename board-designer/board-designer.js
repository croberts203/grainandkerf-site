/* Grain & Kerf cutting board designer.
 * Shared by the app (Board designer tab) and grainandkerf.com/board-designer/.
 * GKBoard.mount(el, { load: () => state|null, save: state => void, planLink: id => url })
 * Units: inches.
 */
(function (root) {
  'use strict';

  const WOODS = [
    ['maple', 'Hard maple', '#ead7af'], ['walnut', 'Black walnut', '#5b3b27'], ['cherry', 'Black cherry', '#b0643f'],
    ['padauk', 'Padauk', '#c4492c'], ['purpleheart', 'Purpleheart', '#71345c'], ['yellowheart', 'Yellowheart', '#e1b840'],
    ['white-oak', 'White oak', '#cba978'], ['ash', 'White ash', '#e4d1a6'], ['hickory', 'Hickory', '#d3b68e'],
    ['mahogany', 'Mahogany', '#8e4b2f'], ['sapele', 'Sapele', '#9b4f2d'], ['jatoba', 'Jatoba', '#8f3c25'],
    ['bloodwood', 'Bloodwood', '#8b211d'], ['wenge', 'Wenge', '#3c2b21'], ['beech', 'Beech', '#dcb98f']];
  const WN = Object.fromEntries(WOODS.map(w => [w[0], w[1]]));
  const WC = Object.fromEntries(WOODS.map(w => [w[0], w[2]]));

  const DEF = { mode: 'end', cols: 8, rows: 10, w: 1.5, h: 1.5, t: 1.75, L: 18, T: 1.25, kerf: 0.125, pal: ['maple', 'walnut', 'cherry'], cur: 1, preset: 'checker', grid: null };

  const PRESETS = {
    end: [
      ['checker', 'Checker', (c, r) => (c + r) % 2],
      ['stripes', 'Stripes', c => c % 2],
      ['bands', 'Wide bands', c => (c % 4 === 3 ? 1 : 0)],
      ['brick', 'Brick', (c, r) => ((c + 2 * (r % 2)) % 4 < 2 ? 0 : 1)],
      ['diagonal', 'Diagonal', (c, r, C, R, n) => (c + r) % Math.max(2, n)],
      ['chevron', 'Chevron', (c, r, C) => ((c < C / 2 ? c + r : C - 1 - c + r) % 3 === 0 ? 1 : 0)],
      ['diamond', 'Diamonds', (c, r, C, R, n) => (Math.abs(c - (C - 1) / 2) + Math.abs(r - (R - 1) / 2)) % Math.max(2, n) | 0],
      ['frame', 'Frame', (c, r, C, R) => (c === 0 || r === 0 || c === C - 1 || r === R - 1 ? 1 : (c === 1 || r === 1 || c === C - 2 || r === R - 2) && C > 5 && R > 5 ? 2 : 0)],
      ['stairs', 'Stairs', (c, r) => (Math.floor((c + Math.floor(r / 2)) / 2) % 2)],
      ['zigzag', 'Zigzag', (c, r) => ((r + Math.abs((c % 4) - 2)) % 4 < 2 ? 1 : 0)],
      ['basket', 'Basket weave', (c, r) => { const b = (Math.floor(c / 2) + Math.floor(r / 2)) % 2; return b ? (c % 2) : (r % 2); }],
      ['plaid', 'Plaid', (c, r, C, R, n) => (c % 4 === 1 && r % 4 === 1 ? Math.min(2, n - 1) : c % 4 === 1 || r % 4 === 1 ? 1 : 0)],
      ['squares', 'Nested squares', (c, r, C, R, n) => Math.min(c, r, C - 1 - c, R - 1 - r) % Math.max(2, n)],
      ['cross', 'Cross', (c, r, C, R) => (Math.abs(c - (C - 1) / 2) < 1 || Math.abs(r - (R - 1) / 2) < 1 ? 1 : 0)],
      ['dots', 'Polka dots', (c, r) => (c % 3 === 1 && r % 3 === 1 ? 1 : 0)],
      ['arrows', 'Arrows', (c, r, C) => ((r + Math.abs(c - (C - 1) / 2)) % 4 < 1.5 ? 1 : 0)],
      ['waves', 'Waves', (c, r) => ((r + Math.round(1.5 * Math.sin(c * Math.PI / 3))) % 4 < 2 ? 1 : 0)],
      ['chaos', 'Chaos (random)', (c, r, C, R, n) => { let h = (c * 374761393 + r * 668265263) ^ 0x5bd1e995; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) % n; }],
      ['solid', 'Blank (paint your own)', () => 0]],
    edge: [
      ['stripes', 'Alternating', c => c % 2],
      ['center', 'Centre stripe', (c, r, C) => (Math.abs(c - (C - 1) / 2) < 1 ? 1 : 0)],
      ['three', 'Three-wood', (c, r, C, R, n) => c % Math.max(2, n)],
      ['accent', 'Accent pairs', c => (c % 5 === 2 ? 1 : c % 5 === 4 ? 2 : 0)],
      ['mirror', 'Mirrored bands', (c, r, C) => { const k = Math.min(c, C - 1 - c); return k % 3 === 0 ? 1 : k % 3 === 2 ? 2 : 0; }],
      ['piano', 'Piano keys', c => (c % 3 === 2 ? 1 : 0)],
      ['fade', 'Fade', (c, r, C, R, n) => Math.min(n - 1, Math.floor(c / C * n))],
      ['wide', 'Wide centre', (c, r, C) => (Math.abs(c - (C - 1) / 2) < C / 6 ? 1 : 0)],
      ['edges', 'Contrast edges', (c, r, C) => (c < 2 || c > C - 3 ? 1 : 0)],
      ['chaos', 'Random', (c, r, C, R, n) => { let h = (c * 2654435761) ^ 0x9e3779b9; h = (h ^ (h >>> 15)) * 2246822519; return ((h ^ (h >>> 13)) >>> 0) % n; }],
      ['solid', 'Blank (paint your own)', () => 0]],
  };

  const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
  function frac(v) { // nearest 1/16"
    if (!isFinite(v)) return '';
    let n = Math.round(v * 16), whole = Math.floor(n / 16), f = n % 16;
    if (!f) return whole + '"';
    let d = 16; while (f % 2 === 0) { f /= 2; d /= 2; }
    return (whole ? whole + ' ' : '') + f + '/' + d + '"';
  }
  const bf = (w, t, l) => w * t * l / 144;
  function stockFor(t) { const r = t + 0.125; return r <= 0.8125 ? '4/4' : r <= 1.0625 ? '5/4' : r <= 1.3125 ? '6/4' : r <= 1.8125 ? '8/4' : r <= 2.75 ? '12/4' : '16/4'; }
  const LET = i => String.fromCharCode(65 + i);

  /* ---------- the plan engine ---------- */
  function planEnd(s) {
    const C = s.cols, R = s.rows, sp = i => s.pal[i] || s.pal[0];
    const rows = s.grid.slice(0, R).map(r => r.slice(0, C).map(sp));
    const panels = [], map = new Map(), order = [];
    rows.forEach((r, i) => {
      const k = r.join('|'), rk = r.slice().reverse().join('|');
      let e = map.get(k), flip = false;
      if (!e && map.has(rk)) { e = map.get(rk); flip = true; }
      if (!e) { e = { id: LET(panels.length), pattern: r, rows: [] }; panels.push(e); map.set(k, e); }
      e.rows.push(i + 1); order.push({ row: i + 1, panel: e.id, flip });
    });
    const allow = 0.125, millH = s.h + allow;
    for (const p of panels) {
      const n = p.rows.length;
      p.slices = n;
      p.len = Math.max(12, Math.ceil((n * (s.t + s.kerf) + 2.5) * 2) / 2);
      p.short = n * (s.t + s.kerf) + 2.5 < 12;
      p.strips = [];
      let i = 0; while (i < C) { let j = i; while (j + 1 < C && p.pattern[j + 1] === p.pattern[i]) j++; p.strips.push({ sp: p.pattern[i], cells: j - i + 1, w: (j - i + 1) * s.w }); i = j + 1; }
      p.width = C * s.w;
    }
    const cut = new Map(), lumber = {};
    for (const p of panels) for (const st of p.strips) {
      const k = [st.sp, st.w, p.len].join('|'); const c = cut.get(k) || { sp: st.sp, w: st.w, t: millH, L: p.len, qty: 0, panels: [] };
      c.qty++; if (!c.panels.includes(p.id)) c.panels.push(p.id); cut.set(k, c);
      lumber[st.sp] = (lumber[st.sp] || 0) + bf(st.w + 0.125, millH + 0.125, p.len) * 1.25;
    }
    const fin = { W: C * s.w, L: R * s.h, T: s.t - 0.125 };
    return { kind: 'end', panels, order, cut: [...cut.values()], lumber, fin, millH, glueups: panels.length + 1 };
  }

  function planEdge(s) {
    const C = s.cols, sp = i => s.pal[i] || s.pal[0];
    const row = s.grid[0].slice(0, C).map(sp);
    const len = s.L + 2, ripW = s.T + 0.125;
    const cut = new Map(), lumber = {};
    for (const x of row) { const c = cut.get(x) || { sp: x, w: ripW, t: s.w, L: len, qty: 0 }; c.qty++; cut.set(x, c); lumber[x] = (lumber[x] || 0) + bf(ripW + 0.125, s.w + 0.125, len) * 1.25; }
    return { kind: 'edge', row, cut: [...cut.values()], lumber, fin: { W: C * s.w, L: s.L, T: s.T }, glueups: 1 };
  }

  function steps(s, P, link) {
    const W = id => WN[id] || id, out = [];
    const sled = link ? ` (the <a href="${esc(link('router-sled'))}">router flattening sled</a> plan works well)` : '';
    if (P.kind === 'edge') {
      const woods = [...new Set(P.row)];
      out.push(['Mill the stock', `Joint and plane ${woods.map(W).join(', ')} to exactly ${frac(s.w)} thick. That thickness becomes the width of each stripe you see on top, so every board must match. Start from ${stockFor(s.w)} rough stock.`]);
      out.push(['Rip the strips', `Rip ${P.row.length} strips ${frac(P.cut[0].w)} wide (the board's thickness plus 1/8" for flattening) and ${frac(s.L + 2)} long: ${P.cut.map(c => `${c.qty} × ${W(c.sp)}`).join(', ')}. Joint one edge of each before ripping, and use a push stick.`]);
      out.push(['Lay out the pattern', `Turn every strip 90° so a sawn edge faces up and arrange them left to right: ${P.row.map((x, i) => `${i + 1}. ${W(x)}`).join(' · ')}. Draw a big chalk triangle across the top so the order can't get mixed up.`]);
      out.push(['Glue up', 'Roll glue on every mating face (Titebond III is waterproof and food-safe once cured). Clamp with clamps alternating above and below, and cauls across the ends to keep it flat. Leave it clamped for at least an hour, then 24 hours before machining.']);
      out.push(['Flatten', `Scrape off the squeeze-out, then flatten both faces to ${frac(s.T)} with a planer, drum sander or router sled${sled}.`]);
      out.push(['Cut to size', `Square one end on a crosscut sled, then cut the board to ${frac(s.L)} long. Rip the edges straight if needed.`]);
      out.push(['Shape and finish', 'Round over or chamfer the edges, rout finger grips if you want them, sand to 180–220 grit, raise the grain with a damp cloth and sand again. Flood with food-safe mineral oil, then board butter.']);
      return out;
    }
    out.push(['Mill the stock', `Joint and plane all of it to ${frac(P.millH)} thick (1/8" more than the ${frac(s.h)} row height, to allow for flattening the panels). Start from ${stockFor(s.h)} rough stock. Every board must come out the same thickness.`]);
    P.panels.forEach(p => {
      if (p.strips.length === 1) { out.push([`Panel ${p.id}: cut the blank`, `Panel ${p.id} is one solid piece of ${W(p.strips[0].sp)}: cut it ${frac(p.width)} wide and ${frac(p.len)} long (glue narrower boards edge to edge if you don't have one that wide), flatten it to exactly ${frac(s.h)}, and mark it "${p.id}".`]); return; }
      out.push([`Panel ${p.id}: rip the strips`, `Rip these strips, all ${frac(p.len)} long, and lay them out left to right: ${p.strips.map((x, i) => `${i + 1}. ${W(x.sp)} ${frac(x.w)} wide`).join(' · ')}. Panel ${p.id} comes out ${frac(p.width)} wide.${p.short ? ' (It only needs a short piece, but strips under 12" are unsafe to rip, so cut them long.)' : ''}`]);
      out.push([`Panel ${p.id}: glue and flatten`, `Glue the strips edge to edge, clamp with cauls, and let it cure overnight. Scrape the squeeze-out and flatten both faces to exactly ${frac(s.h)}. Mark the left edge with an "${p.id}" and an arrow.`]);
    });
    const sl = P.panels.map(p => `${p.slices} from panel ${p.id}`).join(', ');
    out.push(['Crosscut the slices', `Square one end of each panel, then crosscut slices ${frac(s.t)} thick on a crosscut sled with a stop block: ${sl}. Keep the stop block before the blade (or clamp it to the sled fence) so slices are never trapped between the blade and a fence. Number the slices as you go.`]);
    const flips = P.order.filter(o => o.flip).length;
    out.push(['Arrange the rows', `Stand the slices with the end grain up and arrange them top to bottom: ${P.order.map(o => `${o.row}. ${o.panel}${o.flip ? ' (flipped)' : ''}`).join(' · ')}.${flips ? ' "Flipped" means turn that slice end-for-end so its pattern runs the other way.' : ''} Check the pattern against the preview before any glue goes on.`]);
    out.push(['Glue the end-grain board', 'End grain soaks up glue, so brush a thin coat on every face, wait 5 minutes, then glue again. Clamp across the rows with cauls top and bottom to keep the slices level, and tap any proud slice down with a mallet. Leave it 24 hours.']);
    out.push(['Flatten the end grain', `Flatten both faces to about ${frac(P.fin.T)} with a router sled${sled} or a drum sander with light passes. Don't send end grain through a thickness planer: it can tear out or blow the board apart.`]);
    out.push(['Trim and shape', `Trim the edges square on the table saw with a sled so the board ends up about ${frac(P.fin.W)} × ${frac(P.fin.L)}. Chamfer the edges and rout finger grips or add feet.`]);
    out.push(['Sand and finish', 'Sand to 180–220 grit, wipe with a damp cloth to raise the grain, sand again, then soak the end grain with food-safe mineral oil until it stops absorbing. Top with board butter.']);
    return out;
  }

  /* ---------- share links: the whole design in the URL ---------- */
  function encode(s) {
    const R = s.mode === 'edge' ? 1 : s.rows, o = { m: s.mode === 'edge' ? 1 : 0, c: s.cols, r: s.rows, w: s.w, h: s.h, t: s.t, L: s.L, T: s.T, k: s.kerf, p: s.pal, g: s.grid.slice(0, R).map(r => r.slice(0, s.cols).join('')).join('.'), n: s.preset };
    return btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function decode(code) {
    try { const o = JSON.parse(decodeURIComponent(escape(atob(code.replace(/-/g, '+').replace(/_/g, '/'))))); const pal = (o.p || []).filter(id => WN[id]).slice(0, 4); if (pal.length < 2) return null;
      const num = (v, a, b, d) => (isFinite(+v) ? Math.min(b, Math.max(a, +v)) : d), cols = Math.round(num(o.c, 2, 30, 8)), rows = Math.round(num(o.r, 2, 40, 10));
      const grid = String(o.g || '').split('.').slice(0, 40).map(r => r.slice(0, cols).split('').map(ch => Math.min(pal.length - 1, +ch || 0)));
      return { mode: o.m ? 'edge' : 'end', cols, rows, w: num(o.w, 0.25, 4, 1.5), h: num(o.h, 0.5, 3, 1.5), t: num(o.t, 1, 3, 1.75), L: num(o.L, 6, 48, 18), T: num(o.T, 0.5, 2.5, 1.25), kerf: num(o.k, 0.0625, 0.25, 0.125), pal, cur: 0, preset: typeof o.n === 'string' ? o.n : 'custom', grid };
    } catch (e) { return null; }
  }

  /* ---------- UI ---------- */
  const CSS = `
.bd{--bdi:var(--ink,#1e1915);--bdm:var(--mute,#6b6157);--bdl:var(--line,#e3dcd2);--bdp:var(--panel,#f7f3ed);color:var(--bdi);font-size:16px}
.bd *{box-sizing:border-box}.bd [hidden]{display:none!important}.bd h2{margin:0 0 6px}.bd h3{font-size:22px;margin:26px 0 10px}
.bd-grid{display:grid;grid-template-columns:minmax(280px,360px) minmax(0,1fr);grid-template-areas:'ctl view' 'ctl res';grid-template-rows:auto 1fr;gap:20px 28px;align-items:start}.bd-panel{grid-area:ctl}.bd-view{grid-area:view}.bd-out{grid-area:res}
.bd-panel{background:var(--bdp);border:1px solid var(--bdl);border-radius:14px;padding:18px}
.bd-row{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:0 0 12px}
.bd label.f{display:flex;flex-direction:column;gap:4px;font-size:14px;color:var(--bdm);margin:0;font-weight:500}
.bd label.f input,.bd label.f select{font:inherit;font-size:16px;color:var(--bdi);background:var(--bg,#fff);border:1px solid var(--bdl);border-radius:8px;padding:8px 10px;min-height:40px;width:100%}
.bd .seg{display:flex;width:100%;border:1px solid var(--bdl);border-radius:10px;overflow:hidden;margin:0 0 14px}
.bd .seg button{flex:1 1 0;white-space:nowrap;border:0;border-radius:0;background:transparent;color:var(--bdi);padding:10px;font:600 15px inherit;font-family:inherit;cursor:pointer;min-height:42px}
.bd .seg button[aria-pressed=true]{background:#2a1d15;color:#f4ead8}
.bd-sw{display:flex;flex-direction:column;gap:8px;margin:0 0 12px}
.bd-sw .w{display:flex;align-items:center;gap:8px}
.bd-sw .w button.pick{width:38px;height:38px;border-radius:8px;border:2px solid transparent;cursor:pointer;flex:none;padding:0;min-height:0}
.bd-sw .w button.pick[aria-pressed=true]{border-color:var(--bdi);box-shadow:0 0 0 2px var(--bdp) inset}
.bd-sw select{flex:1;font:inherit;font-size:15px;padding:7px 8px;border:1px solid var(--bdl);border-radius:8px;background:var(--bg,#fff);color:var(--bdi);min-height:38px}
.bd-sw .x{border:0;background:none;color:var(--bdm);font-size:20px;cursor:pointer;padding:4px 6px;min-height:0}
.bd .tools{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 0}
.bd .tools button,.bd .sm{font:600 14px inherit;font-family:inherit;padding:7px 11px;border-radius:8px;border:1px solid var(--bdl);background:var(--bg,#fff);color:var(--bdi);cursor:pointer;min-height:36px}
.bd .pri{background:#2a1d15;color:#f4ead8;border-color:#2a1d15}
.bd-cv{width:100%;background:#efe7da;border-radius:14px;border:1px solid var(--bdl);touch-action:none;cursor:crosshair;display:block}
.bd .note{font-size:14px;color:var(--bdm);margin:6px 0 0}
.bd-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:10px;margin:14px 0 0}
.bd-stats div:last-child{grid-column:1/-1}.bd-stats div{background:var(--bdp);border:1px solid var(--bdl);border-radius:10px;padding:10px 12px}.bd-stats span{display:block;font-size:13px;color:var(--bdm)}.bd-stats b{font-size:18px}
.bd table{width:100%;border-collapse:collapse;font-size:15px}.bd th,.bd td{text-align:left;padding:8px 8px;border-bottom:1px solid var(--bdl);vertical-align:top}.bd th{font-size:13px;color:var(--bdm);font-weight:600}.bd td.n{text-align:right;white-space:nowrap}
.bd .chip{display:inline-block;width:14px;height:14px;border-radius:4px;vertical-align:-2px;margin-right:6px;border:1px solid #0002}
.bd ol.bd-steps{list-style:none;counter-reset:s;padding:0;margin:0}
.bd ol.bd-steps li{counter-increment:s;position:relative;padding:12px 14px 12px 54px;border:1px solid var(--bdl);border-radius:12px;margin:0 0 10px;background:var(--bg,#fff)}
.bd ol.bd-steps li::before{content:counter(s);position:absolute;left:14px;top:12px;width:28px;height:28px;border-radius:50%;background:#2a1d15;color:#f4ead8;font-weight:700;display:grid;place-items:center;font-size:14px}
.bd ol.bd-steps b{display:block;margin-bottom:2px}
.bd ol.bd-steps label{display:flex;gap:10px;align-items:flex-start;cursor:pointer;margin:0;font-weight:400;color:inherit}
.bd ol.bd-steps input{width:20px;height:20px;min-height:0;margin:2px 0 0;flex:none;accent-color:#2a1d15}
.bd ol.bd-steps input:checked~div{opacity:.55;text-decoration:line-through}
.bd-lbl{font-size:14px;color:var(--bdm);margin:4px 0 6px;font-weight:500}.bd-lbl span{font-weight:400}
.bd-gal{display:grid;grid-template-columns:repeat(auto-fill,minmax(74px,1fr));gap:6px;margin:0 0 10px;max-height:340px;overflow:auto;padding:2px}
.bd-gal button{display:flex;flex-direction:column;align-items:center;gap:3px;padding:5px 3px;border:1px solid var(--bdl);border-radius:10px;background:var(--bg,#fff);color:var(--bdi);font:500 12px/1.15 inherit;font-family:inherit;cursor:pointer;min-height:0}
.bd-gal button[aria-pressed=true]{border-color:#2a1d15;box-shadow:0 0 0 2px #2a1d15 inset}
.bd-gal svg{width:54px;height:54px;border-radius:5px;display:block}
.bd .bd-own{width:100%;margin:0 0 14px;padding:10px;font-size:15px}
.bd .tipbox{border-left:4px solid #2a1d15;background:var(--bdp);padding:10px 14px;border-radius:0 8px 8px 0;font-size:15px;margin:10px 0 0}
.bd .how{display:grid;gap:14px}.bd .how figure{margin:0;background:var(--bdp);border:1px solid var(--bdl);border-radius:12px;padding:12px 14px;overflow-x:auto}
.bd .how figcaption{font-size:14px;color:var(--bdm);margin:0 0 8px}.bd .how figcaption b{color:var(--bdi);font-size:15px}
.bd .how svg{display:block;max-width:100%;height:auto}
.bd .warn{border-left:4px solid #e0301e;background:#e0301e14;padding:10px 14px;border-radius:0 8px 8px 0;font-size:15px;margin:12px 0 0}
.bd .acts{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0 0}
@media(max-width:820px){.bd-grid{grid-template-columns:minmax(0,1fr);grid-template-areas:'view' 'ctl' 'res';grid-template-rows:auto}}
@media print{body.bd-printing *{visibility:hidden!important}body.bd-printing .bd-print,body.bd-printing .bd-print *{visibility:visible!important}body.bd-printing .bd-grid{display:block}body.bd-printing .bd-panel{display:none}.bd .acts,.bd ol.bd-steps input{display:none!important}}
`;

  function mount(el, opt) {
    opt = opt || {};
    if (!document.getElementById('bd-css')) { const st = document.createElement('style'); st.id = 'bd-css'; st.textContent = CSS; document.head.appendChild(st); }
    let s = Object.assign({}, DEF, (opt.load && opt.load()) || {}), shared = false;
    const hm = /[#&]board=([A-Za-z0-9_-]+)/.exec(location.hash);
    if (hm) { const d = decode(hm[1]); if (d) { s = Object.assign({}, DEF, d); shared = true; } try { history.replaceState(null, '', location.pathname + location.search + (opt.hashAfter || '')); } catch (e) {} }
    s.pal = (s.pal || DEF.pal).filter(id => WN[id]).slice(0, 4); if (s.pal.length < 2) s.pal = DEF.pal.slice();
    const clampN = (v, a, b, d) => { v = +v; return isFinite(v) ? Math.min(b, Math.max(a, v)) : d; };
    function sizeGrid() { const R = s.mode === 'edge' ? 1 : s.rows, g = s.grid || [];
      s.grid = Array.from({ length: Math.max(R, s.rows) }, (_, r) => Array.from({ length: s.cols }, (_, c) => { const v = (g[r] || [])[c]; return v != null && v < s.pal.length ? v : 0; })); }
    function applyPreset(id) { const list = PRESETS[s.mode], p = list.find(x => x[0] === id) || list[0]; s.preset = p[0];
      const R = s.mode === 'edge' ? 1 : s.rows;
      s.grid = Array.from({ length: Math.max(R, s.rows) }, (_, r) => Array.from({ length: s.cols }, (_, c) => Math.min(s.pal.length - 1, p[2](c, r, s.cols, R, s.pal.length)))); }
    if (!s.grid) applyPreset(s.preset); else sizeGrid();
    const save = () => { try { opt.save && opt.save(JSON.parse(JSON.stringify(s))); } catch (e) {} };

    el.classList.add('bd');
    el.innerHTML = `<div class="bd-grid">
      <div class="bd-panel">
        <div class="seg" role="group" aria-label="Board type"><button type="button" data-mode="end">End grain</button><button type="button" data-mode="edge">Edge grain</button></div>
        <div class="bd-lbl">Pattern <span>(tap one to start from it)</span></div>
        <div class="bd-gal" role="group" aria-label="Patterns"></div>
        <button type="button" class="sm pri bd-own" data-act="design">✎ Design your own pattern</button>
        <div class="bd-row"><label class="f"><span data-lbl="cols">Columns</span><input type="number" data-k="cols" min="2" max="30" step="1"></label><label class="f" data-only="end">Rows<input type="number" data-k="rows" min="2" max="40" step="1"></label><label class="f" data-only="edge">Board length (in)<input type="number" data-k="L" min="6" max="48" step="0.25"></label></div>
        <div class="bd-row"><label class="f"><span data-lbl="w">Column width (in)</span><input type="number" data-k="w" min="0.25" max="4" step="0.125"></label><label class="f" data-only="end">Row height (in)<input type="number" data-k="h" min="0.5" max="3" step="0.125"></label><label class="f" data-only="edge">Thickness (in)<input type="number" data-k="T" min="0.5" max="2.5" step="0.125"></label></div>
        <div class="bd-row"><label class="f" data-only="end">Slice thickness (in)<input type="number" data-k="t" min="1" max="3" step="0.125"></label><label class="f">Saw kerf (in)<input type="number" data-k="kerf" min="0.0625" max="0.25" step="0.03125"></label></div>
        <div style="font-size:14px;color:var(--bdm);margin:4px 0 6px;font-weight:500">Woods <span style="font-weight:400">(tap one, then tap or drag on the board to paint)</span></div>
        <div class="bd-sw"></div>
        <button type="button" class="sm" data-act="addwood">+ Add a wood</button>
        <div class="tools"><button type="button" data-act="fill">Fill with selected</button><button type="button" data-act="mirrorx">Mirror left ↔ right</button><button type="button" data-act="mirrory" data-only="end">Mirror top ↕ bottom</button><button type="button" data-act="swap">Swap first two woods</button></div>
      </div>
      <div class="bd-view bd-print">
        <canvas class="bd-cv" aria-label="Board preview. Tap or drag to paint cells."></canvas>
        <p class="note bd-hint"></p>
        <div class="bd-stats"></div>
      </div>
      <div class="bd-out bd-print">
        <div class="bd-res"></div>
        <div class="acts"><button type="button" class="sm pri" data-act="print">Print the plan</button><button type="button" class="sm" data-act="copy">Copy cut list &amp; steps</button><button type="button" class="sm" data-act="share">🔗 Share this design</button><button type="button" class="sm" data-act="png">Save as a picture</button></div><div class="bd-share" hidden></div>
      </div></div>`;
    const $ = q => el.querySelector(q), $$ = q => [...el.querySelectorAll(q)];
    const cv = $('.bd-cv'), ctx = cv.getContext('2d');

    function thumbGrid(g) {
      const R = s.mode === 'edge' ? 1 : Math.min(g.length, s.rows), C = s.cols, S = 54, cw = S / C, ch = s.mode === 'edge' ? S : S / R;
      let o = '';
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) o += `<rect x="${(c * cw).toFixed(2)}" y="${(r * ch).toFixed(2)}" width="${(cw + .3).toFixed(2)}" height="${(ch + .3).toFixed(2)}" fill="${WC[s.pal[g[r][c]] || s.pal[0]]}"/>`;
      return `<svg viewBox="0 0 ${S} ${S}" aria-hidden="true">${o}</svg>`;
    }
    function thumb(p) {
      const C = s.mode === 'edge' ? 12 : 8, R = s.mode === 'edge' ? 1 : 8, S = 54, cw = S / C, ch = S / R, n = s.pal.length;
      let o = '';
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const v = Math.min(n - 1, p[2](c, r, C, R, n)); o += `<rect x="${(c * cw).toFixed(2)}" y="${(r * ch).toFixed(2)}" width="${(cw + .3).toFixed(2)}" height="${(ch + .3).toFixed(2)}" fill="${WC[s.pal[v]]}"/>`; }
      return `<svg viewBox="0 0 ${S} ${S}" aria-hidden="true">${o}</svg>`;
    }
    function controls() {
      $$('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === s.mode));
      $$('[data-only]').forEach(x => { x.hidden = x.dataset.only !== s.mode; });
      $('[data-lbl=cols]').textContent = s.mode === 'edge' ? 'Strips' : 'Columns';
      $('[data-lbl=w]').textContent = s.mode === 'edge' ? 'Strip width (in)' : 'Column width (in)';
      $('.bd-gal').innerHTML = PRESETS[s.mode].filter(p => p[0] !== 'solid').map(p => `<button type="button" data-preset="${p[0]}" aria-pressed="${p[0] === s.preset}">${thumb(p)}<span>${esc(p[1])}</span></button>`).join('')
        + (s.preset === 'custom' ? `<button type="button" aria-pressed="true" data-preset="custom">${thumbGrid(s.grid)}<span>Your design</span></button>` : '');
      for (const k of ['cols', 'rows', 'w', 'h', 't', 'L', 'T', 'kerf']) { const i = $(`[data-k=${k}]`); if (i && document.activeElement !== i) i.value = s[k]; }
      $('.bd-sw').innerHTML = s.pal.map((id, i) => `<div class="w"><button type="button" class="pick" data-pick="${i}" aria-pressed="${s.cur === i}" style="background:${WC[id]}" aria-label="Paint with ${esc(WN[id])}"></button>
        <select data-wood="${i}" aria-label="Wood ${i + 1}">${WOODS.map(w => `<option value="${w[0]}"${w[0] === id ? ' selected' : ''}>${esc(w[1])}</option>`).join('')}</select>${s.pal.length > 2 ? `<button type="button" class="x" data-del="${i}" aria-label="Remove ${esc(WN[id])}">×</button>` : ''}</div>`).join('');
      $('[data-act=addwood]').hidden = s.pal.length >= 4;
    }

    let geo = null;
    function draw() {
      const R = s.mode === 'edge' ? 1 : s.rows, C = s.cols;
      const bw = C * s.w, bl = s.mode === 'edge' ? s.L : R * s.h;
      const W = cv.clientWidth || 600, dpr = window.devicePixelRatio || 1;
      const sc = Math.min((W - 40) / bw, 520 / bl), H = Math.round(bl * sc + 40);
      cv.width = W * dpr; cv.height = H * dpr; cv.style.height = H + 'px'; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const ox = (W - bw * sc) / 2, oy = 20, cw = s.w * sc, ch = (s.mode === 'edge' ? s.L : s.h) * sc;
      geo = { ox, oy, cw, ch, C, R };
      ctx.fillStyle = '#0000001f'; ctx.fillRect(ox + 5, oy + 7, bw * sc, bl * sc);
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
        const id = s.pal[s.grid[r][c]] || s.pal[0], x = ox + c * cw, y = oy + r * ch;
        ctx.fillStyle = WC[id]; ctx.fillRect(x, y, cw + .5, ch + .5);
        ctx.save(); ctx.beginPath(); ctx.rect(x, y, cw, ch); ctx.clip(); ctx.strokeStyle = 'rgba(0,0,0,.09)'; ctx.lineWidth = 1;
        if (s.mode === 'end') { const seed = (r * 31 + c * 17) % 7, cx = x + (seed % 2 ? -cw * .3 : cw * 1.3), cy = y + ch * (seed / 7 + .2);
          for (let k = 1; k < 9; k++) { ctx.beginPath(); ctx.arc(cx, cy, k * Math.max(cw, ch) * .22, 0, 7); ctx.stroke(); } }
        else for (let k = 0; k < 5; k++) { ctx.beginPath(); const gx = x + cw * (.15 + k * .18); ctx.moveTo(gx, y); ctx.bezierCurveTo(gx + 3, y + ch * .3, gx - 3, y + ch * .6, gx + 1, y + ch); ctx.stroke(); }
        ctx.restore();
        if (s.mode === 'end' || true) { ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = .7; ctx.strokeRect(x + .35, y + .35, cw - .7, ch - .7); }
      }
      ctx.fillStyle = '#6b6157'; ctx.font = '13px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(frac(bw), ox + bw * sc / 2, oy + bl * sc + 15);
      ctx.save(); ctx.translate(ox - 8, oy + bl * sc / 2); ctx.rotate(-Math.PI / 2); ctx.fillText(frac(bl), 0, 0); ctx.restore();
      $('.bd-hint').innerHTML = (s.tip ? `<span class="tipbox" style="display:block;margin:0 0 6px"><b>Design your own:</b> pick a wood on the left, then tap or drag on the board to paint ${s.mode === 'end' ? 'squares' : 'stripes'}. The cut list, the panels to glue up and the order to assemble them update as you paint. Mirror buttons save work: a symmetrical design needs fewer panels.</span>` : '') + esc(s.mode === 'end' ? 'Top view of the finished end-grain board. Each square is the end of one strip. Tap or drag to change any square.' : 'Top view of the finished edge-grain board. Each stripe is one strip on edge. Tap a stripe to change its wood.');
    }

    function howTo(P) {
      const W = id => WN[id] || id;
      if (P.kind === 'edge') {
        const C = P.row.length, sw = Math.min(28, 420 / C), H = 90;
        let o = P.row.map((x, i) => `<rect x="${i * sw}" y="0" width="${sw}" height="${H}" fill="${WC[x]}" stroke="#0003" stroke-width=".6"/><text x="${i * sw + sw / 2}" y="${H + 14}" font-size="11" text-anchor="middle" fill="#6b6157">${i + 1}</text>`).join('');
        return `<h3>How to make it</h3><div class="how"><figure><figcaption><b>Strip order, left to right.</b> Rip one strip per stripe, turn each on edge, and glue them up in this order.</figcaption><svg viewBox="-2 -2 ${C * sw + 4} ${H + 20}" width="${C * sw + 4}">${o}</svg></figure></div>`;
      }
      const PX = 10, maxL = Math.max(...P.panels.map(p => p.len));
      const k = Math.min(PX, 380 / maxL), kw = Math.min(PX * 1.4, 140 / Math.max(...P.panels.map(p => p.width)));
      const panelFig = p => {
        const Lw = p.len * k, Hh = p.width * kw; let y = 0, o = '';
        p.strips.forEach(st => { const h = st.w * kw; o += `<rect x="0" y="${y}" width="${Lw}" height="${h}" fill="${WC[st.sp]}" stroke="#0003" stroke-width=".6"/>`; y += h; });
        const step = (s.t + s.kerf) * k; let x = 1.25 * k;
        for (let i = 0; i < p.slices; i++) { o += `<rect x="${x}" y="0" width="${s.t * k}" height="${Hh}" fill="none" stroke="#e0301e" stroke-width="1.2" stroke-dasharray="3 2"/>`; if (s.t * k > 9) o += `<text x="${x + s.t * k / 2}" y="${Hh + 12}" font-size="10" text-anchor="middle" fill="#e0301e">${i + 1}</text>`; x += step; }
        return `<figure><figcaption><b>Panel ${p.id}</b>: ${p.strips.length > 1 ? `glue ${p.strips.length} strips edge to edge` : `one solid ${esc(W(p.strips[0].sp))} board, no glue-up`} (${frac(p.width)} × ${frac(p.len)}), flatten to ${frac(s.h)}, then crosscut <b>${p.slices}</b> slice${p.slices > 1 ? 's' : ''} ${frac(s.t)} thick (red dashes). Rows: ${p.rows.join(', ')}.</figcaption>
          <svg viewBox="-2 -2 ${Lw + 4} ${Hh + 18}" width="${Lw + 4}">${o}<text x="${Lw - 4}" y="${Hh / 2 + 4}" font-size="13" font-weight="700" text-anchor="end" fill="#fff" stroke="#0007" stroke-width="2.5" paint-order="stroke">${p.id}</text></svg></figure>`;
      };
      const C = s.cols, cw = Math.min(22, 300 / C), ch = Math.max(8, Math.min(22, cw * s.t / s.w)), lw = 54, rw = 120;
      let rows = '';
      P.order.forEach((o, i) => {
        const pat = P.panels.find(p => p.id === o.panel).pattern, seq = o.flip ? pat.slice().reverse() : pat, y = i * (ch + 4);
        rows += `<text x="0" y="${y + ch / 2 + 4}" font-size="11" fill="#6b6157">Row ${o.row}</text>`;
        seq.forEach((sp, c) => { rows += `<rect x="${lw + c * cw}" y="${y}" width="${cw}" height="${ch}" fill="${WC[sp]}" stroke="#0003" stroke-width=".6"/>`; });
        rows += `<text x="${lw + C * cw + 8}" y="${y + ch / 2 + 4}" font-size="12" font-weight="600" fill="${o.flip ? '#b0401e' : '#2a1d15'}">${o.panel}${o.flip ? '  ↔ flip end-for-end' : ''}</text>`;
      });
      const RH = P.order.length * (ch + 4);
      return `<h3>How to make it</h3><div class="how">${P.panels.map(panelFig).join('')}
        <figure><figcaption><b>Glue-up order.</b> Stand every slice end grain up and line them up top to bottom like this. Each row shows which panel the slice came from${P.order.some(o => o.flip) ? ', and which ones to turn end-for-end' : ''}.</figcaption><svg viewBox="-2 -2 ${lw + C * cw + rw + 4} ${RH + 4}" width="${lw + C * cw + rw + 4}">${rows}</svg></figure></div>`;
    }

    let last = '';
    function results() {
      const P = s.mode === 'edge' ? planEdge(s) : planEnd(s), W = id => WN[id] || id;
      const st = s.mode === 'edge'
        ? [['Finished size', `${frac(P.fin.W)} × ${frac(P.fin.L)} × ${frac(P.fin.T)}`], ['Strips', s.cols], ['Glue-ups', 1]]
        : [['Finished size', `about ${frac(P.fin.W)} × ${frac(P.fin.L)} × ${frac(P.fin.T)}`], ['Panels to make', P.panels.length], ['Slices', s.rows], ['Glue-ups', P.glueups]];
      st.push(['Lumber', Object.entries(P.lumber).map(([k, v]) => `${v.toFixed(1)} bd ft ${W(k)}`).join(', ')]);
      $('.bd-stats').innerHTML = st.map(([a, b]) => `<div><span>${esc(a)}</span><b>${esc(b)}</b></div>`).join('');
      const warn = [];
      if (P.fin.W > 20 || P.fin.L > 24) warn.push('This is a big board. Check it fits your clamps, planer or sled, and your sink.');
      if (s.mode === 'end' && s.t < 1.25) warn.push('End-grain boards thinner than about 1 1/4" can crack. 1 1/2"–2" slices are safer.');
      if (s.mode === 'end' && P.panels.length > 6) warn.push(`This design needs ${P.panels.length} different panels. Simplify the pattern, or mirror it, to cut the work down.`);
      const cut = P.cut.slice().sort((a, b) => a.sp.localeCompare(b.sp) || b.w - a.w);
      const tbl = `<table><thead><tr><th>Wood</th><th class="n">Qty</th><th class="n">Width</th><th class="n">Thick</th><th class="n">Length</th>${s.mode === 'end' ? '<th>Panel</th>' : ''}</tr></thead><tbody>${cut.map(c => `<tr><td><span class="chip" style="background:${WC[c.sp]}"></span>${esc(W(c.sp))}</td><td class="n">${c.qty}</td><td class="n">${frac(c.w)}</td><td class="n">${frac(c.t)}</td><td class="n">${frac(c.L)}</td>${s.mode === 'end' ? `<td>${c.panels.join(', ')}</td>` : ''}</tr>`).join('')}</tbody></table>
        <p class="note">${s.mode === 'end' ? 'Strip sizes after milling. Width is the rip width; thickness includes 1/8" to flatten the panels.' : 'Thickness is the stripe width on top. Width includes 1/8" to flatten the board.'} Lumber totals include about 25% waste.</p>`;
      const S = steps(s, P, opt.planLink);
      const panelsTbl = s.mode === 'end' ? `<h3>Panels</h3><table><thead><tr><th>Panel</th><th>Strips, left to right</th><th class="n">Slices</th><th>Rows</th></tr></thead><tbody>${P.panels.map(p => `<tr><td><b>${p.id}</b></td><td>${p.strips.map(x => `<span class="chip" style="background:${WC[x.sp]}"></span>${frac(x.w)}`).join(' ')}</td><td class="n">${p.slices}</td><td>${p.rows.join(', ')}</td></tr>`).join('')}</tbody></table>` : '';
      const how = howTo(P);
      const key = s.mode + JSON.stringify(P.cut) + JSON.stringify(S) + how.length;
      if (key !== last) {
        last = key;
        $('.bd-res').innerHTML = (warn.length ? `<div class="warn">${warn.map(esc).join('<br>')}</div>` : '') + `${how}<h3>Cut list</h3>${tbl}${panelsTbl}<h3>Step by step</h3><ol class="bd-steps">${S.map(x => `<li><label><input type="checkbox"><div><b>${esc(x[0])}</b>${x[1]}</div></label></li>`).join('')}</ol>
        <div class="warn" style="margin-top:14px"><b>Safety.</b> Use push sticks for every rip, a crosscut sled for short pieces, and keep guards and splitters on. Wear eye and hearing protection and a dust mask with exotic woods.</div>`;
      }
      return { P, S, cut };
    }

    function render(full) { if (full) controls(); draw(); results(); save(); }

    el.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.mode) { s.mode = b.dataset.mode; applyPreset(PRESETS[s.mode][0][0]); return render(true); }
      if (b.dataset.preset) { if (b.dataset.preset !== 'custom') { applyPreset(b.dataset.preset); s.tip = false; } return render(true); }
      if (b.dataset.pick != null) { s.cur = +b.dataset.pick; return render(true); }
      if (b.dataset.del != null) { const i = +b.dataset.del; s.pal.splice(i, 1); s.grid = s.grid.map(r => r.map(v => (v === i ? 0 : v > i ? v - 1 : v))); s.cur = Math.min(s.cur, s.pal.length - 1); return render(true); }
      const a = b.dataset.act;
      if (a === 'addwood') { const next = WOODS.find(w => !s.pal.includes(w[0])); if (next) { s.pal.push(next[0]); s.cur = s.pal.length - 1; } return render(true); }
      if (a === 'design') { s.grid = s.grid.map(r => r.map(() => 0)); s.cur = 1; s.preset = 'custom'; s.tip = true; render(true); try { cv.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (x) {} return; }
      if (a === 'fill') { s.grid = s.grid.map(r => r.map(() => s.cur)); s.preset = 'custom'; return render(true); }
      if (a === 'mirrorx') { s.grid = s.grid.map(r => { const n = r.slice(0, s.cols); for (let c = 0; c < Math.floor(s.cols / 2); c++) n[s.cols - 1 - c] = n[c]; return n; }); s.preset = 'custom'; return render(true); }
      if (a === 'mirrory') { for (let r = 0; r < Math.floor(s.rows / 2); r++) s.grid[s.rows - 1 - r] = s.grid[r].slice(); s.preset = 'custom'; return render(true); }
      if (a === 'swap') { s.grid = s.grid.map(r => r.map(v => (v === 0 ? 1 : v === 1 ? 0 : v))); s.preset = 'custom'; return render(true); }
      if (a === 'print') { document.body.classList.add('bd-printing'); const off = () => { document.body.classList.remove('bd-printing'); removeEventListener('afterprint', off); }; addEventListener('afterprint', off); setTimeout(() => { try { window.print(); } catch (x) {} setTimeout(off, 1500); }, 50); return; }
      if (a === 'share') { const u = (opt.shareBase || 'https://grainandkerf.com/board-designer/') + '#board=' + encode(s), box = $('.bd-share');
        box.hidden = false; box.innerHTML = `<p class="note" style="margin:10px 0 4px">Anyone with this link sees your exact pattern, woods and sizes, with the cut list and steps:</p><input readonly value="${esc(u)}" style="width:100%;font:inherit;font-size:14px;padding:8px 10px;border:1px solid var(--bdl);border-radius:8px" onfocus="this.select()">`;
        try { if (navigator.share && matchMedia('(pointer:coarse)').matches) { navigator.share({ title: 'My cutting board design', url: u }).catch(() => {}); } else navigator.clipboard.writeText(u).then(() => { b.textContent = 'Link copied'; setTimeout(() => { b.textContent = '🔗 Share this design'; }, 1800); }, () => {}); } catch (x) {}
        return; }
      if (a === 'png') { try { cv.toBlob(bl => { const u = URL.createObjectURL(bl), l = document.createElement('a'); l.href = u; l.download = `cutting-board-${s.mode}-grain.png`; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000); }, 'image/png'); } catch (x) {} return; }
      if (a === 'copy') { const { P, S, cut } = results(), W = id => WN[id] || id;
        const txt = [`Cutting board design (${s.mode === 'end' ? 'end grain' : 'edge grain'}): ${frac(P.fin.W)} × ${frac(P.fin.L)} × ${frac(P.fin.T)}`, '', 'CUT LIST', ...cut.map(c => `${c.qty} × ${W(c.sp)}  ${frac(c.w)} W × ${frac(c.t)} T × ${frac(c.L)} L${c.panels ? '  (panel ' + c.panels.join(', ') + ')' : ''}`), '', 'STEPS', ...S.map((x, i) => `${i + 1}. ${x[0]}: ${x[1].replace(/<[^>]+>/g, '')}`)].join('\n');
        const done = () => { b.textContent = 'Copied'; setTimeout(() => { b.textContent = 'Copy cut list & steps'; }, 1500); };
        try { navigator.clipboard.writeText(txt).then(done, () => {}); } catch (x) {} }
    });
    el.addEventListener('change', e => {
      const t = e.target;
      if (t.dataset.wood != null) { s.pal[+t.dataset.wood] = t.value; return render(true); }
      if (t.dataset.k === 'preset') { if (t.value !== 'custom') applyPreset(t.value); return render(true); }
    });
    el.addEventListener('input', e => {
      const t = e.target, k = t.dataset.k; if (!k || k === 'preset') return;
      const lim = { cols: [2, 30, 8], rows: [2, 40, 10], w: [0.25, 4, 1.5], h: [0.5, 3, 1.5], t: [1, 3, 1.75], L: [6, 48, 18], T: [0.5, 2.5, 1.25], kerf: [0.0625, 0.25, 0.125] }[k];
      if (t.value === '' || !isFinite(+t.value)) return;
      let v = clampN(t.value, lim[0], lim[1], lim[2]); if (k === 'cols' || k === 'rows') v = Math.round(v);
      s[k] = v;
      if (k === 'cols' || k === 'rows') { if (s.preset !== 'custom') applyPreset(s.preset); else sizeGrid(); }
      render(false);
    });
    let painting = false;
    const cell = e => { if (!geo) return null; const b = cv.getBoundingClientRect(), x = e.clientX - b.left - geo.ox, y = e.clientY - b.top - geo.oy, c = Math.floor(x / geo.cw), r = Math.floor(y / geo.ch); return c >= 0 && c < geo.C && r >= 0 && r < geo.R ? [r, c] : null; };
    const paint = e => { const k = cell(e); if (!k) return; const [r, c] = k; if (s.grid[r][c] === s.cur) return; s.grid[r][c] = s.cur; if (s.preset !== 'custom') { s.preset = 'custom'; controls(); } draw(); results(); };
    cv.addEventListener('pointerdown', e => { painting = true; try { cv.setPointerCapture(e.pointerId); } catch (x) {} paint(e); });
    cv.addEventListener('pointermove', e => { if (painting) paint(e); });
    const stop = () => { if (painting) { painting = false; save(); } };
    cv.addEventListener('pointerup', stop); cv.addEventListener('pointercancel', stop);
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (el.offsetParent) draw(); }, 120); });
    if (shared) s.tip = false;
    render(true);
    if (shared) { const h = $('.bd-hint'); if (h) h.insertAdjacentHTML('afterbegin', '<span class="tipbox" style="display:block;margin:0 0 6px"><b>Shared design.</b> Someone sent you this pattern. Change anything you like: it saves as your own copy.</span>'); }
    return { redraw: () => draw() };
  }

  root.GKBoard = { mount, planEnd, planEdge, WOODS, encode, decode };
})(typeof globalThis !== 'undefined' ? globalThis : this);
