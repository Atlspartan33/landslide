/* Six holidays, by the date on the phone. Each one hangs a string of lights and brings one decoration to the hillside on Home and to the creek. They never change a level, and what Chip earns during one is his for good.
   Tests set window.SEASON to a holiday, or to '' for an ordinary day. */
window.Season = (() => {
  'use strict';
  const P = Paint, { TAU, clamp, ease, pics, has } = P, day = new Date();
  function find(d) {
    const m = d.getMonth() + 1, n = d.getDate(); if (m === 12 && n >= 30 || m === 1 && n <= 2) return 'newyear'; if (m === 12) return 'christmas'; if (m === 2 && n >= 8 && n <= 14) return 'valentine'; if (m === 7 && n <= 7) return 'july'; if (m === 10 && n >= 24) return 'halloween';
    if (m === 11) { const first = new Date(d.getFullYear(), 10, 1).getDay(), t = 1 + (4 - first + 7) % 7 + 21; if (n >= t - 4 && n <= t + 3) return 'thanksgiving'; } return ''; // the fourth Thursday, from the Sunday before to the Sunday after
  }
  const id = window.SEASON !== undefined ? window.SEASON : find(day);
  const LOOK = {
    christmas: { item: 'snowman', lights: ['#F25C4B', '#FFD27A', '#5FD19A', '#7CC4F2'] }, newyear: { item: 'balloons', lights: ['#FFD27A', '#FFF3D6', '#6FD6CB'], spark: ['255,214,122', '255,244,214', '111,214,203'] }, valentine: { item: 'hearts', lights: ['#F2607A', '#FFB3C4', '#FFE3EA'], heart: 1 },
    july: { item: 'pinwheel', lights: ['#F25C4B', '#FFFFFF', '#5C9DF0'], spark: ['242,92,75', '255,255,255', '110,170,245'] }, halloween: { item: 'pumpkin', lights: ['#FF9B3D', '#B98AF0', '#FFC95C'] }, thanksgiving: { item: 'harvest', lights: ['#F2A03D', '#E4683A', '#FFD27A'] }
  }, on = LOOK[id], still = window.matchMedia('(prefers-reduced-motion:reduce)');
  const gifts = window.SEASON !== undefined ? [id] : [id, day.getMonth() === 11 ? 'christmas' : ''];
  const halo = {}; function glow(x, px, py, r, a, c) { let im = halo[c]; if (!im) { im = halo[c] = document.createElement('canvas'); im.width = im.height = 48; const z = im.getContext('2d'), g = z.createRadialGradient(24, 24, 0, 24, 24, 24); g.addColorStop(0, `rgba(${c},.85)`); g.addColorStop(1, `rgba(${c},0)`); z.fillStyle = g; z.fillRect(0, 0, 48, 48); } x.globalAlpha = a; x.drawImage(im, px - r, py - r, r * 2, r * 2); x.globalAlpha = 1; }
  function bulb(x, px, py, r, i, now, hold) { const c = on.lights[i % on.lights.length], lit = hold ? .7 : .45 + .55 * Math.abs(Math.sin(now / 1100 + i * 1.7)), v = [1, 3, 5].map(q => parseInt(c.slice(q, q + 2), 16)); glow(x, px, py + r * .4, r * 3.2, .5 * lit, v.join()); x.fillStyle = '#2E3B33'; x.fillRect(px - r * .32, py - r * .9, r * .64, r * .55); x.fillStyle = c; x.beginPath(); if (on.heart) { x.moveTo(px, py + r * 1.15); x.bezierCurveTo(px - r * 1.7, py - r * .1, px - r * .7, py - r * 1.1, px, py - r * .25); x.bezierCurveTo(px + r * .7, py - r * 1.1, px + r * 1.7, py - r * .1, px, py + r * 1.15); } else x.ellipse(px, py + r * .35, r * .66, r * .95, 0, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,255,255,.65)'; x.beginPath(); x.arc(px - r * .22, py, r * .2, 0, TAU); x.fill(); }
  function wire(x, pts, r, now, hold) { x.strokeStyle = '#2E3B33'; x.lineWidth = Math.max(1.4, r * .3); x.lineJoin = 'round'; x.beginPath(); for (const p of pts) x.lineTo(p[0], p[1]); x.stroke(); let far = r * 2, i = 0; for (let k = 1; k < pts.length; k++) { far += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); if (far > r * 6.4) { far = 0; bulb(x, pts[k][0], pts[k][1] + r * .8, r, i++, now, hold); } } }
  function item(x, name, h) { const b = ATLAS.gala[name]; if (!b || !has('gala')) return; const w = h * b[2] / b[3]; x.drawImage(pics.gala, b[0], b[1], b[2], b[3], -w / 2, -h, w, h); }
  let decor = null, hopped = -9e9;
  return {
    tap(px, py) { if (!on || !decor || Math.abs(px - decor[0]) > decor[2] * .5 || py > decor[1] + 4 || py < decor[1] - decor[2] * 1.1) return false; hopped = performance.now(); return true; },
    id, find, gifts, get on() { return !!on; }, load() { if (on) P.want('gala', 'gala.webp'); },
    hill(x, crest, W, edge, k, now, hold) {
      if (!on) return; const from = edge + k * .05; if (id === 'christmas') { x.strokeStyle = '#fff'; x.lineCap = 'round'; x.lineWidth = k * .16; x.beginPath(); for (let q = -6; q <= W + 6; q += 6) x.lineTo(q, crest(q) - k * .03); x.stroke(); }
      const px = Math.max(from + k * .42, W * .5); if (crest(px) < k * .74) return; // sideways there is no room above the slope
      x.save(); x.translate(px, crest(px) + k * .05); if (!hold && id === 'newyear') x.rotate(Math.sin(now / 1100) * .05); item(x, on.item, k * (id === 'pinwheel' ? .8 : .74)); x.restore();
    },
    lights(x, crest, W, k, now, hold, low) { if (!on) return; const pts = [], r = Math.max(4.2, k * .075), end = low - r * 3.1; // never down over the letters
      for (let q = -4; q <= W + 8; q += 4) pts.push([q, Math.min(end, crest(q) + k * .2 + Math.sin(((q / (k * 1.5)) % 1 + 1) % 1 * Math.PI) * k * .16)]); wire(x, pts, r, now, hold); },
    creek(x, s, now) {
      if (!on) return; const { W, y, h, top, ih, fx, mh, gy, still: hold } = s, a = [-6, y + h * .04], b = [fx - h * .06, gy + h * .02 - mh * .97], pts = [], n = 60; if (id === 'halloween' && has('gala')) glow(x, W * .885, top + ih * .64, h * .3, .55 * (hold ? .8 : .75 + .25 * Math.sin(now / 190) * Math.sin(now / 83)), '255,160,60');
      for (let i = 0; i <= n; i++) { const u = i / n, sag = Math.sin((u * 3 % 1) * Math.PI) * h * .09; pts.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + sag]); } wire(x, pts, Math.max(3, h * .024), now, hold);
      decor = [W * .9, top + ih * .715, h * .3]; const up = hold ? 0 : Math.abs(Math.sin(clamp((now - hopped) / 560) * TAU)) * h * .07; x.save(); x.translate(decor[0], decor[1] - up); if (!hold && id === 'newyear') x.rotate(Math.sin(now / 1100) * .06); item(x, on.item, h * .3); x.restore(); if (id === 'christmas') { x.save(); x.translate(fx + h * .02, gy - mh * .36); item(x, 'wreath', h * .17); x.restore(); }
      if (hold) return; if (id === 'valentine') for (let i = 0; i < 5; i++) { const u = ((now / 9000 + i * .23) % 1), px = W * (.36 + (i * .37) % .5) + Math.sin(u * 7 + i) * h * .05, py = y + h * (.75 - u * .65), r = h * .022 * (1 + i % 2 * .4); x.globalAlpha = .75 * Math.sin(u * Math.PI); x.fillStyle = on.lights[i % 2]; x.beginPath(); x.moveTo(px, py + r * 1.15); x.bezierCurveTo(px - r * 1.7, py - r * .1, px - r * .7, py - r * 1.1, px, py - r * .25); x.bezierCurveTo(px + r * .7, py - r * 1.1, px + r * 1.7, py - r * .1, px, py + r * 1.15); x.fill(); x.globalAlpha = 1; }
    },
    burst(x, s, now) {
      const { W, y, h, still: hold, ended } = s; if (!on || !on.spark || hold || !ended || !ended.win) return;
      for (let i = 0; i < 5; i++) { const u = (now - ended.at - 1250 - i * 300) / 1250; if (u < 0 || u > 1) continue; const cx = W * [.3, .62, .46, .16, .78][i], cy = y + h * [-.12, -.3, .1, .06, .02][i], r = h * (.46 + i % 2 * .1) * (1 - (1 - u) ** 3), c = on.spark[i % on.spark.length], fade = Math.min(1, (1 - u) * 1.7); glow(x, cx, cy, h * .3 * (1 - u), (1 - u) * .8, c);
        for (let j = 0; j < 20; j++) { const t = j / 20 * TAU + i, q = r * (j % 2 ? 1 : .62), px = cx + Math.cos(t) * q, py = cy + Math.sin(t) * q + u * u * h * .12; glow(x, px, py, h * .07 * (1 - u * .4), fade * .8, c); x.globalAlpha = fade; x.fillStyle = `rgb(${c})`; x.beginPath(); x.arc(px, py, Math.max(1, h * .014 * (1 - u * .4)), 0, TAU); x.fill(); } } x.globalAlpha = 1;
    }
  };
})();
