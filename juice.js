/* Small finishing movements for the pages: stars that land, scores that count up, pages that settle. None of it delays a button, and none of it runs with Moving letters off. */
window.Juice = function (lively) {
  'use strict';
  const box = r => [r.left + r.width / 2, r.top + r.height / 2];
  function sparks(on, node, n = 8, far = 46) {
    if (!lively() || !node.isConnected) return; const home = on.getBoundingClientRect(), [px, py] = box(node.getBoundingClientRect()), turn = Math.random() * 6.28;
    for (let i = 0; i < n; i++) { const s = document.createElement('i'), a = turn + i / n * 6.2832, d = far * (.75 + Math.random() * .5); s.className = 'spark'; s.setAttribute('aria-hidden', 'true'); s.style.cssText = `left:${px - home.left}px;top:${py - home.top}px;--x:${(Math.cos(a) * d).toFixed(1)}px;--y:${(Math.sin(a) * d).toFixed(1)}px;--c:${['#F2A92C', '#E8604C', '#FFD27A'][i % 3]}`; s.onanimationend = () => s.remove(); setTimeout(() => s.remove(), 1500); on.append(s); }
  }
  function star(sheet, row, i) { const s = row.children[i]; if (!s || !lively()) return; sparks(sheet, s, i === 2 ? 16 : 8, i === 2 ? 74 : 46); row.animate([{ transform: 'none' }, { transform: `translateY(${i === 2 ? 5 : 3}px)`, offset: .3 }, { transform: 'none' }], { duration: 200, easing: 'ease-out' }); }
  let run = 0; function count(node, ms = 750) {
    const text = node.textContent, m = /^([\d,]+)(.*)$/.exec(text), to = m && +m[1].replace(/,/g, ''), id = ++run; if (!m || to < 10 || !lively()) return; const from = performance.now() + 120; node.setAttribute('aria-label', text);
    const step = now => { if (id !== run) return node.removeAttribute('aria-label'); const u = Math.min(1, Math.max(0, (now - from) / ms)), v = Math.round(to * (1 - (1 - u) ** 3)); node.textContent = u < 1 ? v.toLocaleString() + m[2] : text; if (u < 1) requestAnimationFrame(step); else node.removeAttribute('aria-label'); }; requestAnimationFrame(step);
  }
  const still = () => { run++; };
  function enter(page) { page.classList.remove('enter'); if (!lively()) return; void page.offsetWidth; page.classList.add('enter'); clearTimeout(page.settled); page.settled = setTimeout(() => page.classList.remove('enter'), 700); }
  const pop = node => { if (lively()) node.animate([{ transform: 'scale(.8)' }, { transform: 'scale(1.14)', offset: .45 }, { transform: 'none' }], { duration: 300, easing: 'ease-out' }); }; // a long word lands
  return { sparks, star, count, still, enter, pop };
};
