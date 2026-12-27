/* Chip's story: two short films (Higgsfield, cut by scripts/clips.py). The first plays once, the first time anyone taps Play, and says what the game is for; the second plays when the landslide is stopped.
   Both can be skipped at once. With Moving letters off, or if the film can't load, its last picture stands in, with the same words. */
const Story = ($, sfx, moves, bar) => {
  const FILMS = {
    start: { n: 1, lines: [[0, 'This is Chip. He is building a dam.'], [1.9, 'Uh-oh. Landslide!'], [4.3, 'Every word you spell brings him logs. Finish the dam before the mud gets there.']], sounds: [[1.75, () => sfx.rumble(1.6)], [2.9, () => sfx.rumble(1.2)], [3.5, () => sfx.splash()]], go: 'Help Chip' },
    end: { n: 2, lines: [[0, 'The last logs!'], [2.1, 'Here it comes...'], [3.5, 'The dam held!']], sounds: [[.3, () => sfx.log(0)], [.75, () => sfx.log(1)], [1.15, () => sfx.log(2)], [1.35, () => sfx.thud()], [2.4, () => sfx.rumble(.9)], [3.55, () => sfx.win()], [4.3, () => sfx.quack()]], go: 'Keep going' }
  };
  const box = $('story'), v = $('film'), say = $('storyline'), go = $('storygo'), skip = $('storyskip'); let under = [], F = null, line = -1, sound = 0, timer = 0, raf = 0, done = null, url = '', turn = 0;
  function close(skipped) { if (!F) return; const next = done; F = done = null; turn++; cancelAnimationFrame(raf); clearTimeout(timer); v.pause(); v.removeAttribute('src'); v.load(); if (url) { URL.revokeObjectURL(url); url = ''; } box.hidden = true; for (const e of under) e.inert = false; under = []; bar(); if (next) next(skipped === true); }
  function tell(i) { if (i === line || i < 0) return; line = i; say.textContent = F.lines[i][1]; say.getAnimations().forEach(a => a.cancel()); if (moves()) say.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' }); }
  function end() { cancelAnimationFrame(raf); clearTimeout(timer); tell(F.lines.length - 1); go.hidden = false; skip.hidden = true; box.classList.add('over'); go.focus({ preventScroll: true }); }
  function watch() { if (!F) return; raf = requestAnimationFrame(watch); const t = v.currentTime; let i = 0; while (i + 1 < F.lines.length && F.lines[i + 1][0] <= t) i++; tell(i); while (F && sound < F.sounds.length && F.sounds[sound][0] <= t) F.sounds[sound++][1](); }
  const still = () => { if (!F) return; v.pause(); v.removeAttribute('src'); v.poster = `art/story-${F.n}b.jpg`; v.load(); end(); };
  async function play(which, next) {
    close(); F = FILMS[which]; done = next; line = -1; sound = 0; const mine = ++turn, file = 'art/story-' + F.n; box.hidden = false; box.classList.remove('over'); under = [...document.querySelectorAll('main:not([hidden]),#card')].filter(e => !e.inert); for (const e of under) e.inert = true; bar(); box.style.setProperty('--a', `url(${file}a.jpg)`); go.textContent = F.go; go.hidden = true; skip.hidden = false; tell(0); skip.focus({ preventScroll: true }); v.poster = file + 'a.jpg'; if (!moves()) return still();
    timer = setTimeout(() => { if (F && mine === turn && !(v.currentTime > 0)) still(); }, 5000); let src = file + '.mp4';
    try { const r = await fetch(src); if (r.ok) src = url = URL.createObjectURL(await r.blob()); } catch { } // a held copy plays offline too; opened from disk it can't be fetched, so it plays from its file
    if (mine !== turn || !F) return; v.src = src; v.play().then(() => { if (mine === turn) watch(); }, () => { if (mine === turn && F) still(); });
  }
  v.onended = () => { if (F) end(); }; v.onerror = () => { if (F && v.getAttribute('src')) still(); }; go.onclick = () => close(); skip.onclick = () => close(true);
  addEventListener('keydown', e => { if (F && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(go.hidden); } }, true);
  document.addEventListener('visibilitychange', () => { if (!F || !go.hidden) return; if (document.hidden) v.pause(); else if (v.getAttribute('src')) v.play().catch(still); });
  return { play, skip: () => close(true), get on() { return !!F; } };
};
