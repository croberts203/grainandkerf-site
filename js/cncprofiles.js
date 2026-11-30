/*
 * cncprofiles.js — CNC machines, bits, spindles and cutting "recipes" for Grain & Kerf.
 * Shared by the app and the website. Needs CL (cnclaser-core.js) for CL.feeds and CL.SPECIES.
 *
 *   GKCNC.MACHINES / BITS / SPINDLES / SOFTWARE / MATERIALS   catalogs for the drop-down menus
 *   GKCNC.recipe(profile, {bit, material, op, T})             feeds, speeds, passes and tabs for one job
 *   GKCNC.encode(profile) / decode(str)                        share a machine as a link (personal or club)
 *   GKCNC.readme(profile, plan, recipes)                       software-specific instructions for the CNC download
 */
(function (root) {
  'use strict';
  const CL = root.CL || (typeof require !== 'undefined' ? require('./cnclaser-core.js') : null);
  const G = {};
  const frac = v => { if (!isFinite(v)) return ''; let w = Math.floor(v + 1e-9), n = Math.round((v - w) * 16); if (n === 16) { w++; n = 0; } if (!n) return w + '"'; let d = 16; while (n % 2 === 0) { n /= 2; d /= 2; } return (w ? w + ' ' : '') + n + '/' + d + '"'; };

  // cut areas in inches (X × Y) as published; "set" means the size varies, so people type their own
  G.MACHINES = [
    ['shapeoko-std', 'Shapeoko 4 / Pro Standard', 17.5, 17.5, 'Carbide Motion (grbl)', 'cc'],
    ['shapeoko-xl', 'Shapeoko 4 / Pro XL', 33, 17.5, 'Carbide Motion (grbl)', 'cc'],
    ['shapeoko-xxl', 'Shapeoko 4 / Pro XXL', 33, 33, 'Carbide Motion (grbl)', 'cc'],
    ['shapeoko5-2x2', 'Shapeoko 5 Pro 2×2', 24.5, 24.5, 'Carbide Motion (grbl)', 'cc'],
    ['shapeoko5-4x4', 'Shapeoko 5 Pro 4×4', 48.7, 48.7, 'Carbide Motion (grbl)', 'cc'],
    ['onefinity-ww', 'Onefinity Woodworker', 32, 32, 'Onefinity controller', 'vcarve'],
    ['onefinity-jm', 'Onefinity Journeyman', 48, 32, 'Onefinity controller', 'vcarve'],
    ['onefinity-fm', 'Onefinity Foreman', 48, 48, 'Onefinity controller', 'vcarve'],
    ['longmill-30', 'Sienci LongMill MK2 30×30', 30, 30, 'gSender (grbl)', 'vcarve'],
    ['longmill-48', 'Sienci LongMill MK2 48×30', 48, 30, 'gSender (grbl)', 'vcarve'],
    ['longmill3-30', 'Sienci LongMill MK3 30×30', 32, 32, 'gSender (grbl)', 'vcarve'],
    ['longmill3-48', 'Sienci LongMill MK3 48×30', 49, 32, 'gSender (grbl)', 'vcarve'],
    ['xcarve', 'Inventables X-Carve (set your size)', 30, 30, 'Easel', 'easel'],
    ['xcarve-pro', 'Inventables X-Carve Pro (set your size)', 48, 24, 'Easel', 'easel'],
    ['genmitsu-3018', 'Genmitsu 3018 (set your size)', 11.8, 7, 'Candle / UGS (grbl)', 'vcarve'],
    ['genmitsu-4040', 'Genmitsu 4040 (set your size)', 15.7, 15.7, 'Candle / UGS (grbl)', 'vcarve'],
    ['shopbot-desktop', 'ShopBot Desktop (set your size)', 24, 18, 'ShopBot Control', 'vcarve'],
    ['shopbot-max', 'ShopBot Desktop MAX (set your size)', 36, 24, 'ShopBot Control', 'vcarve'],
    ['shopbot-prs', 'ShopBot PRS / PRSalpha 4×8', 96, 48, 'ShopBot Control', 'vcarve'],
    ['avid-4848', 'Avid CNC PRO 4×4 (set your size)', 48, 48, 'Mach4', 'vcarve'],
    ['avid-4896', 'Avid CNC PRO 4×8 (set your size)', 96, 48, 'Mach4', 'vcarve'],
    ['axiom', 'Axiom (set your size)', 24, 24, 'Axiom / RichAuto', 'vcarve'],
    ['laguna', 'Laguna (set your size)', 24, 36, 'Laguna controller', 'vcarve'],
    ['shark', 'Next Wave CNC Shark (set your size)', 25, 25, 'Next Wave controller', 'vcarve'],
    ['bobscnc', 'BobsCNC (set your size)', 24, 24, 'UGS (grbl)', 'vcarve'],
    ['club', 'Club or makerspace machine (set your size)', 96, 48, 'Club controller', 'vcarve'],
    ['other', 'Other machine (set your size)', 24, 24, 'Your controller', 'vcarve']
  ].map(([id, name, X, Y, ctrl, sw]) => ({ id, name, X, Y, ctrl, sw }));

  G.SOFTWARE = [
    ['vcarve', 'Vectric VCarve Desktop / Pro'], ['aspire', 'Vectric Aspire'], ['cut2d', 'Vectric Cut2D'], ['cc', 'Carbide Create'],
    ['easel', 'Easel'], ['fusion', 'Fusion 360'], ['carveco', 'Carveco'], ['other', 'Other CAM software']
  ].map(([id, name]) => ({ id, name }));

  // dial: approximate RPM at each number on the dial (from the router's manual); null = set RPM directly
  G.SPINDLES = [
    { id: 'makita', name: 'Makita RT0701C trim router (dial 1–6)', min: 10000, max: 30000, dial: [10000, 12000, 17000, 22000, 27000, 30000] },
    { id: 'ccr', name: 'Carbide Compact Router (dial 1–6)', min: 10000, max: 30000, dial: [10000, 12000, 17000, 22000, 27000, 30000], dialNote: 'about: check your router' },
    { id: 'dewalt611', name: 'DeWalt DWP611 trim router (dial 1–6)', min: 16000, max: 27000, dial: null },
    { id: 'router65', name: 'Other 65 mm trim router', min: 10000, max: 30000, dial: null },
    { id: 'vfd', name: 'Water- or air-cooled spindle (VFD) 1.5–2.2 kW', min: 8000, max: 24000, dial: null },
    { id: 'hsd', name: 'Industrial spindle (ShopBot, Avid, club)', min: 7000, max: 18000, dial: null }
  ];

  // type: CL.feeds bit types
  G.BITS = [
    ['e18', '1/8" upcut end mill, 2 flute', 'endmill', 0.125, 2], ['e14', '1/4" upcut end mill, 2 flute', 'endmill', 0.25, 2],
    ['d14', '1/4" downcut end mill, 2 flute', 'downcut', 0.25, 2], ['c14', '1/4" compression, 2 flute', 'compression', 0.25, 2],
    ['c38', '3/8" compression, 2 flute', 'compression', 0.375, 2], ['c12', '1/2" compression, 2 flute', 'compression', 0.5, 2],
    ['s14', '1/4" single flute (softwood, plastics)', 'endmill', 0.25, 1], ['b14', '1/4" ball nose', 'ballnose', 0.25, 2],
    ['v60', '60° V-bit, 1/2"', 'vbit', 0.5, 2], ['v90', '90° V-bit, 1/2"', 'vbit', 0.5, 2]
  ].map(([id, name, type, dia, fl]) => ({ id, name, type, dia, fl }));

  G.HOLD = [['tabs', 'Tabs (parts stay in the sheet)'], ['screws', 'Screws or brads into the spoil board'], ['tape', 'Double-sided tape'], ['vacuum', 'Vacuum table'], ['clamps', 'Clamps or T-track hold-downs']].map(([id, name]) => ({ id, name }));
  G.OPS = [['profile', 'Profile (cut out a part)'], ['pocket', 'Pocket or recess'], ['drill', 'Drill holes'], ['vcarve', 'V-carve or engrave']].map(([id, name]) => ({ id, name }));
  // plan woods that aren't in the feeds table use their nearest neighbour
  const MATMAP = { cedar: 'pine', birch: 'birchply', ply: 'birchply', hardboard: 'mdf', oak: 'redoak' };
  G.MATERIALS = (CL ? CL.SPECIES : []).map(s => ({ id: s.id, name: s.name })).concat([{ id: 'cedar', name: 'Western red cedar' }, { id: 'hardboard', name: 'Hardboard' }]);
  G.matFor = id => MATMAP[id] || id;

  G.blank = () => ({ id: 'm' + Date.now().toString(36), name: 'My CNC', kind: 'mine', machine: 'shapeoko-xxl', X: 33, Y: 33, software: 'vcarve', spindle: 'makita', rpm: 18000, maxFeed: 200, bit: 'e14', hold: 'tabs', post: '', notes: '' });
  G.machine = id => G.MACHINES.find(m => m.id === id) || G.MACHINES[G.MACHINES.length - 1];
  G.bit = id => G.BITS.find(b => b.id === id) || G.BITS[1];
  G.spindle = id => G.SPINDLES.find(s => s.id === id) || G.SPINDLES[3];
  G.software = id => G.SOFTWARE.find(s => s.id === id) || G.SOFTWARE[0];

  /* ---------- the recipe ---------- */
  G.recipe = function (pr, o) {
    const b = G.bit(o.bit || pr.bit), sp = G.spindle(pr.spindle), op = o.op || 'profile', T = +o.T || 0.75, mat = G.matFor(o.material || 'maple');
    const rpmIn = Math.max(sp.min, Math.min(sp.max, +pr.rpm || 18000));
    const f = CL.feeds({ species: mat, bit: op === 'vcarve' ? 'vbit' : b.type, dia: op === 'vcarve' ? 0.5 : b.dia, flutes: b.fl, rpm: rpmIn, maxFeed: +pr.maxFeed || 0 });
    const rpm = Math.max(sp.min, Math.min(sp.max, f.rpm));
    let dial = null; if (sp.dial) { let bi = 0; sp.dial.forEach((v, i) => { if (Math.abs(v - rpm) < Math.abs(sp.dial[bi] - rpm)) bi = i; }); dial = bi + 1; }
    const r = { bit: b, op, T, material: mat, rpm, dial, feed: f.feed, plunge: f.plunge, passDepth: f.passDepth, stepover: f.stepover, note: f.note, lines: [] };
    if (op === 'profile') {
      const depth = T + 0.015; r.cutDepth = depth; r.passes = Math.ceil(depth / f.passDepth - 1e-9);
      if (pr.hold === 'tabs') { r.tabH = Math.max(0.0625, Math.min(0.25, Math.round(T * 0.3 * 16) / 16)); r.tabW = b.dia >= 0.375 ? 0.5 : 0.375; }
      r.lines.push(`Cut depth ${frac(depth)} (stock + 1/64") in ${r.passes} pass${r.passes > 1 ? 'es' : ''} of about ${frac(depth / r.passes)}`);
      if (r.tabH) r.lines.push(`Tabs ${frac(r.tabH)} thick × ${frac(r.tabW)} long, 2 on small parts, 4 on big ones`);
      r.lines.push('Outside profiles cut outside the line, inside profiles (slots, cut-outs) inside it; cut the insides first');
    } else if (op === 'pocket') {
      r.lines.push(`Stepover ${f.stepover}% (${frac(b.dia * f.stepover / 100)}), pass depth ${frac(f.passDepth)}`);
      r.lines.push('Clear the pocket, then a finishing pass around the wall if your software offers one');
    } else if (op === 'drill') {
      r.peck = Math.max(0.0625, Math.round(b.dia * 16) / 16);
      r.lines.push(`Holes bigger than the bit: spiral or pocket them with the end mill. Smaller holes: drill (peck ${frac(r.peck)}) or mark the centre and drill on the drill press`);
    } else {
      r.feed = Math.round(f.feed * 0.6); r.plunge = Math.round(f.plunge * 0.6);
      r.lines.push('V-carve: let the software set the depth from the bit angle; flat depth 1/8" for big letters');
    }
    if (b.type === 'compression' && op === 'profile') r.lines.push('Compression bit: make the first pass at least the up-cut length (about 1/4") so the top edge stays clean');
    if (f.note) r.lines.push(f.note);
    return r;
  };

  /* ---------- share a machine as a link ---------- */
  const KEYS = ['name', 'kind', 'machine', 'X', 'Y', 'software', 'spindle', 'rpm', 'maxFeed', 'bit', 'hold', 'post', 'notes'];
  const b64e = s => (typeof btoa !== 'undefined' ? btoa(unescape(encodeURIComponent(s))) : Buffer.from(s, 'utf8').toString('base64')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const b64d = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return typeof atob !== 'undefined' ? decodeURIComponent(escape(atob(s))) : Buffer.from(s, 'base64').toString('utf8'); };
  G.encode = pr => b64e(JSON.stringify(KEYS.map(k => pr[k])));
  G.decode = str => { try { const a = JSON.parse(b64d(str)); if (!Array.isArray(a)) return null; const pr = G.blank(); KEYS.forEach((k, i) => { if (a[i] !== undefined && a[i] !== null) pr[k] = a[i]; });
    pr.name = String(pr.name || 'Shared CNC').slice(0, 60); pr.notes = String(pr.notes || '').slice(0, 400); pr.post = String(pr.post || '').slice(0, 80);
    pr.X = Math.max(4, Math.min(240, +pr.X || 24)); pr.Y = Math.max(4, Math.min(240, +pr.Y || 24)); pr.rpm = Math.max(1000, Math.min(60000, +pr.rpm || 18000)); pr.maxFeed = Math.max(10, Math.min(2000, +pr.maxFeed || 200));
    if (!G.MACHINES.some(m => m.id === pr.machine)) pr.machine = 'other'; if (!G.BITS.some(b => b.id === pr.bit)) pr.bit = 'e14'; if (!G.SPINDLES.some(s => s.id === pr.spindle)) pr.spindle = 'router65'; if (!G.SOFTWARE.some(s => s.id === pr.software)) pr.software = 'vcarve'; if (!G.HOLD.some(h => h.id === pr.hold)) pr.hold = 'tabs'; pr.kind = pr.kind === 'club' ? 'club' : 'mine';
    pr.id = 'm' + Date.now().toString(36); return pr; } catch (e) { return null; } };
  G.link = (pr, base) => (base || 'https://app.grainandkerf.com/') + '#cnc-add=' + G.encode(pr);

  /* ---------- the README that goes in the download ---------- */
  G.recipeText = (r, label) => `${label}\r\n    ${r.bit.name} · ${r.rpm.toLocaleString('en-US')} RPM${r.dial ? ' (router dial ' + r.dial + ')' : ''} · feed ${r.feed} in/min · plunge ${r.plunge} in/min${r.passDepth ? ' · pass depth ' + frac(r.passDepth) : ''}\r\n` + r.lines.map(l => '    - ' + l).join('\r\n');
  G.steps = function (pr) {
    const sw = pr.software, m = G.machine(pr.machine), post = pr.post || `the one for ${m.name.replace(/ \(set your size\)/, '')} in inches`;
    const V = ['Job Setup: single sided, size from the file (or your stock), thickness = your measured stock, units inches, XY datum to match how you zero the machine.',
      'File > Import Vectors: pick the DXF. Keep the layers.',
      'Select the INSIDE_PROFILE vectors: Profile Toolpath, Machine Vectors Inside. Then POCKET_PARTIAL: Pocket Toolpath at the depth in the list below. DRILL: Drilling Toolpath, or skip and drill by hand.',
      'Select OUTSIDE_PROFILE: Profile Toolpath, Outside, with Tabs. Leave LAYOUT_NO_CUT and STOCK alone.',
      'In each toolpath, edit the tool from your Tool Database and set Spindle Speed, Feed Rate, Plunge Rate and Pass Depth from the recipes below.',
      `Preview the toolpaths, then Save Toolpath(s) with post-processor ${post}.`];
    const C = ['New design: set stock size and thickness, units inches.', 'Import the SVG or DXF.', 'Contour toolpath on OUTSIDE_PROFILE (outside), with tabs; contour inside on INSIDE_PROFILE; pocket on POCKET_PARTIAL to the depth listed; drill or hand-drill DRILL.', 'Set the feeds and speeds from the recipes below in the tool settings.', 'Simulate, then save the G-code and run it in Carbide Motion.'];
    const E = ['Import the SVG (Import > SVG).', 'Set material and thickness to your measured stock, and the bit to match the recipe.', 'Set each path: OUTSIDE_PROFILE = outline, cut outside path, full depth; INSIDE_PROFILE = outline, cut inside; POCKET_PARTIAL = fill at the depth listed. Delete LAYOUT_NO_CUT.', 'Add tabs, set Cut Settings (feed, plunge, depth per pass) from the recipes below, preview, carve.'];
    const F = ['New design: Insert > DXF (inches).', 'Manufacture: 2D Contour on OUTSIDE_PROFILE (with tabs) and INSIDE_PROFILE, 2D Pocket on POCKET_PARTIAL, Drill on DRILL.', 'Set feeds, speeds and multiple depths from the recipes below.', `Simulate, then Post Process with ${post}.`];
    return sw === 'cc' ? C : sw === 'easel' ? E : sw === 'fusion' ? F : sw === 'cut2d' || sw === 'aspire' || sw === 'vcarve' ? V : ['Import the DXF or SVG and keep the layers.', 'Profile OUTSIDE_PROFILE outside with tabs, INSIDE_PROFILE inside, pocket POCKET_PARTIAL, drill DRILL. Skip LAYOUT_NO_CUT and STOCK.', 'Use the feeds and speeds from the recipes below.', `Post-process for ${m.ctrl}.`];
  };
  G.readme = function (pr, plan, mats, tooBig) {
    const m = G.machine(pr.machine), sp = G.spindle(pr.spindle), sw = G.software(pr.software), b = G.bit(pr.bit);
    const out = [`${plan.name}: CNC files for ${pr.name}`, '', `Machine: ${m.name.replace(/ \(set your size\)/, '')}, cut area ${frac(+pr.X)} x ${frac(+pr.Y)}`, `Software: ${sw.name}   Controller: ${m.ctrl}   Spindle: ${sp.name}`, `Bit: ${b.name}   Hold-down: ${(G.HOLD.find(h => h.id === pr.hold) || {}).name || ''}`];
    if (pr.notes) out.push(`Notes: ${pr.notes}`);
    out.push('', `STEPS IN ${sw.name.toUpperCase()}`); G.steps(pr).forEach((s, i) => out.push(`  ${i + 1}. ${s}`));
    out.push('', 'RECIPES FOR THIS PLAN (starting points: listen to the cut and adjust)');
    for (const x of mats) { out.push(G.recipeText(G.recipe(pr, { bit: pr.bit, material: x.material, op: 'profile', T: x.T }), `  ${x.label}, profile cut:`)); if (x.pocket) out.push(G.recipeText(G.recipe(pr, { bit: pr.bit, material: x.material, op: 'pocket', T: x.T }), `  ${x.label}, pockets:`)); }
    if (tooBig.length) out.push('', `TOO BIG FOR THIS MACHINE'S ${frac(+pr.X)} x ${frac(+pr.Y)} CUT AREA (cut these on the table saw, or tile them in your software):`, ...tooBig.map(s => '  ' + s));
    return out;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = G; else root.GKCNC = G;
})(typeof globalThis !== 'undefined' ? globalThis : this);
