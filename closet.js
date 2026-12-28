/* Dress Chip: his hats, glasses and scarves on one page. Tapping something he hasn't earned yet lets him try it on, and says how to keep it.
   Saved: closet (what he has earned, for good), closetseen (what has been looked at), and hat, specs and scarf (what he has on). */
window.Closet = function (kit) {
  'use strict';
  const { $, el, save, plus, stats, sfx, show, at, drawPlus, lively, place } = kit;
  const P = Paint, W = Wardrobe, KINDS = [['hat', 'Hats', W.HATS, 'No hat'], ['specs', 'Glasses', W.SPECS, 'No glasses'], ['scarf', 'Scarves', P.SCARVES, '']], all = KINDS.flatMap(k => k[2].map(q => q.id)), wornNow = () => ({ hat: save.get('hat', '') || '', specs: save.get('specs', '') || '', scarf: save.get('scarf', 'coral') });
  const mine = () => save.get('closet', []), has = q => q.id === 'coral' || (q.plus ? plus.owned : mine().includes(q.id)), find = (kind, id) => KINDS.find(k => k[0] === kind)[2].find(q => q.id === id), fits = w => Object.fromEntries(Object.entries(w).map(([k, id]) => { const q = find(k, id); return [k, q && has(q) ? id : k === 'scarf' ? 'coral' : '']; }));
  let trying = null, raf = 0, hopAt = -1e9, sparks = [], pose = 0; const POSES = ['go', 'glad', 'think', 'haul', 'cup', 'nap'];
  function check(played) { const had = mine(), s = stats(), got = []; for (const [kind, , list] of KINDS) for (const q of list) { if (q.plus || q.id === 'coral' || had.includes(q.id)) continue; if (q.holiday ? played && Season.gifts.includes(q.holiday) : q.need && q.need(s)[0] >= q.need(s)[1]) got.push({ kind, ...q }); } if (got.length) save.set('closet', had.concat(got.map(q => q.id))); return got; }
  const fresh = () => mine().filter(id => all.includes(id) && !save.get('closetseen', []).includes(id)).length, count = () => [KINDS.reduce((n, k) => n + k[2].filter(has).length, 0), all.length];
  const wear = quick => P.wear(fits(wornNow()), quick);
  function gift(got) { const h = got.find(q => q.kind === 'hat'); if (!h || save.get('hat', null) !== null) return ''; save.set('hat', h.id); wear(); return h.id; }

  function icon(kind, q, cv) {
    const d = 2, w = 84, h = 62; cv.width = w * d; cv.height = h * d; const x = cv.getContext('2d'); x.scale(d, d); x.translate(w / 2, h / 2); x.lineCap = x.lineJoin = 'round';
    if (!q) { x.strokeStyle = '#6B879E'; x.lineWidth = 3; x.setLineDash([5, 6]); x.beginPath(); x.arc(0, 0, 22, 0, P.TAU); x.stroke(); return; }
    if (kind === 'hat') { const b = W.box(q.id), k = Math.min(76 / b[2], 58 / b[3]); if (P.has('hats')) x.drawImage(P.pics.hats, b[0], b[1], b[2], b[3], -b[2] * k / 2, -b[3] * k / 2, b[2] * k, b[3] * k); }
    if (kind === 'specs') { x.scale(.92, .92); W.lenses(x, { w: 114, a: 0, eyes: [[-20, 2, 18, 18], [20, 2, 18, 18]] }, q.id); }
    if (kind === 'scarf') { const shape = () => { x.beginPath(); x.moveTo(-33, -17); x.quadraticCurveTo(0, 3, 33, -17); x.quadraticCurveTo(40, -8, 34, 0); x.quadraticCurveTo(22, 9, 12, 10); x.lineTo(17, 27); x.lineTo(-1, 28); x.lineTo(-3, 11); x.quadraticCurveTo(-24, 9, -34, 0); x.quadraticCurveTo(-40, -8, -33, -17); x.closePath(); }; shape(); x.save(); x.clip(); x.fillStyle = q.c; x.fillRect(-w / 2, -h / 2, w, h); if (q.pat) { x.translate(-w / 2, -h / 2); W.weave(x, q.pat, w, h, .8, q.d); x.translate(w / 2, h / 2); } x.fillStyle = '#FFF3E0'; if (!q.pat) x.fillRect(-6, 17, 26, 4.5); x.fillStyle = 'rgba(255,255,255,.2)'; x.beginPath(); x.ellipse(-6, -8, 30, 5, .02, 0, P.TAU); x.fill(); x.restore(); shape(); x.strokeStyle = '#3A1712'; x.lineWidth = 2.4; x.stroke(); }
  }
  function mirror(now) {
    const c = $('mirror'), r = c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); if (!r.width) return; if (c.width !== Math.round(r.width * d) || c.height !== Math.round(r.height * d)) { c.width = Math.round(r.width * d); c.height = Math.round(r.height * d); }
    const x = c.getContext('2d'), w = r.width, h = r.height, pic = 'creek-' + PLACES[place()].id; x.setTransform(d, 0, 0, d, 0, 0); if (P.has(pic)) { const im = P.pics[pic], k = Math.max(w / im.naturalWidth, h / im.naturalHeight / .8), iw = im.naturalWidth * k, ih = im.naturalHeight * k; x.drawImage(im, (w - iw) / 2, h - ih, iw, ih); } else { x.fillStyle = '#CFE3E8'; x.fillRect(0, 0, w, h); }
    const name = 'chip-' + POSES[pose], im = P.dress(P.has(name) ? name : 'chip-go'); if (!im || !im.naturalWidth) return; const t = now - hopAt, hop = lively() && t < 460 ? Math.sin(t / 460 * Math.PI) : 0, room = h * .7, tall = room / (P.hat ? 1.33 : 1.12) * ({ nap: .84, cup: 1, haul: 1 }[POSES[pose]] || .97), gy = h * .915; x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 2; for (const k of [1, 1.4]) { x.beginPath(); x.ellipse(w / 2, gy, tall * .34 * k, tall * .06 * k, 0, 0, P.TAU); x.stroke(); }
    x.save(); x.translate(w / 2, gy + 3 - hop * h * .07); if (lively()) x.scale(1 - hop * .03, 1 + hop * .05 + Math.sin(now / 460) * .008); P.put(x, im, tall); x.restore();
    sparks = sparks.filter(q => (q.t += .022) < 1); for (const q of sparks) { x.globalAlpha = 1 - q.t; x.fillStyle = q.c; const z = 5 * (1 - q.t * .6), px = w / 2 + Math.cos(q.a) * q.r * ease(q.t), py = gy - tall * .8 + Math.sin(q.a) * q.r * ease(q.t); x.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, m = z * (i % 2 ? .38 : 1.25); x.lineTo(px + Math.cos(a) * m, py + Math.sin(a) * m); } x.fill(); } x.globalAlpha = 1;
  }
  const ease = P.ease, puff = () => { hopAt = performance.now(); if (lively()) sparks = Array.from({ length: 12 }, (_, i) => ({ t: 0, a: i / 12 * P.TAU + Math.random() * .4, r: 60 + Math.random() * 34, c: ['#FFD27A', '#fff', '#FFB08C'][i % 3] })); };
  function say(q, kind) { const n = $('closetnote'), b = $('closetplus'); b.hidden = !(q && q.plus && !has(q)); if (!q) { n.textContent = ''; n.hidden = true; return; } n.hidden = false; n.textContent = 'Trying on the ' + (q.one ? q.one.replace(/^an? /, '') : q.name.toLowerCase() + (kind === 'scarf' ? ' scarf' : '')) + '. ' + (q.plus ? 'It comes with Landslide Plus.' : 'To keep ' + (kind === 'specs' ? 'them' : 'it') + ': ' + q.how[0].toLowerCase() + q.how.slice(1) + '.'); }
  function pick(kind, q, id) {
    const w = wornNow(); if (!q || has(q)) { trying = null; save.set(kind, id); say(null); sfx.pick(3); } else { trying = { ...fits(w), [kind]: id }; say(q, kind); sfx.tap(); } P.wear(trying || fits(wornNow()), true).then(() => { puff(); draw(); const b = document.querySelector('#closet [data-id="' + kind + '-' + (id || 'none') + '"]'); if (b) { b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest' }); } });
  }
  function draw() {
    const now = trying || fits(wornNow()), seen = save.get('closetseen', []), [n, of] = count(), s = stats(); $('closetcount').textContent = n + ' of ' + of; $('racks').replaceChildren(...KINDS.flatMap(([kind, title, list, none]) => {
      const row = el('div', '', 'rack'), cell = (q, id) => {
        const b = document.createElement('button'), cv = document.createElement('canvas'), open = !q || has(q), on = now[kind] === id; b.type = 'button'; b.className = 'item' + (open ? '' : ' shut') + (trying && on && !open ? ' try' : ''); b.dataset.id = kind + '-' + (id || 'none'); icon(kind, q, cv); b.append(cv, el('b', q ? q.name : none));
        if (!open) { b.append(el('small', q.plus ? 'With Plus' : q.how)); if (q.need) { const [a, z] = q.need(s), bar = el('i', '', 'inch'), fill = el('i', ''); fill.style.width = Math.min(100, a / z * 100) + '%'; bar.append(fill); b.append(bar, el('small', Math.min(a, z) + ' of ' + z)); } } else if (on) b.append(el('em', 'On')); else if (q && mine().includes(id) && !seen.includes(id)) b.append(el('em', 'New', 'new'));
        b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', on); b.onclick = () => pick(kind, q, id); return b;
      }; row.setAttribute('role', 'radiogroup'); row.setAttribute('aria-label', title); row.append(...(none ? [cell(null, '')] : []), ...list.slice().sort((a, b) => has(b) - has(a)).map(q => cell(q, q.id))); return [el('h3', title), row];
    }));
  }
  let from = 'lodge';
  function open(back) {
    if (back) from = back; trying = null; say(null); const pics = [P.want('hats', 'hats.webp'), P.want('creek-' + PLACES[place()].id, 'creek-' + PLACES[place()].id + '.jpg')]; draw(); show('closet'); document.querySelector('#closet .scroll').scrollTop = 0; hopAt = performance.now(); Promise.all(pics).then(() => { if (at() === 'closet') { draw(); mirror(performance.now()); } }); wear(true);
    cancelAnimationFrame(raf); const loop = t => { if ($('closet').hidden) return; raf = requestAnimationFrame(loop); mirror(t); }; mirror(performance.now()); raf = requestAnimationFrame(loop);
  }
  function leave() { cancelAnimationFrame(raf); trying = null; save.set('closetseen', mine()); wear(); }
  $('mirror').onclick = () => { pose = (pose + 1) % POSES.length; puff(); sfx.pick(4); }; document.querySelector('#closet .top').addEventListener('click', e => { if (!e.target.closest('button')) $('mirror').onclick(); }); $('closetplus').onclick = () => { leave(); drawPlus('closet'); };
  return { check, fresh, count, wear, gift, open, leave, icon, find, has, get back() { return from; }, get trying() { return trying; }, all };
};
