/* Who else is at the creek: one small animal at a time, a fish that jumps now and then, and what grows on the dam. They never cover a letter, a number or Chip, and hold still with Moving letters off. */
window.Guests = function () {
  'use strict';
  const P = Paint, { pics, has, clamp, ease, TAU } = P, IDS = PLACES.map(p => p.id);
  const WHO = { summer: [['heron', 'bank'], ['otter', 'swim'], ['turtle', 'bank']], autumn: [['squirrel', 'bank'], ['owl', 'bank'], ['hedgehog', 'bank']], winter: [['fox', 'bank'], ['owl', 'bank'], ['otter', 'swim']], spring: [['rabbit', 'bank'], ['turtle', 'bank'], ['otter', 'swim']], pond: [['frog', 'bank'], ['heron', 'bank'], ['turtle', 'bank']],
    peaks: [['goat', 'bank'], ['squirrel', 'bank'], ['owl', 'bank']], canyon: [['tortoise', 'bank'], ['owl', 'bank'], ['rabbit', 'bank']], shore: [['crab', 'bank'], ['seal', 'swim'], ['turtle', 'bank']], cave: [['bat', 'fly'], ['frog', 'bank'], ['bat', 'fly']], jungle: [['toucan', 'bank'], ['frog', 'bank'], ['otter', 'swim']] };
  const SIZE = { heron: .36, goat: .3, fox: .27, rabbit: .25, squirrel: .25, crab: .17, frog: .18, turtle: .2, tortoise: .2, hedgehog: .18, owl: .26, toucan: .28, otter: .2, seal: .24, bat: .17 }, FEET = { peaks: .632, winter: .7, canyon: .672 };
  let guest = null, turn = 0, wait = 0, fish = null, nextFish = 0, grown = [], place = -1;
  const spot = () => Season.on ? .8 : .875; // on a holiday the decoration has their usual place
  const piece = (sheet, id) => (window.ATLAS && ATLAS[sheet] || {})[id];
  function draw(x, sheet, id, h) { const b = piece(sheet, id), im = pics[sheet]; if (!b || !has(sheet)) return 0; const w = h * b[2] / b[3]; x.drawImage(im, b[0], b[1], b[2], b[3], -w / 2, -h, w, h); return w; }
  const ripple = (x, px, py, r, a) => { x.strokeStyle = `rgba(255,255,255,${a})`; x.lineWidth = 1.5; x.beginPath(); x.ellipse(px, py, r, r * .2, 0, 0, TAU); x.stroke(); };
  return {
    WHO, piece, draw, load() { for (const s of ['wild', 'trim']) P.want(s, s + '.webp'); },
    reset(k, now) { place = k; guest = null; fish = null; wait = now + 6000; nextFish = now + 9000; turn = now | 0; grown = []; },
    cheer(now) { if (guest) guest.hop = now; },
    tap(px, py, now) { if (!guest || !guest.on || Math.hypot(px - guest.on[0], py - guest.on[1]) > guest.on[2]) return false; guest.hop = now; return true; },
    get who() { return guest && guest.id; }, call(i, now) { const w = WHO[IDS[place]]; guest = { id: w[i % w.length][0], how: w[i % w.length][1], at: now - 1200, life: 15000, hop: 0 }; },
    behind(x, s, now) {
      if (!has('wild')) return; const { W, y, h, top, ih, water, f, still } = s, id = IDS[place];
      if (still) { const b = WHO[id].find(w => w[1] === 'bank'); if (b && f < .55) { x.save(); x.translate(W * spot(), top + ih * (FEET[id] || .68)); draw(x, 'wild', b[0], h * SIZE[b[0]]); x.restore(); } return; }
      if (!guest && now > wait) { const list = WHO[id], w = list[turn++ % list.length]; if (f < (w[1] === 'swim' ? .38 : .5) || w[1] === 'fly') guest = { id: w[0], how: w[1], at: now, life: w[1] === 'fly' ? 5200 : 14000, hop: 0 }; else wait = now + 1500; }
      if (!guest) return; const t = now - guest.at, z = h * SIZE[guest.id], hop = Math.abs(Math.sin(clamp((now - guest.hop) / 620) * TAU)) * z * .3, out = guest.life - t; if (out <= 0 || f > (guest.how === 'swim' ? .46 : .62) && guest.how !== 'fly' && t > 900 && out > 900) { if (out > 900) guest.life = t + 900; else { guest = null; wait = now + 7000; } return; }
      const come = ease(clamp(t / 900)), go = ease(clamp(out / 900)), here = Math.min(come, go), breath = 1 + Math.sin(now / 520) * .014; x.save();
      if (guest.how === 'bank') { const px = W * spot() + (1 - here) * W * .2; guest.on = [px, top + ih * (FEET[id] || .68) - z * .5, Math.max(26, z * .7)]; const walking = here < 1, step = walking ? Math.abs(Math.sin(t / 95)) * z * .1 : 0; x.translate(px, top + ih * (FEET[id] || .68) - step - hop); if (out < 900) x.scale(-1, 1); x.scale(1 / breath, breath); draw(x, 'wild', guest.id, z); }
      else if (guest.how === 'swim') { const px = W * .73 - t / 1000 * W * .008, py = water + (y + h * .86 - water) * .3, bob = Math.sin(now / 640) * z * .04; guest.on = [px, py - z * .4, Math.max(26, z * .7)]; ripple(x, px, py, z * (.72 + .05 * Math.sin(now / 500)) * here, .55 * here); x.beginPath(); x.rect(px - z * 2, py - z * 2, z * 4, z * 2 + z * .04); x.clip(); x.translate(px, py + z * (1.05 - here) + bob - hop); x.rotate(Math.sin(now / 900) * .035); draw(x, 'wild', guest.id, z); }
      else if (guest.how === 'fly') { const u = clamp(t / guest.life), px = W * (1.1 - u * 1.25), py = y + h * (.2 + .1 * Math.sin(u * 9)) - hop; guest.on = [px, py, Math.max(26, z)]; x.translate(px, py); x.rotate(Math.sin(u * 14) * .12); x.scale(1, .72 + .28 * Math.sin(now / 62)); draw(x, 'wild', guest.id, z); }
      x.restore();
    },
    jump(x, s, now) {
      if (s.still || !has('wild') || s.ended) return; const { W, h, gy, f } = s; if (!fish && now > nextFish) { nextFish = now + 9000 + (turn * 2311 + now) % 7000; if (f < .6) fish = { at: now, px: W * (f * .9 + .2 + (.62 - f * .75) * ((now | 0) % 97) / 97), wet: 0 }; }
      if (!fish) return; const u = (now - fish.at) / 950, z = h * .16, far = h * .42; if (u > 1.5) { fish = null; return; } const at = gy + h * .05, px = fish.px - far * Math.min(1, u);
      if (u < 1) { x.save(); x.beginPath(); x.rect(0, s.y, W, at - s.y); x.clip(); x.translate(px, at + z * .5 - Math.sin(u * Math.PI) * h * .4); x.rotate((.5 - u) * 1.7); x.translate(0, z / 2); draw(x, 'wild', 'fish', z); x.restore(); }
      for (const [from, qx] of [[0, fish.px], [.9, fish.px - far]]) { const r = u - from; if (r > 0 && r < .6) ripple(x, qx, at, z * (.3 + r * 1.6), .8 * (1 - r / .6)); }
    },
    trim(x, a, w, gy, dh, f, still) { if (!has('trim')) return; [.15, .37, .635, .87].forEach((at, i) => { if (f < at + .07) { grown[i] = 0; return; } const g = grown[i] = still ? 1 : Math.min(1, (grown[i] || 0) + .045), k = g < 1 ? Math.sin(g * Math.PI * .5) * (1 + Math.sin(g * Math.PI) * .22) : 1, id = IDS[place], b = piece('trim', id); if (!b) return; const wide = dh * (.5 + (i % 2) * .09), tall = wide * b[3] / b[2]; x.save(); x.translate(a + w * at, gy - dh * (id === 'winter' ? .69 : .76)); if (i % 2) x.scale(-1, 1); x.scale(k, k); draw(x, 'trim', id, tall); x.restore(); }); }
  };
};
