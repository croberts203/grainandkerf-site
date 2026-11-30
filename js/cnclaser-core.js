/*
 * cnclaser-core.js — CNC & Laser export core for the Woodworking Plans app.
 * Pure JavaScript, no dependencies, no DOM. Works in the browser and in Expo/React Native.
 *
 * Geometry model: units are INCHES, origin top-left, y grows DOWN (screen/SVG convention).
 *   shape = { pts: [[x,y], ...], closed: true|false }
 *   layer = { name: 'CUT', lb: 2, shapes: [...] }   // lb = LightBurn layer index (C00, C01, C02 ...)
 * DXF and LightBurn outputs are flipped to y-up automatically.
 *
 * Exports: textStrokes, textWidth, roundRect, circle, rect, nest, cutListCSV,
 *          toSVG, toDXF, toLBRN2, zip, SPECIES, feeds, laserStart, LB_COLORS
 */
(function (root) {
  'use strict';
  const CL = {};

  /* ---------- LightBurn palette (layer index -> colour); SVG strokes use these so LightBurn maps layers ---------- */
  const LB_COLORS = ['#000000', '#0000FF', '#FF0000', '#00E000', '#D0D000', '#FF8000', '#00E0E0', '#FF00FF'];
  const DXF_ACI = [7, 5, 1, 3, 2, 30, 4, 6]; // matching AutoCAD colour indexes
  CL.LB_COLORS = LB_COLORS;

  /* ---------- Single-line stroke font (4 x 6 grid, y up). Engraves cleanly with a V-bit or a laser line pass ---------- */
  const G = {
    A: '0,0 2,6 4,0|0.7,2 3.3,2', B: '0,0 0,6 3,6 4,5 4,4 3,3 0,3|3,3 4,2 4,1 3,0 0,0',
    C: '4,5 3,6 1,6 0,5 0,1 1,0 3,0 4,1', D: '0,0 0,6 2.5,6 4,4.5 4,1.5 2.5,0 0,0',
    E: '4,6 0,6 0,0 4,0|0,3 3,3', F: '4,6 0,6 0,0|0,3 3,3',
    G: '4,5 3,6 1,6 0,5 0,1 1,0 3,0 4,1 4,3 2,3', H: '0,0 0,6|4,0 4,6|0,3 4,3',
    I: '1,6 3,6|2,6 2,0|1,0 3,0', J: '4,6 4,1 3,0 1,0 0,1', K: '0,0 0,6|4,6 0,2|1.3,3.3 4,0',
    L: '0,6 0,0 4,0', M: '0,0 0,6 2,3 4,6 4,0', N: '0,0 0,6 4,0 4,6',
    O: '1,0 0,1 0,5 1,6 3,6 4,5 4,1 3,0 1,0', P: '0,0 0,6 3,6 4,5 4,4 3,3 0,3',
    Q: '1,0 0,1 0,5 1,6 3,6 4,5 4,1 3,0 1,0|2.5,1.5 4,0', R: '0,0 0,6 3,6 4,5 4,4 3,3 0,3|2,3 4,0',
    S: '4,5 3,6 1,6 0,5 0,4 1,3 3,3 4,2 4,1 3,0 1,0 0,1', T: '0,6 4,6|2,6 2,0',
    U: '0,6 0,1 1,0 3,0 4,1 4,6', V: '0,6 2,0 4,6', W: '0,6 1,0 2,4 3,0 4,6',
    X: '0,0 4,6|0,6 4,0', Y: '0,6 2,3 4,6|2,3 2,0', Z: '0,6 4,6 0,0 4,0',
    0: '1,0 0,1 0,5 1,6 3,6 4,5 4,1 3,0 1,0|0.5,0.8 3.5,5.2', 1: '1,5 2,6 2,0|1,0 3,0',
    2: '0,5 1,6 3,6 4,5 4,4 0,0 4,0', 3: '0,5 1,6 3,6 4,5 4,4 3,3 4,2 4,1 3,0 1,0 0,1|1.5,3 3,3',
    4: '3,0 3,6 0,2 4,2', 5: '4,6 0,6 0,3 3,3 4,2 4,1 3,0 0,0',
    6: '4,5 3,6 1,6 0,5 0,1 1,0 3,0 4,1 4,2 3,3 0,3', 7: '0,6 4,6 1,0',
    8: '1,3 0,4 0,5 1,6 3,6 4,5 4,4 3,3 1,3 0,2 0,1 1,0 3,0 4,1 4,2 3,3',
    9: '4,3 1,3 0,4 0,5 1,6 3,6 4,5 4,1 3,0 1,0 0,1',
    '&': '4,0 1,4 1,5 2,6 3,5 3,4 0,2 0,1 1,0 2,0 4,2', '-': '1,3 3,3', '+': '1,3 3,3|2,2 2,4',
    '.': '1.8,0 2.2,0 2.2,0.4 1.8,0.4 1.8,0', ',': '2,0.5 1.5,-1', "'": '2,6 2,4.5', '"': '1.5,6 1.5,4.5|2.5,6 2.5,4.5',
    '!': '2,6 2,1.5|2,0.4 2,0', '?': '0,5 1,6 3,6 4,5 4,4 2,3 2,1.5|2,0.4 2,0', '/': '0,0 4,6',
    ':': '2,4 2,3.6|2,0.4 2,0', '#': '1,0 1.6,6|2.6,0 3.2,6|0,2 4,2|0.3,4 4.3,4', '(': '2.5,6 1.5,4.5 1.5,1.5 2.5,0', ')': '1.5,6 2.5,4.5 2.5,1.5 1.5,0'
  };
  const GLYPH = {};
  for (const k in G) GLYPH[k] = G[k].split('|').map(s => s.trim().split(' ').map(p => p.split(',').map(Number)));
  const ADV = 5.5, GAP = 1.5;

  CL.textWidth = (str, h) => { const n = String(str).length; return n ? (n * ADV - GAP) * h / 6 : 0; };
  /** Text as open polylines. (x,y) = anchor at baseline; align 'left' | 'center' | 'right'. h = cap height. */
  CL.textStrokes = function (str, x, y, h, align) {
    str = String(str).toUpperCase();
    const s = h / 6, w = CL.textWidth(str, h);
    let x0 = align === 'left' ? x : align === 'right' ? x - w : x - w / 2;
    const out = [];
    for (const ch of str) {
      const g = GLYPH[ch];
      if (g) for (const stroke of g) out.push({ pts: stroke.map(([gx, gy]) => [x0 + gx * s, y - gy * s]), closed: false });
      x0 += ADV * s;
    }
    return out;
  };
  CL.hasGlyph = ch => ch === ' ' || !!GLYPH[String(ch).toUpperCase()];

  /* ---------- Primitive shapes (closed) ---------- */
  CL.rect = (x, y, w, h) => ({ pts: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], closed: true });
  CL.roundRect = function (x, y, w, h, r, seg) {
    r = Math.max(0, Math.min(r, w / 2, h / 2)); seg = seg || 12;
    if (r === 0) return CL.rect(x, y, w, h);
    const pts = [], cs = [[x + w - r, y + r, -90], [x + w - r, y + h - r, 0], [x + r, y + h - r, 90], [x + r, y + r, 180]];
    for (const [cx, cy, a0] of cs) for (let i = 0; i <= seg; i++) {
      const a = (a0 + 90 * i / seg) * Math.PI / 180; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
    return { pts, closed: true };
  };
  CL.circle = function (cx, cy, r, seg) {
    seg = seg || 96; const pts = [];
    for (let i = 0; i < seg; i++) { const a = 2 * Math.PI * i / seg; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
    return { pts, closed: true };
  };

  /* ---------- Sheet nesting (shelf, first-fit decreasing, grain aware) ----------
   * parts: [{name, qty, L, W, T, grain}]  L = length along grain (placed along the sheet's long side when grain=true)
   * opts:  {sheetL, sheetW, spacing, margin}   spacing = gap between parts (use bit diameter + a little)
   * returns {sheets:[{T, L, W, parts:[{name,x,y,w,h,rot}], yield}], oversize:[names]}
   */
  CL.nest = function (parts, opts) {
    const SL = +opts.sheetL, SW = +opts.sheetW, sp = +opts.spacing || 0, m = +opts.margin || 0;
    const uL = SL - 2 * m, uW = SW - 2 * m;
    const byT = {}, oversize = [];
    for (const p of parts) {
      const q = Math.max(0, Math.round(+p.qty || 0)), L = +p.L, W = +p.W;
      if (!(L > 0 && W > 0)) continue;
      const fitsA = L <= uL && W <= uW, fitsB = !p.grain && W <= uL && L <= uW;
      for (let i = 0; i < q; i++) {
        const name = q > 1 ? p.name + ' ' + (i + 1) : p.name;
        if (!fitsA && !fitsB) { oversize.push(name); continue; }
        (byT[p.T] = byT[p.T] || []).push({ name, L, W, grain: !!p.grain, fitsA, fitsB });
      }
    }
    const sheets = [];
    for (const T of Object.keys(byT).sort((a, b) => b - a)) {
      const list = byT[T].sort((a, b) => Math.max(b.W, b.grain ? 0 : b.L) - Math.max(a.W, a.grain ? 0 : a.L) || b.L * b.W - a.L * a.W);
      const mine = [];
      for (const it of list) {
        const orients = [];
        if (it.fitsA) orients.push([it.L, it.W, false]);
        if (it.fitsB) orients.push([it.W, it.L, true]);
        let done = false;
        // 1) existing shelf
        for (const sh of mine) { for (const shelf of sh.shelves) { for (const [w, h, rot] of orients) {
          if (h <= shelf.h + 1e-9 && shelf.x + w <= uL + 1e-9) { sh.parts.push({ name: it.name, x: m + shelf.x, y: m + shelf.y, w, h, rot }); shelf.x += w + sp; done = true; break; }
        } if (done) break; } if (done) break; }
        // 2) new shelf on an existing sheet (lowest height orientation that fits)
        if (!done) for (const sh of mine) {
          const o = orients.slice().sort((a, b) => a[1] - b[1]).find(([w, h]) => sh.nextY + h <= uW + 1e-9 && w <= uL);
          if (o) { const [w, h, rot] = o; sh.shelves.push({ y: sh.nextY, h, x: w + sp }); sh.parts.push({ name: it.name, x: m, y: m + sh.nextY, w, h, rot }); sh.nextY += h + sp; done = true; break; }
        }
        // 3) new sheet
        if (!done) {
          const [w, h, rot] = orients.slice().sort((a, b) => a[1] - b[1])[0];
          const sh = { T: +T, L: SL, W: SW, parts: [{ name: it.name, x: m, y: m, w, h, rot }], shelves: [{ y: 0, h, x: w + sp }], nextY: h + sp };
          mine.push(sh);
        }
      }
      for (const sh of mine) { const a = sh.parts.reduce((s, p) => s + p.w * p.h, 0); sheets.push({ T: sh.T, L: SL, W: SW, parts: sh.parts, yield: a / (SL * SW) }); }
    }
    return { sheets, oversize };
  };

  CL.cutListCSV = function (parts) {
    const q = v => '"' + String(v).replace(/"/g, '""') + '"';
    return ['Part,Qty,Length (in),Width (in),Thickness (in),Grain'].concat(parts.map(p => [q(p.name), p.qty, p.L, p.W, p.T, p.grain ? 'Yes' : 'No'].join(','))).join('\r\n') + '\r\n';
  };

  /* ---------- Lumber shopping list ----------
   * parts: [{name, qty, L, W, T, m, grain, sp}]  m: 'ply' | 'mdf' | 'hardboard' | 'solid' | '2x4' | '2x6' | ...
   * Sheet goods are nested on 48 x 96 sheets; solid wood is totalled in board feet (rough thickness, +waste);
   * dimensional lumber is packed into 8 ft sticks (first-fit decreasing, saw kerf between cuts).
   */
  const roughT = t => t <= 0.8 ? 1 : t <= 1.05 ? 1.25 : t <= 1.3 ? 1.5 : t <= 1.8 ? 2 : t <= 2.8 ? 3 : t + 0.25;
  CL.boardFeet = (T, W, L, qty) => roughT(T) * W * L * (qty || 1) / 144;
  CL.shopping = function (parts, defaultSp, opts) {
    opts = Object.assign({ waste: 0.2, stick: 96, kerf: 0.125, sheetL: 96, sheetW: 48 }, opts);
    const sheetsBy = {}, lumber = {}, dims = {};
    for (const p of parts) {
      const q = Math.max(0, Math.round(+p.qty || 0)); if (!q) continue;
      if (/^(ply|mdf|hardboard)$/.test(p.m)) (sheetsBy[p.m + '|' + p.T] = sheetsBy[p.m + '|' + p.T] || []).push(p);
      else if (/^\d+x\d+$/.test(p.m)) for (let i = 0; i < q; i++) (dims[p.m] = dims[p.m] || []).push({ name: p.name, L: +p.L });
      else { const sp = p.sp || defaultSp; lumber[sp] = (lumber[sp] || 0) + CL.boardFeet(+p.T, +p.W, +p.L, q); }
    }
    const sheets = Object.entries(sheetsBy).map(([k, list]) => {
      const [m, T] = k.split('|'), r = CL.nest(list.map(p => Object.assign({}, p, { T: 0 })), { sheetL: opts.sheetL + opts.kerf * 2, sheetW: opts.sheetW + opts.kerf * 2, spacing: opts.kerf, margin: 0 }); // a hair over nominal: rips like 2 × 24" on a 48" sheet come out a kerf under
      const area = list.reduce((a, p) => a + p.L * p.W * p.qty, 0);
      return { m, T: +T, count: r.sheets.length, used: area / (opts.sheetL * opts.sheetW), oversize: r.oversize };
    });
    const sticks = Object.entries(dims).map(([m, cuts]) => {
      cuts.sort((a, b) => b.L - a.L); const bins = [], over = [];
      for (const c of cuts) {
        if (c.L > opts.stick) { over.push(c.name); continue; }
        const b = bins.find(b => b.left >= c.L + (b.cuts.length ? opts.kerf : 0));
        if (b) { b.left -= c.L + (b.cuts.length ? opts.kerf : 0); b.cuts.push(c); } else bins.push({ left: opts.stick - c.L, cuts: [c] });
      }
      return { m, count: bins.length, plan: bins.map(b => b.cuts.map(c => c.L)), oversize: over };
    });
    return { sheets, lumber: Object.entries(lumber).map(([sp, bf]) => ({ sp, bf: bf * (1 + opts.waste) })), sticks };
  };

  /* ---------- Minimal PDF writer (Helvetica, text + rectangles + lines), US Letter by default ----------
   * pages: [[op, ...]]  ops: {t:'text', x, y, size, s, bold, color:[r,g,b]} | {t:'rect', x, y, w, h, fill:[r,g,b], stroke:[r,g,b], lw} | {t:'line', x1, y1, x2, y2, color, lw}
   * coordinates in points from the TOP-left (converted to PDF bottom-left here). Returns Uint8Array.
   */
  const WIN = { 0x2013: 0x96, 0x2014: 0x97, 0x2018: 0x91, 0x2019: 0x92, 0x201C: 0x93, 0x201D: 0x94, 0x2022: 0x95, 0x2026: 0x85, 0x203A: 0x9B, 0x2039: 0x8B, 0x2122: 0x99 };
  const latin = s => { let o = ''; for (const ch of String(s)) { const c = ch.codePointAt(0); o += c < 256 ? ch : WIN[c] ? String.fromCharCode(WIN[c]) : c === 0x2192 ? '>' : c === 0x2212 ? '-' : c === 0x2032 ? "'" : c === 0x2033 ? '"' : '?'; } return o; };
  const pesc = s => latin(s).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  CL.textW = (s, size, bold) => { let w = 0; for (const ch of String(s)) w += ch === ' ' ? 0.278 : /[il.,:;'|!]/.test(ch) ? 0.25 : /[mwMW]/.test(ch) ? 0.85 : /[A-Z0-9]/.test(ch) ? 0.66 : /[ft]/.test(ch) ? 0.3 : /[rj]/.test(ch) ? 0.36 : 0.53; return w * size * (bold ? 1.06 : 1); };
  CL.wrap = (s, size, width, bold) => { const out = []; let line = ''; for (const w of String(s).split(/\s+/)) { const t = line ? line + ' ' + w : w; if (CL.textW(t, size, bold) > width && line) { out.push(line); line = w; } else line = t; } if (line) out.push(line); return out; };
  CL.pdf = function (pages, opts) {
    opts = Object.assign({ W: 612, H: 792, title: 'Plan' }, opts);
    const f = n => (Math.round(n * 100) / 100).toString(), col = c => c.map(v => f(v)).join(' ');
    const objs = []; const add = s => { objs.push(s); return objs.length; };
    const cat = add(''), pagesId = add(''), f1 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'), f2 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    const kids = [];
    for (const ops of pages) {
      let c = '';
      for (const o of ops) {
        if (o.t === 'rect') { c += 'q '; if (o.lw) c += f(o.lw) + ' w '; if (o.fill) c += col(o.fill) + ' rg '; if (o.stroke) c += col(o.stroke) + ' RG '; c += `${f(o.x)} ${f(opts.H - o.y - o.h)} ${f(o.w)} ${f(o.h)} re ${o.fill && o.stroke ? 'B' : o.fill ? 'f' : 'S'} Q\n`; }
        else if (o.t === 'line') c += `q ${f(o.lw || 0.5)} w ${col(o.color || [0, 0, 0])} RG ${f(o.x1)} ${f(opts.H - o.y1)} m ${f(o.x2)} ${f(opts.H - o.y2)} l S Q\n`;
        else if (o.t === 'text') c += `BT /${o.bold ? 'F2' : 'F1'} ${f(o.size)} Tf ${col(o.color || [0, 0, 0])} rg ${f(o.x)} ${f(opts.H - o.y)} Td (${pesc(o.s)}) Tj ET\n`;
      }
      const cs = add(`<< /Length ${latin(c).length} >>\nstream\n${c}endstream`);
      kids.push(add(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${opts.W} ${opts.H}] /Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R >> >> /Contents ${cs} 0 R >>`));
    }
    objs[cat - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
    objs[pagesId - 1] = `<< /Type /Pages /Kids [${kids.map(k => k + ' 0 R').join(' ')}] /Count ${kids.length} >>`;
    const info = add(`<< /Title (${pesc(opts.title)}) /Producer (Woodworking Plans) >>`);
    let out = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'; const offs = [];
    objs.forEach((o, i) => { offs.push(out.length); out += `${i + 1} 0 obj\n${latin(o)}\nendobj\n`; });
    const xref = out.length;
    out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offs.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('');
    out += `trailer\n<< /Size ${objs.length + 1} /Root ${cat} 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
    const b = new Uint8Array(out.length); for (let i = 0; i < out.length; i++) b[i] = out.charCodeAt(i) & 255; return b;
  };

  /* ---------- Writers ---------- */
  const f = n => (Math.round(n * 10000) / 10000).toString();
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));

  /** SVG in real inches. VCarve and LightBurn both read the physical size; groups become layers; strokes use LightBurn colours. */
  CL.toSVG = function (W, H, layers, opts) {
    opts = opts || {};
    let s = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" width="${f(W)}in" height="${f(H)}in" viewBox="0 0 ${f(W)} ${f(H)}">\n`;
    if (opts.title) s += `<title>${esc(opts.title)}</title>\n`;
    for (const L of layers) {
      const col = LB_COLORS[L.lb % LB_COLORS.length];
      s += `<g id="${esc(L.name)}" inkscape:groupmode="layer" inkscape:label="${esc(L.name)}" fill="none" stroke="${col}" stroke-width="${opts.preview ? (L.sw || 0.03) : 0.01}" stroke-linecap="round" stroke-linejoin="round">\n`;
      for (const sh of L.shapes) {
        const d = sh.pts.map((p, i) => (i ? 'L' : 'M') + f(p[0]) + ' ' + f(p[1])).join('') + (sh.closed ? 'Z' : '');
        s += `<path d="${d}"/>\n`;
      }
      s += '</g>\n';
    }
    return s + '</svg>\n';
  };

  /** DXF R12, inches, y-up. Each shape is a POLYLINE (closed flag for closed shapes) on its named layer. */
  CL.toDXF = function (W, H, layers) {
    const o = [];
    const g = (c, v) => o.push(String(c), String(v));
    g(0, 'SECTION'); g(2, 'HEADER'); g(9, '$ACADVER'); g(1, 'AC1009'); g(9, '$INSUNITS'); g(70, 1);
    g(9, '$EXTMIN'); g(10, 0); g(20, 0); g(30, 0); g(9, '$EXTMAX'); g(10, f(W)); g(20, f(H)); g(30, 0); g(0, 'ENDSEC');
    g(0, 'SECTION'); g(2, 'ENTITIES');
    for (const L of layers) {
      const lay = L.name.replace(/[^A-Za-z0-9_-]/g, '_'), aci = DXF_ACI[L.lb % DXF_ACI.length];
      for (const sh of L.shapes) {
        g(0, 'POLYLINE'); g(8, lay); g(62, aci); g(66, 1); g(10, 0); g(20, 0); g(30, 0); g(70, sh.closed ? 1 : 0);
        for (const [x, y] of sh.pts) { g(0, 'VERTEX'); g(8, lay); g(10, f(x)); g(20, f(H - y)); g(30, 0); }
        g(0, 'SEQEND'); g(8, lay);
      }
    }
    g(0, 'ENDSEC'); g(0, 'EOF');
    return o.join('\r\n') + '\r\n';
  };

  /**
   * LightBurn project (.lbrn2), millimetres, y-up.
   * settings: { [lbIndex]: {name, type:'Cut'|'Scan', speedMMmin, power, minPower, passes, interval} }
   */
  CL.toLBRN2 = function (W, H, layers, settings) {
    const MM = 25.4, used = [...new Set(layers.filter(l => l.shapes.length).map(l => l.lb))];
    let s = '<?xml version="1.0" encoding="UTF-8"?>\n<LightBurnProject AppVersion="1.7.00" FormatVersion="1" MaterialHeight="0" MirrorX="False" MirrorY="False">\n    <Thumbnail Source=""/>\n';
    for (const i of used) {
      const c = Object.assign({ name: 'C' + String(i).padStart(2, '0'), type: 'Cut', speedMMmin: 600, power: 50, minPower: 0, passes: 1, interval: 0.1 }, settings && settings[i]);
      s += `    <CutSetting type="${c.type === 'Scan' ? 'Scan' : 'Cut'}">\n` +
        `        <index Value="${i}"/>\n        <name Value="${esc(c.name)}"/>\n` +
        `        <minPower Value="${f(c.minPower)}"/>\n        <maxPower Value="${f(c.power)}"/>\n` +
        `        <minPower2 Value="${f(c.minPower)}"/>\n        <maxPower2 Value="${f(c.power)}"/>\n` +
        `        <speed Value="${f(c.speedMMmin / 60)}"/>\n        <numPasses Value="${Math.max(1, Math.round(c.passes))}"/>\n` +
        (c.type === 'Scan' ? `        <interval Value="${f(c.interval)}"/>\n` : '') +
        `        <priority Value="${i}"/>\n    </CutSetting>\n`;
    }
    for (const L of layers) for (const sh of L.shapes) {
      const v = sh.pts.map(([x, y]) => `V${f(x * MM)} ${f((H - y) * MM)}`).join('');
      const n = sh.pts.length; let p = '';
      for (let k = 0; k < n - 1; k++) p += `L${k} ${k + 1}`;
      if (sh.closed && n > 2) p += `L${n - 1} 0`;
      s += `    <Shape Type="Path" CutIndex="${L.lb}">\n        <XForm>1 0 0 1 0 0</XForm>\n        <VertList>${v}</VertList>\n        <PrimList>${p}</PrimList>\n    </Shape>\n`;
    }
    return s + '</LightBurnProject>\n';
  };

  /* ---------- ZIP (stored, no compression) so several files download as one ---------- */
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const utf8 = s => { if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(s); const b = unescape(encodeURIComponent(s)); const a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
  /** files: [{name, text}] -> Uint8Array of a .zip */
  CL.zip = function (files) {
    const d = new Date(), time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1),
      date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    const chunks = [], central = []; let off = 0;
    const u16 = v => [v & 255, (v >>> 8) & 255], u32 = v => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
    for (const fl of files) {
      const name = utf8(fl.name), data = typeof fl.text === 'string' ? utf8(fl.text) : fl.text, crc = crc32(data);
      const common = [...u16(20), ...u16(0x0800), ...u16(0), ...u16(time), ...u16(date), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(name.length), ...u16(0)];
      const local = new Uint8Array([...u32(0x04034b50), ...common]);
      chunks.push(local, name, data);
      central.push(new Uint8Array([...u32(0x02014b50), ...u16(20), ...common, ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(off)]), name);
      off += local.length + name.length + data.length;
    }
    const cSize = central.reduce((s, c) => s + c.length, 0);
    const end = new Uint8Array([...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(files.length), ...u16(files.length), ...u32(cSize), ...u32(off), ...u16(0)]);
    const all = chunks.concat(central, [end]), out = new Uint8Array(all.reduce((s, c) => s + c.length, 0));
    let p = 0; for (const c of all) { out.set(c, p); p += c.length; }
    return out;
  };

  /* ---------- Species (Janka hardness, lbf) ---------- */
  CL.SPECIES = [
    { id: 'basswood', name: 'Basswood', janka: 410, tone: 'light' },
    { id: 'pine', name: 'Eastern white pine', janka: 380, tone: 'light' },
    { id: 'poplar', name: 'Poplar', janka: 540, tone: 'light' },
    { id: 'alder', name: 'Red alder', janka: 590, tone: 'light' },
    { id: 'mahogany', name: 'Genuine mahogany', janka: 800, tone: 'medium' },
    { id: 'cherry', name: 'Black cherry', janka: 950, tone: 'medium' },
    { id: 'walnut', name: 'Black walnut', janka: 1010, tone: 'dark' },
    { id: 'redoak', name: 'Red oak', janka: 1290, tone: 'medium' },
    { id: 'ash', name: 'White ash', janka: 1320, tone: 'light' },
    { id: 'whiteoak', name: 'White oak', janka: 1360, tone: 'medium' },
    { id: 'maple', name: 'Hard maple', janka: 1450, tone: 'light' },
    { id: 'hickory', name: 'Hickory', janka: 1820, tone: 'light' },
    { id: 'purpleheart', name: 'Purpleheart', janka: 2520, tone: 'dark' },
    { id: 'birchply', name: 'Baltic birch plywood', janka: 1260, tone: 'light', sheet: 'ply' },
    { id: 'mdf', name: 'MDF', janka: 900, tone: 'medium', sheet: 'mdf' }
  ];
  const sp = id => CL.SPECIES.find(s => s.id === id) || CL.SPECIES[5];
  const hardClass = s => s.sheet === 'mdf' ? 'mdf' : s.sheet === 'ply' ? 'ply' : s.janka < 700 ? 'soft' : s.janka < 1200 ? 'medium' : s.janka < 1600 ? 'hard' : 'veryhard';

  /* ---------- CNC feeds & speeds (starting points for the VCarve tool database) ----------
   * in: {species, dia (in), flutes, rpm, bit:'endmill'|'downcut'|'compression'|'ballnose'|'vbit', maxFeed (ipm)}
   */
  const CHIP = [[0.0625, 0.001], [0.125, 0.0025], [0.25, 0.005], [0.375, 0.008], [0.5, 0.012]];
  const chipBase = d => { if (d <= CHIP[0][0]) return CHIP[0][1] * d / CHIP[0][0]; for (let i = 1; i < CHIP.length; i++) if (d <= CHIP[i][0]) { const [a, ca] = CHIP[i - 1], [b, cb] = CHIP[i]; return ca + (cb - ca) * (d - a) / (b - a); } return CHIP[CHIP.length - 1][1]; };
  const CHIP_F = { soft: 1.15, medium: 1.0, hard: 0.85, veryhard: 0.75, ply: 0.95, mdf: 1.1 };
  const DOC_F = { soft: 1.0, medium: 0.75, hard: 0.5, veryhard: 0.4, ply: 0.75, mdf: 1.0 };
  CL.feeds = function (o) {
    const s = sp(o.species), hc = hardClass(s), dia = +o.dia, fl = Math.max(1, +o.flutes || 2);
    let rpm = +o.rpm || 18000, bit = o.bit || 'endmill';
    const effDia = bit === 'vbit' ? Math.min(dia, 0.25) * 0.8 : dia;
    const chip = chipBase(effDia) * CHIP_F[hc] * (bit === 'downcut' ? 0.9 : 1);
    let feed = rpm * fl * chip, note = '';
    const maxFeed = +o.maxFeed || 0;
    if (maxFeed && feed > maxFeed) { const r2 = Math.max(8000, Math.round(maxFeed / (fl * chip) / 500) * 500); note = `Feed capped by your machine: run ${r2.toLocaleString()} RPM to keep the chip load.`; rpm = r2; feed = Math.min(maxFeed, rpm * fl * chip); }
    let doc = dia * DOC_F[hc];
    if (bit === 'ballnose') doc = dia * 0.25;
    if (bit === 'compression') doc = Math.max(doc, 0.25);
    const stepover = bit === 'ballnose' ? 10 : bit === 'vbit' ? null : 40;
    return {
      hardness: hc, rpm, chipload: chip, feed: Math.round(feed), plunge: Math.round(feed * (hc === 'soft' ? 0.5 : 0.35)),
      passDepth: bit === 'vbit' ? null : Math.round(doc * 1000) / 1000, stepover, minFeed: Math.round(feed * 0.7), note
    };
  };

  /* ---------- Laser starting points (always confirm with LightBurn's Material Test) ----------
   * in: {type:'diode'|'co2', watts, op:'line'|'fill'|'cut', species, thicknessMM}
   * out: {speedMMmin, power, passes, interval, layerType, notes:[]}
   */
  const DENS = { soft: 0.85, medium: 1.0, hard: 1.15, veryhard: 1.3, ply: 1.0, mdf: 1.1 };
  CL.laserStart = function (o) {
    const s = sp(o.species), hc = hardClass(s), dens = DENS[hc], W = Math.max(1, +o.watts || 10), t = Math.max(0.5, +o.thicknessMM || 3);
    const cap = v => Math.round(Math.min(100, Math.max(5, v)));
    let r;
    if (o.type === 'co2') {
      const k = W / 40;
      if (o.op === 'line') r = { speedMMmin: 100 * 60 * Math.min(2, k), power: cap(20 * dens), passes: 1 };
      else if (o.op === 'fill') r = { speedMMmin: 300 * 60 * Math.min(1.7, k), power: cap(25 * dens), passes: 1 };
      else { const passes = t > 6 ? 2 : 1; r = { speedMMmin: Math.max(3, 15 * k * 3 / t * passes / dens) * 60, power: cap(65), passes }; }
    } else {
      const k = W / 10;
      if (o.op === 'line') r = { speedMMmin: Math.min(6000, 1500 * k), power: cap(45 * dens), passes: 1 };
      else if (o.op === 'fill') r = { speedMMmin: Math.min(9000, 3000 * k), power: cap(55 * dens), passes: 1 };
      else r = { speedMMmin: W >= 20 ? 400 : 300, power: 100, passes: Math.max(1, Math.ceil(t * dens * 10 / W * (W >= 20 ? 0.75 : 1))) };
    }
    r.speedMMmin = Math.round(r.speedMMmin / 10) * 10;
    r.interval = 0.1; r.layerType = o.op === 'fill' ? 'Scan' : 'Cut';
    r.notes = [];
    if (s.tone === 'dark' && o.op !== 'cut') r.notes.push(`${s.name} is dark, so engraving contrast is low. Mask the board or try lower power for a lighter tone.`);
    if (s.tone === 'light' && o.op !== 'cut') r.notes.push(`${s.name} is light, so you'll get strong contrast. Start lower on power if it scorches.`);
    if (o.op === 'cut' && o.type !== 'co2' && t > 6) r.notes.push('That is thick for a diode laser. A CNC profile cut will be faster and cleaner.');
    if (s.sheet === 'mdf') r.notes.push('MDF gives off formaldehyde when burned. Run your exhaust.');
    return r;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = CL; else root.CL = CL;
})(typeof globalThis !== 'undefined' ? globalThis : this);
