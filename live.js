/* Chip moves on the cards. Three poses are sheets of film frames, cut by scripts/clips.py from art-src/film; the still picture stays until the sheet has arrived, and stays for good with Moving letters off. */
const FILM = {"chip-cup": {"w": 286, "h": 364, "n": 62, "fps": 12, "cols": 8, "x": 4, "y": 26, "sw": 276, "sh": 334}, "chip-nap": {"w": 328, "h": 278, "n": 42, "fps": 8, "cols": 8, "x": 3, "y": 2, "sw": 323, "sh": 272}, "chip-sad": {"w": 278, "h": 342, "n": 62, "fps": 12, "cols": 8, "x": 14, "y": 6, "sw": 260, "sh": 334}};
const Live = (still, page) => {
  const x = page.getContext('2d'); let raf = 0, turn = 0, F = null, sheet = null, from = 0, was = -1, up = 0, who = '', k0 = 1; // up: room over the picture for a hat
  const fit = () => { if (!F) return; const w = still.offsetWidth, h = still.offsetHeight, over = (Paint.dress(who) || {}).over || 0, k = Math.min(w / F.sw, h / F.sh) * (over ? Paint.snug(still, over) / (1 + over) : 1), s = page.style; page.hidden = !w; s.width = F.w * k + 'px'; s.height = (F.h + up) * k + 'px'; s.left = still.offsetLeft + (w - F.sw * k) / 2 - F.x * k + 'px'; s.top = still.offsetTop + h - F.sh * k - (F.y + up) * k + 'px'; };
  function show(i) {
    const cell = () => x.drawImage(sheet, i % F.cols * F.w, Math.floor(i / F.cols) * F.h, F.w, F.h, 0, 0, F.w, F.h), base = () => x.setTransform(1, 0, 0, 1, 0, up), P = Paint; base(); x.clearRect(0, -up, F.w, F.h + up); cell(); if (!P.hat && !P.specs) return;
    const [dx, dy, a, s] = HEADS[who][i], H = Wardrobe.HEAD[who], cx = F.x + H.x * k0, cy = F.y + H.y * k0; x.translate(cx + dx, cy + dy); x.rotate(a * Math.PI / 180); x.scale(s, s); x.translate(F.x - cx, F.y - cy); x.scale(k0, k0); Wardrobe.put(x, who, null, P.hat, P.specs, () => { base(); cell(); }); base();
  }
  function frame(t) { if (still.closest('[hidden]')) return stop(); raf = requestAnimationFrame(frame); const i = Math.floor((t - from) / 1000 * F.fps) % F.n; if (i === was || i < 0) return; was = i; show(i); still.style.visibility = 'hidden'; }
  function stop() { turn++; cancelAnimationFrame(raf); raf = 0; F = sheet = null; was = -1; page.hidden = true; still.style.visibility = ''; }
  async function play(name) {
    stop(); if (!FILM[name] || !still.offsetWidth) return; const mine = turn, plain = Paint.scarf === 'coral', got = await (Paint.want(name, name + '.webp'), Paint.hat && Paint.want('hats', 'hats.webp'), Paint.film(name + '-live', plain, FILM[name])); if (mine !== turn || !got) return;
    F = FILM[name]; sheet = got; who = name; k0 = F.sw / Paint.pics[name].naturalWidth; up = Paint.hat ? Math.ceil(Wardrobe.rise(name, Paint.hat) * k0 + 26) : 0; page.width = F.w; page.height = F.h + up; fit(); from = performance.now(); raf = requestAnimationFrame(frame);
  }
  addEventListener('resize', fit); return { play, stop, show(i) { cancelAnimationFrame(raf); show(i); }, get on() { return !!raf; } };
};
