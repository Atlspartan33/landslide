/* Chip's creek: the strip under the letters, and the round's progress bar. The dam is what you have built, the lantern on the far bank is where it has to reach,
   and evening comes as it grows. Ten places, each painted by day and in the evening. */
window.Scene = function (voice) { // voice(mood, now, late): the sound Chip makes (chirp in sound.js)
  'use strict'; voice = voice || (() => { });
  let held = false; const calm = () => held || Paint.calm(); // held: Moving letters is off
  const P = Paint, { TAU, clamp, ease, pics, has } = P, one = (k, a, b) => k === 1 ? a : b, NAMES = PLACES.map(p => p.id);
  const TOPS = { summer: ['D8E9E9', 'CDC5D6'], autumn: ['E7E4E6', '8793CB'], winter: ['D5E8EF', '456CA2'], spring: ['D7E5E5', 'CEC9D9'], pond: ['D6E5E4', '7D999C'], peaks: ['C9DEEA', '6678A3'], canyon: ['DAE8ED', '818EB2'], shore: ['D6E1E3', '8C9ABE'], cave: ['CBC5DA', '7479A0'], jungle: ['E3EBE4', '819EA4'],
    summer2: ['D8E9E9', 'CCC6D9'], autumn2: ['E8E5E7', 'A2ADD7'], winter2: ['E8DFE4', '7D8EB4'], spring2: ['D8E6E6', 'D0CFDD'], pond2: ['D7E6E6', '8CAAB0'], peaks2: ['CADFEB', '889BBD'], canyon2: ['DEE8EA', 'A3B2C8'], shore2: ['D8E2E3', '93A3C4'], cave2: ['C8C3D7', '7E83A6'], jungle2: ['B7C3B2', '819991'] };
  const LAMP = [.177, .415], FOOT = .68; // where the lantern hangs, and where the post stands, in marker.webp
  let glad = 0, ended = null, said = null, quiet = 0, near = false, back = null, backKey = '', drifts = [], swims = [], beamed = 0, sky = '#D8E9E9', lit = Looks.light('day', 0); const guests = Guests(), pic = k => NAMES[k] + (lit.view ? '2' : '');
  const speak = (t, ms = 1500, mood) => { said = { t, till: performance.now() + ms }; quiet = performance.now() + 7000; if (mood) voice(mood); };
  const load = (k, light) => { if (light) lit = light; guests.load(); for (const t of ['', '-eve']) P.want('creek-' + pic(k) + t, 'creek-' + pic(k) + t + '.jpg'); };

  function paintCreek(x, W, y, b, h, k, late, far) {
    const s = has('creek-' + pic(k)) || !has('creek-' + NAMES[k]) ? pic(k) : NAMES[k], deep = Math.round(far * 30) / 30, veil = lit.tint ? lit.a[0] + (lit.a[1] - lit.a[0]) * deep : 0, tint = lit.tint ? Looks.rgb(lit.tint) : null, day = pics['creek-' + s], eve = pics['creek-' + s + '-eve'], dw = has('creek-' + s), ew = has('creek-' + s + '-eve'), full = W / 2.333, ih = clamp(h / .64, full * .75, full), top = b - ih * .87, step = Math.round(late * 40) / 40, d = Math.min(2, devicePixelRatio || 1), key = [s, step, W, ih | 0, dw, ew, lit.name, deep].join();
    const [p, q] = TOPS[s].map(v => [0, 2, 4].map(i => parseInt(v.slice(i, i + 2), 16))), mix = p.map((v, i) => { const c = v + (q[i] - v) * step; return Math.round(tint ? c * (1 - veil + veil * tint[i] / 255) : c); }); sky = `rgb(${mix})`; x.fillStyle = sky; x.fillRect(0, 0, W, top + 2);
    if (!dw && !ew) { const g = x.createLinearGradient(0, top, 0, b); g.addColorStop(0, sky); g.addColorStop(.5, '#A9CBD0'); g.addColorStop(1, '#6FA3AE'); x.fillStyle = g; x.fillRect(0, top, W, b - top); return top + ih * .53; } // no picture yet: calm water
    if (key !== backKey) { back = back || document.createElement('canvas'); back.width = Math.ceil(W * d); back.height = Math.ceil(ih * d); const z = back.getContext('2d'); if (dw) z.drawImage(day, 0, 0, back.width, back.height); if (ew && (step || !dw)) { z.globalAlpha = dw ? step : 1; z.drawImage(eve, 0, 0, back.width, back.height); } z.globalAlpha = 1; if (tint && veil) { z.globalCompositeOperation = 'multiply'; z.fillStyle = `rgba(${tint},${veil})`; z.fillRect(0, 0, back.width, back.height); z.globalCompositeOperation = 'source-over'; } if (lit.stars) night(z, back.width, back.height, deep); backKey = key; }
    x.save(); x.beginPath(); x.rect(0, 0, W, b); x.clip(); x.drawImage(back, 0, top, W, ih); x.restore(); return top + ih * .53;
  }
  function night(z, w, h, deep) {
    const mx = w * .64, my = h * .315, r = h * .034, a = clamp((deep - .08) * 1.4), g = z.createRadialGradient(mx, my, 0, mx, my, r * 6); g.addColorStop(0, `rgba(255,246,214,${.5 * a})`); g.addColorStop(1, 'rgba(255,246,214,0)'); z.fillStyle = g; z.fillRect(mx - r * 6, my - r * 6, r * 12, r * 12); z.fillStyle = `rgba(255,249,228,${a})`; z.beginPath(); z.arc(mx, my, r, 0, TAU); z.fill();
    for (let i = 0; i < 7; i++) { z.fillStyle = `rgba(255,246,214,${.3 * a * (1 - i / 9)})`; z.beginPath(); z.ellipse(mx + Math.sin(i * 2.1) * r * .3, h * (.575 + i * .028), r * (1.1 - i * .07), h * .0045, 0, 0, TAU); z.fill(); }
    for (let i = 0; i < 34; i++) { const u = (i * .381966) % 1, v = .02 + (i * .7548) % 1 * .38, s = clamp(deep * 1.7 - (i % 7) * .1); if (!s || Math.hypot((u * w - mx) / r, (v * h - my) / r) < 2.4) continue; z.fillStyle = `rgba(255,252,238,${s * (.5 + (i % 3) * .22)})`; z.beginPath(); z.arc(u * w, v * h, h * (.0022 + (i % 4) * .0008), 0, TAU); z.fill(); }
  }
  const AIR = { summer: 'fly', pond: 'fly', peaks: 'fly', autumn: 'leaf', winter: 'snow', spring: 'petal', canyon: 'fly', shore: 'gull', cave: 'mote', jungle: 'fly' };
  function life(x, W, k, now, y, b, h, water, f, S) {
    const t = calm() ? 0 : now / 1000, fr = v => v - Math.floor(v), air = AIR[NAMES[k]]; x.strokeStyle = '#fff'; x.lineCap = 'round'; x.lineWidth = 1.6;
    for (let i = 0; i < 9; i++) { const u = fr(i * .381 + t * .012), v = fr(i * .617), py = water + (b - water) * (.1 + v * .85), len = S * (.12 + v * .3); x.globalAlpha = .38 * Math.sin(fr(t * .16 + i * .29) * Math.PI); x.beginPath(); x.moveTo(u * W, py); x.lineTo(u * W + len, py); x.stroke(); } x.globalAlpha = 1; if (calm()) return;
    for (let i = 0; i < 9; i++) {
      if (air === 'gull') { if (i > 2) break; const u = fr(i * .37 + t * .009 * (1 + i * .3)), gx = W * (u * 1.2 - .1), gy = y + h * (.1 + i * .07) + Math.sin(t * .6 + i * 2) * 4, z = S * .1 + 2, w = Math.sin(t * 2.4 + i) * z * .35; x.globalAlpha = .75; x.strokeStyle = '#4E5F78'; x.lineWidth = 1.8; x.beginPath(); x.moveTo(gx - z, gy - z * .35 - w); x.quadraticCurveTo(gx - z * .4, gy - z * .4, gx, gy); x.quadraticCurveTo(gx + z * .4, gy - z * .4, gx + z, gy - z * .35 - w); x.stroke(); continue; }
      if (air === 'mote') { x.globalAlpha = .25 + .55 * Math.abs(Math.sin(t * .7 + i * 1.9)); x.fillStyle = ['#D9C2FF', '#B8F0EE', '#FFD0E8'][i % 3]; x.beginPath(); x.arc(W * fr(i * .37 + Math.sin(t * .09 + i) * .03), y + h * (.12 + .55 * fr(i * .53 - t * .008)), 1.5 + S * .009, 0, TAU); x.fill(); continue; }
      if (air === 'fly') { if (f < .4) break; x.globalAlpha = clamp((f - .4) * 3) * (.25 + .75 * Math.abs(Math.sin(t * .9 + i * 2.1))) * .9; x.fillStyle = '#FFF0A8'; x.beginPath(); x.arc(W * fr(i * .37 + Math.sin(t * .11 + i) * .03), y + h * (.14 + .5 * fr(i * .53)) + Math.sin(t * .7 + i) * 5, 1.7 + S * .008, 0, TAU); x.fill(); continue; }
      const fall = fr(i * .271 + t * (air === 'snow' ? .04 : .055)), px = W * fr(i * .39 + Math.sin(t * .4 + i) * .02 + fall * .1), py = y + h * fall * .95; x.globalAlpha = .85 * Math.min(1, (1 - fall) * 5, fall * 6);
      if (air === 'snow') { x.fillStyle = '#fff'; x.beginPath(); x.arc(px, py, 1.3 + (i % 3) * .6, 0, TAU); x.fill(); } else { x.save(); x.translate(px, py); x.rotate(t * .8 + i); x.fillStyle = (air === 'leaf' ? ['#F2A65A', '#E9826B', '#F3C969'] : ['#F7B9C6', '#FBD9DF', '#F29DB2'])[i % 3]; x.beginPath(); x.ellipse(0, 0, S * .055 + 1, S * .028 + 1, 0, 0, TAU); x.fill(); x.restore(); }
    } x.globalAlpha = 1;
  }
  function foam(x, l, r, at, now, S) { x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.lineCap = 'round'; for (let q = l, i = 0; q < r; i++) { const len = S * (.3 + .28 * Math.abs(Math.sin(i * 2.3))), o = calm() ? 0 : Math.sin(now / 900 + i * 1.9), px = Math.min(r - len * .4, q) + o * 3; x.globalAlpha = .3 + .2 * Math.sin(i * 1.7 + o); x.beginPath(); x.ellipse(px + len / 2, at + S * .03 * (i % 3), len / 2, S * .035, 0, .15 * Math.PI, .85 * Math.PI); x.stroke(); q += len * (.75 + .5 * Math.abs(Math.cos(i * 1.3))); } x.globalAlpha = 1; }
  let box = null, pokes = 0, drops = []; const HI = [['Hi there!', 'hello'], ['Hee hee!', 'giggle'], ['Back to work!', 'heave'], ['I love a good log.', 'hmm']];
  const ring = (x, px, at, r, now) => { x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 1.8; for (const k of [1, 1.45]) { const z = r * (k + (calm() ? 0 : Math.sin(now / 600 + k * 3) * .06)); x.beginPath(); x.ellipse(px, at, z, z * .2, 0, 0, TAU); x.stroke(); } };
  const TALL = { gnaw: .93, slap: 1.02, nap: .87, think: 1.01, duck: 1.07 }, SIDE = { go: 1, gnaw: 1, slap: 1, haul: 1, nap: 1 };
  let act = null, clap = 0, pose = 'go', posed = 0, tight = 0, chips = 0;
  const doing = (name, ms) => { act = { name, from: performance.now(), till: performance.now() + ms }; };
  function stand(x, name, px, gy, h, { hop = 0, now = 0, lean = 0, flip = false, sx = 1, sy = 1 } = {}) { if (!has(name)) return; const im = P.dress(name), up = calm() ? 0 : Math.abs(Math.sin(now / 95)) * hop; x.save(); x.translate(px, gy - up); if (flip) x.scale(-1, 1); if (lean && !calm()) x.rotate(lean); if (!calm()) x.scale(sx, sy); P.put(x, im, h); x.restore(); }

  function lantern(x, fx, gy, h, late, won, k, now) {
    if (!has('marker')) return; const im = pics.marker, w = h * im.naturalWidth / im.naturalHeight, l = fx - w * FOOT, t = gy - h, lx = l + w * LAMP[0], ly = t + h * LAMP[1], flick = calm() ? 1 : .94 + .06 * Math.sin(now / 170) * Math.sin(now / 71), glow = (.3 + .45 * late + won * .6) * flick, r = h * (.3 + .16 * late + won * .55);
    const halo = (rr, a) => { const g = x.createRadialGradient(lx, ly, 0, lx, ly, rr); g.addColorStop(0, `rgba(255,214,120,${a})`); g.addColorStop(.35, `rgba(255,196,92,${a * .5})`); g.addColorStop(1, 'rgba(255,186,80,0)'); x.fillStyle = g; x.beginPath(); x.arc(lx, ly, rr, 0, TAU); x.fill(); };
    halo(r, Math.min(1, glow)); x.drawImage(im, l, t, w, h); x.save(); x.globalCompositeOperation = 'lighter'; halo(h * .15 * (1 + won * .5), .35 + .4 * late + won * .25); x.restore();
    if (NAMES[k] === 'winter') { x.fillStyle = '#fff'; x.strokeStyle = 'rgba(120,150,180,.5)'; x.lineWidth = 1; for (const [a, b, c, e] of [[.42, .062, .15, .02], [.62, .115, .09, .018], [.177, .315, .09, .02]]) { x.beginPath(); x.ellipse(l + w * a, t + h * b, w * c, h * e, a === .62 ? .8 : 0, 0, TAU); x.fill(); x.stroke(); } }
  }

  return {
    speak, load, parts: { life, stand, lantern }, sky: () => sky, get pose() { return pose; },
    reset(k, light) { act = null; clap = tight = 0; pose = 'go'; glad = 0; ended = said = null; quiet = 0; near = false; drifts = []; swims = []; beamed = 0; load(k, light || Looks.light('day', 0)); guests.reset(k, performance.now()); }, get light() { return lit; }, guests,
    word(o, f) { if (o.pts >= 7) guests.cheer(performance.now()); const rider = o.ducks.length && !calm() && swims.find(d => !d.t); if (rider) { rider.ride = performance.now(); doing('duck', 1900); } else if (tight > .73 && o.worst < tight - .07) { doing('slap', 420); clap = 1; speak('Take that!', 1500, 'grumble'); } else if (o.pts >= 12) doing('haul', 1500);
      if (o.pts >= 10) glad = performance.now() + Math.max(0, act ? act.till - performance.now() : 0) + 900; if (o.ducks.length) { speak(one(o.ducks.length, 'Welcome home!', 'Welcome home, you two!'), 1500, 'giggle'); glad = performance.now() + 2400; } else if (o.beam && o.needBeam) speak('Strong beam!', 1500, 'heave'); else if (f > .8 && !near) { near = true; speak('Almost there!', 1500, 'cheer'); } else if (o.pts >= 18) speak('Timber!', 1500, 'heave'); else if (o.pts >= 12) speak('Logged it!', 1500, 'heave'); },
    think() { doing('think', 1700); voice('hmm'); },
    poke(px, py) {
      const c = this.chip, now = performance.now(); if (!box || !c || py < box.y || ended) return ''; if (Math.abs(px - c.px) < c.bh * .42 && py > c.gy - c.bh * 1.1) { const [t, mood] = pose === 'nap' ? ["I'm up, I'm up!", 'yawn'] : P.hat && pokes % 5 === 1 ? ['Like my hat?', 'hello'] : HI[pokes % HI.length]; pokes++; voice(mood, true); glad = now + 800; said = { t, till: now + 1500 }; return 'chip'; }
      const d = swims.find((d, i) => d.t >= 1 && Math.abs(px - box.W * (.11 + (i % 5) * .115)) < box.h * .2 && py > box.y + box.h * .55); if (d) return 'duck'; if (guests.tap(px, py, now) || Season.tap(px, py)) return 'guest'; if (py > box.water) { drops = drops.concat({ x: px, y: py, at: now }).slice(-4); return 'water'; } return '';
    },
    clapped(now) { if (clap && !ended && (!act || act.name !== 'slap' || now >= act.till)) { clap = 0; glad = now + 800; return true; } return false; },
    revive() { ended = null; near = false; speak('Phew!', 2000, 'cheer'); }, // the mud was pushed back after a loss
    again() { near = false; speak('Next dam!', 2200, 'cheer'); glad = performance.now() + 1600; }, // endless: one dam done, start another
    leak(px) { drifts.push({ t: 0, x: px }); }, duck(px) { swims.push({ t: 0, x: px }); },
    end(o, mud, best) { ended = { at: performance.now(), win: o.win, dam: o.why === 'dam', best: !!best, from: mud.slice(), hit: false }; clap = 0; voice(o.win ? 'cheer' : 'aww', true, o.win ? .55 : .8); },
    spill(m, rows, hit) { if (!ended || ended.win && !ended.dam) return m; const p = ease(clamp((performance.now() - ended.at - (ended.win ? 700 : 0)) / (ended.win ? 520 : 900))); return m.map((v, q) => v + ((ended.win ? rows + .06 : rows + .08 - Math.abs(q - (hit || 0)) * .03) - v) * p); },
    /* dim: how far into evening it may go (1 all the way). s: W, y and b (the strip's top and bottom), S (a letter's size), place, f (how much of the dam is up), count (words for it), over, started, worst (how close the mud is), moving, frozen, beams, bits */
    draw(x, s, now) { held = !!s.held;
      const { W, y, b, S, f } = s, h = b - y, gy = y + h * .86, a = W * .045, w = W * .915, dh = h * .66, edge = a + w * f, still = calm(), t0 = ended ? now - ended.at : 0, lost = ended && !ended.win ? clamp((t0 - 650) / 1200) : 0, far = ease(clamp((Math.max(f, s.dusk || 0) - .12) / .8)), late = (lit.from + (lit.to - lit.from) * far) * (s.dim || 1), won = ended && ended.win && ended.dam ? ease(clamp(t0 / 500)) : 0;
      const water = paintCreek(x, W, y, b, h, s.place, late, far), full = W / 2.333, ih = clamp(h / .64, full * .75, full), top = b - ih * .87; life(x, W, s.place, now, y, b, h, water, f, S);
      const land = { W, y, h, top, ih, water, f, gy, still, ended }; if (s.shore) s.shore(x, W, water, h, now); else guests.behind(x, land, now); const fx = W * .965, mh = h * .84; if (!s.shore) Season.creek(x, { ...land, fx, mh }, now); lantern(x, fx, gy + h * .02, mh, late, won, s.place, now); const im = pics.dam;
      if (f > 0 && has('dam')) {
        const pile = low => { x.beginPath(); x.moveTo(0, gy - dh * 1.05); if (f < 1) { x.lineTo(edge - dh * .3, gy - dh * 1.05); x.lineTo(edge + dh * .16, low); } else { x.lineTo(W, gy - dh * 1.05); x.lineTo(W, low); } x.lineTo(0, low); x.closePath(); }, fall = clamp(lost * 3);
        if (fall < 1) {
          x.save(); x.globalAlpha = .28 * (1 - fall); x.beginPath(); x.rect(0, gy, edge, b - gy); x.clip(); x.translate(0, gy * 2 + 2); x.scale(1, -1); x.drawImage(im, a, gy - dh, w, dh); x.restore();
          x.save(); x.globalAlpha = 1 - fall; x.translate(0, fall * dh * .5); x.save(); pile(gy + 3); x.clip(); x.drawImage(im, a, gy - dh, w, dh + 3);
          beamed += (s.beams - beamed) * .12; for (let i = 0; i < Math.ceil(beamed - .02); i++) P.log(x, a + w * (.2 + (i * .29) % .62), gy - dh * (.3 + .27 * (i % 2)) - (1 - clamp(beamed - i)) * S, w * .3, S * .17, 0); // the beams lie across the front
          x.restore(); guests.trim(x, a, w, gy, dh, f, still); if (f < 1) for (let i = 3; i >= 0; i--) P.logEnd(x, edge + dh * (.07 - i * .115), gy - dh * (.13 + i * .235), dh * (.145 - i * .008), i); x.restore();
        }
        if (lost) { const k = 3 + Math.round(f * 8); for (let i = 0; i < k; i++) { const r = v => { v = Math.sin(v * 127.1 + i * 311.7) * 43758.5; return v - Math.floor(v); }, u = ease(clamp(lost * 1.4 - r(1) * .4)), x0 = a + w * f * (i + .5) / k, bob = still ? 0 : Math.sin(now / 430 + i * 1.9) * S * .045; x.globalAlpha = clamp(lost * 6); P.log(x, x0 + u * W * (.05 + r(2) * .16), gy - dh * r(3) * (1 - u) - h * .02 + u * h * (r(4) * .16 - .1) + bob - Math.sin(u * Math.PI) * dh * .25, S * (.62 + r(5) * .34), S * .2, (r(6) - .5) * (1.7 - u) + (still ? 0 : Math.sin(now / 700 + i) * .06)); } x.globalAlpha = 1; }
        else foam(x, a, edge, gy + 1, now, S);
      }
      if (lost) { const g = x.createLinearGradient(0, water, 0, b); g.addColorStop(0, 'rgba(110,70,48,0)'); g.addColorStop(.35, `rgba(110,70,48,${.55 * lost})`); g.addColorStop(1, `rgba(74,44,26,${.8 * lost})`); x.fillStyle = g; x.fillRect(0, water, W, b - water); }
      drifts = drifts.filter(d => (d.t += .009) < 1); for (const d of drifts) { x.globalAlpha = Math.min(1, (1 - d.t) * 3); P.log(x, d.x + d.t * W * .16, gy + h * (.02 + d.t * .1) + (still ? 0 : Math.sin(now / 300) * 2), S * .42, S * .15, .12 + d.t * .5); } x.globalAlpha = 1;
      tight = s.worst; let m = ended ? ended.win ? ended.best && t0 > 1300 ? 'cup' : 'glad' : 'sad' : act && now < act.till ? act.name : now < glad ? 'glad' : s.started && s.worst > .73 && !s.frozen ? 'sad' : s.started && s.frozen ? 'cold' : s.moving ? 'go' : s.idle > 25 && s.worst < .5 ? 'nap' : s.idle > 4.5 ? 'gnaw' : 'go'; if (!has('chip-' + m)) m = m === 'cup' || m === 'duck' ? 'glad' : 'go';
      if (m !== pose) { pose = m; posed = now; if (m === 'nap') voice('yawn'); } // a small squash as he changes, so he moves instead of blinking from picture to picture
      const pop = Math.sin(Math.PI * clamp((now - posed) / 220)) * .09, side = SIDE[m], breath = m === 'nap' ? Math.sin(now / 850) * .02 : m === 'gnaw' ? Math.max(0, Math.sin(now / 95)) * (now % 2600 < 1500 ? .022 : 0) : 0, wind = m === 'slap' && act ? clamp((now - act.from) / 420) : 0, bh = Math.min(h * .8, h * .885 / (1 + (P.hat && has('hats') ? Wardrobe.rise('chip-go', P.hat) / 291 * 1.12 : 0))), px = clamp(edge + bh * .34, bh * .5, fx - bh * .62), drift = ease(lost), bob = still ? 0 : Math.sin(now / 420) * S * .05 * drift;
      box = { W, y, h, water }; drops = drops.filter(d => now - d.at < 1000); for (const d of drops) { const u = (now - d.at) / 1000; x.strokeStyle = `rgba(255,255,255,${.8 * (1 - u)})`; x.lineWidth = 2; for (const k of [1, .55]) { x.beginPath(); x.ellipse(d.x, d.y, h * .24 * k * Math.sqrt(u) + 1, h * .055 * k * Math.sqrt(u) + .5, 0, 0, TAU); x.stroke(); } }
      if (!s.shore) guests.jump(x, land, now); if (!ended || lost < .1) ring(x, px, gy + 3, bh * .3, now);
      this.chip = { px, edge, gy, dh, bh, hero: () => stand(x, 'chip-' + m, clamp(px + drift * W * .1, bh * .5, W - bh * .5) + (m === 'cold' && !still ? Math.sin(now / 21) * bh * .008 : 0), gy + 5 + bob, bh * (TALL[m] || 1), { now, hop: m === 'glad' || m === 'cup' ? S * (P.hat ? .05 : .14) : m === 'slap' || m === 'cold' || m === 'nap' || m === 'duck' ? 0 : s.moving ? Math.min(S * .12, h * .05) : 0, sx: 1 + pop - breath * .5, sy: 1 - pop + breath, lean: drift * .12 * (still ? 0 : Math.sin(now / 500)) - Math.sin(wind * Math.PI * .5) * .1 }) };
      if (m === 'gnaw' && !still && now % 2600 < 1500 && now > chips) { chips = now + 170; s.bits.push({ x: px + bh * .16, y: gy - bh * .58, vx: 20 + Math.random() * 50, vy: -50 * Math.random(), r: 1.7, t: .3, color: '#E3BC84' }); }
      if (m === 'nap' && !ended) for (let i = 0; i < 3; i++) { const u = still ? .3 + i * .22 : (now / 2600 + i / 3) % 1; x.globalAlpha = Math.sin(u * Math.PI); x.fillStyle = P.NAVY; x.font = '800 ' + Math.round(bh * (.1 + u * .09)) + 'px NP'; x.fillText('z', px + bh * (.12 + u * .3), gy - bh * (.8 + u * .28)); x.globalAlpha = 1; } if (!ended) this.chip.hero();
      swims.forEach((d, i) => { if (d.ride) { const r = now - d.ride; if (!ended && r < 1900) { if (r < 330) { const u = r / 330; stand(x, 'duck-glad', d.x + (px - d.x) * u, y + (gy - bh - y) * u - Math.sin(u * Math.PI) * h * .3, h * .3, { flip: true }); } return; } d.ride = 0; d.x = px; d.y = gy - bh; }
        d.t = Math.min(1, d.t + .02); const u = ease(d.t), to = W * (.11 + (i % 5) * .115), dy = b - h * .02; stand(x, d.t < 1 || m === 'glad' || m === 'cup' ? 'duck-glad' : 'duck', d.x + (to - d.x) * u, (d.y || y) + (dy - (d.y || y)) * u - Math.sin(u * Math.PI) * h * .25 + (still ? 0 : Math.sin(now / 520 + i * 1.7) * 2), h * .36, { flip: true }); });
      if (s.moving && Math.random() < .35) s.bits.push({ x: edge, y: gy - dh * Math.random(), vx: 40 - Math.random() * 80, vy: -70 * Math.random(), r: 2.4, t: .2 });
      if (m === 'sad' && !ended && now > quiet && !s.frozen) speak('Hurry!', 1500, 'worry');
      const t = ended ? '' : s.hello || (said && now < said.till ? said.t : ''), left = f < .55;
      this.cheer = () => Season.burst(x, land, now);
      this.tally = () => { // drawn after the leaks and loose logs, so nothing covers it
        if (s.count && !ended && !(t && (h < 84 || swims.length))) { const fs = Math.max(14, S * .2); P.label(x, s.count, W * (px + bh * .5 < W * .46 ? .66 : .24), swims.length ? y + fs * .95 : gy - fs * .75, W, P.NAVY, '#F6FAFC', fs); } // on a short phone the count waits until he stops talking
        if (t) P.bubble(x, t, left ? px + bh * (side ? .62 : .44) : px - bh * .6, y + h * .36, W, S, left ? -1 : 1);
      };
    },
    front() { if (ended && this.chip) { this.cheer(); this.chip.hero(); } },
    struck(now) { if (ended && !ended.hit && (!ended.win || ended.dam) && now - ended.at > (ended.win ? 1200 : 800)) { ended.hit = true; return true; } return false; }
  };
};
