/* Ads, Android app only. On the web the plugin isn't there, so window.Ads never exists and the game shows no ad buttons.
   Rules: no banners. A full-screen ad only appears on a score screen, never when a button is tapped or a level starts
   (Google's policy), at most one every third round and every 3 minutes, and not at all in the first 10 levels' worth of play. */
(function () {
  const A = window.capacitorStripe && window.capacitorStripe.AdMob, U = window.AD_UNITS;
  if (!A || !U || window.Native && Native.plusOwned && Native.plusOwned()) return; // Landslide Plus: no ads, not even loaded
  const have = { full: false, reward: false }, GAP = 180000; let ready = false, last = Date.now(), rounds = 0, prize = false, end = null;
  const load = k => { if (!ready || have[k]) return; const o = { adId: U[k] }; (k === 'full' ? A.prepareInterstitial(o) : A.prepareRewardVideoAd(o)).then(() => { have[k] = true; }, () => setTimeout(() => load(k), 60000)); };
  const closed = () => { if (end) { const f = end; end = null; f(prize); } };
  A.addListener('onRewardedVideoAdReward', () => { prize = true; });
  for (const e of ['onRewardedVideoAdDismissed', 'onRewardedVideoAdFailedToShow', 'interstitialAdDismissed', 'interstitialAdFailedToShow']) A.addListener(e, closed);
  function show(k) {
    if (!have[k] || end) return Promise.resolve(false);
    have[k] = false; prize = false; last = Date.now(); rounds = 0;
    return new Promise(done => {
      end = r => { Ads.open = false; load(k); done(r); }; Ads.open = true;
      (k === 'full' ? A.showInterstitial() : A.showRewardVideoAd()).catch(closed);
    });
  }
  window.Ads = {
    open: false, choices: false,
    reward: () => have.reward, // is a watch-for-extras ad ready?
    due: played => { rounds++; return have.full && played >= 10 && rounds >= 3 && Date.now() - last > GAP; },
    show, privacy: () => A.showPrivacyOptionsForm()
  };
  (async () => {
    let c = await A.requestConsentInfo().catch(() => null); if (!c) return;
    if (c.isConsentFormAvailable && c.status === 'REQUIRED') c = await A.showConsentForm();
    window.Ads.choices = c.privacyOptionsRequirementStatus === 'REQUIRED';
    if (!c.canRequestAds) return;
    await A.initialize({ maxAdContentRating: 'General' }); ready = true; load('full'); load('reward');
  })().catch(() => { });
})();
