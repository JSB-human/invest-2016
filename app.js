/* 2016 → 2026 영끌 투자 생존기 — AAA Studio Edition Engine */
(() => {
  'use strict';

  const svg = (d) => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICON = {
    play: svg('<path d="M8 5v14l11-7z" fill="currentColor"/>'),
    pause: svg('<path d="M8 5v14M16 5v14"/>'),
    music: svg('<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>'),
    musicOff: svg('<path d="M9 18V6l10-2v12M4 4l16 16"/>'),
    sound: svg('<path d="M4 9v6h4l5 4V5L8 9zM17 9a4 4 0 0 1 0 6"/>'),
    soundOff: svg('<path d="M4 9v6h4l5 4V5L8 9zM17 9l4 6M21 9l-4 6"/>')
  };
  const $ = (id) => document.getElementById(id);
  const Audio = window.GameAudio;
  const sfx = Audio.sfx;

  const TOTAL_MONTHS = 120;
  const START_CASH = 1000;

  // 밸런스 값은 여기서만 고친다 (만 원 단위)
  const BAL = {
    savings: [20, 25, 30],      // 매달 모으는 돈: 2016~18 / 2019~21 / 2022~
    diamondSavings: 10,
    bossReward: 300, bossMinInvested: 0.3, // 자산의 30% 이상을 투자한 채 버텨야 보상
    feverCash: 30, coin: 5, bill: 10,
    levExtra: 0.85, levFee: 0.008,         // 2배 모드: 추가 손익, 매달 이자
    shieldRefund: 0.5, shieldMonths: 4, shieldMonthsAnalyst: 6, shieldCd: 12, shieldCost: 0.03,
    restHp: 25, restCd: 6, restCost: 0.02,
    dividend: 0.005, rocket: 0.1, macro: 0.08, network: 60,
    grade: { SSS: 50000, S: 16000, A: 8000 }
  };

  const PERKS = {
    analyst: { id: 'analyst', badge: '애널리스트', name: '여의도 애널리스트' },
    beast:   { id: 'beast',   badge: '야수의 심장', name: '야수의 심장' },
    diamond: { id: 'diamond', badge: '다이아몬드', name: '다이아몬드 핸즈' }
  };

  const HOUSES = [
    { tier: 0, min: -Infinity, name: '신림동 고시원', short: '신림동 고시원' },
    { tier: 1, min: BAL.grade.A,      name: '원룸 오피스텔', short: '원룸 오피스텔' },
    { tier: 2, min: BAL.grade.S,     name: '한강뷰 레지던스', short: '한강뷰 레지던스' },
    { tier: 3, min: BAL.grade.SSS,     name: '여의도 펜트하우스', short: '여의도 펜트하우스' }
  ];

  const ASSET_DEFS = [
    { id: 'kospi',  name: '코스피200',  start: 20,  vol: 0.055 },
    { id: 'nasdaq', name: '나스닥100',  start: 50,  vol: 0.070 },
    { id: 'btc',    name: '비트코인',    start: 50,  vol: 0.165 },
    { id: 'apt',    name: '서울 아파트', start: 100, vol: 0.028 },
    { id: 'bond',   name: '달러·국채',  start: 20,  vol: 0.022 }
  ];

  const YEAR_DRIFT = {
    kospi:  [0.004, 0.010, -0.012, 0.005, 0.014, 0.003, -0.018, 0.008, 0.002, 0.008],
    nasdaq: [0.006, 0.011,  0.000, 0.013, 0.016, 0.011, -0.024, 0.018, 0.012, 0.009],
    btc:    [0.025, 0.060, -0.075, 0.020, 0.040, 0.010, -0.070, 0.030, 0.025, 0.008],
    apt:    [0.005, 0.008,  0.010, 0.007, 0.011, 0.012, -0.010, -0.004, 0.006, 0.006],
    bond:   [0.002, 0.001,  0.004, 0.003, 0.002, 0.001,  0.014,  0.005, 0.004, 0.003]
  };

  const EVENTS = [
    { m: 2,   type: 'bull', cut: false, title: '알파고 쇼크 · AI 기대감', text: '2016.03 알파고 쇼크! AI 기대감에 나스닥 기술주 급등', fx: { nasdaq: 0.14, kospi: 0.05 } },
    { m: 11,  type: 'bull', cut: false, title: '글로벌 산타랠리', text: '2016.12 미국 금리 불확실성 해소 · 글로벌 산타랠리!', fx: { kospi: 0.08, nasdaq: 0.09, btc: 0.22 } },
    { m: 22,  type: 'bull', cut: true,  title: '2017 비트코인 김프 광풍!', text: '2017.11 비트코인 김치프리미엄 폭등! 2,000만 원 돌파 임박', fx: { btc: 0.58, kospi: 0.06 } },
    { m: 24,  type: 'bear', cut: true,  title: '2018 박상기의 난 · 코인 쇼크', text: '2018.01 "박상기의 난" 거래소 폐쇄 발언! 비트코인 대폭락', fx: { btc: -0.44, bond: 0.05 } },
    { m: 33,  type: 'bear', cut: false, title: '검은 10월 · 미중 무역전쟁', text: '2018.10 미중 무역전쟁 격화 · 검은 10월 증시 급락', fx: { kospi: -0.15, nasdaq: -0.13, bond: 0.06 } },
    { m: 50,  type: 'bear', cut: true,  title: '2020 코로나 서킷브레이커!', text: '2020.03 코로나19 팬데믹! 글로벌 서킷브레이커 동시 발동', fx: { kospi: -0.24, nasdaq: -0.20, btc: -0.34, bond: 0.12 } },
    { m: 53,  type: 'bull', cut: true,  title: '동학개미운동 · V자 대반등!', text: '2020.06 동학개미운동 & 연준 무제한 양적완화! V자 급등', fx: { kospi: 0.20, nasdaq: 0.24, btc: 0.35, apt: 0.08 } },
    { m: 60,  type: 'bull', cut: true,  title: '코스피 3,000 돌파 · 영끌 불장!', text: '2021.01 사상 첫 삼천피 돌파! 영끌·빚투 불장 피버', fx: { kospi: 0.16, apt: 0.11, btc: 0.42 } },
    { m: 76,  type: 'bear', cut: true,  title: '2022 루나 폭락 · 자이언트스텝', text: '2022.05 루나·테라 붕괴 & 미 연준 빅스텝! 유동성 쇼크', fx: { btc: -0.42, nasdaq: -0.18, kospi: -0.14, apt: -0.07, bond: 0.11 } },
    { m: 86,  type: 'bull', cut: true,  title: '2023 챗GPT · 엔비디아 AI 불장!', text: '2023.03 챗GPT 열풍 & AI 반도체 어닝 서프라이즈!', fx: { nasdaq: 0.25, kospi: 0.10, btc: 0.26 } },
    { m: 96,  type: 'bull', cut: true,  title: '2024 비트코인 현물 ETF 승인!', text: '2024.01 미국 비트코인 현물 ETF 전격 승인! 기관 자금 유입', fx: { btc: 0.45, nasdaq: 0.12 } },
    { m: 103, type: 'bear', cut: false, title: '엔캐리 트레이드 청산 쇼크', text: '2024.08 엔캐리 청산 쇼크! 아시아 증시 일시 급락', fx: { kospi: -0.13, nasdaq: -0.10, bond: 0.08 } },
    { m: 111, type: 'bull', cut: true,  title: '2025 AI 에이전트 슈퍼사이클!', text: '2025.04 AI 에이전트 빅사이클! 빅테크·반도체 사상 최고치', fx: { nasdaq: 0.22, kospi: 0.14, btc: 0.28, apt: 0.07 } }
  ];

  const DILEMMAS = [
    {
      m: 18,
      title: '대학 동기의 은밀한 코인 찌라시',
      desc: '“야, 나만 아는 알트코인 곧 상장한대. 500만 원만 같이 넣자. 대박 아니면 휴지조각!”',
      choices: [
        {
          label: '500만 원 베팅! (55% 대박 +1,800만 / 45% 상폐)',
          cls: 'gbtn--gold',
          run: (s) => {
            if (s.cash < 500) return '현금이 부족해 베팅하지 못했습니다.';
            s.cash -= 500;
            if (Math.random() < 0.55) {
              s.cash += 1800; sfx.bull(); spawnCoins(26); sayComm('상장 빔 가즈아아!! +1,800만!');
              return '상장 빔 적중! +1,800만 원 현금 획득!';
            }
            s.hp = Math.max(0, s.hp - 15); sfx.crash(); sayComm('내 500만 원... 러그풀 당했다...');
            return '러그풀 당했다... 500만 원 증발 & 멘탈 -15';
          }
        },
        {
          label: '정중히 거절하고 안전하게 존버 (멘탈 +12)',
          cls: 'gbtn--cyan',
          run: (s) => { s.hp = Math.min(100, s.hp + 12); sfx.skill(); sayComm('안정 투자 최고! 멘탈 챙겼다.'); return '유혹을 이겨냈습니다! 멘탈 +12 회복'; }
        }
      ]
    },
    {
      m: 49,
      title: '2020년 초, 심상치 않은 전염병 속보',
      desc: '해외에서 원인 불명의 바이러스가 퍼지고 있다는 긴급 속보가 떴습니다. 미리 대응할까요?',
      choices: [
        {
          label: '긴급 방어막 5개월 장착 (-100만, 손실 절반 보상)',
          cls: 'gbtn--cyan',
          run: (s) => { s.cash = Math.max(0, s.cash - 100); s.shieldMonths = Math.max(s.shieldMonths, 5); sfx.skill(); sayComm('폭락 대비 방어막 풀가동!'); return '5개월 폭락 방어막 가동!'; }
        },
        {
          label: '공포에 살 총알 확보! 비상금 대출 +1,500만',
          cls: 'gbtn--purple',
          run: (s) => { s.cash += 1500; s.debt += 1500; sfx.buy(); sayComm('공포에 매수할 총알 장전 완료!'); return '총알 +1,500만 장전 완료!'; }
        }
      ]
    },
    {
      m: 73,
      title: '2022 금리 폭등기! 본업 풀야근 제안',
      desc: '시장이 흔들리는 가운데 회사에서 특별 프로젝트 야근 수당 +1,000만 원을 제안했습니다.',
      choices: [
        {
          label: '영혼을 갈아 야근한다 (+1,000만 현금 / 멘탈 -20)',
          cls: 'gbtn--gold',
          run: (s) => { s.cash += 1000; s.hp = Math.max(0, s.hp - 20); sfx.sell(); spawnCoins(22); sayComm('야근 수당 +1,000만 달달하다!'); return '야근 수당 +1,000만 입금! (멘탈 -20)'; }
        },
        {
          label: '워라밸 사수 & 리프레시 휴가 (멘탈 +30)',
          cls: 'gbtn--green',
          run: (s) => { s.hp = Math.min(100, s.hp + 30); sfx.skill(); sayComm('멘탈이 곧 생존 실력이다!'); return '푹 쉬고 멘탈 +30 회복!'; }
        }
      ]
    },
    {
      m: 98,
      title: '2024 AI 혁명! 막판 승부수',
      desc: '마지막 2년! AI 반도체와 비트코인 ETF로 시장이 뜨겁습니다. 어떻게 승부를 볼까요?',
      choices: [
        {
          label: '야수의 심장! 현금 절반으로 나스닥·비트코인 매수 (10% 덤)',
          cls: 'gbtn--gold',
          run: (s) => {
            const each = s.cash * 0.25;
            let got = 0;
            for (const id of ['nasdaq', 'btc']) {
              const a = s.assets[id];
              const n = Math.floor(each / a.price);
              if (n <= 0) continue;
              const cost = n * a.price;
              s.cash -= cost; a.costBasis += cost;
              a.qty += n + Math.floor(n * 0.1);
              got += n;
            }
            if (!got) return '현금이 모자라 한 주도 사지 못했습니다.';
            sfx.bull(); spawnCoins(26); sayComm('AI·코인 막판 풀악셀!!');
            return '나스닥과 비트코인을 덤까지 얹어 샀습니다!';
          }
        },
        {
          label: '대출 이자 감면 협상 (대출 30% 탕감 & 멘탈 +15)',
          cls: 'gbtn--cyan',
          run: (s) => {
            const cut = Math.round(s.debt * 0.3); s.debt -= cut;
            s.hp = Math.min(100, s.hp + 15); sfx.skill();
            return cut > 0 ? `대출 ${fmtMan(cut)} 감면 성공! 멘탈 +15` : '무대출 클린 상태! 멘탈 +15 회복';
          }
        }
      ]
    }
  ];

  const BOSS_WAVES = [
    { m: 24, name: '2018 박상기의 난 · 코인 빙하기', dur: 3 },
    { m: 50, name: '2020 코로나 서킷브레이커', dur: 4 },
    { m: 76, name: '2022 루나·자이언트스텝', dur: 4 }
  ];

  const CHAPTERS = {
    2017: '비트코인 광풍의 서막',
    2018: '코인 빙하기와 미중 무역전쟁',
    2019: '폭풍 전야의 반등장',
    2020: '팬데믹 쇼크와 동학개미운동',
    2021: '사상 첫 삼천피 · 영끌 불장',
    2022: '자이언트스텝 · 유동성의 겨울',
    2023: '챗GPT와 AI 반도체 혁명',
    2024: '비트코인 현물 ETF의 시대',
    2025: 'AI 에이전트 슈퍼사이클'
  };

  const RELIC_POOL = [
    { id: 'dividend', ico: '', name: '존버의 배당 반지', desc: '매월 보유 투자자산의 0.5%를 배당 현금으로 자동 입금!' },
    { id: 'macro',    ico: '', name: '단타 매크로 봇',   desc: '익절 시 수익 +8% 추가 보너스 & 피버 충전 +10%' },
    { id: 'vip',      ico: '', name: 'VIP 블랙카드',    desc: '대출 이자 50% 영구 감면 & 대출 한도 +2,000만 추가' },
    { id: 'magnet',   ico: '', name: '황금 자석',       desc: '금화·지폐가 손끝으로 자동 흡입되고 줍줍 현금 2배!' },
    { id: 'network',  ico: '', name: '여의도 황금 인맥', desc: '미래 뉴스를 4개월마다 사용 & 쓸 때마다 +60만 보너스' },
    { id: 'rocket',   ico: '', name: 'AI 로켓 부스터',  desc: '나스닥·비트코인이 오른 달, 내 수익의 10%를 현금으로 추가!' }
  ];
  const RELIC_DRAFT_MONTHS = [16, 40, 68, 92];

  const MISSIONS = [
    { id: 'm1', text: '아무 종목이나 첫 매수하기', rew: 100, check: (s) => Object.values(s.assets).some((a) => a.qty > 0) },
    { id: 'm2', text: '금화/지폐 3개 눌러서 줍기', rew: 100, check: (s) => s.coinsPicked >= 3 },
    { id: 'm3', text: '순자산 2,000만 원 돌파',   rew: 150, check: () => calcNetWorth() >= 2000 },
    { id: 'm4', text: '3달 연속 상승 달성',    rew: 200, check: (s) => s.combo >= 3 },
    { id: 'm5', text: '순자산 8,000만 원 돌파',   rew: 300, check: () => calcNetWorth() >= 8000 },
    { id: 'm6', text: '순자산 2억 원 돌파',       rew: 500, check: () => calcNetWorth() >= 20000 }
  ];

  // ---------- Game State ----------
  const state = {
    started: false,
    paused: false,
    waitingFirstBuy: false,
    ended: false,
    perk: 'analyst',
    betPct: 0.5,
    leverage: false,
    fearGreed: 50,
    inspectId: null,
    activeOrb: null,
    speed: 1,
    month: 0,
    cash: START_CASH,
    debt: 0,
    hp: 100,
    fever: 0,
    feverMonths: 0,
    combo: 0,
    maxCombo: 0,
    houseTier: 0,
    shieldMonths: 0,
    insiderCd: 0,
    shieldCd: 0,
    restCd: 0,
    bearTimer: 0,
    boss: null,
    coinsPicked: 0,
    missionIdx: 0,
    relics: new Set(),
    draftedMonths: new Set(),
    displayNet: START_CASH,
    lastNet: START_CASH,
    netHistory: [START_CASH],
    rivalNet: START_CASH,
    rivalHistory: [START_CASH],
    rewindLeft: 1,
    snapshots: [],
    assets: {},
    achievements: new Set(),
    triggeredEvents: new Set(),
    triggeredDilemmas: new Set()
  };

  function setHouseBackground(tier) {
    for (let i = 0; i < 4; i++) {
      const el = $(`bg-${i}`);
      if (el) el.classList.toggle('is-active', i === tier);
    }
  }

  function initAssets() {
    state.assets = {};
    for (const def of ASSET_DEFS) {
      const hist = [];
      let p = def.start;
      for (let i = 0; i < 16; i++) {
        p = Math.max(2, p * (1 + (Math.random() - 0.5) * 0.03));
        hist.push(p);
      }
      hist[hist.length - 1] = def.start;
      state.assets[def.id] = { ...def, price: def.start, prevPrice: def.start, chg: 0, qty: 0, costBasis: 0, history: hist };
    }
  }

  function resetGame() {
    state.started = true;
    state.paused = true;
    state.waitingFirstBuy = true;
    state.ended = false;
    state.speed = 1;
    state.month = 0;
    state.cash = START_CASH;
    state.debt = 0;
    state.hp = 100;
    state.fever = 0;
    state.feverMonths = 0;
    state.combo = 0;
    state.maxCombo = 0;
    state.houseTier = 0;
    state.shieldMonths = 0;
    state.insiderCd = 0;
    state.shieldCd = 0;
    state.restCd = 0;
    state.bearTimer = 0;
    state.boss = null;
    state.leverage = false;
    state.fearGreed = 50;
    state.inspectId = null;
    state.activeOrb = null;
    state.coinsPicked = 0;
    state.missionIdx = 0;
    state.relics.clear();
    state.draftedMonths.clear();
    state.displayNet = START_CASH;
    state.lastNet = START_CASH;
    state.netHistory = [START_CASH];
    state.rivalNet = START_CASH;
    state.rivalHistory = [START_CASH];
    state.rewindLeft = 1;
    state.snapshots = [];
    $('cd-rw').textContent = '1회';
    $('sk-rewind').disabled = true;
    state.achievements.clear();
    state.triggeredEvents.clear();
    state.triggeredDilemmas.clear();
    coins.length = 0;
    sparks.length = 0;
    rainDrops.length = 0;
    document.body.classList.remove('is-fever', 'is-bear', 'is-lev');
    document.body.classList.add('is-onboarding');
    setHouseBackground(0);

    initAssets();
    buildMarketCards();
    setBreaking('neutral', '먼저 아래 5개 자산 중 원하는 종목을 [매수]하면 2016년 장세가 시작됩니다! (차트 클릭 시 상세 호가창)');
    $('hud-perk').textContent = PERKS[state.perk].badge;
    $('start-overlay').hidden = true;
    $('dilemma-overlay').hidden = true;
    $('end-overlay').hidden = true;
    $('boss-bar').hidden = true;
    $('relic-overlay').hidden = true;
    $('chart-overlay').hidden = true;
    $('flash-orb').hidden = true;
    $('btn-lev').classList.remove('is-on');
    $('btn-lev').textContent = '2배 OFF';
    $('btn-pause').innerHTML = ICON.play;
    $('btn-spd').textContent = '1×';
    renderRelics();
    renderMission();

    Audio.setMood('normal');
    Audio.startBGM();
    sfx.skill();
    setPortrait('bull', '첫 투자 시작');
    $('comm-txt').textContent = '종잣돈 1,000만 원! 아래에서 원하는 종목을 먼저 [매수]하면 시간이 흐릅니다 ';
    renderHUD();
    renderMarketCards();
  }

  // ---------- Helpers ----------
  function fmtMan(val) {
    const sign = val < 0 ? '-' : '';
    const v = Math.abs(Math.round(val));
    if (v >= 10000) {
      const eok = Math.floor(v / 10000);
      const rem = v % 10000;
      return rem > 0 ? `${sign}${eok}억 ${rem.toLocaleString()}만` : `${sign}${eok}억`;
    }
    return `${sign}${v.toLocaleString()}만`;
  }
  function fmtDate(m) {
    const y = 2016 + Math.floor(m / 12);
    const mo = (m % 12) + 1;
    return `${y}.${String(mo).padStart(2, '0')}`;
  }
  function calcNetWorth() {
    let holdings = 0;
    for (const id in state.assets) holdings += state.assets[id].qty * state.assets[id].price;
    return state.cash + holdings - state.debt;
  }
  function investedShare() {
    let h = 0;
    for (const id in state.assets) h += state.assets[id].qty * state.assets[id].price;
    return h / Math.max(1, state.cash + h);
  }
  const shieldCost = () => Math.max(100, Math.round(calcNetWorth() * BAL.shieldCost / 10) * 10);
  const restCost = () => Math.max(100, Math.round(calcNetWorth() * BAL.restCost / 10) * 10);
  function getHouse(net) {
    let h = HOUSES[0];
    for (const item of HOUSES) if (net >= item.min) h = item;
    return h;
  }
  function getRank(net) {
    if (net >= 100000) return '워렌 버핏 초월';
    if (net >= BAL.grade.SSS) return '투자의 신';
    if (net >= BAL.grade.S) return '슈퍼개미';
    if (net >= BAL.grade.A) return '여의도 고수';
    if (net >= 2000)   return '전업 도전자';
    return '주린이';
  }

  // ---------- FX, Live Character Portrait Comm, Cut-Ins, Achievements ----------
  function setPortrait(mood = 'bull', tagText = null) {
    const img = $('portrait-img');
    const tag = $('comm-tag');
    if (img) img.src = mood === 'bear' ? './assets/char-bear.jpg' : './assets/char-bull.jpg';
    if (tag) {
      tag.textContent = tagText || (
        state.feverMonths > 0 ? '피버 진행 중' :
        mood === 'bear' ? '위기 경보' : '트레이더'
      );
    }
  }

  function sayComm(text, mood = null) {
    const m = mood || (state.bearTimer > 0 ? 'bear' : 'bull');
    setPortrait(m);
    $('comm-txt').textContent = text;
  }

  let chapTimer = null;
  function showChapter(year) {
    const sub = CHAPTERS[year];
    if (!sub) return;
    const el = $('chapter-splash');
    $('ch-year').textContent = `${year}년`;
    $('ch-sub').textContent = sub;
    el.hidden = false;
    el.style.animation = 'none';
    void el.offsetWidth;
    el.style.animation = '';
    clearTimeout(chapTimer);
    chapTimer = setTimeout(() => { el.hidden = true; }, 2650);
  }

  function saveSnapshot() {
    const assetCopy = {};
    for (const id in state.assets) {
      const a = state.assets[id];
      assetCopy[id] = { price: a.price, prevPrice: a.prevPrice, chg: a.chg, qty: a.qty, costBasis: a.costBasis, history: a.history.slice() };
    }
    state.snapshots.push({
      month: state.month, cash: state.cash, debt: state.debt, hp: state.hp,
      fever: state.fever, combo: state.combo, lastNet: state.lastNet,
      rivalNet: state.rivalNet, netHistory: state.netHistory.slice(),
      rivalHistory: state.rivalHistory.slice(), assets: assetCopy
    });
    if (state.snapshots.length > 4) state.snapshots.shift();
  }

  function rewindTime() {
    if (!state.started || state.ended || state.rewindLeft <= 0 || state.snapshots.length === 0) return;
    const snap = state.snapshots[0]; // ~3 months ago
    state.rewindLeft -= 1;
    state.snapshots = [];
    state.month = snap.month;
    state.cash = snap.cash;
    state.debt = snap.debt;
    state.hp = Math.max(snap.hp, 45);
    state.fever = snap.fever;
    state.combo = snap.combo;
    state.lastNet = snap.lastNet;
    state.rivalNet = snap.rivalNet;
    state.netHistory = snap.netHistory.slice();
    state.rivalHistory = snap.rivalHistory.slice();
    for (const id in snap.assets) Object.assign(state.assets[id], snap.assets[id]);
    for (const m of [...state.triggeredEvents]) if (m > state.month) state.triggeredEvents.delete(m);
    state.boss = null;
    $('boss-bar').hidden = true;
    document.body.classList.remove('is-bear');
    sfx.levelUp();
    triggerCutIn('타임머신', `${fmtDate(state.month)}로 시간을 되돌렸습니다!`, 'bear');
    sayComm('타임머신 가동! 과거로 돌아와 위기를 피했다!', 'bull');
    renderHUD();
    renderMarketCards();
    renderChartModal();
  }

  let cutinTimer = null;
  function triggerCutIn(kicker, title, mode = 'bull') {
    const el = $('cutin');
    el.className = `cutin ${mode === 'bear' ? 'is-bear' : mode === 'gold' ? 'is-gold' : ''}`;
    $('cutin-kicker').textContent = kicker;
    $('cutin-title').textContent = title;
    el.hidden = false;
    const band = el.querySelector('.cutin__band');
    band.style.animation = 'none';
    void band.offsetWidth;
    band.style.animation = '';
    clearTimeout(cutinTimer);
    cutinTimer = setTimeout(() => { el.hidden = true; }, 1680);
  }

  let achTimer = null;
  function unlockAch(id, title) {
    if (state.achievements.has(id)) return;
    state.achievements.add(id);
    sfx.ach();
    const el = $('ach-banner');
    $('ach-title').textContent = title;
    el.hidden = false;
    el.style.animation = 'none';
    void el.offsetWidth;
    el.style.animation = '';
    clearTimeout(achTimer);
    achTimer = setTimeout(() => { el.hidden = true; }, 2850);
  }

  function showToast(msg) {
    const box = $('toast-box');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 250ms ease';
      setTimeout(() => el.remove(), 260);
    }, 2600);
  }

  function floatText(msg, color = '#fbbf24', x = window.innerWidth * 0.5, y = 200) {
    const el = document.createElement('div');
    el.className = 'float-txt';
    el.textContent = msg;
    el.style.color = color;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    $('fx-layer').appendChild(el);
    setTimeout(() => el.remove(), 1020);
  }

  function shakeScreen() {
    const root = $('game-root');
    root.classList.remove('shake');
    void root.offsetWidth;
    root.classList.add('shake');
  }

  function setBreaking(mode, text) {
    const bar = $('breaking-bar');
    bar.classList.remove('bull', 'bear');
    if (mode === 'bull') bar.classList.add('bull');
    if (mode === 'bear') bar.classList.add('bear');
    $('breaking-txt').textContent = text;
  }

  function addFever(amount) {
    if (state.feverMonths > 0) return;
    const mult = state.perk === 'beast' ? 1.5 : 1;
    state.fever = Math.min(100, state.fever + amount * mult);
    if (state.fever >= 100) {
      state.fever = 100;
      state.feverMonths = 6;
      document.body.classList.add('is-fever');
      document.body.classList.remove('is-bear');
      Audio.setMood('fever');
      sfx.feverStart();
      triggerCutIn('피버 시작', '6개월간 황금 불장 피버! (월 배당 +30만)', 'gold');
      spawnCoins(30);
      spawnFirework();
      sayComm('피버 타임 발동!! 돈이 복사된다!!');
      unlockAch('fever_master', '골든 피버 발동!');
    }
  }

  // ---------- Market Cards ----------
  const BADGE = {
    kospi: 'K', nasdaq: 'N', btc: '₿', bond: '$',
    apt: '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path fill-rule="evenodd" d="M4 21V7l8-4v18zm9 0V9h7v12zM6.500 9v2h3V9zm0 4v2h3v-2zm0 4v2h3v-2zm9-5v2h2v-2zm0 4v2h2v-2z"/></svg>'
  };
  function buildMarketCards() {
    const deck = $('market-deck');
    deck.innerHTML = '';
    ASSET_DEFS.forEach((def, idx) => {
      const card = document.createElement('article');
      card.className = 'acard';
      card.id = `card-${def.id}`;
      card.innerHTML = `
        <span class="badge badge--${def.id}" aria-hidden="true">${BADGE[def.id]}</span>
        <div class="acard__top">
          <span class="acard__name" id="nm-${def.id}">${def.name}</span>
          <div>
            <span class="acard__price mono" id="pr-${def.id}"></span>
            <span class="acard__chg mono" id="ch-${def.id}">0.0%</span>
          </div>
        </div>
        <canvas class="spark" id="sp-${def.id}" width="220" height="44"></canvas>
        <div class="acard__hold mono">
          <span id="hd-${def.id}">보유 0주</span>
          <strong id="pn-${def.id}">-</strong>
        </div>
        <div class="acard__btns">
          <button class="tbtn tbtn--buy" data-act="buy" data-id="${def.id}" type="button">매수<span class="key-hint"> [${idx + 1}]</span></button>
          <button class="tbtn tbtn--sell" id="sb-${def.id}" data-act="sell" data-id="${def.id}" type="button">매도</button>
        </div>
      `;
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        card.style.setProperty('--rx', `${(0.5 - py) * 14}deg`);
        card.style.setProperty('--ry', `${(px - 0.5) * 14}deg`);
        card.style.setProperty('--mx', `${px * 100}%`);
        card.style.setProperty('--my', `${py * 100}%`);
      });
      card.addEventListener('pointerleave', () => {
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
      });
      deck.appendChild(card);
    });

    deck.onclick = (e) => {
      const btn = e.target.closest('button[data-act]');
      if (btn) {
        if (!state.started || state.ended) return;
        const id = btn.dataset.id;
        const rect = btn.getBoundingClientRect();
        if (btn.dataset.act === 'buy') buyAsset(id, rect.left + rect.width / 2, rect.top);
        else sellAsset(id, rect.left + rect.width / 2, rect.top);
        return;
      }
      const card = e.target.closest('.acard');
      if (card && state.started && !state.ended) {
        openChartModal(card.id.replace('card-', ''));
      }
    };
  }

  // ---------- Pro Candlestick & Live Orderbook Modal ----------
  function openChartModal(id) {
    state.inspectId = id;
    $('chart-overlay').hidden = false;
    renderChartModal();
    sfx.skill();
  }

  function renderChartModal() {
    if (!state.inspectId || $('chart-overlay').hidden) return;
    const a = state.assets[state.inspectId];
    if (!a) return;
    $('cm-title').textContent = a.name;
    $('cm-price').textContent = `${fmtMan(a.price)} 원`;
    const pct = (a.chg * 100).toFixed(1);
    const chgEl = $('cm-chg');
    chgEl.textContent = `${a.chg >= 0 ? '+' : '-'}${Math.abs(pct)}%`;
    chgEl.style.color = a.chg >= 0 ? '#ff6b81' : '#38bdf8';

    const avg = a.qty > 0 ? a.costBasis / a.qty : 0;
    $('cm-hold').textContent = a.qty > 0
      ? `보유 ${a.qty}주 · 평가 ${fmtMan(a.qty * a.price)} · 평단 ${fmtMan(avg)}원`
      : '보유 0주 · 차트를 보고 타이밍을 노려보세요!';

    // Draw large Pro Candlestick + Moving Average Chart
    const cv = $('cm-canvas');
    const ctx = cv.getContext('2d');
    // 화면에 보이는 크기 그대로 그려야 좁은 폰에서 글자와 봉이 찌그러지지 않는다
    const w = cv.clientWidth || 540, h = cv.clientHeight || 230;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const hist = a.history;
    let min = Infinity, max = -Infinity;
    for (const v of hist) { if (v < min) min = v; if (v > max) max = v; }
    if (avg > 0) { min = Math.min(min, avg); max = Math.max(max, avg); }
    const span = Math.max(0.1, max - min);
    const pad = 20;

    // Grid lines
    ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 1;
    for (let g = 0; g < 4; g++) {
      const gy = pad + (g / 3) * (h - pad * 2);
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
    }

    // Avg buy price dashed line
    if (avg > 0) {
      const ay = h - pad - ((avg - min) / span) * (h - pad * 2);
      ctx.save();
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(0, ay); ctx.lineTo(w, ay); ctx.stroke();
      ctx.fillStyle = '#fbbf24'; ctx.font = '700 11px "Pretendard Variable", Pretendard, sans-serif';
      ctx.fillText(`평단 ${fmtMan(avg)}`, 10, ay - 5);
      ctx.restore();
    }

    // Candlesticks
    const stepX = (w - 36) / Math.max(1, hist.length - 1);
    for (let i = 1; i < hist.length; i++) {
      const x = 18 + i * stepX;
      const y1 = h - pad - ((hist[i - 1] - min) / span) * (h - pad * 2);
      const y2 = h - pad - ((hist[i] - min) / span) * (h - pad * 2);
      const up = hist[i] >= hist[i - 1];
      ctx.strokeStyle = up ? '#ff4757' : '#38bdf8';
      ctx.fillStyle = up ? '#ff4757' : '#38bdf8';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(x, Math.min(y1, y2) - 6); ctx.lineTo(x, Math.max(y1, y2) + 6); ctx.stroke();
      ctx.fillRect(x - 5, Math.min(y1, y2), 10, Math.max(3, Math.abs(y2 - y1)));
    }

    // Simulated Live Orderbook (4 asks + 4 bids)
    const book = $('cm-book');
    book.innerHTML = '';
    for (let i = 4; i >= 1; i--) {
      const p = Math.round((a.price * (1 + i * 0.008)) * 10) / 10;
      const qty = Math.floor(15 + Math.random() * 85);
      book.innerHTML += `<div class="ob-row ob-ask"><span class="ob-bar" style="width:${qty}%"></span><span>${fmtMan(p)}</span><span>${qty}주</span></div>`;
    }
    for (let i = 1; i <= 4; i++) {
      const p = Math.max(1, Math.round((a.price * (1 - i * 0.008)) * 10) / 10);
      const qty = Math.floor(15 + Math.random() * 85);
      book.innerHTML += `<div class="ob-row ob-bid"><span class="ob-bar" style="width:${qty}%"></span><span>${fmtMan(p)}</span><span>${qty}주</span></div>`;
    }
  }

  // ---------- Flash Opportunity Orbs ----------
  const ORB_EVENTS = [
    { txt: '공모주 따상 청약! (+200만)', run: () => { state.cash += 200; return '공모주 따상 적중! +200만 원!'; } },
    { txt: '긴급 에어드랍 줍기! (+150만)', run: () => { state.cash += 150; addFever(18); return '에어드랍 +150만 & 피버 +18%!'; } },
    { txt: '무료 폭락 방어막 3개월!', run: () => { state.shieldMonths += 3; return '무료 폭락 방어막 +3개월 장착!'; } },
    { txt: '피버 부스터 +35% 충전!', run: () => { addFever(35); return '피버 게이지 +35% 급충전!'; } }
  ];
  let orbTimeout = null;
  function spawnFlashOrb() {
    const pick = ORB_EVENTS[Math.floor(Math.random() * ORB_EVENTS.length)];
    state.activeOrb = pick;
    const el = $('flash-orb');
    $('orb-txt').textContent = pick.txt;
    el.hidden = false;
    sfx.alert();
    clearTimeout(orbTimeout);
    orbTimeout = setTimeout(() => { el.hidden = true; state.activeOrb = null; }, 5800);
  }

  function renderRelics() {
    const tray = $('relic-tray');
    tray.innerHTML = '';
    for (const id of state.relics) {
      const r = RELIC_POOL.find((x) => x.id === id);
      if (!r) continue;
      const el = document.createElement('span');
      el.className = 'relic-pill';
      el.title = r.desc;
      el.textContent = r.name;
      tray.appendChild(el);
    }
  }

  function openRelicDraft() {
    const avail = RELIC_POOL.filter((r) => !state.relics.has(r.id));
    if (avail.length === 0) return;
    state.paused = true;
    sfx.levelUp();
    const picks = avail.sort(() => Math.random() - 0.5).slice(0, 3);
    const box = $('relic-choices');
    box.innerHTML = '';
    for (const r of picks) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'relic-btn';
      btn.innerHTML = `<strong>${r.name}</strong><small>${r.desc}</small>`;
      btn.onclick = () => {
        state.relics.add(r.id);
        $('relic-overlay').hidden = true;
        state.paused = false;
        renderRelics();
        sfx.ach();
        spawnCoins(18);
        showToast(`아이템 장착: ${r.name}`);
        sayComm(`${r.name} 장착 완료! 시너지 폭발한다!`, 'bull');
        renderHUD();
      };
      box.appendChild(btn);
    }
    $('relic-overlay').hidden = false;
  }

  function renderMission() {
    const card = $('mission-card');
    if (!state.started || state.missionIdx >= MISSIONS.length) {
      card.hidden = true;
      return;
    }
    const m = MISSIONS[state.missionIdx];
    $('mission-txt').textContent = m.text;
    $('mission-rew').textContent = `보상: +${fmtMan(m.rew)} 원`;
    card.hidden = false;
  }

  function checkMission() {
    if (!state.started || state.ended || state.missionIdx >= MISSIONS.length) return;
    const m = MISSIONS[state.missionIdx];
    if (m.check(state)) {
      state.cash += m.rew;
      state.missionIdx += 1;
      addFever(18);
      sfx.ach();
      spawnCoins(18);
      floatText(`미션 클리어! +${fmtMan(m.rew)}`, '#38bdf8', window.innerWidth * 0.72, 160);
      showToast(`미션 완료 [${m.text}] → +${fmtMan(m.rew)} 원 획득!`);
      renderMission();
      renderHUD();
    }
  }

  function loadHallOfFame() {
    try {
      const raw = localStorage.getItem('invest2016_best');
      if (!raw) return;
      const best = JSON.parse(raw);
      $('hof-best').textContent = `${fmtMan(best.net)} 원 (${best.grade} · ${best.house})`;
      $('hof-strip').hidden = false;
    } catch (_) {}
  }

  function saveHallOfFame(net, grade, houseShort) {
    try {
      const raw = localStorage.getItem('invest2016_best');
      const prev = raw ? JSON.parse(raw) : null;
      if (!prev || net > prev.net) {
        localStorage.setItem('invest2016_best', JSON.stringify({ net, grade, house: houseShort }));
        loadHallOfFame();
      }
    } catch (_) {}
  }

  function buyAsset(id, cx, cy) {
    const a = state.assets[id];
    if (state.cash < a.price) {
      showToast('현금이 부족합니다! 대출하거나 다른 자산을 매도하세요.');
      sfx.crash();
      return;
    }
    const budget = state.betPct >= 1 ? state.cash : Math.max(a.price, state.cash * state.betPct);
    const qty = Math.max(1, Math.floor(Math.min(state.cash, budget) / a.price));
    const cost = qty * a.price;
    if (cost > state.cash) return;
    state.cash -= cost;
    a.qty += qty;
    a.costBasis += cost;
    sfx.buy();
    floatText(`+${qty}주 매수`, '#ff6b81', cx, cy);
    if (state.waitingFirstBuy) {
      state.waitingFirstBuy = false;
      state.paused = false;
      document.body.classList.remove('is-onboarding');
      $('btn-pause').innerHTML = ICON.pause;
      sayComm('좋아요! 이제 시간이 흐릅니다. [미래 뉴스]를 눌러 다음 이벤트를 미리 확인해보세요!', 'bull');
    }
    renderHUD();
    renderMarketCards();
    renderChartModal();
    checkMission();
  }

  function sellAsset(id, cx, cy) {
    const a = state.assets[id];
    if (a.qty <= 0) { showToast(`${a.name} 보유 수량이 없습니다.`); return; }
    const proceeds = a.qty * a.price;
    const profit = proceeds - a.costBasis;
    const bonus = (profit > 0 && state.relics.has('macro')) ? Math.round(profit * BAL.macro) : 0;
    state.cash += proceeds + bonus;
    a.qty = 0;
    a.costBasis = 0;
    sfx.sell();
    if (profit > 0) {
      spawnCoins(Math.min(24, 6 + Math.floor(profit / 150)));
      floatText(`+${fmtMan(profit + bonus)} 익절!`, '#fbbf24', cx, cy);
      addFever(Math.min(28, 8 + Math.floor(profit / 200)) + (state.relics.has('macro') ? 10 : 0));
      sayComm(`+${fmtMan(profit + bonus)} 익절 완료! 수익 달달하다!`, 'bull');
      unlockAch('first_profit', '첫 익절 성공!');
    } else {
      floatText(`${fmtMan(profit)} 손절`, '#38bdf8', cx, cy);
      sayComm('과감한 손절도 실력이다...');
    }
    renderHUD();
    renderMarketCards();
    renderChartModal();
    checkMission();
  }

  function renderSparkline(a) {
    const cv = $(`sp-${a.id}`);
    if (!cv) return;
    const ctx = cv.getContext('2d');
    const w = cv.width, h = cv.height;
    ctx.clearRect(0, 0, w, h);
    const hist = a.history;
    if (hist.length < 2) return;
    let min = Infinity, max = -Infinity;
    for (const v of hist) { if (v < min) min = v; if (v > max) max = v; }
    const span = Math.max(0.01, max - min);
    const pad = 5;
    const up = a.chg >= 0;

    let lx = 0, ly = 0;
    // Mini candlestick bars behind trend line
    const barW = Math.max(3, (w - 16) / hist.length - 2);
    for (let i = 1; i < hist.length; i++) {
      const x = (i / (hist.length - 1)) * (w - 8) + 4;
      const y1 = h - pad - ((hist[i - 1] - min) / span) * (h - pad * 2);
      const y2 = h - pad - ((hist[i] - min) / span) * (h - pad * 2);
      ctx.fillStyle = hist[i] >= hist[i - 1] ? 'rgba(255, 71, 87, 0.42)' : 'rgba(56, 189, 248, 0.42)';
      ctx.fillRect(x - barW * 0.5, Math.min(y1, y2) - 1, barW, Math.max(2.5, Math.abs(y2 - y1) + 2));
    }

    ctx.beginPath();
    hist.forEach((v, i) => {
      const x = (i / (hist.length - 1)) * (w - 8) + 4;
      const y = h - pad - ((v - min) / span) * (h - pad * 2);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      lx = x; ly = y;
    });
    ctx.strokeStyle = up ? '#ff5e78' : '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.lineTo(lx, h); ctx.lineTo(4, h); ctx.closePath();
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, up ? 'rgba(255,71,87,0.34)' : 'rgba(56,189,248,0.34)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad; ctx.fill();

    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(lx, ly, 3, 0, Math.PI * 2); ctx.fill();
  }

  function renderMarketCards() {
    for (const def of ASSET_DEFS) {
      const a = state.assets[def.id];
      const card = $(`card-${def.id}`);
      if (!card) continue;
      card.classList.toggle('up', a.chg > 0.005);
      card.classList.toggle('down', a.chg < -0.005);
      card.classList.toggle('has-pos', a.qty > 0);

      // Surge / Dip instant opportunity tags
      const nmEl = $(`nm-${def.id}`);
      if (nmEl) {
        const tag = a.chg >= 0.09 ? '<span class="card-tag card-tag--hot">급등</span>'
          : a.chg <= -0.08 ? '<span class="card-tag card-tag--dip">저점</span>' : '';
        nmEl.innerHTML = `${def.name}${tag}`;
      }

      $(`pr-${def.id}`).textContent = `${fmtMan(a.price)}원`;
      const chEl = $(`ch-${def.id}`);
      const pct = (a.chg * 100).toFixed(1);
      chEl.textContent = `${a.chg >= 0 ? '+' : '-'}${Math.abs(pct)}%`;
      chEl.className = `acard__chg mono ${a.chg >= 0 ? 'up' : 'down'}`;

      const hdEl = $(`hd-${def.id}`);
      const pnEl = $(`pn-${def.id}`);
      const sbEl = $(`sb-${def.id}`);
      if (a.qty > 0) {
        const val = a.qty * a.price;
        const profit = val - a.costBasis;
        const pnlPct = a.costBasis > 0 ? (profit / a.costBasis) * 100 : 0;
        hdEl.textContent = `${a.qty}주 (${fmtMan(val)})`;
        pnEl.textContent = `${pnlPct >= 0 ? '+' : ''}${pnlPct.toFixed(1)}%`;
        pnEl.style.color = pnlPct >= 0 ? '#ff6b81' : '#38bdf8';
        if (sbEl) sbEl.textContent = profit >= 0 ? `+${fmtMan(profit)}` : `${fmtMan(profit)}`;
      } else {
        hdEl.textContent = '보유 0주';
        pnEl.textContent = '-';
        pnEl.style.color = '#94a3b8';
        if (sbEl) sbEl.textContent = '매도';
      }
      renderSparkline(a);
    }
  }

  function renderHUD() {
    const net = calcNetWorth();
    const roi = ((net - START_CASH) / START_CASH) * 100;
    const house = getHouse(net);

    $('hud-date').textContent = fmtDate(state.month);
    $('year-prog-fill').style.width = `${Math.min(100, (state.month / TOTAL_MONTHS) * 100)}%`;
    $('hud-house').textContent = house.name;
    const rankEl = $('rank-pill');
    if (rankEl) rankEl.textContent = getRank(net);

    const rivalEl = $('rival-pill');
    if (rivalEl && state.rivalNet > 0) {
      const diffPct = Math.round(((net - state.rivalNet) / state.rivalNet) * 100);
      rivalEl.textContent = `AI 대비 ${diffPct >= 0 ? '+' : ''}${diffPct}%`;
      rivalEl.className = `rival-pill ${diffPct >= 0 ? 'win' : 'lose'}`;
    }

    $('cd-rw').textContent = state.rewindLeft > 0 ? `${state.rewindLeft}회` : '사용함';
    $('sk-rewind').disabled = state.rewindLeft <= 0 || state.snapshots.length === 0 || !state.started || state.ended;

    const hpClamped = Math.max(0, Math.min(100, Math.round(state.hp)));
    $('hp-fill').style.width = `${hpClamped}%`;
    $('hp-num').textContent = hpClamped;

    const fevPct = state.feverMonths > 0 ? Math.round((state.feverMonths / 6) * 100) : Math.round(state.fever);
    $('fever-fill').style.width = `${fevPct}%`;
    $('fever-num').textContent = state.feverMonths > 0 ? 'ON' : `${fevPct}%`;

    const roiEl = $('net-roi');
    roiEl.textContent = `${roi >= 0 ? '+' : ''}${roi.toFixed(1)}%`;
    roiEl.className = `net-roi mono ${roi >= 0 ? 'up' : 'down'}`;

    $('cash-val').textContent = fmtMan(state.cash);
    $('debt-val').textContent = state.debt > 0 ? fmtMan(state.debt) : '0원';

    // Cash vs Holdings Allocation Bar
    let invVal = 0;
    for (const id in state.assets) invVal += state.assets[id].qty * state.assets[id].price;
    const gross = Math.max(1, state.cash + invVal);
    $('alloc-cash').style.width = `${Math.round((state.cash / gross) * 100)}%`;
    $('alloc-inv').style.width = `${Math.round((invVal / gross) * 100)}%`;

    const comboEl = $('combo-pill');
    if (state.feverMonths > 0) {
      comboEl.hidden = false;
      comboEl.textContent = `피버 ${state.feverMonths}개월`;
    } else if (state.combo >= 2) {
      comboEl.hidden = false;
      comboEl.textContent = `${state.combo}연속 상승`;
    } else {
      comboEl.hidden = true;
    }

    // Fear & Greed Sentiment Chip
    const fg = Math.round(state.fearGreed);
    const fgEl = $('fg-chip');
    fgEl.classList.remove('fear', 'greed');
    if (fg <= 32) { fgEl.textContent = `공포 ${fg}`; fgEl.classList.add('fear'); }
    else if (fg >= 68) { fgEl.textContent = `탐욕 ${fg}`; fgEl.classList.add('greed'); }
    else { fgEl.textContent = `중립 ${fg}`; }

    $('cd-in').textContent = state.insiderCd > 0 ? `${state.insiderCd}개월` : '사용 가능';
    $('sk-insider').disabled = state.insiderCd > 0 || !state.started || state.ended;
    $('sk-hedge').innerHTML = state.shieldMonths > 0
      ? `방어중 <small>${state.shieldMonths}개월</small>`
      : `방어막 <small>${state.shieldCd > 0 ? `${state.shieldCd}개월 뒤` : `-${fmtMan(shieldCost())}`}</small>`;
    $('sk-hedge').disabled = !state.started || state.ended || state.shieldMonths > 0 || state.shieldCd > 0;
    $('sk-rest').innerHTML = `멘탈 +${BAL.restHp} <small>${state.restCd > 0 ? `${state.restCd}개월 뒤` : `-${fmtMan(restCost())}`}</small>`;
    $('sk-rest').disabled = !state.started || state.ended || state.restCd > 0;
    $('btn-repay').disabled = state.debt <= 0 || state.cash <= 0;
  }

  // ---------- Monthly Simulation Tick ----------
  function stepMonth() {
    if (!state.started || state.paused || state.ended) return;

    saveSnapshot();
    state.month += 1;
    if (state.month > 0 && state.month % 12 === 0) showChapter(2016 + Math.floor(state.month / 12));
    if (state.insiderCd > 0) state.insiderCd -= 1;
    if (state.shieldMonths > 0) state.shieldMonths -= 1;
    if (state.shieldCd > 0) state.shieldCd -= 1;
    if (state.restCd > 0) state.restCd -= 1;

    if (state.feverMonths > 0) {
      state.cash += BAL.feverCash;
      spawnCoins(8);
      spawnFirework();
      state.feverMonths -= 1;
      if (state.feverMonths === 0) {
        state.fever = 0;
        document.body.classList.remove('is-fever');
        Audio.setMood('normal');
      }
    }

    const yearIdx = Math.min(9, Math.floor((state.month - 1) / 12));
    const baseSalary = BAL.savings[yearIdx < 3 ? 0 : yearIdx < 6 ? 1 : 2];
    state.cash += baseSalary + (state.perk === 'diamond' ? BAL.diamondSavings : 0);

    // Relic: Dividend Ring (monthly dividend from holdings)
    if (state.relics.has('dividend')) {
      let holdSum = 0;
      for (const id in state.assets) holdSum += state.assets[id].qty * state.assets[id].price;
      const divCash = Math.round(holdSum * BAL.dividend);
      if (divCash > 0) state.cash += divCash;
    }

    const baseRate = (yearIdx === 6 || yearIdx === 7) ? 0.011 : 0.006;
    const rate = state.relics.has('vip') ? baseRate * 0.5 : baseRate;
    if (state.debt > 0) {
      const interest = Math.round(state.debt * rate);
      state.cash -= interest;
      if (state.cash < 0) { state.debt += Math.abs(state.cash); state.cash = 0; }
    }

    // Boss Wave Progression & Start
    if (state.boss) {
      state.boss.left -= 1;
      if (state.boss.left <= 0) {
        const clearedName = state.boss.name;
        state.boss = null;
        $('boss-bar').hidden = true;
        const brave = investedShare() >= BAL.bossMinInvested;
        if (brave) state.cash += BAL.bossReward;
        addFever(brave ? 40 : 10);
        sfx.levelUp();
        spawnCoins(26);
        spawnFirework();
        triggerCutIn('폭락장 통과', brave ? `생존 보너스 +${BAL.bossReward}만!` : `투자 비중 30% 미만이라 보상 없음`, 'gold');
        sayComm(brave ? `${clearedName} 버텨냈다!! 보너스 +${BAL.bossReward}만!` : '현금으로 피했다. 안전하지만 보상은 없다.', 'bull');
      } else {
        $('boss-left').textContent = `${state.boss.left}개월 버티기`;
        $('boss-fill').style.width = `${(state.boss.left / state.boss.dur) * 100}%`;
      }
    }
    const newBoss = BOSS_WAVES.find((b) => b.m === state.month);
    if (newBoss) {
      state.boss = { ...newBoss, left: newBoss.dur };
      $('boss-name').textContent = newBoss.name;
      $('boss-left').textContent = `${newBoss.dur}개월 버티기`;
      $('boss-fill').style.width = '100%';
      $('boss-bar').hidden = false;
    }

    const ev = EVENTS.find((e) => e.m === state.month && !state.triggeredEvents.has(e.m));
    if (ev) {
      state.triggeredEvents.add(ev.m);
      setBreaking(ev.type, ev.text);
      if (ev.cut) {
        triggerCutIn(ev.type === 'bull' ? '급등' : '폭락', ev.title, ev.type);
        sfx.cutin(ev.type === 'bear');
      } else {
        ev.type === 'bull' ? sfx.bull() : sfx.crash();
      }
      if (ev.type === 'bull') {
        spawnCoins(20);
        sayComm('가즈아아아!! 역대급 불장이다!!', 'bull');
        document.body.classList.remove('is-bear');
        if (state.feverMonths === 0) Audio.setMood('normal');
      } else {
        shakeScreen();
        state.bearTimer = 180;
        document.body.classList.add('is-bear');
        spawnRain(55);
        sayComm('서킷브레이커?! 구조대 언제 와...!!', 'bear');
        if (state.feverMonths === 0) Audio.setMood('bear');
      }
    }

    for (const def of ASSET_DEFS) {
      const a = state.assets[def.id];
      a.prevPrice = a.price;
      const drift = YEAR_DRIFT[def.id][yearIdx] || 0.005;
      const noise = (Math.random() + Math.random() - 1) * def.vol;
      let chg = drift + noise;
      if (ev && ev.fx[def.id]) chg += ev.fx[def.id];
      chg = Math.max(-0.55, Math.min(0.85, chg));
      a.price = Math.max(2, Math.round(a.price * (1 + chg) * 10) / 10);
      a.chg = (a.price - a.prevPrice) / a.prevPrice;
      a.history.push(a.price);
      if (a.history.length > 24) a.history.shift();
    }

    // 2배·방어막·로켓은 시장 가격이 아니라 내 손익에만 적용한다
    let extra = 0, refund = 0, held = 0;
    for (const def of ASSET_DEFS) {
      const a = state.assets[def.id];
      if (a.qty <= 0) continue;
      held += a.qty * a.prevPrice;
      const d = a.qty * (a.price - a.prevPrice);
      const mine = state.leverage ? d * (1 + BAL.levExtra) : d;
      extra += mine - d;
      if (mine < 0 && state.shieldMonths > 0) refund += -mine * BAL.shieldRefund;
      if (d > 0 && state.relics.has('rocket') && (def.id === 'nasdaq' || def.id === 'btc')) extra += d * BAL.rocket;
    }
    if (state.leverage) extra -= held * BAL.levFee;
    state.cash += Math.round(extra + refund);
    if (state.cash < 0) { state.debt += -state.cash; state.cash = 0; }
    if (refund >= 30) floatText(`방어막 +${fmtMan(refund)}`, '#38bdf8', window.innerWidth * 0.5, 200);

    // Update Market Fear & Greed Index (0..100)
    const avgChg = ASSET_DEFS.reduce((acc, d) => acc + state.assets[d.id].chg, 0) / ASSET_DEFS.length;
    state.fearGreed = Math.max(5, Math.min(98, state.fearGreed * 0.65 + (50 + avgChg * 320) * 0.35));

    // Random Flash Opportunity Orb every ~14 months
    if (state.month > 4 && state.month % 14 === 0 && !state.activeOrb) spawnFlashOrb();

    const net = calcNetWorth();
    state.netHistory.push(Math.max(0, net));
    // Update AI Rival balanced benchmark (50% Nasdaq, 30% Kospi, 20% BTC + monthly salary)
    const rivalRet = state.assets.nasdaq.chg * 0.5 + state.assets.kospi.chg * 0.3 + state.assets.btc.chg * 0.2;
    state.rivalNet = Math.max(200, Math.round(state.rivalNet * (1 + rivalRet * 0.65) + baseSalary * 0.85));
    state.rivalHistory.push(state.rivalNet);
    const diff = net - state.lastNet;
    const diffPct = state.lastNet > 0 ? diff / state.lastNet : 0;
    state.lastNet = net;

    if (diffPct >= 0.03) {
      state.combo += 1;
      if (state.combo > state.maxCombo) state.maxCombo = state.combo;
      state.hp = Math.min(100, state.hp + 2);
      addFever(12);
      if (diffPct >= 0.085) spawnCoins(12);
    } else if (diffPct <= -0.05) {
      state.combo = 0;
      let hpLoss = state.shieldMonths > 0 ? 2 : Math.min(18, Math.round(Math.abs(diffPct) * 85));
      if (state.perk === 'diamond') hpLoss = Math.max(1, Math.round(hpLoss * 0.6));
      state.hp = Math.max(0, state.hp - hpLoss);
      state.bearTimer = Math.max(state.bearTimer, 110);
      document.body.classList.add('is-bear');
      if (hpLoss >= 8) {
        shakeScreen();
        floatText(`멘탈 -${hpLoss}`, '#ff4757', window.innerWidth * 0.5, 160);
      }
    } else if (diff < 0) {
      state.combo = 0;
    }

    if (state.month === 54) unlockAch('covid_survivor', '2020 코로나 서킷브레이커 생존!');
    if (net >= 10000) unlockAch('club_100m', '1억 클럽 입성!');

    const newHouse = getHouse(net);
    if (newHouse.tier > state.houseTier) {
      state.houseTier = newHouse.tier;
      setHouseBackground(newHouse.tier);
      sfx.levelUp();
      spawnCoins(34);
      spawnFirework(); spawnFirework();
      triggerCutIn('이사 가는 날', `${newHouse.name} 입성!`, 'gold');
      sayComm(`${newHouse.short} 입성!! 배경이 진화했다!`);
      if (newHouse.tier === 1) unlockAch('escape_gosiwon', '신림동 고시원 탈출!');
      if (newHouse.tier === 3) unlockAch('penthouse', '여의도 펜트하우스 정복!');
    } else if (newHouse.tier < state.houseTier) {
      state.houseTier = newHouse.tier;
      setHouseBackground(newHouse.tier);
      showToast(`자산 하락으로 ${newHouse.name}으로 강등...`);
    }

    renderHUD();
    renderMarketCards();
    renderChartModal();
    checkMission();

    if (net <= 0) { endGame('margin'); return; }
    if (state.hp <= 0) { endGame('mental'); return; }
    if (state.month >= TOTAL_MONTHS) { endGame('win'); return; }

    if (RELIC_DRAFT_MONTHS.includes(state.month) && !state.draftedMonths.has(state.month)) {
      state.draftedMonths.add(state.month);
      openRelicDraft();
      return;
    }

    const dil = DILEMMAS.find((d) => d.m === state.month && !state.triggeredDilemmas.has(d.m));
    if (dil) { state.triggeredDilemmas.add(dil.m); openDilemma(dil); }
  }

  // ---------- Dilemma & End Game ----------
  function openDilemma(dil) {
    state.paused = true;
    sfx.alert();
    $('dil-title').textContent = dil.title;
    $('dil-desc').textContent = dil.desc;
    const actions = $('dil-actions');
    actions.innerHTML = '';
    for (const ch of dil.choices) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `gbtn ${ch.cls}`;
      btn.textContent = ch.label;
      btn.onclick = () => {
        const resMsg = ch.run(state);
        $('dilemma-overlay').hidden = true;
        state.paused = false;
        showToast(resMsg);
        renderHUD();
        renderMarketCards();
        if (state.hp <= 0) endGame('mental');
      };
      actions.appendChild(btn);
    }
    $('dilemma-overlay').hidden = false;
  }

  function endGame(reason) {
    state.ended = true;
    state.paused = true;
    Audio.setMood(reason === 'win' ? 'fever' : 'bear');
    const net = Math.max(0, calcNetWorth());
    const roi = ((net - START_CASH) / START_CASH) * 100;
    const house = getHouse(net);
    const grade = reason !== 'win' ? 'F' : net >= BAL.grade.SSS ? 'SSS' : net >= BAL.grade.S ? 'S' : net >= BAL.grade.A ? 'A' : 'B';

    let kicker = '2026년 결산';
    let title = '10년 생존 성공!';
    let sub = `신림동 고시원에서 시작해 ${house.short}까지 도달했습니다!`;

    if (reason === 'margin') {
      kicker = '중도 탈락 · 강제 청산';
      title = '마진콜 강제 청산';
      sub = `${fmtDate(state.month)} 순자산이 0원 이하로 추락해 계좌가 반대매매 당했습니다.`;
      sfx.over();
    } else if (reason === 'mental') {
      kicker = '중도 탈락 · 멘탈 붕괴';
      title = '멘탈 붕괴 · 강제 은퇴';
      sub = `${fmtDate(state.month)} 극심한 변동성을 버티지 못하고 시장을 떠났습니다.`;
      sfx.over();
    } else {
      if (net >= BAL.grade.SSS) { title = '여의도 전설의 투신!'; sub = `1,000만 원으로 ${fmtMan(BAL.grade.SSS)} 원 이상 달성! 여의도 펜트하우스에서 샴페인을 터뜨립니다.`; }
      else if (net >= BAL.grade.S) { title = '한강뷰 성공 신화!'; sub = '10년의 폭락장을 뚫고 당당히 억대 자산가 반열에 올랐습니다.'; }
      else if (net >= BAL.grade.A) { title = '고시원 탈출 성공!'; sub = '험난한 장세 속에서도 자산을 불려 오피스텔로 이사했습니다.'; }
      else { title = '가까스로 생존 완주'; sub = '살아남은 자가 강한 자! 다른 스타터 특성으로 재도전해보세요.'; }
      sfx.levelUp();
      spawnCoins(40);
      spawnFirework(); spawnFirework();
    }

    saveHallOfFame(net, grade, house.short);
    $('end-hero').style.backgroundImage = `url('./assets/room-${house.tier}.jpg')`;
    $('end-hero').classList.toggle('is-lost', reason !== 'win');
    $('end-kicker').textContent = kicker;
    $('end-grade').textContent = grade;
    $('end-title').textContent = title;
    $('end-sub').textContent = sub;
    $('e-net').textContent = `${fmtMan(net)} 원`;
    $('e-house').textContent = house.name;
    $('e-roi').textContent = `${roi >= 0 ? '+' : ''}${roi.toFixed(1)}%`;
    $('e-combo').textContent = `${state.maxCombo}연속 · 업적 ${state.achievements.size}/6`;
    renderEndChart();
    $('end-overlay').hidden = false;
  }

  function renderEndChart() {
    const cv = $('end-chart');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    const w = cv.width, h = cv.height;
    ctx.clearRect(0, 0, w, h);
    const data = state.netHistory;
    if (data.length < 2) return;

    let min = Math.min(START_CASH * 0.5, ...data);
    let max = Math.max(START_CASH * 1.5, ...data);
    const span = Math.max(1, max - min);
    const pad = 12;

    // 1,000만 원 baseline dashed line
    const baseY = h - pad - ((START_CASH - min) / span) * (h - pad * 2);
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(0, baseY); ctx.lineTo(w, baseY); ctx.stroke();
    // AI Rival Benchmark dashed cyan line
    if (state.rivalHistory.length >= 2) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)'; ctx.lineWidth = 1.6;
      ctx.beginPath();
      state.rivalHistory.forEach((rv, i) => {
        const x = (i / (state.rivalHistory.length - 1)) * (w - 16) + 8;
        const y = h - pad - ((Math.max(min, Math.min(max, rv)) - min) / span) * (h - pad * 2);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();
    }
    ctx.restore();

    // Equity line
    let lx = 0, ly = 0;
    ctx.beginPath();
    data.forEach((v, i) => {
      const x = (i / (data.length - 1)) * (w - 16) + 8;
      const y = h - pad - ((v - min) / span) * (h - pad * 2);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      lx = x; ly = y;
    });
    const finalUp = data[data.length - 1] >= START_CASH;
    ctx.strokeStyle = finalUp ? '#fbbf24' : '#38bdf8';
    ctx.lineWidth = 2.8;
    ctx.stroke();

    ctx.lineTo(lx, h); ctx.lineTo(8, h); ctx.closePath();
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, finalUp ? 'rgba(251, 191, 36, 0.35)' : 'rgba(56, 189, 248, 0.32)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad; ctx.fill();

    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(lx, ly, 4, 0, Math.PI * 2); ctx.fill();
  }

  function downloadPngReport() {
    const net = Math.max(0, calcNetWorth());
    const roi = ((net - START_CASH) / START_CASH) * 100;
    const house = getHouse(net);
    const grade = $('end-grade').textContent;

    const cv = document.createElement('canvas');
    cv.width = 960; cv.height = 540;
    const ctx = cv.getContext('2d');
    const bg = ctx.createLinearGradient(0, 0, 960, 540);
    bg.addColorStop(0, '#090d24'); bg.addColorStop(1, '#1e1b4b');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 960, 540);
    ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 6; ctx.strokeRect(20, 20, 920, 500);

    ctx.fillStyle = '#fbbf24'; ctx.font = 'bold 20px "Pretendard Variable", Pretendard, sans-serif';
    ctx.fillText(`2016 → 2026 영끌 투자 생존기 · ${PERKS[state.perk].name}`, 54, 74);
    ctx.fillStyle = '#ffffff'; ctx.font = '900 42px "Pretendard Variable", Pretendard, sans-serif';
    ctx.fillText($('end-title').textContent, 54, 138);
    ctx.fillStyle = '#94a3b8'; ctx.font = '700 22px "Pretendard Variable", Pretendard, sans-serif';
    ctx.fillText(`최종 주거지: ${house.name}`, 54, 188);

    ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(825, 140, 70, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f172a'; ctx.font = '900 54px "Pretendard Variable", Pretendard, sans-serif';
    ctx.textAlign = 'center'; ctx.fillText(grade, 825, 160); ctx.textAlign = 'left';

    const stats = [
      ['최종 순자산', `${fmtMan(net)} 원`],
      ['누적 수익률', `${roi >= 0 ? '+' : ''}${roi.toFixed(1)}%`],
      ['생존 기간', `${fmtDate(state.month)} (${state.month}개월)`],
      ['최고 콤보 / 업적', `${state.maxCombo}연속 · 업적 ${state.achievements.size}/6`]
    ];
    stats.forEach(([k, v], i) => {
      const x = 54 + (i % 2) * 435, y = 218 + Math.floor(i / 2) * 92;
      ctx.fillStyle = 'rgba(15,23,42,0.8)'; ctx.fillRect(x, y, 410, 78);
      ctx.strokeStyle = '#334155'; ctx.lineWidth = 2; ctx.strokeRect(x, y, 410, 78);
      ctx.fillStyle = '#94a3b8'; ctx.font = '700 16px "Pretendard Variable", Pretendard, sans-serif'; ctx.fillText(k, x + 20, y + 28);
      ctx.fillStyle = '#f8fafc'; ctx.font = '900 26px "Pretendard Variable", Pretendard, sans-serif'; ctx.fillText(v, x + 20, y + 62);
    });
    // Embed 10-Year Equity Curve in PNG Report!
    const data = state.netHistory;
    if (data.length >= 2) {
      const gx = 54, gy = 408, gw = 845, gh = 72;
      ctx.fillStyle = 'rgba(7,11,22,0.8)'; ctx.fillRect(gx, gy, gw, gh);
      ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.5; ctx.strokeRect(gx, gy, gw, gh);
      const mn = Math.min(START_CASH * 0.5, ...data), mx = Math.max(START_CASH * 1.5, ...data);
      const sp = Math.max(1, mx - mn);
      ctx.beginPath();
      data.forEach((v, i) => {
        const px = gx + 10 + (i / (data.length - 1)) * (gw - 20);
        const py = gy + gh - 8 - ((v - mn) / sp) * (gh - 16);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 3; ctx.stroke();
    }
    ctx.fillStyle = '#64748b'; ctx.font = '600 15px "Pretendard Variable", Pretendard, sans-serif';
    ctx.fillText('invest.jsbean.art', 54, 504);

    const link = document.createElement('a');
    link.download = 'invest-2016-report.png';
    link.href = cv.toDataURL('image/png');
    link.click();
    showToast('성적표 PNG 저장 완료!');
  }

  // ---------- Full-Screen Transparent Retina VFX Layer (60fps) ----------
  const vfxCv = $('vfx-canvas');
  const vctx = vfxCv.getContext('2d');
  let VW = window.innerWidth, VH = window.innerHeight;
  const motes = [];
  const coins = [];
  const sparks = [];
  const rainDrops = [];
  let frame = 0;

  function resizeVFX() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    VW = window.innerWidth;
    VH = window.innerHeight;
    vfxCv.width = VW * dpr;
    vfxCv.height = VH * dpr;
    vctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeVFX();
  window.addEventListener('resize', resizeVFX);

  // Ambient floating bokeh dust / gold embers
  for (let i = 0; i < 36; i++) {
    motes.push({
      x: Math.random() * VW,
      y: Math.random() * VH,
      r: 1.5 + Math.random() * 3,
      vx: (Math.random() - 0.5) * 0.35,
      vy: -0.25 - Math.random() * 0.55,
      a: 0.18 + Math.random() * 0.45
    });
  }

  function spawnCoins(count = 16) {
    for (let i = 0; i < count; i++) {
      coins.push({
        x: VW * 0.1 + Math.random() * (VW * 0.8),
        y: -20 - Math.random() * 140,
        vx: (Math.random() - 0.5) * 2.2,
        vy: 1.6 + Math.random() * 2.2,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.12,
        kind: Math.random() < 0.62 ? 'coin' : 'bill',
        life: 240
      });
    }
  }

  function spawnBurst(x, y, color = '#fbbf24', count = 14) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.3;
      const spd = 2.4 + Math.random() * 5;
      sparks.push({ x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, color, life: 32 });
    }
  }

  function spawnFirework() {
    const fx = VW * 0.18 + Math.random() * (VW * 0.64);
    const fy = VH * 0.16 + Math.random() * (VH * 0.28);
    const palette = ['#fbbf24', '#ff6b81', '#38bdf8', '#a855f7', '#fef08a'];
    spawnBurst(fx, fy, palette[Math.floor(Math.random() * palette.length)], 26);
  }

  function spawnRain(count = 50) {
    for (let i = 0; i < count; i++) {
      rainDrops.push({ x: Math.random() * VW, y: Math.random() * VH, vy: 11 + Math.random() * 7, life: 130 + Math.random() * 60 });
    }
  }

  // Mouse Parallax & Magnetic Coin Tracking
  let mouseX = VW * 0.5, mouseY = VH * 0.5;
  window.addEventListener('pointermove', (e) => {
    mouseX = e.clientX; mouseY = e.clientY;
    const nx = (e.clientX / Math.max(1, VW) - 0.5) * -18;
    const ny = (e.clientY / Math.max(1, VH) - 0.5) * -12;
    $('world-bg').style.transform = `translate3d(${nx}px, ${ny}px, 0)`;
  }, { passive: true });

  // Clickable Coins & Bills on Full-Screen VFX Canvas
  vfxCv.addEventListener('pointerdown', (e) => {
    if (!state.started || state.ended) return;
    const cx = e.clientX, cy = e.clientY;
    let collected = 0;
    const mult = (state.feverMonths > 0 ? 2 : 1) * (state.relics.has('magnet') ? 2 : 1);
    for (let i = coins.length - 1; i >= 0; i--) {
      const c = coins[i];
      if (Math.hypot(c.x - cx, c.y - cy) < 58) {
        coins.splice(i, 1);
        state.coinsPicked += 1;
        spawnBurst(c.x, c.y, c.kind === 'coin' ? '#fbbf24' : '#22c55e', 16);
        collected += (c.kind === 'coin' ? BAL.coin : BAL.bill) * mult;
      }
    }
    if (collected > 0) {
      state.cash += collected;
      sfx.coin();
      floatText(`+${collected}만 줍줍!`, '#fbbf24', cx, cy);
      addFever(4);
      renderHUD();
      checkMission();
    }
  });

  function renderVFX() {
    frame += 1;
    vctx.clearRect(0, 0, VW, VH);

    // Smooth Rolling Odometer for Net Worth
    const targetNet = calcNetWorth();
    if (Math.abs(targetNet - state.displayNet) > 0.5) {
      state.displayNet += (targetNet - state.displayNet) * 0.16;
      $('net-worth').textContent = `${fmtMan(state.displayNet)} 원`;
    } else if (state.displayNet !== targetNet) {
      state.displayNet = targetNet;
      $('net-worth').textContent = `${fmtMan(targetNet)} 원`;
    }

    if (state.bearTimer > 0) {
      state.bearTimer -= 1;
      if (state.bearTimer === 0) document.body.classList.remove('is-bear');
      // Dramatic lightning bolt on crashes
      if (frame % 48 === 0) {
        vctx.save();
        vctx.strokeStyle = 'rgba(224, 242, 254, 0.9)';
        vctx.shadowColor = '#38bdf8'; vctx.shadowBlur = 18;
        vctx.lineWidth = 3;
        const lx = VW * 0.25 + Math.random() * VW * 0.5;
        vctx.beginPath();
        vctx.moveTo(lx, 0); vctx.lineTo(lx - 26, VH * 0.18); vctx.lineTo(lx + 18, VH * 0.30); vctx.lineTo(lx - 14, VH * 0.52);
        vctx.stroke();
        vctx.restore();
      }
    }

    // 1. Ambient Atmospheric Motes / Golden Embers
    const moteColor = state.feverMonths > 0 || state.houseTier === 3 ? '251,191,36' : state.houseTier === 2 ? '56,189,248' : '255,235,190';
    for (const m of motes) {
      m.x += m.vx; m.y += m.vy;
      if (m.y < -10) { m.y = VH + 10; m.x = Math.random() * VW; }
      if (m.x < -10) m.x = VW + 10;
      if (m.x > VW + 10) m.x = -10;
      vctx.fillStyle = `rgba(${moteColor}, ${m.a})`;
      vctx.beginPath(); vctx.arc(m.x, m.y, m.r, 0, Math.PI * 2); vctx.fill();
    }

    // 2. Clickable Glowing Coins & Bills (with Magnetic Vacuum when Magnet Relic or Fever!)
    const hasMagnet = state.relics.has('magnet') || state.feverMonths > 0;
    for (let i = coins.length - 1; i >= 0; i--) {
      const c = coins[i];
      if (hasMagnet && state.started && !state.paused && !state.ended) {
        const dx = mouseX - c.x, dy = mouseY - c.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 240) {
          c.x += (dx / Math.max(1, dist)) * 7.5;
          c.y += (dy / Math.max(1, dist)) * 7.5;
          if (dist < 32) {
            coins.splice(i, 1);
            state.coinsPicked += 1;
            const mult = (state.feverMonths > 0 ? 2 : 1) * (state.relics.has('magnet') ? 2 : 1);
            const val = (c.kind === 'coin' ? BAL.coin : BAL.bill) * mult;
            state.cash += val;
            sfx.coin();
            spawnBurst(c.x, c.y, '#fbbf24', 12);
            floatText(`+${val}만!`, '#fbbf24', c.x, c.y);
            renderHUD();
            checkMission();
            continue;
          }
        }
      }
      c.x += c.vx; c.y += c.vy; c.rot += c.vrot; c.life -= 1;
      vctx.save();
      vctx.translate(c.x, c.y);
      vctx.rotate(c.rot);
      if (c.kind === 'coin') {
        vctx.shadowColor = '#fbbf24'; vctx.shadowBlur = 14;
        vctx.fillStyle = '#fbbf24';
        vctx.beginPath(); vctx.arc(0, 0, 14, 0, Math.PI * 2); vctx.fill();
        vctx.strokeStyle = '#fef08a'; vctx.lineWidth = 2.5; vctx.stroke();
        vctx.shadowBlur = 0;
        vctx.fillStyle = '#78350f'; vctx.font = '900 13px monospace'; vctx.textAlign = 'center'; vctx.fillText('₩', 0, 4.5);
      } else {
        vctx.shadowColor = '#22c55e'; vctx.shadowBlur = 12;
        vctx.fillStyle = '#22c55e'; vctx.fillRect(-18, -9, 36, 18);
        vctx.strokeStyle = '#bbf7d0'; vctx.lineWidth = 2; vctx.strokeRect(-18, -9, 36, 18);
      }
      vctx.restore();
      if (c.life <= 0 || c.y > VH + 30) coins.splice(i, 1);
    }

    // 3. Sparks & Fireworks
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.x += s.vx; s.y += s.vy; s.vy += 0.08; s.life -= 1;
      vctx.fillStyle = s.color;
      vctx.globalAlpha = Math.max(0, s.life / 32);
      vctx.beginPath(); vctx.arc(s.x, s.y, 3.6, 0, Math.PI * 2); vctx.fill();
      vctx.globalAlpha = 1;
      if (s.life <= 0) sparks.splice(i, 1);
    }

    // 4. Crash Rain
    vctx.strokeStyle = 'rgba(147, 197, 253, 0.5)'; vctx.lineWidth = 2;
    for (let i = rainDrops.length - 1; i >= 0; i--) {
      const r = rainDrops[i];
      r.y += r.vy; r.x -= 2.2; r.life -= 1;
      vctx.beginPath(); vctx.moveTo(r.x, r.y); vctx.lineTo(r.x - 5, r.y + 18); vctx.stroke();
      if (r.y > VH) { r.y = -12; r.x = Math.random() * VW; }
      if (r.life <= 0) rainDrops.splice(i, 1);
    }

    requestAnimationFrame(renderVFX);
  }

  // ---------- Realtime Game Loop (Calm & Readable Pacing) ----------
  let lastTickTs = 0;
  function gameLoop(ts) {
    if (state.started && !state.paused && !state.ended) {
      const interval = state.speed === 1 ? 2400 : state.speed === 2 ? 1200 : 650;
      if (ts - lastTickTs >= interval) { lastTickTs = ts; stepMonth(); }
    } else {
      lastTickTs = ts;
    }
    requestAnimationFrame(gameLoop);
  }

  // ---------- Controls & Keyboard Shortcuts ----------
  function bindControls() {
    $('perk-grid').onclick = (e) => {
      const card = e.target.closest('.perk-card');
      if (!card) return;
      state.perk = card.dataset.perk;
      document.querySelectorAll('.perk-card').forEach((c) => c.classList.toggle('is-selected', c === card));
      sfx.buy();
    };

    document.querySelectorAll('.bet-btn').forEach((btn) => {
      btn.onclick = () => {
        state.betPct = parseFloat(btn.dataset.pct);
        document.querySelectorAll('.bet-btn').forEach((b) => b.classList.toggle('is-active', b === btn));
        sfx.skill();
      };
    });

    $('btn-lev').onclick = () => {
      state.leverage = !state.leverage;
      $('btn-lev').classList.toggle('is-on', state.leverage);
      $('btn-lev').textContent = state.leverage ? '2배 ON!' : '2배 OFF';
      document.body.classList.toggle('is-lev', state.leverage);
      sfx.skill();
      showToast(state.leverage ? '2배 ON! 수익도 손실도 약 2배, 매달 이자 0.8%' : '레버리지 OFF (일반 모드)');
    };

    $('flash-orb').onclick = () => {
      if (!state.activeOrb) return;
      const msg = state.activeOrb.run();
      state.activeOrb = null;
      $('flash-orb').hidden = true;
      clearTimeout(orbTimeout);
      sfx.levelUp();
      spawnCoins(20);
      spawnFirework();
      showToast(msg);
      sayComm(msg, 'bull');
      renderHUD();
      checkMission();
    };

    $('cm-close').onclick = () => { $('chart-overlay').hidden = true; state.inspectId = null; };
    $('cm-buy').onclick = () => { if (state.inspectId) { buyAsset(state.inspectId, window.innerWidth * 0.5, window.innerHeight * 0.5); renderChartModal(); } };
    $('cm-sell').onclick = () => { if (state.inspectId) { sellAsset(state.inspectId, window.innerWidth * 0.5, window.innerHeight * 0.5); renderChartModal(); } };

    $('btn-play').onclick = () => resetGame();
    $('btn-retry').onclick = () => { $('end-overlay').hidden = true; $('start-overlay').hidden = false; };
    $('btn-png').onclick = () => downloadPngReport();

    $('btn-pause').onclick = () => {
      if (!state.started || state.ended) return;
      if (state.waitingFirstBuy) {
        state.waitingFirstBuy = false;
        document.body.classList.remove('is-onboarding');
      }
      state.paused = !state.paused;
      $('btn-pause').innerHTML = state.paused ? ICON.play : ICON.pause;
      showToast(state.paused ? '일시정지' : '다시 진행합니다');
    };
    $('btn-spd').onclick = () => {
      state.speed = state.speed === 1 ? 2 : state.speed === 2 ? 3 : 1;
      $('btn-spd').textContent = `${state.speed}×`;
      sfx.skill();
    };
    $('btn-bgm').onclick = () => { $('btn-bgm').innerHTML = Audio.toggleBGM() ? ICON.music : ICON.musicOff; };
    $('btn-sound').onclick = () => { $('btn-sound').innerHTML = Audio.toggleSFX() ? ICON.sound : ICON.soundOff; };

    $('sk-rewind').onclick = () => rewindTime();

    window.addEventListener('keydown', (e) => {
      if (!state.started || state.ended || e.repeat || !$('dilemma-overlay').hidden || !$('relic-overlay').hidden) return;
      if (e.code === 'Space') { e.preventDefault(); $('btn-pause').click(); }
      if (e.key === 't' || e.key === 'T') rewindTime();
      const idx = parseInt(e.key, 10) - 1;
      if (idx >= 0 && idx < ASSET_DEFS.length) {
        if (e.shiftKey) sellAsset(ASSET_DEFS[idx].id, window.innerWidth * 0.5, window.innerHeight * 0.65);
        else buyAsset(ASSET_DEFS[idx].id, window.innerWidth * 0.5, window.innerHeight * 0.65);
      }
    });

    $('sk-insider').onclick = () => {
      if (!state.started || state.ended || state.insiderCd > 0) return;
      const nextEv = EVENTS.find((e) => e.m > state.month);
      state.insiderCd = state.relics.has('network') ? 4 : (state.perk === 'analyst' ? 6 : 12);
      if (state.relics.has('network')) {
        state.cash += BAL.network;
        floatText(`인맥 보너스 +${BAL.network}만!`, '#fbbf24', window.innerWidth * 0.5, 160);
      }
      sfx.skill();
      if (nextEv) {
        const msg = `[찌라시] ${nextEv.m - state.month}개월 뒤: ${nextEv.text}`;
        showToast(msg); setBreaking(nextEv.type, msg);
        sayComm(`${nextEv.m - state.month}개월 뒤 대형 이벤트 예고!`);
      } else {
        showToast('[찌라시] 남은 대형 쇼크 없음! 2026 결산까지 안전 운행!');
      }
      renderHUD();
    };

    $('sk-hedge').onclick = () => {
      if (!state.started || state.ended) return;
      if (state.shieldMonths > 0 || state.shieldCd > 0) return;
      const cost = shieldCost();
      if (state.cash < cost) { showToast(`방어막 비용 ${fmtMan(cost)} 원이 부족합니다.`); return; }
      state.cash -= cost;
      const dur = state.perk === 'analyst' ? BAL.shieldMonthsAnalyst : BAL.shieldMonths;
      state.shieldMonths = dur;
      state.shieldCd = BAL.shieldCd;
      sfx.skill();
      showToast(`${dur}개월 동안 손실의 절반을 돌려받습니다!`);
      sayComm('폭락 방어막 장착 완료!');
      renderHUD();
    };

    $('sk-rest').onclick = () => {
      if (!state.started || state.ended) return;
      if (state.restCd > 0) return;
      const cost = restCost();
      if (state.cash < cost) { showToast(`멘탈 회복 비용 ${fmtMan(cost)} 원이 부족합니다.`); return; }
      state.cash -= cost;
      state.restCd = BAL.restCd;
      state.hp = Math.min(100, state.hp + BAL.restHp);
      sfx.skill();
      floatText(`멘탈 +${BAL.restHp}!`, '#22c55e', window.innerWidth * 0.5, 160);
      sayComm('아이스 아메리카노 수혈! 멘탈 회복!');
      renderHUD();
    };

    $('btn-borrow').onclick = () => {
      if (!state.started || state.ended) return;
      const mult = state.perk === 'beast' ? 2.5 : 1.5;
      const maxDebt = Math.max(2000, Math.round(calcNetWorth() * mult)) + (state.relics.has('vip') ? 2000 : 0);
      if (state.debt + 1000 > maxDebt) { showToast(`대출 한도(${fmtMan(maxDebt)}) 초과!`); sfx.crash(); return; }
      state.cash += 1000; state.debt += 1000;
      sfx.buy();
      floatText('+1,000만 영끌!', '#a855f7', window.innerWidth * 0.5, 170);
      sayComm('영혼까지 끌어모은다!! +1,000만!');
      renderHUD();
    };

    $('btn-repay').onclick = () => {
      if (!state.started || state.ended || state.debt <= 0) return;
      const pay = Math.min(1000, state.debt, state.cash);
      if (pay <= 0) { showToast('상환할 현금이 부족합니다.'); return; }
      state.cash -= pay; state.debt -= pay;
      sfx.skill();
      floatText(`대출 -${fmtMan(pay)}`, '#38bdf8', window.innerWidth * 0.5, 170);
      renderHUD();
    };

    $('btn-sell-all').onclick = () => {
      if (!state.started || state.ended) return;
      let sold = 0, profit = 0;
      for (const id in state.assets) {
        const a = state.assets[id];
        if (a.qty > 0) { const v = a.qty * a.price; const p = v - a.costBasis; profit += p; sold += v + (p > 0 && state.relics.has('macro') ? Math.round(p * BAL.macro) : 0); a.qty = 0; a.costBasis = 0; }
      }
      if (sold <= 0) { showToast('보유 중인 종목이 없습니다.'); return; }
      state.cash += sold;
      sfx.sell(); if (profit > 0) spawnCoins(16);
      floatText(`${fmtMan(sold)} 전량 매도!`, profit >= 0 ? '#fbbf24' : '#38bdf8', window.innerWidth * 0.5, 170);
      sayComm('전량 현금화 완료!!');
      renderHUD(); renderMarketCards();
    };
  }

  // ---------- Boot ----------
  initAssets();
  buildMarketCards();
  bindControls();
  loadHallOfFame();
  renderHUD();
  renderMarketCards();
  requestAnimationFrame(renderVFX);
  requestAnimationFrame(gameLoop);
})();
