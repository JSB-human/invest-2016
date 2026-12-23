/* 2016 → 2026 영끌 투자 생존기 — AAA Arcade Edition Engine */
(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const Audio = window.GameAudio;
  const sfx = Audio.sfx;

  // ---------- Constants & Data ----------
  const TOTAL_MONTHS = 120;
  const START_CASH = 1000;

  const PERKS = {
    analyst: { id: 'analyst', badge: '🧠 애널리스트', name: '여의도 애널리스트' },
    beast:   { id: 'beast',   badge: '🔥 야수의 심장', name: '야수의 심장' },
    diamond: { id: 'diamond', badge: '🛡️ 다이아몬드', name: '다이아몬드 핸즈' }
  };

  const HOUSES = [
    { tier: 0, min: -Infinity, name: '🏚️ 신림동 고시원', short: '신림동 고시원' },
    { tier: 1, min: 4000,      name: '🏢 원룸 오피스텔', short: '원룸 오피스텔' },
    { tier: 2, min: 12000,     name: '🌆 한강뷰 레지던스', short: '한강뷰 레지던스' },
    { tier: 3, min: 30000,     name: '👑 여의도 펜트하우스', short: '여의도 펜트하우스' }
  ];

  const ASSET_DEFS = [
    { id: 'kospi',  name: '🇰🇷 코스피200',  start: 20,  vol: 0.055, color: '#ff6b81' },
    { id: 'nasdaq', name: '🇺🇸 나스닥100',  start: 50,  vol: 0.070, color: '#38bdf8' },
    { id: 'btc',    name: '₿ 비트코인',    start: 50,  vol: 0.165, color: '#fbbf24' },
    { id: 'apt',    name: '🏢 서울 아파트', start: 100, vol: 0.028, color: '#a855f7' },
    { id: 'bond',   name: '🛡️ 달러·국채',  start: 20,  vol: 0.022, color: '#22c55e' }
  ];

  const YEAR_DRIFT = {
    kospi:  [0.006, 0.015, -0.012, 0.008, 0.024, 0.006, -0.018, 0.012, 0.004, 0.011],
    nasdaq: [0.010, 0.020,  0.002, 0.024, 0.032, 0.020, -0.024, 0.034, 0.024, 0.018],
    btc:    [0.055, 0.140, -0.080, 0.045, 0.105, 0.045, -0.065, 0.070, 0.068, 0.030],
    apt:    [0.008, 0.014,  0.016, 0.012, 0.018, 0.020, -0.010, -0.004, 0.011, 0.010],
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
      title: '🍻 대학 동기의 은밀한 코인 찌라시',
      desc: '“야, 나만 아는 알트코인 곧 상장한대. 500만 원만 같이 넣자. 대박 아니면 휴지조각!”',
      choices: [
        {
          label: '🔥 500만 원 베팅! (55% 대박 +1,800만 / 45% 상폐)',
          cls: 'gbtn--gold',
          run: (s) => {
            if (s.cash < 500) return '현금이 부족해 베팅하지 못했습니다.';
            s.cash -= 500;
            if (Math.random() < 0.55) {
              s.cash += 1800; sfx.bull(); spawnCoins(26); sayBubble('상장 빔 가즈아아!!');
              return '🎉 상장 빔 적중! +1,800만 원 현금 획득!';
            }
            s.hp = Math.max(0, s.hp - 15); sfx.crash(); sayBubble('내 500만 원...');
            return '💀 러그풀 당했다... 500만 원 증발 & 멘탈 -15';
          }
        },
        {
          label: '🛡️ 정중히 거절하고 안전하게 존버 (멘탈 +12)',
          cls: 'gbtn--cyan',
          run: (s) => { s.hp = Math.min(100, s.hp + 12); sfx.skill(); sayBubble('안정 투자 최고'); return '🧘 유혹을 이겨냈습니다! 멘탈 +12 회복'; }
        }
      ]
    },
    {
      m: 49,
      title: '😷 2020년 초, 심상치 않은 전염병 속보',
      desc: '해외에서 원인 불명의 바이러스가 퍼지고 있다는 긴급 속보가 떴습니다. 미리 대응할까요?',
      choices: [
        {
          label: '🛡️ 긴급 방어막 8개월 장착 (-100만, 폭락 피해 반감)',
          cls: 'gbtn--cyan',
          run: (s) => { s.cash = Math.max(0, s.cash - 100); s.shieldMonths = Math.max(s.shieldMonths, 8); sfx.skill(); sayBubble('방어막 풀가동!'); return '🛡️ 8개월 폭락 방어막 가동!'; }
        },
        {
          label: '💰 공포에 살 총알 확보! 비상금 대출 +1,500만',
          cls: 'gbtn--purple',
          run: (s) => { s.cash += 1500; s.debt += 1500; sfx.buy(); sayBubble('공포에 매수한다!'); return '💵 총알 +1,500만 장전 완료!'; }
        }
      ]
    },
    {
      m: 73,
      title: '📈 2022 금리 폭등기! 본업 풀야근 제안',
      desc: '시장이 흔들리는 가운데 회사에서 특별 프로젝트 야근 수당 +2,000만 원을 제안했습니다.',
      choices: [
        {
          label: '💼 영혼을 갈아 야근한다 (+2,000만 현금 / 멘탈 -20)',
          cls: 'gbtn--gold',
          run: (s) => { s.cash += 2000; s.hp = Math.max(0, s.hp - 20); sfx.sell(); spawnCoins(20); sayBubble('야근 수당 달달하다'); return '💸 야근 수당 +2,000만 입금! (멘탈 -20)'; }
        },
        {
          label: '🏝️ 워라밸 사수 & 리프레시 휴가 (멘탈 +30)',
          cls: 'gbtn--green',
          run: (s) => { s.hp = Math.min(100, s.hp + 30); sfx.skill(); sayBubble('멘탈이 곧 실력!'); return '☕ 푹 쉬고 멘탈 +30 회복!'; }
        }
      ]
    },
    {
      m: 98,
      title: '🤖 2024 AI 혁명! 막판 승부수',
      desc: '마지막 2년! AI 반도체와 비트코인 ETF로 시장이 뜨겁습니다. 어떻게 승부를 볼까요?',
      choices: [
        {
          label: '🚀 야수의 심장! 나스닥 + 비트코인 각 3주 매수 (-300만)',
          cls: 'gbtn--gold',
          run: (s) => {
            s.cash = Math.max(0, s.cash - 300);
            s.assets.nasdaq.qty += 3; s.assets.btc.qty += 3;
            sfx.bull(); spawnCoins(26); sayBubble('AI·코인 풀악셀!!');
            return '🔥 나스닥 3주 + 비트코인 3주 획득!';
          }
        },
        {
          label: '🏦 대출 이자 감면 협상 (대출 30% 탕감 & 멘탈 +15)',
          cls: 'gbtn--cyan',
          run: (s) => {
            const cut = Math.round(s.debt * 0.3); s.debt -= cut;
            s.hp = Math.min(100, s.hp + 15); sfx.skill();
            return cut > 0 ? `🏦 대출 ${fmtMan(cut)} 감면 성공! 멘탈 +15` : '🧘 무대출 클린 상태! 멘탈 +15 회복';
          }
        }
      ]
    }
  ];

  // ---------- Game State ----------
  const state = {
    started: false,
    paused: false,
    ended: false,
    perk: 'analyst',
    betPct: 0.5,
    speed: 1,
    month: 0,
    cash: START_CASH,
    debt: 0,
    hp: 100,
    fever: 0,        // 0..100
    feverMonths: 0,  // >0 when Golden Fever is active
    combo: 0,
    maxCombo: 0,
    houseTier: 0,
    shieldMonths: 0,
    insiderCd: 0,
    mood: 'idle',
    moodTimer: 0,
    flashAlpha: 0,
    flashColor: '#fbbf24',
    lastNet: START_CASH,
    bubbleText: '',
    bubbleTimer: 0,
    lastPetTs: 0,
    assets: {},
    achievements: new Set(),
    triggeredEvents: new Set(),
    triggeredDilemmas: new Set()
  };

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
    state.paused = false;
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
    state.mood = 'idle';
    state.moodTimer = 0;
    state.flashAlpha = 0;
    state.lastNet = START_CASH;
    state.achievements.clear();
    state.triggeredEvents.clear();
    state.triggeredDilemmas.clear();
    particles.length = 0;
    sparks.length = 0;
    rainDrops.length = 0;
    document.body.classList.remove('is-fever');

    initAssets();
    buildMarketCards();
    setBreaking('neutral', '2016년 새해! 1,000만 원으로 신림동 고시원 탈출을 시작하세요!');
    $('hud-perk').textContent = PERKS[state.perk].badge;
    $('start-overlay').hidden = true;
    $('dilemma-overlay').hidden = true;
    $('end-overlay').hidden = true;
    $('btn-pause').textContent = '⏸';
    $('btn-spd').textContent = '1×';

    Audio.setMood('normal');
    Audio.startBGM();
    sfx.bull();
    spawnCoins(18);
    sayBubble('2016년 입장! 고시원 탈출 가즈아!');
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
  function getHouse(net) {
    let h = HOUSES[0];
    for (const item of HOUSES) if (net >= item.min) h = item;
    return h;
  }

  // ---------- FX, Cut-Ins, Achievements, Speech Bubbles ----------
  function sayBubble(text, frames = 130) {
    state.bubbleText = text;
    state.bubbleTimer = frames;
  }

  let cutinTimer = null;
  function triggerCutIn(kicker, title, mode = 'bull') {
    const el = $('cutin');
    el.className = `cutin ${mode === 'bear' ? 'is-bear' : mode === 'gold' ? 'is-gold' : ''}`;
    $('cutin-kicker').textContent = kicker;
    $('cutin-title').textContent = title;
    el.hidden = false;
    // restart animation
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

  function floatText(msg, color = '#fbbf24', x = window.innerWidth * 0.5, y = 180) {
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
      Audio.setMood('fever');
      sfx.feverStart();
      triggerCutIn('🔥 GOLDEN FEVER ACTIVATED', '6개월간 황금 불장 피버! (월 배당 +120만)', 'gold');
      spawnCoins(34);
      sayBubble('피버 타임!! 돈이 복사된다!!', 180);
      unlockAch('fever_master', '골든 피버 발동!');
    }
  }

  // ---------- Market Cards Deck ----------
  function buildMarketCards() {
    const deck = $('market-deck');
    deck.innerHTML = '';
    ASSET_DEFS.forEach((def, idx) => {
      const card = document.createElement('article');
      card.className = 'acard';
      card.id = `card-${def.id}`;
      card.innerHTML = `
        <div class="acard__top">
          <span class="acard__name">${def.name}</span>
          <div>
            <span class="acard__price mono" id="pr-${def.id}"></span>
            <span class="acard__chg mono" id="ch-${def.id}">0.0%</span>
          </div>
        </div>
        <canvas class="spark" id="sp-${def.id}" width="220" height="48"></canvas>
        <div class="acard__hold mono">
          <span id="hd-${def.id}">보유 0주</span>
          <strong id="pn-${def.id}">-</strong>
        </div>
        <div class="acard__btns">
          <button class="tbtn tbtn--buy" data-act="buy" data-id="${def.id}" type="button">🔥 매수 [${idx + 1}]</button>
          <button class="tbtn tbtn--sell" data-act="sell" data-id="${def.id}" type="button">💧 매도</button>
        </div>
      `;
      deck.appendChild(card);
    });

    deck.onclick = (e) => {
      const btn = e.target.closest('button[data-act]');
      if (!btn || !state.started || state.ended) return;
      const id = btn.dataset.id;
      const rect = btn.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top;
      if (btn.dataset.act === 'buy') buyAsset(id, cx, cy);
      else sellAsset(id, cx, cy);
    };
  }

  function buyAsset(id, cx, cy) {
    const a = state.assets[id];
    if (state.cash < a.price) {
      showToast('💵 현금이 부족합니다! 대출하거나 다른 자산을 매도하세요.');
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
    renderHUD();
    renderMarketCards();
  }

  function sellAsset(id, cx, cy) {
    const a = state.assets[id];
    if (a.qty <= 0) { showToast(`${a.name} 보유 수량이 없습니다.`); return; }
    const proceeds = a.qty * a.price;
    const profit = proceeds - a.costBasis;
    state.cash += proceeds;
    a.qty = 0;
    a.costBasis = 0;
    sfx.sell();
    if (profit > 0) {
      spawnCoins(Math.min(28, 7 + Math.floor(profit / 140)));
      floatText(`+${fmtMan(profit)} 익절!`, '#fbbf24', cx, cy);
      addFever(Math.min(28, 8 + Math.floor(profit / 200)));
      sayBubble(`+${fmtMan(profit)} 익절 달달하다!`);
      unlockAch('first_profit', '첫 익절 성공!');
    } else {
      floatText(`${fmtMan(profit)} 손절`, '#38bdf8', cx, cy);
      sayBubble('손절도 실력이다...');
    }
    renderHUD();
    renderMarketCards();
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
    const pad = 6;
    const up = a.chg >= 0;

    let lx = 0, ly = 0;
    ctx.beginPath();
    hist.forEach((v, i) => {
      const x = (i / (hist.length - 1)) * (w - 8) + 4;
      const y = h - pad - ((v - min) / span) * (h - pad * 2);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
      lx = x; ly = y;
    });
    ctx.strokeStyle = up ? '#ff5e78' : '#38bdf8';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    ctx.lineTo(lx, h); ctx.lineTo(4, h); ctx.closePath();
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, up ? 'rgba(255,71,87,0.34)' : 'rgba(56,189,248,0.34)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fill();

    // Glowing live tip dot
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(lx, ly, 3.2, 0, Math.PI * 2); ctx.fill();
  }

  function renderMarketCards() {
    for (const def of ASSET_DEFS) {
      const a = state.assets[def.id];
      const card = $(`card-${def.id}`);
      if (!card) continue;
      card.classList.toggle('up', a.chg > 0.005);
      card.classList.toggle('down', a.chg < -0.005);
      card.classList.toggle('has-pos', a.qty > 0);

      $(`pr-${def.id}`).textContent = `${fmtMan(a.price)}원`;
      const chEl = $(`ch-${def.id}`);
      const pct = (a.chg * 100).toFixed(1);
      chEl.textContent = `${a.chg >= 0 ? '▲' : '▼'} ${Math.abs(pct)}%`;
      chEl.className = `acard__chg mono ${a.chg >= 0 ? 'up' : 'down'}`;

      const hdEl = $(`hd-${def.id}`);
      const pnEl = $(`pn-${def.id}`);
      if (a.qty > 0) {
        const val = a.qty * a.price;
        const pnlPct = a.costBasis > 0 ? ((val - a.costBasis) / a.costBasis) * 100 : 0;
        hdEl.textContent = `${a.qty}주 (${fmtMan(val)})`;
        pnEl.textContent = `${pnlPct >= 0 ? '+' : ''}${pnlPct.toFixed(1)}%`;
        pnEl.style.color = pnlPct >= 0 ? '#ff6b81' : '#38bdf8';
      } else {
        hdEl.textContent = '보유 0주';
        pnEl.textContent = '-';
        pnEl.style.color = '#94a3b8';
      }
      renderSparkline(a);
    }
  }

  function renderHUD() {
    const net = calcNetWorth();
    const roi = ((net - START_CASH) / START_CASH) * 100;
    const house = getHouse(net);

    $('hud-date').textContent = fmtDate(state.month);
    $('hud-house').textContent = house.name;

    const hpClamped = Math.max(0, Math.min(100, Math.round(state.hp)));
    $('hp-fill').style.width = `${hpClamped}%`;
    $('hp-num').textContent = hpClamped;

    const fevPct = state.feverMonths > 0 ? Math.round((state.feverMonths / 6) * 100) : Math.round(state.fever);
    $('fever-fill').style.width = `${fevPct}%`;
    $('fever-num').textContent = state.feverMonths > 0 ? `ON` : `${fevPct}%`;

    $('net-worth').textContent = `${fmtMan(net)} 원`;
    const roiEl = $('net-roi');
    roiEl.textContent = `${roi >= 0 ? '+' : ''}${roi.toFixed(1)}%`;
    roiEl.className = `net-roi mono ${roi >= 0 ? 'up' : 'down'}`;

    $('cash-val').textContent = fmtMan(state.cash);
    $('debt-val').textContent = state.debt > 0 ? fmtMan(state.debt) : '0원';

    const comboEl = $('combo-pill');
    if (state.feverMonths > 0) {
      comboEl.hidden = false;
      comboEl.textContent = `🔥 GOLDEN FEVER (${state.feverMonths}M)`;
    } else if (state.combo >= 2) {
      comboEl.hidden = false;
      comboEl.textContent = `🔥 ${state.combo} COMBO!`;
    } else {
      comboEl.hidden = true;
    }

    $('cd-in').textContent = state.insiderCd > 0 ? `${state.insiderCd}개월` : 'READY';
    $('sk-insider').disabled = state.insiderCd > 0 || !state.started || state.ended;
    $('sk-hedge').innerHTML = state.shieldMonths > 0
      ? `🛡️ 방어중 <small>${state.shieldMonths}개월</small>`
      : `🛡️ 방어막 <small>-100만</small>`;
    $('btn-repay').disabled = state.debt <= 0 || state.cash <= 0;
  }

  // ---------- Monthly Simulation Tick ----------
  function stepMonth() {
    if (!state.started || state.paused || state.ended) return;

    state.month += 1;
    if (state.insiderCd > 0) state.insiderCd -= 1;
    if (state.shieldMonths > 0) state.shieldMonths -= 1;

    // Fever countdown & bonus dividend
    if (state.feverMonths > 0) {
      state.cash += 120;
      spawnCoins(8);
      state.feverMonths -= 1;
      if (state.feverMonths === 0) {
        state.fever = 0;
        document.body.classList.remove('is-fever');
        Audio.setMood('normal');
      }
    }

    // Monthly salary + perk bonus
    const yearIdx = Math.min(9, Math.floor((state.month - 1) / 12));
    const baseSalary = yearIdx < 3 ? 60 : yearIdx < 6 ? 80 : 100;
    state.cash += baseSalary + (state.perk === 'diamond' ? 30 : 0);

    // Loan interest
    const rate = (yearIdx === 6 || yearIdx === 7) ? 0.011 : 0.006;
    if (state.debt > 0) {
      const interest = Math.round(state.debt * rate);
      state.cash -= interest;
      if (state.cash < 0) { state.debt += Math.abs(state.cash); state.cash = 0; }
    }

    // Historical breaking event
    const ev = EVENTS.find((e) => e.m === state.month && !state.triggeredEvents.has(e.m));
    if (ev) {
      state.triggeredEvents.add(ev.m);
      setBreaking(ev.type, ev.text);
      if (ev.cut) {
        triggerCutIn(ev.type === 'bull' ? '🚀 BULL SHOCK' : '⚡ CRASH ALERT', ev.title, ev.type);
        sfx.cutin(ev.type === 'bear');
      } else {
        ev.type === 'bull' ? sfx.bull() : sfx.crash();
      }
      if (ev.type === 'bull') {
        state.mood = 'bull'; state.moodTimer = 150;
        spawnCoins(22);
        sayBubble('가즈아아아!! 불장이다!!');
        if (state.feverMonths === 0) Audio.setMood('normal');
      } else {
        shakeScreen();
        state.mood = 'bear'; state.moodTimer = 170;
        spawnRain(38);
        sayBubble('구조대 언제 와... 살려줘!!');
        if (state.feverMonths === 0) Audio.setMood('bear');
      }
    }

    // Update asset prices
    for (const def of ASSET_DEFS) {
      const a = state.assets[def.id];
      a.prevPrice = a.price;
      const drift = YEAR_DRIFT[def.id][yearIdx] || 0.005;
      const noise = (Math.random() + Math.random() - 1) * def.vol;
      let chg = drift + noise;
      if (ev && ev.fx[def.id]) chg += ev.fx[def.id];
      if (state.shieldMonths > 0 && chg < 0) chg *= 0.45;
      chg = Math.max(-0.48, Math.min(0.68, chg));
      a.price = Math.max(2, Math.round(a.price * (1 + chg) * 10) / 10);
      a.chg = (a.price - a.prevPrice) / a.prevPrice;
      a.history.push(a.price);
      if (a.history.length > 24) a.history.shift();
    }

    // Net worth, combo, fever, HP, achievements
    const net = calcNetWorth();
    const diff = net - state.lastNet;
    const diffPct = state.lastNet > 0 ? diff / state.lastNet : 0;
    state.lastNet = net;

    if (diffPct >= 0.03) {
      state.combo += 1;
      if (state.combo > state.maxCombo) state.maxCombo = state.combo;
      state.hp = Math.min(100, state.hp + 2);
      addFever(12);
      if (diffPct >= 0.085) {
        state.mood = 'bull'; state.moodTimer = Math.max(state.moodTimer, 100);
        spawnCoins(14);
      }
    } else if (diffPct <= -0.05) {
      state.combo = 0;
      let hpLoss = state.shieldMonths > 0 ? 2 : Math.min(18, Math.round(Math.abs(diffPct) * 85));
      if (state.perk === 'diamond') hpLoss = Math.max(1, Math.round(hpLoss * 0.6));
      state.hp = Math.max(0, state.hp - hpLoss);
      state.mood = 'bear'; state.moodTimer = Math.max(state.moodTimer, 120);
      if (hpLoss >= 8) {
        shakeScreen();
        floatText(`💔 멘탈 -${hpLoss}`, '#ff4757', window.innerWidth * 0.5, 140);
      }
    } else if (diff < 0) {
      state.combo = 0;
    }

    if (state.month === 54) unlockAch('covid_survivor', '2020 코로나 서킷브레이커 생존!');
    if (net >= 10000) unlockAch('club_100m', '1억 클럽 입성!');

    // House Evolution
    const newHouse = getHouse(net);
    if (newHouse.tier > state.houseTier) {
      state.houseTier = newHouse.tier;
      state.flashAlpha = 0.85;
      state.flashColor = '#fbbf24';
      sfx.levelUp();
      spawnCoins(38);
      triggerCutIn('🏠 HOUSE LEVEL UP!', `${newHouse.name} 입성!`, 'gold');
      sayBubble(`${newHouse.short} 입성!!`);
      if (newHouse.tier === 1) unlockAch('escape_gosiwon', '신림동 고시원 탈출!');
      if (newHouse.tier === 3) unlockAch('penthouse', '여의도 펜트하우스 정복!');
    } else if (newHouse.tier < state.houseTier) {
      state.houseTier = newHouse.tier;
      showToast(`📉 자산 하락으로 ${newHouse.name}으로 강등...`);
    }

    renderHUD();
    renderMarketCards();

    if (net <= 0) { endGame('margin'); return; }
    if (state.hp <= 0) { endGame('mental'); return; }
    if (state.month >= TOTAL_MONTHS) { endGame('win'); return; }

    const dil = DILEMMAS.find((d) => d.m === state.month && !state.triggeredDilemmas.has(d.m));
    if (dil) { state.triggeredDilemmas.add(dil.m); openDilemma(dil); }
  }

  // ---------- Dilemma Modal ----------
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

  // ---------- End Game & PNG Report ----------
  function endGame(reason) {
    state.ended = true;
    state.paused = true;
    Audio.setMood(reason === 'win' ? 'fever' : 'bear');
    const net = Math.max(0, calcNetWorth());
    const roi = ((net - START_CASH) / START_CASH) * 100;
    const house = getHouse(net);
    const grade = reason !== 'win' ? 'F' : net >= 30000 ? 'SSS' : net >= 12000 ? 'S' : net >= 4000 ? 'A' : 'B';

    let kicker = '2026 FINAL RESULT';
    let title = '🏆 10년 생존 성공!';
    let sub = `신림동 고시원에서 시작해 ${house.short}까지 도달했습니다!`;

    if (reason === 'margin') {
      kicker = 'GAME OVER · MARGIN CALL';
      title = '💀 마진콜 강제 청산';
      sub = `${fmtDate(state.month)} 순자산이 0원 이하로 추락해 계좌가 반대매매 당했습니다.`;
      sfx.over();
    } else if (reason === 'mental') {
      kicker = 'GAME OVER · MENTAL BREAK';
      title = '💔 멘탈 붕괴 · 강제 은퇴';
      sub = `${fmtDate(state.month)} 극심한 변동성을 버티지 못하고 시장을 떠났습니다.`;
      sfx.over();
    } else {
      if (net >= 30000) { title = '👑 여의도 전설의 투신!'; sub = '1,000만 원으로 3억 이상 달성! 펜트하우스에서 샴페인을 터뜨립니다.'; }
      else if (net >= 12000) { title = '🌆 한강뷰 성공 신화!'; sub = '10년의 폭락장을 뚫고 당당히 억대 자산가 반열에 올랐습니다.'; }
      else if (net >= 4000) { title = '🏢 고시원 탈출 성공!'; sub = '험난한 장세 속에서도 자산을 불려 오피스텔로 이사했습니다.'; }
      else { title = '🏚️ 가까스로 생존 완주'; sub = '살아남은 자가 강한 자! 다른 스타터 특성으로 재도전해보세요.'; }
      sfx.levelUp();
      spawnCoins(44);
    }

    $('end-kicker').textContent = kicker;
    $('end-grade').textContent = grade;
    $('end-title').textContent = title;
    $('end-sub').textContent = sub;
    $('e-net').textContent = `${fmtMan(net)} 원`;
    $('e-house').textContent = house.name;
    $('e-roi').textContent = `${roi >= 0 ? '+' : ''}${roi.toFixed(1)}%`;
    $('e-combo').textContent = `${state.maxCombo} COMBO · 🏆${state.achievements.size}/6`;
    $('end-overlay').hidden = false;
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

    ctx.fillStyle = '#fbbf24'; ctx.font = 'bold 20px "IBM Plex Mono", monospace';
    ctx.fillText(`2016 → 2026 영끌 투자 생존기 · ${PERKS[state.perk].name}`, 54, 74);
    ctx.fillStyle = '#ffffff'; ctx.font = '900 42px "Noto Sans KR", sans-serif';
    ctx.fillText($('end-title').textContent, 54, 138);
    ctx.fillStyle = '#94a3b8'; ctx.font = '700 22px "Noto Sans KR", sans-serif';
    ctx.fillText(`최종 주거지: ${house.name}`, 54, 188);

    ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(825, 140, 70, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f172a'; ctx.font = '900 54px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center'; ctx.fillText(grade, 825, 160); ctx.textAlign = 'left';

    const stats = [
      ['최종 순자산', `${fmtMan(net)} 원`],
      ['누적 수익률', `${roi >= 0 ? '+' : ''}${roi.toFixed(1)}%`],
      ['생존 기간', `${fmtDate(state.month)} (${state.month}개월)`],
      ['최고 콤보 / 업적', `${state.maxCombo} COMBO · 🏆${state.achievements.size}/6`]
    ];
    stats.forEach(([k, v], i) => {
      const x = 54 + (i % 2) * 435, y = 245 + Math.floor(i / 2) * 120;
      ctx.fillStyle = 'rgba(15,23,42,0.8)'; ctx.fillRect(x, y, 410, 96);
      ctx.strokeStyle = '#334155'; ctx.lineWidth = 2; ctx.strokeRect(x, y, 410, 96);
      ctx.fillStyle = '#94a3b8'; ctx.font = '700 18px "Noto Sans KR", sans-serif'; ctx.fillText(k, x + 22, y + 34);
      ctx.fillStyle = '#f8fafc'; ctx.font = '900 28px "IBM Plex Mono", monospace'; ctx.fillText(v, x + 22, y + 74);
    });
    ctx.fillStyle = '#64748b'; ctx.font = '600 16px "IBM Plex Mono", monospace';
    ctx.fillText('invest-2016.vercel.app', 54, 498);

    const link = document.createElement('a');
    link.download = 'invest-2016-aaa-report.png';
    link.href = cv.toDataURL('image/png');
    link.click();
    showToast('📸 성적표 PNG 저장 완료!');
  }

  // ---------- AAA Retina 2D Living Seoul & Trader World (60fps) ----------
  const roomCv = $('room-canvas');
  const rctx = roomCv.getContext('2d');
  const W = 960, H = 315;
  const particles = []; // clickable falling coins & bills
  const sparks = [];    // click burst sparks
  const rainDrops = [];
  let frame = 0;

  function resizeCanvas() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    roomCv.width = W * dpr;
    roomCv.height = H * dpr;
    rctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  function spawnCoins(count = 16) {
    for (let i = 0; i < count; i++) {
      particles.push({
        x: 90 + Math.random() * 780,
        y: -12 - Math.random() * 80,
        vx: (Math.random() - 0.5) * 2.0,
        vy: 1.4 + Math.random() * 2.1,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.14,
        kind: Math.random() < 0.62 ? 'coin' : 'bill',
        life: 160 + Math.random() * 60
      });
    }
  }

  function spawnBurst(x, y, color = '#fbbf24') {
    for (let i = 0; i < 12; i++) {
      const ang = (Math.PI * 2 * i) / 12 + Math.random() * 0.3;
      const spd = 2 + Math.random() * 4;
      sparks.push({ x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, color, life: 26 });
    }
  }

  function spawnRain(count = 36) {
    for (let i = 0; i < count; i++) {
      rainDrops.push({ x: Math.random() * W, y: Math.random() * 260, vy: 8 + Math.random() * 5, life: 100 + Math.random() * 60 });
    }
  }

  // Interactive Canvas Click: Collect Falling Coins / Pet Trader!
  roomCv.addEventListener('pointerdown', (e) => {
    if (!state.started || state.ended) return;
    const rect = roomCv.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / rect.width) * W;
    const cy = ((e.clientY - rect.top) / rect.height) * H;

    // 1. Check clickable coins/bills (generous 44px hit radius)
    let collected = 0;
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      if (Math.hypot(p.x - cx, p.y - cy) < 44) {
        particles.splice(i, 1);
        spawnBurst(p.x, p.y, p.kind === 'coin' ? '#fbbf24' : '#22c55e');
        collected += (p.kind === 'coin' ? 20 : 35) * (state.feverMonths > 0 ? 2 : 1);
      }
    }
    if (collected > 0) {
      state.cash += collected;
      sfx.coin();
      floatText(`+${collected}만 줍줍!`, '#fbbf24', e.clientX, e.clientY);
      addFever(4);
      renderHUD();
      return;
    }

    // 2. Click on Trader character -> witty quote & +1 HP (2s cooldown)
    if (Math.hypot(cx - 480, cy - 200) < 62 && Date.now() - state.lastPetTs > 1800) {
      state.lastPetTs = Date.now();
      const quotes = ['존버는 승리한다!', '지금이 저점 맞지?', '펜트하우스 가즈아!', '멘탈 꽉 잡자!', '커피 수혈 필요해...'];
      sayBubble(quotes[Math.floor(Math.random() * quotes.length)], 110);
      state.hp = Math.min(100, state.hp + 1);
      spawnBurst(480, 175, '#38bdf8');
      sfx.coin();
      renderHUD();
    }
  });

  function drawRoom() {
    frame += 1;
    const tier = state.houseTier;
    const isBear = state.mood === 'bear' && state.moodTimer > 0;
    const isBull = (state.mood === 'bull' && state.moodTimer > 0) || state.feverMonths > 0;
    if (state.moodTimer > 0) state.moodTimer -= 1;

    // 1. Atmospheric Background & Seoul Skyline
    if (tier === 0) {
      // 신림동 고시원
      const bg = rctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#1c1917'); bg.addColorStop(1, '#120f0e');
      rctx.fillStyle = bg; rctx.fillRect(0, 0, W, H);
      rctx.fillStyle = 'rgba(255,255,255,0.025)';
      for (let x = 0; x < W; x += 44) rctx.fillRect(x, 0, 22, H);
      // Small barred alley window
      rctx.fillStyle = isBear ? '#0f172a' : '#172554';
      rctx.fillRect(640, 48, 175, 110);
      // Volumetric moonlight beam
      const beam = rctx.createLinearGradient(640, 48, 520, 220);
      beam.addColorStop(0, 'rgba(147,197,253,0.16)'); beam.addColorStop(1, 'rgba(147,197,253,0)');
      rctx.fillStyle = beam;
      rctx.beginPath(); rctx.moveTo(640, 48); rctx.lineTo(815, 158); rctx.lineTo(630, 230); rctx.lineTo(490, 158); rctx.closePath(); rctx.fill();
      rctx.strokeStyle = '#52525b'; rctx.lineWidth = 6; rctx.strokeRect(640, 48, 175, 110);
      rctx.beginPath(); rctx.moveTo(727, 48); rctx.lineTo(727, 158); rctx.stroke();
      // Wall poster
      rctx.fillStyle = '#fef3c7'; rctx.fillRect(110, 74, 134, 76);
      rctx.fillStyle = '#b91c1c'; rctx.font = '900 16px "Noto Sans KR", sans-serif'; rctx.fillText('존버는 승리!', 128, 108);
      rctx.fillStyle = '#1c1917'; rctx.font = '700 12px "IBM Plex Mono", monospace'; rctx.fillText('목표: 고시원 탈출', 124, 132);
    } else if (tier === 1) {
      // 원룸 오피스텔
      const bg = rctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#1e293b'); bg.addColorStop(1, '#0f172a');
      rctx.fillStyle = bg; rctx.fillRect(0, 0, W, H);
      const wg = rctx.createLinearGradient(0, 36, 0, 185);
      wg.addColorStop(0, '#090e1f'); wg.addColorStop(1, '#1e3a5f');
      rctx.fillStyle = wg; rctx.fillRect(490, 38, 370, 146);
      // Apartment silhouettes & twinkling windows
      [505, 568, 645, 725, 790].forEach((bx, i) => {
        const bh = 62 + (i % 3) * 28;
        rctx.fillStyle = '#090e1a'; rctx.fillRect(bx, 184 - bh, 48, bh);
        for (let wy = 184 - bh + 10; wy < 176; wy += 16) {
          rctx.fillStyle = (wy + i * 7 + Math.floor(frame / 90)) % 3 !== 0 ? '#fde047' : '#38bdf8';
          rctx.fillRect(bx + 8, wy, 8, 8);
          if ((wy + i * 11) % 2 === 0) rctx.fillRect(bx + 28, wy, 8, 8);
        }
      });
      rctx.strokeStyle = '#475569'; rctx.lineWidth = 6; rctx.strokeRect(490, 38, 370, 146);
    } else if (tier === 2) {
      // 한강뷰 레지던스 (남산타워 + 63빌딩 + 반포대교 자동차 불빛!)
      const bg = rctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#070b1e'); bg.addColorStop(0.55, '#1e1b4b'); bg.addColorStop(1, '#0f172a');
      rctx.fillStyle = bg; rctx.fillRect(0, 0, W, H);
      // Stars
      rctx.fillStyle = 'rgba(255,255,255,0.75)';
      for (let i = 0; i < 30; i++) rctx.fillRect((i * 97) % W, 14 + ((i * 53) % 72), 2, 2);
      // Namsan Seoul Tower + blinking red aviation beacon
      rctx.fillStyle = '#38bdf8'; rctx.fillRect(212, 34, 6, 134);
      rctx.beginPath(); rctx.arc(215, 56, 15, 0, Math.PI * 2); rctx.fill();
      if (Math.floor(frame / 25) % 2 === 0) {
        rctx.fillStyle = '#ff4757'; rctx.beginPath(); rctx.arc(215, 32, 4, 0, Math.PI * 2); rctx.fill();
      }
      // 63 Building & Lotte Tower silhouette
      rctx.fillStyle = '#eab308'; rctx.fillRect(725, 58, 38, 114);
      rctx.fillStyle = '#6366f1'; rctx.beginPath(); rctx.moveTo(835, 172); rctx.lineTo(850, 26); rctx.lineTo(865, 172); rctx.fill();
      // Han River + Banpo Bridge with moving car headlights
      rctx.fillStyle = '#0c4a6e'; rctx.fillRect(0, 158, W, 50);
      rctx.fillStyle = 'rgba(56,189,248,0.45)';
      for (let i = 0; i < 20; i++) rctx.fillRect(((i * 67 + frame * 0.7) % (W + 40)) - 20, 166 + (i % 3) * 10, 34, 3);
      // Moving cars on bridge
      for (let i = 0; i < 8; i++) {
        const cx = (i * 130 + frame * 2.2) % (W + 40) - 20;
        rctx.fillStyle = '#fef08a'; rctx.fillRect(cx, 155, 8, 3);
        const rx = W - ((i * 145 + frame * 1.8) % (W + 40));
        rctx.fillStyle = '#ff4757'; rctx.fillRect(rx, 158, 8, 3);
      }
      rctx.strokeStyle = 'rgba(15,23,42,0.85)'; rctx.lineWidth = 8;
      [240, 480, 720].forEach((x) => { rctx.beginPath(); rctx.moveTo(x, 0); rctx.lineTo(x, 210); rctx.stroke(); });
      rctx.fillStyle = '#a855f7'; rctx.fillRect(0, 0, W, 5);
    } else {
      // 여의도 펜트하우스 (골든 스카이라인 + 폭죽 + 홀로그램 황소)
      const bg = rctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#1a1005'); bg.addColorStop(0.55, '#3b2009'); bg.addColorStop(1, '#120a03');
      rctx.fillStyle = bg; rctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 16; i++) {
        const bx = i * 62, bh = 68 + ((i * 37) % 88);
        rctx.fillStyle = '#261406'; rctx.fillRect(bx, 206 - bh, 50, bh);
        rctx.fillStyle = 'rgba(251,191,36,0.58)';
        for (let wy = 206 - bh + 12; wy < 198; wy += 18) rctx.fillRect(bx + 10, wy, 30, 5);
      }
      // Subtle golden sparkles in night sky
      for (let i = 0; i < 16; i++) {
        const sx = (i * 83 + frame * 0.4) % W;
        const sy = 25 + ((i * 47 + Math.sin(frame * 0.04 + i) * 14) % 90);
        rctx.fillStyle = `rgba(254, 240, 138, ${0.4 + Math.sin(frame * 0.1 + i) * 0.4})`;
        rctx.beginPath(); rctx.arc(sx, sy, 2.5, 0, Math.PI * 2); rctx.fill();
      }
      // Holographic Golden Bull
      const pulse = 0.8 + Math.sin(frame * 0.08) * 0.2;
      rctx.save();
      rctx.globalAlpha = 0.28 * pulse; rctx.fillStyle = '#fbbf24';
      rctx.beginPath(); rctx.arc(795, 120, 58, 0, Math.PI * 2); rctx.fill();
      rctx.globalAlpha = 0.96; rctx.font = '62px sans-serif'; rctx.fillText('🐂', 762, 142);
      rctx.restore();
      rctx.fillStyle = '#fbbf24'; rctx.fillRect(0, 0, W, 6);
    }

    // Bear market red alarm + lightning
    if (isBear) {
      const pulse = 0.14 + Math.sin(frame * 0.28) * 0.09;
      rctx.fillStyle = `rgba(239, 68, 68, ${pulse})`; rctx.fillRect(0, 0, W, H);
      if (frame % 35 === 0) {
        rctx.strokeStyle = '#e0f2fe'; rctx.lineWidth = 3.5;
        rctx.beginPath(); rctx.moveTo(695, 0); rctx.lineTo(668, 68); rctx.lineTo(710, 102); rctx.lineTo(676, 175); rctx.stroke();
      }
    }

    // 2. Desk, RGB Keyboard & Multi-Monitors with Bloom Glow
    const deskY = 216;
    // Ambient monitor glow on wall behind desk
    const glow = rctx.createRadialGradient(480, deskY - 30, 20, 480, deskY - 30, 220);
    glow.addColorStop(0, isBear ? 'rgba(255,71,87,0.22)' : isBull ? 'rgba(251,191,36,0.24)' : 'rgba(56,189,248,0.2)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    rctx.fillStyle = glow; rctx.fillRect(240, 70, 480, 180);

    rctx.fillStyle = tier === 3 ? '#451a03' : tier === 2 ? '#1e293b' : '#3f2e21';
    rctx.fillRect(130, deskY, 700, 100);
    rctx.fillStyle = tier === 3 ? '#fbbf24' : tier === 2 ? '#38bdf8' : '#5c4033';
    rctx.fillRect(130, deskY, 700, 7);

    const monCount = tier + 1;
    const monW = 94, monH = 60;
    const startX = 480 - ((monCount * (monW + 10) - 10) / 2);
    for (let i = 0; i < monCount; i++) {
      const mx = startX + i * (monW + 10), my = deskY - monH - 9;
      rctx.fillStyle = '#475569'; rctx.fillRect(mx + monW / 2 - 6, my + monH, 12, 10);
      rctx.fillStyle = '#070b16'; rctx.fillRect(mx, my, monW, monH);
      rctx.strokeStyle = tier === 3 ? '#fbbf24' : '#334155'; rctx.lineWidth = 2; rctx.strokeRect(mx, my, monW, monH);
      const asset = state.assets[ASSET_DEFS[i % ASSET_DEFS.length].id];
      const up = asset ? asset.chg >= 0 : true;
      rctx.strokeStyle = up ? '#ff4757' : '#38bdf8'; rctx.lineWidth = 2.2;
      rctx.beginPath();
      for (let px = 0; px < 10; px++) {
        const lx = mx + 6 + px * 8.8;
        const ly = my + 30 + Math.sin(frame * 0.09 + px + i * 2) * 15 * (up ? -1 : 1);
        if (px === 0) rctx.moveTo(lx, ly); else rctx.lineTo(lx, ly);
      }
      rctx.stroke();
    }

    // Desk Props
    if (tier === 0) {
      rctx.fillStyle = '#ef4444'; rctx.fillRect(205, deskY - 26, 26, 26);
      rctx.fillStyle = '#fef3c7'; rctx.fillRect(203, deskY - 30, 30, 5);
      rctx.strokeStyle = 'rgba(255,255,255,0.45)'; rctx.lineWidth = 2;
      rctx.beginPath(); const sw = Math.sin(frame * 0.1) * 4;
      rctx.moveTo(218, deskY - 34); rctx.quadraticCurveTo(218 + sw, deskY - 46, 218 - sw, deskY - 58); rctx.stroke();
    } else if (tier === 1) {
      rctx.fillStyle = '#78350f'; rctx.fillRect(208, deskY - 28, 18, 28);
      rctx.fillStyle = '#22c55e'; rctx.fillRect(216, deskY - 40, 3, 14);
    } else {
      rctx.fillStyle = '#fbbf24'; rctx.fillRect(208, deskY - 38, 14, 38);
      rctx.fillStyle = '#fef08a'; rctx.fillRect(211, deskY - 48, 8, 12);
    }

    // 3. Detailed Expressive Trader Character
    const tx = 480;
    const bob = isBull ? -Math.abs(Math.sin(frame * 0.25)) * 12 : Math.sin(frame * 0.09) * 2.5;
    const ty = deskY + 28 + bob;

    if (state.combo >= 3 || state.feverMonths > 0) {
      rctx.save();
      rctx.strokeStyle = 'rgba(251,191,36,0.65)'; rctx.lineWidth = 4;
      rctx.beginPath(); rctx.arc(tx, ty - 30, 52 + Math.sin(frame * 0.2) * 5, 0, Math.PI * 2); rctx.stroke();
      rctx.restore();
    }

    // Gaming Chair Backrest
    rctx.fillStyle = tier >= 2 ? '#1e1b4b' : '#1e293b';
    rctx.beginPath(); rctx.roundRect(tx - 38, ty - 42, 76, 76, 18); rctx.fill();
    rctx.strokeStyle = tier === 3 ? '#fbbf24' : '#38bdf8'; rctx.lineWidth = 2; rctx.stroke();

    // Outfit (Hoodie -> Shirt -> Suit -> Gold Tuxedo)
    rctx.fillStyle = tier === 3 ? '#d97706' : tier === 2 ? '#1d4ed8' : tier === 1 ? '#059669' : '#64748b';
    rctx.beginPath(); rctx.roundRect(tx - 29, ty - 14, 58, 52, 14); rctx.fill();
    if (tier >= 2) {
      // White shirt V + Red/Gold tie
      rctx.fillStyle = '#f8fafc';
      rctx.beginPath(); rctx.moveTo(tx - 10, ty - 14); rctx.lineTo(tx + 10, ty - 14); rctx.lineTo(tx, ty + 10); rctx.fill();
      rctx.fillStyle = tier === 3 ? '#fef08a' : '#ff4757';
      rctx.fillRect(tx - 3, ty - 10, 6, 26);
    }

    // Arms
    rctx.strokeStyle = tier === 3 ? '#fbbf24' : '#cbd5e1'; rctx.lineWidth = 10; rctx.lineCap = 'round';
    if (isBull) {
      rctx.beginPath(); rctx.moveTo(tx - 24, ty - 4); rctx.lineTo(tx - 50, ty - 44); rctx.stroke();
      rctx.beginPath(); rctx.moveTo(tx + 24, ty - 4); rctx.lineTo(tx + 50, ty - 44); rctx.stroke();
    } else if (isBear) {
      rctx.beginPath(); rctx.moveTo(tx - 24, ty - 4); rctx.lineTo(tx - 26, ty - 40); rctx.stroke();
      rctx.beginPath(); rctx.moveTo(tx + 24, ty - 4); rctx.lineTo(tx + 26, ty - 40); rctx.stroke();
    } else {
      const tap = Math.sin(frame * 0.48) * 4;
      rctx.beginPath(); rctx.moveTo(tx - 24, ty - 2); rctx.lineTo(tx - 34, ty + 15 + tap); rctx.stroke();
      rctx.beginPath(); rctx.moveTo(tx + 24, ty - 2); rctx.lineTo(tx + 34, ty + 15 - tap); rctx.stroke();
    }

    // Head & Hair
    rctx.fillStyle = '#fde68a'; rctx.beginPath(); rctx.arc(tx, ty - 40, 23, 0, Math.PI * 2); rctx.fill();
    rctx.fillStyle = '#0f172a'; rctx.beginPath(); rctx.arc(tx, ty - 46, 23, Math.PI, Math.PI * 2); rctx.fill();
    // Gold Crown on Penthouse Tier!
    if (tier === 3) {
      rctx.fillStyle = '#fbbf24';
      rctx.beginPath();
      rctx.moveTo(tx - 15, ty - 62); rctx.lineTo(tx - 10, ty - 76); rctx.lineTo(tx, ty - 66);
      rctx.lineTo(tx + 10, ty - 76); rctx.lineTo(tx + 15, ty - 62); rctx.closePath(); rctx.fill();
    }

    // Face Expressions
    if (state.combo >= 3 || state.feverMonths > 0) {
      rctx.fillStyle = '#090d1a';
      rctx.fillRect(tx - 17, ty - 46, 15, 9); rctx.fillRect(tx + 2, ty - 46, 15, 9); rctx.fillRect(tx - 2, ty - 43, 4, 3);
      rctx.strokeStyle = '#0f172a'; rctx.lineWidth = 2.5;
      rctx.beginPath(); rctx.arc(tx, ty - 33, 7, 0, Math.PI); rctx.stroke();
    } else if (isBear) {
      rctx.strokeStyle = '#0f172a'; rctx.lineWidth = 2.2;
      rctx.beginPath();
      rctx.moveTo(tx - 12, ty - 45); rctx.lineTo(tx - 6, ty - 39); rctx.moveTo(tx - 6, ty - 45); rctx.lineTo(tx - 12, ty - 39);
      rctx.moveTo(tx + 6, ty - 45); rctx.lineTo(tx + 12, ty - 39); rctx.moveTo(tx + 12, ty - 45); rctx.lineTo(tx + 6, ty - 39);
      rctx.stroke();
      rctx.fillStyle = '#ef4444'; rctx.beginPath(); rctx.arc(tx, ty - 28, 5, 0, Math.PI * 2); rctx.fill();
      rctx.fillStyle = '#38bdf8'; rctx.beginPath(); rctx.arc(tx + 26, ty - 47 + (frame % 16), 4, 0, Math.PI * 2); rctx.fill();
    } else {
      const blink = frame % 160 < 5;
      rctx.fillStyle = '#0f172a';
      if (blink) { rctx.fillRect(tx - 11, ty - 42, 6, 2); rctx.fillRect(tx + 5, ty - 42, 6, 2); }
      else { rctx.beginPath(); rctx.arc(tx - 8, ty - 42, 3.2, 0, Math.PI * 2); rctx.fill(); rctx.beginPath(); rctx.arc(tx + 8, ty - 42, 3.2, 0, Math.PI * 2); rctx.fill(); }
      rctx.strokeStyle = '#0f172a'; rctx.lineWidth = 2.2; rctx.beginPath();
      if (isBull) rctx.arc(tx, ty - 34, 7, 0, Math.PI);
      else { rctx.moveTo(tx - 5, ty - 31); rctx.lineTo(tx + 5, ty - 31); }
      rctx.stroke();
    }

    // Speech Bubble above Trader
    if (state.bubbleTimer > 0 && state.bubbleText) {
      state.bubbleTimer -= 1;
      rctx.save();
      rctx.font = '900 13px "Noto Sans KR", sans-serif';
      const tw = rctx.measureText(state.bubbleText).width + 24;
      const bx = tx + 34, by = ty - 96;
      rctx.fillStyle = 'rgba(248, 250, 252, 0.96)';
      rctx.beginPath(); rctx.roundRect(bx, by, tw, 30, 12); rctx.fill();
      rctx.strokeStyle = '#fbbf24'; rctx.lineWidth = 2; rctx.stroke();
      rctx.fillStyle = '#0f172a';
      rctx.fillText(state.bubbleText, bx + 12, by + 20);
      rctx.restore();
    }

    // 4. Clickable Falling Coins & Bills
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx; p.y += p.vy; p.rot += p.vrot; p.life -= 1;
      rctx.save(); rctx.translate(p.x, p.y); rctx.rotate(p.rot);
      if (p.kind === 'coin') {
        rctx.fillStyle = '#fbbf24'; rctx.beginPath(); rctx.arc(0, 0, 10, 0, Math.PI * 2); rctx.fill();
        rctx.strokeStyle = '#fef08a'; rctx.lineWidth = 2.2; rctx.stroke();
        rctx.fillStyle = '#78350f'; rctx.font = '900 10px monospace'; rctx.textAlign = 'center'; rctx.fillText('₩', 0, 3.5);
      } else {
        rctx.fillStyle = '#22c55e'; rctx.fillRect(-13, -6, 26, 12);
        rctx.strokeStyle = '#bbf7d0'; rctx.lineWidth = 1.6; rctx.strokeRect(-13, -6, 26, 12);
      }
      rctx.restore();
      if (p.life <= 0 || p.y > H + 24) particles.splice(i, 1);
    }

    // Click Burst Sparks
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.x += s.vx; s.y += s.vy; s.life -= 1;
      rctx.fillStyle = s.color;
      rctx.globalAlpha = Math.max(0, s.life / 26);
      rctx.beginPath(); rctx.arc(s.x, s.y, 3.5, 0, Math.PI * 2); rctx.fill();
      rctx.globalAlpha = 1;
      if (s.life <= 0) sparks.splice(i, 1);
    }

    // Crash Rain
    rctx.strokeStyle = 'rgba(147, 197, 253, 0.55)'; rctx.lineWidth = 2;
    for (let i = rainDrops.length - 1; i >= 0; i--) {
      const r = rainDrops[i];
      r.y += r.vy; r.x -= 1.6; r.life -= 1;
      rctx.beginPath(); rctx.moveTo(r.x, r.y); rctx.lineTo(r.x - 4, r.y + 15); rctx.stroke();
      if (r.y > H) { r.y = -10; r.x = Math.random() * W; }
      if (r.life <= 0) rainDrops.splice(i, 1);
    }

    if (state.flashAlpha > 0) {
      rctx.fillStyle = state.flashColor; rctx.globalAlpha = state.flashAlpha;
      rctx.fillRect(0, 0, W, H); rctx.globalAlpha = 1;
      state.flashAlpha = Math.max(0, state.flashAlpha - 0.035);
    }

    // 10-Year Progress Bar
    const prog = Math.min(1, state.month / TOTAL_MONTHS);
    rctx.fillStyle = 'rgba(0,0,0,0.6)'; rctx.fillRect(0, H - 8, W, 8);
    const pg = rctx.createLinearGradient(0, 0, W, 0);
    pg.addColorStop(0, '#38bdf8'); pg.addColorStop(0.5, '#a855f7'); pg.addColorStop(1, '#fbbf24');
    rctx.fillStyle = pg; rctx.fillRect(0, H - 8, W * prog, 8);

    requestAnimationFrame(drawRoom);
  }

  // ---------- Realtime Game Loop ----------
  let lastTickTs = 0;
  function gameLoop(ts) {
    if (state.started && !state.paused && !state.ended) {
      const interval = state.speed === 1 ? 1100 : state.speed === 2 ? 550 : 320;
      if (ts - lastTickTs >= interval) { lastTickTs = ts; stepMonth(); }
    } else {
      lastTickTs = ts;
    }
    requestAnimationFrame(gameLoop);
  }

  // ---------- Controls & Keyboard Shortcuts ----------
  function bindControls() {
    // Starter Perk Selection
    $('perk-grid').onclick = (e) => {
      const card = e.target.closest('.perk-card');
      if (!card) return;
      state.perk = card.dataset.perk;
      document.querySelectorAll('.perk-card').forEach((c) => c.classList.toggle('is-selected', c === card));
      sfx.buy();
    };

    // Bet Size Toggle
    document.querySelectorAll('.bet-btn').forEach((btn) => {
      btn.onclick = () => {
        state.betPct = parseFloat(btn.dataset.pct);
        document.querySelectorAll('.bet-btn').forEach((b) => b.classList.toggle('is-active', b === btn));
        sfx.skill();
      };
    });

    $('btn-play').onclick = () => resetGame();
    $('btn-retry').onclick = () => { $('end-overlay').hidden = true; $('start-overlay').hidden = false; };
    $('btn-png').onclick = () => downloadPngReport();

    $('btn-pause').onclick = () => {
      if (!state.started || state.ended) return;
      state.paused = !state.paused;
      $('btn-pause').textContent = state.paused ? '▶' : '⏸';
      showToast(state.paused ? '⏸ 일시정지' : '▶ 실시간 장세 재개!');
    };
    $('btn-spd').onclick = () => {
      state.speed = state.speed === 1 ? 2 : state.speed === 2 ? 3 : 1;
      $('btn-spd').textContent = `${state.speed}×`;
      sfx.skill();
    };
    $('btn-bgm').onclick = () => {
      const on = Audio.toggleBGM();
      $('btn-bgm').textContent = on ? '🎵' : '🔕';
    };
    $('btn-sound').onclick = () => {
      const on = Audio.toggleSFX();
      $('btn-sound').textContent = on ? '🔊' : '🔇';
    };

    // Keyboard shortcuts: Space (pause), 1-5 (quick buy)
    window.addEventListener('keydown', (e) => {
      if (!state.started || state.ended || !$('dilemma-overlay').hidden) return;
      if (e.code === 'Space') { e.preventDefault(); $('btn-pause').click(); }
      const idx = parseInt(e.key, 10) - 1;
      if (idx >= 0 && idx < ASSET_DEFS.length) {
        buyAsset(ASSET_DEFS[idx].id, window.innerWidth * 0.5, window.innerHeight * 0.65);
      }
    });

    // Skills
    $('sk-insider').onclick = () => {
      if (!state.started || state.ended || state.insiderCd > 0) return;
      const nextEv = EVENTS.find((e) => e.m > state.month);
      state.insiderCd = state.perk === 'analyst' ? 6 : 12;
      sfx.skill();
      if (nextEv) {
        const msg = `🔮 [찌라시] ${nextEv.m - state.month}개월 뒤: ${nextEv.text}`;
        showToast(msg); setBreaking(nextEv.type, msg);
        sayBubble(`${nextEv.m - state.month}개월 뒤 큰 거 온다!`);
      } else {
        showToast('🔮 [찌라시] 남은 대형 쇼크 없음! 2026 결산까지 안전 운행!');
      }
      renderHUD();
    };

    $('sk-hedge').onclick = () => {
      if (!state.started || state.ended) return;
      if (state.cash < 100) { showToast('💵 방어막 비용 100만 원이 부족합니다.'); return; }
      state.cash -= 100;
      const dur = state.perk === 'analyst' ? 8 : 6;
      state.shieldMonths += dur;
      sfx.skill();
      showToast(`🛡️ 폭락 방어막 +${dur}개월 가동!`);
      sayBubble('방어막 장착 완료!');
      renderHUD();
    };

    $('sk-rest').onclick = () => {
      if (!state.started || state.ended) return;
      if (state.cash < 150) { showToast('💵 멘탈 회복 비용 150만 원이 부족합니다.'); return; }
      state.cash -= 150;
      state.hp = Math.min(100, state.hp + 30);
      sfx.skill();
      floatText('☕ 멘탈 +30!', '#22c55e', window.innerWidth * 0.5, 150);
      sayBubble('아이스 아메리카노 수혈!');
      renderHUD();
    };

    $('btn-borrow').onclick = () => {
      if (!state.started || state.ended) return;
      const mult = state.perk === 'beast' ? 2.5 : 1.5;
      const maxDebt = Math.max(2000, Math.round(calcNetWorth() * mult));
      if (state.debt + 1000 > maxDebt) {
        showToast(`🏦 대출 한도(${fmtMan(maxDebt)}) 초과!`); sfx.crash(); return;
      }
      state.cash += 1000; state.debt += 1000;
      sfx.buy();
      floatText('🏦 +1,000만 영끌!', '#a855f7', window.innerWidth * 0.5, 165);
      sayBubble('영혼까지 끌어모은다!');
      renderHUD();
    };

    $('btn-repay').onclick = () => {
      if (!state.started || state.ended || state.debt <= 0) return;
      const pay = Math.min(1000, state.debt, state.cash);
      if (pay <= 0) { showToast('💵 상환할 현금이 부족합니다.'); return; }
      state.cash -= pay; state.debt -= pay;
      sfx.skill();
      floatText(`💸 대출 -${fmtMan(pay)}`, '#38bdf8', window.innerWidth * 0.5, 165);
      renderHUD();
    };

    $('btn-sell-all').onclick = () => {
      if (!state.started || state.ended) return;
      let sold = 0;
      for (const id in state.assets) {
        const a = state.assets[id];
        if (a.qty > 0) { sold += a.qty * a.price; a.qty = 0; a.costBasis = 0; }
      }
      if (sold <= 0) { showToast('보유 중인 종목이 없습니다.'); return; }
      state.cash += sold;
      sfx.sell(); spawnCoins(24);
      floatText(`💰 ${fmtMan(sold)} 전량 익절!`, '#fbbf24', window.innerWidth * 0.5, 165);
      sayBubble('전량 현금화 완료!!');
      renderHUD(); renderMarketCards();
    };
  }

  // ---------- Boot ----------
  initAssets();
  buildMarketCards();
  bindControls();
  renderHUD();
  renderMarketCards();
  requestAnimationFrame(drawRoom);
  requestAnimationFrame(gameLoop);
})();
