/* 갈림길, 겨루는 사람들, 목표, 그림 아이콘. 화면 코드는 ui.js */
(() => {
  'use strict';
  /* ---------- 갈림길: 실제로 있었던 날에 멈춰 고른다 ----------
     d 멈추는 날, t 제목, x 그날까지 알려진 일만, b 살 수 있는 것, n 며칠 뒤에 결과를 보는지 */
  const CROSS = [
    { d: '2016-06-23', t: '영국이 오늘 투표해요', x: '유럽연합에 남을지 떠날지 국민투표를 하는 날이에요. 결과는 내일 나와요.', b: 'gld', bn: '금', n: 1 },
    { d: '2016-11-08', t: '내일 미국 대통령이 정해져요', x: '여론조사는 클린턴이 앞선다고 해요. 시장은 숨을 죽이고 있어요.', b: 'spy', bn: '미국 대표 500곳', n: 5 },
    { d: '2017-03-09', t: '내일 헌법재판소가 결정해요', x: '대통령 탄핵 심판 결과가 내일 오전에 나와요.', b: '069500', bn: '국내 대표 200곳', n: 5 },
    { d: '2017-12-15', t: '모두가 비트코인 이야기예요', x: '다음 주 월요일 시카고 거래소에서 비트코인 선물이 열려요. 한 달 새 값이 두 배 넘게 뛰었어요.', b: 'btc', bn: '비트코인', n: 8 },
    { d: '2018-10-11', t: '검은 목요일', x: '미국에서 시작된 급락이 국내까지 번졌어요. 싸게 살 기회일까요, 시작일 뿐일까요?', b: '069500', bn: '국내 대표 200곳', n: 10, k: 1 },
    { d: '2020-02-24', t: '코로나 경보가 최고 단계로', x: '확진자가 빠르게 늘고 있어요. 시장도 겁을 먹기 시작했어요.', b: '005930', bn: '삼성전자', n: 15, k: 1 },
    { d: '2020-03-19', t: '11년 만에 가장 낮은 코스피', x: '모두가 팔고 있어요. 어디까지 떨어질지 아무도 몰라요.', b: '005930', bn: '삼성전자', n: 20, k: 1 },
    { d: '2021-01-07', t: '코스피가 처음으로 3,000을 넘었어요', x: '주식을 안 하던 친구들도 계좌를 만들고 있어요.', b: '005930', bn: '삼성전자', n: 20, k: 1 },
    { d: '2021-11-10', t: '비트코인, 사상 최고', x: '6만 9,000달러까지 올랐어요. 더 간다는 말이 넘쳐요.', b: 'btc', bn: '비트코인', n: 20 },
    { d: '2022-05-10', t: '루나가 무너지고 있어요', x: '1달러여야 할 코인 테라가 1달러 아래로 떨어졌고, 짝꿍 코인 루나는 며칠 새 크게 빠졌어요. 지금이 바닥이라는 말도 돌아요.', b: 'lunc', bn: '싸진 루나', n: 4 },
    { d: '2022-10-17', t: '카카오톡이 멈췄어요', x: '데이터센터에 불이 나 주말 내내 카카오톡이 안 됐어요. 월요일, 주가가 빠지고 있어요.', b: '035720', bn: '카카오', n: 20 },
    { d: '2023-11-06', t: '공매도가 금지된 첫날', x: '떨어지는 쪽에 거는 투자가 막히자 시장이 크게 뛰고 있어요.', b: '069500', bn: '국내 대표 200곳', n: 5, k: 1 },
    { d: '2024-08-05', t: '하루 만에 무너진 시장', x: '엔화를 빌려 투자한 돈이 한꺼번에 빠져나가고, 미국 경기 걱정까지 겹쳤어요.', b: '005930', bn: '삼성전자', n: 10, k: 1 },
    { d: '2024-11-05', t: '내일 미국 대통령이 정해져요', x: '트럼프와 해리스가 끝까지 팽팽하다고 해요.', b: 'btc', bn: '비트코인', n: 5 },
    { d: '2024-12-04', t: '밤사이 비상계엄, 그리고 해제', x: '밤새 놀란 시장이 문을 열었어요. 앞으로 어떻게 될지 아무도 몰라요.', b: '069500', bn: '국내 대표 200곳', n: 10, k: 1 },
    { d: '2025-04-07', t: '관세 충격', x: '미국이 전 세계에 관세를 매기겠다고 하자 시장이 무너지고 있어요.', b: '069500', bn: '국내 대표 200곳', n: 5, k: 1 },
    { d: '2025-10-27', t: '코스피가 처음으로 4,000을 넘었어요', x: '너무 올랐다는 사람과 이제 시작이라는 사람이 반반이에요.', b: '005930', bn: '삼성전자', n: 20, k: 1 },
    { d: '2026-03-04', t: '전쟁 공포', x: '중동 전쟁 소식에 이틀째 폭락해 거래까지 멈췄어요.', b: '069500', bn: '국내 대표 200곳', n: 10, k: 1 },
    { d: '2026-06-18', t: '코스피 9,000 시대', x: '처음으로 9,000을 넘었어요. 빚을 내서 사는 사람도 많아졌어요.', b: '000660', bn: 'SK하이닉스', n: 5, k: 1 },
    { d: '2026-07-28', t: '이틀 연속 거래 중단', x: '반도체가 무너지며 시장이 또 멈췄어요. 다들 겁에 질려 있어요.', b: '005930', bn: '삼성전자', n: 5, k: 1 }
  ];

  /* ---------- 겨루는 사람들: 같은 돈과 월급으로 한 가지만 산다 ---------- */
  const RIVALS = [
    { k: 'mom', n: '우리 엄마', w: '예금만', c: '#7fb98a', say: '원금 지키는 게 제일이야' },
    { k: '005930', n: '김 대리', w: '삼성전자만', c: '#6f9be8', say: '삼성은 안 망해요' },
    { k: 'qqq', n: '이 과장', w: '미국 기술주만', c: '#b58ae0', say: '난 미국만 해' },
    { k: 'btc', n: '사촌 형', w: '비트코인만', c: '#e0a24c', say: '아직도 주식 하니?' }
  ];
  const cache = new WeakMap();
  // 그날 종가로 셈한 값. 아직 앞 해 시세를 못 받았으면 null
  function worth(G, r, start) {
    const S = G.s, w = G.w, sal = G.L.salary; let C = cache.get(S); if (!C) cache.set(S, C = {}); let q = C[r.k];
    if (!q || q.g > S.g) { if (!w.days[S.gStart]) return null; q = C[r.k] = { g: S.gStart, m: w.days[S.gStart].slice(0, 7), v: start, p: 0 }; if (r.k !== 'mom') { const X = w.px[r.k]; q.p = X.c[S.gStart] || w.prev(r.k, S.gStart); q.v = start / (X.o[S.gStart] || q.p); } }
    while (q.g < S.g) { const g = q.g + 1, d = w.days[g]; if (!d) return null; const pay = d.slice(0, 7) !== q.m; q.m = d.slice(0, 7); if (r.k === 'mom') { q.v *= 1 + 0.02 / 247; if (pay) q.v += sal; } else { const X = w.px[r.k]; if (X.c[g]) q.p = X.c[g]; if (pay) q.v += sal / (X.o[g] || q.p); } q.g = g; }
    return r.k === 'mom' ? q.v : q.v * q.p;
  }
  function table(G, start) { const L = RIVALS.map((r) => ({ ...r, v: worth(G, r, start) })); if (L.some((x) => x.v === null)) return null; L.push({ k: 'me', n: '나', v: G.net(), c: '#ffc857' }); return L.sort((a, b) => b.v - a.v); }

  /* ---------- 목표: 한 번에 하나 ---------- */
  const near = (a, b) => [Math.max(0, Math.min(1, a / b)), a >= b];
  const QUESTS = [
    { t: '벌고 팔아 보기', s: '값이 오른 뒤에 팔아요', r: 1e5, f: (G) => near(G.s.st.win, 1) },
    { t: '세 가지로 나눠 사기', s: '서로 다른 종목 세 개를 가져요', r: 2e5, f: (G) => near(Object.keys(G.s.pos).length, 3), c: (G) => `${Math.min(3, Object.keys(G.s.pos).length)}/3` },
    { t: '해외 주식이나 코인 사 보기', s: '시장 위쪽에서 고를 수 있어요', r: 2e5, f: (G) => near(Object.keys(G.s.pos).some((i) => G.w.by[i].usd) ? 1 : 0, 1) },
    { t: '1,300만 원 모으기', r: 3e5, m: 1.3e7 },
    { t: '한 종목으로 20% 벌고 팔기', s: '오를 때까지 기다려 봐요', r: 5e5, f: (G) => near(G.s.log.some((x) => x.roi >= 0.2) ? 1 : 0, 1) },
    { t: '2,000만 원 모으기', r: 5e5, m: 2e7 },
    { t: '다섯 명 중 2등 안에 들기', s: '위쪽 순위를 누르면 볼 수 있어요', r: 5e5, k: 2 },
    { t: '5,000만 원 모으기', r: 1e6, m: 5e7 },
    { t: '원룸으로 이사하기', r: 1e6, m: 1e8 },
    { t: '3억 원 모으기', r: 3e6, m: 3e8 },
    { t: '한강뷰 아파트로 이사하기', r: 1e7, m: 1e9 },
    { t: '다섯 명 중 1등 하기', s: '사촌 형까지 제쳐요', r: 1e7, k: 1 },
    { t: '여의도 펜트하우스로 이사하기', r: 1e8, m: 1e10 }
  ];

  /* ---------- 그림 아이콘 (회사 상표 대신 무엇을 하는 곳인지) ---------- */
  const P = {
    phone: '<rect x="7" y="2.8" width="10" height="18.4" rx="2.4"/><path d="M10.8 18.2h2.4"/>', chat: '<path d="M4 5.5h16v10.5h-9l-4.2 3.6V16H4z"/><path d="M8.2 10.7h.01M12 10.7h.01M15.8 10.7h.01" stroke-width="2.6"/>', car: '<path d="M3.5 16.5v-4l2-5.2h13l2 5.2v4zM3.5 12.5h17"/><circle cx="7.4" cy="17" r="1.9"/><circle cx="16.6" cy="17" r="1.9"/>',
    search: '<circle cx="10.8" cy="10.8" r="6.3"/><path d="M15.6 15.6l5 5"/>', bowl: '<path d="M3.5 11.5h17a8.5 8.5 0 0 1-5 7.7h-7a8.5 8.5 0 0 1-5-7.7zM9 8.5c0-2 1.5-2 1.5-4M14 8.5c0-2 1.5-2 1.5-4"/>', cookie: '<circle cx="12" cy="12" r="8.5"/><path d="M9 9.2h.01M14.6 8.6h.01M15 14.4h.01M9.6 15h.01M12 12h.01" stroke-width="2.8"/>', plane: '<path d="M3 13.2l18-8.2-5.6 15-3.6-5.6z"/><path d="M11.8 14.4L21 5"/>', lip: '<path d="M8.5 11h7v10h-7zM9.8 11V6.4l4.4-2.8V11"/>',
    star: '<path d="M12 3.6l2.5 5.3 5.8.8-4.2 4 1 5.8-5.1-2.8-5.1 2.8 1-5.8-4.2-4 5.8-.8z"/>', film: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M10 9.2v5.6l4.8-2.8z" fill="currentColor"/>', shoe: '<path d="M3 16.8V9.6l3.4 1.6 3-2.4 4.2 4.2 6 1.5c1.2.4 1.6 1.2 1.4 2.3zM3 19.2h18"/>', cup: '<path d="M5 8.5h11v6.4a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM16 10.3h1.6a2.4 2.4 0 0 1 0 4.8H16M8.4 5.6V4M12.4 5.6V4"/>', burger: '<path d="M4 10.2a8 5.8 0 0 1 16 0zM4 13.4h16M4.6 16.4h14.8a3.6 3.6 0 0 1-3.4 2.8H8a3.6 3.6 0 0 1-3.4-2.8z"/>', drink: '<path d="M6.6 8.4h10.8l-1.3 12H7.9zM5.6 8.4h12.8M12 8.4l1.4-5.2h3"/>', wand: '<path d="M4 20L14.4 9.6M17.4 3.4v4M15.4 5.4h4M19.2 11.2v3M17.7 12.7h3M9.4 4.6v2.8M8 6h2.8"/>', pad: '<path d="M7 7.5h10a4.6 4.6 0 0 1 4.4 5.8c-.7 3.6-2.6 4.6-4.6 2.2l-.7-.9H7.9l-.7.9c-2 2.4-3.9 1.4-4.6-2.2A4.6 4.6 0 0 1 7 7.5zM8 9.8v3.2M6.4 11.4h3.2M16 11.4h.01"/>', box: '<path d="M4 8l8-4.2L20 8v8.4L12 20.6 4 16.4zM4 8l8 4.2L20 8M12 12.2v8.4"/>', dog: '<path d="M5 4.2l3.6 2.6h6.8L19 4.2v8.4a7 7 0 0 1-14 0zM9.4 11.4h.01M14.6 11.4h.01M12 14.6v1"/>',
    chip: '<rect x="6.5" y="6.5" width="11" height="11" rx="1.6"/><path d="M10 10h4v4h-4zM9.5 3.5v3M14.5 3.5v3M9.5 17.5v3M14.5 17.5v3M3.5 9.5h3M3.5 14.5h3M17.5 9.5h3M17.5 14.5h3"/>', bank: '<path d="M3.5 9.4L12 4.4l8.5 5zM5.8 9.6v7M10 9.6v7M14 9.6v7M18.2 9.6v7M3.8 19h16.4"/>', shield: '<path d="M12 3.4l7.4 2.8v5.4c0 4.6-3 7.6-7.4 9-4.4-1.4-7.4-4.4-7.4-9V6.2z"/>', cell: '<rect x="3.4" y="7.5" width="15" height="9" rx="2"/><path d="M21 10.6v2.8M11.6 9.4l-2.4 3h3l-2.2 2.6"/>', pill: '<path d="M5.8 12.4l6.6-6.6a4.1 4.1 0 0 1 5.8 5.8l-6.6 6.6a4.1 4.1 0 0 1-5.8-5.8zM9 9.2l5.8 5.8"/>', ship: '<path d="M3.6 13h16.8l-2.6 6.4H6.2zM6.4 13V8.4h11.2V13M12 8.4V4"/>', bolt: '<path d="M13.4 3L5.4 13.6h5.8L10.6 21l8-10.8h-5.8z"/>', note: '<path d="M9 17.6V5.4l10-2v12"/><circle cx="6.6" cy="17.6" r="2.4"/><circle cx="16.6" cy="15.4" r="2.4"/>', bag: '<path d="M5 8h14l-1 12.4H6zM8.6 10.4V7a3.4 3.4 0 0 1 6.8 0v3.4"/>', bot: '<rect x="4.6" y="8" width="14.8" height="11" rx="2.6"/><path d="M12 8V4.4M9 12.8h.01M15 12.8h.01M9.6 16h4.8"/>', bars: '<path d="M4.4 19.6V11M9.6 19.6V6M14.8 19.6v-6M20 19.6V4"/>', globe: '<circle cx="12" cy="12" r="8.6"/><path d="M3.4 12h17.2M12 3.4c5 5.6 5 11.6 0 17.2M12 3.4c-5 5.6-5 11.6 0 17.2"/>', coin: '<circle cx="12" cy="12" r="8.6"/><circle cx="12" cy="12" r="5.2"/><path d="M12 9.6v4.8"/>', btc: '<circle cx="12" cy="12" r="8.8"/><path d="M9.6 7.8v8.4M9.6 7.8h3.2a2 2 0 0 1 0 4.1H9.6M9.6 11.9h3.8a2.1 2.1 0 0 1 0 4.3H9.6M11.4 6.2v1.6M11.4 16.2v1.6"/>', gem: '<path d="M12 3.2l5.6 9L12 15.4l-5.6-3.2zM6.4 14.4L12 20.8l5.6-6.4"/>', q: '<path d="M8.6 9a3.4 3.4 0 1 1 5 3c-1.2.7-1.6 1.3-1.6 2.6M12 18.4h.01"/>', rocket: '<path d="M12 3c3.6 2.6 4.6 6.6 3.6 11.4H8.4C7.4 9.6 8.4 5.6 12 3zM8.2 11.4L5 14.8v3l3.6-1.6M15.8 11.4l3.2 3.4v3l-3.6-1.6M12 17v4M12 9h.01"/>', card: '<rect x="3.4" y="5.6" width="17.2" height="12.8" rx="2.2"/><path d="M3.4 10h17.2M7 14.6h3.4"/>'
  };
  const BY = { '005930': 'phone', '035720': 'chat', '005380': 'car', '035420': 'search', '004370': 'bowl', '271560': 'cookie', '003490': 'plane', '090430': 'lip', '000270': 'car', '003230': 'bowl', '051900': 'lip', '278470': 'lip', '257720': 'lip', '097950': 'bowl', '323410': 'chat', '066570': 'film', '039130': 'plane',
    aapl: 'phone', tsla: 'car', googl: 'search', nflx: 'film', nke: 'shoe', sbux: 'cup', mcd: 'burger', ko: 'drink', dis: 'wand', ntdoy: 'pad', amzn: 'box', nvda: 'chip', amd: 'chip', intc: 'chip', mu: 'chip', avgo: 'chip', tsm: 'chip', qcom: 'chip', asml: 'chip', arm: 'chip', smci: 'chip', dell: 'chip', vrt: 'bolt', msft: 'bars', meta: 'chat', snap: 'chat', gme: 'pad', rblx: 'pad', sony: 'pad', tcehy: 'pad', coin: 'coin', mstr: 'btc', mara: 'btc', crcl: 'coin', lly: 'pill', mrna: 'pill', pfe: 'pill', nvo: 'pill', jnj: 'pill', ba: 'plane', joby: 'plane', abnb: 'star', uber: 'car', rivn: 'car', lcid: 'car', nio: 'car', race: 'car', tm: 'car', byddy: 'car', cvna: 'car', cost: 'bag', wmt: 'bag', cpng: 'box', baba: 'box', pdd: 'box', shop: 'bag', lulu: 'bag', lvmuy: 'bag', pep: 'drink', mnst: 'drink', cmg: 'bowl', v: 'card', pypl: 'card', sofi: 'card', jpm: 'bank', hood: 'bank', 'brk-b': 'bank', spot: 'note', amc: 'film', zm: 'film', xom: 'bolt', oklo: 'bolt', smr: 'bolt', lmt: 'shield', crwd: 'shield', rklb: 'rocket', duol: 'chat', pltr: 'search', orcl: 'bars', adbe: 'wand', crm: 'bars', snow: 'bars', ionq: 'chip', pton: 'shoe',
    btc: 'btc', eth: 'gem', doge: 'dog', shib: 'dog', gld: 'gem', uso: 'bolt' };
  const CAT = { 반도체: 'chip', 플랫폼: 'phone', 금융: 'bank', 자동차: 'car', 방산: 'shield', '2차전지': 'cell', 바이오: 'pill', '해운·조선': 'ship', '원전·전력': 'bolt', 엔터: 'note', 게임: 'pad', 소비재: 'bag', 로봇: 'bot', ETF: 'bars', 해외: 'globe', 코인: 'coin', 가상: 'q' };
  const icon = (m, w = 22) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[BY[m.id] || CAT[m.g] || 'q']}</svg>`;
  window.Play = { CROSS, RIVALS, QUESTS, table, near, icon };
})();
