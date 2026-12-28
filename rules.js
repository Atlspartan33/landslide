/* Landslide's rules. Pure: no page and no clock of its own, so simulated players can try every level (scripts/tune.js).
   The one idea: the number on a letter is how many logs it adds to Chip's dam, and those same logs push the mud back up that letter's column.
   Finish the dam before the mud reaches the bottom of any column. Everything else is a twist a level can switch on:
     fast {column: speed}   rivers of mud              wander seconds   the river moves to another column
     surge seconds, by      the mud jumps down         turn rows        no clock: the mud only moves after a word
     rocks n, drop seconds  rocks to break             ice n            frozen letters to thaw
     gold n                 letters worth triple       deep [5 depths]  uneven ground
     beams n                words of 5+ letters        ducks n          ducklings to bring down (they hop when a word touches them)
     leak seconds           a log floats away          words n          a limit, for scores      still: no mud at all
   The places after level 60:
     baked n                worth double, but each crumbles into a rock when its time runs out
     tide [out, in], high   water covers the bottom rows, comes and goes; it holds the mud back, and only rises as far as leaves room to spell   rise: 1, 2, then 3 rows
     crystals n             worth 1 more every 3 seconds until used
     vines n, creep seconds letters that don't work until a word touches them, and that spread
   One for each big dam (every tenth level):
     storm seconds          lightning strikes a letter: a word with it knocks the mud back in its column and the ones beside it
     jam seconds            a runaway log: any word in time catches it, or it knocks logs off the dam
     gust seconds           snow freezes a whole row
     flock n, duckice s     more ducklings at once, and each one home freezes the mud
     burst seconds          the dam springs a hole: 5 letters plug it
     boulder seconds        a boulder rolls down a row at a time: three words beside it break it
     lamp seconds           only the three columns in the light work, and the light swings
     late n                 the mud speeds up over the last two fifths of the dam   hits n: how many words the boulder takes
     acts [..]              the twists change each time the dam grows by another part */
(function (root, make) { if (typeof module === 'object') module.exports = make(); else root.Rules = make(); })(this, function () {
  const VALUE = { A: 1, E: 1, I: 1, L: 1, N: 1, O: 1, R: 1, S: 1, T: 1, D: 2, G: 2, U: 2, B: 3, C: 3, H: 3, M: 3, P: 3, F: 4, W: 4, Y: 4, K: 6, V: 6, J: 10, QU: 10, X: 10, Z: 10 };
  const FREQ = { A: 80, B: 20, C: 32, D: 38, E: 112, F: 18, G: 25, H: 28, I: 72, J: 3, K: 13, L: 50, M: 28, N: 58, O: 68, P: 28, QU: 4, R: 64, S: 56, T: 66, U: 34, V: 10, W: 16, X: 4, Y: 20, Z: 4 }, KEYS = Object.keys(FREQ), VOWELS = 'AEIOU';
  const COLS = 5, PUSH = .34, TOP = -.35, GOLD = 3, COLD = 8, AGAIN = 4, BEAM = 5, ZAP = 1.5, DRY = 26, GROW = 3, CATCH = 8, HOLE = 13; // PUSH: rows of mud one log pushes back

  function bag(R) {
    const recent = [], next = ban => {
      const vow = recent.filter(c => VOWELS.includes(c)).length / (recent.length || 1); let sum = 0;
      const w = KEYS.map(k => { let v = FREQ[k]; if (recent.filter(c => c === k).length > 1) v *= .15; if (VOWELS.includes(k)) v *= vow < .34 ? 2 : vow > .46 ? .4 : 1; if (ban && ban(k)) v = 0; sum += v; return v; });
      let x = R() * sum, i = 0; while ((x -= w[i]) >= 0 && i < KEYS.length - 1) i++;
      recent.push(KEYS[i]); if (recent.length > 12) recent.shift(); return KEYS[i];
    };
    next.recent = recent; return next;
  }

  function Game(L, R, dict, boons, from) {
    const rows = L.rows || 6, size = rows * COLS, deep = L.deep || Array(COLS).fill(rows), has = s => g.boons.includes(s), next = bag(R);
    const base = L; if (L.acts) L = { ...L, ...L.acts[0] };
    const g = { L, act: 0, rows, cols: COLS, deep, boons: boons || [], time: 0, points: 0, words: [], used: new Set(), over: null, frozen: 0, rest: 0, beams: 0, ducks: 0, hatched: 0, sea: 0, lamp: 2, events: [], PUSH, TOP };
    g.long = L.long || BEAM;
    let ids = 0; const col = g.col = c => c % COLS, row = g.row = c => c / COLS | 0, low = q => (deep[q] - 1) * COLS + q; // low: the bottom cell of a column
    g.cell = c => c >= 0 && c < size && row(c) < deep[col(c)];
    g.near = c => { const r = row(c), q = col(c), o = []; for (let y = r - 1; y <= r + 1; y++) for (let z = q - 1; z <= q + 1; z++) if (y >= 0 && z >= 0 && z < COLS && (y !== r || z !== q) && g.cell(y * COLS + z)) o.push(y * COLS + z); return o; };
    let due = []; // letters dealt but not on the board yet
    const draw = () => { const v = (g.tiles || []).map(t => t && VALUE[t.ch] || 0).concat(due.map(k => VALUE[k])), ten = v.filter(n => n > 9).length, six = v.filter(n => n > 5).length; return next(k => VALUE[k] > 5 && (six > 3 || VALUE[k] > 9 && ten > 1)); };
    const tile = () => { const ch = draw(); due.push(ch); return { id: ++ids, ch }; }, all = g.cells = () => g.tiles.map((t, c) => c).filter(c => g.tiles[c]);
    g.at = c => g.tiles[c]; g.spell = p => p.map(c => g.tiles[c].ch).join('');
    g.logs = c => { const t = g.tiles[c], v = VALUE[t.ch]; return (v + Math.min(9, (t.grow || 0) / GROW | 0) + (has('vowel') && VOWELS.includes(t.ch[0]) && t.ch !== 'QU' ? 1 : 0)) * (t.gold ? GOLD : t.dry !== undefined ? 2 : 1) * (has('treasure') && v >= 6 ? 2 : 1); };
    g.tally = p => {
      const base = p.reduce((s, c) => s + g.logs(c), 0), n = g.spell(p).length, on = []; let more = 0;
      if (has('teeth') && n >= 5) { more += 5; on.push('teeth'); } if (has('sticks') && n === 3) { more += 3; on.push('sticks'); }
      if (has('first') && !g.words.length) { more += base; on.push('first'); }
      if (has('vowel') && p.some(c => VOWELS.includes(g.tiles[c].ch))) on.push('vowel'); if (has('treasure') && p.some(c => VALUE[g.tiles[c].ch] >= 6)) on.push('treasure');
      return { base, total: base + more, on };
    };
    g.worth = p => g.tally(p).total;
    g.danger = q => g.wet(q) ? 0 : g.mud[q] / deep[q]; // how close a column is; the tide holds the mud off
    g.wet = q => Math.max(0, g.sea - rows + deep[q]); g.lit = q => !L.lamp || Math.abs(q - g.lamp) < 2; // rows of a column under the tide, and whether the lamp shines on it
    g.open = c => { const t = g.tiles[c], q = col(c), end = deep[q] - g.wet(q); return !!t && !!t.ch && !t.ice && !t.vine && row(c) < end && g.lit(q) && (row(c) === end - 1 || row(c) + .5 > g.mud[q]); }; // the bottom letter always works, or a covered column could never be saved
    g.all = (max = 7, some = 1e9) => {
      const out = [], seen = new Uint8Array(size), ok = Array.from({ length: size }, (_, c) => g.open(c)), near = Array.from({ length: size }, (_, c) => ok[c] ? g.near(c).filter(d => ok[d]) : []);
      const go = (c, k, p) => { for (const h of g.tiles[c].ch) { k = dict.next[k * 26 + h.charCodeAt(0) - 65]; if (!k) return; } p = [...p, c]; seen[c] = 1; if (dict.end[k] && p.length > 1) { const w = g.spell(p); if (w.length > 2 && !g.used.has(w)) out.push(p); } if (p.length < max && out.length < some) for (const d of near[c]) if (!seen[d]) go(d, k, p); seen[c] = 0; };
      for (let c = 0; c < size && out.length < some; c++) if (ok[c]) go(c, 0, []); return out;
    };

    g.rescue = () => { if (g.over || g.all(6, 1).length) return ''; if (g.shuffle()) return 'shuffle'; if (L.turn && g.sea) { g.sea = 0; g.tideIn = L.tide[0]; g.events.push({ type: 'tide', up: false, high: 0 }); } return 'wait'; };
    g.helps = () => { const a = g.all(6, g.points >= L.goal && L.goal ? 1e9 : 3); return a.length && (!L.goal || g.points < L.goal || a.some(p => g.beams < (L.beams || 0) && g.spell(p).length >= g.long || g.ducks < (L.ducks || 0) && p.some(c => g.near(c).some(d => g.tiles[d].duck)))); };

    /* ---------- special letters ---------- */
    const pick = list => list[R() * list.length | 0], plain = c => { const t = g.tiles[c]; return t && t.ch && !t.power && !t.gold && !t.ice && !t.vine && !t.charged && t.dry === undefined && t.grow === undefined; }, held = c => (g.held || []).includes(c), count = k => g.tiles.filter(t => t && t[k] !== undefined && t[k] !== false).length;
    g.bury = () => { if (L.still || L.nofreeze || g.rest > 0 || g.tiles.some(t => t && t.power)) return; const c = pick(all().filter(c => plain(c) && row(c) >= deep[col(c)] - 2)); if (c !== undefined) g.tiles[c].power = 'freeze'; return c; };
    g.gild = () => { const want = (L.gold || 0) + (has('gold') ? 1 : 0); for (let k = g.tiles.filter(t => t && t.gold).length; k < want; k++) { const c = pick(all().filter(c => plain(c) && g.open(c) && row(c) < 3 && VALUE[g.tiles[c].ch] < 10)) ?? pick(all().filter(c => plain(c) && g.open(c))); if (c === undefined) return; g.tiles[c].gold = true; } };
    const settle = () => { // everything drops into the gaps, and new letters come in on top
      for (let q = 0; q < COLS; q++) { const keep = []; for (let r = deep[q] - 1; r >= 0; r--) { const t = g.tiles[r * COLS + q]; if (t) keep.push(t); } while (keep.length < deep[q]) keep.push(tile()); keep.forEach((t, k) => { g.tiles[(deep[q] - 1 - k) * COLS + q] = t; }); due = []; }
    };
    const paddle = () => { const home = []; for (let again = true; again;) { again = false; for (let q = 0; q < COLS; q++) { const c = low(q), t = g.tiles[c]; if (t && t.duck) { home.push({ c, id: t.id }); g.ducks++; g.tiles[c] = null; again = true; } } if (again) settle(); } return home; };

    function arm() {
      g.river = L.wander ? 2 : -1; g.wanderIn = L.wander || 0; g.nextRiver = L.wander ? (R() < .5 ? 0 : 4) : -1; g.surgeIn = L.surge || 0; g.dropIn = L.drop || 0; g.leakIn = L.leak || 0;
      g.creepIn = L.creep || 0; g.stormIn = L.storm ? L.storm * .5 : 0; g.jamIn = L.jam ? L.jam * .6 : 0; g.loose = 0; g.gustIn = L.gust || 0; g.gustRow = 1 + (R() * 3 | 0); g.burstIn = L.burst || 0; g.hole = 0; g.dripIn = 0; g.rollIn = L.boulder ? 4 : 0; g.tideIn = L.tide ? L.tide[0] : 0; g.sea = 0; g.tides = 0; g.lamp = 2; g.lampIn = L.lamp || 0; g.swing = 0;
    }
    const enter = i => { for (const k in base.acts[g.act]) if (k in base) L[k] = base[k]; else delete L[k]; g.act = i; Object.assign(L, base.acts[i]); };
    const back = n => { for (let q = 0; q < COLS; q++) g.mud[q] = Math.max(TOP, g.mud[q] - n); };

    /* ---------- setting up ---------- */
    if (from) {
      const { dice, recent, ...was } = JSON.parse(from); if (dice !== undefined && R.jump) R.jump(dice); if (recent) next.recent.push(...recent); if (L.acts && was.act) enter(was.act); Object.assign(g, was); g.used = new Set(g.used); g.rest = Math.min(AGAIN, Math.ceil(g.rest || 0)); g.events = []; ids = Math.max(0, ...g.tiles.filter(Boolean).map(t => t.id));
    } else {
      g.tiles = []; g.tiles = Array.from({ length: size }, (_, c) => row(c) < deep[col(c)] ? tile() : null); due = [];
      const start = L.still ? TOP : L.start === undefined ? .3 : L.start; g.mud = deep.map((d, q) => L.still ? TOP : start - (L.fast && !L.fast[q] || L.wander && q !== 2 ? .6 : 0) - (6 - d) * .3);
      arm(); const spots = all().filter(c => row(c) > 0 && row(c) < deep[col(c)] - 1), take = n => { const o = []; while (o.length < n && spots.length) o.push(spots.splice(R() * spots.length | 0, 1)[0]); return o; };
      if (L.ducks) { const q = [0, 1, 2, 3, 4]; for (let k = 0; k < Math.min(L.ducks, L.flock || 2); k++) { const c = q.splice(R() * q.length | 0, 1)[0] + COLS; g.tiles[c] = { id: g.tiles[c].id, duck: true }; g.hatched++; const i = spots.indexOf(c); if (i >= 0) spots.splice(i, 1); } }
      for (const c of take(L.rocks || 0)) g.tiles[c] = { id: g.tiles[c].id, stone: true };
      for (const c of take(L.ice || 0)) g.tiles[c].ice = true; for (const c of take(L.vines || 0)) g.tiles[c].vine = true;
      take(L.baked || 0).forEach((c, i) => { g.tiles[c].dry = DRY + i * 7; }); for (const c of take(L.crystals || 0)) g.tiles[c].grow = 0;
      if (has('head')) g.points = Math.min(20, L.goal || 20); else if (has('berry') && L.goal) g.points = 5;
      mix(L.easy ? 40 : 22); g.bury(); g.gild();
    }
    function mix(want) { for (let k = 0; k < 60 && g.all(6, want).length < want; k++) for (const t of g.tiles) if (t && t.ch && !t.power && !t.gold) t.ch = draw(); }
    g.shuffle = () => { const s = all().filter(c => g.open(c) && plain(c)); let most = -1, best = null; for (let k = 0; k < 40; k++) { for (let i = s.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0;[g.tiles[s[i]].ch, g.tiles[s[j]].ch] = [g.tiles[s[j]].ch, g.tiles[s[i]].ch]; } if (k > 6) for (const c of s) if (R() < .3) g.tiles[c].ch = draw(); const n = g.all(6, 14).length; if (n >= 14 && g.helps()) return true; if (n > most) { most = n; best = s.map(c => g.tiles[c].ch); } } s.forEach((c, i) => { g.tiles[c].ch = best[i]; }); return most > 0; }; // with little room, the best of forty tries

    /* ---------- winning, losing, time ---------- */
    const end = (win, why) => { if (!g.over) { g.over = { win, why }; g.events.push({ type: 'over' }); } };
    g.jobs = () => { const o = []; if (L.goal) o.push({ t: 'logs', have: Math.min(g.points, L.goal), need: L.goal }); if (L.beams) o.push({ t: 'beams', have: Math.min(g.beams, L.beams), need: L.beams }); if (L.ducks) o.push({ t: 'ducks', have: g.ducks, need: L.ducks }); return o; };
    g.done = () => !!L.goal && g.jobs().every(j => j.have >= j.need);
    g.speed = q => (((L.fast && L.fast[q]) || (g.river === q ? L.rush : 0) || L.pace || 0) + (L.more || 0) * g.time) * (L.late && L.goal ? 1 + L.late * Math.max(0, g.points / L.goal - .6) / .4 : 1) * (1.35 - 1.02 * Math.max(0, g.mud[q]) / deep[q]) * (has('slow') ? .8 : 1) * (has('wheel') ? .95 : 1);
    const hit = () => { const q = g.mud.findIndex((m, q) => m >= deep[q]); if (q < 0) return; if (has('wind') && !g.saved) { g.saved = true; g.mud = g.mud.map(m => Math.max(TOP, m - 3)); g.events.push({ type: 'saved' }); return; } g.hit = q; end(false, 'buried'); };
    g.tick = dt => {
      if (g.over || L.still || L.turn) return; g.time += dt;
      if (g.frozen > 0) { g.frozen = Math.max(0, g.frozen - dt); return; }
      for (let q = 0; q < COLS; q++) slide(q, g.speed(q) * dt);
      if (L.surge && (g.surgeIn -= dt) <= 0) { for (let q = 0; q < COLS; q++) slide(q, L.by * (has('slow') ? .8 : 1) * Math.min(1, (deep[q] - g.mud[q]) / 1.6)); g.surgeIn = L.surge; g.events.push({ type: 'surge' }); }
      if (L.wander && (g.wanderIn -= dt) <= 0) wander();
      if (L.drop && (g.dropIn -= dt) <= 0) { g.dropIn = L.drop; if (g.tiles.filter(t => t && t.stone).length < 6) { const c = pick(all().filter(c => plain(c) && !(g.held || []).includes(c))); if (c !== undefined) { g.tiles[c] = { id: ++ids, stone: true }; g.events.push({ type: 'rock', c }); } } }
      if (L.leak && g.points > 0 && (g.leakIn -= dt) <= 0) { g.leakIn = L.leak; if (g.points < L.goal) { g.points--; g.events.push({ type: 'leak' }); } }
      pass(dt); hit();
    };
    function slide(q, by) { const m = g.mud[q], stop = deep[q] - g.wet(q); g.mud[q] = g.wet(q) ? Math.max(m, Math.min(m + by, stop)) : m + by; } // mud stops at the water's edge
    const lose = n => { if (g.points >= L.goal) return 0; const had = g.points; g.points = Math.max(0, had - n); return had - g.points; }; // a dam with all its logs is safe
    function pass(dt) {
      const say = (type, o) => g.events.push({ type, ...o }), free = c => plain(c) && !held(c);
      if (L.baked) g.tiles.forEach((t, c) => { if (!t || t.dry === undefined) return; t.dry -= dt; if (t.dry <= 0 && !held(c)) { if (count('stone') < 6) { g.tiles[c] = { id: ++ids, stone: true }; say('crumble', { c }); } else delete t.dry; } });
      if (L.crystals) for (const t of g.tiles) if (t && t.grow !== undefined) t.grow += dt;
      if (L.creep && (g.creepIn -= dt) <= 0) { g.creepIn = L.creep; const v = all().filter(c => g.tiles[c].vine), to = v.length ? v.flatMap(g.near).filter(free) : all().filter(c => free(c) && row(c) > 1), c = v.length < 8 ? pick(to) : undefined; if (c !== undefined) { g.tiles[c].vine = true; say('creep', { c }); } }
      if (L.storm && (g.stormIn -= dt) <= 0) { g.stormIn = L.storm; const c = count('charged') < 2 ? pick(all().filter(c => free(c) && g.open(c))) : undefined; if (c !== undefined) { g.tiles[c].charged = true; say('bolt', { c }); } }
      if (L.jam) { if (g.loose > 0) { if ((g.loose -= dt) <= 0) { g.loose = 0; g.jamIn = L.jam; say('crash', { n: lose(6) }); } } else if ((g.jamIn -= dt) <= 0) { g.loose = CATCH; say('jam'); } }
      if (L.gust && (g.gustIn -= dt) <= 0) { g.gustIn = L.gust; const r = g.gustRow, on = count('ice') < 9 ? [0, 1, 2, 3, 4].map(q => r * COLS + q).filter(c => g.cell(c) && free(c)) : []; for (const c of on) g.tiles[c].ice = true; g.gustRow = pick([1, 2, 3, 4].filter(k => k !== r)); say('gust', { r, on }); }
      if (L.burst) { if (g.hole > 0) { if ((g.dripIn -= dt) <= 0) { g.dripIn = 1.3; if (lose(1)) say('leak'); } if ((g.hole -= dt) <= 0) { g.hole = 0; g.burstIn = L.burst; say('patched'); } } else if ((g.burstIn -= dt) <= 0) { g.burstIn = L.burst; if (g.points > 9 && g.points < L.goal) { g.hole = HOLE; g.dripIn = 1.3; say('burst'); } } }
      if (L.boulder && (g.rollIn -= dt) <= 0) roll(say, free);
      const idle = n => !(g.held || []).length || n < -2.5; // the tide and the lamp wait a moment for a word being traced
      if (L.tide && (g.tideIn -= dt) <= 0 && idle(g.tideIn)) { const up = !g.sea, n = up ? g.tideTo() : 0; if (up && !n) g.tideIn = 2; else { g.sea = n; if (up) g.tides++; g.tideIn = L.tide[up ? 1 : 0]; say('tide', { up, high: n }); } }
      if (L.lamp && (g.lampIn -= dt) <= 0 && idle(g.lampIn)) { g.lampIn = L.lamp; g.swing++; g.lamp = [2, 3, 2, 1][g.swing % 4]; say('lamp', { q: g.lamp }); }
    }
    g.tideTo = () => { let n = L.rise ? 1 + g.tides % 3 : L.high || 2; const roomy = q => deep[q] - Math.max(0, n - rows + deep[q]) - Math.floor(Math.max(0, g.mud[q] + .5)) > 1; while (n && [0, 1, 2, 3, 4].filter(roomy).length < 3) n--; return n; };
    function roll(say, free) {
      const c = g.tiles.findIndex(t => t && t.big); if (c < 0) { const q = pick([0, 1, 2, 3, 4].filter(free)); if (q === undefined) { g.rollIn = 1; return; } g.tiles[q] = { id: ++ids, stone: true, big: true, hp: L.hits || 3 }; g.rollIn = L.boulder; return say('boulder', { c: q }); }
      if ((g.held || []).some(h => col(h) === col(c))) { g.rollIn = .5; return; } g.rollIn = L.boulder;
      if (c === low(col(c))) { g.tiles[c] = null; settle(); g.rollIn = 6; return say('smash', { c, n: lose(10) }); } const t = g.tiles[c]; g.tiles[c] = g.tiles[c + COLS]; g.tiles[c + COLS] = t; say('roll', { c: c + COLS });
    }
    function wander() { g.river = g.nextRiver; g.wanderIn = L.wander; const o = [0, 1, 2, 3, 4].filter(q => Math.abs(q - g.river) > 1); g.nextRiver = pick(o); g.events.push({ type: 'river', q: g.river }); }
    g.step = q => (L.fast && L.fast[q] || (g.river === q ? L.rush : 0) || L.turn) * (1 + (L.steep || 0) * g.words.length) * (has('slow') ? .8 : 1);

    /* ---------- a word ---------- */
    g.play = p => {
      const hot = p.filter(c => g.tiles[c].charged), w = g.spell(p), sum = g.tally(p), out = { w, pts: sum.total, on: sum.on, broke: [], thawed: [], cut: [], ducks: [], zap: hot.length, caught: g.loose > 0, plug: g.hole > 0 && w.length >= g.long, hit: 0, smash: false, act: 0, freeze: p.some(c => g.tiles[c].power === 'freeze'), beam: w.length >= g.long, from: g.points };
      g.used.add(w); g.words.push({ w, pts: sum.total }); if (out.beam) g.beams++;
      if (!L.still) for (const c of p) { const push = g.logs(c) * PUSH * (has('paws') ? 1.4 : 1); g.mud[col(c)] = Math.max(TOP, g.mud[col(c)] - push); if (has('wide')) for (const q of [col(c) - 1, col(c) + 1]) if (q >= 0 && q < COLS) g.mud[q] = Math.max(TOP, g.mud[q] - push * .4); }
      for (const c of hot) for (let q = 0; q < COLS; q++) if (Math.abs(q - col(c)) <= 1) g.mud[q] = Math.max(TOP, g.mud[q] - ZAP); if (out.caught) { g.loose = 0; g.jamIn = L.jam; } if (out.plug) { g.hole = 0; g.burstIn = L.burst; }
      g.points += sum.total + (out.caught ? 6 : 0); if (L.goal && !L.over) g.points = Math.min(L.goal, g.points);
      const old = ids, gone = new Set(p), hop = new Set(); let big = -1; for (const c of p) for (const d of g.near(c)) { const t = g.tiles[d]; if (!t || gone.has(d)) continue; if (t.duck) hop.add(t); else if (t.big) big = d; else if (t.stone) { gone.add(d); out.broke.push(d); } else if (t.ice) { t.ice = false; out.thawed.push(d); } else if (t.vine) { t.vine = false; out.cut.push(d); } }
      if (big >= 0) { out.hit = 3 - --g.tiles[big].hp; if (out.hit > 2) { gone.add(big); out.broke.push(big); out.smash = true; g.rollIn = 6; g.points = Math.min(L.goal || 1e9, g.points + 10); } }
      for (const c of gone) g.tiles[c] = null; settle();
      for (const t of [...hop].sort((a, b) => g.tiles.indexOf(b) - g.tiles.indexOf(a))) { const c = g.tiles.indexOf(t), d = c + COLS; if (g.cell(d) && g.tiles[d] && !g.tiles[d].duck) { g.tiles[c] = g.tiles[d]; g.tiles[d] = t; } } out.hops = hop.size; out.ducks = paddle();
      if (L.ducks > g.hatched && g.hatched - g.ducks < (L.flock || 2)) { const q = pick([0, 1, 2, 3, 4].filter(q => { const t = g.tiles[q + COLS]; return t && t.ch && !t.power; })); if (q !== undefined) { g.tiles[q + COLS] = { id: ++ids, duck: true }; g.hatched++; } }
      if (out.freeze) { g.frozen = L.turn ? 3 : COLD + (has('deep') ? 5 : 0) + (has('lantern') ? 2 : 0); g.rest = AGAIN - (has('jars') ? 1 : 0); } else if (g.rest > 0) g.rest--;
      if (!out.freeze && has('chill') && sum.total >= 15 && !L.turn && !L.still) { g.frozen = Math.max(g.frozen, 4); out.on.push('chill'); }
      if (L.duckice && out.ducks.length) g.frozen = Math.max(g.frozen, L.duckice * out.ducks.length);
      if (L.late && out.from < L.goal * .6 && g.points >= L.goal * .6 && !g.done()) g.events.push({ type: 'late' });
      if (L.acts) { const n = Math.min(L.acts.length - 1, g.points / L.goal * L.acts.length | 0); if (n > g.act && !g.done()) { enter(n); arm(); back(1.2); out.act = n; g.events.push({ type: 'act', n }); } }
      if (g.done()) end(true, 'dam');
      else {
        if (L.turn) { if (g.frozen > 0) g.frozen--; else { pass(5); for (let q = 0; q < COLS; q++) slide(q, g.step(q)); } if (L.wander && --g.wanderIn <= 0) wander(); hit(); }
        if (!g.over && L.words && g.words.length >= L.words) end(true, 'words');
      }
      if (!g.over) {
        out.blue = g.bury(); out.soon = g.rest; g.gild(); const fresh = () => pick(all().filter(c => plain(c) && g.tiles[c].id > old)), some = (n, k, put) => { for (let i = 0; i < 2 && n && count(k) < n * (i ? .5 : 1); i++) { const c = fresh(); if (c !== undefined) put(c); } };
        some(L.rocks, 'stone', c => { g.tiles[c] = { id: g.tiles[c].id, stone: true }; }); some(L.ice, 'ice', c => { g.tiles[c].ice = true; }); some(L.vines, 'vine', c => { g.tiles[c].vine = true; }); some(L.baked, 'dry', c => { g.tiles[c].dry = DRY; }); some(L.crystals, 'grow', c => { g.tiles[c].grow = 0; }); out.stuck = !g.helps();
      }
      return out;
    };
    const plainTile = t => t && Object.fromEntries(['id', 'ch', 'power', 'gold', 'ice', 'stone', 'duck', 'big', 'hp', 'charged', 'dry', 'grow', 'vine'].filter(k => t[k] !== undefined && t[k] !== false).map(k => [k, t[k]]));
    g.pack = () => JSON.stringify({ dice: R.state && R.state(), recent: next.recent, tiles: g.tiles.map(plainTile), mud: g.mud, time: g.time, points: g.points, words: g.words, used: [...g.used], over: g.over, frozen: g.frozen, rest: g.rest, beams: g.beams, ducks: g.ducks, hatched: g.hatched, river: g.river, nextRiver: g.nextRiver, wanderIn: g.wanderIn, surgeIn: g.surgeIn, dropIn: g.dropIn, leakIn: g.leakIn, saved: g.saved, hit: g.hit, ...Object.fromEntries(['act', 'creepIn', 'stormIn', 'jamIn', 'loose', 'gustIn', 'gustRow', 'burstIn', 'hole', 'dripIn', 'rollIn', 'tideIn', 'sea', 'tides', 'lamp', 'lampIn', 'swing'].map(k => [k, g[k]])) });
    return g;
  }
  return { VALUE, GOLD, BEAM, COLD, AGAIN, COLS, DRY, CATCH, Game };
});
