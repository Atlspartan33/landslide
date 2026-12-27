/* Chip moves on the cards. Three poses are sheets of film frames, cut by scripts/clips.py from art-src/film; the still picture stays until the sheet has arrived, and stays for good with Moving letters off. */
const FILM = {"chip-cup": {"w": 286, "h": 364, "n": 62, "fps": 12, "cols": 8, "x": 4, "y": 26, "sw": 276, "sh": 334}, "chip-nap": {"w": 328, "h": 278, "n": 42, "fps": 8, "cols": 8, "x": 3, "y": 2, "sw": 323, "sh": 272}, "chip-sad": {"w": 278, "h": 342, "n": 62, "fps": 12, "cols": 8, "x": 14, "y": 6, "sw": 260, "sh": 334}};
const Live = (still, page) => {
  const x = page.getContext('2d'); let raf = 0, turn = 0, F = null, sheet = null, from = 0, was = -1;
  const fit = () => { if (!F) return; const w = still.offsetWidth, h = still.offsetHeight, k = Math.min(w / F.sw, h / F.sh), s = page.style; page.hidden = !w; s.width = F.w * k + 'px'; s.height = F.h * k + 'px'; s.left = still.offsetLeft + (w - F.sw * k) / 2 - F.x * k + 'px'; s.top = still.offsetTop + h - F.sh * k - F.y * k + 'px'; };
  function frame(t) { if (still.closest('[hidden]')) return stop(); raf = requestAnimationFrame(frame); const i = Math.floor((t - from) / 1000 * F.fps) % F.n; if (i === was || i < 0) return; was = i; x.clearRect(0, 0, F.w, F.h); x.drawImage(sheet, i % F.cols * F.w, Math.floor(i / F.cols) * F.h, F.w, F.h, 0, 0, F.w, F.h); still.style.visibility = 'hidden'; }
  function stop() { turn++; cancelAnimationFrame(raf); raf = 0; F = sheet = null; was = -1; page.hidden = true; still.style.visibility = ''; }
  async function play(name) {
    stop(); if (!FILM[name] || !still.offsetWidth) return; const mine = turn, plain = Paint.scarf === 'coral', got = await Paint.film(name + '-live', plain); if (mine !== turn || !got) return;
    F = FILM[name]; sheet = got; page.width = F.w; page.height = F.h; fit(); from = performance.now(); raf = requestAnimationFrame(frame);
  }
  addEventListener('resize', fit); return { play, stop, get on() { return !!raf; } };
};
