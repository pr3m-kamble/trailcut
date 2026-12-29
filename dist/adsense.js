(() => {
  const cfg = window.trailcutAdSense;
  if (!cfg?.enabled || location.protocol !== 'https:' || location.hostname !== cfg.host ||
      !/^ca-pub-\d{16}$/.test(cfg.client) || !/^\d+$/.test(cfg.slot)) return;
  const banner = document.querySelector('[data-placement="leader"]');
  const choice = document.getElementById('adChoice');
  const container = document.getElementById('inventory-leader');
  const allow = document.getElementById('allowBanner');
  const decline = document.getElementById('declineBanner');
  let attempted = false;
  // Never send a second request, even if the opening dialog is reopened.
  function display() {
    if (attempted || banner.hidden || banner.clientWidth < 250) return;
    choice.hidden = false;
  }
  window.trailcutAds = {display};
  decline.onclick = () => { choice.hidden = true; attempted = true; };
  allow.onclick = () => {
    if (attempted || banner.clientWidth < 250) return;
    attempted = true;
    choice.hidden = true;
    const tag = document.createElement('script');
    tag.async = true;
    tag.crossOrigin = 'anonymous';
    tag.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + cfg.client;
    tag.onload = () => {
      if (banner.clientWidth < 250) return;
      const ad = document.createElement('ins');
      ad.className = 'adsbygoogle';
      ad.style.display = 'block';
      ad.dataset.adClient = cfg.client;
      ad.dataset.adSlot = cfg.slot;
      ad.dataset.adFormat = 'horizontal';
      ad.dataset.fullWidthResponsive = 'false';
      const fallback = () => {
        observer.disconnect();
        banner.classList.remove('filled');
        container.replaceChildren();
      };
      const observer = new MutationObserver(() => {
        if (ad.dataset.adStatus === 'unfilled') fallback();
        else if (ad.dataset.adStatus === 'filled') observer.disconnect();
      });
      observer.observe(ad, {attributes:true,attributeFilter:['data-ad-status']});
      container.replaceChildren(ad);
      banner.classList.add('filled');
      try { (window.adsbygoogle = window.adsbygoogle || []).push({}); }
      catch { fallback(); }
    };
    document.head.append(tag);
  };
})();
