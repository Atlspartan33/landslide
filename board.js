/* The board: letters, mud, the finger, and Chip's creek under it (scene.js). rules.js decides everything; this draws it. The round and the home screen each have one.
   on: { sfx, check(word) -> why it doesn't count, read(path) while the finger moves, word(result, path), refuse(word, why), rest(), under(), cancel(), event(e), over(result), clock() -> is time running,
         ready() -> may the player touch it, count(points) -> words beside the dam, hello() -> a line for Chip }   home: { top() -> pixels to keep clear for the title, moves() } */
window.Board = function (cv, on, home) {
  'use strict';
  const P = Paint, { TAU, clamp, ease, NAVY, CREAM, INK, pics, has } = P, x = cv.getContext('2d'), sfx = on.sfx, scene = Scene(sfx.chip), wild = Wild(), now0 = () => performance.now();
  const SOIL = ['moss', 'rust', 'plum', 'clay', 'teal', 'slate', 'brick', 'sand', 'violet', 'fern'], TURF = ['#7E9F55', '#C28A3E', '#F2F7FA', '#8DAE60', '#6E9A6B', '#8C9C7E', '#D98F62', '#D9C58C', '#8B82B8', '#5E9B5A'], PINE = ['#2F5E46', '#7A4B2A', '#3E6A72', '#3F6B4A', '#2C5B55', '#34566A', '#5F7F4E', '#6F8F5C', '#9A7FD6', '#2F7A4E'];
  let toss = null, tapped = [], g = null, place = 0, W = 0, H = 0, S = 0, ox = 0, oy = 0, path = [], glow = [], drag = null, under = -1, raf = 0, last = 0, live = false, me = 0, mud = [], ice = 0, spread = 0, from = [0, 0], shake = 0, warned = false, idle = 0, bits = [], floats = [], logs = [], rings = [], flip = 0, dams = 0, flow = 0, push = -1e6, ghost = null, struck = false, cold = false;
  const X = c => ox + (g.col(c) + .5) * S, Y = c => oy + (g.row(c) + .5) * S, calm = () => P.calm() || !!home && !home.moves(), whole = () => g.L.goal || g.L.per || 100;

  const view = (y = oy + g.rows * S + 2) => ({ g, S, ox, oy, W, H, X, Y, y, top: home ? top0 : 0, calm: calm(), chip: scene.chip, sfx, burst, speak: scene.speak, jolt: n => { shake = Math.max(shake, n); } });

  /* ---------- size ---------- */
  let top0 = 0, edge0 = 0; const measure = () => { if (home) { top0 = home.top(); edge0 = home.edge(); } }; // reading the page's layout is slow: once a frame, never for every point of the hill
  function fit() {
    measure();
    const b = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); if (!b.width || !b.height) return; W = b.width; H = b.height; if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); } x.setTransform(d, 0, 0, d, 0, 0);
    const rows = g ? g.rows : 6, top = home ? top0 : 0, strip = 1.5, lip = H - top < 380 ? .3 : .5; S = Math.min((W - 14) / 5, (H - top) / (rows + lip + strip), 136); const extra = (H - top) / S - rows - lip - strip; oy = H - S * (rows + strip + clamp(extra * .55, 0, home ? .5 : .8)); ox = (W - 5 * S) / 2; paint(now0());
  }

  /* ---------- a word ---------- */
  function submit() {
    const p = path; path = []; g.held = []; if (p.length < 2) return on.rest(p.length); const w = g.spell(p), why = on.check(w); if (why) { sfx.bad(); return on.refuse(w, why); } play(p);
  }
  function play(p) {
    const old = g.tiles.slice(), at = p.map(c => [X(c), Y(c)]), worth = p.map(g.logs), was = g.points, len = g.spell(p).length; glow = []; idle = 0; sfx.good(len); const o = g.play(p), got = g.points - was; o.old = old; o.path = p;
    const big = home ? 0 : clamp(len - 4, 0, 4); if (big > 1) shake = Math.max(shake, .15 + big * .13); push = now0(); for (const a of at) splat(...a); if (big) for (const a of at) burst(...a, Looks.shades[place].clod, 2 + big * 2, 1 + big * .2, 1.3 + big * .2); p.forEach((c, i) => floats.push({ t: -i * .05, x: at[i][0], y: at[i][1], s: '' + worth[i] })); if (o.pts > worth.reduce((a, b) => a + b, 0)) floats.push({ t: -.3, x: at[at.length - 1][0], y: at[at.length - 1][1] - S * .5, s: '+' + (o.pts - worth.reduce((a, b) => a + b, 0)) });
    if (!calm() && got > 0) { let left = got; at.forEach((a, i) => { const v = i === at.length - 1 ? left : Math.min(left, worth[i]); left -= v; if (v > 0) logs.push({ t: -.16 - i * .07, x: a[0], y: a[1], v, r: Math.random() * 6 }); }); }
    if (o.freeze) chill(at[Math.max(0, p.findIndex(c => old[c].power))]); if (p.some(c => old[c].gold)) { sfx.gold(); p.forEach((c, i) => { if (old[c].gold) burst(...at[i], '#FFD27A', 16); }); }
    for (const c of o.broke) { burst(X(c), Y(c), '#8A929B', 14); sfx.crack(); } if (o.thawed.length) { sfx.thaw(); for (const c of o.thawed) burst(X(c), Y(c), '#EAF6FC', 9); } for (const d of o.ducks) { scene.duck(X(d.c)); sfx.quack(); sfx.splash(); }
    if (o.blue !== undefined && g.tiles[o.blue]) { const t = g.tiles[o.blue], a = at[at.length - 1]; if (calm()) sfx.blue(); else { t.hush = true; toss = { t: -.2, x: a[0], y: a[1], to: t }; } }
    if (o.hit) burst(...(o.smash ? [X(o.broke[o.broke.length - 1]), Y(o.broke[o.broke.length - 1])] : at[0]), '#B98363', o.smash ? 34 : 14, 1.3); sfx.fall(drop());
    scene.word({ ...o, needBeam: g.L.beams, worst: Math.max(...[0, 1, 2, 3, 4].map(g.danger)) }, Math.min(1, g.points / whole())); wild.word(o, view()); on.word(o); events();
  }
  function drop() { let fell = 0; for (let q = 0; q < 5; q++) { let fresh = 0; for (let r = 0; r < g.rows; r++) { const t = g.tiles[r * 5 + q]; if (t && t.y === undefined) fresh++; } for (let r = 0; r < g.rows; r++) { const t = g.tiles[r * 5 + q]; if (t && t.y === undefined) { t.y = r - fresh - .3; t.v = 0; fell++; } } } return fell; }
  function events() {
    for (const e of g.events.splice(0)) {
      wild.event(e, view()); if (e.type === 'boulder') g.tiles[e.c].y = -1.6; if (e.type === 'smash') sfx.fall(drop()); if ((e.type === 'tide' || e.type === 'lamp') && path.length) { const i = path.findIndex(c => g.row(c) >= g.deep[g.col(c)] - g.wet(g.col(c)) || !g.lit(g.col(c))); if (i >= 0) { path = path.slice(0, i); g.held = path.slice(); on.read(path); } }
      if (e.type === 'crash' || e.type === 'smash') for (let i = 0; i < Math.min(4, e.n); i++) scene.leak((scene.chip ? scene.chip.edge : W / 2) - i * S * .3);
      if (e.type === 'rock') { g.tiles[e.c].y = g.row(e.c) - 1.6; g.tiles[e.c].v = 6; sfx.thud(); shake = .7; const i = path.indexOf(e.c); if (i >= 0) { path = path.slice(0, i); g.held = path.slice(); on.read(path); } }
      if (e.type === 'surge') { shake = 1; push = now0(); sfx.rumble(.9); warned = false; } if (e.type === 'leak') { scene.leak(scene.chip ? scene.chip.edge : W / 2); sfx.float(); } if (e.type === 'saved') { shake = 1; sfx.rumble(.6); scene.speak('Second wind!', 2000, 'cheer'); }
      if (e.type === 'over') { path = []; drag = null; glow = []; ghost = null; sfx.up(); scene.end(g.over, g.mud, g.L.marks && g.words.length <= g.L.marks[0]); if (g.over.win) sfx.win(); else { sfx.lose(); sfx.rumble(1); } on.over(g.over); } else on.event(e);
    }
  }
  function chill(p) { from = p; spread = 0; sfx.freeze(); if (calm()) return; rings.push({ t: 0, x: p[0], y: p[1] }); burst(p[0], p[1], '#fff', 26, 1.7); }

  /* ---------- finger ---------- */
  const spotOf = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }, ready = () => g && !g.over && live && on.ready();
  function over(px, py) {
    if (!ready()) return; const q = Math.floor((px - ox) / S), r = Math.floor((py - oy) / S); if (q < 0 || q > 4 || r < 0 || r >= g.rows) return; const c = r * 5 + q; if (!g.tiles[c] || Math.hypot(px - X(c), py - Y(c)) > S * .47) return;
    const i = path.indexOf(c); if (i >= 0) { if (i === path.length - 2) { path.pop(); g.held = path.slice(); on.read(path); } return; } if (path.length && !g.near(path[path.length - 1]).includes(c)) return;
    if (!g.open(c)) { under = c; return; } under = -1; path.push(c); g.held = path.slice(); splat(X(c), Y(c), 4); sfx.pick(path.length - 1); if (on.tick && (path.length > 1 || !tapped.includes(c))) on.tick(); on.read(path);
  }
  cv.addEventListener('pointerdown', e => { if (on.touch) on.touch(); if (!ready()) return; const at = spotOf(e); if (drag && (path.length || under >= 0 || at[1] > oy + g.rows * S || at[1] < oy)) return; try { cv.setPointerCapture(e.pointerId); } catch { } drag = at; drag.id = e.pointerId; drag.at = drag.slice(); drag.far = 0; tapped = path; path = []; under = -1; ghost = null; idle = 0; sfx.down(); over(...drag); });
  cv.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; const all = e.getCoalescedEvents ? e.getCoalescedEvents() : []; for (const m of [...all, e]) { const p = spotOf(m), d = Math.hypot(p[0] - drag[0], p[1] - drag[1]), k = Math.ceil(d / (S * .3)) || 1; for (let i = 1; i <= k; i++) over(drag[0] + (p[0] - drag[0]) * i / k, drag[1] + (p[1] - drag[1]) * i / k); sfx.rub(d / S); p.id = drag.id; p.at = drag.at; p.far = Math.max(drag.far, Math.hypot(p[0] - drag.at[0], p[1] - drag.at[1])); drag = p; } });
  for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, e => {
    if (!drag || e.pointerId !== drag.id) return; const [px, py] = drag, far = drag.far, c = path[path.length - 1], tap = k === 'pointerup' && path.length === 1 && drag.far < S * .3; drag = null; sfx.up(); if (!g || g.over) { path = []; return; }
    if (k === 'pointerup' && under >= 0 && Math.hypot(px - X(under), py - Y(under)) < S * .6) { const c = under, t = g.tiles[c]; under = -1; path = []; g.held = []; return on.under(t, c); }
    if (k === 'pointerup' && !path.length && far < S * .3) { const hit = scene.poke(px, py); if (hit === 'duck') sfx.quack(); if (hit === 'guest') sfx.pick(3); if (hit === 'water') sfx.splash(); if (hit) return; }
    if (tap) return touch(c);
    if (path.length > 1 && (k === 'pointercancel' || Math.hypot(px - X(c), py - Y(c)) > S * 1.25)) { path = []; g.held = []; return on.cancel(); } if (path.length || k === 'pointerup') submit();
  });

  function touch(c) {
    const p = tapped; tapped = []; if (!p.length || !p.every(g.open)) { path = [c]; g.held = [c]; return on.tapped(path); } const last = p[p.length - 1], i = p.indexOf(c);
    if (c === last) { path = p; if (p.length > 1) return submit(); path = []; g.held = []; return on.rest(0); } path = i >= 0 ? p.slice(0, i + 1) : g.near(last).includes(c) ? [...p, c] : [c]; g.held = path.slice(); on.tapped(path);
  }
  function trace(w) { let hit = null; const go = (c, left, p) => { const ch = g.tiles[c].ch; if (hit || !left.startsWith(ch)) return; const q = [...p, c], rest = left.slice(ch.length); if (!rest) { hit = q; return; } for (const d of g.near(c)) if (!q.includes(d) && g.open(d)) go(d, rest, q); }; for (const c of g.cells()) if (g.open(c)) go(c, w, []); if (!hit) return false; path = hit; g.held = hit.slice(); on.read(path); return true; }

  /* ---------- small effects ---------- */
  function splat(px, py, k = 7) { burst(px, py, Looks.shades[place].drop, k, .9); }
  function burst(px, py, color, k, far = 1, size = 1) { if (calm()) return; for (let i = 0; i < k; i++) { const a = Math.random() * TAU, v = (40 + Math.random() * 110) * far; bits.push({ x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, r: S * (.03 + Math.random() * .05) * size, t: 0, color }); } }

  /* ---------- the hill above the board: layers, stones and pines slowly slipping down it ---------- */
  const H1 = Engine.rng(7), stones = Array.from({ length: 12 }, (_, i) => ({ s: i / 12, r: .5 + H1(), v: .8 + H1() * .6, h: H1() * TAU, a: H1() * TAU, late: i > 6, shape: Array.from({ length: 7 }, () => .78 + H1() * .3) })), pines = [{ s: .12, z: 1.1 }, { s: .36, z: .8 }, { s: .56, z: 1.25 }, { s: .84, z: .95 }];
  function crest(px) { const t = home ? top0 : 0, a = home ? edge0 : 0, u = home ? ease(clamp((px - a * .92) / (W * 1.1 - a))) : clamp(px / W, -.05, 1.05), hi = home ? t * .3 : oy * .12, lo = home ? Math.max(t + 6, oy - S * .62) : oy * .55, w = Math.min(9, oy * .05 + 2) * (home ? .35 + u : 1); return lo + (hi - lo) * (home ? u : u * u * .75 + u * .25) + w * Math.sin((px + flow) / 34) * .6 + w * .5 * Math.sin((px + flow * 1.3) / 15) + w * .7 * Math.sin((px + flow * .8) / 80); }
  function plant(kind, z) {
    x.lineCap = x.lineJoin = 'round'; if (kind === 6) { x.strokeStyle = PINE[6]; x.lineWidth = z * .2; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -z * .72); x.stroke(); x.lineWidth = z * .13; x.beginPath(); x.moveTo(0, -z * .28); x.lineTo(-z * .24, -z * .28); x.lineTo(-z * .24, -z * .5); x.moveTo(0, -z * .38); x.lineTo(z * .23, -z * .38); x.lineTo(z * .23, -z * .6); x.stroke(); return; }
    if (kind === 8) { for (const [a, h, w, c] of [[-.28, .5, .12, '#8E9BE0'], [.02, .85, .15, '#B79AEA'], [.3, .6, .12, '#8FD3DC']]) { x.fillStyle = c; x.beginPath(); x.moveTo((a * .6 - w) * z, 0); x.lineTo((a - w) * z, -h * z * .7); x.lineTo(a * z, -h * z); x.lineTo((a + w) * z, -h * z * .7); x.lineTo((a * .6 + w) * z, 0); x.fill(); x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.moveTo((a * .6 - w) * z, 0); x.lineTo((a - w) * z, -h * z * .7); x.lineTo(a * z, -h * z); x.lineTo(a * .8 * z, 0); x.fill(); } return; }
    const tall = kind === 7 ? .7 : .34; x.strokeStyle = '#7A5638'; x.lineWidth = z * .09; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(z * .07, -z * tall * .5, z * .02, -z * tall); x.stroke(); x.fillStyle = PINE[kind]; for (const a of [-2.75, -2.1, -1.55, -1, -.35]) { x.save(); x.translate(z * .02, -z * tall); x.rotate(a); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(z * .25, -z * .15, z * .46, z * .06); x.quadraticCurveTo(z * .22, z * .03, 0, 0); x.fill(); x.restore(); }
  }
  const hilly = () => home || oy > S * .8;
  let ridge = []; function hill(now, dt) {
    const since = (now - push) / 1000, go = since < .5 ? since * 2 : Math.max(0, 1 - (since - .5) / 3.4), fast = calm() ? 0 : go * go * (3 - 2 * go), k = Math.min(S, 74), kind = place, melt = g && g.frozen > 0 ? 0 : 1; if (!calm()) flow += dt * (6 + 30 * fast) * melt;
    ridge = []; for (let q = -6; q <= W + 6; q += 6) ridge.push([q, crest(q)]); const line = off => { x.beginPath(); for (const [q, v] of ridge) x.lineTo(q, v + off); };
    for (const p of pines) { if (!calm()) { p.s += dt * (5 + 26 * fast) * .5 / W * melt; if (p.s > 1.06) p.s = -.06; } const px = W * (1 - p.s), py = crest(px) + 4, z = k * .82 * p.z * (home ? clamp((px - edge0 - k * .2) / (k * .5)) : 1); if (z < 2) continue; x.save(); x.translate(px, py); x.rotate(-.06 - .05 * Math.sin(flow / 17 + p.z * 9) - fast * .12); if (kind > 5) { plant(kind, z); x.restore(); continue; } x.fillStyle = '#5B3A24'; x.fillRect(-z * .05, -z * .26, z * .1, z * .3); for (let i = 0; i < 3; i++) { const w = z * (.32 - i * .075), y = -z * (.16 + i * .23); x.fillStyle = PINE[kind]; x.beginPath(); x.moveTo(-w, y); x.lineTo(0, y - z * .4); x.lineTo(w, y); x.fill(); if (kind === 2) { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(-w * .5, y - z * .2); x.lineTo(0, y - z * .4); x.lineTo(w * .5, y - z * .2); x.quadraticCurveTo(0, y - z * .1, -w * .5, y - z * .2); x.fill(); } } x.restore(); }
    x.lineJoin = x.lineCap = 'round'; line(3); x.strokeStyle = '#3A2114'; x.lineWidth = k * .2; x.stroke(); line(1); x.strokeStyle = TURF[kind]; x.lineWidth = k * .13; x.stroke();
    for (const t of stones) { if (!calm()) { if (t.late && fast < .15 && (t.s < 0 || t.s > 1)) continue; const v = dt * (10 + 66 * fast) * t.v * melt; t.s += v / W; t.a -= v / (k * .11 * t.r); t.h += dt * 9 * t.v; if (t.s > 1) t.s = t.late ? -.02 - Math.random() * .5 : -.02; else if (t.late && t.s < 0 && fast > .15) t.s += dt * .5; } if (t.s < 0) continue; const px = W * (1 - t.s), r = k * .1 * t.r, py = crest(px) - r * .4 - Math.abs(Math.sin(t.h)) * fast * k * .2; x.save(); x.translate(px, py); x.rotate(t.a); x.fillStyle = ['#8B7E74', '#6E635C', '#A2968B'][stones.indexOf(t) % 3]; x.strokeStyle = '#3A2F29'; x.lineWidth = 1.2; x.beginPath(); t.shape.forEach((m, i) => x.lineTo(Math.cos(i / 7 * TAU) * r * m * 1.15, Math.sin(i / 7 * TAU) * r * m)); x.closePath(); x.fill(); x.stroke(); x.restore(); }
    if (home) Season.hill(x, crest, W, edge0, k, now, calm());
  }

  /* ---------- mud ---------- */
  function edge(now) { const pts = [], m = scene.spill(mud, g.rows, g.hit); for (let i = 0; i <= 60; i++) { const u = i / 12, q = u - .5, a = clamp(Math.floor(q), 0, 4), b = clamp(a + 1, 0, 4), f = q < 0 ? 0 : clamp((q - a - .3) / .4); pts.push([ox + u * S, oy + (m[a] + (m[b] - m[a]) * ease(f)) * S + (calm() ? 0 : Math.sin(now / 700 + i * .7) * S * .02) + Math.sin(i * 1.3) * S * .018]); } return pts; }
  let bed = null, run = 0, lanes = [0, 0, 0, 0, 0]; const quick = q => !!(g.L.fast && g.L.fast[q] || g.river === q);
  function stream() {
    const d = Math.min(2, devicePixelRatio || 1); if (bed && bed.s === S && bed.d === d && bed.at === place) return bed; const c = document.createElement('canvas'), wide = S * 1.16, t = Math.round(S * 3.8), w = c.width = Math.ceil(wide * d), h = c.height = Math.round(t * d), y = c.getContext('2d'), f = pics.flow, n = w;
    for (let i = 0; i < n; i++) { const u = (i + .5) / n * 2 - 1, off = (1 - u * u) * S * .8 * d; for (const k of [-1, 0]) y.drawImage(f, 330 + i / n * 270, 0, 1, f.height, i, off + k * h, 1, h); }
    y.globalCompositeOperation = 'soft-light'; y.fillStyle = 'rgba(255,208,164,.34)'; y.fillRect(0, 0, w, h); y.globalCompositeOperation = 'source-over';
    const wave = (x0, x1, y0, dip, fat, color) => { const m = (x0 + x1) / 2; y.fillStyle = color; y.beginPath(); y.moveTo(x0, y0); y.quadraticCurveTo(m, y0 + dip, x1, y0 - S * .04 * d); y.quadraticCurveTo(m, y0 + dip + fat, x0, y0); y.fill(); };
    for (const [at, a, b, dip, v] of [[.03, .16, .74, .72, .9], [.2, .4, .9, .5, .55], [.33, .1, .56, .5, .7], [.5, .22, .9, .82, 1], [.71, .1, .7, .62, .6], [.84, .44, .9, .46, .75]]) for (const k of [-1, 0, 1]) { const x0 = a * w, x1 = b * w, y0 = (at + k) * h, e = dip * S * d; wave(x0, x1, y0 + S * .07 * d, e, S * .34 * v * d, 'rgba(38,20,10,' + .3 * v + ')'); wave(x0, x1, y0, e, S * .15 * v * d, 'rgba(255,226,192,' + .3 * v + ')'); }
    const bank = (z, side) => w * (side ? .875 : .125) + Math.sin(z / h * TAU * 2 + side * 2) * w * .042 + Math.sin(z / h * TAU * 5 + side) * w * .024, edgeOf = (side, put) => { for (let z = -8; z <= h + 8; z += 4) y.lineTo(bank(z, side) + put, z); };
    for (const side of [0, 1]) for (const wide2 of [.34, .22, .12]) { y.strokeStyle = 'rgba(38,20,10,.17)'; y.lineWidth = S * wide2 * d; y.beginPath(); edgeOf(side, 0); y.stroke(); }
    Looks.wash(y, place, w, h); const mask = document.createElement('canvas'); mask.width = w; mask.height = h; const m = mask.getContext('2d'); for (let q = 0; q < 7; q++) { const put = (3 - q) * S * .026 * d; m.fillStyle = 'rgba(0,0,0,' + 1 / (7 - q) + ')'; m.beginPath(); for (let z = -8; z <= h + 8; z += 4) m.lineTo(bank(z, 0) - put, z); for (let z = h + 8; z >= -8; z -= 4) m.lineTo(bank(z, 1) + put, z); m.fill(); }
    y.globalCompositeOperation = 'destination-in'; y.drawImage(mask, 0, 0);
    return bed = { s: S, d, at: place, t, wide, p: x.createPattern(c, 'repeat') };
  }
  function streams(dt, pts) {
    if (!has('flow')) return; if (!calm() && ice < 1) run += dt * S * 1.05 * (1 - ice);
    for (let q = 0; q < 5; q++) { lanes[q] = clamp(lanes[q] + (quick(q) ? 1 : -1) * (calm() ? 1 : dt * 2.6)); if (!lanes[q]) continue; const b = stream(), l = ox + (q + .5) * S - b.wide / 2, i0 = q * 12, up = hilly(); b.p.setTransform(new DOMMatrix([1 / b.d, 0, 0, 1 / b.d, l, Math.round(run % b.t * b.d) / b.d]));
      x.globalAlpha = lanes[q]; x.fillStyle = b.p; x.beginPath(); for (let k = 0; k <= 4; k++) { const px = l + b.wide * k / 4; x.lineTo(px, up ? crest(px) + S * .06 : -12); } x.lineTo(l + b.wide, pts[Math.min(60, i0 + 12)][1] - S * .05); for (let i = Math.min(59, i0 + 12); i > i0; i--) x.lineTo(pts[i][0], pts[i][1] - S * .05); x.lineTo(l, pts[i0][1] - S * .05); x.closePath(); x.fill(); x.globalAlpha = 1; }
  }
  function fronts(now, pts) {
    if (!bed) return; for (let q = 0; q < 5; q++) if (lanes[q] >= .5) { const at = [[.24, .19], [.76, .19], [.5, .25]].map(([u, r], i) => { const p = pts[q * 12 + Math.round(u * 12)], v = calm() ? 1 : 1 + Math.sin(now / 170 + i * 2.1 + q) * .07 * (1 - ice); return [p[0], pts[q * 12 + 6][1] - S * (i === 2 ? .1 : .15), S * r * v]; });
      bed.p.setTransform(new DOMMatrix([1 / bed.d, 0, 0, 1 / bed.d, ox + (q + .5) * S - bed.wide / 2, Math.round(run % bed.t * bed.d) / bed.d])); x.fillStyle = Looks.shades[place].lip; x.beginPath(); for (const [px, py, r] of at) { x.moveTo(px + r * 1.12, py + S * .025); x.ellipse(px, py + S * .025, r * 1.12, r, 0, 0, TAU); } x.fill(); x.fillStyle = bed.p; x.beginPath(); for (const [px, py, r] of at) { x.moveTo(px + r * 1.04, py - S * .015); x.ellipse(px, py - S * .015, r * 1.04, r * .9, 0, 0, TAU); } x.fill(); }
  }
  let pat = null; function muddy(now, dt) {
    const pts = edge(now), up = hilly(), flat = up ? ridge.slice().reverse() : [[W + 6, -12], [-6, -12]]; const shape = d => { x.beginPath(); x.moveTo(-6, pts[0][1] + d); for (const p of pts) x.lineTo(p[0], p[1] + d); x.lineTo(W + 6, pts[60][1] + d); for (const p of flat) x.lineTo(p[0], Math.min(p[1], p[0] < ox ? pts[0][1] + d : 1e9)); x.closePath(); };
    const k = S / 210, d = Math.min(2, devicePixelRatio || 1); if (!pat || pat.k !== k || pat.w !== W || pat.at !== place || pat.on !== has('flow')) { const c = document.createElement('canvas'), t = Math.max(60, Math.round(1000 * k)); c.width = Math.ceil(W * d); c.height = Math.round(t * d); const y = c.getContext('2d'); y.scale(d, d); y.fillStyle = '#6E4630'; y.fillRect(0, 0, W, t); if (has('flow')) for (let q = 0; q < W; q += t) y.drawImage(pics.flow, q, 0, t, t); Looks.wash(y, place, c.width, c.height); pat = { at: place, k, p: x.createPattern(c, 'repeat'), t: c.height / d, w: W, on: has('flow') }; } // scaled once and slid; scaling it every frame is far too slow
    const slip = calm() ? 0 : Math.round(now / 90 * k % pat.t * d) / d, low = Math.max(...pts.map(p => p[1])); pat.p.setTransform(new DOMMatrix([1 / d, 0, 0, 1 / d, 0, slip])); // painted as a pattern: cutting the shape out of the picture took most of the frame on a slow phone
    x.fillStyle = 'rgba(20,8,4,.35)'; shape(S * .1); x.fill(); x.fillStyle = Looks.shades[place].edge; shape(0); x.fill(); x.fillStyle = pat.p; shape(-S * .05); x.fill(); streams(dt, pts);
    const lobes = [[-ox * .5, pts[0][1]], ...Array.from({ length: 13 }, (_, i) => Math.min(59, 2 + i * 4.7 | 0)).filter(i => lanes[i / 12 | 0] < .5 && Math.abs(pts[i + 1][1] - pts[i - 1][1]) < S * .1).map(i => pts[i]), [W - ox * .5, pts[60][1]]].map((p, i) => [p[0], p[1] - S * .06, S * (.23 + .09 * Math.sin(i * 2.4))]);
    for (const [px, py, r] of lobes) { x.fillStyle = Looks.shades[place].lip; x.beginPath(); x.ellipse(px, py + S * .02, r * 1.16, r * .98, 0, 0, TAU); x.fill(); } x.fillStyle = pat.p; x.beginPath(); for (const [px, py, r] of lobes) { x.moveTo(px + r * 1.08, py - S * .02); x.ellipse(px, py - S * .02, r * 1.08, r * .86, 0, 0, TAU); } x.fill();
    for (const [px, py, r] of lobes) { const gr = x.createLinearGradient(0, py - r * .2, 0, py + r * .86); gr.addColorStop(0, 'rgba(38,20,10,0)'); gr.addColorStop(1, 'rgba(38,20,10,.6)'); x.fillStyle = gr; x.beginPath(); x.ellipse(px, py - S * .02, r * 1.08, r * .86, 0, 0, TAU); x.fill(); }
    fronts(now, pts); if (ice < 1) rivers(now, pts); if (ice > 0) { x.save(); shape(-S * .05); x.clip(); if (spread < 1) { x.beginPath(); x.arc(from[0], from[1], ease(spread) * Math.hypot(W, H), 0, TAU); x.clip(); } P.frost(x, 0, 0, W, low, ice, S); x.restore(); } // the frost spreads out from the blue letter
  }
  function rivers(now, pts) {
    const L = g.L; x.lineCap = x.lineJoin = 'round';
    if (calm()) for (let q = 0; q < 5; q++) if (quick(q)) { const cx = ox + (q + .5) * S, bot = pts[q * 12 + 6][1] - S * .16, r = S * .15; x.strokeStyle = '#FFE3B0'; x.lineWidth = Math.max(2.5, S * .055); for (let i = 0; i < 3; i++) { const u = (i + .8) / 3, y = bot - S * 1.15 * (1 - u); if (y < (hilly() ? crest(cx) + S * .2 : 8)) continue; x.globalAlpha = Math.sin(u * Math.PI) * .95 * (1 - ice); x.beginPath(); x.moveTo(cx - r, y - r * .6); x.lineTo(cx, y + r * .3); x.lineTo(cx + r, y - r * .6); x.stroke(); } x.globalAlpha = 1; }
    if (L.wander && g.words.length && !g.over && !g.frozen && g.wanderIn < 4) { const cx = ox + (g.nextRiver + .5) * S, fs = Math.max(14, S * .2), cy = Math.max(16, Math.min(oy + S * .1, pts[g.nextRiver * 12 + 6][1])), n = Math.ceil(g.wanderIn), a = S * .17, y = cy + fs * .5 + 3; x.fillStyle = '#FFE3B0'; x.strokeStyle = NAVY; x.lineWidth = 3; x.lineJoin = 'round'; x.beginPath(); x.moveTo(cx - a, y); x.lineTo(cx + a, y); x.lineTo(cx, y + a * 1.2); x.closePath(); x.stroke(); x.fill(); P.label(x, L.turn ? 'Here next' : 'In ' + n + ' sec', cx, cy, W, '#FFE3B0', NAVY, fs); }
  }
  function alarms(now) { if (!g.words.length || g.over || g.L.still) return; for (let q = 0; q < 5; q++) if (g.danger(q) && g.mud[q] > g.deep[q] - 1.7) { const cx = ox + (q + .5) * S, cy = oy + g.deep[q] * S - S * .02, r = S * .17 * (calm() ? 1 : 1 + Math.sin(now / 110) * .08); x.fillStyle = '#FFB09E'; x.strokeStyle = NAVY; x.lineWidth = 2.5; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); x.stroke(); x.fillStyle = NAVY; x.font = `800 ${S * .26}px NP`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('!', cx, cy + 1); } }

  /* ---------- letters ---------- */
  function stamp(t, c, blank) {
    t.old = t.dry === undefined ? 0 : t.dry < Rules.DRY * .3 ? 2 : t.dry < Rules.DRY * .65 ? 1 : 0; const v = t.ch ? g.logs(c) : 0, d = Math.min(2, devicePixelRatio || 1), key = [S, SOIL[place], t.ch, v, P.badgeOf(t), t.old, t.vine, t.ice, t.stone, t.hp, t.duck, blank, P.ready].join(); if (t.key === key) return t.pic; const n = Math.ceil(S * 1.1 * d), p = t.pic && t.pic.width === n ? t.pic : document.createElement('canvas'); p.width = p.height = n; const y = p.getContext('2d'); y.setTransform(d, 0, 0, d, S * .05 * d, S * .05 * d); P.slab(y, t, v, SOIL[place], S, blank); t.key = key; return t.pic = p;
  }
  const EARTH = [['#97A973', '#8B9D67'], ['#CFA06A', '#C3935C'], ['#BACFDA', '#ACC4D1'], ['#D9A4AC', '#CE969F'], ['#89B8AD', '#7BAB9F'], ['#A79BC0', '#998DB4'], ['#DB9678', '#CE8769'], ['#DACA9F', '#CDBC8E'], ['#918CBA', '#847FAD'], ['#82B08A', '#75A37D']];
  function sides() {
    if (ox < 14) return; const [a, b] = EARTH[place], up = -9, end = oy + g.rows * S + 3, tall = end - oy; x.save(); x.beginPath(); if (hilly()) { x.moveTo(0, crest(0)); for (let q = 0; q <= W; q += 12) x.lineTo(q, crest(q)); x.lineTo(W, end); x.lineTo(0, end); } else x.rect(0, up, W, end - up); x.clip(); x.fillStyle = a; x.fillRect(0, 0, W, end); x.fillStyle = b;
    for (const [f, h] of [[.12, .1], [.4, .17], [.76, .09]]) { x.beginPath(); for (let q = 0; q <= W; q += 12) x.lineTo(q, oy + tall * f + Math.sin(q / 46 + f * 9) * S * .07); for (let q = W; q >= 0; q -= 12) x.lineTo(q, oy + tall * (f + h) + Math.sin(q / 38 + f * 20) * S * .08); x.fill(); }
    x.globalAlpha = .5; for (let i = 0; i < 16; i++) { const l = i % 2, u = (i * .37 + .1) % 1, px = l ? W - ox * u : ox * u, py = oy + tall * ((i * .23 + .06) % 1), r = S * (.05 + (i % 3) * .025); x.fillStyle = i % 3 ? '#fff' : b; x.beginPath(); x.ellipse(px, py, r * 1.3, r * .9, i, 0, TAU); x.fill(); } x.restore();
  }
  function pit() { // the hole the letters sit in, with solid rock under the shorter columns
    const up = home ? Math.max(oy - S * .5, top0 + 16) : hilly() ? oy - S * .5 : -9, end = oy + g.rows * S + 3; x.fillStyle = '#2B1A10'; if (ox < 14) x.fillRect(0, up, W, end - up); else { P.round(x, ox - 7, up, 5 * S + 14, end - up, [0, 0, 14, 14]); x.fill(); }
    for (let q = 0; q < 5; q++) if (g.deep[q] < g.rows) { const l = ox + q * S, t = oy + g.deep[q] * S, h = (g.rows - g.deep[q]) * S; x.fillStyle = '#6F6A66'; P.round(x, l + 1, t + 2, S - 2, h, [S * .14, S * .14, 0, 0]); x.fill(); x.fillStyle = '#8E8781'; P.round(x, l + 1, t + 2, S - 2, S * .16, [S * .14, S * .14, S * .05, S * .05]); x.fill(); x.fillStyle = 'rgba(40,34,30,.32)'; for (const [a, b, r] of [[.24, .36, .09], [.68, .3, .07], [.5, .66, .11], [.2, .86, .07], [.8, .8, .08]]) for (let k = 0; k < g.rows - g.deep[q]; k++) { x.beginPath(); x.ellipse(l + S * a, t + S * (b + k), S * r, S * r * .6, .2, 0, TAU); x.fill(); } }
  }
  function letters(now) {
    const on2 = new Set(path), turn = flip && now - flip < 620 ? now - flip : 0;
    g.tiles.forEach((t, c) => { if (!t || on2.has(c)) return; const px = ox + g.col(c) * S, py = oy + t.y * S, lit = glow.includes(c), z = S * 1.1 * (lit && !calm() ? 1 + Math.sin(now / 160) * .035 : 1), gone = t.ch && !t.ice && !t.vine && !g.open(c); if (t.dry < 4 && !calm() && !g.over) x.translate(Math.sin(now / 28 + c) * S * .018, 0), t.jig = 1; if (gone) x.globalAlpha = .45; let w = z; if (turn) w *= Math.abs(Math.cos(Math.PI * clamp((turn - g.row(c) * 45 - g.col(c) * 20) / 300))); x.drawImage(stamp(t, c, gone), px + (S - w) / 2, py + (S - z) / 2, w, z); if (t.jig) { x.translate(-Math.sin(now / 28 + c) * S * .018, 0); t.jig = 0; } x.globalAlpha = 1; if (lit) P.box(x, px + S / 2, py + S / 2, S * .88, '#fff', 4, S * .2); });
  }
  function guide(now) { // the outlined word: a line through it with a dot showing which way to drag
    if (!glow.length || path.length || g.over) return; x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 5; x.lineJoin = x.lineCap = 'round'; x.beginPath(); glow.forEach((c, i) => x[i ? 'lineTo' : 'moveTo'](X(c), Y(c))); x.stroke();
    if (!calm()) { const u = (now / 420) % glow.length, i = Math.min(glow.length - 1, u | 0), j = Math.min(glow.length - 1, i + 1), f = u - i; x.fillStyle = '#fff'; x.beginPath(); x.arc(X(glow[i]) + (X(glow[j]) - X(glow[i])) * f, Y(glow[i]) + (Y(glow[j]) - Y(glow[i])) * f, 9, 0, TAU); x.fill(); } for (const c of glow) P.face(x, g.tiles[c], g.logs(c), S, X(c), Y(c) + S * .03, P.bright(g.tiles[c]) ? INK : CREAM, false, P.bright(g.tiles[c]) ? '#FFF3E0' : NAVY);
  }
  /* ---------- one frame ---------- */
  function step(dt, real) {
    if (on.clock() && !g.over) { for (let t = real; t > 0 && !g.over; t -= .05) g.tick(Math.min(t, .05)); if (home) g.mud = g.mud.map(m => Math.min(m, home.cap)); events(); if (g.L.surge && g.surgeIn < 3 && !warned && !g.frozen && !g.over) { warned = true; shake = .6; sfx.rumble(.5); on.event({ type: 'warn' }); } }
    idle = on.clock() && !drag && !glow.length ? idle + real : 0;
    for (const t of g.tiles) if (t) { const to = g.row(g.tiles.indexOf(t)); if (t.y === undefined) t.y = to; if (t.y < to) { t.v = (t.v || 0) + dt * 60; t.y = Math.min(to, t.y + t.v * dt); if (t.y >= to) t.v = 0; } else t.y = to; }
    const e = r => 1 - Math.exp(-dt * r); mud = mud.map((m, q) => m + (g.mud[q] - m) * e(g.L.turn ? 4 : 7)); const icy = g.frozen > 0 && !g.over; if (icy !== cold) { cold = icy; on.cold && on.cold(icy); if (!icy) sfx.thaw(); } ice = clamp(ice + (icy ? dt * 2.6 : -dt * 1.8)); spread = icy ? Math.min(1, spread + dt * 1.5) : spread; shake = calm() ? 0 : Math.max(0, shake - dt * 1.6); wild.step(dt, g, calm());
    const air = logs.reduce((s, l) => s + l.v, 0); me = me > g.points - air ? Math.max(g.points - air, me - dt * 30) : Math.min(g.points - air, me + dt * 34); if (!g.L.goal && g.L.roll && Math.floor(me / whole()) > dams) { dams = Math.floor(me / whole()); place = (place + 1) % (on.places ? on.places() : 6); scene.load(place, Looks.forSeed(dams, place)); scene.guests.reset(place, now0()); scene.again(); sfx.win(); on.event({ type: 'dam', dams }); }
  }
  function paint(now, dt = 0, real = 0) {
    if (!g || !S) return; measure(); step(dt, real); const y = oy + g.rows * S + 2, per = whole(), part = g.L.roll ? me % per : Math.min(per, me), f = part / per, up = hilly(); x.save(); if (shake) x.translate((Math.random() - .5) * shake * 9, (Math.random() - .5) * shake * 7);
    x.fillStyle = scene.sky(); x.fillRect(-9, -9, W + 18, H + 18); if (home) { const t = top0, gr = x.createLinearGradient(0, 0, 0, t + S); gr.addColorStop(0, home.sky); gr.addColorStop(.7, home.sky); gr.addColorStop(1, scene.sky()); x.fillStyle = gr; x.fillRect(-9, -9, W + 18, t + S + 9); }
    scene.draw(x, { held: calm(), dusk: g.L.dusk, W, y, b: H, S: home ? Math.max(S, 56) : S, place, f, dim: home ? .5 : 1, count: on.count ? on.count(Math.floor(me + .01), dams) : '', started: g.words.length > 0, worst: Math.max(...[0, 1, 2, 3, 4].map(g.danger)), moving: logs.some(l => l.t > .5) || Math.abs(g.points - me) > .4 && !logs.length, frozen: g.frozen > 0, idle, beams: g.beams, bits, hello: on.hello && on.hello(), shore: home && home.shore }, now); const V = view(y); wild.creek(x, V, now); scene.tally(); if (home && home.sign) home.sign(x, W, now);
    sides(); pit(); x.save(); if (home) { x.beginPath(); x.rect(0, oy - S * .5, W, H); x.clip(); } letters(now); x.restore(); wild.tide(x, V, now); guide(now); if (!g.L.still || g.over) { if (up) hill(now, dt); muddy(now, dt); if (home) Season.lights(x, crest, W, Math.min(S, 74), now, calm(), oy + S * .04); }
    if (!g.over) g.tiles.forEach((t, c) => { if (!t || path.includes(c) || t.y !== g.row(c) || mud[g.col(c)] <= g.row(c) - .35) return; if (t.duck || t.big) { x.globalAlpha = t.big ? 1 : .85; x.drawImage(stamp(t, c), X(c) - S * .55, Y(c) - S * .55, S * 1.1, S * 1.1); x.globalAlpha = 1; } else if (g.open(c)) P.bright(t) ? x.drawImage(stamp(t, c), X(c) - S * .55, Y(c) - S * .55, S * 1.1, S * 1.1) : P.face(x, t, g.logs(c), S, X(c), Y(c) + S * .03, CREAM); }); // blue and gold letters are dark on bright, so the whole tile stays on top
    wild.over(x, V, now); wild.signs(x, V); alarms(now); const p = path.length ? path : ghost ? ghost.on : []; if (p.length) { P.trail(x, p.map(c => [X(c), Y(c)]), S); for (const c of p) { const t = g.tiles[c]; if (!t || !t.ch) continue; P.face(x, t, g.logs(c), S, X(c), Y(c) + S * .03, INK, true); if (P.bright(t)) P.badge(x, P.badgeOf(t), X(c) - S * .3, Y(c) - S * .3, S); } }
    const chip = scene.chip; logs = logs.filter(l => { l.t += dt * 1.75; if (l.t >= 1) { sfx.log(l.v); return false; } if (l.t > 0) { const u = ease(l.t), tx = chip ? chip.edge : W / 2, ty = chip ? chip.gy - chip.dh * .5 : H - S * .5, r = S * (.5 + Math.min(10, l.v) * .035) * (1 - u * .25); P.log(x, l.x + (tx - l.x) * u, l.y + (ty - l.y) * u - Math.sin(u * Math.PI) * S * .5, r, r * .34, l.r + l.t * 5); } return true; });
    bits = bits.filter(b => (b.t += dt * 2.4) < 1); for (const b of bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 520 * dt; x.fillStyle = b.color || Looks.shades[place].drop; x.beginPath(); x.arc(b.x, b.y, b.r * (1 - b.t * .5), 0, TAU); x.fill(); }
    rings = rings.filter(r => (r.t += dt * 1.6) < 1); for (const r of rings) { x.globalAlpha = 1 - r.t; x.strokeStyle = '#fff'; x.lineWidth = S * .16 * (1 - r.t); for (const k of [1, .7]) { x.beginPath(); x.arc(r.x, r.y, ease(r.t) * S * 3.4 * k, 0, TAU); x.stroke(); } x.globalAlpha = 1; }
    if (toss) { const c = g.tiles.indexOf(toss.to); toss.t += dt * 1.5; if (c < 0) { toss.to.hush = false; toss = null; } else if (toss.t >= 1) { toss.to.hush = false; toss = null; sfx.blue(); burst(X(c), Y(c), '#EAF6FC', 14, 1.1); } else if (toss.t > 0) { const u = ease(toss.t), px = toss.x + (X(c) - toss.x) * u, py = toss.y + (Y(c) - toss.y) * u - Math.sin(Math.PI * u) * S * 1.1; x.save(); x.translate(px, py); x.rotate(toss.t * 5); x.fillStyle = '#57B7E8'; x.beginPath(); x.arc(0, 0, S * .27, 0, TAU); x.fill(); x.lineWidth = Math.max(2.4, S * .045); P.flake(x, 0, 0, S * .18); x.restore(); } }
    floats = floats.filter(f => (f.t += dt * 1.15) < 1); for (const f of floats) if (f.t > 0) { x.globalAlpha = f.t > .7 ? (1 - f.t) / .3 : 1; const y = Math.max(18, f.y - ease(f.t) * S * .7), px = clamp(f.x, 40, W - 40); x.font = `800 ${S * .4}px NP,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 6; x.lineJoin = 'round'; x.strokeStyle = NAVY; x.strokeText(f.s, px, y); x.fillStyle = '#FFD27A'; x.fillText(f.s, px, y); x.globalAlpha = 1; }
    if (scene.clapped(now)) { shake = Math.max(shake, .35); sfx.thud(); if (chip) splat(chip.px - S * .5, chip.gy - 2, 7); }
    if (scene.struck(now)) { shake = 1; sfx.thud(); if (chip) for (let i = 0; i < 4; i++) splat(W * (.15 + i * .22), y + 4, 6); } scene.front(); if (g.frozen > 0 && !g.over && !home) P.label(x, g.L.turn ? 'Frozen for ' + g.frozen + (g.frozen === 1 ? ' word' : ' words') : 'Frozen ' + Math.ceil(g.frozen), W / 2, 20, W, '#A9DAF4', NAVY, 17); x.restore();
  }
  function frame(now) { raf = 0; if (!live) return; raf = requestAnimationFrame(frame); const gap = now - last; if (home && !drag && gap < 30 && !logs.length) return; const real = Math.min(.5, Math.max(0, gap / 1000)); last = now; if (auto) auto(now, real); paint(now, Math.min(.05, real), real); }

  /* ---------- playing by itself, on the home screen ---------- */
  let auto = null, wait = 0; if (home) auto = (now, real) => {
    if (!g || calm() || drag || g.over && (wait -= real) > 0) return; if (g.over) return home.next(); if ((wait -= real) > 0) return;
    if (!ghost) { const a = g.all(5).filter(p => p.length > 2 && home.fine(g.spell(p))).sort((a, b) => b.reduce((s, c) => s + g.mud[g.col(c)], 0) + g.worth(b) * .2 - a.reduce((s, c) => s + g.mud[g.col(c)], 0) - g.worth(a) * .2); if (!a.length) { g.shuffle(); wait = 1; return; } ghost = { p: a[Math.min(a.length - 1, Math.random() * 3 | 0)], on: [] }; }
    if (ghost.on.length < ghost.p.length) { ghost.on.push(ghost.p[ghost.on.length]); const c = ghost.on[ghost.on.length - 1]; splat(X(c), Y(c), 3); wait = ghost.on.length === ghost.p.length ? .4 : .2; return; } const p = ghost.p; ghost = null; play(p); wait = g.over ? 3.6 : 2.6;
  };

  const api = {
    load(game, where, light) { g = game; place = where; path = []; glow = []; drag = null; ghost = null; bits = []; floats = []; logs = []; rings = []; toss = null; for (const t of g.tiles) if (t) t.hush = false; me = g.points; dams = Math.floor(me / whole()); warned = false; shake = 0; ice = g.frozen > 0 ? 1 : 0; cold = ice > 0; spread = 1; mud = g.mud.map(m => Math.min(m, g.L.still ? m : home ? -.1 : -1.4)); idle = 0; wait = 1.6; scene.reset(place, light); for (const t of g.tiles) if (t) { t.y = undefined; t.v = 0; } g.events = []; wild.reset(g); fit(); if (!live) paint(now0()); },
    start() { if (live) return; live = true; last = now0(); fit(); raf = requestAnimationFrame(frame); }, stop() { live = false; cancelAnimationFrame(raf); raf = 0; drag = null; path = []; ghost = null; if (g) g.held = []; sfx.up(); }, fit,
    play, outline(p) { glow = p; }, get outlined() { return glow.length && glow.every(g.open) ? glow : null; }, shuffled() { glow = []; flip = now0(); shake = .5; sfx.rumble(.4); }, clear() { glow = []; path = []; drag = null; if (g) g.held = []; },
    trace, submit, get path() { return path; }, drop() { path = []; g.held = []; },
    revive() { g.over = null; g.hit = undefined; g.mud = g.mud.map(m => Math.max(g.TOP, m - 3.2)); mud = g.mud.slice(); g.frozen = g.L.turn ? 2 : 4; scene.revive(); },
    say: scene.speak, think: scene.think, guests: scene.guests, get idle() { return idle; }, get dams() { return dams; }, get place() { return place; }, view: () => ({ g, S, ox, oy, W, H, path, glow, ice, me, mud, live, place, dams, shake, pose: scene.pose, chip: scene.chip, cell: c => [X(c), Y(c)] })
  };
  new ResizeObserver(() => { if (cv.offsetParent) fit(); }).observe(cv); return api;
};
