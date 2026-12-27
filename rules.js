/* Landslide's rules. Pure: no page and no clock of its own, so simulated players can try every level (scripts/tune.js).
   The one idea: the number on a letter is how many logs it adds to Chip's dam, and those same logs push the mud back up that letter's column.
   Finish the dam before the mud reaches the bottom of any column. Everything else is a twist a level can switch on:
     fast {column: speed}   rivers of mud              wander seconds   the river moves to another column
     surge seconds, by      the mud jumps down         turn rows        no clock: the mud only moves after a word
     rocks n, drop seconds  rocks to break             ice n            frozen letters to thaw
     gold n                 letters worth triple       deep [5 depths]  uneven ground
     beams n                words of 5+ letters        ducks n          ducklings to bring down (they hop when a word touches them)
     leak seconds           a log floats away          words n          a limit, for scores      still: no mud at all */
(function (root, make) { if (typeof module === 'object') module.exports = make(); else root.Rules = make(); })(this, function () {
  const VALUE = { A: 1, E: 1, I: 1, L: 1, N: 1, O: 1, R: 1, S: 1, T: 1, D: 2, G: 2, U: 2, B: 3, C: 3, H: 3, M: 3, P: 3, F: 4, W: 4, Y: 4, K: 6, V: 6, J: 10, QU: 10, X: 10, Z: 10 };
  const FREQ = { A: 80, B: 20, C: 32, D: 38, E: 112, F: 18, G: 25, H: 28, I: 72, J: 3, K: 13, L: 50, M: 28, N: 58, O: 68, P: 28, QU: 4, R: 64, S: 56, T: 66, U: 34, V: 10, W: 16, X: 4, Y: 20, Z: 4 }, KEYS = Object.keys(FREQ), VOWELS = 'AEIOU';
  const COLS = 5, PUSH = .34, TOP = -.35, GOLD = 3, COLD = 8, REST = 18, BEAM = 5; // PUSH: rows of mud one log pushes back

  function bag(R) {
    const recent = [];
    return ban => {
      const vow = recent.filter(c => VOWELS.includes(c)).length / (recent.length || 1); let sum = 0;
      const w = KEYS.map(k => { let v = FREQ[k]; if (recent.filter(c => c === k).length > 1) v *= .15; if (VOWELS.includes(k)) v *= vow < .34 ? 2 : vow > .46 ? .4 : 1; if (ban && ban(k)) v = 0; sum += v; return v; });
      let x = R() * sum, i = 0; while ((x -= w[i]) >= 0 && i < KEYS.length - 1) i++;
      recent.push(KEYS[i]); if (recent.length > 12) recent.shift(); return KEYS[i];
    };
  }

  function Game(L, R, dict, boons, from) {
    const rows = L.rows || 6, size = rows * COLS, deep = L.deep || Array(COLS).fill(rows), has = s => g.boons.includes(s), next = bag(R);
    const g = { L, rows, cols: COLS, deep, boons: boons || [], time: 0, points: 0, words: [], used: new Set(), over: null, frozen: 0, rest: 0, beams: 0, ducks: 0, hatched: 0, events: [], PUSH, TOP };
    let ids = 0; const col = g.col = c => c % COLS, row = g.row = c => c / COLS | 0, low = q => (deep[q] - 1) * COLS + q; // low: the bottom cell of a column
    g.cell = c => c >= 0 && c < size && row(c) < deep[col(c)];
    g.near = c => { const r = row(c), q = col(c), o = []; for (let y = r - 1; y <= r + 1; y++) for (let z = q - 1; z <= q + 1; z++) if (y >= 0 && z >= 0 && z < COLS && (y !== r || z !== q) && g.cell(y * COLS + z)) o.push(y * COLS + z); return o; };
    let due = []; // letters dealt but not on the board yet
    const draw = () => { const v = (g.tiles || []).map(t => t && VALUE[t.ch] || 0).concat(due.map(k => VALUE[k])), ten = v.filter(n => n > 9).length, six = v.filter(n => n > 5).length; return next(k => VALUE[k] > 5 && (six > 3 || VALUE[k] > 9 && ten > 1)); };
    const tile = () => { const ch = draw(); due.push(ch); return { id: ++ids, ch }; }, all = g.cells = () => g.tiles.map((t, c) => c).filter(c => g.tiles[c]);
    g.at = c => g.tiles[c]; g.spell = p => p.map(c => g.tiles[c].ch).join('');
    g.logs = c => { const t = g.tiles[c], v = VALUE[t.ch]; return (v + (has('vowel') && VOWELS.includes(t.ch[0]) && t.ch !== 'QU' ? 1 : 0)) * (t.gold ? GOLD : 1) * (has('treasure') && v >= 6 ? 2 : 1); };
    g.tally = p => {
      const base = p.reduce((s, c) => s + g.logs(c), 0), n = g.spell(p).length, on = []; let more = 0;
      if (has('teeth') && n >= 5) { more += 5; on.push('teeth'); } if (has('sticks') && n === 3) { more += 3; on.push('sticks'); }
      if (has('first') && !g.words.length) { more += base; on.push('first'); }
      if (has('vowel') && p.some(c => VOWELS.includes(g.tiles[c].ch))) on.push('vowel'); if (has('treasure') && p.some(c => VALUE[g.tiles[c].ch] >= 6)) on.push('treasure');
      return { base, total: base + more, on };
    };
    g.worth = p => g.tally(p).total;
    g.open = c => { const t = g.tiles[c]; return !!t && !!t.ch && !t.ice && (c === low(col(c)) || row(c) + .5 > g.mud[col(c)]); }; // the bottom letter always works, or a covered column could never be saved
    g.all = (max = 7, some = 1e9) => {
      const out = [], seen = new Uint8Array(size), ok = Array.from({ length: size }, (_, c) => g.open(c)), near = Array.from({ length: size }, (_, c) => ok[c] ? g.near(c).filter(d => ok[d]) : []);
      const go = (c, k, p) => { for (const h of g.tiles[c].ch) { k = dict.next[k * 26 + h.charCodeAt(0) - 65]; if (!k) return; } p = [...p, c]; seen[c] = 1; if (dict.end[k] && p.length > 1) { const w = g.spell(p); if (w.length > 2 && !g.used.has(w)) out.push(p); } if (p.length < max && out.length < some) for (const d of near[c]) if (!seen[d]) go(d, k, p); seen[c] = 0; };
      for (let c = 0; c < size && out.length < some; c++) if (ok[c]) go(c, 0, []); return out;
    };

    g.helps = () => { const a = g.all(6, g.points >= L.goal && L.goal ? 1e9 : 3); return a.length && (!L.goal || g.points < L.goal || a.some(p => g.beams < (L.beams || 0) && g.spell(p).length >= BEAM || g.ducks < (L.ducks || 0) && p.some(c => g.near(c).some(d => g.tiles[d].duck)))); };

    /* ---------- special letters ---------- */
    const pick = list => list[R() * list.length | 0], plain = c => { const t = g.tiles[c]; return t && t.ch && !t.power && !t.gold && !t.ice; };
    g.bury = () => { if (L.still || L.nofreeze || g.rest > 0 || g.tiles.some(t => t && t.power)) return; const c = pick(all().filter(c => plain(c) && row(c) >= deep[col(c)] - 2)); if (c !== undefined) g.tiles[c].power = 'freeze'; };
    g.gild = () => { const want = (L.gold || 0) + (has('gold') ? 1 : 0); for (let k = g.tiles.filter(t => t && t.gold).length; k < want; k++) { const c = pick(all().filter(c => plain(c) && g.open(c) && row(c) < 3 && VALUE[g.tiles[c].ch] < 10)) ?? pick(all().filter(c => plain(c) && g.open(c))); if (c === undefined) return; g.tiles[c].gold = true; } };
    const settle = () => { // everything drops into the gaps, and new letters come in on top
      for (let q = 0; q < COLS; q++) { const keep = []; for (let r = deep[q] - 1; r >= 0; r--) { const t = g.tiles[r * COLS + q]; if (t) keep.push(t); } while (keep.length < deep[q]) keep.push(tile()); keep.forEach((t, k) => { g.tiles[(deep[q] - 1 - k) * COLS + q] = t; }); due = []; }
    };
    const paddle = () => { const home = []; for (let again = true; again;) { again = false; for (let q = 0; q < COLS; q++) { const c = low(q), t = g.tiles[c]; if (t && t.duck) { home.push({ c, id: t.id }); g.ducks++; g.tiles[c] = null; again = true; } } if (again) settle(); } return home; };

    /* ---------- setting up ---------- */
    if (from) {
      Object.assign(g, JSON.parse(from)); g.used = new Set(g.used); g.events = []; ids = Math.max(0, ...g.tiles.filter(Boolean).map(t => t.id));
    } else {
      g.tiles = []; g.tiles = Array.from({ length: size }, (_, c) => row(c) < deep[col(c)] ? tile() : null); due = [];
      const start = L.still ? TOP : L.start === undefined ? .3 : L.start; g.mud = deep.map((d, q) => L.still ? TOP : start - (L.fast && !L.fast[q] || L.wander && q !== 2 ? .6 : 0) - (6 - d) * .3);
      g.river = L.wander ? 2 : -1; g.wanderIn = L.wander || 0; g.nextRiver = L.wander ? (R() < .5 ? 0 : 4) : -1; g.surgeIn = L.surge || 0; g.dropIn = L.drop || 0; g.leakIn = L.leak || 0;
      const spots = all().filter(c => row(c) > 0 && row(c) < deep[col(c)] - 1), take = n => { const o = []; while (o.length < n && spots.length) o.push(spots.splice(R() * spots.length | 0, 1)[0]); return o; };
      if (L.ducks) { const q = [0, 1, 2, 3, 4]; for (let k = 0; k < Math.min(L.ducks, 2); k++) { const c = q.splice(R() * q.length | 0, 1)[0] + COLS; g.tiles[c] = { id: g.tiles[c].id, duck: true }; g.hatched++; const i = spots.indexOf(c); if (i >= 0) spots.splice(i, 1); } }
      for (const c of take(L.rocks || 0)) g.tiles[c] = { id: g.tiles[c].id, stone: true };
      for (const c of take(L.ice || 0)) g.tiles[c].ice = true;
      if (has('head')) g.points = Math.min(20, L.goal || 20);
      mix(L.easy ? 40 : 22); g.bury(); g.gild();
    }
    function mix(want) { for (let k = 0; k < 60 && g.all(6, want).length < want; k++) for (const t of g.tiles) if (t && t.ch && !t.power && !t.gold) t.ch = draw(); }
    g.shuffle = () => { const s = all().filter(c => g.open(c) && !g.tiles[c].power && !g.tiles[c].gold); for (let k = 0; k < 40; k++) { for (let i = s.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0;[g.tiles[s[i]].ch, g.tiles[s[j]].ch] = [g.tiles[s[j]].ch, g.tiles[s[i]].ch]; } if (k > 6) for (const c of s) if (R() < .3) g.tiles[c].ch = draw(); if (g.all(6, 14).length >= 14 && g.helps()) return true; } return g.all(6, 1).length > 0; };

    /* ---------- winning, losing, time ---------- */
    const end = (win, why) => { if (!g.over) { g.over = { win, why }; g.events.push({ type: 'over' }); } };
    g.jobs = () => { const o = []; if (L.goal) o.push({ t: 'logs', have: Math.min(g.points, L.goal), need: L.goal }); if (L.beams) o.push({ t: 'beams', have: Math.min(g.beams, L.beams), need: L.beams }); if (L.ducks) o.push({ t: 'ducks', have: g.ducks, need: L.ducks }); return o; };
    g.done = () => !!L.goal && g.jobs().every(j => j.have >= j.need);
    g.speed = q => (((L.fast && L.fast[q]) || (g.river === q ? L.rush : 0) || L.pace || 0) + (L.more || 0) * g.time) * (1.35 - 1.02 * Math.max(0, g.mud[q]) / deep[q]) * (has('slow') ? .8 : 1);
    const hit = () => { const q = g.mud.findIndex((m, q) => m >= deep[q]); if (q < 0) return; if (has('wind') && !g.saved) { g.saved = true; g.mud = g.mud.map(m => Math.max(TOP, m - 3)); g.events.push({ type: 'saved' }); return; } g.hit = q; end(false, 'buried'); };
    g.tick = dt => {
      if (g.over || L.still || L.turn) return; g.time += dt;
      if (g.rest > 0 && (g.rest -= dt) <= 0) g.bury();
      if (g.frozen > 0) { g.frozen = Math.max(0, g.frozen - dt); return; }
      for (let q = 0; q < COLS; q++) g.mud[q] += g.speed(q) * dt;
      if (L.surge && (g.surgeIn -= dt) <= 0) { for (let q = 0; q < COLS; q++) g.mud[q] += L.by * (has('slow') ? .8 : 1) * Math.min(1, (deep[q] - g.mud[q]) / 1.6); g.surgeIn = L.surge; g.events.push({ type: 'surge' }); }
      if (L.wander && (g.wanderIn -= dt) <= 0) wander();
      if (L.drop && (g.dropIn -= dt) <= 0) { g.dropIn = L.drop; if (g.tiles.filter(t => t && t.stone).length < 6) { const c = pick(all().filter(c => plain(c) && !(g.held || []).includes(c))); if (c !== undefined) { g.tiles[c] = { id: ++ids, stone: true }; g.events.push({ type: 'rock', c }); } } }
      if (L.leak && g.points > 0 && (g.leakIn -= dt) <= 0) { g.leakIn = L.leak; if (g.points < L.goal) { g.points--; g.events.push({ type: 'leak' }); } }
      hit();
    };
    function wander() { g.river = g.nextRiver; g.wanderIn = L.wander; const o = [0, 1, 2, 3, 4].filter(q => Math.abs(q - g.river) > 1); g.nextRiver = pick(o); g.events.push({ type: 'river', q: g.river }); }
    g.step = q => (L.fast && L.fast[q] || (g.river === q ? L.rush : 0) || L.turn) * (1 + (L.steep || 0) * g.words.length) * (has('slow') ? .8 : 1);

    /* ---------- a word ---------- */
    g.play = p => {
      const w = g.spell(p), sum = g.tally(p), out = { w, pts: sum.total, on: sum.on, broke: [], thawed: [], ducks: [], freeze: p.some(c => g.tiles[c].power === 'freeze'), beam: w.length >= BEAM, from: g.points };
      g.used.add(w); g.words.push({ w, pts: sum.total }); if (out.beam) g.beams++;
      if (!L.still) for (const c of p) { const push = g.logs(c) * PUSH * (has('paws') ? 1.4 : 1); g.mud[col(c)] = Math.max(TOP, g.mud[col(c)] - push); if (has('wide')) for (const q of [col(c) - 1, col(c) + 1]) if (q >= 0 && q < COLS) g.mud[q] = Math.max(TOP, g.mud[q] - push * .4); }
      g.points += sum.total; if (L.goal && !L.over) g.points = Math.min(L.goal, g.points);
      const old = ids, gone = new Set(p), hop = new Set(); for (const c of p) for (const d of g.near(c)) { const t = g.tiles[d]; if (!t || gone.has(d)) continue; if (t.duck) hop.add(t); else if (t.stone) { gone.add(d); out.broke.push(d); } else if (t.ice) { t.ice = false; out.thawed.push(d); } }
      for (const c of gone) g.tiles[c] = null; settle();
      for (const t of [...hop].sort((a, b) => g.tiles.indexOf(b) - g.tiles.indexOf(a))) { const c = g.tiles.indexOf(t), d = c + COLS; if (g.cell(d) && g.tiles[d] && !g.tiles[d].duck) { g.tiles[c] = g.tiles[d]; g.tiles[d] = t; } } out.hops = hop.size; out.ducks = paddle();
      if (L.ducks > g.hatched && g.hatched - g.ducks < 2) { const q = pick([0, 1, 2, 3, 4].filter(q => { const t = g.tiles[q + COLS]; return t && t.ch && !t.power; })); if (q !== undefined) { g.tiles[q + COLS] = { id: ++ids, duck: true }; g.hatched++; } }
      if (out.freeze) { g.frozen = L.turn ? 3 : COLD + (has('deep') ? 5 : 0); g.rest = L.turn ? 6 : REST; }
      else if (has('chill') && sum.total >= 15 && !L.turn && !L.still) { g.frozen = Math.max(g.frozen, 4); out.on.push('chill'); }
      if (g.done()) end(true, 'dam');
      else {
        if (L.turn) { if (g.frozen > 0) g.frozen--; else for (let q = 0; q < COLS; q++) g.mud[q] = g.mud[q] + g.step(q); if (g.rest > 0) g.rest--; if (L.wander && --g.wanderIn <= 0) wander(); hit(); }
        if (!g.over && L.words && g.words.length >= L.words) end(true, 'words');
      }
      if (!g.over) { g.bury(); g.gild(); const fresh = () => pick(all().filter(c => plain(c) && g.tiles[c].id > old)), count = k => g.tiles.filter(t => t && t[k]).length; for (let k = 0; k < 2 && L.rocks && count('stone') < L.rocks * (k ? .5 : 1); k++) { const c = fresh(); if (c !== undefined) g.tiles[c] = { id: g.tiles[c].id, stone: true }; } for (let k = 0; k < 2 && L.ice && count('ice') < L.ice * (k ? .5 : 1); k++) { const c = fresh(); if (c !== undefined) g.tiles[c].ice = true; } out.stuck = !g.helps(); }
      return out;
    };
    const plainTile = t => t && Object.fromEntries(['id', 'ch', 'power', 'gold', 'ice', 'stone', 'duck'].filter(k => t[k]).map(k => [k, t[k]]));
    g.pack = () => JSON.stringify({ tiles: g.tiles.map(plainTile), mud: g.mud, time: g.time, points: g.points, words: g.words, used: [...g.used], over: g.over, frozen: g.frozen, rest: g.rest, beams: g.beams, ducks: g.ducks, hatched: g.hatched, river: g.river, nextRiver: g.nextRiver, wanderIn: g.wanderIn, surgeIn: g.surgeIn, dropIn: g.dropIn, leakIn: g.leakIn, saved: g.saved, hit: g.hit });
    return g;
  }
  return { VALUE, GOLD, BEAM, COLD, COLS, Game };
});
