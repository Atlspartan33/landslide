/* Landslide Plus: one optional purchase (Google Play product "plus"). Four more places, every past daily, scarves for Chip, and a second chance once a round. Nothing in the free game is taken away or slowed down for it.
   Android remembers the purchase itself (MainActivity.java), so it works offline once bought. On the web nothing is sold: a gift code opens it, for family. The code itself is only in docs/GIFT-CODE.md, never here. */
window.Plus = function (save, changed) {
  'use strict';
  const N = window.Native && Native.plusOwned ? Native : null, KEY = 2865126870145079;
  const mark = t => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let r = 0; r < 4000; r++) for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i) + r; a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909); b = Math.imul(b ^ b >>> 16, 2246822507) ^ Math.imul(a ^ a >>> 13, 3266489909); return 4294967296 * (2097151 & b) + (a >>> 0); };
  const clean = t => String(t).toUpperCase().replace(/[^A-Z0-9]/g, ''), gifts = !N || !!(Native.testing && Native.testing()); let gift = gifts && mark(clean(save.get('gift', ''))) === KEY, bought = !!N && N.plusOwned();
  const api = {
    get owned() { return bought || gift; }, get price() { return N && N.plusPrice() || ''; }, get sells() { return !!N; }, get gifts() { return gifts; }, note: '',
    buy() { if (N) N.plusBuy(); }, check() { if (N) N.plusCheck(); },
    redeem(t) { if (!gifts || mark(clean(t)) !== KEY) return false; save.set('gift', clean(t)); gift = true; changed('gift'); return true; }, mark
  };
  window.plusNews = (what, has) => { const was = api.owned; bought = !!has; changed(what, was); };
  return api;
};
