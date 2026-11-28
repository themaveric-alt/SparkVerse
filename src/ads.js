import { Capacitor } from '@capacitor/core';
import { AdMob, InterstitialAdPluginEvents as I, RewardAdPluginEvents as R } from '@capacitor-community/admob';

const interstitialId = 'ca-app-pub-7777204645788312/3022676089';
const rewardedId = 'ca-app-pub-7777204645788312/8821797673';

async function startAds() {
  const button = document.getElementById('bonus-ad');
  let active = null;
  let grant = null;
  let enabled = false;
  const ready = { interstitial: false, reward: false };
  const loading = new Set();

  function refresh() {
    button.hidden = !grant || !ready.reward || Boolean(active);
  }

  async function preload(kind) {
    if (!enabled || ready[kind] || loading.has(kind)) return;
    loading.add(kind);
    try {
      if (kind === 'reward') await AdMob.prepareRewardVideoAd({ adId: rewardedId, npa: true });
      else await AdMob.prepareInterstitial({ adId: interstitialId, npa: true });
      ready[kind] = true;
    } catch {
      // Retry on the next round if the network or ad inventory was unavailable.
    } finally {
      loading.delete(kind);
      refresh();
    }
  }

  function finish(kind) {
    if (active !== kind) return;
    active = null;
    refresh();
    void preload(kind);
  }

  function show(kind) {
    if (active || !ready[kind]) return;
    ready[kind] = false;
    active = kind;
    refresh();
    const showing = kind === 'reward' ? AdMob.showRewardVideoAd() : AdMob.showInterstitial();
    showing.catch(() => finish(kind));
  }

  button.onclick = () => { if (grant) show('reward'); };
  window.sparkAds = {
    roundEnded(award) {
      grant = award;
      show('interstitial');
      if (!active) void preload('interstitial');
      void preload('reward');
      refresh();
    }
  };
  await AdMob.initialize({ tagForChildDirectedTreatment: true, maxAdContentRating: 'G' });
  for (const [events, kind] of [[I, 'interstitial'], [R, 'reward']]) {
    await AdMob.addListener(events.Dismissed, () => finish(kind));
    await AdMob.addListener(events.FailedToShow, () => finish(kind));
  }
  await AdMob.addListener(R.Rewarded, () => {
    if (active !== 'reward' || !grant) return;
    const award = grant;
    grant = null;
    award();
    refresh();
  });
  const demo = [interstitialId, rewardedId].every(id => id.startsWith('ca-app-pub-3940256099942544/'));
  if (!demo) {
    let consent = await AdMob.requestConsentInfo({ tagForUnderAgeOfConsent: true });
    if (consent.status === 'REQUIRED' && consent.isConsentFormAvailable) consent = await AdMob.showConsentForm();
    if (!['NOT_REQUIRED', 'OBTAINED'].includes(consent.status)) return;
  }
  enabled = true;
  void preload('interstitial');
  void preload('reward');
}

if (Capacitor.getPlatform() === 'android') startAds().catch(() => {});
