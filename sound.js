/* Sound effects and music. Nothing plays before the first tap. Effects and music each have their own switch; a freeze muffles the music, and ads and leaving the app silence it. */
window.Sound = function (save) {
  'use strict';
  let ac, mud = null, muted = save.get('muted', false), tune = save.get('music', !muted), quiet = false, mus = null; const VOL = .3;
  function wake() { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (A) { ac = new A(); mud = window.Squish(ac); setTimeout(() => mud.ready(), 250); } } if (ac && ac.state !== 'running') ac.resume(); music(); }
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
    good: n => chord([523, 659, 784].slice(0, 2 + (n > 4)), .06, .22, .09), bad: () => tone(170, 0, .16, 'triangle', .16, 120), tap: () => tone(330, 0, .07, 'sine', .1, 440),
    fall: n => { for (let i = 0; i < Math.min(n, 8); i++) { noise(.09, .14, 420, 160, .1 + i * .045); tone(150 - i * 6, .1 + i * .045, .1, 'sine', .15, 60); } },
    log: i => { tone(196 + (i % 3) * 26, 0, .09, 'triangle', .13, 120); noise(.05, .09, 900, 500); }, // one log knocking onto the dam
    rumble: (len = .7) => { noise(len, .38, 130, 300, 0, .5); noise(len, .16, 700, 300, .05, .6); }, thud: () => { tone(110, 0, .25, 'sine', .32, 45); noise(.12, .18, 500, 180); }, crack: () => { noise(.08, .22, 1500, 500); noise(.16, .16, 420, 160, .05); },
    freeze: () => { chord([1568, 2093, 2637, 3136], .07, .4, .07, 'sine'); noise(.5, .05, 3200, 6400, 0, 1.4); }, thaw: () => chord([1760, 2349], .06, .25, .05, 'sine'), gold: () => chord([784, 1175, 1568], .06, .28, .1, 'sine'),
    thunder: v => { noise(.12, .2 * v, 2600, 500, 0, .5); noise(1.3, .42 * v, 170, 60, .06, .5); noise(.8, .2 * v, 420, 110, .12, .6); }, wind: () => noise(1, .13, 500, 1500, 0, 1.1), wave: () => { noise(1.2, .16, 320, 900, 0, .6); noise(1, .09, 1400, 500, .5, .7); }, leaf: () => { noise(.09, .1, 2600, 1300); noise(.1, .08, 2100, 1500, .09); }, creak: () => { tone(260, 0, .14, 'triangle', .05, 210); tone(230, .16, .16, 'triangle', .04, 270); },
    splash: () => { noise(.18, .13, 900, 2200, 0, 1.2); tone(500, 0, .1, 'sine', .05, 900); }, quack: () => { for (const i of [0, .13]) tone(620, i, .09, 'sawtooth', .045, 420); }, float: () => tone(300, 0, .22, 'sine', .07, 210),
    win: () => chord([392, 494, 587, 784], .1, .45, .14), lose: () => chord([330, 277, 220], .16, .45, .12), star: i => tone([784, 988, 1175][i], 0, .3, 'sine', .11), lamp: i => { tone([523, 587, 659, 784, 880][i], 0, .55, 'sine', .07); tone([1047, 1175, 1319, 1568, 1760][i], .02, .4, 'sine', .025); }
  };
  const TURNS = ['waltz2', 'march1', 'wood1', 'box2', 'waltz1', 'march2', 'wood2', 'box1'], SOFT = 'box1'; let slowly = false; let want = '', loading = '', failed = -1e9, bus = null;
  const after = name => TURNS[(TURNS.indexOf(name) + 1) % TURNS.length], played = () => mus ? ac.currentTime - mus.at : 0;
  function track(slow, fresh) { // fresh: a new round. A track gets at least a minute, so hopping in and out of levels doesn't skip through them.
    const was = want; if (slow) want = SOFT; else if (!want || slowly) want = after(save.get('track', SOFT)); else if (fresh && mus && mus.name === want && played() > 60) want = after(want); slowly = !!slow; if (want !== was) music();
  }
  function music() {
    if (!ac) return; if (!want) track(); if (!bus) { const low = ac.createBiquadFilter(), vol = ac.createGain(); low.frequency.value = 18000; vol.gain.value = 0; low.connect(vol).connect(ac.destination); bus = { low, vol }; }
    if (mus && mus.name === want && !slowly && played() > 230) want = after(want); // a very long round
    bus.vol.gain.setTargetAtTime(tune && !quiet ? VOL : 0, ac.currentTime, quiet || !tune ? .05 : .5); if (!tune) return drop(.1); if (loading || mus && mus.name === want || performance.now() - failed < 15000) return;
    const name = loading = want, s = document.createElement('script'), fail = () => { loading = ''; failed = performance.now(); s.remove(); }; s.src = 'music-' + name + '.js'; s.onerror = fail; // no music this time; everything else still works
    s.onload = async () => {
      try {
        const M = window.MUSIC, text = atob(M.data), bytes = new Uint8Array(text.length); window.MUSIC = null; for (let i = 0; i < bytes.length; i++) bytes[i] = text.charCodeAt(i); const buffer = await ac.decodeAudioData(bytes.buffer); s.remove(); loading = ''; if (name !== want || !tune) return music();
        const at = ac.currentTime + (mus ? 1.3 : .05), src = ac.createBufferSource(), vol = ac.createGain(); drop(.32); src.buffer = buffer; src.loop = true; src.loopStart = M.from; src.loopEnd = M.from + M.len; vol.gain.setValueAtTime(0, at); vol.gain.linearRampToValueAtTime(1, at + .25); // the old one fades right out first: two keys at once would clash
        src.connect(vol).connect(bus.low); src.start(at, M.from); mus = { name, src, vol, at }; if (!slowly) save.set('track', name);
      } catch { fail(); }
    };
    document.head.append(s);
  }
  function drop(fade) { if (!mus) return; const old = mus; mus = null; old.vol.gain.cancelScheduledValues(ac.currentTime); old.vol.gain.setTargetAtTime(0, ac.currentTime, fade); old.src.stop(ac.currentTime + fade * 6); }
  return {
    sfx, wake, hush(v) { quiet = v; music(); }, track, cold(on) { if (bus) bus.low.frequency.setTargetAtTime(on ? 420 : 18000, ac.currentTime, .12); },
    sleep() { if (ac && ac.state === 'running') ac.suspend(); }, get muted() { return muted; }, get tune() { return tune; }, get state() { return { ac, mus, mud, bus, want, loading }; },
    mute(v) { muted = v; save.set('muted', v); if (v && mud) mud.up(); }, music(v) { tune = v; save.set('music', v); music(); }
  };
};
