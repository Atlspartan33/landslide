/* A small creek scene on top of the score card, after every fifth level (he asked for "subtle animation when you complete certain level", 2026-12-27).
   It plays beside the stars and the buttons, so nobody ever waits for it. Levels 5, 15, 25... each have their own; every tenth level ends a place with lanterns on the water, then the next place comes into view. */
window.Moments = function (cv, sfx) {
  'use strict';
  const P = Paint, { TAU, clamp, ease, pics, has } = P, parts = Scene().parts, x = cv.getContext('2d'), NAMES = PLACES.map(p => p.id), fr = v => v - Math.floor(v), span = (t, a, b) => ease(clamp((t - a) / (b - a))), mix = (a, b, u) => a + (b - a) * u;
  let W = 0, H = 0, raf = 0, run = 0;
  const LEAF = ['#F2A65A', '#E9826B', '#F3C969', '#D9703F'], PETAL = ['#F7B9C6', '#FBD9DF', '#F29DB2', '#FFF0F3'];

  function creek(k, eve, al = 1) { const d = 'creek-' + NAMES[k], e = d + '-eve'; x.globalAlpha = al; if (has(d)) x.drawImage(pics[d], 0, 0, W, H); else { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#D8E9E9'); g.addColorStop(.6, '#A9CBD0'); g.addColorStop(1, '#6FA3AE'); x.fillStyle = g; x.fillRect(0, 0, W, H); } if (eve > 0 && has(e)) { x.globalAlpha = al * eve; x.drawImage(pics[e], 0, 0, W, H); } x.globalAlpha = 1; }
  const chip = (pose, u, v, h, t, o = {}) => { x.fillStyle = 'rgba(30,40,30,.22)'; if (!o.afloat) { x.beginPath(); x.ellipse(u * W, v * H, h * H * .34, h * H * .055, 0, 0, TAU); x.fill(); } parts.stand(x, 'chip-' + pose, u * W, v * H + 1, h * H, { now: t * 1000, sy: 1 + Math.sin(t * 2.4) * .012, ...o }); };
  const ripple = (px, py, r, a = .75) => { x.strokeStyle = `rgba(255,255,255,${a})`; x.lineWidth = Math.max(1.2, H * .009); x.beginPath(); x.ellipse(px, py, r, r * .17, 0, 0, TAU); x.stroke(); };
  function swim(name, u, v, h, t, i, flip) { const px = u * W, hh = h * H, py = v * H + Math.sin(t * 2.3 + i * 1.7) * H * .009; ripple(px, py, hh * (.5 + .05 * Math.sin(t * 3 + i))); x.save(); x.beginPath(); x.rect(px - hh, py - hh * 2, hh * 2, hh * 2); x.clip(); parts.stand(x, name, px, py + hh * .2, hh, { flip, lean: Math.sin(t * 2.3 + i) * .05 }); x.restore(); ripple(px, py + hh * .03, hh * .36, .9); }
  const drop = (px, py, r, a, color) => { x.save(); x.translate(px, py); x.rotate(a); x.fillStyle = color; x.beginPath(); x.ellipse(0, 0, r, r * .52, 0, 0, TAU); x.fill(); x.restore(); };
  const lights = {}; function glow(px, py, r, a, c = '255,214,120') {
    let im = lights[c]; if (!im) { im = lights[c] = document.createElement('canvas'); im.width = im.height = 64; const z = im.getContext('2d'), g = z.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, `rgba(${c},1)`); g.addColorStop(.4, `rgba(${c},.4)`); g.addColorStop(1, `rgba(${c},0)`); z.fillStyle = g; z.fillRect(0, 0, 64, 64); }
    if (a <= .01) return; const was = x.globalAlpha; x.globalAlpha = was * Math.min(1, a); x.drawImage(im, px - r, py - r, r * 2, r * 2); x.globalAlpha = was;
  }
  function gust(t, n, colors, from = .3) { for (let i = 0; i < n; i++) { const s = from + fr(i * .618) * 3.2, u = (t - s) / 3.6; if (u < 0 || u > 1) continue; const px = mix(-.08, 1.1, u) + Math.sin(u * 6 + i) * .03, py = .2 + fr(i * .377) * .45 + Math.sin(u * 5.2 + i * .35) * .16 + u * .08; x.globalAlpha = Math.min(1, u * 8, (1 - u) * 6); drop(px * W, py * H, H * (.017 + .012 * fr(i * .71)), t * 2.6 + i, colors[i % 4]); } x.globalAlpha = 1; }
  function float(u, v, s, lit, t, i) {
    const px = u * W, py = v * H + Math.sin(t * 1.7 + i * 2.1) * H * .008, r = s * H, on = lit * (.92 + .08 * Math.sin(t * 9 + i * 3) * Math.sin(t * 4.3 + i)); if (on > .02) { glow(px, py - r * .5, r * 4, .8 * on); x.save(); x.globalAlpha = .5 * on; x.scale(1, 1); glow(px, py + r * 1.1, r * 1.5, .6); x.restore(); }
    ripple(px, py + r * .16, r * .95, .5); x.fillStyle = '#5A3A24'; x.beginPath(); x.ellipse(px, py + r * .1, r * .74, r * .17, 0, 0, TAU); x.fill();
    const g = x.createLinearGradient(0, py - r * 1.2, 0, py + r * .1), c = (a, b) => `rgb(${a.map((q, j) => Math.round(mix(q, b[j], on)))})`; g.addColorStop(0, c([246, 226, 190], [255, 232, 170])); g.addColorStop(1, c([232, 200, 150], [255, 172, 66])); x.fillStyle = g; x.strokeStyle = '#7A4E2C'; x.lineWidth = Math.max(1, r * .07); x.lineJoin = 'round';
    x.beginPath(); x.moveTo(px - r * .36, py - r * 1.12); x.lineTo(px + r * .36, py - r * 1.12); x.quadraticCurveTo(px + r * .72, py - r * .5, px + r * .4, py + r * .06); x.lineTo(px - r * .4, py + r * .06); x.quadraticCurveTo(px - r * .72, py - r * .5, px - r * .36, py - r * 1.12); x.fill(); x.stroke();
    x.globalAlpha *= .45; for (const q of [-1, 1]) { x.beginPath(); x.moveTo(px + q * r * .14, py - r * 1.1); x.quadraticCurveTo(px + q * r * .3, py - r * .5, px + q * r * .16, py + r * .05); x.stroke(); } x.globalAlpha /= .45; x.fillStyle = '#7A4E2C'; P.round(x, px - r * .42, py - r * 1.26, r * .84, r * .17, r * .06); x.fill();
    if (on > .02) { x.fillStyle = `rgba(255,250,220,${on})`; x.beginPath(); x.ellipse(px, py - r * .42, r * .13, r * .26, 0, 0, TAU); x.fill(); }
  }

  let veil = null, drawn = -9; function aurora(t, a) { // it drifts slowly, so twelve pictures a second are plenty
    if (a <= 0) return; if (!veil) { veil = document.createElement('canvas'); veil.width = 72; veil.height = 40; }
    if (Math.abs(t - drawn) > .08) { drawn = t; const z = veil.getContext('2d'); z.clearRect(0, 0, 72, 40); z.globalCompositeOperation = 'lighter';
    for (let q = 0; q < 3; q++) for (let i = 0; i < 72; i++) { const u = i / 71, top = 40 * (.1 + q * .11 + Math.sin(u * 5 + t * .55 + q * 1.9) * .1 + Math.sin(u * 11 - t * .4 + q) * .04), h = 40 * (.42 + .12 * Math.sin(u * 7 + t * .7 + q * 2)), g = z.createLinearGradient(0, top, 0, top + h), c = q === 1 ? '120,170,255' : '96,240,190'; g.addColorStop(0, `rgba(${c},0)`); g.addColorStop(.6, `rgba(${c},${a * (.16 + .2 * Math.abs(Math.sin(u * 6 + t * .6 + q)))})`); g.addColorStop(1, `rgba(${c},0)`); z.fillStyle = g; z.fillRect(i, top, 1, h); } }
    x.save(); x.globalCompositeOperation = 'screen'; x.imageSmoothingQuality = 'high'; x.drawImage(veil, -W * .02, 0, W * 1.04, H * .52); x.restore();
  }
  const STAR = Array.from({ length: 30 }, (_, i) => { const p = n => { const a = -Math.PI / 2 + n * TAU / 10, r = n % 2 ? .42 : 1; return [Math.cos(a) * r, Math.sin(a) * r]; }, a = p(i / 3 | 0), b = p((i / 3 | 0) + 1), q = i % 3 / 3; return [mix(a[0], b[0], q), mix(a[1], b[1], q)]; });
  const ODD = [
    { eve: () => 0, cues: [[1.1, 'splash'], [4.7, 'quack']], draw(t) { // ducklings swim past in a row, and stop to say hello
      const u = span(t, .2, 4.8); for (let i = 3; i >= 0; i--) swim(t > 4.8 ? 'duck-glad' : 'duck', mix(-.12 - i * .13, .66 - i * .15, u), .8 + (i % 2) * .05, .25 - (i ? .035 : 0), t, i); chip('glad', .885, .745, .54, t, { hop: t > 4.7 && t < 6.6 ? H * .05 : 0, lean: Math.sin(t * 3) * .025 }); } },
    { eve: t => .55 * span(t, 3, 7), cues: [[.7, 'splash']], draw(t) { // a ride downstream on a log, through the leaves
      const u = mix(-.2, .5, 1 - (1 - clamp(t / 5)) ** 2.4), roll = Math.sin(t * 1.8) * .035, y = .83 + Math.sin(t * 1.8) * .008; gust(t, 34, LEAF); ripple(u * W, (y + .03) * H, H * .5, .6); P.log(x, u * W, y * H, H * .86, H * .15, roll); chip('glad', u, y - .055, .56, t, { afloat: 1, lean: roll * 1.4 + Math.sin(t * 2.6) * .02 }); x.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 4; i++) { const w = fr(t * .5 + i / 4); x.globalAlpha = (1 - w) * clamp((5 - t) * .6); x.beginPath(); x.ellipse(u * W - H * (.45 + w * .5), (y + .05) * H, H * .1 * (1 - w * .5), H * .014, 0, 0, TAU); x.fill(); } x.globalAlpha = 1; } },
    { eve: t => span(t, .4, 3.4), cues: [[2.6, 'thaw']], draw(t) { // night comes, and the northern lights with it
      const a = span(t, 2, 4.6); aurora(t, a);
      const u = mix(1.15, .5, 1 - (1 - clamp(t / 4.4)) ** 2.6), y = .84 + Math.sin(t * 1.5) * .006; ripple(u * W, (y + .03) * H, H * .43, .6); x.fillStyle = '#9FC4DC'; x.beginPath(); x.ellipse(u * W, (y + .028) * H, H * .37, H * .062, 0, 0, TAU); x.fill(); x.fillStyle = '#F4FAFD'; x.beginPath(); x.ellipse(u * W, y * H, H * .37, H * .058, 0, 0, TAU); x.fill(); chip('duck', u, y + .005, .62, t, { lean: Math.sin(t * 1.5) * .03 }); } },
    { eve: () => 0, cues: [[1.75, 'splash'], [2.95, 'splash'], [4.15, 'splash'], [4.9, 'quack']], draw(t) { // blossom blows through while the ducklings jump in, one by one
      for (let i = 0; i < 3; i++) { const go = 1.1 + i * 1.2, j = clamp((t - go) / .65), home = [.2 - i * .066, .73], to = [.61 - i * .15, .83 + (i % 2) * .04]; if (j <= 0) parts.stand(x, 'duck', home[0] * W, home[1] * H, H * .21, { now: t * 1000 + i * 300, hop: t > go - .5 ? H * .02 : 0 }); else if (j < 1) parts.stand(x, 'duck-glad', mix(home[0], home[0] + .12, j) * W, (mix(home[1], .82, j) - Math.sin(j * Math.PI) * .24) * H, H * .21, { lean: j * .3 }); else { const s = span(t, go + .65, go + 2.6), k = clamp((t - go - .65) / .7); if (k < 1) { ripple((home[0] + .12) * W, .84 * H, H * (.08 + k * .24), 1 - k); } swim(t > 5.6 ? 'duck-glad' : 'duck', mix(home[0] + .12, to[0], s), mix(.83, to[1], s), .22, t, i); } }
      gust(t, 46, PETAL, .2); chip('glad', .885, .745, .54, t, { hop: t > 5 && t < 6.6 ? H * .045 : 0, lean: Math.sin(t * 3) * .025 }); } },
    { eve: t => span(t, .2, 2.4), cues: [[4.3, 'gold']], draw(t) { // fireflies rise off the water and gather into a star
      const cx = .53, cy = .37, r = .31, hold = span(t, 1.8, 4.6) * (1 - span(t, 9, 11.5)), shape = clamp(hold * 4 - 3); if (shape) { x.strokeStyle = `rgba(255,240,160,${.5 * shape})`; x.lineWidth = H * .014; x.lineJoin = 'round'; x.beginPath(); for (let i = 0; i < 30; i += 3) x.lineTo(cx * W + STAR[i][0] * r * H, cy * H + STAR[i][1] * r * H); x.closePath(); x.stroke(); glow(cx * W, cy * H, H * .5, .3 * shape, '255,236,140'); } STAR.forEach(([a, b], i) => { const w = [.12 + .8 * fr(i * .618), .16 + .62 * fr(i * .377)], px = mix(w[0] * W + Math.sin(t * .8 + i) * H * .06, cx * W + a * r * H, hold), py = mix(mix(.9, w[1], span(t, .6 + i * .04, 3 + i * .04)) * H + Math.cos(t * .7 + i * 2) * H * .04, cy * H + b * r * H, hold), on = clamp((t - .6 - i * .04) * 2) * mix(.45 + .5 * Math.abs(Math.sin(t * 1.3 + i * 2.1)), .85 + .15 * Math.sin(t * 5 + i), hold); glow(px, py, H * .075, .75 * on, '255,236,140'); x.fillStyle = `rgba(255,250,205,${on})`; x.beginPath(); x.arc(px, py, H * .0125, 0, TAU); x.fill(); glow(px, H * (1.42 - py / H * .62), H * .05, .22 * on, '255,236,140'); });
      chip('think', .115, .75, .54, t); swim('duck', .8, .82, .2, t, 1, true); } },
    { eve: t => span(t, 0, 2.2), cues: [[2.3, 'star0'], [3.5, 'star1'], [4.5, 'star2']], draw(t) { // stars come out, and three of them fall
      const e = span(t, .6, 2.6); for (let i = 0; i < 26; i++) { x.globalAlpha = e * (.35 + .6 * Math.abs(Math.sin(t * .9 + i * 1.7))); x.fillStyle = '#fff'; x.beginPath(); x.arc(W * fr(i * .618 + .07), H * .3 * fr(i * .377), H * (.005 + .004 * (i % 3)), 0, TAU); x.fill(); } x.globalAlpha = 1; x.lineCap = 'round';
      for (const [s, u, v, d] of [[2.2, .16, .05, 1.1], [3.4, .5, .03, 1], [4.4, .3, .1, 1.3], [9, .55, .06, 1], [13, .2, .04, 1.1]]) { const j = (t - s) / .95; if (j < 0 || j > 1) continue; const px = (u + j * .3 * d) * W, py = (v + j * .16 * d) * H, a = Math.sin(j * Math.PI), l = W * .13 * a, g = x.createLinearGradient(px, py, px - l, py - l * .24); g.addColorStop(0, `rgba(255,255,245,${a})`); g.addColorStop(1, 'rgba(255,255,245,0)'); x.strokeStyle = g; x.lineWidth = H * .014; x.beginPath(); x.moveTo(px, py); x.lineTo(px - l, py - l * .24); x.stroke(); glow(px, py, H * .07, .7 * a, '255,255,235'); glow(px, H * .98 - py * .7, H * .05, .3 * a, '255,255,235'); }
      chip('think', .115, .72, .54, t); parts.stand(x, 'duck', W * .225, H * .72, H * .19, { now: t * 1000 }); } }
  ];
  const SPOTS = [[.24, .79, .115], [.37, .9, .145], [.5, .77, .11], [.62, .89, .14], [.74, .78, .115]];
  function lanterns(k, last, t) {
    const see = last ? 0 : span(t, 6.2, 8), e = span(t, .2, 2.2) * (1 - see); let at = k; if (last && t > 6) { const w = (t - 6) / 2.6, i = Math.floor(w); at = i % 6; creek((at + 5) % 6, 1); creek(at, 1, span(fr(w), 0, .45)); } else creek(k, e); if (see) creek(k + 1, 0, see);
    parts.lantern(x, .945 * W, .77 * H, .62 * H, e, span(t, 1.2, 2.4) * (1 - see) * .55, last && t > 6 ? at : see > .5 ? k + 1 : k, t * 1000);
    SPOTS.forEach(([u, v, s], i) => { const on = span(t, 1.6 + i * .62, 2.1 + i * .62), go = see * (.35 + i * .02); x.globalAlpha = 1 - see; if (see < 1) float(u + Math.sin(t * .35 + i) * .008 + go, v, s, on, t, i); x.globalAlpha = 1; });
    if (last) for (let i = 0; i < 3; i++) swim('duck-glad', mix(-.1 - i * .24, .745 - i * .24, span(t, 6, 10)), .93, .19, t, i); chip(see > .5 ? 'map' : 'cup', .115, .77, .58, t, { hop: t > 4.6 && t < 6 ? H * .045 : 0, sx: 1 - Math.sin(Math.PI * clamp((see - .3) / .4)) * .12 }); // he folds the cup away and checks the map
  }
  const CHIMES = SPOTS.map((_, i) => [1.7 + i * .62, 'lamp' + i]), END = 60;
  function frame(level, t) {
    const k = level / 10 | 0, big = level % 10 === 9; x.save(); x.clearRect(0, 0, W, H); if (big) lanterns(k, k === 5, t); else { const m = ODD[k], e = m.eve(t); creek(k, e); parts.life(x, W, k, t * 1000, 0, H, H, H * .53, e, H * .36); m.draw(t); } x.restore();
  }
  function fit() { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = Math.round(W * d); cv.height = Math.round(H * d); x.setTransform(d, 0, 0, d, 0, 0); return W > 0; }
  return {
    has: level => (level + 1) % 5 === 0,
    load(level) { const k = level / 10 | 0, all = level === 59 ? [0, 1, 2, 3, 4, 5] : level % 10 === 9 ? [k, k + 1] : [k]; for (const q of all) for (const e of ['', '-eve']) P.want('creek-' + NAMES[q] + e, 'creek-' + NAMES[q] + e + '.jpg'); P.want('chip-map', 'chip-map.webp'); },
    play(level, still, alive) {
      this.stop(); this.load(level); const me = ++run, cues = (level % 10 === 9 ? CHIMES : ODD[level / 10 | 0].cues).slice(); if (!fit()) return; if (still) { const one = () => { if (me === run && alive()) frame(level, 5.6); }; one(); for (const ms of [300, 1200, 4000]) setTimeout(one, ms); return; } // again, in case a picture was still on its way
      let t = 0, was = performance.now(); const step = now => { if (me !== run || !alive()) return; t += Math.min(.1, (now - was) / 1000); was = now; while (cues.length && t >= cues[0][0]) { const c = cues.shift()[1], n = +c.slice(-1); if (c.startsWith('lamp')) sfx.lamp(n); else if (c.startsWith('star')) sfx.star(n); else sfx[c](); } this.t = t; frame(level, t); if (t < END) raf = requestAnimationFrame(step); }; frame(level, 0); raf = requestAnimationFrame(step); // after a minute it rests, to save the battery
    },
    stop() { run++; cancelAnimationFrame(raf); this.t = 0; }, fit, frame, t: 0
  };
};
