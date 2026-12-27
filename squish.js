/* The sound of wiping mud, from real-sounding recordings (mudsound.js, made by scripts/build_mud.py): a wet smear that gets louder and
   brighter with the finger's speed and fades by itself when the finger rests, plus a squelch as each letter comes clean. */
window.Squish = function (ac, kit) {
  const out = ac.createGain(); out.connect(ac.destination); let bed = null, drops = [], held = false, src = null, vol = null, low = null, far = 0, since = 0, last = -1;
  function ready() {
    const k = kit || window.MUDSOUND; if (bed || !k) return; const raw = atob(k.data), n = raw.length / 2, all = new Float32Array(n); for (let i = 0; i < n; i++) all[i] = ((raw.charCodeAt(i * 2) | raw.charCodeAt(i * 2 + 1) << 8) << 16 >> 16) / 32768;
    let at = 0; const cut = k.cuts.map(len => { const b = ac.createBuffer(1, len, k.rate); b.getChannelData(0).set(all.subarray(at, at += len)); return b; }); bed = cut[0]; drops = cut.slice(1);
  }
  function begin() { src = ac.createBufferSource(); src.buffer = bed; src.loop = true; low = ac.createBiquadFilter(); low.frequency.value = 1500; low.Q.value = .3; vol = ac.createGain(); vol.gain.value = 0; src.connect(low).connect(vol).connect(out); src.start(0, Math.random() * bed.duration); far = 0; since = ac.currentTime; }
  const api = {
    ready,
    down() { ready(); api.up(); held = true; if (bed) begin(); },
    rub(tiles) {
      if (!held || !bed) return; if (!src) begin(); far += tiles; const t = ac.currentTime, gone = t - since; if (gone < .022) return; const v = Math.min(1, far / Math.min(gone, .12) / 9); far = 0; since = t; if (v < .02) return;
      vol.gain.cancelScheduledValues(t); vol.gain.setTargetAtTime(.155 * v ** .85, t, .03); vol.gain.setTargetAtTime(0, t + .1, .08);
      low.frequency.setTargetAtTime(1600 + 5200 * v, t, .05); src.playbackRate.setTargetAtTime(.88 + .22 * v, t, .06);
    },
    up() { held = false; if (!src) return; const t = ac.currentTime; vol.gain.cancelScheduledValues(t); vol.gain.setTargetAtTime(0, t, .05); src.stop(t + .4); src = null; },
    letter(n) { ready(); if (!drops.length) return; const k = last = (last + 1 + (Math.random() * Math.max(1, drops.length - 1) | 0)) % drops.length; const s = ac.createBufferSource(), v = ac.createGain(); s.buffer = drops[k]; s.playbackRate.value = .9 + Math.random() * .14 + Math.min(n, 9) * .02; v.gain.value = .23; s.connect(v).connect(out); s.start(); }
  };
  return api;
};
