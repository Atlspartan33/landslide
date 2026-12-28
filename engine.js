/* Landslide rules. Pure: no DOM, no clock, no Math.random. */
(function (root, make) {
  if (typeof module === 'object') module.exports = make(); else root.Engine = make();
})(this, function () {
  const N = 5, SIZE = N * N, MAX_CHAIN = 5;
  const SLIDE = 6, FALL = 2; // each letter that falls also adds FALL points, so digging still pays at x5
  const WEIGHT = { A: 80, B: 20, C: 32, D: 38, E: 112, F: 18, G: 25, H: 28, I: 72, J: 3, K: 14, L: 50, M: 28, N: 58, O: 68, P: 28, QU: 4, R: 64, S: 56, T: 66, U: 34, V: 11, W: 16, X: 4, Y: 20, Z: 4 };
  const LETTERS = Object.keys(WEIGHT), RARE = { J: 1, X: 1, Z: 1, QU: 1 };
  const VALUE = { A: 2, E: 2, I: 2, L: 2, N: 2, O: 2, R: 2, S: 2, T: 2, D: 4, G: 4, U: 4, B: 6, C: 6, H: 6, M: 6, P: 6, F: 8, W: 8, Y: 8, K: 20, V: 20, J: 40, QU: 40, X: 40, Z: 40 };
  const LEFTOVER = 100; // points for each unused word when a level's goal is met
  const VOWEL = { A: 1, E: 1, I: 1, O: 1, U: 1 };

  /* Skill Run. A skill is picked after each round and kept until the run ends. Names, wording and round targets are in skills.js.
     Buried power-ups: one low letter at a time carries one, and spelling with it collects it. */
  const BOTTOM = SIZE - N, BURY = { hint: 4, shuffle: 3, freeze: 3, quake: 1.5 };
  const has = (g, s) => g.skills.includes(s);
  const slideAt = g => has(g, 'loose') ? SLIDE - 1 : SLIDE;
  const worth = (g, i) => { const v = VALUE[g.board[i].ch]; return (v >= 20 && has(g, 'rare') ? v * 4 : v) + (i >= BOTTOM && has(g, 'bedrock') ? 15 : 0); };
  function boost(g, path, word, fell) {
    const on = []; let times = 1;
    const use = (s, yes, x) => { if (yes && has(g, s)) { on.push(s); times *= x || 1; } };
    use('bedrock', path.some(i => i >= BOTTOM)); use('loose', fell < SLIDE && fell >= slideAt(g)); use('heavy', fell > 0);
    use('small', word.length === 3, 2); use('echo', new Set(word).size < word.length, 2); use('wide', new Set(path.map(i => i % N)).size >= 4, 2);
    use('roped', g.words.length && g.words[g.words.length - 1].word.slice(-1) === word[0], 3);
    use('shock', g.shock, 2); use('last', g.left === 1 && !g.hold && !(has(g, 'long') && word.length >= 6), 3); use('long', word.length >= 6);
    use('rare', path.some(i => VALUE[g.board[i].ch] >= 20)); use('dig', path.some(i => g.board[i].gem), 2);
    return { on, times };
  }

  function rng(seed) {
    let a = seed >>> 0;
    const next = function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    next.state = () => a; next.jump = s => { a = s | 0; };
    return next;
  }

  function dictionary(common, extra) {
    const list = common.split(' '), all = new Set(list);
    for (const w of extra.split(' ')) all.add(w);
    let cap = 1; for (const w of list) cap += w.length;
    const next = new Int32Array(cap * 26), end = new Uint8Array(cap);
    let n = 1;
    for (const w of list) {
      let p = 0;
      for (let i = 0; i < w.length; i++) {
        const k = p * 26 + w.charCodeAt(i) - 97;
        if (!next[k]) next[k] = n++;
        p = next[k];
      }
      end[p] = 1;
    }
    return { all, next: next.slice(0, n * 26), end: end.slice(0, n) };
  }

  const NEAR = Array.from({ length: SIZE }, (_, i) => {
    const r = i / N | 0, c = i % N, out = [];
    for (let y = r - 1; y <= r + 1; y++) for (let x = c - 1; x <= c + 1; x++)
      if (y >= 0 && y < N && x >= 0 && x < N && (y !== r || x !== c)) out.push(y * N + x);
    return out;
  });
  const near = (a, b) => NEAR[a].includes(b);

  const open = t => !t.ball && !t.lock;

  function falls(board, path) {
    const low = [-1, -1, -1, -1, -1], out = [];
    for (const i of path) { const c = i % N; if (i > low[c]) low[c] = i; }
    for (let c = 0; c < N; c++) for (let i = low[c] - N; i >= 0; i -= N) if (!path.includes(i) && !board[i].ball) out.push(i);
    return out;
  }
  const rank = (fell, fresh) => (fell >= SLIDE ? 200 : fresh ? 100 : 0) + fell;

  function solve(board, dict) {
    const found = new Map(), used = new Uint8Array(SIZE), path = [];
    const step = (node, ch) => {
      for (let i = 0; i < ch.length; i++) { node = dict.next[node * 26 + ch.charCodeAt(i) - 65]; if (!node) return 0; }
      return node;
    };
    const walk = (i, node, word, fresh) => {
      if (!open(board[i])) return;
      node = step(node, board[i].ch); if (!node) return;
      used[i] = 1; path.push(i); word += board[i].ch; fresh = fresh || board[i].fresh;
      if (dict.end[node]) {
        const had = found.get(word), fell = falls(board, path).length;
        if (!had || rank(fell, fresh) > rank(had.fell, had.fresh)) found.set(word, { path: path.slice(), fresh, fell });
      }
      for (const j of NEAR[i]) if (!used[j]) walk(j, node, word, fresh);
      used[i] = 0; path.pop();
    };
    for (let i = 0; i < SIZE; i++) walk(i, 0, '', false);
    return found;
  }

  function draw(rand, letters, rareBoost) {
    const count = {}; let vowels = 0;
    for (const ch of letters) { count[ch] = (count[ch] || 0) + 1; if (VOWEL[ch]) vowels++; }
    const share = letters.length ? vowels / letters.length : 0.4;
    let total = 0;
    const w = LETTERS.map(ch => {
      let v = WEIGHT[ch] * (RARE[ch] ? rareBoost || 1 : 1);
      if (count[ch] >= (RARE[ch] ? 1 : ch === 'E' ? 4 : 3)) v = 0;
      if (VOWEL[ch]) v *= share < 0.34 ? 2.2 : share > 0.46 ? 0.35 : 1;
      total += v; return v;
    });
    let x = rand() * total;
    for (let i = 0; i < w.length; i++) if ((x -= w[i]) < 0) return LETTERS[i];
    return 'E';
  }

  /* opts (all optional): limit = words allowed; goals = [{t, n}]; lights, balls, locks, stars = cells; rareBoost; timed.
     goal types: score, slides (words that slide), long (5+ letters), rare (hard letters used), lights, balls */
  function create(seed, dict, opts = {}) {
    const g = { board: [], score: 0, chain: 1, best: 1, words: [], used: new Set(), nextId: 1, dict, rand: rng(seed),
      left: opts.limit || 0, limit: opts.limit || 0, goals: opts.goals || [], dark: (opts.lights || []).slice(), rareBoost: opts.rareBoost || 1, timed: !!opts.timed, skills: opts.skills || [], buried: !!opts.buried, cool: 0,
      tally: { slides: 0, long: 0, rare: 0, lights: 0, balls: 0 } };
    if (has(g, 'rare')) g.rareBoost *= 2.5;
    const cells = new Array(SIZE).fill(null);
    for (const c of opts.balls || []) cells[c] = { id: g.nextId++, ch: '', ball: true, fresh: false };
    fill(g, cells, false, new Set(opts.locks || []));
    for (const c of opts.stars || []) if (open(g.board[c])) g.board[c].star = true;
    bury(g); return g;
  }

  function pack(g) { const { dict, rand, used, ...rest } = g; return { ...rest, used: [...used], rand: rand.state() }; }
  function unpack(o, dict) { return { skills: [], ...o, dict, used: new Set(o.used), rand: rng(o.rand) }; }

  const have = (g, t) => t === 'score' ? g.score : g.tally[t];
  const won = g => g.goals.length > 0 && g.goals.every(x => have(g, x.t) >= x.n);

  function fill(g, cells, fresh, locks) {
    let best = null, bestQ = -1;
    for (let t = 0; t < 25; t++) {
      const letters = cells.filter(x => x && x.ch).map(x => x.ch);
      const b = cells.map((x, i) => {
        if (x) return x;
        const ch = draw(g.rand, letters, g.rareBoost); letters.push(ch);
        return locks && locks.has(i) ? { id: 0, ch, fresh, lock: true } : { id: 0, ch, fresh };
      });
      let words = 0, live = 0, long = 0;
      for (const [w, v] of solve(b, g.dict)) if (!g.used.has(w)) { words++; if (v.fell >= SLIDE) live++; if (w.length >= 5) long++; }
      const q = Math.min(words, 45) + Math.min(long, 5) * 4 + Math.min(live, 8) * 4;
      if (q > bestQ) { best = b; bestQ = q; }
      if (words >= 45 && long >= 3 && live >= 8) break;
    }
    for (const x of best) if (!x.id) x.id = g.nextId++;
    g.board = best;
  }

  function bury(g) {
    if (!g.buried || g.board.some(t => t.gem) || g.cool-- > 0) return;
    const low = g.board.filter((t, i) => i >= BOTTOM - N && open(t) && !t.star); if (!low.length) return;
    let x = g.rand() * Object.values(BURY).reduce((a, b) => a + b); const kind = Object.keys(BURY).find(k => (x -= BURY[k]) < 0) || 'hint';
    low[g.rand() * low.length | 0].gem = kind; g.cool = has(g, 'dig') ? 0 : 2;
  }
  function quake(g) {
    const found = (g.board.slice(BOTTOM).find(t => t.gem) || {}).gem;
    g.chain = Math.min(MAX_CHAIN, g.chain + 1); g.best = Math.max(g.best, g.chain);
    fill(g, fall(g.board.map((x, i) => i >= BOTTOM ? null : { ...x, fresh: false })), true); bury(g); return { found };
  }

  const spell = (g, path) => path.map(i => g.board[i].ch).join('');
  const POINTS = [0, 0, 0, 10, 20, 40, 70, 110, 160];
  const base = n => POINTS[Math.min(n, 8)] + Math.max(0, n - 8) * 60;

  function check(g, path) {
    const word = spell(g, path);
    if (word.length < 3) return { ok: false, word, why: 'short' };
    if (g.used.has(word)) return { ok: false, word, why: 'used' };
    if (!g.dict.all.has(word.toLowerCase())) return { ok: false, word, why: 'unknown' };
    if (!path.every(i => open(g.board[i]))) return { ok: false, word, why: 'blocked' };
    const linked = path.some(i => g.board[i].fresh), fell = falls(g.board, path).length, slide = fell >= slideAt(g), star = path.some(i => g.board[i].star);
    const letters = path.reduce((n, i) => n + worth(g, i), 0), { on, times } = boost(g, path, word, fell);
    const chain = slide ? Math.min(MAX_CHAIN, g.chain + 1) : linked ? Math.max(1, g.chain - 1) : 1;
    const free = !!g.hold || on.includes('long');
    return { ok: true, word, linked, fell, slide, chain, star, letters, on, times, free, points: (base(word.length) + letters + fell * (has(g, 'heavy') ? FALL * 2 : FALL)) * chain * (star ? 2 : 1) * times };
  }

  function play(g, path) {
    const res = check(g, path);
    if (!res.ok) return res;
    res.broke = res.chain < g.chain && res.chain === 1; res.eased = res.chain < g.chain && res.chain > 1;
    g.chain = res.chain; g.best = Math.max(g.best, g.chain);
    g.score += res.points; g.used.add(res.word);
    g.words.push({ word: res.word, points: res.points });
    if (g.limit && !res.free) g.left--;
    g.hold = false; g.shock = res.fell >= 10;
    res.found = (path.map(i => g.board[i]).find(t => t.gem) || {}).gem;
    if (res.slide) g.tally.slides++;
    if (res.word.length >= 5) g.tally.long++;
    g.tally.rare += path.filter(i => RARE[g.board[i].ch]).length;
    res.lit = path.filter(i => g.dark.includes(i));
    g.dark = g.dark.filter(i => !res.lit.includes(i)); g.tally.lights += res.lit.length;
    const gone = new Set(path), peel = new Set();
    for (const i of path) for (const j of NEAR[i]) if (g.board[j].lock && !gone.has(j)) peel.add(j);
    res.peeled = peel.size;
    let cells = g.board.map((x, i) => { if (gone.has(i)) return null; const y = { ...x, fresh: false }; if (peel.has(i)) delete y.lock; return y; });
    cells = fall(cells); res.balls = 0;
    for (let c = 0; c < N; c++) while (cells[20 + c] && cells[20 + c].ball) { cells[20 + c] = null; res.balls++; cells = fall(cells); }
    g.tally.balls += res.balls;
    fill(g, cells, true);
    if (!g.timed && res.word.length >= 6) { const f = g.board.filter(x => x.fresh); f[g.rand() * f.length | 0].star = true; res.gaveStar = true; }
    bury(g);
    if (won(g)) { res.won = true; res.leftover = g.left * LEFTOVER; g.score += res.leftover; }
    else if (g.goals.length && g.limit && g.left <= 0) res.lost = true;
    return res;
  }

  function fall(cells) {
    const out = new Array(SIZE).fill(null);
    for (let c = 0; c < N; c++) { let to = N - 1; for (let r = N - 1; r >= 0; r--) if (cells[r * N + c]) out[to-- * N + c] = cells[r * N + c]; }
    return out;
  }

  function rotate(g) {
    const old = g.board;
    g.board = old.map((_, i) => old[(N - 1 - i % N) * N + (i / N | 0)]);
  }

  function shuffle(g) {
    let best = g.board, bestN = -1;
    for (let t = 0; t < 12; t++) {
      const b = g.board.slice(), at = b.map((x, i) => i).filter(i => open(b[i]));
      for (let k = at.length - 1; k > 0; k--) { const i = at[k], j = at[g.rand() * (k + 1) | 0]; [b[i], b[j]] = [b[j], b[i]]; }
      const n = [...solve(b, g.dict).keys()].filter(w => !g.used.has(w)).length;
      if (n > bestN) { best = b; bestN = n; }
    }
    g.board = best;
  }

  function toward(g, path) {
    const want = t => g.goals.some(x => x.t === t && have(g, t) < x.n); let q = 0;
    for (const i of path) {
      if (g.dark.includes(i)) q += 12;
      if (want('rare') && RARE[g.board[i].ch]) q += 60;
      if (want('balls')) for (let j = i - N; j >= 0; j -= N) if (g.board[j].ball) q += 25;
    }
    if (want('slides') && falls(g.board, path).length >= SLIDE) q += 30;
    if (want('long') && spell(g, path).length >= 5) q += 30;
    return q;
  }

  function hint(g) {
    let best = null, bestQ = -1;
    for (const [word, v] of solve(g.board, g.dict)) {
      if (g.used.has(word)) continue;
      const q = (v.fell >= slideAt(g) ? 10 : v.fresh ? 4 : 0) + (word.length <= 6 ? word.length : 3) + toward(g, v.path) + (g.skills.length ? Math.log2(check(g, v.path).times || 1) * 6 : 0);
      if (q > bestQ) { bestQ = q; best = { word, path: v.path }; }
    }
    return best;
  }

  function longest(g) {
    let best = '';
    for (const w of solve(g.board, g.dict).keys()) if (!g.used.has(w) && w.length > best.length) best = w;
    return best;
  }

  function locate(g, text) {
    let hit = null;
    const walk = (i, at, path, fresh) => {
      if (!open(g.board[i])) return;
      const ch = g.board[i].ch;
      if (!text.startsWith(ch, at)) return;
      path = path.concat(i); at += ch.length; fresh = fresh || g.board[i].fresh;
      if (at === text.length) { const q = rank(falls(g.board, path).length, fresh); if (!hit || q > hit.q) hit = { path, q }; return; }
      for (const j of NEAR[i]) if (!path.includes(j)) walk(j, at, path, fresh);
    };
    if (text) for (let i = 0; i < SIZE; i++) walk(i, 0, [], false);
    return hit && hit.path;
  }

  return { N, SIZE, MAX_CHAIN, SLIDE, FALL, VALUE, falls, base, LEFTOVER, NEAR, rng, open, have, won, slideAt, worth, quake, pack, unpack, near, dictionary, create, solve, check, play, rotate, shuffle, hint, longest, locate, spell };
});
