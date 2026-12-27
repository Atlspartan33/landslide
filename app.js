/* Everything around the board: screens, saves, levels, the daily, Skill Run, trophies and settings. */
(function () {
  'use strict';
  const E = window.Engine, $ = id => document.getElementById(id), el = (tag, text, cls) => { const n = document.createElement(tag); n.textContent = text; if (cls) n.className = cls; return n; }, plural = (n, one, many) => n.toLocaleString() + ' ' + (n === 1 ? one : many || one + 's');
  const svg = d => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>', STAR = 'M12 3l2.700 5.700 6.200.8-4.600 4.300 1.200 6.200L12 17l-5.500 3 1.200-6.200L3.100 9.500l6.200-.8z';
  const starRow = n => [0, 1, 2].map(i => svg(STAR).replace('<svg', '<svg class="star' + (i < n ? ' full' : '') + '"')).join('');

  /* ---------- saves ---------- */
  const phone = window.Native && Native.load && Native.save ? Native : null;
  if (phone) try {
    const kept = JSON.parse(phone.load()), here = Object.keys(localStorage).filter(k => k.startsWith('landslide:'));
    if (Object.keys(kept).length) { for (const k of here) if (!(k in kept)) localStorage.removeItem(k); for (const k in kept) localStorage.setItem(k, kept[k]); }
    else for (const k of here) phone.save(k, localStorage.getItem(k));
  } catch { }
  const save = {
    get(k, d) { try { const v = localStorage.getItem('landslide:' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem('landslide:' + k, JSON.stringify(v)); } catch { } if (phone) phone.save('landslide:' + k, JSON.stringify(v)); },
    drop(k) { try { localStorage.removeItem('landslide:' + k); } catch { } if (phone) phone.drop('landslide:' + k); }
  };
  if (save.get('rules', 0) < 3) {
    const old = {}, was = save.get('life', {}); for (const k of ['stars', 'fails', 'best', 'bestfree', 'bestdaily', 'daily', 'bestrun', 'climbs', 'peak', 'trophies', 'life', 'rock', 'played', 'before-slides', 'run:level', 'run:free', 'run:daily', 'run:run']) { const v = save.get(k, null); if (v !== null) { old[k] = v; save.drop(k); } }
    if (Object.keys(old).length) { save.set('before-chip', old); save.set('life', { longest: was.longest || '', streak: was.streak || 0, topStreak: was.topStreak || 0, lastDaily: was.lastDaily || 0 }); } save.set('rules', 3);
  }

  /* ---------- state ---------- */
  const dict = E.dictionary(WORDS_COMMON, WORDS_EXTRA), fresh = () => Math.random() * 4294967296 >>> 0;
  const starsOf = save.get('stars', []), sum = () => starsOf.reduce((a, b) => a + (b || 0), 0), reached = () => Math.min(starsOf.length, LEVELS.length - 1);
  const life = Object.assign({ rounds: 0, words: 0, longest: '', bestWord: '', bestPoints: 0, rare: 0, ducks: 0, rocks: 0, freezes: 0, matches: 0, streak: 0, topStreak: 0, lastDaily: 0, nightDams: 0 }, save.get('life', {}));
  let still = save.get('still', false), moves = save.get('moves', true), mode = 'level', level = 0, g = null, L = null, where = 0, kit = {}, state = 'card', party = null, trek = null, more = false, fromHome = false, noteT = 0, typed = '', ask = 0, kind = '', used = false;
  const sound = window.Sound(save), sfx = sound.sfx, buzz = p => { if (!still && navigator.vibrate) navigator.vibrate(p); };
  const showAd = async k => { sound.hush(true); try { return await Ads.show(k); } finally { sound.hush(false); } };
  const today = () => { const d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
  const DAILY = [
    { name: 'Golden Sunday', gold: 2, marks: [80, 98, 112] }, { name: 'Open creek', marks: [65, 80, 92] }, { name: 'Rocky Tuesday', rocks: 5, marks: [65, 80, 92] }, { name: 'Frozen letters', ice: 6, marks: [65, 78, 92] },
    { name: 'Uneven ground', deep: [6, 5, 4, 5, 6], marks: [65, 79, 92] }, { name: 'Rocks and ice', rocks: 3, ice: 3, marks: [65, 79, 92] }, { name: 'Gold rush', gold: 3, marks: [90, 108, 125] }
  ], dayPlan = () => { const d = DAILY[new Date().getDay()]; return { ...d, words: 12, turn: .42, start: .6, per: d.marks[2] }; };
  const KITS = { level: { shuffle: 2, hint: 3 }, daily: { shuffle: 1, hint: 1 }, run: { shuffle: 1, hint: 2 }, night: { shuffle: 2, hint: 3 }, quiet: { shuffle: 1e9, hint: 1e9 }, party: { shuffle: 1, hint: 1 } };
  const NIGHT = { name: 'Long Night', per: 100, roll: 1, pace: .04, more: .00012, start: .2, gold: 1, dusk: .72 }, QUIET = { name: 'Quiet Creek', per: 100, roll: 1, still: 1, gold: 1 }, PARTY = { name: 'Pass the phone', words: 8, still: 1, gold: 1, per: 90 };

  /* ---------- what each twist looks like, and one sentence for it ---------- */
  const COLS = q => q.length === 1 ? q[0] === 2 ? 'the middle column' : 'column ' + (q[0] + 1) : q.join() === '0,4' ? 'both outside columns' : 'columns ' + q.slice(0, -1).map(x => x + 1).join(', ') + ' and ' + (q[q.length - 1] + 1);
  const FLAKE = 'M12 3v18M4 7.500l16 9M20 7.500l-16 9', TWISTS = [
    { is: l => l.ducks, name: 'ducklings', tile: { duck: 1 }, d: 'M4 13.500C5 18 9 20 13 20c4.500 0 7-3 7.500-7h-5a4 4 0 1 0-6.500-3.500C9 11.500 8 13.500 4 13.500zM12.500 7.500v.1', text: l => 'Spell words that touch a duckling and it hops down. Get ' + (l.ducks === 1 ? 'it' : l.ducks === 2 ? 'both' : 'all ' + l.ducks) + ' to the creek.' },
    { is: l => l.beams, name: 'beams', art: (x, s) => Paint.log(x, s * .5, s * .5, s * .92, s * .34, -.32), d: 'M4 8.500h13v7H4zM17 8.500c1.700 0 3 1.600 3 3.500s-1.300 3.500-3 3.500M7.500 12h5', text: l => 'A word of 5 or more letters makes a beam. The dam needs ' + l.beams + '.' },
    { is: l => l.wander, name: 'a moving river', d: 'M12 3v11M8 10.500 12 14.500l4-4M3 20h7M7 17l-4 3 3 2M21 20h-7M17.500 17l3.500 3-3.500 2', text: () => 'One fast river of mud moves around. An arrow counts down over the column it goes to next.' },
    { is: l => l.fast, name: 'a fast river', d: 'M7 3v14M3.500 13.500 7 17l3.500-3.500M17 7v14M13.500 17.500 17 21l3.500-3.500', text: l => 'The mud runs faster down ' + COLS(Object.keys(l.fast).map(Number)) + '.' },
    { is: l => l.surge, name: 'surges', d: 'M2 17c4 0 4-9 9-9 3.500 0 4.500 3 2.500 5M2 21c8 0 6-4 11-4 4 0 5 2 9 2', text: () => 'The mud creeps, then surges. When the ground shakes, you have 3 seconds.' },
    { is: l => l.turn, name: 'no clock', d: 'M12 7.500V12l3 2M12 20.500a8.500 8.500 0 1 0 0-17 8.500 8.500 0 0 0 0 17zM4 4l16 16', text: () => 'No clock. The mud only moves after each word, down to the dashed line.' },
    { is: l => l.drop, name: 'falling rocks', tile: { stone: 1 }, d: 'M12 2.500v6M9 6l3 3 3-3M4.500 20.500l2-6 5-2.500 5.500 3 2.500 5.500z', text: () => 'Rocks fall on your letters. Spell a word that touches a rock to break it.' },
    { is: l => l.rocks && !l.drop, name: 'rocks', tile: { stone: 1 }, d: 'M3.500 18.500l3-9 6-3.500 6 5 2 7.500zM11 10l1.500 3-2 2.500', text: () => 'Spell a word that touches a rock to break it.' },
    { is: l => l.ice, name: 'frozen letters', tile: { ch: 'E', ice: 1 }, d: FLAKE, text: () => "Frozen letters don't work until a word touches them." },
    { is: l => l.gold, name: 'gold letters', tile: { ch: 'A', gold: 1 }, d: STAR, text: () => 'Gold letters add 3 times the logs. Grab them before the mud covers them.' },
    { is: l => l.deep, name: 'uneven ground', d: 'M3 6h6v6h6v6h6', text: () => 'The shorter columns fill up with mud first.' },
    { is: l => l.leak, name: 'strong water', d: 'M3 9h10v5H3zM17 7.500 21 11.500l-4 4M14.500 11.500H21', text: l => 'The creek is strong. A log floats away every ' + l.leak + ' seconds.' }
  ];
  const twist = k => TWISTS.find(t => t.is({ [k]: 1 })), FROZEN = { tile: { ch: 'S', power: 'freeze' }, text: () => 'Blue letters freeze the mud for 8 seconds.' }, LOG = { art(x, s) { for (const [a, b] of [[.3, .72], [.7, .72], [.5, .4]]) Paint.logEnd(x, s * a, s * b, s * .19, 0); } }, kinds = l => TWISTS.filter(t => t.is(l));
  function picture(t) { if (!t.tile && !t.art) { const i = document.createElement('i'); i.innerHTML = svg(t.d); return i; } const c = document.createElement('canvas'), s = 64, d = 2; c.width = c.height = s * d; Paint.load().then(() => { const x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); if (t.art) return t.art(x, s); Paint.slab(x, { id: 4, ...t.tile }, (Rules.VALUE[t.tile.ch] || 0) * (t.tile.gold ? Rules.GOLD : 1), 'moss', s); }); return c; }
  const rule = (t, text) => { const li = document.createElement('li'); li.append(picture(t), el('span', text)); return li; };

  /* ---------- screens ---------- */
  const at = () => document.querySelector('.screen:not([hidden])').id; let hub = 'home';
  const SKIES = ['#D8E9E9', '#E7E4E6', '#D5E8EF', '#D7E5E5', '#D6E5E4', '#C9DEEA'], wide = matchMedia('(orientation:landscape) and (min-width:560px)');
  function bar() { const id = at(), p = $(id).dataset.p, c = id === 'home' && !wide.matches ? SKIES[stage.place] : p ? SKIES[PLACES.findIndex(q => q.id === p)] : id === 'map' ? '#DCE8EE' : '#1D3853'; document.querySelector('meta[name=theme-color]').content = c; if (window.Native && Native.top) Native.top(c); }
  function show(id) {
    const was = at(); if (was !== id && (was === 'home' || was === 'modes')) hub = was; for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id;
    const head = $(id).querySelector('h1,h2'); if (was !== id && head && !$(id).contains(document.activeElement)) { head.tabIndex = -1; head.focus({ preventScroll: true }); }
    if (id === 'home') { home(); stage.start(); sound.track(); } else stage.stop(); if (id === 'game') board.start(); else { board.stop(); sound.cold(false); $('card').hidden = true; } bar();
  }
  function home() {
    const n = reached(), all = starsOf.length >= LEVELS.length, d = save.get('daily', null), run = save.get('run:daily', null), st = life.lastDaily >= today() - 1 ? life.streak : 0, t = save.get('run:run', null), nt = save.get('bestnight', 0);
    $('next').textContent = all ? 'All 60 levels done' : 'Level ' + (n + 1) + ': ' + LEVELS[n].name; $('dailyline').textContent = d && d.day === today() ? 'Done, share it' : run && run.day === today() ? plural(12 - run.said, 'word') + ' left' : st ? st + '-day streak' : 'New today';
    $('digline').textContent = t ? t.trek.offer ? 'A skill is waiting' : 'Dam ' + (t.trek.round + 1) + ' of 6, keep going' : 'Six dams, pick up skills as you go'; $('nightline').textContent = save.get('run:night', null) ? 'Pick up where you left off' : nt ? 'Your best: ' + plural(nt, 'log') : 'How long can you hold out?';
    $('calmline').textContent = save.get('run:quiet', null) ? 'Pick up where you left off' : 'No mud, no clock, no end'; $('starline').textContent = sum() + ' of 180 stars'; $('cupline').textContent = save.get('trophies', []).length + ' of ' + TROPHIES.length;
  }

  /* ---------- the home screen plays itself, and can be played ---------- */
  let touched = -9e9; const hush = new Proxy(sfx, { get: (t, k) => (...a) => { if (performance.now() - touched < 1600) t[k](...a); } }), HOME = [{ gold: 1 }, { rocks: 2 }, { ice: 2 }, { ducks: 1 }, { fast: { 2: .07 } }, { gold: 1, rocks: 1 }];
  const stage = window.Board($('stage'), {
    sfx: hush, touch() { touched = performance.now(); sound.wake(); }, check: w => w.length > 2 && dict.all.has(w.toLowerCase()) && !stage.view().g.used.has(w) ? '' : 'no', read() { touched = performance.now(); }, rest() { }, tapped() { }, refuse() { }, under() { }, cancel() { }, event() { }, word() { }, over() { }, clock: () => moves && !Paint.calm(), ready: () => at() === 'home'
  }, { cap: 1.7, moves: () => moves, get sky() { return SKIES[stage.place]; }, edge: () => wide.matches ? 0 : $('home').querySelector('.slide').lastChild.getBoundingClientRect().right + 8, top() { if (wide.matches) return 34; const r0 = $('home').querySelector('h1'); const r = r0.getBoundingClientRect(); return r.bottom + parseFloat(getComputedStyle(r0).fontSize) * .24 + 8 - $('stage').getBoundingClientRect().top; }, fine: () => true, next() { demo((stage.place + 1) % 6); bar(); } });
  function demo(p) { stage.load(Rules.Game({ goal: 44, rows: innerHeight > 700 && !wide.matches || innerHeight > 500 && wide.matches ? 5 : 4, pace: .05, start: .3, ...HOME[p] }, E.rng(window.SEED || fresh()), dict), p); }

  /* ---------- levels ---------- */
  let mapT = 0; const mapStars = () => { clearTimeout(mapT); $('mapstars').textContent = sum() + ' of 180 stars'; $('mapstars').className = ''; };
  function locked() {
    sfx.bad(); clearTimeout(mapT); const m = $('mapstars'), now = document.querySelector('.lv.now'); m.textContent = 'Finish level ' + (starsOf.length + 1) + ' first'; m.className = 'say'; mapT = setTimeout(mapStars, 2800);
    if (now) { now.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); now.classList.remove('nudge'); void now.offsetWidth; now.classList.add('nudge'); now.onanimationend = () => now.classList.remove('nudge'); }
  }
  function drawMap() {
    mapStars(); const here = reached() / 10 | 0; $('places').replaceChildren(...PLACES.map((p, k) => {
      const box = el('section', '', 'place'), row = el('div', '', 'tiles'), h = el('h3', p.name), view = el('div', '', 'view'); box.dataset.p = p.id; h.append(el('span', starsOf.slice(k * 10, k * 10 + 10).reduce((a, b) => a + (b || 0), 0) + ' of 30 stars')); view.style.backgroundImage = 'url(art/creek-' + p.id + (starsOf.length >= k * 10 + 10 ? '-eve' : '') + '.jpg)'; if (k === here) { const c = new Image(); c.src = 'art/chip-go.webp'; c.alt = ''; view.append(c); } box.append(view, h, row);
      for (let i = k * 10; i < k * 10 + 10; i++) {
        const b = document.createElement('button'), open = i <= starsOf.length, done = i < starsOf.length, l = LEVELS[i], sort = kinds(l).slice(0, 2); b.className = 'lv'; b.type = 'button'; b.textContent = i + 1;
        if (done) { const s = el('div', '', 'pips'); s.innerHTML = starRow(starsOf[i]); b.append(s); } else if (open) { b.classList.add('now'); b.append(el('small', 'Play')); } else { b.setAttribute('aria-disabled', 'true'); const s = el('div', '', 'kinds'); s.innerHTML = sort.map(t => svg(t.d)).join(''); b.append(s); }
        b.setAttribute('aria-label', 'Level ' + (i + 1) + ', ' + l.name + (done ? ', ' + starsOf[i] + ' of 3 stars' : open ? ', next' : ', locked')); b.onclick = () => { if (open) { fromHome = false; openLevel(i); } else locked(); }; row.append(b);
      } return box;
    })); show('map'); $('places').scrollTop = here ? $('places').children[here].offsetTop - $('places').offsetTop : 0; // open on the place being played
  }
  function openLevel(n) { level = n; const run = save.get('run:level', null); begin('level', run && run.n === n && !JSON.parse(run.g).over ? run : null); }

  /* ---------- a round ---------- */
  function begin(m, run) {
    mode = m; state = 'card'; used = !!(run && run.used); clearTimeout(noteT); typed = ''; let seed = fresh(), boons = []; where = run ? run.where : Math.random() * 6 | 0;
    if (m === 'level') { L = LEVELS[level]; where = level / 10 | 0; if (!level && !life.rounds) seed = 48; } if (m === 'daily') { L = dayPlan(); seed = today() * 7919; where = today() % 6; } if (m === 'night') L = NIGHT; if (m === 'quiet') L = QUIET; if (m === 'party') { L = PARTY; seed = party.seed; where = party.seed % 6; }
    if (m === 'run') { L = dam(trek.round); boons = trek.skills; seed = trek.seed + trek.round * 7919; where = (trek.seed + trek.round) % 6; }
    g = Rules.Game(L, E.rng(seed), dict, boons, run && run.g); kit = run ? run.kit : { ...KITS[m] }; if (m === 'run' && !run && boons.includes('nose')) kit.hint += 2; more = false;
    sound.track(m === 'quiet', true); show('game'); board.load(g, L.roll ? (where + board.dams0(g)) % 6 : where); hud(); say('', ''); intro(!!run);
  }
  function keep() { if (mode !== 'party' && g && !g.over) save.set('run:' + mode, { n: level, day: today(), said: g.words.length, g: g.pack(), kit, where, used, trek: mode === 'run' ? trek : undefined }); }
  const teach = () => mode === 'level' && !level && !g.words.length;
  function intro(back) {
    const lv = mode === 'level', list = kinds(L).slice(0, 3).map(t => rule(t, t.text(L))), o = { tag: lv ? PLACES[level / 10 | 0].name + ', level ' + (level + 1) : '', head: L.name, rules: list, main: back ? 'Keep going' : 'Start', leave: lv && !fromHome ? 'All levels' : 'Home', again: back && mode !== 'daily' && mode !== 'run' ? 'Start over' : '' };
    if (back) o.body = L.goal ? 'You have ' + g.points + ' of ' + plural(L.goal, 'log') + '.' : 'You have ' + plural(g.points, 'log') + '.';
    else if (lv && !level) { o.body = "Chip is building a dam to stop a landslide. Spell words to bring him logs before the mud gets to the bottom."; o.rules = [rule({ tile: { ch: 'H' } }, 'Drag through touching letters. The number is how many logs a letter adds.'), rule(TWISTS[3], 'Each letter also pushes the mud back up its own column.')]; }
    else if (lv && level === 1) o.rules.unshift(rule(FROZEN, FROZEN.text()));
    if (lv && !back) { if (level) o.body = plural(L.goal, 'log') + ' finish the dam. For 3 stars, use ' + L.marks[0] + ' words or fewer.'; }
    if (mode === 'daily' && !back) { o.tag = 'Daily Dam, ' + new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric' }); o.body = 'You get 12 words. Add as many logs as you can: ' + L.marks[2] + ' earns 3 stars. Everyone gets the same letters today.'; }
    if (mode === 'night' && !back) o.body = 'The mud never stops, and it keeps getting faster. Every 100 logs finishes a dam. How many can you build?'; if (mode === 'quiet' && !back) o.body = 'No mud, no clock and no way to lose. Just words, and dams that keep growing.';
    if (mode === 'run') { o.tag = 'Skill Run, peak ' + trek.peak; o.head = 'Dam ' + (trek.round + 1) + ' of 6'; if (!back) o.body = plural(L.goal, 'log') + ' finish this one.'; } if (mode === 'party') { o.tag = L.name; o.head = party.players[party.turn].name; o.body = 'You get 8 words. Add as many logs as you can.'; }
    if (mode === 'quiet' || mode === 'night') o.rules = [];
    card('start', o);
  }
  function play() { $('card').hidden = true; for (const q of ['header', 'footer']) document.querySelector(q).inert = false; state = 'play'; board.start(); if (teach()) outline(); else rest(0); }
  function outline() { const storm = [23, 17, 12, 8, 14], p = !g.words.length && g.spell(storm) === 'STORM' ? storm : g.all(4).filter(p => p.every(c => g.row(c))).sort((a, b) => g.spell(b).length - g.spell(a).length || g.worth(b) - g.worth(a))[0]; if (!p) return; board.outline(p); say(g.spell(p), 'Drag across the outlined letters.', 0, 'yes', g.worth(p)); }

  function hud() {
    $('title').textContent = mode === 'run' ? 'Dam ' + (trek.round + 1) + ' of 6' : mode === 'party' ? party.players[party.turn].name : L.name; $('goal').textContent = L.goal ? L.turn ? plural(L.goal, 'log') + '. No clock.' : plural(L.goal, 'log') + '. Beat the mud!' : mode === 'night' ? 'Hold back the mud.' : mode === 'quiet' ? 'No mud. No clock.' : 'Add all the logs you can.';
    const jobs = g.jobs().filter(j => j.t !== 'logs').map(j => { const li = document.createElement('li'); li.innerHTML = svg(twist(j.t).d); li.append(j.have + ' of ' + j.need + (j.t === 'beams' ? ' beams' : '')); li.setAttribute('aria-label', (j.t === 'ducks' ? 'Ducklings home: ' : 'Beams: ') + j.have + ' of ' + j.need); if (j.have >= j.need) li.className = 'done'; return li; }); if (L.words) { const n = L.words - g.words.length; jobs.push(el('li', plural(n, 'word') + ' left')); } $('jobs').replaceChildren(...jobs);
    for (const k of ['shuffle', 'hint']) { const b = $(k), n = kit[k], ad = k === 'hint' && !n && !used && window.Ads && Ads.reward(); b.querySelector('em').textContent = n > 99 ? '' : ad ? '+2' : n; b.setAttribute('aria-disabled', !n && !ad); b.setAttribute('aria-label', (k === 'hint' ? 'Hint' : 'Shuffle') + (n > 99 ? '' : ', ' + n + ' left')); }
    const s = $('skills'), key = mode === 'run' ? trek.skills.join() : ''; s.hidden = !key; if (s.dataset.k !== key) { s.dataset.k = key; s.replaceChildren(...(key ? trek.skills : []).map(k => { const i = document.createElement('i'); i.dataset.s = k; i.innerHTML = svg(SKILL[k].icon); i.title = SKILL[k].name; return i; })); }
  }

  /* ---------- the line under the board ---------- */
  let spare = true; // nothing being said, so the line can follow what the board needs
  function say(word, note, ms, cls = '', pts = '') { clearTimeout(noteT); spare = !word && !ms; $('word').textContent = word; $('word').className = cls === 'yes' ? 'yes' : ''; $('pts').textContent = pts; $('note').textContent = note; if (cls === 'shake') { const r = $('read'); r.classList.remove('shake'); void r.offsetWidth; r.classList.add('shake'); } if (ms) noteT = setTimeout(() => rest(0), ms); }
  function rest(n) {
    if (state !== 'play' || board.path.length) return; const said = g.words.length, need = g.points >= L.goal && L.goal; if (n === 1) return say('', 'Drag through touching letters to spell.', 1800); if (teach() && board.outlined) return outline();
    say('', line(said, need));
  }
  function line(said, need) {
    const beams = (L.beams || 0) - g.beams, ducks = (L.ducks || 0) - g.ducks, low = !L.still && said && !(g.frozen > 0) && g.mud.some((m, q) => m > g.deep[q] - 1.7);
    return need && ducks > 0 ? 'The logs are done. Bring the ducklings down.' : need && beams > 0 ? 'The logs are done. Now spell 5 letters or more.' : !said ? L.turn || L.still ? 'Spell any word.' : 'Spell any word. The mud starts after your first one.' : L.still ? said < 3 ? 'Every letter brings Chip logs.' : '' : low ? 'Spell in the column with the !' : said > 1 && beams > 0 ? 'Needs ' + plural(beams, 'more beam') + ': words of 5 letters.' : said > 1 && said < 6 && ducks > 0 ? 'Spell beside a duckling to bring it down.' : said < 4 && level < 3 && mode === 'level' ? "Don't let the mud reach Chip!" : said < 6 ? 'Spell where the mud is deepest.' : '';
  }
  setInterval(() => { if (!spare || state !== 'play' || board.path.length || board.outlined) return; const t = line(g.words.length, g.points >= L.goal && L.goal); if ($('note').textContent !== t) $('note').textContent = t; }, 700);
  function will(p) {
    const w = g.spell(p), by = new Set(p.flatMap(g.near)), many = f => [...by].filter(c => !p.includes(c) && g.at(c) && f(g.at(c))).length, out = ['Adds ' + plural(g.worth(p), 'log') + '.'];
    if (p.some(c => g.at(c).power)) out.push('Freezes the mud!'); if (g.beams < (L.beams || 0) && w.length >= Rules.BEAM) out.push('Makes a beam!'); const ducks = many(t => t.duck), rocks = many(t => t.stone), ice = many(t => t.ice); if (ducks) out.push(ducks > 1 ? ducks + ' ducklings hop down!' : 'A duckling hops down!'); if (rocks) out.push('Breaks ' + plural(rocks, 'rock') + '.'); if (ice) out.push('Thaws ' + plural(ice, 'letter') + '.'); if (out.length === 1 && !L.still) out.push('Pushes the mud back.'); return out.slice(0, 2).join(' ');
  }
  const check = w => w.length < 3 ? 'Words need 3 letters or more.' : g.used.has(w) ? 'You already used that one.' : dict.all.has(w.toLowerCase()) ? '' : "That isn't in the word list.";
  function read(p) { if (!p.length) return rest(0); const w = g.spell(p), why = check(w); clearTimeout(noteT); say(w, w.length < 3 ? '' : g.used.has(w) ? why : why ? '' : will(p), 0, why ? '' : 'yes', why ? '' : g.worth(p)); }

  const board = window.Board($('field'), {
    sfx, touch: sound.wake, check, read, rest, clock: () => state === 'play' && g.words.length > 0, ready: () => state === 'play', cold: sound.cold, count: (n, dams) => L.goal ? n + ' of ' + plural(L.goal, 'log') : L.roll ? 'Dam ' + (dams + 1) + ': ' + (n - dams * 100) + ' of 100 logs' : plural(n, 'log'), hello: () => state === 'play' && mode === 'level' && level < 3 && !g.words.length ? 'Help me stop the mud!' : '',
    tapped(p) { read(p); if (check(g.spell(p))) $('note').textContent = p.length < 2 ? 'Tap the next letter, or drag.' : ''; else $('note').textContent = 'Tap the last letter again to finish.'; },
    refuse(w, why) { say(w, why, 1700, 'shake'); }, under(t) { say('', t.stone ? "That's a rock. Spell a word that touches it." : t.duck ? "That's a duckling. Spell a word that touches it." : t.ice ? 'That letter is frozen. Spell a word that touches it.' : 'That letter is under the mud.', 2000); }, cancel() { say('', 'Word cancelled.', 1200); },
    word(o) {
      life.words++; if (o.w.length > life.longest.length) life.longest = o.w; if (o.pts > life.bestPoints) { life.bestPoints = o.pts; life.bestWord = o.w; } life.rare += o.path.filter(c => 'JXZQU'.includes(o.old[c].ch) && Rules.VALUE[o.old[c].ch] === 10).length; life.ducks += o.ducks.length; life.rocks += o.broke.length; if (o.freeze) life.freezes++; save.set('life', life); buzz(o.freeze ? [30, 40, 60] : 20);
      const extra = o.ducks.length ? 'A duckling made it home!' : o.freeze ? L.turn ? 'Frozen! The mud skips 3 words.' : 'Frozen! ' + (g.frozen | 0) + ' seconds of peace.' : o.beam && L.beams ? 'That made a beam!' : o.broke.length ? plural(o.broke.length, 'rock') + ' broken!' : o.thawed.length ? plural(o.thawed.length, 'letter') + ' thawed.' : 'Adds ' + plural(o.pts, 'log') + '.'; say(o.w, extra, 1700, 'yes', o.pts);
      for (const k of o.on) { const i = $('skills').querySelector('[data-s=' + k + ']'); if (i) { i.classList.remove('hit'); void i.offsetWidth; i.classList.add('hit'); } } if (!g.over && o.stuck) { g.shuffle(); board.shuffled(); say('', 'Few words left, so we shuffled the letters.', 2600); } hud(); keep();
    },
    event(e) { if (e.type === 'warn' && !board.path.length) say('', 'The ground is shaking. Surge coming!', 2600); if (e.type === 'rock' && !board.path.length) say('', 'A rock! Spell a word that touches it.', 2200); if (e.type === 'river' && !board.path.length) say('', 'The river moved to column ' + (e.q + 1) + '.', 2200); if (e.type === 'dam') { say('', 'Dam ' + e.dams + ' is done! Chip starts the next one.', 3000); if (kit.hint < 99) kit.hint++; hud(); keep(); } },
    over: o => done(o)
  });
  board.dams0 = x => Math.floor(x.points / 100);

  /* ---------- tools ---------- */
  const deep = c => { const m = g.mud[g.col(c)]; return Math.min(m + 1, g.logs(c) * g.PUSH) * (1 + Math.max(0, m - 2) ** 2); };
  const useful = p => { const full = L.goal && g.points >= L.goal * .85; return (L.still ? g.worth(p) : p.reduce((s, c) => s + deep(c), 0)) + (g.beams < (L.beams || 0) && g.spell(p).length > 4 ? full ? 60 : 4 : 0) + (g.ducks < (L.ducks || 0) && p.some(c => g.near(c).some(d => g.at(d).duck)) ? full ? 60 : 4 : 0) + (p.some(c => g.at(c).power) ? 3 : 0); };
  $('hint').onclick = async () => {
    sound.wake(); if (state !== 'play' || board.path.length > 1) return; let p = board.outlined;
    if (!p) {
      if (!kit.hint) { // an ad for two more, once a round, and only after a second tap
        if (used || !(window.Ads && Ads.reward())) { sfx.bad(); return say('', 'No hints left this time.', 1800); } if (Date.now() - ask > 4000) { ask = Date.now(); return say('', 'Watch an ad for 2 more hints? Tap Hint again.', 4000); }
        state = 'ad'; board.clear(); const got = await showAd('reward'); state = 'play'; if (got) { kit.hint = 2; used = true; keep(); } hud(); return say('', got ? 'You have 2 more hints.' : 'The ad closed early, so no hints this time.', 2400);
      }
      p = g.all(6).sort((a, b) => useful(b) - useful(a) || a.length - b.length)[0]; if (!p) return say('', 'No good word in sight. Try Shuffle.', 2400); kit.hint--; board.outline(p); board.think(); hud(); keep();
    } sfx.pick(2); say(g.spell(p), will(p), 6000, 'yes', g.worth(p));
  };
  let dealt = 0; $('shuffle').onclick = () => { sound.wake(); if (state !== 'play' || board.path.length > 1 || Date.now() - dealt < 1100) return; // a burst of taps is one shuffle
    if (!kit.shuffle) { sfx.bad(); return say('', 'No shuffles left this time.', 1800); } dealt = Date.now(); kit.shuffle--; g.shuffle(); board.shuffled(); hud(); keep(); say('', 'Letters shuffled.', 1600); };
  setInterval(() => $('hint').classList.toggle('nudge', state === 'play' && !$('game').hidden && board.idle > 12 && kit.hint > 0), 800);
  addEventListener('keydown', e => { // typing on a computer
    if (state !== 'play' || $('game').hidden || e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === 'Escape') return pause(); if (e.key === 'Enter' && typed) { typed = ''; e.preventDefault(); return board.submit(); } const next = e.key === 'Backspace' ? typed.slice(0, -1) : /^[a-z]$/i.test(e.key) ? typed + e.key.toUpperCase() : null; if (next === null) return;
    if (!next || next === 'Q') { typed = next; board.drop(); return next ? say('Q', '', 0) : rest(0); } if (board.trace(next)) typed = next; else sfx.bad();
  });

  /* ---------- the card: before a level, on pause, and for the result ---------- */
  const moment = Moments($('moment'), sfx);
  function card(k, o) {
    kind = k; state = k === 'start' || k === 'pause' ? 'card' : 'done'; board.clear(); for (const q of ['header', 'footer']) document.querySelector(q).inert = true;
    const treat = o.treat !== undefined && innerHeight > 600; moment.stop(); $('sheet').classList.toggle('treat', treat); $('pic').src = 'art/' + (o.pic || 'chip') + '.webp'; $('tag').textContent = o.tag || ''; $('head').textContent = o.head; $('body').textContent = o.body || ''; $('rules').replaceChildren(...(o.rules || [])); $('earned').textContent = o.earned || ''; $('ranks').replaceChildren(...(o.ranks || [])); $('pack').replaceChildren(...(o.pack || [])); $('facts').replaceChildren(...(o.facts || []).flatMap(([a, b]) => [el('dt', a), el('dd', b)]));
    const s = $('stars'); s.className = o.climb === undefined ? '' : 'climb'; s.innerHTML = o.climb !== undefined ? Array.from({ length: 6 }, (_, i) => svg('M2 20.500l8-13.500 4 6.500 2-3 6 10z').replace('<svg', '<svg class="star' + (i < o.climb ? ' full' : '') + '"')).join('') : o.stars === undefined ? '' : starRow(o.stars); s.setAttribute('aria-label', o.climb !== undefined ? o.climb + ' of 6 dams' : o.stars + ' of 3 stars');
    for (const b of ['main', 'extra', 'again', 'leave']) { $(b).textContent = o[b] || ''; $(b).hidden = !o[b]; delete $(b).dataset.ask; } $('switches').hidden = k !== 'pause'; labels(); $('card').hidden = false; $('card').scrollTop = 0; card.o = o; if (treat) moment.play(o.treat, !moves || Paint.calm(), () => !$('card').hidden && card.o === o);
    const end = k === 'win' || k === 'lose' || k === 'score'; $('sheet').inert = true; clearTimeout(card.t); card.t = setTimeout(() => { if (!card.busy) { $('sheet').inert = false; $('main').focus({ preventScroll: true }); } }, end ? 500 : 340); if (end) { for (let i = 0; i < (o.stars || 0); i++) setTimeout(() => { if (!$('card').hidden) sfx.star(i); }, 250 + i * 190); }
  }
  function pause() {
    if (state !== 'play' || g.over || $('game').hidden) return; sfx.up(); keep(); const list = mode === 'run' && trek.skills.length ? trek.skills.map(k => { const li = document.createElement('li'), t = el('span', SKILL[k].text); t.prepend(el('b', SKILL[k].name)); li.append(icon(k), t); return li; }) : [];
    card('pause', { pic: 'chip-nap', head: 'Paused', body: L.still || L.turn ? '' : 'The mud waits for you.', rules: list.length ? [] : kinds(L).slice(0, 3).map(t => rule(t, t.text(L))), pack: list, main: 'Keep going', again: mode === 'level' ? 'Start over' : mode === 'night' || mode === 'quiet' ? 'Finish and see my score' : '', leave: party ? 'End match' : 'Save and leave' });
  }
  const labels = () => { for (const [id, name, on] of [['sound', 'Sounds', !sound.muted], ['music', 'Music', sound.tune]]) { $(id).textContent = name + (on ? ': on' : ': off'); $(id).setAttribute('aria-checked', on); } };

  /* ---------- the end of a round ---------- */
  const closed = n => starsOf.length >= n && starsOf.slice(n > 59 ? 0 : n - 10, n).every(x => x > 0); // a place with no skipped levels
  const TROPHIES = [
    ['Dam Good', 'Finish Summer Creek', () => closed(10)], ['Leaf Pile', 'Finish Golden Woods', () => closed(20)], ['Snowed In', 'Finish First Snow', () => closed(30)], ['Full Nest', 'Finish Spring Bloom', () => closed(40)], ['Smooth Water', 'Finish Lily Pond', () => closed(50)], ['Top of the Hill', 'Finish all 60 levels', () => closed(60)],
    ['Clean Sweep', 'Get 3 stars on 10 levels', () => starsOf.filter(x => x === 3).length >= 10], ['Every Star', 'Get all 180 stars', () => sum() >= 180], ['Timber!', 'Make one word worth 20 logs', () => life.bestPoints >= 20], ['Lumberjack', 'Make one word worth 40 logs', () => life.bestPoints >= 40], ['Seven Up', 'Spell a 7-letter word', () => life.longest.length >= 7], ['Big Talker', 'Spell a word of 9 letters or more', () => life.longest.length >= 9],
    ['Hard Way', 'Use 25 of the letters Q, J, X and Z', () => life.rare >= 25], ['Cold Hands', 'Freeze the mud 25 times', () => life.freezes >= 25], ['Duck Crossing', 'Bring 20 ducklings home', () => life.ducks >= 20], ['Rock Breaker', 'Break 50 rocks', () => life.rocks >= 50], ['Night Owl', 'Finish 3 dams in one Long Night', () => life.nightDams >= 3],
    ['Regular', 'Play the daily 3 days in a row', () => life.topStreak >= 3], ['Locked In', 'Play the daily 14 days in a row', () => life.topStreak >= 14], ['Wordy', 'Spell 1,000 words', () => life.words >= 1000], ['Family Night', 'Finish a pass-the-phone match', () => life.matches >= 1], ['Summit', 'Finish a Skill Run', () => save.get('climbs', 0) >= 1], ['Thin Air', 'Finish the Skill Run on peak 3', () => save.get('climbs', 0) >= 3]
  ];
  function award() { const had = save.get('trophies', []), won = TROPHIES.filter(t => !had.includes(t[0]) && t[2]()).map(t => t[0]); if (won.length) save.set('trophies', had.concat(won)); return won.length ? (won.length > 1 ? 'New trophies: ' : 'New trophy: ') + won.join(', ') : ''; }

  function done(o) {
    state = 'done'; clearTimeout(noteT); buzz(o.win ? [60, 60, 120] : 200); const now = g, r = settle(o); if (mode !== 'level') $('hint').classList.remove('nudge'); say('', o.win ? o.why === 'dam' ? 'The dam is done!' : "That's all your words." : 'The mud got through!');
    setTimeout(() => { if (g !== now || $('game').hidden) return; if (r.offer) return drawOffer(); card(r.kind, r); ads(o, r); }, o.why === 'words' ? 1500 : o.win ? 3000 : 2300);
  }
  function settle(o) {
    const best = g.words.slice().sort((a, b) => b.pts - a.pts)[0], left = g.all(7).sort((a, b) => b.length - a.length)[0], facts = [['Words', '' + g.words.length]]; if (best) facts.push(['Best word', best.w + ', ' + plural(best.pts, 'log')]); if (left && left.length > 4 && mode !== 'party') facts.push(['Still on the board', g.spell(left)]);
    life.rounds++; const r = { kind: o.win ? 'win' : 'lose', facts, pic: o.win ? 'chip-glad' : 'chip-sad', leave: 'Home' }; if (mode !== 'party') save.drop('run:' + mode); if (mode === 'level') level_(o, r); if (mode === 'daily') daily_(o, r); if (mode === 'night') night_(r); if (mode === 'quiet') Object.assign(r, { kind: 'score', pic: 'chip-nap', tag: 'Quiet Creek', head: plural(g.points, 'log'), body: g.points < 100 ? 'A calm start on dam 1.' : 'That finished ' + plural(Math.floor(g.points / 100), 'dam') + ', with no rush at all.', main: 'Start a new one' }); if (mode === 'party') party_(r); if (mode === 'run') run_(o, r); save.set('life', life); r.earned = award(); return r;
  }
  function level_(o, r) {
    const fails = save.get('fails', {}); r.tag = 'Level ' + (level + 1) + ', ' + L.name; r.leave = 'All levels';
    if (o.win) {
      const n = g.words.length, s = n <= L.marks[0] ? 3 : n <= L.marks[1] ? 2 : 1, end = level === LEVELS.length - 1; starsOf[level] = Math.max(starsOf[level] || 0, s); save.set('stars', starsOf); delete fails[level]; save.set('fails', fails);
      if (moment.has(level)) { r.treat = level; moment.load(level); } r.stars = s; r.pic = s === 3 ? 'chip-cup' : L.ducks ? 'chip-duck' : 'chip-glad'; r.head = 'The dam is done!'; r.body = s < 3 ? 'Next star: ' + L.marks[s === 2 ? 0 : 1] + ' words or fewer.' : ''; r.main = end ? 'See all levels' : 'Next level'; r.again = 'Play it again'; if (end) { r.head = 'You stopped the landslide!'; r.body = 'All 60 dams, ' + sum() + ' stars. A new Daily Dam comes every day.'; } else if (level % 10 === 9) r.body = 'That was the last dam in ' + PLACES[level / 10 | 0].name + '. Next stop: ' + PLACES[(level + 1) / 10 | 0].name + '.';
    } else {
      fails[level] = (fails[level] || 0) + 1; save.set('fails', fails); const j = g.jobs().filter(j => j.have < j.need).map(j => j.t === 'logs' ? j.have + ' of ' + plural(j.need, 'log') : j.have + ' of ' + (j.t === 'ducks' ? plural(j.need, 'duckling') + ' home' : plural(j.need, 'beam')));
      r.head = 'The mud got through'; r.body = 'You had ' + j.join(' and ') + '. ' + (L.fast || L.wander ? 'Keep the river column clear first.' : L.deep ? 'Watch the short columns first.' : L.beams && g.beams < L.beams ? 'Look for endings like ED, ER and ING.' : 'Spell where the mud is deepest first.'); r.main = 'Try again'; if (fails[level] >= 3 && starsOf.length === level && level < LEVELS.length - 1) r.again = 'Skip this level';
    }
  }
  function daily_(o, r) {
    const t = today(), s = L.marks.filter(m => g.points >= m).length, best = Math.max(0, ...g.words.map(w => w.pts)); if (life.lastDaily !== t) { life.streak = life.lastDaily === t - 1 ? life.streak + 1 : 1; life.lastDaily = t; life.topStreak = Math.max(life.topStreak, life.streak); }
    save.set('bestdaily', Math.max(save.get('bestdaily', 0), g.points)); save.set('daily', { day: t, score: g.points, stars: s, text: '🦫 Landslide Daily, ' + new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + '\n' + '★'.repeat(s) + '☆'.repeat(3 - s) + ' ' + plural(g.points, 'log') + ' in ' + plural(g.words.length, 'word') + '\n🪵 Best word: ' + plural(best, 'log') });
    r.kind = 'score'; r.pic = s === 3 ? 'chip-cup' : s ? 'chip-glad' : 'chip-think'; r.tag = 'Daily Dam'; r.stars = s; r.head = plural(g.points, 'log'); r.body = (o.win ? '' : 'The mud got through after ' + plural(g.words.length, 'word') + '. ') + (s < 3 ? 'Next star at ' + L.marks[s] + ' logs. ' : '') + life.streak + '-day streak. A new dam comes tomorrow.'; r.main = 'Share my score';
  }
  function night_(r) { const d = Math.floor(g.points / 100), old = save.get('bestnight', 0), t = Math.round(g.time); life.nightDams = Math.max(life.nightDams, d); if (g.points > old) save.set('bestnight', g.points); r.kind = 'score'; r.pic = g.points > old ? 'chip-cup' : 'chip-haul'; r.tag = g.points > old ? old ? 'New best!' : 'Your first night' : 'Best: ' + plural(old, 'log'); r.head = plural(g.points, 'log'); r.body = 'You held back the mud for ' + (t / 60 | 0) + ':' + String(t % 60).padStart(2, '0') + ' and finished ' + plural(d, 'dam') + '.'; r.main = 'Play again'; }
  function party_(r) {
    const P = party.players; P[party.turn].score = g.points; r.kind = 'score'; r.pic = 'chip-haul'; r.leave = 'End match'; r.head = plural(g.points, 'log'); r.tag = P[party.turn].name; if (party.turn < P.length - 1) { r.main = 'Next: ' + P[party.turn + 1].name; return; }
    r.pic = 'chip-cup'; life.matches++; const order = P.slice().sort((a, b) => b.score - a.score), tie = order[1].score === order[0].score; r.tag = tie ? 'Same score at the top' : 'The winner is'; r.head = tie ? "It's a tie!" : order[0].name; r.ranks = order.map(p => { const li = el('li', p.name); if (p.score === order[0].score) li.className = 'first'; li.append(el('span', plural(p.score, 'log'))); return li; }); r.facts = []; r.main = 'Rematch'; r.leave = 'Home'; r.last = true;
  }
  async function ads(o, r) {
    if (!window.Ads) return; const second = !o.win && !more && (mode === 'level' || mode === 'run' || mode === 'night') && Ads.reward(); if (second) { $('extra').textContent = 'Watch an ad and push the mud back'; $('extra').hidden = false; }
    if (more || party && !r.last || mode === 'daily' || mode === 'level' && (level < 10 || r.treat) || !Ads.due(life.rounds)) return; card.busy = true; $('sheet').inert = true; setTimeout(async () => { await showAd('full'); card.busy = false; $('sheet').inert = false; }, 1500);
  }
  $('extra').onclick = async () => {
    $('sheet').inert = true; card.busy = true; const got = await showAd('reward'); card.busy = false; $('sheet').inert = false; if (!got) { $('body').textContent = 'The ad closed early, so the mud stays where it is.'; $('extra').hidden = !Ads.reward(); return; }
    life.rounds--; more = true; if (mode === 'level') { const f = save.get('fails', {}); f[level] = Math.max(0, (f[level] || 1) - 1); save.set('fails', f); } board.revive(); keep(); hud(); play(); say('', 'The mud backed off. Keep going!', 2200);
  };
  $('main').onclick = () => {
    sound.wake(); if (kind === 'start' || kind === 'pause') return play(); if (mode === 'daily') return share(save.get('daily', {}).text); if (mode === 'level') { if (kind === 'lose') return begin('level'); if (level === LEVELS.length - 1) return drawMap(); return openLevel(level + 1); }
    if (mode === 'run') return kind === 'win' ? drawTrek() : newRun(); if (mode === 'party') { if (card.o.last) { names.push(names.shift()); return startParty(); } party.turn++; return turn(); } begin(mode);
  };
  $('again').onclick = () => {
    if (kind === 'pause' && mode !== 'level') { $('card').hidden = true; board.start(); g.over = { win: true, why: 'words' }; return done(g.over); } // Long Night and Quiet Creek: stop here
    if (kind === 'lose') { if (!sure($('again'), 'Tap again to skip it', 'Skip this level')) return; starsOf[level] = 0; save.set('stars', starsOf); return openLevel(level + 1); } if (kind !== 'win' && !sure($('again'), 'Tap again to start over', 'Start over')) return; save.drop('run:' + mode); begin(mode);
  };
  $('leave').onclick = () => { if (party && !card.o.last && !(kind === 'start' && !party.turn) && !sure($('leave'), 'Tap again to end the match', 'End match')) return; const lv = mode === 'level'; party = null; trek = null; if (lv && !(kind === 'start' && fromHome)) drawMap(); else show('home'); };
  function sure(b, ask, was) { if (b.dataset.ask) { delete b.dataset.ask; b.textContent = was; return true; } b.dataset.ask = 1; b.textContent = ask; setTimeout(() => { if (b.dataset.ask) { delete b.dataset.ask; b.textContent = was; } }, 3500); return false; }

  /* ---------- Skill Run ---------- */
  const SKILL = Object.fromEntries(SKILLS.map(x => [x.id, x])), icon = k => { const b = el('i', '', 'glyph'); b.innerHTML = svg(SKILL[k].icon); return b; }, skillCard = (tag, k, note) => { const n = document.createElement(tag), t = el('span', ''); t.append(el('b', SKILL[k].name), el('small', note || SKILL[k].text)); n.append(icon(k), t); return n; };
  function dam(n) { const two = RUNDAMS[n], d = two[(trek.seed >>> n) % two.length], up = 1 + (trek.peak - 1) * .12, fast = d.fast && Object.fromEntries(Object.entries(d.fast).map(([q, v]) => [q, v * up])); return { ...d, name: 'Skill Run', goal: Math.round(d.goal * (1 + (trek.peak - 1) * .08) / 5) * 5, pace: d.pace * up, ...(fast ? { fast } : {}), ...(d.rush ? { rush: d.rush * up } : {}) }; }
  const peaks = () => save.get('climbs', 0) + 1; let peak = 1, choice = null;
  function drawTrek() {
    const run = save.get('run:run', null), t = run && run.trek, best = save.get('bestrun', 0); peak = t ? t.peak : Math.min(peaks(), Math.max(1, save.get('peak', 1))); $('trekbest').textContent = best ? 'Best: ' + best + ' of 6' : ''; $('peakname').textContent = 'Peak ' + peak; $('peakline').textContent = peak > 1 ? 'Bigger dams, faster mud' : 'The first climb'; $('peakbox').hidden = peaks() < 2 || !!t; $('lower').setAttribute('aria-disabled', peak <= 1); $('higher').setAttribute('aria-disabled', peak >= peaks());
    $('startrun').textContent = !t ? 'Start' : t.offer ? 'Pick your skill' : 'Keep going: dam ' + (t.round + 1); $('dropped').hidden = !t; $('dropped').textContent = 'Start a new run'; $('book').replaceChildren(...SKILLS.slice().sort((a, b) => a.need - b.need).map(k => { const open = k.need <= sum(), li = skillCard('li', k.id, open ? '' : 'Unlocks at ' + k.need + ' stars. You have ' + sum() + '.'); if (!open) li.className = 'shut'; return li; })); show('trek'); document.querySelector('#trek .scroll').scrollTop = 0;
  }
  function newRun() { save.drop('run:run'); trek = { seed: fresh(), peak, round: 0, logs: 0, words: 0, skills: [], offer: null }; begin('run'); }
  function run_(o, r) {
    trek.logs += g.points; trek.words += g.words.length; const n = trek.round + (o.win ? 1 : 0); save.set('bestrun', Math.max(save.get('bestrun', 0), n));
    if (o.win && n < 6) { const R = E.rng(trek.seed + trek.round * 977 + 5), pool = SKILLS.filter(k => k.need <= sum() && !trek.skills.includes(k.id)).map(k => k.id), three = []; while (three.length < 3 && pool.length) three.push(pool.splice(R() * pool.length | 0, 1)[0]); trek.offer = three; trek.last = g.words.length; save.set('run:run', { trek }); r.offer = true; life.rounds--; return; }
    peak = trek.peak; r.climb = n; r.leave = 'Home'; r.main = 'New run'; r.facts = [['Logs', trek.logs.toLocaleString()], ['Words', '' + trek.words]]; if (trek.skills.length) r.facts.push(['Skills', trek.skills.map(k => SKILL[k].name).join(', ')]); r.tag = 'Skill Run, peak ' + trek.peak;
    if (o.win) { const opens = trek.peak > save.get('climbs', 0); if (opens) { save.set('climbs', trek.peak); save.set('peak', trek.peak + 1); } r.pic = 'chip-cup'; r.head = 'You climbed it!'; r.body = opens ? 'All 6 dams held. Peak ' + (trek.peak + 1) + ' is open now, with bigger dams and faster mud.' : 'All 6 dams held.'; r.main = opens ? 'See peak ' + (trek.peak + 1) : 'New run'; } else { r.head = 'The mud got through'; r.body = 'Dam ' + (trek.round + 1) + ' of 6 had ' + g.points + ' of ' + plural(L.goal, 'log') + '.'; }
  }
  function drawOffer() {
    choice = null; $('pick').dataset.p = PLACES[(trek.seed + trek.round) % 6].id; $('picktag').textContent = 'Dam ' + (trek.round + 1) + ' of 6 done in ' + plural(trek.last, 'word'); const t = trek.round; const nx = dam(t + 1); $('pickline').textContent = 'It lasts the rest of the run.'; $('nextdam').textContent = 'Next dam: ' + [plural(nx.goal, 'log'), ...kinds(nx).slice(0, 2).map(q => q.name)].join(', ') + '.';
    const cards = trek.offer.map(k => { const b = skillCard('button', k); b.type = 'button'; b.className = 'btn skill'; b.dataset.s = k; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', 'false'); b.append(el('em', 'Picked')); b.onclick = () => { choice = k; for (const x of cards) x.setAttribute('aria-checked', x === b); $('onward').setAttribute('aria-disabled', 'false'); $('onward').textContent = 'Take ' + SKILL[k].name; sfx.pick(4); }; return b; });
    $('offers').replaceChildren(...cards); $('have').textContent = trek.skills.length ? 'You have ' + trek.skills.map(k => SKILL[k].name).join(', ') + '.' : ''; $('onward').setAttribute('aria-disabled', 'true'); $('onward').textContent = 'Tap a skill to pick it'; show('pick'); document.querySelector('#pick .hero').scrollTop = 0; $('pick').inert = true; setTimeout(() => { $('pick').inert = false; }, 500);
  }
  $('onward').onclick = () => { if (!choice) return sfx.bad(); sound.wake(); trek.skills.push(choice); trek.offer = null; trek.round++; begin('run'); play(); keep(); }; // the pick page said what is coming, so there is no second card to tap through
  $('later').onclick = () => { trek = null; show('home'); }; $('dig').onclick = drawTrek;
  $('startrun').onclick = () => { sound.wake(); const run = save.get('run:run', null); if (!run) return newRun(); trek = run.trek; if (trek.offer) drawOffer(); else begin('run', run.g ? run : null); };
  $('dropped').onclick = () => { if (sure($('dropped'), 'Tap again to drop this run', 'Start a new run')) { save.drop('run:run'); trek = null; drawTrek(); } };
  for (const [id, by] of [['lower', -1], ['higher', 1]]) $(id).onclick = () => { const n = peak + by; if (n < 1 || n > peaks()) { sfx.bad(); if (by > 0) $('peakline').textContent = 'Finish all 6 dams here to open peak ' + n; return; } save.set('peak', n); drawTrek(); };

  /* ---------- pass the phone ---------- */
  let names = save.get('names', ['', '']);
  function drawNames(focus) {
    $('names').replaceChildren(...names.map((v, i) => {
      const l = el('label', ''), inp = document.createElement('input'); l.append(el('span', 'Player ' + (i + 1)), inp); inp.value = v; inp.maxLength = 12; inp.placeholder = 'Name'; inp.autocomplete = 'off'; inp.oninput = () => { names[i] = inp.value; };
      if (names.length > 2) { const x = document.createElement('button'); x.className = 'icon'; x.type = 'button'; x.setAttribute('aria-label', 'Remove player ' + (i + 1)); x.innerHTML = svg('M6 6l12 12M18 6L6 18'); x.onclick = ev => { ev.preventDefault(); names.splice(i, 1); drawNames(); }; l.append(x); } if (focus === i) setTimeout(() => inp.focus()); return l;
    })); $('addname').hidden = names.length >= 6;
  }
  function turn() { $('readyback').textContent = party.turn ? 'End match' : 'Back'; $('readyname').textContent = party.players[party.turn].name; show('ready'); }
  function startParty() { names = names.map(n => n.trim()); save.set('names', names); party = { seed: fresh(), turn: 0, players: names.map((n, i) => ({ name: n || 'Player ' + (i + 1), score: 0 })) }; turn(); }
  $('party').onclick = () => { drawNames(); show('setup'); }; $('addname').onclick = () => { names.push(''); drawNames(names.length - 1); }; $('startparty').onclick = startParty; $('go').onclick = () => { sound.wake(); begin('party'); play(); };
  $('readyback').onclick = () => { if (party.turn) { if (!sure($('readyback'), 'Tap again to end the match', 'End match')) return; party = null; show('home'); } else { party = null; drawNames(); show('setup'); } };

  /* ---------- menus ---------- */
  document.addEventListener('click', e => { const b = e.target.closest('button'); if (b && !['shuffle', 'hint', 'sound', 'setsound'].includes(b.id)) { sound.wake(); sfx.tap(); } });
  $('journey').onclick = () => { if (starsOf.length >= LEVELS.length) return drawMap(); fromHome = true; openLevel(reached()); }; $('levels').onclick = drawMap; $('ways').onclick = () => show('modes');
  const carry = m => { const run = save.get('run:' + m, null); begin(m, run && (m !== 'daily' || run.day === today()) ? run : null); }; $('night').onclick = () => carry('night'); $('calm').onclick = () => carry('quiet'); $('daily').onclick = () => { const d = save.get('daily', null); if (d && d.day === today()) share(d.text); else carry('daily'); };
  function share(text) { if (window.Native && Native.share) Native.share(text); else if (navigator.share) navigator.share({ text }).catch(() => { }); else if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => tell('Copied. Paste it anywhere.'), () => tell(text)); else tell(text); }
  const tell = t => { if ($('home').hidden) $('body').textContent = t; else $('dailyline').textContent = /^Copied/.test(t) ? 'Copied' : "Can't copy here"; };
  $('trophies').onclick = () => {
    const had = save.get('trophies', []); $('casecount').textContent = had.length + ' of ' + TROPHIES.length; $('shelf').replaceChildren(...TROPHIES.map(([name, how]) => { const li = document.createElement('li'), got = had.includes(name); if (got) li.className = 'won'; li.innerHTML = svg(STAR); li.append(el('b', name), el('small', how + (got ? '. Earned.' : ''))); return li; }));
    const none = 'None yet', logs = v => v ? plural(v, 'log') : none; $('stats').replaceChildren(...[['Words spelled', life.words.toLocaleString()], ['Longest word', life.longest || none], ['Best word', life.bestWord ? life.bestWord + ', ' + plural(life.bestPoints, 'log') : none], ['Best Long Night', logs(save.get('bestnight', 0))], ['Best daily', logs(save.get('bestdaily', 0))], ['Best Skill Run', save.get('bestrun', 0) + ' of 6 dams'], ['Longest streak', plural(life.topStreak, 'day')], ['Ducklings home', '' + life.ducks], ['Rocks broken', '' + life.rocks]].flatMap(([k, v]) => [el('dt', k), el('dd', v)])); show('case');
  };
  { // How to play is built from the same pictures and sentences as the level cards.
    const say2 = (t, a, b) => { const li = document.createElement('li'), s = el('span', b); s.prepend(el('b', a)); li.append(picture(t), s); return li; }; $('guide').replaceChildren(
      say2({ tile: { ch: 'H' } }, 'Spell', 'Drag through touching letters, in any direction. The number on a letter is how many logs it adds to the dam.'), say2(twist('fast'), 'Push the mud back', 'Each letter also pushes the mud back up its own column. Bigger numbers push further.'), say2(LOG, 'Finish the dam', 'Bring all the logs before the mud gets to the bottom of any column. A ! marks a column in danger.'), say2(FROZEN, 'Blue letters', 'They freeze the mud for 8 seconds.'), say2(twist('gold'), 'Gold letters', 'They add 3 times the logs.'), say2(twist('rocks'), 'Rocks', 'Spell a word that touches a rock to break it.'), say2(twist('ice'), 'Frozen letters', "They don't work until a word touches them."), say2(twist('ducks'), 'Ducklings', 'Spell words that touch a duckling and it hops down to the creek.'), say2(twist('beams'), 'Beams', 'Some dams need them. A word of 5 or more letters makes one.'));
    const by = {}; for (const ch in Rules.VALUE) (by[Rules.VALUE[ch]] = by[Rules.VALUE[ch]] || []).push(ch === 'QU' ? 'Qu' : ch); $('howvalues').replaceChildren(...Object.keys(by).sort((a, b) => a - b).flatMap(v => [el('dt', v), el('dd', by[v].join(' '))]));
  }
  $('how').onclick = () => show('howto');
  function drawPrefs() { for (const [id, name, on] of [['setsound', 'Sound effects', !sound.muted], ['setmusic', 'Music', sound.tune], ['setbuzz', 'Vibration', !still], ['setmoves', 'Moving letters', moves]]) { $(id).replaceChildren(el('span', name), el('span', on ? 'On' : 'Off')); $(id).setAttribute('aria-checked', on); } }
  $('adchoices').onclick = () => Ads.privacy(); $('settings').onclick = () => { $('adchoices').hidden = !(window.Ads && Ads.choices); drawPrefs(); show('prefs'); };
  const flip = () => { sound.wake(); sound.mute(!sound.muted); sfx.pick(3); labels(); drawPrefs(); }, flipMusic = () => { sound.wake(); sound.music(!sound.tune); labels(); drawPrefs(); }; $('setsound').onclick = $('sound').onclick = flip; $('setmusic').onclick = $('music').onclick = flipMusic;
  $('setbuzz').onclick = () => { still = !still; save.set('still', still); drawPrefs(); buzz(40); }; $('setmoves').onclick = () => { moves = !moves; save.set('moves', moves); drawPrefs(); }; $('pause').onclick = pause;
  window.goBack = () => {
    const now = at(); if (now === 'home') return false; if (now === 'game') { if (state === 'play') pause(); else if (!$('card').hidden && !$('sheet').inert) $(kind === 'pause' ? 'main' : 'leave').click(); return true; } if (now === 'ready') { $('readyback').click(); return true; } if (now === 'pick') { $('later').click(); return true; } party = null; show(['map', 'case', 'howto', 'setup', 'trek', 'prefs'].includes(now) ? hub : 'home'); return true;
  };
  for (const b of document.querySelectorAll('.back')) b.onclick = () => window.goBack();
  document.addEventListener('visibilitychange', () => { const ad = window.Ads && Ads.open; if (document.hidden) { if (!ad) pause(); sound.sleep(); } else if (sound.state.ac) sound.wake(); if (!$('home').hidden) document.hidden ? stage.stop() : stage.start(); }); wide.addEventListener('change', () => { if (!$('home').hidden) demo(stage.place); bar(); });
  if (/iP(hone|ad|od)/.test(navigator.userAgent) && !navigator.standalone) $('install').hidden = false;
  $('setbuzz').hidden = !navigator.vibrate; // iPhones can't vibrate from a web page
  document.addEventListener('pointerup', () => { const { ac } = sound.state; if (ac && ac.state !== 'running') sound.wake(); }); // after a call or another app, an iPhone only lets sound back when a finger lifts
  demo(Math.floor(reached() / 10)); show('home'); Paint.load().then(() => { stage.fit(); board.fit(); document.documentElement.dataset.ready = 1; }); // the pictures arrive after the first paint
  window.Landslide = { board, stage, save, sound, moment, begin, get state() { return state; }, get game() { return g; }, get kit() { return kit; }, useful, openLevel, today }; // for the tests
  if (!window.Native && 'serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js');
})();
