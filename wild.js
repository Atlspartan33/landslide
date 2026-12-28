/* What the big events and the later places look like on the board: the tide, the swinging lamp, lightning, runaway logs, snow squalls, a hole in the dam, the boulder.
   rules.js decides when they happen; board.js calls this. v is the board's own view of things: { g, S, ox, oy, W, H, X, Y, calm, chip, sfx, burst, speak, jolt, top, y } */
window.Wild = function () {
  'use strict';
  const P = Paint, { TAU, clamp, ease, NAVY } = P, NEXT = [2, 3, 2, 1]; let sea = 0, beam = 2, bolts = [], flash = 0, sweep = null, haul = null, hole = 0, seen = 0, hits = [];
  const soon = (g, s) => { const n = Math.max(1, Math.ceil(s / (g.L.turn ? 5 : 1))); return g.L.turn ? n + (n === 1 ? ' word' : ' words') : n + ' sec'; }, on = g => g.words.length > 0 && !g.over;
  const strike = (v, px, py) => { let a = clamp(px + (Math.random() - .5) * v.S * 2, 20, v.W - 20), pts = [[a, -10]]; for (let i = 1; i < 7; i++) pts.push([a + (px - a) * i / 7 + (Math.random() - .5) * v.S * .5, -10 + (py + 10) * i / 7]); pts.push([px, py]); bolts.push({ t: 0, pts }); flash = 1; };
  let puff = null; const cloud = () => {
    if (puff) return puff; puff = document.createElement('canvas'); puff.width = 320; puff.height = 150; const z = puff.getContext('2d'), B = [[50, 98, 32], [94, 72, 44], [150, 56, 50], [210, 66, 45], [262, 94, 36], [120, 100, 40], [190, 102, 42]], g = z.createLinearGradient(0, 10, 0, 142); g.addColorStop(0, '#7E89AD'); g.addColorStop(.5, '#58638A'); g.addColorStop(1, '#3B4464'); z.fillStyle = g; z.beginPath(); for (const [a, b, c] of B) { z.moveTo(a + c, b); z.arc(a, b, c, 0, TAU); } z.rect(50, 96, 212, 36); z.fill();
    z.globalCompositeOperation = 'source-atop'; for (const [a, b, c] of B.slice(0, 5)) { const h = z.createRadialGradient(a - c * .2, b - c * .5, 0, a - c * .1, b - c * .3, c * .95); h.addColorStop(0, 'rgba(178,190,222,.6)'); h.addColorStop(1, 'rgba(178,190,222,0)'); z.fillStyle = h; z.fillRect(a - c, b - c, c * 2, c * 2); } return puff;
  };
  const line = (x, pts, c, w) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); for (const [a, b] of pts) x.lineTo(a, b); x.stroke(); };

  return {
    reset(g) { sea = g.sea; beam = g.lamp; bolts = []; hits = []; flash = 0; sweep = haul = null; hole = g.hole > 0 ? 1 : 0; seen = 0; },
    get busy() { return bolts.length || hits.length || flash > 0 || !!sweep || !!haul; },
    event(e, v) {
      const { g, S, X, Y, sfx, burst, speak, jolt, calm } = v, at = e.c === undefined ? null : [X(e.c), Y(e.c)];
      if (e.type === 'crumble') { sfx.crack(); burst(...at, '#C9743A', 14); } if (e.type === 'creep') { sfx.leaf(); burst(...at, '#6DB35A', 7); }
      if (e.type === 'bolt') { if (!calm) strike(v, ...at); sfx.thunder(.6); jolt(.3); burst(...at, '#FFF3A0', 12); }
      if (e.type === 'jam') { sfx.log(1); sfx.rumble(.5); seen = performance.now(); }
      if (e.type === 'crash') { sfx.thud(); sfx.rumble(.6); jolt(.8); if (e.n) speak('Ouch, my dam!', 1800); }
      if (e.type === 'gust') { if (!calm) sweep = { t: 0, r: e.r }; sfx.wind(); if (e.on.length) setTimeout(sfx.freeze, 260); }
      if (e.type === 'burst') { sfx.thud(); sfx.splash(); jolt(.5); speak("It's leaking!", 1800); } if (e.type === 'patched') speak('Got it!', 1500);
      if (e.type === 'boulder') { sfx.rumble(.6); speak('Look out!', 1600); } if (e.type === 'late') { sfx.rumble(.7); jolt(.35); speak('Almost there!', 1800); } if (e.type === 'roll') { sfx.thud(); jolt(.35); }
      if (e.type === 'smash') { sfx.thud(); sfx.crack(); jolt(1); if (v.chip) burst(v.chip.edge, v.chip.gy, '#B98363', 20); if (e.n) speak('Ouch, my dam!', 1800); }
      if (e.type === 'tide') { sfx.wave(); if (e.up) speak('High tide!', 1500); } if (e.type === 'lamp') sfx.creak(); if (e.type === 'act') { jolt(.8); sfx.rumble(.8); }
    },
    word(o, v) {
      const { g, S, sfx, burst, speak, chip, calm } = v, p = o.path;
      if (o.zap) { sfx.thunder(1); v.jolt(.7); p.forEach(c => { if (o.old[c].charged) { if (!calm) strike(v, v.X(c), v.Y(c)); hits.push({ t: 0, q: v.g.col(c) }); burst(v.X(c), v.Y(c), '#FFE95C', 18, 1.6); } }); speak('Zap!'); }
      if (o.caught) { sfx.gold(); if (chip && !calm) haul = { t: 0, x: this.at || v.W * .8 }; speak('Caught it! +6', 1700); } if (o.plug) { sfx.thud(); sfx.gold(); speak('Plugged!'); }
      if (o.hit) { sfx.crack(); v.jolt(.4); if (o.smash) { sfx.gold(); speak('Smashed it! +10', 2000); } else speak(o.hit === 1 ? 'Two more!' : 'One more!'); } if (o.cut.length) { sfx.leaf(); for (const c of o.cut) burst(v.X(c), v.Y(c), '#6DB35A', 9); }
    },
    step(dt, g, calm) { const e = r => calm ? 1 : 1 - Math.exp(-dt * r); sea += (g.sea - sea) * e(3); beam += (g.lamp - beam) * e(3.2); hole += ((g.hole > 0 ? 1 : 0) - hole) * e(6); flash = Math.max(0, flash - dt * 3.4); bolts = bolts.filter(b => (b.t += dt * 2.6) < 1); hits = hits.filter(b => (b.t += dt * 1.5) < 1); if (sweep && (sweep.t += dt * 1.3) >= 1) sweep = null; if (haul && (haul.t += dt * 2) >= 1) haul = null; },

    creek(x, v, now) {
      const { g, S, W, chip, y, H, calm } = v; if (!chip) return; const h = H - y, t = calm ? 0 : now / 1000;
      if (hole > .02 && !g.over) {
        const hx = Math.max(S * .4, chip.edge * .52), hy = chip.gy - chip.dh * .46, r = S * .15 * hole; x.lineCap = 'round';
        for (let i = 0; i < 5; i++) { const a = (i - 2) * .16, far = S * (.5 + .1 * Math.sin(t * 9 + i * 2)) * hole; x.strokeStyle = i % 2 ? '#fff' : '#BFE6F2'; x.lineWidth = S * (.075 - Math.abs(i - 2) * .012); x.beginPath(); x.moveTo(hx, hy); x.quadraticCurveTo(hx + a * S + S * .1, hy + far * .2, hx + a * S * 2 + S * .16, chip.gy + h * .06); x.stroke(); }
        x.fillStyle = '#1D2C3A'; x.beginPath(); x.ellipse(hx, hy, r, r * .85, 0, 0, TAU); x.fill(); x.strokeStyle = '#3A2114'; x.lineWidth = 2.5; x.stroke(); x.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 6; i++) { const u = (t * 1.4 + i / 6) % 1; x.beginPath(); x.arc(hx + S * (.16 + (i - 3) * .09) + u * S * .05, chip.gy + h * .06 - Math.sin(u * Math.PI) * S * .14, 1.5 + u * 1.5, 0, TAU); x.fill(); }
        if (g.hole > 0) { const fs = Math.max(14, S * .19), half = fs * 4.6, right = chip.px + h * .4 + half; P.label(x, g.long + ' letters plug it', right + half < W - 6 ? right : clamp(chip.edge * .4, half, W - half), y + Math.max(16, S * .24), W, '#FFE3B0', NAVY, fs); }
      }
      if (g.loose > 0 && !g.over) {
        const u = 1 - g.loose / 8, from = W + S * .5, to = chip.px + h * .42, px = from + (to - from) * Math.min(1, u * .82 + .18), py = chip.gy + h * .02 + Math.sin(t * 5) * 2, near = g.loose < 3; this.at = px; x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 2.4; x.lineCap = 'round'; for (let i = 0; i < 3; i++) { x.beginPath(); x.ellipse(px + S * (.5 + i * .16), py + S * .06, S * .1, S * .05, 0, -.4 * Math.PI, .4 * Math.PI); x.stroke(); }
        P.log(x, px, py, S * 1.05, S * .36, -.07 + Math.sin(t * 4) * .05); P.label(x, 'Any word! ' + Math.ceil(g.loose), clamp(px, 62, W - 62), Math.max(y + 14, py - S * .5), W, near ? '#FFB09E' : '#FFE3B0', NAVY, Math.max(15, S * .2));
      }
      if (haul) { const u = ease(haul.t), px = haul.x + (chip.edge - haul.x) * u; P.log(x, px, chip.gy - Math.sin(u * Math.PI) * h * .5 - u * chip.dh * .4, S * (1.05 - u * .4), S * .34, u * 5); }
    },
    tide(x, v, now) {
      const { g, S, ox, oy, W, calm } = v, L = g.L; if (!L.tide && sea < .02) return; const floor = oy + g.rows * S + 2, l = ox < 14 ? 0 : ox - 5, r = ox < 14 ? W : ox + 5 * S + 5, t = calm ? 0 : now / 1000, wave = (q, a) => Math.sin(q / 26 + t * 1.7 + a) * S * .035 + Math.sin(q / 11 - t * 1.1) * S * .012;
      if (sea > .02) {
        const top = floor - sea * S; x.save(); x.beginPath(); x.rect(l, 0, r - l, floor); x.clip(); const gr = x.createLinearGradient(0, top, 0, floor); gr.addColorStop(0, 'rgba(120,200,212,.72)'); gr.addColorStop(1, 'rgba(34,104,136,.82)'); x.fillStyle = gr; x.beginPath(); x.moveTo(l, floor); for (let q = l; q <= r + 6; q += 6) x.lineTo(q, top + wave(q, 0)); x.lineTo(r, floor); x.fill();
        x.strokeStyle = '#fff'; x.lineWidth = Math.max(2.5, S * .05); x.lineCap = x.lineJoin = 'round'; x.beginPath(); for (let q = l; q <= r + 6; q += 6) x.lineTo(q, top + wave(q, 0)); x.stroke(); x.globalAlpha = .4; x.lineWidth = 2; for (let i = 0; i < 6; i++) { const px = l + (r - l) * ((i * .37 + t * .02) % 1), py = top + S * sea * (.2 + (i * .29) % .7); x.beginPath(); x.moveTo(px, py); x.lineTo(px + S * .3, py); x.stroke(); } x.restore();
      }
    },
    signs(x, v) {
      const { g, S, ox, oy, W } = v, L = g.L, floor = oy + g.rows * S + 2, l = ox < 14 ? 0 : ox - 5, r = ox < 14 ? W : ox + 5 * S + 5;
      if (!L.tide || !on(g)) return; const fs = Math.max(14, S * .19);
      if (g.sea) P.label(x, 'Tide goes out in ' + soon(g, g.tideIn), ox + 2.5 * S, floor - Math.max(S * .35, sea * S * .5), W, '#E4F5F8', NAVY, fs);
      else if (g.tideIn < (L.turn ? 11 : 4) && g.tideTo()) { const n = g.tideTo(), py = floor - n * S; x.setLineDash([S * .16, S * .12]); x.lineCap = 'butt'; for (const [c, w] of [[NAVY, 6], ['#BFE9F2', 3.5]]) line(x, [[Math.max(l, 4), py], [Math.min(r, W - 4), py]], c, w); x.setLineDash([]); P.label(x, 'Tide comes in: ' + soon(g, g.tideIn), ox + 2.5 * S, py, W, '#BFE9F2', NAVY, fs); }
    },
    over(x, v, now) {
      const { g, S, ox, oy, W, calm, top } = v, L = g.L, t = calm ? 0 : now / 1000, floor = oy + g.rows * S + 2; x.lineCap = x.lineJoin = 'round';
      if (L.lamp && !g.over) {
        const cx = ox + (beam + .5) * S, gr = x.createLinearGradient(cx - 2 * S, 0, cx + 2 * S, 0), d = 'rgba(13,16,38,.66)'; gr.addColorStop(0, d); gr.addColorStop(.09, d); gr.addColorStop(.135, 'rgba(255,214,130,.0)'); gr.addColorStop(.5, 'rgba(255,214,130,.1)'); gr.addColorStop(.865, 'rgba(255,214,130,.0)'); gr.addColorStop(.91, d); gr.addColorStop(1, d); x.fillStyle = gr; x.fillRect(-9, top, W + 18, floor - top);
        const ly = Math.max(26, top + 26, oy - S * .38), z = Math.max(13, S * .2), glow = x.createRadialGradient(cx, ly, 0, cx, ly, S); glow.addColorStop(0, 'rgba(255,222,140,.75)'); glow.addColorStop(1, 'rgba(255,200,100,0)'); x.fillStyle = glow; x.beginPath(); x.arc(cx, ly, S, 0, TAU); x.fill(); line(x, [[ox + 2.5 * S, top - 8], [cx, ly - z]], '#2A1B12', 3.5);
        x.fillStyle = '#FFE08A'; x.strokeStyle = '#2A1B12'; x.lineWidth = 3; P.round(x, cx - z * .62, ly - z * .7, z * 1.24, z * 1.5, z * .35); x.fill(); x.stroke(); x.fillStyle = '#2A1B12'; P.round(x, cx - z * .75, ly - z * .95, z * 1.5, z * .34, 3); x.fill(); P.round(x, cx - z * .75, ly + z * .7, z * 1.5, z * .3, 3); x.fill();
        if (on(g) && g.lampIn < 3) { const to = NEXT[(g.swing + 1) % 4] - g.lamp; if (to) { const ax = cx + to * S * (.62 + (calm ? 0 : Math.sin(now / 160) * .05)), k = z * .75; x.fillStyle = '#FFE3B0'; x.strokeStyle = NAVY; x.lineWidth = 4; x.beginPath(); x.moveTo(ax + to * k, ly); x.lineTo(ax - to * k * .5, ly - k); x.lineTo(ax - to * k * .5, ly + k); x.closePath(); x.stroke(); x.fill(); } }
      }
      if (L.gust && on(g)) {
        const r = g.gustRow, y0 = oy + r * S; if (g.gustIn < (L.turn ? 6 : 3.2) && !(g.frozen > 0)) { x.setLineDash([S * .16, S * .12]); x.lineCap = 'butt'; for (const [c, w] of [[NAVY, 6], ['#fff', 3]]) { x.strokeStyle = c; x.lineWidth = w; P.round(x, ox + 3, y0 + 3, 5 * S - 6, S - 6, S * .2); x.stroke(); } x.setLineDash([]); P.label(x, 'Snow: ' + soon(g, g.gustIn), ox + 2.5 * S, y0, W, '#EAF6FC', NAVY, Math.max(14, S * .19)); }
      }
      if (sweep) { const u = ease(sweep.t), y0 = oy + (sweep.r + .5) * S, head = -W * .3 + W * 1.7 * u; x.strokeStyle = '#fff'; for (let i = 0; i < 9; i++) { const py = y0 + (i - 4) * S * .12, len = S * (1 + (i * .7) % 1.3), px = head - (i * .53 % 1) * S * 1.6; x.globalAlpha = .75 * Math.sin(u * Math.PI); x.lineWidth = 2 + i % 3 * 1.6; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px - len * .5, py - S * .09, px - len, py + S * .03); x.stroke(); } x.globalAlpha = 1; }
      if (L.storm) { for (let i = 0; i < 4; i++) { const px = ((i * .29 + t * .006) % 1.2 - .1) * W, py = top + 8 + (i % 2) * 9, z = S * (.5 + (i % 3) * .1); const im = cloud(); x.globalAlpha = .96; x.drawImage(im, px - z * 1.9, py - z * 1.1, z * 3.8, z * 1.78); } x.globalAlpha = 1; }
      for (const b of hits) { const l = Math.max(0, b.q - 1), r = Math.min(4, b.q + 1); const end = v.oy + v.S * (3 - b.t), gr = x.createLinearGradient(0, 0, 0, end); gr.addColorStop(0, 'rgba(255,233,92,.15)'); gr.addColorStop(.55, 'rgba(255,240,150,.62)'); gr.addColorStop(1, 'rgba(255,233,92,0)'); x.globalAlpha = 1 - b.t; x.fillStyle = gr; x.fillRect(v.ox + l * v.S, 0, (r - l + 1) * v.S, end); x.globalAlpha = 1; } // the columns it reached
      for (const b of bolts) { x.globalAlpha = 1 - b.t; line(x, b.pts, '#FFE95C', S * .16); line(x, b.pts, '#fff', S * .06); x.globalAlpha = 1; } if (flash > 0) { x.fillStyle = `rgba(255,252,230,${flash * .2})`; x.fillRect(-9, -9, W + 18, v.H + 18); }
    }
  };
};
