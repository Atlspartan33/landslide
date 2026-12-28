/* Sound effects, Chip's voice, the quiet sound of each creek, and music. Nothing plays before the first tap. Sounds off silences everything but the music, which has its own switch, and the creek has one more of its own;
   a freeze muffles the music and the creek, and leaving the app silences it all. */
window.Sound = function (save) {
  'use strict';
  let ac, mud = null, muted = save.get('muted', false), tune = save.get('music', !muted), mus = null, air = save.get('air', true); const VOL = .3;
  function wake() { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (A) { ac = new A(); mud = window.Squish(ac); setTimeout(() => mud.ready(), 250); } } if (ac && ac.state !== 'running') ac.resume(); music(); creek(); learn(); }
  function tone(f, at = 0, dur = .12, type = 'triangle', vol = .16, to) {
    if (muted || !ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(vol, t + .008); v.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + dur + .02);
  }
  function noise(len, vol, f0, f1, at = 0, q = .8) {
    if (muted || !ac) return; const n = ac.sampleRate * len | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime + at; s.buffer = b; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + len * .15); g.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(f).connect(g).connect(ac.destination); s.start(t);
  }
  const chord = (list, gap, dur, vol, type = 'triangle') => list.forEach((f, i) => tone(f, i * gap, dur, type, vol));
  const sfx = {
    down: () => { if (!muted && mud) mud.down(); }, rub: far => { if (!muted && mud) mud.rub(far); }, pick: n => { if (!muted && mud) mud.letter(n); }, up: () => { if (mud) mud.up(); },
    good: n => { const k = Math.min(6, Math.max(2, n - 2)); chord([523, 659, 784, 1047, 1319, 1568].slice(0, k), .06, .22 + .05 * (k - 2), .09); if (n > 5) { tone(262, 0, .5, 'sine', .1); tone(2093, k * .06, .55, 'sine', .035); } }, bad: () => tone(170, 0, .16, 'triangle', .16, 120), tap: () => tone(330, 0, .07, 'sine', .1, 440),
    fall: n => { for (let i = 0; i < Math.min(n, 8); i++) { noise(.09, .14, 420, 160, .1 + i * .045); tone(150 - i * 6, .1 + i * .045, .1, 'sine', .15, 60); } },
    log: i => { tone(196 + (i % 3) * 26, 0, .09, 'triangle', .13, 120); noise(.05, .09, 900, 500); }, // one log knocking onto the dam
    rumble: (len = .7) => { noise(len, .38, 130, 300, 0, .5); noise(len, .16, 700, 300, .05, .6); }, thud: () => { tone(110, 0, .25, 'sine', .32, 45); noise(.12, .18, 500, 180); }, crack: () => { noise(.08, .22, 1500, 500); noise(.16, .16, 420, 160, .05); },
    freeze: () => { chord([1568, 2093, 2637, 3136], .07, .4, .07, 'sine'); noise(.5, .05, 3200, 6400, 0, 1.4); }, thaw: () => chord([1760, 2349], .06, .25, .05, 'sine'), blue: () => chord([1175, 1568, 2093], .06, .3, .06, 'sine'), gold: () => chord([784, 1175, 1568], .06, .28, .1, 'sine'),
    thunder: v => { noise(.12, .2 * v, 2600, 500, 0, .5); noise(1.3, .42 * v, 170, 60, .06, .5); noise(.8, .2 * v, 420, 110, .12, .6); }, wind: () => noise(1, .13, 500, 1500, 0, 1.1), wave: () => { noise(1.2, .16, 320, 900, 0, .6); noise(1, .09, 1400, 500, .5, .7); }, leaf: () => { noise(.09, .1, 2600, 1300); noise(.1, .08, 2100, 1500, .09); }, creak: () => { tone(260, 0, .14, 'triangle', .05, 210); tone(230, .16, .16, 'triangle', .04, 270); },
    splash: () => { noise(.18, .13, 900, 2200, 0, 1.2); tone(500, 0, .1, 'sine', .05, 900); }, quack: () => { for (const i of [0, .13]) tone(620, i, .09, 'sawtooth', .045, 420); }, float: () => tone(300, 0, .22, 'sine', .07, 210),
    win: () => chord([392, 494, 587, 784], .1, .45, .14), lose: () => chord([330, 277, 220], .16, .45, .12), chip: (mood, now, late) => chirp(mood, now, late), star: i => tone([784, 988, 1175][i], 0, .3, 'sine', .11), lamp: i => { tone([523, 587, 659, 784, 880][i], 0, .55, 'sine', .07); tone([1047, 1175, 1319, 1568, 1760][i], .02, .4, 'sine', .025); }
  };
  const read = (file, key) => new Promise((yes, no) => {
    const s = document.createElement('script'); s.src = file + '.js'; s.onerror = () => { s.remove(); no(); };
    s.onload = () => { const about = window[key]; window[key] = null; s.remove(); try { const text = atob(about.data), bytes = new Uint8Array(text.length); for (let i = 0; i < bytes.length; i++) bytes[i] = text.charCodeAt(i); ac.decodeAudioData(bytes.buffer).then(buffer => yes({ about, buffer }), no); } catch { no(); } };
    document.head.append(s);
  });
  const line = () => { const low = ac.createBiquadFilter(), vol = ac.createGain(); low.frequency.value = 18000; vol.gain.value = 0; low.connect(vol).connect(ac.destination); return { low, vol }; };
  const loop = (name, { about, buffer }, into, at, rise) => { const src = ac.createBufferSource(), vol = ac.createGain(); src.buffer = buffer; src.loop = true; src.loopStart = about.from; src.loopEnd = about.from + about.len; vol.gain.setValueAtTime(0, at); vol.gain.linearRampToValueAtTime(1, at + rise); src.connect(vol).connect(into.low); src.start(at, about.from); return { name, src, vol, at }; };
  const fade = (old, len) => { if (!old) return; old.vol.gain.cancelScheduledValues(ac.currentTime); old.vol.gain.setTargetAtTime(0, ac.currentTime, len); old.src.stop(ac.currentTime + len * 6); };

  let talk = null, asked = false, saying = null, spoke = -99; const moods = {}, turn = {};
  function learn() { if (!ac || asked || muted) return; asked = true; read('chipvoice', 'CHIPVOICE').then(v => { talk = v; }, () => { setTimeout(() => { asked = false; }, 15000); }); }
  function chirp(mood, now, late = 0) {
    if (muted || !ac) return; if (!talk) { if (now && !late) sfx.pick(5); return; } const t = ac.currentTime + late; if (!now && (t - spoke < 6 || t - (moods[mood] || -99) < 14)) return; spoke = moods[mood] = t;
    const list = talk.about.cuts[mood], k = turn[mood] = mood in turn ? (turn[mood] + 1) % list.length : Math.random() * list.length | 0, src = ac.createBufferSource(), vol = ac.createGain(); still(); src.buffer = talk.buffer; src.playbackRate.value = .97 + Math.random() * .06; vol.gain.value = .3; src.connect(vol).connect(ac.destination); src.start(t, list[k][0], list[k][1] + .08); saying = { src, vol };
  }
  function still() { if (!saying) return; saying.vol.gain.setTargetAtTime(0, ac.currentTime, .015); saying.src.stop(ac.currentTime + .1); saying = null; }

  let place = '', brook = null, banks = null, fetching = ''; const dry = {};
  function creek(where) {
    if (where) place = where; if (!ac || !place) return; if (!banks) banks = line(); const on = air && !muted; banks.vol.gain.setTargetAtTime(on ? tune ? .16 : .26 : 0, ac.currentTime, on ? .8 : .05); if (!on) { fade(brook, .1); brook = null; return; }
    if (fetching || brook && brook.name === place || performance.now() - dry[place] < 15000) return; const name = fetching = place;
    read('creek-' + name, 'CREEK').then(got => { fetching = ''; if (name !== place || !air || muted) return creek(); fade(brook, .8); brook = loop(name, got, banks, ac.currentTime + .05, 2); }).catch(() => { fetching = ''; dry[name] = performance.now(); if (name !== place) creek(); });
  }

  const TURNS = ['waltz2', 'march1', 'wood1', 'box2', 'picnic', 'lantern', 'trail', 'waltz1', 'march2', 'sea', 'sleigh', 'wood2', 'firefly', 'box1'], SOFT = 'box1'; let snow = false; let slowly = false; let want = '', loading = '', failed = -1e9, bus = null;
  const after = name => { const n = TURNS[(TURNS.indexOf(name) + 1) % TURNS.length]; return n === 'sleigh' && !snow ? after(n) : n; }, played = () => mus ? ac.currentTime - mus.at : 0;
  function track(slow, fresh) { // fresh: a new round. A track gets at least a minute, so hopping in and out of levels doesn't skip through them.
    const was = want; if (slow) want = SOFT; else if (!want || slowly) want = after(save.get('track', SOFT)); else if (fresh && mus && mus.name === want && played() > 60) want = after(want); slowly = !!slow; if (want !== was) music();
  }
  function music() {
    if (!ac) return; if (!want) track(); if (!bus) bus = line();
    if (mus && mus.name === want && !slowly && played() > 230) want = after(want); // a very long round
    bus.vol.gain.setTargetAtTime(tune ? VOL : 0, ac.currentTime, tune ? .5 : .05); if (!tune) return drop(.1); if (loading || mus && mus.name === want || performance.now() - failed < 15000) return;
    const name = loading = want; read('music-' + name, 'MUSIC').then(got => {
      loading = ''; if (name !== want || !tune) return music(); const at = ac.currentTime + (mus ? 1.3 : .05); drop(.32); mus = loop(name, got, bus, at, .25); if (!slowly) save.set('track', name); // the old one fades right out first: two keys at once would clash
    }).catch(() => { loading = ''; if (name !== want) return music(); failed = performance.now(); }); // no music this time; everything else still works
  }
  function drop(len) { fade(mus, len); mus = null; }
  return {
    sfx, wake, track, TURNS, after, snowy(v) { snow = v; }, cold(on) { for (const b of [bus, banks]) if (b) b.low.frequency.setTargetAtTime(on ? 420 : 18000, ac.currentTime, .12); }, creek,
    sleep() { if (ac && ac.state === 'running') ac.suspend(); }, get muted() { return muted; }, get tune() { return tune; }, get air() { return air; }, get state() { return { ac, mus, mud, bus, want, loading, brook, banks, talk }; },
    mute(v) { muted = v; save.set('muted', v); if (v) { if (mud) mud.up(); still(); } learn(); creek(); }, music(v) { tune = v; save.set('music', v); music(); creek(); }, breeze(v) { air = v; save.set('air', v); creek(); }
  };
};
