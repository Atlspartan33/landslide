/* Chip's hats, glasses and patterned scarves: what there is, how each one is earned, and where it sits on him in every pose.
   He always keeps his pencil and his face. Plus adds a few; the rest are earned by playing, and nothing here changes how the game plays. */
window.Wardrobe = (() => {
  'use strict';
  const HATS = [
    { id: 'straw', name: 'Straw hat', how: 'Finish level 5', need: s => [s.level, 5], w: 1.62, y: .07 },
    { id: 'hard', name: 'Hard hat', how: 'Finish level 10', need: s => [s.level, 10], w: 1.2, y: .1 },
    { id: 'daisy', name: 'Flower crown', how: 'Rescue 10 ducklings', need: s => [s.ducks, 10], w: 1.16, y: .13 },
    { id: 'acorn', name: 'Acorn cap', how: 'Play the daily 3 days in a row', need: s => [s.days, 3], w: 1.12, y: .08 },
    { id: 'leaf', name: 'Leaf crown', how: 'Finish Golden Woods', need: s => [s.level, 20], w: 1.18, y: .13 },
    { id: 'rain', name: 'Rain hat', how: 'Freeze the mud 25 times', need: s => [s.freezes, 25], w: 1.36, y: .1 },
    { id: 'beanie', name: 'Winter hat', how: 'Finish First Snow', need: s => [s.level, 30], w: 1.14, y: .12 },
    { id: 'lamp', name: 'Headlamp', how: 'Finish 3 dams in one Long Night', need: s => [s.night, 3], w: 1.24, y: .1 },
    { id: 'lily', name: 'Lily pad', how: 'Finish Lily Pond', need: s => [s.level, 50], w: 1.02, y: -.12 },
    { id: 'ranger', name: 'Ranger hat', how: 'Finish High Country', need: s => [s.level, 60], w: 1.6, y: .07 },
    { id: 'crown', name: 'Crown', plus: 1, w: .86, y: 0 },
    { id: 'captain', name: "Captain's cap", plus: 1, w: 1.24, y: .1 },
    { id: 'witch', name: 'Witch hat', holiday: 'halloween', how: 'Play in Halloween week', w: 1.56, y: .08 },
    { id: 'santa', name: 'Santa hat', one: 'a Santa hat', holiday: 'christmas', how: 'Play in December', w: 1.22, y: .1 },
    { id: 'party', name: 'Party hat', holiday: 'newyear', how: "Play around New Year's", w: .52, y: -.08 },
    { id: 'stars', name: 'Star hat', holiday: 'july', how: 'Play in the week of July 4', w: 1.12, y: .02 }
  ];
  const SPECS = [{ id: 'round', name: 'Reading glasses', how: 'Spell 200 words', need: s => [s.words, 200] }, { id: 'shades', name: 'Sunglasses', how: 'Play the daily 7 days in a row', need: s => [s.days, 7] }];
  const HEAD = {
    'chip-go': { x: 196, y: 31, w: 104, a: -5, eyes: [[203, 53, 17, 18], [251, 50, 9, 16]], pencil: [111, 66, 173, 5] },
    'chip-haul': { x: 126, y: 31, w: 106, a: -13, eyes: [[122, 54, 17, 18], [176, 39, 9, 14]], pencil: [58, 84, 94, 18] },
    'chip-gnaw': { x: 166, y: 31, w: 104, a: -8, eyes: [[169, 53, 17, 18], [223, 46, 9, 15]], pencil: [94, 68, 145, 9] },
    'chip-slap': { x: 224, y: 114, w: 98, a: 3, eyes: [[232, 139, 18, 17], [277, 137, 8, 16]], pencil: [148, 131, 210, 88] },
    'chip-think': { x: 159, y: 33, w: 114, a: -5, eyes: [[143, 59, 18, 19], [206, 55, 13, 18]], pencil: [80, 82, 121, 11] },
    'chip-duck': { bare: 1, eyes: [[145, 113, 17, 18], [200, 99, 10, 14]] },
    'chip-glad': { x: 158, y: 32, w: 114, a: -5, eyes: [[143, 55, 18, 19], [204, 52, 13, 18]], pencil: [83, 78, 121, 9] },
    'chip-cup': { x: 95, y: 30, w: 118, a: 0, eyes: [[60, 57, 18, 19], [128, 54, 18, 19]], pencil: [2, 82, 57, 16] },
    'chip-cold': { x: 119, y: 33, w: 116, a: -2, eyes: [[87, 67, 18, 18], [152, 61, 18, 18]], pencil: [40, 78, 84, 18] },
    'chip-sad': { x: 87, y: 32, w: 118, a: 0, eyes: [[53, 61, 19, 19], [121, 58, 19, 19]], pencil: [-6, 80, 46, 18] },
    'chip-nap': { x: 97, y: 28, w: 114, a: -11, eyes: [[98, 64, 18, 17], [158, 44, 13, 16]], pencil: [15, 88, 60, 23] },
    'chip-map': { x: 170, y: 38, w: 110, a: 3, eyes: [[158, 80, 17, 18], [221, 82, 12, 17]], pencil: [87, 71, 141, 6] },
    chip: { x: 236, y: 122, w: 318, a: -4, eyes: [[200, 172, 52, 50], [372, 172, 34, 48]], pencil: [18, 196, 166, 46] }
  };
  const box = id => window.ATLAS && ATLAS.hats[id], hat = id => HATS.find(h => h.id === id), spec = id => SPECS.find(h => h.id === id);
  function rise(name, id) { const h = HEAD[name], q = hat(id), b = box(id); if (!h || h.bare || !q || !b) return 0; const w = h.w * q.w, tall = w * b[3] / b[2]; return Math.max(0, Math.ceil(tall + w * .1 - h.y - h.w * q.y)); }
  function put(x, name, im, id, specs, still) {
    const h = HEAD[name], q = hat(id), b = box(id); if (!h) return; if (specs) lenses(x, h, specs);
    if (q && b && !h.bare && Paint.has('hats')) { const w = h.w * q.w, tall = w * b[3] / b[2]; x.save(); x.translate(h.x, h.y); x.rotate(h.a * Math.PI / 180); x.drawImage(Paint.pics.hats, b[0], b[1], b[2], b[3], -w / 2, h.w * q.y - tall, w, tall); x.restore(); if (still) pencil(x, h, still); }
  }
  function pencil(x, h, again) { const [ax, ay, bx, by] = h.pencil, r = h.w * .085, a = Math.atan2(by - ay, bx - ax), c = Math.cos(a), s = Math.sin(a); x.save(); x.beginPath(); for (const [u, v] of [[0, 0], [.16, 1], [1, 1], [1.06, .5], [1.06, -.5], [1, -1], [.16, -1]]) x.lineTo(ax + (bx - ax) * u - s * r * v, ay + (by - ay) * u + c * r * v); x.closePath(); x.clip(); again(); x.restore(); }
  function lenses(x, h, kind) {
    const [a, b] = h.eyes, k = h.w ? h.w / 114 : 1, dark = kind === 'shades', rim = dark ? '#1C2733' : '#7A4A1E', edge = dark ? '#0E151C' : '#3A2110', arm = a[0] - a[2]; x.save(); x.lineCap = 'round';
    const both = (w, c) => { x.lineWidth = w * k; x.strokeStyle = c; x.beginPath(); for (const e of [a, b]) { x.moveTo(e[0] + e[2], e[1]); x.ellipse(e[0], e[1], e[2], e[3], 0, 0, Math.PI * 2); } x.moveTo(a[0] + a[2] * .86, a[1] - a[3] * .5); x.quadraticCurveTo((a[0] + a[2] + b[0] - b[2]) / 2, Math.min(a[1], b[1]) - a[3] * .78, b[0] - b[2] * .86, b[1] - b[3] * .5); x.moveTo(arm, a[1] - a[3] * .2); x.lineTo(arm - a[2] * .95, a[1] - a[3] * .42 + (h.a ? -h.a * .25 * k : 0)); x.stroke(); };
    for (const e of [a, b]) { x.beginPath(); x.ellipse(e[0], e[1], e[2], e[3], 0, 0, Math.PI * 2); if (dark) { const g = x.createLinearGradient(0, e[1] - e[3], 0, e[1] + e[3]); g.addColorStop(0, '#182430'); g.addColorStop(1, '#46627A'); x.fillStyle = g; } else x.fillStyle = 'rgba(226,242,250,.2)'; x.fill(); }
    both(7.5, edge); both(4, rim); x.strokeStyle = dark ? 'rgba(255,255,255,.6)' : 'rgba(255,255,255,.8)'; x.lineWidth = 2.6 * k; for (const e of [a, b]) { x.beginPath(); x.moveTo(e[0] - e[2] * .5, e[1] - e[3] * .1); x.lineTo(e[0] - e[2] * .1, e[1] - e[3] * .55); x.stroke(); } x.restore();
  }
  function weave(z, kind, w, h, k, c) {
    z.strokeStyle = z.fillStyle = c; if (kind === 'stripes') { z.lineWidth = 9 * k; for (let q = -h; q < w; q += 23 * k) { z.beginPath(); z.moveTo(q, h); z.lineTo(q + h * .55, 0); z.stroke(); } }
    if (kind === 'dots') { let r = 0; for (let v = 0; v < h; v += 14 * k, r++) for (let q = r % 2 * 9 * k; q < w; q += 18 * k) { z.beginPath(); z.arc(q, v, 4 * k, 0, Math.PI * 2); z.fill(); } }
    if (kind === 'plaid') { z.globalAlpha = .75; for (let q = 0; q < w + h; q += 30 * k) { z.lineWidth = 10 * k; z.beginPath(); z.moveTo(q, 0); z.lineTo(q - h * .22, h); z.stroke(); } for (let v = 0; v < h; v += 30 * k) z.fillRect(0, v, w, 9 * k); z.globalAlpha = 1; }
  }
  return { HATS, SPECS, HEAD, box, hat, spec, rise, put, lenses, weave };
})();
