/*
 * 애드센스 광고. 첫 화면, 한 해 결산, 결과 화면의 맨 아래, 공략 페이지에만 넣고, 게임 중에는 넣지 않는다.
 * 끄려면 SLOT을 '' 로 비운다. invest.jsbean.art 에서 열었을 때만 광고를 불러온다.
 * 화면이 새로 그려지면 window.showAds()를 부른다.
 */
(() => {
  const CLIENT = 'ca-pub-2428762540238019';
  const SLOT = '2842811714';
  if (!SLOT || location.hostname !== 'invest.jsbean.art') return;
  let loaded = false;
  const fold = () => { for (const el of document.querySelectorAll('[data-ad]')) if (!el.querySelector('ins[data-ad-status="filled"]')) el.hidden = true; };
  function fill() {
    (window.adsbygoogle = window.adsbygoogle || []).push({});
    if (loaded) return;
    loaded = true;
    const s = document.createElement('script');
    s.async = true;
    s.crossOrigin = 'anonymous';
    s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + CLIENT;
    s.onerror = fold;
    document.head.append(s);
  }
  window.showAds = () => {
    for (const el of document.querySelectorAll('[data-ad]')) {
      if (el.dataset.on || !el.parentElement.offsetWidth) continue; // 아직 안 열린 화면의 자리는 건너뛴다
      el.dataset.on = 1;
      el.hidden = false;
      // 크기를 정해 자리를 먼저 비워 둔다. 자동 크기로 두면 폰에서 애드센스가 바깥 상자의 높이를 풀어 게임 화면이 깨진다.
      const w = el.clientWidth, W = w >= 728 ? 728 : Math.min(w, 336), H = w >= 728 ? 90 : w >= 336 ? 280 : 250;
      const label = document.createElement('small');
      label.textContent = '광고';
      const box = document.createElement('div');
      box.style.minHeight = H + 'px';
      el.append(label, box);
      const go = () => {
        const ins = document.createElement('ins');
        ins.className = 'adsbygoogle';
        ins.style.display = 'inline-block';
        ins.style.width = W + 'px';
        ins.style.height = H + 'px';
        ins.dataset.adClient = CLIENT;
        ins.dataset.adSlot = SLOT;
        box.append(ins);
        fill();
      };
      // 가까이 내려왔을 때만 부른다
      if (!('IntersectionObserver' in window)) { go(); continue; }
      const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { io.disconnect(); go(); } }, { root: el.closest('.title, .sheet'), rootMargin: '400px 0px' });
      io.observe(el);
    }
  };
  window.showAds();
})();
