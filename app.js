/* 2016 → 2026 영끌 투자 생존기 — Realtime Arcade Game Engine */
(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);

  // ---------- Audio Synthesizer (Web Audio Arcade SFX) ----------
  let audioCtx = null;
  let soundOn = true;
  function ensureAudio() {
    if (!soundOn) return null;
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }
  function beep(freq, dur = 0.09, type = 'triangle', vol = 0.08, delay = 0) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur);
  }
  const sfx = {
    buy: () => { beep(520, 0.07, 'triangle', 0.08); beep(740, 0.08, 'triangle', 0.07, 0.05); },
    sell: () => { beep(660, 0.07, 'sine', 0.08); beep(880, 0.09, 'sine', 0.08, 0.05); beep(1180, 0.12, 'triangle', 0.07, 0.1); },
    bull: () => { [523, 659, 784, 1046].forEach((f, i) => beep(f, 0.11, 'triangle', 0.07, i * 0.055)); },
    crash: () => { beep(220, 0.16, 'sawtooth', 0.07); beep(145, 0.24, 'sawtooth', 0.07, 0.12); },
    levelUp: () => { [523, 659, 784, 1046, 1318].forEach((f, i) => beep(f, 0.14, 'square', 0.055, i * 0.07)); },
    skill: () => { beep(440, 0.08, 'sine', 0.07); beep(880, 0.14, 'sine', 0.08, 0.06); },
    alert: () => { beep(600, 0.09, 'square', 0.05); beep(780, 0.12, 'square', 0.05, 0.1); },
    over: () => { [330, 294, 247, 196].forEach((f, i) => beep(f, 0.18, 'sawtooth', 0.06, i * 0.13)); }
  };

  // ---------- Game Data ----------
  const TOTAL_MONTHS = 120; // 2016.01 ~ 2025.12 -> 2026.01 결산
  const START_CASH = 1000;  // 1,000만 원 (단위: 만원)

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

  // Yearly baseline drift per month (10 years: 2016..2025)
  const YEAR_DRIFT = {
    kospi:  [0.006, 0.015, -0.012, 0.008, 0.024, 0.006, -0.018, 0.012, 0.004, 0.011],
    nasdaq: [0.010, 0.020,  0.002, 0.024, 0.032, 0.020, -0.024, 0.034, 0.024, 0.018],
    btc:    [0.055, 0.140, -0.080, 0.045, 0.105, 0.045, -0.065, 0.070, 0.068, 0.030],
    apt:    [0.008, 0.014,  0.016, 0.012, 0.018, 0.020, -0.010, -0.004, 0.011, 0.010],
    bond:   [0.002, 0.001,  0.004, 0.003, 0.002, 0.001,  0.014,  0.005, 0.004, 0.003]
  };

  // Historical Breaking News Shocks (month index 0..119)
  const EVENTS = [
    { m: 2,   type: 'bull', text: '2016.03 알파고 쇼크! AI 기대감에 나스닥 기술주 급등', fx: { nasdaq: 0.14, kospi: 0.05 } },
    { m: 11,  type: 'bull', text: '2016.12 미국 금리인상 불확실성 해소 · 글로벌 산타랠리!', fx: { kospi: 0.08, nasdaq: 0.09, btc: 0.22 } },
    { m: 22,  type: 'bull', text: '2017.11 비트코인 김치프리미엄 광풍! 2,000만 원 돌파 임박', fx: { btc: 0.58, kospi: 0.06 } },
    { m: 24,  type: 'bear', text: '2018.01 "박상기의 난" 코인 거래소 폐쇄 발언! 비트코인 폭락', fx: { btc: -0.44, bond: 0.05 } },
    { m: 33,  type: 'bear', text: '2018.10 미중 무역전쟁 격화 · 검은 10월 증시 급락', fx: { kospi: -0.15, nasdaq: -0.13, bond: 0.06 } },
    { m: 50,  type: 'bear', text: '2020.03 코로나19 팬데믹! 글로벌 서킷브레이커 동시 발동', fx: { kospi: -0.24, nasdaq: -0.20, btc: -0.34, bond: 0.12 } },
    { m: 53,  type: 'bull', text: '2020.06 동학개미운동 & 연준 무제한 돈풀기! V자 대반등', fx: { kospi: 0.20, nasdaq: 0.24, btc: 0.35, apt: 0.08 } },
    { m: 60,  type: 'bull', text: '2021.01 코스피 사상 첫 3,000 돌파! 영끌·빚투 불장 피버', fx: { kospi: 0.16, apt: 0.11, btc: 0.42 } },
    { m: 76,  type: 'bear', text: '2022.05 루나·테라 폭락 & 연준 자이언트스텝! 유동성 쇼크', fx: { btc: -0.42, nasdaq: -0.18, kospi: -0.14, apt: -0.07, bond: 0.11 } },
    { m: 86,  type: 'bull', text: '2023.03 챗GPT 열풍 & 엔비디아 어닝 서프라이즈! AI 불장 시작', fx: { nasdaq: 0.25, kospi: 0.10, btc: 0.26 } },
    { m: 96,  type: 'bull', text: '2024.01 미국 비트코인 현물 ETF 전격 승인! 기관 자금 유입', fx: { btc: 0.45, nasdaq: 0.12 } },
    { m: 103, type: 'bear', text: '2024.08 엔캐리 트레이드 청산 쇼크! 아시아 증시 일시 급락', fx: { kospi: -0.13, nasdaq: -0.10, bond: 0.08 } },
    { m: 111, type: 'bull', text: '2025.04 AI 에이전트 슈퍼사이클! 빅테크·반도체 사상 최고치', fx: { nasdaq: 0.22, kospi: 0.14, btc: 0.28, apt: 0.07 } }
  ];

  // Reigns-style Emergency Dilemmas (auto-pause game)
  const DILEMMAS = [
    {
      m: 18,
      title: '🍻 대학 동기의 은밀한 코인 찌라시',
      desc: '“야, 나만 아는 알트코인 곧 상장한대. 500만 원만 같이 넣자. 대박 아니면 휴지조각!”',
      choices: [
        {
          label: '🔥 500만 원 베팅! (50% 대박 +1,800만 / 50% 상폐)',
          cls: 'gbtn--gold',
          run: (s) => {
            if (s.cash < 500) return '현금이 부족해 베팅하지 못했습니다. (멘탈 +5)';
            s.cash -= 500;
            if (Math.random() < 0.55) {
              s.cash += 1800;
              sfx.bull();
              spawnCoins(26);
              return '🎉 상장 빔 적중! +1,800만 원 현금 획득!';
            } else {
              s.hp = Math.max(0, s.hp - 15);
              sfx.crash();
              return '💀 러그풀 당했다... 500만 원 증발 & 멘탈 -15';
            }
          }
        },
        {
          label: '🛡️ 정중히 거절하고 안전하게 존버 (멘탈 +12)',
          cls: 'gbtn--cyan',
          run: (s) => {
            s.hp = Math.min(100, s.hp + 12);
            sfx.skill();
            return '🧘 유혹을 이겨냈습니다! 멘탈 +12 회복';
          }
        }
      ]
    },
    {
      m: 49,
      title: '😷 2020년 초, 심상치 않은 전염병 뉴스',
      desc: '해외에서 원인 불명의 바이러스가 퍼지고 있다는 속보가 떴습니다. 미리 대응할까요?',
      choices: [
        {
          label: '🛡️ 긴급 방어막 8개월 장착 (-100만, 폭락 피해 반감)',
          cls: 'gbtn--cyan',
          run: (s) => {
            s.cash = Math.max(0, s.cash - 100);
            s.shieldMonths = Math.max(s.shieldMonths, 8);
            sfx.skill();
            return '🛡️ 8개월 폭락 방어막 가동! 다가올 쇼크에 대비했습니다.';
          }
        },
        {
          label: '💰 공포에 살 준비! 비상금 대출 +1,500만 확보',
          cls: 'gbtn--purple',
          run: (s) => {
            s.cash += 1500;
            s.debt += 1500;
            sfx.buy();
            return '💵 총알 +1,500만 장전 완료! 폭락장 저점 매수를 노리세요.';
          }
        }
      ]
    },
    {
      m: 73,
      title: '📈 2022 금리 폭등기! 본업 풀야근 제안',
      desc: '시장이 흔들리는 가운데 회사에서 특별 프로젝트 야근 수당 +2,000만 원을 제안했습니다.',
      choices: [
        {
          label: '💼 영혼을 갈아 야근한다 (+2,000만 현금 / 멘탈 -22)',
          cls: 'gbtn--gold',
          run: (s) => {
            s.cash += 2000;
            s.hp = Math.max(0, s.hp - 22);
            sfx.sell();
            spawnCoins(18);
            return '💸 야근 수당 +2,000만 입금! 대신 멘탈이 -22 깎였습니다.';
          }
        },
        {
          label: '🏝️ 워라밸 사수 & 리프레시 휴가 (멘탈 +30)',
          cls: 'gbtn--green',
          run: (s) => {
            s.hp = Math.min(100, s.hp + 30);
            sfx.skill();
            return '☕ 푹 쉬고 멘탈 +30 회복! 멘탈이 곧 생존입니다.';
          }
        }
      ]
    },
    {
      m: 98,
      title: '🤖 2024 AI 혁명! 막판 승부수',
      desc: '마지막 2년! AI 반도체와 비트코인 ETF로 시장이 뜨겁습니다. 어떻게 승부를 볼까요?',
      choices: [
        {
          label: '🚀 야수의 심장! 나스닥 + 비트코인 보너스 각 3주 매수 (-300만)',
          cls: 'gbtn--gold',
          run: (s) => {
            const cost = Math.min(s.cash, 300);
            s.cash -= cost;
            s.assets.nasdaq.qty += 3;
            s.assets.btc.qty += 3;
            sfx.bull();
            spawnCoins(24);
            return '🔥 AI·코인 부스터 발동! 나스닥 3주 + 비트코인 3주 획득!';
          }
        },
        {
          label: '🏦 대출 이자 감면 협상 (대출 30% 탕감 & 멘탈 +15)',
          cls: 'gbtn--cyan',
          run: (s) => {
            const cut = Math.round(s.debt * 0.3);
            s.debt -= cut;
            s.hp = Math.min(100, s.hp + 15);
            sfx.skill();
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
    speed: 1,         // 1, 2, 3
    month: 0,         // 0..120
    cash: START_CASH,
    debt: 0,
    hp: 100,
    combo: 0,
    maxCombo: 0,
    houseTier: 0,
    shieldMonths: 0,
    insiderCd: 0,
    mood: 'idle',     // 'idle' | 'bull' | 'bear'
    moodTimer: 0,
    flashAlpha: 0,
    flashColor: '#fbbf24',
    lastNet: START_CASH,
    assets: {},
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
      state.assets[def.id] = {
        ...def,
        price: def.start,
        prevPrice: def.start,
        chg: 0,
        qty: 0,
        costBasis: 0,
        history: hist
      };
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
    state.combo = 0;
    state.maxCombo = 0;
    state.houseTier = 0;
    state.shieldMonths = 0;
    state.insiderCd = 0;
    state.mood = 'idle';
    state.moodTimer = 0;
    state.flashAlpha = 0;
    state.lastNet = START_CASH;
    state.triggeredEvents.clear();
    state.triggeredDilemmas.clear();
    particles.length = 0;
    rainDrops.length = 0;
    initAssets();
    buildMarketCards();
    setBreaking('neutral', '2016년 새해! 1,000만 원으로 신림동 고시원 탈출을 시작하세요!');
    $('start-overlay').hidden = true;
    $('dilemma-overlay').hidden = true;
    $('end-overlay').hidden = true;
    $('btn-pause').textContent = '⏸';
    $('btn-spd').textContent = '1×';
    renderHUD();
    renderMarketCards();
    sfx.bull();
    spawnCoins(14);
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
    for (const id in state.assets) {
      holdings += state.assets[id].qty * state.assets[id].price;
    }
    return state.cash + holdings - state.debt;
  }
  function getHouse(net) {
    let h = HOUSES[0];
    for (const item of HOUSES) {
      if (net >= item.min) h = item;
    }
    return h;
  }

  // ---------- Visual FX (Toast, Floating Text, Screen Shake) ----------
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

  // ---------- Market Cards DOM ----------
  function buildMarketCards() {
    const deck = $('market-deck');
    deck.innerHTML = '';
    for (const def of ASSET_DEFS) {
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
        <canvas class="spark" id="sp-${def.id}" width="220" height="44"></canvas>
        <div class="acard__hold mono">
          <span id="hd-${def.id}">보유 0주</span>
          <strong id="pn-${def.id}">-</strong>
        </div>
        <div class="acard__btns">
          <button class="tbtn tbtn--buy" data-act="buy" data-id="${def.id}" type="button">🔥 매수</button>
          <button class="tbtn tbtn--sell" data-act="sell" data-id="${def.id}" type="button">💧 전량매도</button>
        </div>
      `;
      deck.appendChild(card);
    }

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
    // Spend ~50% of cash per tap (or all remaining cash if < 2x price or small)
    const budget = state.cash <= a.price * 2.5 ? state.cash : state.cash * 0.5;
    const qty = Math.max(1, Math.floor(budget / a.price));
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
    if (a.qty <= 0) {
      showToast(`${a.name} 보유 수량이 없습니다.`);
      return;
    }
    const proceeds = a.qty * a.price;
    const profit = proceeds - a.costBasis;
    state.cash += proceeds;
    a.qty = 0;
    a.costBasis = 0;
    sfx.sell();
    if (profit >= 0) {
      spawnCoins(Math.min(24, 6 + Math.floor(profit / 150)));
      floatText(`+${fmtMan(profit)} 익절!`, '#fbbf24', cx, cy);
    } else {
      floatText(`${fmtMan(profit)} 손절`, '#60a5fa', cx, cy);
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
    for (const v of hist) {
      if (v < min) min = v;
      if (v > max) max = v;
    }
    const span = Math.max(0.01, max - min);
    const pad = 5;

    ctx.beginPath();
    hist.forEach((v, i) => {
      const x = (i / (hist.length - 1)) * w;
      const y = h - pad - ((v - min) / span) * (h - pad * 2);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    const up = a.chg >= 0;
    ctx.strokeStyle = up ? '#ff5e78' : '#60a5fa';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Fill area
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, up ? 'rgba(255,71,87,0.32)' : 'rgba(59,130,246,0.32)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fill();
  }

  function renderMarketCards() {
    for (const def of ASSET_DEFS) {
      const a = state.assets[def.id];
      const card = $(`card-${def.id}`);
      if (!card) continue;
      card.classList.toggle('up', a.chg > 0.005);
      card.classList.toggle('down', a.chg < -0.005);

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
        hdEl.textContent = `보유 ${a.qty}주 (${fmtMan(val)})`;
        pnEl.textContent = `${pnlPct >= 0 ? '+' : ''}${pnlPct.toFixed(1)}%`;
        pnEl.style.color = pnlPct >= 0 ? '#ff6b81' : '#60a5fa';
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

    $('net-worth').textContent = `${fmtMan(net)} 원`;
    const roiEl = $('net-roi');
    roiEl.textContent = `${roi >= 0 ? '+' : ''}${roi.toFixed(1)}%`;
    roiEl.className = `net-roi mono ${roi >= 0 ? 'up' : 'down'}`;

    $('cash-val').textContent = fmtMan(state.cash);
    $('debt-val').textContent = state.debt > 0 ? `${fmtMan(state.debt)}` : '0원';

    const comboEl = $('combo-pill');
    if (state.combo >= 2) {
      comboEl.hidden = false;
      comboEl.textContent = state.combo >= 4 ? `🔥 FEVER ×${state.combo}!` : `🔥 ${state.combo} COMBO!`;
    } else {
      comboEl.hidden = true;
    }

    // Skill buttons status
    $('cd-in').textContent = state.insiderCd > 0 ? `${state.insiderCd}개월` : 'READY';
    $('sk-insider').disabled = state.insiderCd > 0 || !state.started || state.ended;
    const hedgeBtn = $('sk-hedge');
    hedgeBtn.innerHTML = state.shieldMonths > 0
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

    // 1. Monthly salary & loan interest
    const yearIdx = Math.min(9, Math.floor((state.month - 1) / 12));
    const salary = yearIdx < 3 ? 60 : yearIdx < 6 ? 80 : 100;
    state.cash += salary;

    const rate = (yearIdx === 6 || yearIdx === 7) ? 0.011 : 0.006; // 2022~2023 high interest
    if (state.debt > 0) {
      const interest = Math.round(state.debt * rate);
      state.cash -= interest;
      if (state.cash < 0) {
        state.debt += Math.abs(state.cash);
        state.cash = 0;
      }
    }

    // 2. Check historical breaking event
    const ev = EVENTS.find((e) => e.m === state.month && !state.triggeredEvents.has(e.m));
    if (ev) {
      state.triggeredEvents.add(ev.m);
      setBreaking(ev.type, ev.text);
      if (ev.type === 'bull') {
        sfx.bull();
        state.mood = 'bull';
        state.moodTimer = 140;
        spawnCoins(20);
      } else {
        sfx.crash();
        shakeScreen();
        state.mood = 'bear';
        state.moodTimer = 160;
        spawnRain(32);
      }
    }

    // 3. Update asset prices
    for (const def of ASSET_DEFS) {
      const a = state.assets[def.id];
      a.prevPrice = a.price;
      const drift = YEAR_DRIFT[def.id][yearIdx] || 0.005;
      const noise = (Math.random() + Math.random() - 1) * def.vol; // triangular noise
      let chg = drift + noise;
      if (ev && ev.fx[def.id]) chg += ev.fx[def.id];

      // Crash shield halves losses
      if (state.shieldMonths > 0 && chg < 0) chg *= 0.45;

      // Clamp single-month move
      chg = Math.max(-0.48, Math.min(0.68, chg));
      a.price = Math.max(2, Math.round(a.price * (1 + chg) * 10) / 10);
      a.chg = (a.price - a.prevPrice) / a.prevPrice;
      a.history.push(a.price);
      if (a.history.length > 24) a.history.shift();
    }

    // 4. Evaluate net worth delta, combo, mental HP, house tier
    const net = calcNetWorth();
    const diff = net - state.lastNet;
    const diffPct = state.lastNet > 0 ? diff / state.lastNet : 0;
    state.lastNet = net;

    if (diffPct >= 0.03) {
      state.combo += 1;
      if (state.combo > state.maxCombo) state.maxCombo = state.combo;
      state.hp = Math.min(100, state.hp + 2);
      if (diffPct >= 0.09) {
        state.mood = 'bull';
        state.moodTimer = Math.max(state.moodTimer, 90);
        spawnCoins(12);
      }
    } else if (diffPct <= -0.05) {
      state.combo = 0;
      const hpLoss = state.shieldMonths > 0 ? 2 : Math.min(18, Math.round(Math.abs(diffPct) * 85));
      state.hp = Math.max(0, state.hp - hpLoss);
      state.mood = 'bear';
      state.moodTimer = Math.max(state.moodTimer, 110);
      if (hpLoss >= 8) {
        shakeScreen();
        floatText(`💔 멘탈 -${hpLoss}`, '#ff4757', window.innerWidth * 0.5, 140);
      }
    } else {
      if (diff < 0) state.combo = 0;
    }

    // House evolution check
    const newHouse = getHouse(net);
    if (newHouse.tier > state.houseTier) {
      state.houseTier = newHouse.tier;
      state.flashAlpha = 0.85;
      state.flashColor = '#fbbf24';
      sfx.levelUp();
      spawnCoins(34);
      showToast(`🎉 주거 업그레이드! ${newHouse.name} 입성!`);
      floatText(`LEVEL UP! ${newHouse.short}`, '#fbbf24', window.innerWidth * 0.5, 160);
    } else if (newHouse.tier < state.houseTier) {
      state.houseTier = newHouse.tier;
      showToast(`📉 자산 하락으로 ${newHouse.name}으로 강등...`);
    }

    renderHUD();
    renderMarketCards();

    // 5. Check Game Over or Victory
    if (net <= 0) {
      endGame('margin');
      return;
    }
    if (state.hp <= 0) {
      endGame('mental');
      return;
    }
    if (state.month >= TOTAL_MONTHS) {
      endGame('win');
      return;
    }

    // 6. Check Reigns-style dilemma popup
    const dil = DILEMMAS.find((d) => d.m === state.month && !state.triggeredDilemmas.has(d.m));
    if (dil) {
      state.triggeredDilemmas.add(dil.m);
      openDilemma(dil);
    }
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
    const net = Math.max(0, calcNetWorth());
    const roi = ((net - START_CASH) / START_CASH) * 100;
    const house = getHouse(net);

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
      if (net >= 30000) {
        title = '👑 여의도 전설의 투신!';
        sub = '1,000만 원으로 3억 이상 달성! 펜트하우스에서 샴페인을 터뜨립니다.';
      } else if (net >= 12000) {
        title = '🌆 한강뷰 성공 신화!';
        sub = '10년의 폭락장을 뚫고 당당히 억대 자산가 반열에 올랐습니다.';
      } else if (net >= 4000) {
        title = '🏢 고시원 탈출 성공!';
        sub = '험난한 장세 속에서도 자산을 불려 오피스텔로 이사했습니다.';
      } else {
        title = '🏚️ 가까스로 생존 완주';
        sub = '살아남은 자가 강한 자! 다음 회차엔 찌라시와 방어막을 활용해 보세요.';
      }
      sfx.levelUp();
      spawnCoins(40);
    }

    $('end-kicker').textContent = kicker;
    $('end-title').textContent = title;
    $('end-sub').textContent = sub;
    $('e-net').textContent = `${fmtMan(net)} 원`;
    $('e-house').textContent = house.name;
    $('e-roi').textContent = `${roi >= 0 ? '+' : ''}${roi.toFixed(1)}%`;
    $('e-combo').textContent = `${state.maxCombo} COMBO`;
    $('end-overlay').hidden = false;
  }

  function downloadPngReport() {
    const net = Math.max(0, calcNetWorth());
    const roi = ((net - START_CASH) / START_CASH) * 100;
    const house = getHouse(net);
    const grade = net >= 30000 ? 'SSS' : net >= 12000 ? 'S' : net >= 4000 ? 'A' : net >= 1500 ? 'B' : 'F';

    const cv = document.createElement('canvas');
    cv.width = 960; cv.height = 540;
    const ctx = cv.getContext('2d');

    const bg = ctx.createLinearGradient(0, 0, 960, 540);
    bg.addColorStop(0, '#0f172a');
    bg.addColorStop(1, '#1e1b4b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 960, 540);

    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 6;
    ctx.strokeRect(20, 20, 920, 500);

    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 22px "IBM Plex Mono", monospace';
    ctx.fillText('2016 → 2026 영끌 투자 생존기 · OFFICIAL REPORT', 54, 78);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 44px "Noto Sans KR", sans-serif';
    ctx.fillText($('end-title').textContent, 54, 142);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 22px "Noto Sans KR", sans-serif';
    ctx.fillText(`최종 주거지: ${house.name}`, 54, 192);

    // Grade Badge
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(820, 145, 72, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 58px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(grade, 820, 165);
    ctx.textAlign = 'left';

    const stats = [
      ['최종 순자산', `${fmtMan(net)} 원`],
      ['누적 수익률', `${roi >= 0 ? '+' : ''}${roi.toFixed(1)}%`],
      ['생존 기간', `${fmtDate(state.month)} (${state.month}개월)`],
      ['최고 콤보', `${state.maxCombo} COMBO`]
    ];
    stats.forEach(([k, v], i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const x = 54 + col * 435;
      const y = 245 + row * 120;
      ctx.fillStyle = 'rgba(15,23,42,0.75)';
      ctx.fillRect(x, y, 410, 96);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, 410, 96);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '700 18px "Noto Sans KR", sans-serif';
      ctx.fillText(k, x + 22, y + 34);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '900 30px "IBM Plex Mono", monospace';
      ctx.fillText(v, x + 22, y + 74);
    });

    ctx.fillStyle = '#64748b';
    ctx.font = '600 16px "IBM Plex Mono", monospace';
    ctx.fillText('invest-2016.vercel.app', 54, 498);

    const link = document.createElement('a');
    link.download = 'invest-2016-result.png';
    link.href = cv.toDataURL('image/png');
    link.click();
    showToast('📸 성적표 PNG 저장 완료!');
  }

  // ---------- Living 2D Trader Room & Skyline Canvas (60fps) ----------
  const roomCv = $('room-canvas');
  const rctx = roomCv.getContext('2d');
  const particles = [];
  const rainDrops = [];
  let frame = 0;

  function spawnCoins(count = 16) {
    for (let i = 0; i < count; i++) {
      particles.push({
        x: 120 + Math.random() * 720,
        y: -10 - Math.random() * 60,
        vx: (Math.random() - 0.5) * 2.4,
        vy: 1.8 + Math.random() * 3.2,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.2,
        kind: Math.random() < 0.65 ? 'coin' : 'bill',
        life: 110 + Math.random() * 50
      });
    }
  }

  function spawnRain(count = 28) {
    for (let i = 0; i < count; i++) {
      rainDrops.push({
        x: Math.random() * 960,
        y: Math.random() * 240,
        vy: 7 + Math.random() * 5,
        life: 90 + Math.random() * 50
      });
    }
  }

  function drawRoom() {
    frame += 1;
    const W = roomCv.width, H = roomCv.height;
    const tier = state.houseTier;
    const isBear = state.mood === 'bear' && state.moodTimer > 0;
    const isBull = state.mood === 'bull' && state.moodTimer > 0;
    if (state.moodTimer > 0) state.moodTimer -= 1;

    // 1. Background Wall & Window Skyline by House Tier
    if (tier === 0) {
      // 신림동 고시원
      rctx.fillStyle = '#231f20';
      rctx.fillRect(0, 0, W, H);
      // Brick/wallpaper stripes
      rctx.fillStyle = '#2c2627';
      for (let x = 0; x < W; x += 48) rctx.fillRect(x, 0, 24, H);
      // Tiny window
      rctx.fillStyle = isBear ? '#0f172a' : '#182238';
      rctx.fillRect(620, 48, 170, 105);
      rctx.strokeStyle = '#52525b';
      rctx.lineWidth = 6;
      rctx.strokeRect(620, 48, 170, 105);
      rctx.beginPath(); rctx.moveTo(705, 48); rctx.lineTo(705, 153); rctx.stroke();
      // Poster on left wall
      rctx.fillStyle = '#fef3c7';
      rctx.fillRect(120, 74, 128, 72);
      rctx.fillStyle = '#b91c1c';
      rctx.font = '900 15px "Noto Sans KR", sans-serif';
      rctx.fillText('존버는 승리!', 138, 108);
      rctx.fillStyle = '#1c1917';
      rctx.font = '700 12px "IBM Plex Mono", monospace';
      rctx.fillText('목표: 고시원 탈출', 132, 130);
    } else if (tier === 1) {
      // 원룸 오피스텔
      const g = rctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#1e293b'); g.addColorStop(1, '#0f172a');
      rctx.fillStyle = g; rctx.fillRect(0, 0, W, H);
      // Medium city window
      const wg = rctx.createLinearGradient(0, 35, 0, 180);
      wg.addColorStop(0, '#0f172a'); wg.addColorStop(1, '#1e3a5f');
      rctx.fillStyle = wg; rctx.fillRect(480, 38, 360, 140);
      // Distant apartment silhouettes
      rctx.fillStyle = '#090e1a';
      [500, 560, 640, 720, 780].forEach((bx, i) => {
        const bh = 60 + (i % 3) * 26;
        rctx.fillRect(bx, 178 - bh, 46, bh);
        rctx.fillStyle = '#fde047';
        for (let wy = 178 - bh + 10; wy < 170; wy += 16) {
          if ((wy + i * 7) % 3 !== 0) rctx.fillRect(bx + 8, wy, 8, 8);
          if ((wy + i * 11) % 2 === 0) rctx.fillRect(bx + 26, wy, 8, 8);
        }
        rctx.fillStyle = '#090e1a';
      });
      rctx.strokeStyle = '#475569'; rctx.lineWidth = 6;
      rctx.strokeRect(480, 38, 360, 140);
    } else if (tier === 2) {
      // 한강뷰 레지던스
      const g = rctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#090d24'); g.addColorStop(0.55, '#1e1b4b'); g.addColorStop(1, '#0f172a');
      rctx.fillStyle = g; rctx.fillRect(0, 0, W, H);
      // Stars
      rctx.fillStyle = 'rgba(255,255,255,0.65)';
      for (let i = 0; i < 24; i++) {
        const sx = (i * 97) % W, sy = 18 + ((i * 53) % 70);
        rctx.fillRect(sx, sy, 2, 2);
      }
      // 63 Building & Namsan Tower silhouette
      rctx.fillStyle = '#eab308';
      rctx.fillRect(720, 58, 38, 120);
      rctx.fillStyle = '#38bdf8';
      rctx.fillRect(210, 40, 6, 130);
      rctx.beginPath(); rctx.arc(213, 56, 14, 0, Math.PI * 2); rctx.fill();
      // Han River shimmer
      rctx.fillStyle = '#0c4a6e';
      rctx.fillRect(0, 152, W, 44);
      rctx.fillStyle = 'rgba(56,189,248,0.45)';
      for (let i = 0; i < 18; i++) {
        const rx = ((i * 67 + frame * 0.6) % (W + 40)) - 20;
        rctx.fillRect(rx, 160 + (i % 3) * 10, 34, 3);
      }
      // Window mullions
      rctx.strokeStyle = 'rgba(15,23,42,0.85)'; rctx.lineWidth = 8;
      [240, 480, 720].forEach((x) => { rctx.beginPath(); rctx.moveTo(x, 0); rctx.lineTo(x, 200); rctx.stroke(); });
      // Neon LED ceiling accent
      rctx.fillStyle = '#a855f7';
      rctx.fillRect(0, 0, W, 5);
    } else {
      // 여의도 펜트하우스
      const g = rctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#1c1208'); g.addColorStop(0.5, '#3b2009'); g.addColorStop(1, '#140c04');
      rctx.fillStyle = g; rctx.fillRect(0, 0, W, H);
      // Golden city skyline
      for (let i = 0; i < 16; i++) {
        const bx = i * 62;
        const bh = 65 + ((i * 37) % 85);
        rctx.fillStyle = '#291708';
        rctx.fillRect(bx, 195 - bh, 50, bh);
        rctx.fillStyle = 'rgba(251,191,36,0.55)';
        for (let wy = 195 - bh + 12; wy < 188; wy += 18) {
          rctx.fillRect(bx + 10, wy, 30, 5);
        }
      }
      // Glowing Holographic Golden Bull emblem on right
      const pulse = 0.8 + Math.sin(frame * 0.08) * 0.2;
      rctx.save();
      rctx.globalAlpha = 0.25 * pulse;
      rctx.fillStyle = '#fbbf24';
      rctx.beginPath(); rctx.arc(790, 120, 56, 0, Math.PI * 2); rctx.fill();
      rctx.globalAlpha = 0.95;
      rctx.font = '60px sans-serif';
      rctx.fillText('🐂', 758, 140);
      rctx.restore();
      // Gold trim
      rctx.fillStyle = '#fbbf24';
      rctx.fillRect(0, 0, W, 6);
    }

    // Bear market red alarm overlay + lightning
    if (isBear) {
      const pulse = 0.14 + Math.sin(frame * 0.28) * 0.09;
      rctx.fillStyle = `rgba(239, 68, 68, ${pulse})`;
      rctx.fillRect(0, 0, W, H);
      if (frame % 37 === 0) {
        rctx.strokeStyle = '#e0f2fe';
        rctx.lineWidth = 3;
        rctx.beginPath();
        rctx.moveTo(690, 0); rctx.lineTo(665, 65); rctx.lineTo(705, 95); rctx.lineTo(675, 165);
        rctx.stroke();
      }
    }

    // 2. Desk & Monitors (scales with house tier)
    const deskY = 205;
    rctx.fillStyle = tier === 3 ? '#451a03' : tier === 2 ? '#1e293b' : '#3f2e21';
    rctx.fillRect(140, deskY, 680, 95);
    rctx.fillStyle = tier === 3 ? '#b45309' : tier === 2 ? '#38bdf8' : '#5c4033';
    rctx.fillRect(140, deskY, 680, 7);

    // Monitors (1 / 2 / 3 / 4 screens)
    const monCount = tier + 1;
    const monW = 92, monH = 58;
    const startX = 480 - ((monCount * (monW + 10) - 10) / 2);
    for (let i = 0; i < monCount; i++) {
      const mx = startX + i * (monW + 10);
      const my = deskY - monH - 8;
      // Stand
      rctx.fillStyle = '#475569';
      rctx.fillRect(mx + monW / 2 - 6, my + monH, 12, 9);
      // Bezel
      rctx.fillStyle = '#090d1a';
      rctx.fillRect(mx, my, monW, monH);
      rctx.strokeStyle = tier === 3 ? '#fbbf24' : '#334155';
      rctx.lineWidth = 2;
      rctx.strokeRect(mx, my, monW, monH);
      // Mini live chart on monitor
      const asset = state.assets[ASSET_DEFS[i % ASSET_DEFS.length].id];
      const up = asset ? asset.chg >= 0 : true;
      rctx.strokeStyle = up ? '#ff4757' : '#38bdf8';
      rctx.lineWidth = 2;
      rctx.beginPath();
      for (let px = 0; px < 10; px++) {
        const lx = mx + 6 + px * 8.5;
        const ly = my + 30 + Math.sin(frame * 0.09 + px + i * 2) * 14 * (up ? -1 : 1);
        if (px === 0) rctx.moveTo(lx, ly);
        else rctx.lineTo(lx, ly);
      }
      rctx.stroke();
    }

    // Desk props by tier
    if (tier === 0) {
      // Cup ramen + steam
      rctx.fillStyle = '#ef4444';
      rctx.fillRect(210, deskY - 26, 26, 26);
      rctx.fillStyle = '#fef3c7';
      rctx.fillRect(208, deskY - 30, 30, 5);
      rctx.strokeStyle = 'rgba(255,255,255,0.45)';
      rctx.lineWidth = 2;
      rctx.beginPath();
      const sw = Math.sin(frame * 0.1) * 4;
      rctx.moveTo(222, deskY - 34); rctx.quadraticCurveTo(222 + sw, deskY - 46, 222 - sw, deskY - 58);
      rctx.stroke();
    } else if (tier === 1) {
      // Iced coffee
      rctx.fillStyle = '#78350f';
      rctx.fillRect(212, deskY - 28, 18, 28);
      rctx.fillStyle = '#22c55e';
      rctx.fillRect(220, deskY - 40, 3, 14);
    } else if (tier >= 2) {
      // Champagne / luxury trophy
      rctx.fillStyle = '#fbbf24';
      rctx.fillRect(212, deskY - 36, 14, 36);
      rctx.fillStyle = '#fef08a';
      rctx.fillRect(215, deskY - 46, 8, 12);
    }

    // 3. Animated Trader Character (center foreground)
    const tx = 480;
    const bob = isBull ? -Math.abs(Math.sin(frame * 0.25)) * 12 : Math.sin(frame * 0.09) * 2.5;
    const ty = deskY + 26 + bob;

    // Fever aura
    if (state.combo >= 3) {
      rctx.save();
      rctx.strokeStyle = 'rgba(251,191,36,0.55)';
      rctx.lineWidth = 4;
      rctx.beginPath();
      rctx.arc(tx, ty - 28, 48 + Math.sin(frame * 0.2) * 5, 0, Math.PI * 2);
      rctx.stroke();
      rctx.restore();
    }

    // Torso / Hoodie or Suit
    rctx.fillStyle = tier === 3 ? '#f59e0b' : tier === 2 ? '#3b82f6' : tier === 1 ? '#10b981' : '#64748b';
    rctx.beginPath();
    rctx.roundRect(tx - 28, ty - 14, 56, 48, 14);
    rctx.fill();

    // Arms
    rctx.strokeStyle = tier === 3 ? '#fbbf24' : '#cbd5e1';
    rctx.lineWidth = 10;
    rctx.lineCap = 'round';
    if (isBull) {
      // Cheering arms up!
      rctx.beginPath(); rctx.moveTo(tx - 24, ty - 4); rctx.lineTo(tx - 48, ty - 42); rctx.stroke();
      rctx.beginPath(); rctx.moveTo(tx + 24, ty - 4); rctx.lineTo(tx + 48, ty - 42); rctx.stroke();
    } else if (isBear) {
      // Holding head in despair
      rctx.beginPath(); rctx.moveTo(tx - 24, ty - 4); rctx.lineTo(tx - 26, ty - 38); rctx.stroke();
      rctx.beginPath(); rctx.moveTo(tx + 24, ty - 4); rctx.lineTo(tx + 26, ty - 38); rctx.stroke();
    } else {
      // Typing rapidly
      const tap = Math.sin(frame * 0.45) * 4;
      rctx.beginPath(); rctx.moveTo(tx - 24, ty - 2); rctx.lineTo(tx - 34, ty + 14 + tap); rctx.stroke();
      rctx.beginPath(); rctx.moveTo(tx + 24, ty - 2); rctx.lineTo(tx + 34, ty + 14 - tap); rctx.stroke();
    }

    // Head
    rctx.fillStyle = '#fde68a';
    rctx.beginPath();
    rctx.arc(tx, ty - 38, 22, 0, Math.PI * 2);
    rctx.fill();

    // Hair
    rctx.fillStyle = '#1e293b';
    rctx.beginPath();
    rctx.arc(tx, ty - 44, 22, Math.PI, Math.PI * 2);
    rctx.fill();

    // Eyes / Sunglasses / Expression
    if (state.combo >= 3) {
      // Cool Fever Sunglasses
      rctx.fillStyle = '#090d1a';
      rctx.fillRect(tx - 17, ty - 44, 15, 9);
      rctx.fillRect(tx + 2, ty - 44, 15, 9);
      rctx.fillRect(tx - 2, ty - 41, 4, 3);
      // Grin
      rctx.strokeStyle = '#1e293b'; rctx.lineWidth = 2.5;
      rctx.beginPath(); rctx.arc(tx, ty - 31, 7, 0, Math.PI); rctx.stroke();
    } else if (isBear) {
      // Panicked X eyes + sweat
      rctx.strokeStyle = '#1e293b'; rctx.lineWidth = 2.2;
      rctx.beginPath();
      rctx.moveTo(tx - 11, ty - 43); rctx.lineTo(tx - 5, ty - 37);
      rctx.moveTo(tx - 5, ty - 43); rctx.lineTo(tx - 11, ty - 37);
      rctx.moveTo(tx + 5, ty - 43); rctx.lineTo(tx + 11, ty - 37);
      rctx.moveTo(tx + 11, ty - 43); rctx.lineTo(tx + 5, ty - 37);
      rctx.stroke();
      // Open shocked mouth
      rctx.fillStyle = '#ef4444';
      rctx.beginPath(); rctx.arc(tx, ty - 26, 5, 0, Math.PI * 2); rctx.fill();
      // Sweat drop
      rctx.fillStyle = '#38bdf8';
      rctx.beginPath(); rctx.arc(tx + 25, ty - 45 + (frame % 16), 4, 0, Math.PI * 2); rctx.fill();
    } else {
      // Normal / Happy eyes
      const blink = frame % 160 < 5;
      rctx.fillStyle = '#0f172a';
      if (blink) {
        rctx.fillRect(tx - 11, ty - 40, 6, 2);
        rctx.fillRect(tx + 5, ty - 40, 6, 2);
      } else {
        rctx.beginPath(); rctx.arc(tx - 8, ty - 40, 3, 0, Math.PI * 2); rctx.fill();
        rctx.beginPath(); rctx.arc(tx + 8, ty - 40, 3, 0, Math.PI * 2); rctx.fill();
      }
      rctx.strokeStyle = '#0f172a'; rctx.lineWidth = 2;
      rctx.beginPath();
      if (isBull) rctx.arc(tx, ty - 32, 7, 0, Math.PI);
      else { rctx.moveTo(tx - 5, ty - 29); rctx.lineTo(tx + 5, ty - 29); }
      rctx.stroke();
    }

    // 4. Particles (Falling Coins & Bills)
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx; p.y += p.vy; p.rot += p.vrot; p.life -= 1;
      rctx.save();
      rctx.translate(p.x, p.y);
      rctx.rotate(p.rot);
      if (p.kind === 'coin') {
        rctx.fillStyle = '#fbbf24';
        rctx.beginPath(); rctx.arc(0, 0, 8, 0, Math.PI * 2); rctx.fill();
        rctx.strokeStyle = '#b45309'; rctx.lineWidth = 2; rctx.stroke();
      } else {
        rctx.fillStyle = '#22c55e';
        rctx.fillRect(-10, -5, 20, 10);
        rctx.strokeStyle = '#14532d'; rctx.lineWidth = 1.5; rctx.strokeRect(-10, -5, 20, 10);
      }
      rctx.restore();
      if (p.life <= 0 || p.y > H + 20) particles.splice(i, 1);
    }

    // Rain streaks on crashes
    rctx.strokeStyle = 'rgba(147, 197, 253, 0.55)';
    rctx.lineWidth = 2;
    for (let i = rainDrops.length - 1; i >= 0; i--) {
      const r = rainDrops[i];
      r.y += r.vy; r.x -= 1.5; r.life -= 1;
      rctx.beginPath(); rctx.moveTo(r.x, r.y); rctx.lineTo(r.x - 4, r.y + 14); rctx.stroke();
      if (r.y > H) { r.y = -10; r.x = Math.random() * W; }
      if (r.life <= 0) rainDrops.splice(i, 1);
    }

    // Level-up golden flash
    if (state.flashAlpha > 0) {
      rctx.fillStyle = state.flashColor;
      rctx.globalAlpha = state.flashAlpha;
      rctx.fillRect(0, 0, W, H);
      rctx.globalAlpha = 1;
      state.flashAlpha = Math.max(0, state.flashAlpha - 0.035);
    }

    // 5. Bottom 10-Year Progress Track
    const prog = Math.min(1, state.month / TOTAL_MONTHS);
    rctx.fillStyle = 'rgba(0,0,0,0.55)';
    rctx.fillRect(0, H - 8, W, 8);
    const pg = rctx.createLinearGradient(0, 0, W, 0);
    pg.addColorStop(0, '#38bdf8'); pg.addColorStop(0.5, '#a855f7'); pg.addColorStop(1, '#fbbf24');
    rctx.fillStyle = pg;
    rctx.fillRect(0, H - 8, W * prog, 8);

    requestAnimationFrame(drawRoom);
  }

  // ---------- Realtime Tick Scheduler ----------
  let lastTickTs = 0;
  function gameLoop(ts) {
    if (state.started && !state.paused && !state.ended) {
      const interval = state.speed === 1 ? 1100 : state.speed === 2 ? 550 : 320;
      if (ts - lastTickTs >= interval) {
        lastTickTs = ts;
        stepMonth();
      }
    } else {
      lastTickTs = ts;
    }
    requestAnimationFrame(gameLoop);
  }

  // ---------- Action Deck & HUD Controls ----------
  function bindControls() {
    $('btn-play').onclick = () => resetGame();
    $('btn-retry').onclick = () => resetGame();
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

    $('btn-sound').onclick = () => {
      soundOn = !soundOn;
      $('btn-sound').textContent = soundOn ? '🔊' : '🔇';
    };

    // Skill 1: Insider Tip
    $('sk-insider').onclick = () => {
      if (!state.started || state.ended || state.insiderCd > 0) return;
      const nextEv = EVENTS.find((e) => e.m > state.month);
      state.insiderCd = 12;
      sfx.skill();
      if (nextEv) {
        const monthsLeft = nextEv.m - state.month;
        const msg = `🔮 [찌라시] ${monthsLeft}개월 뒤: ${nextEv.text}`;
        showToast(msg);
        setBreaking(nextEv.type, msg);
      } else {
        showToast('🔮 [찌라시] 대형 쇼크는 끝났습니다! 2026 결산까지 안전 운행!');
      }
      renderHUD();
    };

    // Skill 2: Crash Shield
    $('sk-hedge').onclick = () => {
      if (!state.started || state.ended) return;
      if (state.cash < 100) { showToast('💵 방어막 비용 100만 원이 부족합니다.'); return; }
      state.cash -= 100;
      state.shieldMonths += 6;
      sfx.skill();
      showToast(`🛡️ 폭락 방어막 가동! (${state.shieldMonths}개월간 하락 피해 절반)`);
      renderHUD();
    };

    // Skill 3: Mental Rest
    $('sk-rest').onclick = () => {
      if (!state.started || state.ended) return;
      if (state.cash < 150) { showToast('💵 멘탈 회복 비용 150만 원이 부족합니다.'); return; }
      state.cash -= 150;
      state.hp = Math.min(100, state.hp + 30);
      sfx.skill();
      floatText('☕ 멘탈 +30!', '#22c55e', window.innerWidth * 0.5, 150);
      renderHUD();
    };

    // Loan: Borrow +1,000만
    $('btn-borrow').onclick = () => {
      if (!state.started || state.ended) return;
      const maxDebt = Math.max(2000, Math.round(calcNetWorth() * 1.5));
      if (state.debt + 1000 > maxDebt) {
        showToast(`🏦 대출 한도(${fmtMan(maxDebt)}) 초과! 순자산을 늘리세요.`);
        sfx.crash();
        return;
      }
      state.cash += 1000;
      state.debt += 1000;
      sfx.buy();
      floatText('🏦 +1,000만 영끌!', '#a855f7', window.innerWidth * 0.5, 165);
      renderHUD();
    };

    // Loan: Repay up to 1,000만
    $('btn-repay').onclick = () => {
      if (!state.started || state.ended || state.debt <= 0) return;
      const pay = Math.min(1000, state.debt, state.cash);
      if (pay <= 0) { showToast('💵 상환할 현금이 부족합니다.'); return; }
      state.cash -= pay;
      state.debt -= pay;
      sfx.skill();
      floatText(`💸 대출 -${fmtMan(pay)}`, '#38bdf8', window.innerWidth * 0.5, 165);
      renderHUD();
    };

    // Sell All Holdings
    $('btn-sell-all').onclick = () => {
      if (!state.started || state.ended) return;
      let sold = 0;
      for (const id in state.assets) {
        const a = state.assets[id];
        if (a.qty > 0) {
          sold += a.qty * a.price;
          a.qty = 0;
          a.costBasis = 0;
        }
      }
      if (sold <= 0) { showToast('보유 중인 종목이 없습니다.'); return; }
      state.cash += sold;
      sfx.sell();
      spawnCoins(20);
      floatText(`💰 ${fmtMan(sold)} 전량 익절!`, '#fbbf24', window.innerWidth * 0.5, 165);
      renderHUD();
      renderMarketCards();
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
