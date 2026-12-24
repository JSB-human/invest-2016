/*
 * 애드센스 광고. 첫 화면과 결과 화면의 맨 아래, 공략 페이지에만 넣고, 게임 중에는 넣지 않는다.
 * 끄려면 SLOT을 '' 로 비운다. invest.jsbean.art 에서 열었을 때만 광고를 불러온다.
 * 화면이 새로 그려지면 window.showAds()를 부른다.
 */
(() => {
  const CLIENT = 'ca-pub-2428762540238019';
  const SLOT = '2842811714';
  if (!SLOT || location.hostname !== 'invest.jsbean.art') return;
  let loaded = false;
  const fold = () => { for (const el of document.querySelectorAll('[data-ad]')) if (!el.querySelector('ins[data-ad-status="filled"]')) el.hidden = true; };
  window.showAds = () => {
    for (const el of document.querySelectorAll('[data-ad]')) {
      if (el.querySelector('ins') || !el.parentElement.offsetWidth) continue; // 아직 안 열린 화면의 자리는 건너뛴다
      const label = document.createElement('small');
      label.textContent = '광고';
      const ins = document.createElement('ins');
      ins.className = 'adsbygoogle';
      ins.style.display = 'inline-block';
      ins.dataset.adClient = CLIENT;
      ins.dataset.adSlot = SLOT;
      el.append(label, ins);
      el.hidden = false;
      // 크기를 정해 둔다. 자동 크기로 두면 폰에서 애드센스가 바깥 상자의 높이를 풀어 게임 화면이 깨진다.
      const w = el.clientWidth;
      ins.style.width = (w >= 728 ? 728 : Math.min(w, 336)) + 'px';
      ins.style.height = (w >= 728 ? 90 : w >= 336 ? 280 : 250) + 'px';
      (window.adsbygoogle = window.adsbygoogle || []).push({});
      if (!loaded) {
        loaded = true;
        const s = document.createElement('script');
        s.async = true;
        s.crossOrigin = 'anonymous';
        s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + CLIENT;
        s.onerror = fold;
        document.head.append(s);
      }
    }
  };
  window.showAds();
})();
