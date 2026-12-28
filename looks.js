/* What makes each place look like itself, beyond its creek: the tint of its mud, the color of the frame around the board, what grows on the dam, and the light a level is played in.
   Nothing here touches the rules. */
window.Looks = (() => {
  'use strict';
  const LOOKS = {
    summer: { mud: null, frame: ['#1D3853', '#294C6C', '#7DA3C0'] },
    autumn: { mud: ['#A35A1E', .34], frame: ['#412A4E', '#5C3F6B', '#B99BC9'] },
    winter: { mud: ['#5B6272', .42], frame: ['#1B3B66', '#2A5086', '#8DB4DE'] },
    spring: { mud: ['#8C4A52', .36], frame: ['#1C4A3B', '#2C6350', '#86BFA6'] },
    pond: { mud: ['#56592C', .42], frame: ['#56294D', '#724067', '#D29BC2'] },
    peaks: { mud: ['#5A4E66', .36], frame: ['#12464D', '#215F67', '#83BEC4'] },
    canyon: { mud: ['#B0452A', .5], frame: ['#28396F', '#3B4F8C', '#A0B0E2'] },
    shore: { mud: ['#8E7A4A', .46], frame: ['#0F475C', '#1D6179', '#80BDD0'] },
    cave: { mud: ['#6A4A86', .44], frame: ['#163D60', '#25557E', '#86B4DA'] },
    jungle: { mud: ['#3F5A2C', .4], frame: ['#5A2A3E', '#783F55', '#DB9FB2'] }
  }, IDS = PLACES.map(p => p.id), look = k => LOOKS[IDS[k]] || LOOKS.summer;
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), mix = (a, b, t) => { a = rgb(a); b = rgb(b); return 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * t)) + ')'; };
  const shades = IDS.map((_, k) => { const m = look(k).mud, to = c => m ? mix(c, mix2(m[0]), m[1] * .55) : c; return { edge: to('#4A2C1A'), lip: to('#3A2114'), drop: to('#5A3820'), clod: to('#A8733F') }; });
  function mix2(c) { return '#' + rgb(c).map(v => Math.round(v * .55).toString(16).padStart(2, '0')).join(''); }
  function wash(y, k, w, h) { const m = look(k).mud; if (!m) return; y.save(); y.setTransform(1, 0, 0, 1, 0, 0); y.globalCompositeOperation = 'color'; y.globalAlpha = m[1]; y.fillStyle = m[0]; y.fillRect(0, 0, w, h); y.restore(); }
  function frame(page, k) { const [a, b, c] = look(k).frame; page.style.setProperty('--bg', a); page.style.setProperty('--panel', b); page.style.setProperty('--line', c); return a; }

  /* Light. from and to: how far into evening the creek is when the dam is empty and when it is done. tint: a color laid over the picture, from one strength to another.
     view: which of the place's two paintings. Neighboring levels never share both. */
  const LIGHT = {
    day: { from: 0, to: 1 },
    dawn: { from: .7, to: 0, tint: '#FFD6CC', a: [.55, 0] },
    gold: { from: .05, to: .5, tint: '#FFDB9A', a: [.3, .8] },
    night: { from: .5, to: 1, tint: '#6B7CC4', a: [.12, .62], stars: 1 },
    dim: { from: .4, to: 1 } // a cave has no sun and no moon
  }, TEN = [['day', 0], ['dawn', 1], ['gold', 0], ['day', 1], ['night', 0], ['gold', 1], ['dawn', 0], ['night', 1], ['gold', 0], ['day', 1]];
  const light = (name, view) => ({ name, view, ...LIGHT[name] }), at = (i, k) => { const [name, view] = TEN[i]; return light(IDS[k] !== 'cave' ? name : name === 'night' || name === 'gold' ? 'dim' : 'day', view); }, forLevel = n => at(n % 10, n / 10 | 0), forSeed = (s, k) => at(Math.abs(s * 7 + 3) % 10, k);
  return { LOOKS, TEN, look, shades, wash, frame, light, forLevel, forSeed, rgb };
})();
