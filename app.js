(() => {
  const ASSETS_DEF = [
    { id: 'kospi', name: '코스피 반도체', sub: '삼성·하이닉스 대표 지수', start: 20000, vol: 0.08 },
    { id: 'nasdaq', name: '미국 나스닥 빅테크', sub: '애플·엔비디아·테슬라', start: 50000, vol: 0.11 },
    { id: 'btc', name: '비트코인 (BTC)', sub: '김프·반감기 초고변동성', start: 500000, vol: 0.28 },
    { id: 'apt', name: '서울 아파트 지분', sub: '강남·마용성 주거 리츠', start: 100000, vol: 0.05 },
    { id: 'bond', name: '정기예금 · 달러채', sub: '안전자산 · 분기 이자', start: 10000, vol: 0.015 }
  ];

  const ACHS = [
    { id: '100m', label: '💰 첫 1억 달성' },
    { id: '300m', label: '👑 3억 클럽' },
    { id: 'beast', label: '🦁 야수의 심장 (코인 풀매수)' },
    { id: 'loan', label: '🏦 영끌의 신 (대출 활용)' },
    { id: 'combo', label: '🔥 4연속 불장 콤보' },
    { id: 'shield', label: '🛡️ 풋옵션 방어 성공' }
  ];

  const EVENTS = [
    { q:'2016 Q1', rate:3.2, mood:'평온', title:'2016년 새해, 종잣돈 1,000만 원으로 투자 시작!', desc:'이세돌 vs 알파고 대국이 전 세계를 흔들며 AI 시대의 서막이 열렸습니다.', drift:{ kospi:0.03, nasdaq:0.05, btc:0.08, apt:0.02, bond:0.01 } },
    { q:'2016 Q2', rate:3.0, mood:'불안', bear:true, title:'영국 브렉시트(Brexit) 가결 충격!', desc:'유럽 증시와 코스피가 출렁이며 안전자산인 달러 채권에 자금이 몰립니다.', drift:{ kospi:-0.05, nasdaq:-0.03, btc:0.18, apt:0.02, bond:0.03 } },
    { q:'2016 Q3', rate:3.0, mood:'상승', title:'반도체 슈퍼사이클 시동, D램 호황', desc:'국내 IT 대형주와 미국 빅테크가 나란히 반등합니다.', drift:{ kospi:0.08, nasdaq:0.09, btc:0.06, apt:0.03, bond:0.005 } },
    { q:'2016 Q4', rate:3.2, mood:'관망', title:'미국 대선 트럼프 당선, 감세 기대감', desc:'미국 증시가 랠리를 시작하고 서울 강남 재건축 열기가 달아오릅니다.', drift:{ kospi:0.02, nasdaq:0.08, btc:0.25, apt:0.04, bond:0.01 } },
    { q:'2017 Q1', rate:3.2, mood:'활황', title:'코스피 6년 박스피 돌파 임박!', desc:'외국인 매수세가 몰리며 반도체 투톱이 사상 최고 실적을 경신합니다.', drift:{ kospi:0.10, nasdaq:0.11, btc:0.32, apt:0.04, bond:0.005 } },
    { q:'2017 Q2', rate:3.3, mood:'과열', title:'암호화폐 거래소 열풍, 대학생도 코인 투자', desc:'비트코인이 300만 원을 돌파하며 연일 뉴스 헤드라인을 장식합니다.', drift:{ kospi:0.07, nasdaq:0.08, btc:0.65, apt:0.05, bond:0.005 } },
    { q:'2017 Q3', rate:3.4, mood:'규제', title:'8·2 부동산 대책 발표, 다주택자 양도세 강화', desc:'강력한 규제에도 똘똘한 한 채 선호 현상이 나타납니다.', drift:{ kospi:0.03, nasdaq:0.06, btc:0.55, apt:0.02, bond:0.01 } },
    { q:'2017 Q4', rate:3.6, mood:'광기', title:'비트코인 2,500만 원 & 김치프리미엄 40%!', desc:'"지금 안 사면 벼락거지" 카페마다 차트 창이 켜져 있습니다.', drift:{ kospi:0.04, nasdaq:0.07, btc:1.10, apt:0.06, bond:0.005 },
      dilemma:{ q:'🔥 돌발 제안: 동료가 "김프 차익거래 봇"에 300만 원만 같이 넣자고 합니다.', opts:[
        { label:'300만 원 베팅한다 (성공 시 +480만)', fn:(st)=>{ if(st.cash<3000000) return '현금이 부족해 참여하지 못했습니다.'; st.cash-=3000000; if(Math.random()<0.48){ st.cash+=7800000; st.hp=Math.min(100,st.hp+10); return '대박! 김프 차익 실현으로 +480만 원을 벌었습니다!'; } st.hp=Math.max(0,st.hp-16); return '출금 정지 먹튀... 300만 원 손실 & 멘탈 -16!'; } },
        { label:'거절하고 내 원칙대로 간다 (멘탈 +5)', fn:(st)=>{ st.hp=Math.min(100,st.hp+5); return '현명한 거절! 현금과 멘탈을 지켰습니다.'; } }
      ]}
    },
    { q:'2018 Q1', rate:3.8, mood:'폭락', bear:true, title:'"가상화폐 거래소 폐쇄 검토" — 박상기의 난', desc:'비트코인이 고점 대비 반토막 나며 코인판에 곡소리가 울려 퍼집니다.', drift:{ kospi:-0.04, nasdaq:0.04, btc:-0.48, apt:0.05, bond:0.015 } },
    { q:'2018 Q2', rate:3.9, mood:'긴장', title:'미·중 무역전쟁 본격화, 관세 폭탄', desc:'한국 증시가 흔들리는 사이 서울 집값은 불장이 이어집니다.', drift:{ kospi:-0.06, nasdaq:0.06, btc:-0.25, apt:0.07, bond:0.02 } },
    { q:'2018 Q3', rate:4.0, mood:'규제', title:'9·13 부동산 대책, 마용성 신고가 행진', desc:'서울 아파트 가격 상승세가 꺾이지 않습니다.', drift:{ kospi:-0.02, nasdaq:0.07, btc:-0.12, apt:0.08, bond:0.01 } },
    { q:'2018 Q4', rate:4.2, mood:'침체', bear:true, title:'글로벌 증시 검은 10월, 크립토 윈터 도래', desc:'나스닥과 코스피가 동반 급락하고 비트코인은 400만 원대까지 추락합니다.', drift:{ kospi:-0.12, nasdaq:-0.14, btc:-0.42, apt:0.01, bond:0.025 } },
    { q:'2019 Q1', rate:3.9, mood:'반등', title:'연준 금리 동결 시사, 기술주 빠른 회복', desc:'바닥을 찍은 나스닥과 반도체가 반등에 성공합니다.', drift:{ kospi:0.06, nasdaq:0.15, btc:0.15, apt:-0.01, bond:0.01 } },
    { q:'2019 Q2', rate:3.7, mood:'상승', title:'비트코인 1,000만 원 재돌파, 미니 불장', desc:'페이스북 리브라 발표로 암호화폐가 다시 주목받습니다.', drift:{ kospi:0.01, nasdaq:0.05, btc:0.85, apt:0.02, bond:0.015 } },
    { q:'2019 Q3', rate:3.5, mood:'갈등', bear:true, title:'일본 반도체 소재 수출 규제, 소부장 국산화', desc:'국내 증시가 일시 급락하지만 소재·부품·장비 테마가 부상합니다.', drift:{ kospi:-0.05, nasdaq:0.02, btc:-0.22, apt:0.04, bond:0.02 } },
    { q:'2019 Q4', rate:3.3, mood:'호황', title:'미·중 1단계 무역합의, 연말 산타랠리', desc:'미국 증시가 사상 최고치를 경신하며 2010년대를 마무리합니다.', drift:{ kospi:0.08, nasdaq:0.12, btc:-0.08, apt:0.06, bond:0.005 } },
    { q:'2020 Q1', rate:2.5, mood:'공포', bear:true, title:'코로나19 팬데믹 선언! 서킷브레이커 발동', desc:'전 세계가 락다운에 들어가며 모든 위험자산이 폭락합니다. 위기인가 기회인가?', drift:{ kospi:-0.22, nasdaq:-0.16, btc:-0.28, apt:0.01, bond:0.05 } },
    { q:'2020 Q2', rate:2.2, mood:'광풍', title:'연준 무제한 양적완화 & 동학개미운동 폭발!', desc:'제로금리와 엄청난 유동성이 풀리며 주식시장이 V자 폭등을 시작합니다.', drift:{ kospi:0.20, nasdaq:0.28, btc:0.42, apt:0.07, bond:0.005 },
      dilemma:{ q:'🏠 돌발 이벤트: 서울 신축 아파트 청약 당첨! 계약금 1,000만 원 넣을까요?', opts:[
        { label:'1,000만 원으로 아파트 지분 매수 (+20% 보너스)', fn:(st)=>{ if(st.cash<10000000) return '현금이 1,000만 원 미만이라 청약을 포기했습니다.'; st.cash-=10000000; st.holdings.apt += 12000000 / st.prices.apt; st.hp=Math.min(100,st.hp+12); return '청약 성공! 시세보다 20% 싸게 서울 아파트 지분을 확보했습니다!'; } },
        { label:'유동성 확보를 위해 포기한다', fn:()=> '청약을 포기하고 현금을 유지했습니다.' }
      ]}
    },
    { q:'2020 Q3', rate:2.2, mood:'질주', title:'서학개미 테슬라·애플 폭주, 영끌 패닉바잉', desc:'2030 세대가 주식과 서울 아파트로 대거 몰려듭니다.', drift:{ kospi:0.11, nasdaq:0.18, btc:0.22, apt:0.09, bond:0.003 } },
    { q:'2020 Q4', rate:2.3, mood:'환희', title:'코스피 2,800 돌파 · 비트코인 전고점 경신', desc:'기관 투자자들이 비트코인을 사들이며 대세 상승장이 열립니다.', drift:{ kospi:0.18, nasdaq:0.14, btc:0.95, apt:0.08, bond:0.002 } },
    { q:'2021 Q1', rate:2.4, mood:'역사', title:'코스피 사상 첫 3,000 돌파! (삼천피 시대)', desc:'테슬라의 비트코인 매입 발표로 코인 시장이 폭발합니다.', drift:{ kospi:0.09, nasdaq:0.06, btc:0.88, apt:0.08, bond:0.003 } },
    { q:'2021 Q2', rate:2.6, mood:'혼조', title:'머스크 트윗 한 줄에 코인 급락, 집값은 고공행진', desc:'비트코인이 급조정을 받지만 나스닥과 서울 아파트는 계속 오릅니다.', drift:{ kospi:0.06, nasdaq:0.10, btc:-0.35, apt:0.09, bond:0.004 } },
    { q:'2021 Q3', rate:3.1, mood:'고점', title:'한국은행 기준금리 인상 시작, 유동성 파티 종료 예고', desc:'영끌 대출 이자 부담이 서서히 커지기 시작합니다.', drift:{ kospi:-0.05, nasdaq:0.03, btc:0.28, apt:0.07, bond:0.008 },
      dilemma:{ q:'🚀 돌발 제안: 대학 선배의 AI 스타트업 시드 라운드 — 500만 원 투자할까요?', opts:[
        { label:'500만 원 엔젤 투자한다', fn:(st)=>{ if(st.cash<5000000) return '현금이 부족합니다.'; st.cash-=5000000; st.angelInvested=true; return '500만 원 엔젤 투자 완료! 2023년 AI 붐을 기다려봅시다!'; } },
        { label:'패스하고 상장 자산에 집중', fn:()=> '비상장 리스크를 피해 패스했습니다.' }
      ]}
    },
    { q:'2021 Q4', rate:3.5, mood:'정점', title:'비트코인 8,000만 원 터치 · 나스닥 사상 최고치', desc:'인플레이션 우려 속에서도 시장은 마지막 불꽃을 태웁니다.', drift:{ kospi:-0.02, nasdaq:0.09, btc:0.18, apt:0.04, bond:0.008 } },
    { q:'2022 Q1', rate:4.4, mood:'충격', bear:true, title:'우크라이나 전쟁 & 인플레이션 8% 쇼크', desc:'연준의 공격적 긴축 예고에 기술주와 코인이 급락합니다.', drift:{ kospi:-0.08, nasdaq:-0.12, btc:-0.15, apt:-0.02, bond:0.025 } },
    { q:'2022 Q2', rate:5.8, mood:'패닉', bear:true, title:'루나·테라 99.9% 붕괴 & 연준 자이언트 스텝!', desc:'암호화폐 대폭락과 고금리 충격으로 전 자산군이 얼어붙습니다.', drift:{ kospi:-0.14, nasdaq:-0.21, btc:-0.52, apt:-0.06, bond:0.035 } },
    { q:'2022 Q3', rate:6.8, mood:'고금리', bear:true, title:'원·달러 1,440원 돌파, 대출 금리 7% 육박!', desc:'주식·부동산 모두 얼어붙고 안전 예금과 달러로 자금이 대피합니다.', drift:{ kospi:-0.07, nasdaq:-0.06, btc:-0.05, apt:-0.08, bond:0.045 } },
    { q:'2022 Q4', rate:7.2, mood:'빙하기', bear:true, title:'FTX 파산 사태 & 영끌 아파트 거래 절벽', desc:'최악의 한 해가 저물어갑니다. 하지만 어둠 끝엔 늘 새벽이 옵니다.', drift:{ kospi:0.03, nasdaq:-0.04, btc:-0.20, apt:-0.09, bond:0.02 } },
    { q:'2023 Q1', rate:6.4, mood:'혁명', title:'ChatGPT 돌풍! 생성형 AI 시대 개막', desc:'AI 반도체 수요 폭발로 나스닥과 엔비디아, 비트코인이 강하게 반등합니다.', drift:{ kospi:0.09, nasdaq:0.18, btc:0.55, apt:-0.02, bond:0.012 } },
    { q:'2023 Q2', rate:6.0, mood:'랠리', title:'엔비디아 시총 1조 달러 & AI 슈퍼사이클', desc:'AI 랠리가 시장을 이끌고 서울 핵심지 아파트가 반등합니다.', drift:{ kospi:0.05, nasdaq:0.15, btc:0.10, apt:0.03, bond:0.012 },
      dilemma:{ q:'⚡ AI 붐 도래! 2021년 엔젤 투자 결과 확인 / 단기 AI 스윙', opts:[
        { label:'결과 확인 / 300만 원 AI 스윙', fn:(st)=>{ if(st.angelInvested){ st.angelInvested=false; st.cash+=35000000; st.hp=Math.min(100,st.hp+15); return '🎉 대박!! AI 스타트업이 빅테크에 인수되어 +3,500만 원 회수! (7배)'; } if(st.cash<3000000) return '현금이 부족합니다.'; st.cash-=3000000; st.cash+=4800000; return 'AI 반도체 단타 성공! +180만 원 수익!'; } },
        { label:'차분히 포트폴리오 유지', fn:(st)=>{ if(st.angelInvested){ st.angelInvested=false; st.cash+=35000000; return '🎉 2021년 AI 스타트업이 인수되어 +3,500만 원이 입금되었습니다!'; } return '차분하게 리스크를 관리했습니다.'; } }
      ]}
    },
    { q:'2023 Q3', rate:5.8, mood:'숨고르기', title:'미국 국채금리 5% 육박, 기술주 일시 조정', desc:'고금리 장기화 우려로 시장이 잠시 숨을 고릅니다.', drift:{ kospi:-0.04, nasdaq:-0.03, btc:-0.08, apt:0.03, bond:0.018 } },
    { q:'2023 Q4', rate:5.4, mood:'기대', title:'비트코인 현물 ETF 승인 임박 & 금리 인하 기대', desc:'위험자산 전반에 연말 훈풍이 불어옵니다.', drift:{ kospi:0.06, nasdaq:0.13, btc:0.48, apt:0.02, bond:0.012 } },
    { q:'2024 Q1', rate:5.0, mood:'돌파', title:'미국 비트코인 현물 ETF 승인! BTC 1억 원 돌파', desc:'엔비디아 HBM 호황으로 반도체와 비트코인이 동반 질주합니다.', drift:{ kospi:0.05, nasdaq:0.11, btc:0.58, apt:0.02, bond:0.01 } },
    { q:'2024 Q2', rate:4.8, mood:'호황', title:'AI 데이터센터 전력·반도체 슈퍼사이클', desc:'나스닥 빅테크가 신고가를 갈아치우고 서울 아파트도 상승 전환합니다.', drift:{ kospi:0.04, nasdaq:0.10, btc:-0.08, apt:0.05, bond:0.01 } },
    { q:'2024 Q3', rate:4.4, mood:'출렁', bear:true, title:'엔캐리 트레이드 청산 쇼크 후 V자 반등', desc:'8월 블랙 먼데이 급락 후 연준 빅컷(0.5%p 인하)으로 회복합니다.', drift:{ kospi:-0.06, nasdaq:0.04, btc:0.06, apt:0.06, bond:0.015 } },
    { q:'2024 Q4', rate:4.2, mood:'폭등', title:'친크립토 정책 기대감, 비트코인 1.4억 원 시대', desc:'미국 증시와 암호화폐가 폭발적인 랠리를 펼칩니다.', drift:{ kospi:-0.04, nasdaq:0.09, btc:0.45, apt:0.03, bond:0.015 } },
    { q:'2025 Q1', rate:3.9, mood:'전환', title:'AI 에이전트·로보틱스 상용화 원년', desc:'소프트웨어와 자율주행·로봇 기업들로 자금이 이동합니다.', drift:{ kospi:0.06, nasdaq:0.08, btc:0.05, apt:0.03, bond:0.01 } },
    { q:'2025 Q2', rate:3.8, mood:'변동', title:'글로벌 관세 재협상, 단기 출렁임 후 회복', desc:'무역 긴장으로 흔들리지만 빅테크 실적이 시장을 지탱합니다.', drift:{ kospi:0.03, nasdaq:0.06, btc:0.14, apt:0.04, bond:0.012 } },
    { q:'2025 Q3', rate:3.6, mood:'상승', title:'한국 증시 밸류업 & AI 반도체 수출 역대 최대', desc:'저평가 해소와 실적 호조로 국내외 증시가 동반 강세입니다.', drift:{ kospi:0.11, nasdaq:0.09, btc:0.12, apt:0.04, bond:0.008 } },
    { q:'2025 Q4', rate:3.5, mood:'결산', title:'2026년 대망의 10년 결산 직전 마지막 분기!', desc:'마지막 리밸런싱 기회! 다음 버튼을 누르면 10년 최종 성적표가 공개됩니다!', drift:{ kospi:0.05, nasdaq:0.07, btc:0.10, apt:0.03, bond:0.01 } }
  ];

  let state = null, soundOn = true, ac = null;

  function sfx(freq, dur = 0.08, type = 'triangle', vol = 0.1) {
    if (!soundOn) return;
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(vol, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
      o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + dur + 0.01);
    } catch {}
  }

  function floatText(text, color = '#e03131') {
    const el = document.createElement('div');
    el.className = 'float-txt'; el.textContent = text; el.style.color = color;
    el.style.left = `${45 + Math.random() * 14}%`; el.style.top = `${26 + Math.random() * 12}%`;
    document.getElementById('fx-layer').appendChild(el);
    setTimeout(() => el.remove(), 1100);
  }

  function toast(msg) {
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
    document.getElementById('toast-box').appendChild(t);
    setTimeout(() => t.remove(), 2800);
  }

  function unlockAch(id) {
    if (state.achs.has(id)) return;
    state.achs.add(id);
    const a = ACHS.find((x) => x.id === id);
    if (a) { toast(`🏆 업적 해금: ${a.label}`); sfx(880, 0.14); }
  }

  function fmtWon(n) {
    const abs = Math.abs(n), sign = n < 0 ? '-' : '';
    if (abs >= 1e8) return `${sign}${(abs / 1e8).toFixed(2)}억 원`;
    if (abs >= 1e4) return `${sign}${Math.round(abs / 1e4).toLocaleString('ko-KR')}만 원`;
    return `${sign}${Math.round(abs).toLocaleString('ko-KR')}원`;
  }

  function initGame() {
    const prices = {}, prevPrices = {}, holdings = {}, costBasis = {}, hist = {};
    ASSETS_DEF.forEach((a) => { prices[a.id] = a.start; prevPrices[a.id] = a.start; holdings[a.id] = 0; costBasis[a.id] = 0; hist[a.id] = [a.start]; });
    state = {
      turn: 0, cash: 10000000, debt: 0, hp: 100, combo: 0,
      salary: 1500000, totalIn: 10000000,
      prices, prevPrices, holdings, costBasis, hist,
      netHist: [10000000], benchHist: [10000000], peakNet: 10000000, maxDD: 0,
      angelInvested: false, dilemmaDone: false,
      insiderCD: 0, insiderHint: '', hedgeOn: false,
      achs: new Set(), logs: []
    };
    document.getElementById('modal-bg').hidden = true;
    addLog('2016 Q1', '종잣돈 1,000만 원 · 멘탈 100으로 생존 RPG 시작!');
    render();
  }

  function investedValue() { return ASSETS_DEF.reduce((s, a) => s + state.holdings[a.id] * state.prices[a.id], 0); }
  function netWorth() { return state.cash + investedValue() - state.debt; }
  function addLog(tag, text) { state.logs.unshift({ tag, text }); if (state.logs.length > 12) state.logs.pop(); }

  function trade(id, side, frac) {
    const p = state.prices[id];
    if (side === 'buy') {
      const spend = Math.floor(state.cash * frac);
      if (spend < 10000) return;
      state.cash -= spend; state.holdings[id] += spend / p; state.costBasis[id] += spend;
      if (id === 'btc' && frac === 1 && spend >= 5000000) unlockAch('beast');
      sfx(640, 0.05);
    } else {
      const qty = state.holdings[id] * frac;
      if (qty * p < 1000) return;
      state.holdings[id] -= qty; state.costBasis[id] *= (1 - frac);
      if (state.holdings[id] < 1e-6) { state.holdings[id] = 0; state.costBasis[id] = 0; }
      state.cash += qty * p;
      sfx(440, 0.05);
    }
    render();
  }

  function nextQuarter() {
    if (state.turn >= EVENTS.length - 1) { finishGame(false); return; }
    const prevNW = netWorth();
    state.turn++;
    const ev = EVENTS[state.turn];
    state.salary = 1500000 + Math.floor(state.turn / 4) * 200000;
    const interest = Math.round(state.debt * (ev.rate / 100 / 4));
    state.cash += state.salary - interest;
    state.totalIn += state.salary;
    state.dilemmaDone = false;
    if (state.insiderCD > 0) state.insiderCD--;
    state.insiderHint = '';

    let bigCrash = false, shielded = false;
    ASSETS_DEF.forEach((a) => {
      state.prevPrices[a.id] = state.prices[a.id];
      const d = ev.drift[a.id] || 0;
      const noise = (Math.random() - 0.5) * a.vol * 0.85;
      let chg = d + noise;
      if (state.hedgeOn && chg < 0 && state.holdings[a.id] > 0) { chg *= 0.5; shielded = true; }
      const mult = Math.max(0.28, 1 + chg);
      if (mult < 0.82 && state.holdings[a.id] * state.prices[a.id] > 1000000) bigCrash = true;
      state.prices[a.id] = Math.round(state.prices[a.id] * mult);
      state.hist[a.id].push(state.prices[a.id]);
    });
    if (shielded) unlockAch('shield');
    state.hedgeOn = false;

    const nw = netWorth();
    const diff = nw - prevNW - state.salary;
    if (diff >= 0) {
      state.combo++;
      state.hp = Math.min(100, state.hp + (diff > prevNW * 0.12 ? 6 : 2));
      if (diff >= 1000000) floatText(`+${fmtWon(diff)}`, '#e03131');
      if (state.combo >= 4) unlockAch('combo');
    } else {
      state.combo = 0;
      const lossRatio = Math.abs(diff) / Math.max(1, prevNW);
      const dmg = Math.min(35, Math.round(lossRatio * 95));
      state.hp = Math.max(0, state.hp - dmg);
      if (Math.abs(diff) >= 1000000) floatText(`${fmtWon(diff)} (멘탈 -${dmg})`, '#1c64f2');
    }

    if (bigCrash) {
      const root = document.getElementById('game-root');
      root.classList.remove('shake'); void root.offsetWidth; root.classList.add('shake');
      sfx(145, 0.25, 'sawtooth', 0.14);
    } else sfx(520 + Math.min(400, state.combo * 55), 0.08);

    state.netHist.push(nw);
    state.benchHist.push(state.benchHist[state.benchHist.length - 1] * 1.008 + state.salary);
    if (nw > state.peakNet) state.peakNet = nw;
    const dd = (state.peakNet - nw) / Math.max(1, state.peakNet);
    if (dd > state.maxDD) state.maxDD = dd;

    if (nw >= 1e8) unlockAch('100m');
    if (nw >= 3e8) unlockAch('300m');

    addLog(ev.q, `${ev.title}${interest > 0 ? ` (이자 -${fmtWon(interest)})` : ''}`);
    render();

    if (nw <= 0) { finishGame('💀 마진콜 강제 청산 (파산)', '과도한 영끌 대출과 폭락장이 겹쳐 순자산이 0원 이하로 추락했습니다!'); return; }
    if (state.hp <= 0) { finishGame('💔 멘탈 붕괴 · 강제 은퇴', '극심한 계좌 손실을 버티지 못하고 투자 시장에서 강제 퇴장당했습니다.'); return; }
  }

  function drawMainChart() {
    const cv = document.getElementById('net-chart'), ctx = cv.getContext('2d');
    const W = cv.width, H = cv.height; ctx.clearRect(0, 0, W, H);
    const arr = state.netHist, bench = state.benchHist;
    const maxV = Math.max(...arr, ...bench, 15000000) * 1.08, minV = Math.min(...arr, ...bench, 0) * 0.92;
    const span = Math.max(1, maxV - minV);
    const xOf = (i) => 8 + (i / Math.max(1, arr.length - 1)) * (W - 16);
    const yOf = (v) => H - 8 - ((v - minV) / span) * (H - 16);
    ctx.strokeStyle = 'rgba(130,138,156,0.5)'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 5]);
    ctx.beginPath(); bench.forEach((v, i) => i === 0 ? ctx.moveTo(xOf(i), yOf(v)) : ctx.lineTo(xOf(i), yOf(v))); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = arr[arr.length - 1] >= bench[bench.length - 1] ? '#e03131' : '#1c64f2'; ctx.lineWidth = 2.6;
    ctx.beginPath(); arr.forEach((v, i) => i === 0 ? ctx.moveTo(xOf(i), yOf(v)) : ctx.lineTo(xOf(i), yOf(v))); ctx.stroke();
  }

  function drawSpark(canvas, data, isUp) {
    const ctx = canvas.getContext('2d'), W = canvas.width, H = canvas.height; ctx.clearRect(0, 0, W, H);
    const min = Math.min(...data), max = Math.max(...data), span = Math.max(1, max - min);
    ctx.strokeStyle = isUp ? '#e03131' : '#1c64f2'; ctx.lineWidth = 2; ctx.beginPath();
    data.forEach((v, i) => { const x = (i / Math.max(1, data.length - 1)) * W, y = H - 3 - ((v - min) / span) * (H - 6); i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); });
    ctx.stroke();
  }

  function render() {
    const ev = EVENTS[state.turn], nw = netWorth(), inv = investedValue();
    const roi = ((nw - state.totalIn) / state.totalIn) * 100;
    document.getElementById('turn-pill').textContent = `${ev.q} (${state.turn + 1}/40)`;
    document.getElementById('tl-fill').style.width = `${((state.turn + 1) / EVENTS.length) * 100}%`;
    document.getElementById('net-worth').textContent = fmtWon(nw);
    const pctEl = document.getElementById('net-pct');
    pctEl.textContent = `${roi >= 0 ? '+' : ''}${roi.toFixed(1)}%`;
    pctEl.className = 'net-pct mono ' + (roi > 0.1 ? 'is-up' : roi < -0.1 ? 'is-down' : '');
    document.getElementById('cash-val').textContent = fmtWon(state.cash);
    document.getElementById('inv-val').textContent = fmtWon(inv);
    document.getElementById('debt-val').textContent = fmtWon(state.debt);
    document.getElementById('rate-lbl').textContent = `금리 ${ev.rate}%`;
    document.getElementById('sal-val').textContent = `분기 급여 +${Math.round(state.salary / 1e4)}만`;
    document.getElementById('max-dd').textContent = `MDD -${(state.maxDD * 100).toFixed(1)}%`;

    document.getElementById('hp-txt').textContent = `${state.hp} / 100`;
    const hpFill = document.getElementById('hp-fill');
    hpFill.style.width = `${state.hp}%`; hpFill.classList.toggle('low', state.hp <= 30);

    const cb = document.getElementById('combo-badge');
    cb.hidden = state.combo < 2;
    cb.textContent = state.combo >= 4 ? `🔥 ${state.combo} COMBO FEVER!` : `🔥 ${state.combo} COMBO`;

    // Skills UI
    const skIn = document.getElementById('sk-insider');
    skIn.disabled = state.insiderCD > 0 || state.turn >= EVENTS.length - 1;
    document.getElementById('sk-insider-sub').textContent = state.insiderCD > 0 ? `쿨타임 ${state.insiderCD}분기 남음` : '다음 분기 급등/폭락 힌트';
    const skHd = document.getElementById('sk-hedge');
    skHd.classList.toggle('is-active', state.hedgeOn);
    skHd.disabled = state.hedgeOn || state.cash < 1000000;
    document.getElementById('sk-hedge-sub').textContent = state.hedgeOn ? '✅ 이번 분기 방어막 발동 중' : '하락 50% 방어 (-100만)';
    document.getElementById('sk-rest').disabled = state.hp >= 100 || state.cash < 1500000;

    // News
    const nc = document.getElementById('news-card'); nc.classList.toggle('is-bear', !!ev.bear);
    document.getElementById('news-tag').textContent = `속보 · ${ev.q}`;
    document.getElementById('news-mood').textContent = `시장: ${ev.mood}`;
    document.getElementById('news-title').textContent = ev.title;
    document.getElementById('news-desc').textContent = ev.desc;
    document.getElementById('btn-next').textContent = state.turn === EVENTS.length - 1 ? '🏆 2026 최종 성적표 보기' : '다음 분기 진행 →';

    const hintEl = document.getElementById('insider-hint');
    hintEl.hidden = !state.insiderHint; hintEl.textContent = state.insiderHint;

    const dilBox = document.getElementById('dilemma');
    if (ev.dilemma && !state.dilemmaDone) {
      dilBox.hidden = false; document.getElementById('dil-q').textContent = ev.dilemma.q;
      const btns = document.getElementById('dil-btns'); btns.innerHTML = '';
      ev.dilemma.opts.forEach((opt) => {
        const b = document.createElement('button'); b.className = 'dil-btn'; b.textContent = opt.label;
        b.onclick = () => { const msg = opt.fn(state); state.dilemmaDone = true; addLog('선택', msg); toast(msg); sfx(760, 0.12); render(); };
        btns.appendChild(b);
      });
    } else dilBox.hidden = true;

    const grid = document.getElementById('assets-grid'); grid.innerHTML = '';
    ASSETS_DEF.forEach((a) => {
      const p = state.prices[a.id], pp = state.prevPrices[a.id], chg = ((p - pp) / pp) * 100;
      const val = state.holdings[a.id] * p;
      const pnl = state.costBasis[a.id] > 0 ? ((val - state.costBasis[a.id]) / state.costBasis[a.id]) * 100 : 0;
      const card = document.createElement('div'); card.className = 'asset';
      card.innerHTML = `
        <div class="asset__top">
          <div><div class="asset__name">${a.name}</div><div class="asset__sub">${a.sub}</div></div>
          <div class="asset__price-box mono">
            <span class="asset__price">${p.toLocaleString('ko-KR')}원</span>
            <span class="asset__chg ${chg >= 0 ? 'up' : 'down'}">${chg >= 0 ? '▲' : '▼'} ${Math.abs(chg).toFixed(1)}%</span>
          </div>
        </div>
        <canvas class="spark" width="240" height="34"></canvas>
        <div class="asset__hold mono">
          <span>보유 <strong>${fmtWon(val)}</strong></span>
          <span style="color:${pnl >= 0 ? 'var(--up)' : 'var(--down)'}">${val > 1000 ? (pnl >= 0 ? '+' : '') + pnl.toFixed(1) + '%' : '-'}</span>
        </div>
        <div class="trade-row">
          <button class="t-btn buy" data-a="${a.id}" data-s="buy" data-f="0.25">25% 매수</button>
          <button class="t-btn buy" data-a="${a.id}" data-s="buy" data-f="1">풀매수</button>
          <button class="t-btn sell" data-a="${a.id}" data-s="sell" data-f="0.5">50% 매도</button>
          <button class="t-btn sell" data-a="${a.id}" data-s="sell" data-f="1">전량매도</button>
        </div>`;
      grid.appendChild(card);
      drawSpark(card.querySelector('.spark'), state.hist[a.id], chg >= 0);
    });
    grid.querySelectorAll('.t-btn').forEach((b) => { b.onclick = () => trade(b.dataset.a, b.dataset.s, parseFloat(b.dataset.f)); });

    const achRow = document.getElementById('ach-row'); achRow.innerHTML = '';
    ACHS.forEach((a) => {
      const s = document.createElement('span');
      s.className = 'ach-pill' + (state.achs.has(a.id) ? ' unlocked' : '');
      s.textContent = a.label; achRow.appendChild(s);
    });

    const logUl = document.getElementById('log-list'); logUl.innerHTML = '';
    state.logs.forEach((l) => {
      const li = document.createElement('li');
      li.innerHTML = `<span>${l.text}</span><span class="mono" style="color:var(--ink-3);white-space:nowrap">${l.tag}</span>`;
      logUl.appendChild(li);
    });
    drawMainChart();
  }

  function finishGame(failTitle, failSub) {
    const nw = netWorth(), bench = state.benchHist[state.benchHist.length - 1];
    const roi = ((nw - state.totalIn) / state.totalIn) * 100;
    let title = failTitle, sub = failSub;
    document.getElementById('res-kicker').textContent = failTitle ? `GAME OVER · ${EVENTS[state.turn].q}` : '2026 Q4 · 10년 생존 완주!';
    if (!title) {
      if (nw >= 5e8) { title = '👑 여의도의 전설 · 한국판 워렌 버핏'; sub = '1,000만 원으로 5억 이상! 역사의 변곡점을 완벽하게 지배했습니다.'; }
      else if (nw >= 2.5e8) { title = '🏢 강남 꼬마빌딩 예비 건물주'; sub = '폭락장을 이겨내고 상위 1% 자산가 반열에 올랐습니다.'; }
      else if (nw >= 1.3e8) { title = '🔥 야수의 심장 슈퍼개미'; sub = '금리 쇼크와 코인 빙하기를 뚫고 복리 수익을 달성했습니다.'; }
      else if (nw >= 8e7) { title = '💼 탄탄한 중산층 투자자'; sub = '꾸준한 분산 투자로 10년 생존에 성공했습니다.'; }
      else { title = '🌊 한강뷰 대신 한강 산책러'; sub = '살아남긴 했지만 인플레이션에 아쉬운 성적! 다시 도전해 보세요.'; }
    }
    document.getElementById('res-title').textContent = title;
    document.getElementById('res-sub').textContent = sub;
    document.getElementById('r-net').textContent = fmtWon(nw);
    document.getElementById('r-roi').textContent = `${roi >= 0 ? '+' : ''}${roi.toFixed(1)}%`;
    document.getElementById('r-alpha').textContent = `${nw >= bench ? '+' : ''}${fmtWon(nw - bench)}`;
    document.getElementById('r-ach').textContent = `${state.achs.size} / ${ACHS.length}`;
    document.getElementById('modal-bg').hidden = false;
    if (failTitle) sfx(120, 0.4, 'sawtooth', 0.14);
    else { sfx(523, 0.12); setTimeout(() => sfx(659, 0.12), 110); setTimeout(() => sfx(784, 0.25), 220); }
  }

  // Skills & Loan handlers
  document.getElementById('sk-insider').onclick = () => {
    if (state.insiderCD > 0 || state.turn >= EVENTS.length - 1) return;
    const nxt = EVENTS[state.turn + 1];
    let bestA = ASSETS_DEF[0], worstA = ASSETS_DEF[0];
    ASSETS_DEF.forEach((a) => {
      if ((nxt.drift[a.id] || 0) > (nxt.drift[bestA.id] || 0)) bestA = a;
      if ((nxt.drift[a.id] || 0) < (nxt.drift[worstA.id] || 0)) worstA = a;
    });
    state.insiderCD = 4;
    state.insiderHint = `🔮 여의도 찌라시 (${nxt.q}): [${bestA.name}] 강한 매수세 포착! 반면 [${worstA.name}] 변동성 주의!`;
    sfx(880, 0.12); render();
  };
  document.getElementById('sk-hedge').onclick = () => {
    if (state.hedgeOn || state.cash < 1000000) return;
    state.cash -= 1000000; state.hedgeOn = true; toast('🛡️ 풋옵션 방어막 발동! 다음 분기 하락 손실 50% 방어');
    sfx(680, 0.1); render();
  };
  document.getElementById('sk-rest').onclick = () => {
    if (state.hp >= 100 || state.cash < 1500000) return;
    state.cash -= 1500000; state.hp = Math.min(100, state.hp + 25);
    floatText('❤️ 멘탈 +25', '#0d9488'); sfx(740, 0.12); render();
  };
  document.getElementById('btn-borrow').onclick = () => {
    const limit = Math.max(10000000, netWorth());
    if (state.debt + 10000000 > limit) { toast('🏦 대출 한도 초과! (최대 순자산 100%까지)'); return; }
    state.debt += 10000000; state.cash += 10000000; unlockAch('loan');
    floatText('+1,000만 영끌!', '#d97706'); sfx(580, 0.08); render();
  };
  document.getElementById('btn-repay').onclick = () => {
    if (state.debt <= 0) return;
    const pay = Math.min(state.debt, state.cash);
    if (pay < 10000) { toast('상환할 현금이 부족합니다.'); return; }
    state.debt -= pay; state.cash -= pay; toast(`💸 대출 ${fmtWon(pay)} 상환 완료!`); sfx(500, 0.08); render();
  };

  document.getElementById('btn-png').onclick = () => {
    const c = document.createElement('canvas'); c.width = 960; c.height = 540;
    const x = c.getContext('2d');
    x.fillStyle = '#f4f2ec'; x.fillRect(0, 0, 960, 540);
    x.fillStyle = '#ffffff'; x.strokeStyle = '#c8c1b3'; x.lineWidth = 3;
    x.beginPath(); x.roundRect(44, 44, 872, 452, 26); x.fill(); x.stroke();
    x.fillStyle = '#e03131'; x.font = '700 22px "IBM Plex Mono",monospace'; x.fillText('2016 -> 2026 한국 투자 생존기 RPG · 최종 성적표', 84, 112);
    x.fillStyle = '#12141a'; x.font = '900 42px "Noto Sans KR",sans-serif'; x.fillText(document.getElementById('res-title').textContent, 84, 184);
    x.fillStyle = '#4b5263'; x.font = '500 21px "Noto Sans KR",sans-serif'; x.fillText(document.getElementById('res-sub').textContent, 84, 232);
    x.fillStyle = '#12141a'; x.font = '900 52px "IBM Plex Mono",monospace'; x.fillText(`최종 순자산 ${document.getElementById('r-net').textContent}`, 84, 342);
    x.fillStyle = '#1c64f2'; x.font = '700 25px "IBM Plex Mono",monospace';
    x.fillText(`수익률 ${document.getElementById('r-roi').textContent}  |  예금 대비 ${document.getElementById('r-alpha').textContent}  |  업적 ${document.getElementById('r-ach').textContent}`, 84, 412);
    const a = document.createElement('a'); a.download = 'invest-2016-rpg-report.png'; a.href = c.toDataURL('image/png'); a.click();
  };

  document.getElementById('btn-next').onclick = nextQuarter;
  document.getElementById('btn-sell-all').onclick = () => { ASSETS_DEF.forEach((a) => trade(a.id, 'sell', 1)); };
  document.getElementById('btn-retry').onclick = initGame;
  document.getElementById('btn-sound').onclick = (e) => { soundOn = !soundOn; e.currentTarget.textContent = soundOn ? '🔊' : '🔇'; };
  document.getElementById('btn-theme').onclick = (e) => {
    const dark = document.documentElement.getAttribute('data-theme') === 'dark';
    if (dark) { document.documentElement.removeAttribute('data-theme'); e.currentTarget.textContent = '🌙'; }
    else { document.documentElement.setAttribute('data-theme', 'dark'); e.currentTarget.textContent = '☀️'; }
  };

  initGame();
})();
