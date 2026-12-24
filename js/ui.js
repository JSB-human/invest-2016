/* 투자 생존기 화면 */
(() => {
  'use strict';
  const { World, Game, LEVELS, HOUSES, BAL } = window.Engine, Talk = window.Talk, Play = window.Play, A = window.GameAudio, sfx = A.sfx;
  const $ = (i) => document.getElementById(i), V = 'c3', WIDE = matchMedia('(min-width: 1000px)'), CALM = matchMedia('(prefers-reduced-motion: reduce)');
  const ic = (d, w = 20) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const I = {
    play: ic('<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>'), pause: ic('<path d="M8.5 6v12M15.5 6v12" stroke-width="3"/>'), skip: ic('<path d="M5 6v12l8-6zM13 6v12l8-6z" fill="currentColor"/>'),
    back: ic('<path d="M15 5l-7 7 7 7"/>', 22), market: ic('<path d="M4 19V9M10 19V5M16 19v-7M22 19H2"/>', 22), mine: ic('<path d="M4 8h16v11H4zM8 8V5h8v3M4 13h16"/>', 22), feed: ic('<path d="M4 5h16v11H10l-5 4v-4H4zM8 9h8M8 12.5h5"/>', 22), life: ic('<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', 22),
    sound: ic('<path d="M4 9v6h4l5 4V5L8 9zM17 9a4 4 0 0 1 0 6"/>'), up: '<svg viewBox="0 0 10 10" width="9" height="9" aria-hidden="true"><path d="M5 1l4.5 8h-9z" fill="currentColor"/></svg>', down: '<svg viewBox="0 0 10 10" width="9" height="9" aria-hidden="true"><path d="M5 9L.5 1h9z" fill="currentColor"/></svg>'
  };
  const HUE = { 반도체: 210, 플랫폼: 142, 금융: 46, 자동차: 220, 방산: 24, '2차전지': 160, 바이오: 330, '해운·조선': 195, '원전·전력': 52, 엔터: 290, 게임: 265, 소비재: 12, 로봇: 180, ETF: 230, 해외: 350, 코인: 36, 가상: 0 };
  const HUES = { '005930': 215, '035720': 48, '005380': 205, '035420': 145, '004370': 8, '271560': 24, '003490': 200, '090430': 330, aapl: 220, tsla: 355, googl: 45, nflx: 350, nke: 20, sbux: 150, mcd: 40, ko: 2, dis: 260, ntdoy: 355, amzn: 32, btc: 34, eth: 245, xrp: 205, ltc: 215, doge: 42, bnb: 46 }, hueOf = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);
  const store = { get(k) { try { return JSON.parse(localStorage.getItem('invest3.' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('invest3.' + k, typeof v === 'string' ? v : JSON.stringify(v)); } catch { /* 저장 공간이 없으면 그냥 둔다 */ } }, del(k) { try { localStorage.removeItem('invest3.' + k); } catch { /* 무시 */ } } };

  const won = Talk.won, esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const money = (n) => { const s = n < 0 ? '-' : ''; n = Math.abs(Math.round(n)); if (n >= 1e12) return s + (n / 1e12).toFixed(n >= 1e13 ? 1 : 2) + '조 원'; if (n >= 1e8) { const e = Math.floor(n / 1e8), m = Math.floor((n % 1e8) / 1e4); return s + e.toLocaleString() + '억' + (e < 1000 && m ? ' ' + m.toLocaleString() + '만' : '') + ' 원'; } if (n >= 1e4) return s + Math.floor(n / 1e4).toLocaleString() + '만 원'; return s + n.toLocaleString() + '원'; };
  const pct = (r, d = 1) => (Math.abs(r * 100) < .5 / 10 ** d ? '' : r > 0 ? '+' : '−') + Math.abs(r * 100).toFixed(Math.abs(r) >= 10 ? 0 : d) + '%';
  const tone = (r) => r > 0.00005 ? 'up' : r < -0.00005 ? 'dn' : '';
  const day = (d) => d.replace(/-/g, '.'), dow = (d) => '일월화수목금토'[new Date(d + 'T00:00:00').getDay()];

  let world, listData, G = null, run = false, speed = 1, skip = 0, pane = 'market', cur = null, cat = '오늘', find = '', feedTab = 'news', stTab = 'talk', bars = 45, level = store.get('level') || 'easy', unread = 0, sheetPause = false, tuto = !store.get('seen'), part = store.get('part') || 0.25, lev = 1, travel = null, snap = null, digest = null, period = null, probe = null, fav = store.get('fav') || [];
  const turn = () => !!(G && G.L.turn);
  const cache = {};
  async function boot() { listData = await (await fetch('./data/list.json?v=' + V)).json(); }
  const loadYear = (y) => cache[y] ||= fetch(`./data/${y}.json?v=${V}`).then((r) => r.json()).catch((e) => { delete cache[y]; throw e; });
  // 첫 화면을 보는 동안 시세를 미리 받아 둔다. 데이터 아끼기를 켠 폰에서는 하지 않는다
  function warm() { if (navigator.connection?.saveData) return; const s = store.get('save'), y = s ? +s.date.slice(0, 4) : 2016; for (const k of [y - 1, y]) loadYear(k).catch(() => {}); }
  const newWorld = () => new World(listData.list.map((m) => ({ ...m })), listData.cal, loadYear);

  /* ---------- 처음 하는 사람 화면 ----------
     초보로 처음 하면 아는 회사 몇 곳과 '사기'만 보인다. 사고, 날짜를 보내고, 파는 것을 한 번 해 본 뒤에
     나머지가 하나씩 열린다. G.s.ez = { c: 배우는 단계(0 고르기와 사기, 2 날짜 보내기, 9 끝), n: 열린 개수 } */
  const KNOWN = { '005930': '휴대폰과 반도체', '035720': '카카오톡', '005380': '자동차', '035420': '네이버', '004370': '신라면, 새우깡', '271560': '초코파이', '003490': '비행기', '090430': '화장품', 'aapl': '아이폰', 'tsla': '전기차', 'googl': '검색과 유튜브', 'nflx': '영화와 드라마', 'nke': '운동화', 'sbux': '커피', 'mcd': '햄버거', 'ko': '콜라', 'dis': '디즈니 만화와 놀이공원', 'ntdoy': '게임기', 'amzn': '인터넷 쇼핑', 'btc': '가장 유명한 코인', 'eth': '두 번째로 큰 코인', 'xrp': '송금용 코인', 'ltc': '비트코인을 닮은 코인', 'doge': '강아지 그림 코인', 'bnb': '코인 거래소가 만든 코인' };
  const AREA = ['국내', '해외', '코인'], area = (m) => (m.g === '코인' ? '코인' : m.usd ? '해외' : '국내');
  const OPENS = [
    { k: 'rival', d: 5, n: '겨루는 사람들', t: '엄마, 김 대리, 이 과장, 사촌 형도 같은 돈으로 시작했어요. 각자 한 가지만 사 모아요. 위쪽 순위를 누르면 누가 앞서는지 볼 수 있어요.' },
    { k: 'news', d: 10, n: '소식', t: '그날 실제로 있었던 뉴스가 떠요. 뉴스에 나온 회사는 값이 크게 움직이곤 해요.' },
    { k: 'all', d: 20, n: '더 많은 종목', t: '국내와 해외 회사, 코인까지 모두 200개가 넘어요. 시장 위쪽에서 종류를 골라 보세요.' },
    { k: 'rumor', d: 40, n: '찌라시와 토론방', t: '곧 오른다, 떨어진다 하는 소문이 와요. 맞기도 하고 틀리기도 하니 몇 번 맞혔는지 보고 믿으세요.' },
    { k: 'life', d: 60, n: '생활', t: '크게 잃으면 멘탈이 깎여요. 다 떨어지면 홧김에 주식을 팔아 버리니 가끔 쉬어 주세요. 앞날을 살짝 보는 내일 신문도 여기 있어요.' },
    { k: 'short', d: 90, n: '공매도와 2배', t: '공매도는 값이 떨어지면 버는 방법이에요. 2배는 돈을 빌려 두 배로 사는 거예요. 둘 다 크게 잃을 수 있으니 조금만 해 보세요.' }
  ];
  const has = (k) => !G || !G.s.ez || OPENS.findIndex((o) => o.k === k) < G.s.ez.n;
  const lesson = () => (G && G.s.ez ? G.s.ez.c : 9);
  function ezClass() { for (const o of OPENS) document.body.classList.toggle('no-' + o.k, !has(o.k)); document.body.classList.toggle('learn', lesson() < 9); }
  function coach() {
    ezClass(); const c = lesson(), e = $('coach'); e.hidden = c >= 9; if (c >= 9) return buttons();
    const [n, t, s] = c === 2 ? [3, '샀어요. 이제 일주일을 보내 보세요', '노란 단추를 누르면 날짜가 넘어가요'] : cur ? [2, '빨간 사기 단추를 눌러 보세요', '진짜 돈이 아니니 편하게 누르세요'] : [1, '사고 싶은 것을 하나 눌러 보세요', '국내 주식, 해외 주식, 코인 다 돼요'];
    e.innerHTML = `<i>${n}</i><span><b>${t}</b><small>${s}</small></span>`; document.body.dataset.step = n; buttons();
  }
  function openAll() { delete G.s.ez; cat = '오늘'; store.set('ezdone', 1); closeSheet(); coach(); refreshAll(); }
  function refreshAll() { actKey = posKey = ''; cats(); buttons(); go(pane); if (cur) openStock(cur); hud(true); ticker(); }
  // 첫 주식을 사고 일주일을 보낸 뒤: 얼마가 됐는지 보여 주고 팔지 말지 고르게 한다
  function firstResult() {
    const P = Object.values(G.s.pos)[0]; if (!P) { G.s.ez.c = 0; return coach(); }
    const e = Math.round(G.eq(P) / 1e4) * 1e4, g = e - P.in, up = g >= 0; G.s.ez.c = 3; (up ? sfx.sell : sfx.lose)();
    sheet(`<h2>일주일이 지났어요</h2><p class="sub">${esc(G.name(P.id))}${world.by[P.id].g === '코인' ? '' : ' 주식'}</p><div class="flow"><span><small>산 돈</small><b>${money(P.in)}</b></span><i aria-hidden="true">→</i><span><small>지금</small><b class="${tone(g)}">${money(e)}</b></span></div><p class="say ${tone(g)}">${Math.abs(g) < 5000 ? '거의 그대로예요' : `${money(Math.abs(g))} ${up ? '벌고 있어요' : '잃고 있어요'}`}</p><p class="sub">${up ? '지금 팔면 번 돈이 내 것이 돼요. 더 오를 것 같으면 그대로 두세요.' : '팔기 전에는 다시 오를 수도 있어요. 더 떨어질 것 같으면 지금 파세요.'}</p><button type="button" class="big sell" data-act="ezsell">지금 팔기</button><button type="button" class="big big--3" data-act="ezkeep">더 두고 보기</button>`, true);
  }
  function graduate() {
    G.s.ez.c = 9; coach(); sfx.levelUp(); const career = G.s.mode === 'career';
    sheet(`<h2>이게 전부예요</h2><ol class="three"><li><b>사기</b>오를 것 같은 것을 사요</li><li><b>보내기</b>날짜를 넘겨요</li><li><b>팔기</b>값이 오르면 팔아요</li></ol><p class="sub">${career ? '이렇게 돈을 불려 <b>1억 원</b>이 되면 고시원을 나와 원룸으로 이사해요. 매달 월급 100만 원도 들어와요.' : '연말까지 돈을 얼마나 불리는지 겨뤄 보세요.'} 뉴스나 소문 같은 것은 하다 보면 하나씩 열려요.</p><button type="button" class="big" data-act="ezgo">계속하기</button>`, true); save();
  }
  function unlock() {
    const z = G && G.s.ez; if (!z || z.c < 9 || open() || G.over || G.waiting) return false; const o = OPENS[z.n]; if (!o || G.s.g - G.s.gStart < o.d) return false; tripClose();
    z.n++; if (o.k === 'all') { cat = '오늘'; $('rows').scrollTop = 0; } if (z.n >= OPENS.length) { delete G.s.ez; store.set('ezdone', 1); } unread = 0; ezClass(); refreshAll(); sfx.ach(); save();
    sheet(`<small class="newtag">새로 열렸어요</small><h2>${o.n}</h2><p class="sub">${o.t}</p><button type="button" class="big" data-close>알겠어요</button>`); return true;
  }
  function howto() { sheet(`<h2>하는 법</h2><ol class="three"><li><b>사기</b>시장에서 오를 것 같은 것을 눌러 사요</li><li><b>보내기</b>아래 단추로 날짜를 넘겨요</li><li><b>팔기</b>내 주식에서 값이 오른 것을 팔아요</li></ol><p class="sub">빨강은 오름, 파랑은 내림이에요. 값은 모두 그때 실제 값이고, 돈이 불어나면 더 좋은 집으로 이사해요.</p><button type="button" class="big" data-close>알겠어요</button>`); }

  /* ---------- 순위와 목표 ---------- */
  function rank() {
    const e = $('h-rank'); if (!has('rival') || lesson() < 9) { e.hidden = true; return null; } const T = Play.table(G, BAL.start); if (!T) { e.hidden = true; return null; }
    const i = T.findIndex((x) => x.k === 'me'); e.hidden = false; e.innerHTML = `<b>${i + 1}등</b><span>${T.map((x) => `<i style="background:${x.c}" class="${x.k === 'me' ? 'me' : ''}"></i>`).join('')}</span>`; e.setAttribute('aria-label', `다섯 명 중 ${i + 1}등, 순위 보기`); return { T, i };
  }
  function rankSheet() {
    const r = rank(); if (!r) return; const mx = r.T[0].v; sheet(`<h2>누가 제일 많이 모았을까</h2><p class="sub">모두 1,000만 원으로 시작해 같은 월급을 받아요.</p><ol class="riv">${r.T.map((x, i) => `<li class="${x.k === 'me' ? 'me' : ''}"><em>${i + 1}</em><i style="background:${x.c}">${x.n.replace('우리 ', '').slice(0, 1)}</i><span><b>${x.n}</b><small>${x.k === 'me' ? `${Object.keys(G.s.pos).length}종목 보유` : `${x.w} · "${x.say}"`}</small><u style="width:${Math.max(3, x.v / mx * 100)}%;background:${x.c}"></u></span><strong>${money(x.v)}</strong></li>`).join('')}</ol><button type="button" class="big" data-close>닫기</button>`);
  }
  // 순위가 바뀌었으면 한 줄로 말해 준다
  function rankNote() { const r = rank(); if (!r) return ''; const was = G.s.rk, now = r.i; G.s.rk = now; if (was === undefined || was === now) return ''; const o = now < was ? r.T[now + 1] : r.T[now - 1]; return now < was ? `${o.n}${josa(o.n)} 제쳤어요. 지금 ${now + 1}등` : `${o.n}에게 밀렸어요. 지금 ${now + 1}등`; }
  const josa = (s) => ((s.charCodeAt(s.length - 1) - 0xac00) % 28 ? '을' : '를');
  function qState(q) { if (q.m) { const n = G.net(); return Play.near(n, q.m); } if (q.k) { const r = Play.table(G, BAL.start), i = r ? r.findIndex((x) => x.k === 'me') + 1 : 9; return [i <= q.k ? 1 : (5 - i) / (5 - q.k), i <= q.k]; } return q.f(G); }
  const quest = () => (lesson() < 9 || (G.s.mode === 'year' && G.s.ms > 7) ? null : Play.QUESTS[G.s.ms || 0]);
  function questHtml() { const q = quest(); if (!q) return ''; const [f] = qState(q); return `<div class="quest" id="quest"><i aria-hidden="true">${ic('<circle cx="12" cy="12" r="8.6"/><circle cx="12" cy="12" r="4.4"/><path d="M12 12h.01" stroke-width="3"/>', 26)}</i><span><small>지금 목표</small><b>${q.t}</b><u><em style="width:${Math.max(2, f * 100)}%"></em></u><small class="qs2">${q.c ? q.c(G) + ' · ' : q.m ? `${money(Math.max(0, q.m - G.net()))} 남음` : ''}${q.s || ''}</small></span><strong>+${money(q.r)}</strong></div>`; }
  function questTick() {
    const q = G && !G.over && quest(); if (!q) return; const [f, ok] = qState(q);
    if (!ok) { const e = $('quest'); if (e) e.outerHTML = questHtml(); return; }
    G.s.ms = (G.s.ms || 0) + 1; G.s.cash += q.r; G.s.put += q.r; G.s.paid = (G.s.paid || 0) + q.r; sfx.levelUp(); burst(18); hud(true);
    const e = document.createElement('div'); e.className = 'qdone'; e.innerHTML = `<small>목표 달성</small><b>${q.t}</b><strong>+${money(q.r)}</strong>`; document.body.append(e); setTimeout(() => e.remove(), 2300); rowsKeep();
  }
  function rowsKeep() { const y = $('rows').scrollTop; rows(); $('rows').scrollTop = y; }
  /* ---------- 효과 ---------- */
  function burst(n) { if (CALM.matches) return; const b = document.createElement('div'); b.className = 'burst'; b.innerHTML = Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.28 + Math.random() * 0.5, r = 90 + Math.random() * 110; return `<i style="--x:${Math.round(Math.cos(a) * r)}px;--y:${Math.round(Math.sin(a) * r * 0.8 - 60)}px;--d:${(Math.random() * 0.12).toFixed(2)}s;--s:${(0.7 + Math.random() * 0.7).toFixed(2)}"></i>`; }).join(''); document.body.append(b); setTimeout(() => b.remove(), 1500); }
  function pop(pnl) { const e = document.createElement('div'); e.className = 'pop ' + tone(pnl); e.textContent = `${pnl >= 0 ? '+' : '−'}${money(Math.abs(pnl))}`; document.body.append(e); setTimeout(() => e.remove(), 1500); if (pnl > 0) burst(14); }

  /* ---------- 날짜 보내는 장면 ---------- */
  let trip = null;
  function tripOpen(n, rest) { tripClose(); if (n < 5 || cur || WIDE.matches || lesson() < 9) return; const ids = Object.values(G.s.pos).sort((a, b) => G.eq(b) - G.eq(a)).slice(0, 4).map((p) => ({ id: p.id, p0: G.price(p.id), d: p.d })); trip = { from: G.net(), h: [G.net()], g: G.s.g, ids, t: 0 };
    $('trip').hidden = false; $('trip').className = 'trip'; $('trip').innerHTML = `<div class="tr-d"><b></b><span>${rest ? '푹 쉬는 중' : ''}</span></div><strong class="tr-n"></strong><svg viewBox="0 0 300 110" preserveAspectRatio="none" aria-hidden="true"><path class="fillp"/><polyline/></svg><div class="tr-l">${ids.map((x) => `<span data-t="${x.id}">${badge(world.by[x.id])}<b>${esc(G.name(x.id))}</b><em></em></span>`).join('') || '<p>가진 것이 없어서 돈이 그대로예요.<br>마음에 드는 것을 사고 보내 보세요.</p>'}</div><p class="tr-x"></p>`; tripTick(); }
  function tripTick() { if (!trip || trip.end) return; const n = G.net(), pay = digest ? digest.pay || 0 : 0, T = $('trip'), d = n - trip.from - pay; trip.h.push(n - pay); T.querySelector('.tr-d b').textContent = `${+G.date.slice(5, 7)}월 ${+G.date.slice(8)}일`; const s = T.querySelector('.tr-n'); s.textContent = `${d >= 0 ? '+' : '−'}${money(Math.abs(d))}`; s.className = 'tr-n ' + tone(d / trip.from);
    const h = trip.h, w = Math.max(trip.from * 0.012, ...h.map((v) => Math.abs(v - trip.from))) * 1.15, pt = h.map((v, i) => `${(i / Math.max(1, h.length - 1) * 300).toFixed(1)},${(55 - (v - trip.from) / w * 50).toFixed(1)}`); T.querySelector('polyline').setAttribute('points', pt.join(' ')); T.querySelector('.fillp').setAttribute('d', `M0,55 L${pt.join(' L')} L300,55 Z`); T.querySelector('svg').setAttribute('class', tone(d / trip.from));
    for (const x of trip.ids) { const e = T.querySelector(`[data-t="${x.id}"] em`), p = G.price(x.id); if (!p) continue; const r = p / x.p0 - 1; e.textContent = pct(r); e.className = tone(r); } }
  function tripEnd(note) { if (!trip) return false; tripTick(); trip.end = 1; const d = G.net() - trip.from - (trip.pay || 0), T = $('trip'); T.classList.add('done'); T.querySelector('.tr-d span').textContent = trip.k > 1 ? `${trip.k}일 동안` : ''; T.querySelector('.tr-x').innerHTML = [trip.pay ? `월급 +${money(trip.pay)}` : '', note ? `<b>${esc(note)}</b>` : ''].filter(Boolean).join('<br>'); if (d / trip.from > 0.02) burst(12); const me = trip; setTimeout(() => { if (trip === me) tripClose(); }, note ? 2400 : 1500); return note ? 2500 : 1600; }
  function tripClose() { trip = null; $('trip').hidden = true; }

  /* ---------- 갈림길 ---------- */
  function crossAt() { if (lesson() < 9 || G.s.cxp || !turn()) return null; const d = G.date, pv = world.days[G.s.g - 1] || ''; return Play.CROSS.find((c) => c.d <= d && c.d > pv && !(G.s.cx || []).includes(c.d) && G.s.g + c.n < G.end && !G.blocked(c.b)) || null; }
  function crossSheet(c) {
    (G.s.cx ||= []).push(c.d); sfx.cutin(true); tripClose(); const n = Object.keys(G.s.pos).length, k = world.index('kospi', G.s.g, Math.min(1, G.s.t)), can = G.s.cash >= 1e5; cross = c;
    sheet(`<div class="cx"><small>갈림길 · ${day(G.date)}</small><h2>${c.t}</h2><p>${c.k ? `오늘 코스피 <b class="${tone(k.r)}">${pct(k.r)}</b>. ` : ''}${c.x}</p></div><p class="cxq">어떻게 할까요?</p>${n ? '<button type="button" class="cxb" data-act="cxsell"><b>다 팔고 지켜보기</b><small>가진 것을 모두 현금으로</small></button>' : ''}<button type="button" class="cxb" data-act="cxstay"><b>${n ? '그대로 버티기' : '구경만 하기'}</b><small>${n ? '아무것도 안 해요' : '돈을 지켜요'}</small></button>${can ? `<button type="button" class="cxb buy" data-act="cxbuy"><b>${c.bn} 사기</b><small>현금 절반, ${money(G.s.cash / 2)}</small></button>` : ''}`, true);
  }
  let cross = null;
  function crossGo(act) {
    const c = cross, S = G.s; if (!c) return; cross = null; const h = Object.values(S.pos).map((p) => ({ id: p.id, d: p.d, q: p.q, p: G.price(p.id) })), o = { d: c.d, act, g: S.g, b0: G.price(c.b), k0: world.index('kospi', S.g, Math.min(1, S.t)).p, h, put: 0 };
    if (act === 'sell') for (const id of Object.keys(S.pos)) G.close(id, 1); if (act === 'buy') { const a = S.cash / 2, r = G.open(c.b, a, 1, 1); if (r.ok) o.put = a; }
    S.cxp = o; closeSheet(); refresh(); sfx.buy(); pass(c.n, Math.max(110, 1900 / c.n), false, true);
  }
  function crossResult() {
    const S = G.s, o = S.cxp, c = Play.CROSS.find((x) => x.d === o.d); delete S.cxp; if (!c) return; const at = (id) => G.price(id) || 0, held = o.h.reduce((a, x) => a + x.d * (at(x.id) - x.p) * x.q, 0), rb = at(c.b) / o.b0 - 1, k = world.index('kospi', S.g, Math.min(1, S.t)).p / o.k0 - 1, days = S.g - o.g, m = (v) => money(Math.abs(v));
    let ok, t; if (o.act === 'sell') { ok = held < 0; t = ok ? `그대로 뒀다면 ${m(held)}을 더 잃었어요` : `그대로 뒀다면 ${m(held)}을 더 벌었어요`; } else if (o.act === 'buy') { ok = rb > 0; t = `산 것이 ${m(o.put * rb)} ${ok ? '벌고' : '잃고'} 있어요`; } else if (o.h.length) { ok = held >= 0; t = `버티는 동안 가진 것이 ${m(held)} ${ok ? '늘었어요' : '줄었어요'}`; } else { ok = rb <= 0; t = ok ? '사지 않길 잘했어요' : '이번에는 기회를 지나쳤어요'; }
    const s = (S.cxs ||= { ok: 0, n: 0 }); s.n++; if (ok) s.ok++; (ok ? sfx.levelUp : sfx.lose)(); if (ok) burst(16);
    sheet(`<div class="cxr ${ok ? 'ok' : 'no'}"><small>${days}일 뒤</small><h2>${ok ? '잘 골랐어요' : '아쉬워요'}</h2><p>${t}</p></div><ul class="cmp"><li><span>${c.bn}</span><b class="${tone(rb)}">${pct(rb)}</b></li><li><span>코스피</span><b class="${tone(k)}">${pct(k)}</b></li></ul><p class="sub center">지금까지 갈림길 ${s.n}번 중 ${s.ok}번 잘 골랐어요</p><button type="button" class="big" data-close>계속하기</button>`);
  }

  /* ---------- 첫 화면 ---------- */
  function title() {
    $('t-lv').innerHTML = `난이도 <b>${LEVELS[level].name}</b> 바꾸기`;
    const s = store.get('save'); $('t-cont').hidden = !s; if (s) $('t-cont').innerHTML = `이어서 하기 <small>${day(s.date)} · ${LEVELS[s.level].name} · ${money(s.netv)}</small>`;
    $('t-go').className = 'big'; $('t-go').textContent = s ? '처음부터 새로 하기' : '시작하기'; if (s) $('t-go').classList.add('big--3'); $('t-cont').className = 'big';
  }
  const LVT = { easy: '처음이라면 여기. 하는 법을 하나씩 알려 주고, 누를 때만 날짜가 가요.', normal: '누를 때만 날짜가 가요. 앞날은 볼 수 없고, 돈을 빌려 3배까지 살 수 있어요.', hard: '시간이 저절로 흘러요. 멈춘 동안에는 사고팔 수 없고, 5배까지 살 수 있어요.' };
  function levelSheet() { sheet(`<h2>난이도</h2><div class="lvs" role="radiogroup" aria-label="난이도">${Object.entries(LEVELS).map(([k, l]) => `<button type="button" role="radio" aria-checked="${k === level}" data-l="${k}" class="${k === level ? 'on' : ''}"><b>${l.name}</b><small>${LVT[k]}</small></button>`).join('')}</div><button type="button" class="ghost" data-close>닫기</button>`); }
  const YEARS = { 2016: '브렉시트와 트럼프', 2017: '비트코인 광풍', 2018: '검은 10월', 2019: '무역 전쟁', 2020: '코로나와 동학개미', 2021: '삼천피와 게임스톱', 2022: '금리와 루나', 2023: '에코프로와 챗GPT', 2024: '엔비디아와 계엄', 2025: '사천피', 2026: '구천피, 그리고 반토막' };
  function yearSheet() {
    const b = store.get('best') || {};
    const sy = store.get('saveY');
    sheet(`<h2>어느 해로 갈까요?</h2>${sy ? `<button type="button" class="big" data-act="contY">${sy.date.slice(0, 4)}년 이어서 하기<small>${day(sy.date)} · ${LEVELS[sy.level].name} · ${money(sy.netv)}</small></button>` : ''}<p class="sub">1,000만 원으로 한 해를 삽니다. 하루씩, 일주일씩, 한 달씩 넘기며 해 보세요.</p><div class="years">${Object.entries(YEARS).map(([y, t]) => { const r = b['y' + y]; return `<button type="button" data-year="${y}"><b>${y}</b><span>${t}</span><em class="${r ? 'has' : ''}">${r ? r.g : ''}</em></button>`; }).join('')}</div><button type="button" class="ghost" data-close>닫기</button>`);
  }
  async function start(mode, year, save) {
    A.startBGM(); wait('그때 시세를 가져오는 중');
    try {
      world = newWorld(); const y = save ? +save.date.slice(0, 4) : year;
      if (save) { for (let k = Math.max(2015, y - 1); k <= y; k++) await world.year(k); }
      else { await Promise.all([world.year(year - 1), world.year(year)]); }
      if (mode === 'career' && world.cal[y + 1]) world.year(y + 1).catch(() => {});
      // 이어서 할 때는 처음 산 해부터의 값이 있어야 비교를 낼 수 있다
      if (save) for (let k = 2015; k < y - 1; k++) world.year(k).catch(() => {});
    } catch { closeSheet(); return sheet('<h2>시세를 못 가져왔어요</h2><p class="sub">인터넷 연결을 확인하고 다시 눌러 주세요.</p><button type="button" class="big" data-close>알겠어요</button>'); }
    G = save ? Game.restore(world, window.EVENTS, save, on) : new Game(world, window.EVENTS, { mode, year, level }, on);
    // 처음 하는 초보, 그리고 아직 아무것도 사 보지 않은 채 멈춰 있던 초보 판에는 하는 법부터 알려 준다
    if (G.s.level === 'easy' && !G.s.ez && !store.get('ezdone') && (!save || !G.s.st.trades)) G.s.ez = { c: 0, n: 0 };
    if (G.s.ez && G.s.ez.c === 3) G.s.ez.c = 9;
    if (save && G.s.ms === undefined && lesson() === 9) { G.s.ms = 0; for (let q; (q = Play.QUESTS[G.s.ms]) && (q.m || q.f) && qState(q)[1];) G.s.ms++; }
    tripClose(); cross = null;
    run = false; speed = 1; skip = 0; travel = null; snap = null; digest = null; period = null; lev = 1; cur = null; unread = 0; cat = has('all') ? '오늘' : '국내'; document.body.classList.toggle('turn', turn()); find = $('find').value = ''; $('findbox').hidden = true; $('title').hidden = true; $('app').hidden = false; document.body.classList.add('playing');
    history.state?.inv || history.pushState({ inv: 1 }, ''); closeSheet(); cats(); rows(); go('market'); if (WIDE.matches) openStock('005930'); room(); hud(true); ticker(); buttons(); coach();
    if (lesson() === 0) hello(); else if (tuto && !save) intro(); else if (save) toast(turn() ? '그때 그날로 돌아왔어요' : '그때 그날로 돌아왔어요. ▶ 를 누르면 다시 흘러갑니다');
    else intro(true);
  }
  function hello() {
    tuto = false; store.set('seen', 1);
    sheet(`<div class="cardimg" style="background-image:url(./assets/room-0.webp)"></div><h2>${G.date.slice(0, 4)}년, 내 돈 ${money(G.s.cash)}</h2><p class="sub">${G.s.mode === 'career' ? '지금은 고시원에 살아요. 주식을 <b>싸게 사서 비싸게 팔아</b> 돈을 불리고, 더 좋은 집으로 이사하세요.' : '주식을 <b>싸게 사서 비싸게 팔아</b> 연말까지 돈을 불려 보세요.'}</p><button type="button" class="big" data-act="open">첫 주식 사러 가기</button><button type="button" class="ghost" data-act="ezskip">할 줄 알아요, 설명 건너뛰기</button>`);
  }
  function intro(short) {
    const s = G.s, l = G.L; tuto = false; store.set('seen', 1);
    sheet(`<div class="cardimg" style="background-image:url(./assets/room-0.webp)"></div><h2>${G.date.slice(0, 4)}년 첫 거래일</h2>
      <ul class="how"><li>빨강은 오름, 파랑은 내림. <b>모든 값은 실제 시세</b>예요.</li>
      ${short ? '' : '<li>종목을 고르고 <b>사기</b>를 누르면 바로 사져요. 잘못 눌렀으면 되돌릴 수 있어요.</li><li>소식 칸의 찌라시는 맞기도 하고 틀리기도 해요.</li>'}
      <li>매달 월급에서 <b>${money(l.salary)}</b>이 들어와요.${s.mode === 'career' ? ' 목표는 100억, 여의도 펜트하우스.' : ''}</li>
      ${l.pauseTrade ? '<li><b>다음 날</b>을 누를 때만 시간이 가요. 천천히 생각하세요.</li>' : '<li><b>고수는 시간이 저절로 흐르고, 멈춘 동안 주문할 수 없어요.</b></li>'}</ul>
      <button type="button" class="big" data-act="open">장 열기</button>`);
  }
  function wait(t) { sheet(`<div class="wait"><i></i><p>${t}</p></div>`); }

  /* ---------- 창 ---------- */
  let sheetLock = false;
  function sheet(html, lock) { $('push').replaceChildren(); $('band').hidden = true; $('sheet').innerHTML = html; $('sheet').scrollTop = 0; $('sheet').style.transform = ''; $('veil').hidden = false; sheetLock = !!lock; $('sheet').classList.toggle('can', !lock && !!$('sheet').querySelector('[data-close]')); if (turn()) halt(true); else if (G && !G.over && run && G.L.pauseTrade) { sheetPause = true; run = false; buttons(); } }
  function closeSheet() { $('veil').hidden = true; $('sheet').innerHTML = ''; if (sheetPause) { sheetPause = false; run = true; buttons(); } }
  const open = () => !$('veil').hidden;

  /* ---------- 위쪽 ---------- */
  function room() { const h = G.house(); if (room.h !== h) { $('hud-room').style.backgroundImage = `url(./assets/room-${h}.webp)`; if (room.h !== undefined && room.g === G && h > room.h && turn()) { room.h = h; room.g = G; tripClose(); burst(20); sfx.levelUp(); sheet(`<div class="cardimg tall" style="background-image:url(./assets/room-${h}.webp)"></div><small class="newtag">이사하는 날</small><h2>${HOUSES[h].name}</h2><p class="sub">${['', '고시원을 나와 내 방이 생겼어요.', '창밖으로 한강이 보여요.', '여의도 꼭대기까지 올라왔어요.'][h]}${HOUSES[h + 1] ? ` 다음은 ${HOUSES[h + 1].name}예요.` : ''}</p><button type="button" class="big" data-close>둘러보기</button>`); return; } if (room.h !== undefined && room.g === G) { const up = h > room.h; band(up ? '이사' : '이사', up ? `${HOUSES[h].name}로 올라갑니다` : `${HOUSES[h].name}로 내려갑니다`, up ? 1 : -1); up ? sfx.levelUp() : sfx.over(); } room.h = h; } room.g = G; }
  let shown = 0;
  function goal(n) { if (G.s.mode !== 'career') return ''; const x = HOUSES[G.house() + 1]; return x ? `${x.name.split(' ').pop()}까지 <b>${money(Math.max(0, x.min - n))}</b>` : ''; }
  function hud(force) {
    const s = G.s, n = G.net(), y = s.hist[s.hist.length - 1], d = n - y - (s.paid || 0); shown = force || CALM.matches ? n : shown + (n - shown) * 0.35; if (Math.abs(shown - n) < 5000) shown = n;
    $('h-date').textContent = `${day(G.date)} ${dow(G.date)}`; const k = world.index('kospi', s.g, Math.min(1, s.t)); $('h-kospi').innerHTML = `코스피 ${Math.round(k.p).toLocaleString()} <b class="${tone(k.r)}">${pct(k.r)}</b>`;
    $('h-net').textContent = money(shown); if (period && !travel) { $('h-day').className = tone(period.d); $('h-day').textContent = `${period.t} ${period.d >= 0 ? '+' : '−'}${money(Math.abs(period.d))} (${pct(period.d / period.n)})`; } else { $('h-day').className = tone(d); $('h-day').textContent = Math.abs(d) < 1 ? '오늘 0원' : `오늘 ${d >= 0 ? '+' : '−'}${money(Math.abs(d))}${y > 0 ? ` (${pct(d / y)})` : ''}`; }
    $('h-cash').textContent = money(s.cash); $('h-loanbox').hidden = s.loan < 1; $('h-loan').textContent = money(s.loan);
    $('h-goal').innerHTML = goal(n); $('h-mental').style.width = s.mental + '%'; $('h-mental').className = s.mental < 30 ? 'bad' : ''; $('h-mentaln').textContent = Math.round(s.mental); $('h-daybar').style.transform = `scaleX(${Math.min(1, s.t)})`;
    if (!travel || force) rank();
    let risk = 9; for (const i in s.pos) risk = Math.min(risk, G.risk(s.pos[i])); const e = $('edge'); e.className = 'edge' + (risk < 0.03 ? ' hot2' : risk < 0.08 ? ' hot' : ''); beat(risk);
  }
  let beatAt = 0; function beat(r) { if (r > 0.08 || !run) return; const t = performance.now(); if (t - beatAt > (r < 0.03 ? 520 : 900)) { beatAt = t; sfx.heart(); if (r < 0.03 && navigator.vibrate) navigator.vibrate(18); } }
  function buttons() { $('b-play').innerHTML = run ? I.pause : I.play; $('b-play').classList.toggle('go', !run); $('b-speed').textContent = tense ? '느리게' : speed + '배'; $('b-skip').innerHTML = I.skip; $('b-skip').classList.toggle('on', skip > 0);
    if (turn()) $('next').innerHTML = travel ? `<button type="button" class="nx stop" data-act="halt">${travel.rest ? '쉬는 중' : '멈추기'}</button>` : lesson() < 9 ? '<button type="button" class="nx day" data-act="go5">일주일 보내기</button>' : G.s.level === 'easy' ? '<button type="button" class="nx day" data-act="go5">일주일 보내기</button><button type="button" class="nx" data-act="go1">하루</button><button type="button" class="nx" data-act="go21">한 달</button>' : '<button type="button" class="nx day" data-act="go1">다음 날</button><button type="button" class="nx" data-act="go5">일주일</button><button type="button" class="nx" data-act="go21">한 달</button>'; }
  // 며칠 사이 있었던 일을 한 줄로 모아 보여 준다
  function digestLine() {
    const d = digest, one = d.news.find((n) => n.mine) || d.news.find((n) => n.big) || d.news[0], r = d.rumors[0], k = d.news.length + d.rumors.length + (d.pay ? 1 : 0); if (!k) return;
    $('tk-tag').textContent = one ? (one.mine ? '내 종목' : one.big ? '속보' : '소식') : r ? '찌라시' : '월급'; $('tk-text').textContent = (one ? one.h : r ? r : `저축 +${money(d.pay)}`) + (k > 1 ? ` 외 ${k - 1}건` : ''); $('ticker').className = 'ticker ' + (one ? (one.tone > 0 ? 'good' : one.tone < 0 ? 'bad' : '') : ''); $('ticker').dataset.to = one || !r ? 'news' : 'rumor';
  }
  function ticker() { const n = G.s.news[0]; $('ticker').dataset.to = 'news'; $('tk-text').textContent = n ? n.h : '장이 열리면 이곳에 소식이 뜹니다'; $('tk-tag').textContent = n ? (n.big ? '속보' : '소식') : '안내'; $('ticker').className = 'ticker ' + (n ? (n.tone > 0 ? 'good' : n.tone < 0 ? 'bad' : '') : ''); }

  /* ---------- 시장 ---------- */
  const CATS = ['오늘', '국내', '해외', '코인', '관심', '가진 것', '많이 움직임', '전체', 'ETF', '반도체', '2차전지', '바이오', '플랫폼', '자동차', '방산', '해운·조선', '원전·전력', '엔터', '게임', '금융', '소비재', '로봇'];
  function cats() { $('cats').innerHTML = `<button type="button" id="b-find" aria-label="종목 찾기" class="${find !== '' || !$('findbox').hidden ? 'on' : ''}">${ic('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>', 18)}</button>` + CATS.map((c) => `<button type="button" role="tab" aria-selected="${c === cat}" class="${c === cat ? 'on' : ''}" data-c="${c}">${c}</button>`).join(''); }
  const live = (m) => world.listed(m.id, G.s.g) && !(m.id === 'lunc' && G.date >= '2022-05-20');
  // 가진 것, 누구나 아는 것부터
  const known = (L) => { const K = Object.keys(KNOWN), at = (m) => (G.s.pos[m.id] ? -1 : K.includes(m.id) ? K.indexOf(m.id) : 99); return [...L].sort((a, b) => at(a) - at(b)); };
  function rowList() {
    let L = world.list.filter(live); if (!has('all')) return known(L).filter((m) => (KNOWN[m.id] || G.s.pos[m.id]) && area(m) === cat); const q = find.trim().toLowerCase().replace(/\s/g, '');
    if (q) return L.filter((m) => (G.name(m.id) + m.name + m.id + m.g).toLowerCase().replace(/\s/g, '').includes(q));
    // 오늘: 가진 것, 소문난 것, 크게 움직인 것, 누구나 아는 것만 짧게
    if (cat === '오늘') { const ids = [...Object.keys(G.s.pos), ...fav, ...(G.s.level === 'easy' ? ['005930', '035720', 'aapl', 'tsla', 'btc', 'nke'] : []), ...G.s.rumors.filter((r) => G.s.g - r.g < 10).slice(0, 3).map((r) => r.id), ...L.filter((m) => m.fake).map((m) => m.id), ...L.map((m) => [m.id, Math.abs(G.change(m.id))]).sort((a, b) => b[1] - a[1]).slice(0, 4).map((x) => x[0]), '005930', 'tsla', 'nvda', 'btc', '035720', '000660', '005380']; return [...new Set(ids)].map((i) => L.find((m) => m.id === i)).filter(Boolean); }
    if (cat === '관심') L = L.filter((m) => fav.includes(m.id)); else if (cat === '가진 것') L = L.filter((m) => G.s.pos[m.id]); else if (cat === '많이 움직임') L = L.map((m) => [m, Math.abs(G.change(m.id))]).sort((a, b) => b[1] - a[1]).slice(0, 15).map((x) => x[0]); else if (AREA.includes(cat)) L = known(L.filter((m) => !m.fake && m.g !== 'ETF' && area(m) === cat)); else if (cat !== '전체') L = L.filter((m) => m.g === cat);
    if (cat === '전체') { const f = L.filter((m) => m.fake), p = L.filter((m) => G.s.pos[m.id] && !m.fake); L = [...p, ...f, ...L.filter((m) => !m.fake && !G.s.pos[m.id])]; } return L;
  }
  const badge = (m) => `<i class="lg" style="--h:${HUES[m.id] ?? (m.g === '해외' ? hueOf(m.id) : HUE[m.g] ?? 0)}">${Play.icon(m)}</i>`;
  function spark(id) { const c = world.px[id].c, g = G.s.g, a = []; for (let i = Math.max(0, g - 22); i < g; i++) if (c[i]) a.push(c[i]); a.push(G.price(id)); if (a.length < 2) return ''; const mn = Math.min(...a), mx = Math.max(...a), w = 62, h = 24; const p = a.map((v, i) => `${(i / (a.length - 1) * w).toFixed(1)},${(h - 2 - (v - mn) / (mx - mn || 1) * (h - 4)).toFixed(1)}`).join(' '); return `<svg class="sp ${tone(a[a.length - 1] / a[0] - 1)}" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><polyline points="${p}" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>`; }
  let rowEls = [];
  function rows() {
    const L = rowList(); const ez = !has('all'); $('rows').innerHTML = (find ? '' : questHtml()) + (ez ? `<div class="areas" role="tablist">${AREA.map((a) => `<button type="button" role="tab" aria-selected="${a === cat}" class="${a === cat ? 'on' : ''}" data-c="${a}">${a === '코인' ? a : a + ' 주식'}</button>`).join('')}</div><p class="ezh"><b>${cat === '코인' ? '어떤 코인을 살까요?' : '어느 회사 주식을 살까요?'}</b><span><i class="up">빨강</i>은 오름, <i class="dn">파랑</i>은 내림</span></p>` : '') + (L.length ? L.map((m) => { const P = G.s.pos[m.id]; return `<button type="button" class="row${m.id === cur ? ' sel' : ''}" data-s="${m.id}">${badge(m)}<span class="nm"><b>${esc(G.name(m.id))}</b><small>${P ? `<u class="${P.d > 0 ? 'L' : 'S'}">${P.d > 0 ? '보유' : '공매도'}</u>` : ''}${ez ? KNOWN[m.id] || m.g : m.fake ? '가상 종목' : m.g}</small></span>${spark(m.id)}<span class="pr"><b></b><em></em></span></button>`; }).join('') : `<p class="none">${find ? '그런 이름은 없어요. 아직 상장하기 전일 수도 있어요.' : cat === '관심' ? '종목 화면에서 별을 누르면<br>여기에 모입니다.' : cat === '가진 것' ? '아직 가진 종목이 없어요.' : '이때는 살 수 있는 종목이 없어요.'}</p>`) + (ez && cat === '코인' && G.date < '2017-11-09' ? '<p class="ezt">이때는 살 수 있는 코인이 적어요. 이더리움과 리플은 2017년 11월에 나와요.</p>' : '') + (ez && lesson() >= 9 ? '<p class="ezt">더 많은 종목과 기능은 하다 보면 하나씩 열려요.<button type="button" data-act="ezall">지금 다 열기</button></p>' : '');
    rowEls = [...$('rows').querySelectorAll('.row')].map((e) => ({ id: e.dataset.s, p: e.querySelector('.pr b'), c: e.querySelector('.pr em'), e, v: 0 })); rowTick(true);
  }
  function rowTick(all) {
    if ($('p-market').hidden && !WIDE.matches) return; const box = $('rows'), a = box.scrollTop - 80, b = box.scrollTop + box.clientHeight + 80;
    for (const r of rowEls) { const y = r.e.offsetTop - box.offsetTop; if (!all && (y < a || y > b)) continue; const p = G.price(r.id); if (!p) continue; const c = G.change(r.id), hl = world.halted(r.id, G.s.g); const t = won(p); if (r.t !== t) { r.p.textContent = t; if (r.t && run) { r.p.className = p > r.v ? 'fu' : 'fd'; } r.t = t; r.v = p; } r.c.className = tone(c); r.c.textContent = hl ? '거래정지' : pct(c); }
  }

  /* ---------- 종목 ---------- */
  function star() { const on = fav.includes(cur); $('st-fav').setAttribute('aria-pressed', on); $('st-fav').innerHTML = ic(`<path d="M12 4.2l2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.6-4.8 2.6.9-5.4-3.9-3.8 5.4-.8z"${on ? ' fill="currentColor"' : ''}/>`, 22); }
  function openStock(id) {
    cur = id; probe = null; star(); const m = world.by[id]; $('p-stock').hidden = false; document.body.classList.add('in-stock'); $('st-name').textContent = G.name(id); $('st-sector').textContent = m.fake ? '가상 종목 (게임에서 지어낸 회사)' : !has('all') && KNOWN[id] ? KNOWN[id] : m.g + (m.usd ? ' · 원화로 바꾼 값' : ''); document.querySelectorAll('.row').forEach((e) => e.classList.toggle('sel', e.dataset.s === id)); stock(true); if (lesson() < 9) coach(); draw(); $('st-feed').scrollTop = 0; $('st-body').scrollTop = 0;
  }
  function backStock() { if (WIDE.matches) return; $('p-stock').hidden = true; document.body.classList.remove('in-stock'); cur = null; if (lesson() < 9) coach(); rowTick(true); }
  let actKey = '', posKey = '';
  function stock(full) {
    if (!cur) return; const p = G.price(cur), c = G.change(cur), P = G.s.pos[cur], m = world.by[cur];
    if (!p) { if (!WIDE.matches) backStock(); return; }
    $('st-p').textContent = won(p); $('st-c').className = tone(c); $('st-c').textContent = world.halted(cur, G.s.g) ? '거래정지' : pct(c);
    const b = G.blocked(cur), sh = G.canShort(cur), ez = !has('short'), levs = m.fake || ez ? [1] : G.L.levs, lv = levs.includes(lev) ? lev : 1, amt = G.s.cash * part, poor = G.s.cash < 10000, shr = !ez, q = amt * lv / p, l0 = lv > 1 ? G.liqPrice({ d: P ? P.d : 1, q, e: p, m: amt, id: cur }) : 0, key = [cur, !!P, P && P.d, b, sh, part, lv, money(amt), lv > 1 ? Math.round(l0) : 0, ez].join();
    if (key !== actKey || full) { actKey = key; $('st-act').innerHTML = b && !/잠시/.test(b) ? `<p>${b}</p>` : `<div class="pick" role="group" aria-label="넣을 돈">${(ez ? [0.25, 0.5, 1] : [0.1, 0.25, 0.5, 1]).map((x) => `<button type="button" data-part="${x}" aria-pressed="${x === part}" class="${x === part ? 'on' : ''}">${x === 1 ? '전부' : ez ? (x < 0.5 ? '조금' : '절반') : x * 100 + '%'}</button>`).join('')}${levs.length > 1 ? `<button type="button" class="lv1${lv > 1 ? ' on' : ''}" data-act="lev" aria-label="빌려서 키우기, 지금 ${lv}배">${lv}배</button>` : ''}</div>${lv > 1 ? `<p class="warn">${lv}배: <b>${won(l0)}</b>${P && P.d < 0 ? '까지 오르면' : '까지 떨어지면'} 강제로 끝나요${P || sh ? '' : `. 공매도는 <b>${won(G.liqPrice({ d: -1, q, e: p, m: amt, id: cur }))}</b>까지 오르면`}</p>` : ''}<div class="fire">${P ? `<button type="button" class="b-sell" data-sell="1">전부 ${P.d > 0 ? '팔기' : '갚기'}</button><button type="button" class="b-sell half" data-sell="0.5">절반</button><button type="button" class="${P.d > 0 ? 'b-buy' : 'b-short'}" data-act="${P.d > 0 ? 'buy' : 'short'}" ${poor ? 'disabled' : ''}>${P.d > 0 ? '더 사기' : '더 치기'}<small>${poor ? '현금 없음' : money(amt)}</small></button>` : `${shr ? `<button type="button" class="b-short side${sh ? ' no' : ''}" data-act="short">공매도</button>` : ''}<button type="button" class="b-buy" data-act="buy" ${poor ? 'disabled' : ''}>사기<small>${poor ? '현금 없음' : money(amt)}</small></button>`}</div>`; }
    $('p-stock').classList.toggle('has', !!P);
    if (P) {
      const e = G.eq(P), g = e - P.in, l = G.liqPrice(P), rk = G.risk(P), k = [cur, P.sl, P.tp, Math.round(P.q * 1e6), l > 0].join();
      if (k !== posKey || full) { posKey = k; $('st-pos').innerHTML = `<div class="mypos"><div class="mp1"><span><small>${P.d > 0 ? '내 주식' : '내 공매도'}</small><b id="mp-e"></b></span><span><small>손익</small><b id="mp-g"></b></span><span><small>${P.d > 0 ? '산 값' : '친 값'}</small><b>${won(P.e)}</b></span></div>${l ? `<div class="mp2" id="mp-l"></div>` : ''}${ez ? '' : `<div class="mp3"><button type="button" data-act="guard">자동으로 팔기 <b>${P.sl || P.tp ? [P.sl ? '−' + Math.round(P.sl * 100) + '%' : '', P.tp ? '+' + Math.round(P.tp * 100) + '%' : ''].filter(Boolean).join(' / ') : '꺼짐'}</b></button></div>`}</div>`; }
      $('mp-e').textContent = money(e); $('mp-g').textContent = `${g >= 0 ? '+' : '−'}${money(Math.abs(g))} (${pct(g / P.in)})`; $('mp-g').className = tone(g); if (l && $('mp-l')) { $('mp-l').className = 'mp2' + (rk < 0.08 ? ' hot' : ''); $('mp-l').innerHTML = `강제 청산 ${won(l)}, <b>${(Math.max(0, P.d > 0 ? 1 - l / p : l / p - 1) * 100).toFixed(1)}% 더 ${P.d > 0 ? '떨어지면' : '오르면'}</b>`; }
    } else if (posKey) { posKey = ''; $('st-pos').innerHTML = ''; }
    if (full) stFeed();
  }
  const postHtml = (x) => `<article class="post m-${x.mood}"><header><b>${x.nick}</b><time>${x.g === G.s.g ? '방금' : (G.s.g - x.g) + '일 전'}</time></header><p>${esc(x.text)}</p><footer>공감 ${x.like}</footer></article>`;
  const newsHtml = (n) => `<article class="nw ${n.tone > 0 ? 'good' : n.tone < 0 ? 'bad' : ''}"><time>${day(n.d)}${n.k === 'room' ? ' · 게임 속 이야기' : ''}</time><p>${esc(n.h)}</p>${n.ids.length ? `<div class="tags">${n.ids.map((i) => { const c = world.listed(i, n.g) ? (n.g === G.s.g ? G.change(i) : world.px[i].c[n.g] / world.prev(i, n.g) - 1) : 0; return `<button type="button" data-s="${i}">${esc(G.name(i))} <b class="${tone(c)}">${pct(c)}</b></button>`; }).join('')}</div>` : ''}</article>`;
  function stFeed() {
    if (!cur) return;
    if (stTab === 'talk') { const h = Talk.heat(G, cur), ps = Talk.posts(G, cur, 20); $('st-feed').innerHTML = `<div class="heat"><span>토론방 분위기</span><i><em style="left:${h}%"></em></i><b>${h > 85 ? '다들 흥분' : h > 62 ? '들뜸' : h > 38 ? '조용함' : h > 15 ? '한숨' : '비명'}</b></div>${ps.map(postHtml).join('')}<p class="fine">토론방 글은 게임에서 지어낸 글이에요.</p>`; }
    else { const L = G.s.news.filter((n) => n.ids.includes(cur)), R = G.s.rumors.filter((r) => r.id === cur); $('st-feed').innerHTML = (R.slice(0, 3).map(rumorHtml).join('') + L.slice(0, 20).map(newsHtml).join('')) || '<p class="none">아직 이 종목 소식이 없어요.</p>'; }
  }

  /* ---------- 차트 ---------- */
  function draw() {
    if (!cur || $('p-stock').hidden) return; const cv = $('chart'), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return; const dpr = Math.min(2, devicePixelRatio || 1);
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
    const g = G.s.g, X = world.px[cur], R = 62, T = 10, B = 20, L = []; for (let i = g - bars + 1; i < g; i++) L.push(i >= 0 && X.c[i] ? { i, o: X.o[i], h: X.h[i], l: X.l[i], c: X.c[i] } : null); const lv = world.live(cur, g, Math.min(1, G.s.t)); if (!lv) return; L.push({ i: g, o: lv.o, h: lv.h, l: lv.l, c: lv.p });
    const bars_ = L.filter(Boolean), P = G.s.pos[cur], liq = P ? G.liqPrice(P) : 0; let mn = Math.min(...bars_.map((b) => b.l)), mx = Math.max(...bars_.map((b) => b.h)); const sp0 = mx - mn; if (P) { if (P.e < mx + sp0 && P.e > mn - sp0) { mn = Math.min(mn, P.e); mx = Math.max(mx, P.e); } if (liq > mn - sp0 * 0.6 && liq < mx + sp0 * 0.6 && liq) { mn = Math.min(mn, liq); mx = Math.max(mx, liq); } }
    const pad = (mx - mn || mx * 0.02) * 0.06; mn = Math.max(0, mn - pad); mx += pad; const y = (v) => T + (mx - v) / (mx - mn) * (H - T - B), cw = (W - R) / bars, px = (k) => (k + 0.5) * cw;
    x.font = '500 11px "Pretendard Variable", Pretendard, sans-serif'; x.textBaseline = 'middle';
    for (let k = 0; k < 4; k++) { const v = mn + (mx - mn) * (k + 0.5) / 4, yy = Math.round(y(v)) + 0.5; x.strokeStyle = 'rgba(255,255,255,.06)'; x.beginPath(); x.moveTo(0, yy); x.lineTo(W - R, yy); x.stroke(); x.fillStyle = '#8b93a9'; x.fillText(won(v).replace('원', ''), W - R + 6, yy); }
    let pm = ''; L.forEach((b, k) => { if (!b) return; const d = world.days[b.i], m = d.slice(0, 7); if (m !== pm && pm) { if (bars < 100 || +d.slice(5, 7) % (bars > 200 ? 3 : 2) === 1) { x.fillStyle = '#8b93a9'; x.fillText(+d.slice(5, 7) === 1 ? d.slice(0, 4) : +d.slice(5, 7) + '월', Math.min(px(k), W - R - 24), H - 9); x.strokeStyle = 'rgba(255,255,255,.05)'; x.beginPath(); x.moveTo(px(k), T); x.lineTo(px(k), H - B); x.stroke(); } } pm = m; });
    const easy = !has('all'); if (easy) { const pt = L.map((b, k) => b && [px(k), y(b.c)]).filter(Boolean), up = L[L.length - 1].c >= bars_[0].c, gr = x.createLinearGradient(0, T, 0, H - B); gr.addColorStop(0, up ? 'rgba(255,86,96,.34)' : 'rgba(75,147,255,.34)'); gr.addColorStop(1, 'rgba(13,16,25,0)'); x.beginPath(); pt.forEach((q, k) => k ? x.lineTo(...q) : x.moveTo(...q)); x.strokeStyle = up ? '#ff5660' : '#4b93ff'; x.lineWidth = 2.4; x.lineJoin = 'round'; x.stroke(); x.lineTo(pt[pt.length - 1][0], H - B); x.lineTo(pt[0][0], H - B); x.fillStyle = gr; x.fill(); }
    const bw = Math.max(1, Math.min(9, cw * 0.66)); if (!easy) L.forEach((b, k) => { if (!b) return; const up = b.c >= b.o, c = up ? '#ff5660' : '#4b93ff', cx = px(k); x.strokeStyle = c; x.fillStyle = c; x.lineWidth = 1; x.beginPath(); x.moveTo(cx, y(b.h)); x.lineTo(cx, y(b.l)); x.stroke(); const a = y(Math.max(b.o, b.c)), z = y(Math.min(b.o, b.c)); x.fillRect(cx - bw / 2, a, bw, Math.max(1, z - a)); });
    x.strokeStyle = 'rgba(255,200,87,.75)'; x.lineWidth = 1.4; x.beginPath(); let on = false; if (!easy) L.forEach((b, k) => { if (!b) return; let s = 0, n = 0; for (let i = b.i - 19; i <= b.i; i++) { const c = i === g ? lv.p : X.c[i]; if (c) { s += c; n++; } } if (n < 15) return; on ? x.lineTo(px(k), y(s / n)) : x.moveTo(px(k), y(s / n)); on = true; }); x.stroke();
    const a0 = L[0] ? L[0].i : g - bars + 1; if (!easy) for (const n of G.s.news) if (n.k === 'real' && n.ids.includes(cur) && n.g >= a0) { const k = n.g - (g - bars + 1); x.fillStyle = '#ffc857'; x.beginPath(); x.arc(px(k), H - B - 3, 2.6, 0, 7); x.fill(); }
    for (const [id, mg, kd, mp] of G.s.marks || []) if (id === cur && mg > g - bars) { const k = mg - (g - bars + 1), yy = y(mp); if (yy < T || yy > H - B) continue; x.fillStyle = kd === 'B' ? '#ff5660' : kd === 'S' ? '#4b93ff' : '#fff'; x.strokeStyle = '#0d1019'; x.lineWidth = 2; x.beginPath(); x.arc(px(k), yy, 4.5, 0, 7); x.fill(); x.stroke(); }
    const line = (v, c, t, low) => { const yy = y(v); if (yy < 0 || yy > H) return; x.setLineDash([4, 4]); x.strokeStyle = c; x.lineWidth = 1.2; x.beginPath(); x.moveTo(0, yy); x.lineTo(W - R, yy); x.stroke(); x.setLineDash([]); x.fillStyle = c; const lf = yy > 50; x.textAlign = lf ? 'left' : 'right'; x.fillText(t, lf ? 8 : W - R - 6, yy > 22 && !(low && yy < H - 20) ? yy - 8 : yy + 10); x.textAlign = 'left'; }; if (P) line(P.e, '#e8ebf5', P.d > 0 ? '산 값' : '친 값'); if (liq) line(liq, '#ff9d2e', '강제 청산', P.d > 0);
    const yy = Math.max(9, Math.min(H - 9, y(lv.p))), up = G.change(cur) >= 0; x.fillStyle = up ? '#e23b48' : '#2f6fe0'; x.beginPath(); x.roundRect(W - R + 1, yy - 10, R - 2, 20, 5); x.fill(); x.fillStyle = '#fff'; x.font = '700 11px "Pretendard Variable", Pretendard, sans-serif'; x.fillText(won(lv.p).replace('원', ''), W - R + 6, yy + 0.5);
    if (probe !== null) {
      const k = Math.max(0, Math.min(bars - 1, Math.floor(probe / cw))), b = L[k]; if (!b) return; let pv = 0; for (let i = b.i - 1; i >= 0 && i > b.i - 9 && !pv; i--) pv = X.c[i] || 0; const r = pv ? b.c / pv - 1 : 0, cx = px(k), d = world.days[b.i];
      x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 1; x.beginPath(); x.moveTo(cx, T); x.lineTo(cx, H - B); x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.arc(cx, y(b.c), 4, 0, 7); x.fill();
      x.font = '700 13px "Pretendard Variable", Pretendard, sans-serif'; const t1 = `${day(d)}  ${won(b.c)}  `, t2 = pct(r), w1 = x.measureText(t1).width, w = w1 + x.measureText(t2).width + 20, lx = Math.max(4, Math.min(W - w - 4, cx - w / 2)); x.fillStyle = '#eef1f8'; x.beginPath(); x.roundRect(lx, H - B - 34, w, 28, 8); x.fill(); x.fillStyle = '#11141f'; x.fillText(t1, lx + 10, H - B - 20); x.fillStyle = r >= 0 ? '#c21f31' : '#1f55bd'; x.fillText(t2, lx + 10 + w1, H - B - 20);
    }
  }

  /* ---------- 내 주식 · 소식 · 생활 ---------- */
  function mine() {
    const s = G.s, L = Object.values(s.pos).map((p) => ({ p, e: G.eq(p) })).sort((a, b) => b.e - a.e), tot = L.reduce((a, b) => a + b.e, 0), gain = L.reduce((a, b) => a + b.e - b.p.in, 0);
    $('p-mine').innerHTML = `<div class="sum"><div><small>투자한 돈</small><b>${money(tot)}</b></div><div><small>지금 손익</small><b class="${tone(gain)}">${gain >= 0 ? '+' : '−'}${money(Math.abs(gain))}</b></div><div><small>쓸 수 있는 현금</small><b>${money(s.cash)}</b></div></div>${L.length ? L.map(({ p, e }) => { const g = e - p.in, rk = G.risk(p); return `<div class="holdw"><button type="button" class="hold" data-s="${p.id}">${badge(world.by[p.id])}<span class="nm"><b>${esc(G.name(p.id))}</b><small><u class="${p.d > 0 ? 'L' : 'S'}">${p.d > 0 ? '보유' : '공매도'}${p.q * p.e / p.m > 1.15 ? ' ' + (p.q * p.e / p.m).toFixed(1).replace('.0', '') + '배' : ''}</u>${rk < 0.15 ? `<u class="W">청산까지 ${(Math.max(0, p.d > 0 ? 1 - 1 / (1 + rk) : rk) * 100).toFixed(0)}%</u>` : won(p.e)}</small></span><span class="pr"><b>${money(e)}</b><em class="${tone(g)}">${pct(g / p.in)}</em></span></button><button type="button" class="qs" data-q="s:${p.id}">${p.d > 0 ? '팔기' : '갚기'}</button></div>`; }).join('') + (L.length > 1 ? '<button type="button" class="allout" data-act="all">모두 정리하기</button>' : '') : '<p class="none">아직 가진 종목이 없어요.<br>시장에서 종목을 눌러 보세요.</p>'}${s.log.length ? `<h3 class="h3">지난 거래</h3>${s.log.slice(0, 15).map((r) => `<div class="lg-row"><span><b>${esc(r.n)}</b><small>${day(r.date)}${r.d < 0 ? ' · 공매도' : ''}${r.why ? ' · ' + r.why : ''}</small></span><em class="${tone(r.pnl)}">${r.pnl >= 0 ? '+' : '−'}${money(Math.abs(r.pnl))}<small>${pct(r.roi)}</small></em></div>`).join('')}` : ''}${has('life') ? '' : `<div class="set">${SET()}</div>`}`;
  }
  const SET = () => `<button type="button" data-act="howto">하는 법</button><button type="button" data-act="sfx">효과음 ${A.isSFXOn() ? '켜짐' : '꺼짐'}</button><button type="button" data-act="bgm">배경음악 ${A.isBGMOn() ? '켜짐' : '꺼짐'}</button><button type="button" data-act="quit">저장하고 나가기</button>`;
  function rumorHtml(x) {
    const vip = x.src === 'vip', S = vip ? null : G.s.src[x.src], nm = vip ? '황금열쇠 VIP방' : S.n, n = vip ? 0 : S.ok + S.no, d = G.s.g - x.g, m = world.by[x.id];
    const sc = vip ? '돈 내고 듣는 방' : !G.L.record ? '' : n ? `${n}번 중 ${S.ok}번 맞음` : '아직 성적 없음'; const p = G.price(x.id), now = p ? p / x.p - 1 : -1;
    return `<article class="rm${vip ? ' vip' : ''}"><i class="av">${nm.slice(0, 1)}</i><div><header><b>${nm}</b><small>${sc}</small></header><p>${esc(Talk.rumorText(x))}</p><footer><button type="button" data-s="${x.id}">${esc(x.n)} 보기</button>${!x.res && live(m) && turn() ? (G.s.pos[x.id] ? `<button type="button" class="q s" data-q="s:${x.id}">${G.s.pos[x.id].d > 0 ? '팔기' : '갚기'}</button>` : x.dir > 0 ? `<button type="button" class="q b" data-q="b:${x.id}">${part === 1 ? '전부' : part * 100 + '%'} 사기</button>` : G.canShort(x.id) ? '' : `<button type="button" class="q s" data-q="d:${x.id}">공매도</button>`) : ''}${x.res ? `<span class="${x.res > 0 ? 'ok' : 'no'}">${x.res > 0 ? '맞았음' : '틀렸음'} ${pct(x.r)}</span>` : `<span>${d ? d + '일 지남' : '방금'}${m.fake ? '' : ` · 그 뒤 <b class="${tone(now)}">${pct(now)}</b>`}</span>`}</footer></div></article>`;
  }
  function feed() {
    $('feed-seg').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.f === feedTab)); const f = $('feed');
    if (feedTab === 'news') f.innerHTML = G.s.news.length ? '<p class="fine">실제로 있었던 일이에요.</p>' + G.s.news.slice(0, 50).map(newsHtml).join('') : '<p class="none">아직 소식이 없어요.</p>';
    else if (feedTab === 'rumor') f.innerHTML = '<p class="fine">맞는지는 열흘 뒤에 알 수 있어요. 모두 지어낸 글입니다.</p>' + (G.s.rumors.length ? G.s.rumors.slice(0, 30).map(rumorHtml).join('') : '<p class="none">며칠 지나면 말이 돌기 시작합니다.</p>');
    else { const L = world.list.filter(live).map((m) => [m.id, Math.abs(G.change(m.id)) + Math.abs(G.past(m.id, 5)) / 2 + (G.s.pos[m.id] ? 0.05 : 0) + (m.fake ? 1 : 0)]).sort((a, b) => b[1] - a[1]).slice(0, 9); f.innerHTML = '<p class="fine">지금 시끄러운 방들입니다. 게임에서 지어낸 글이에요.</p>' + L.map(([id]) => { const p = Talk.posts(G, id, 2)[0]; const c = G.change(id); return p ? `<button type="button" class="hotpost" data-s="${id}"><span>${esc(G.name(id))} <b class="${tone(c)}">${pct(c)}</b></span><p>${esc(p.text)}</p><small>${p.nick} · 공감 ${p.like}</small></button>` : ''; }).join(''); }
  }
  function netSvg(H, w, h, ref) { if (H.length < 2) return ''; const step = Math.max(1, Math.floor(H.length / 240)), a = H.filter((_, i) => i % step === 0 || i === H.length - 1), r = ref ? ref.filter((_, i) => i % step === 0 || i === H.length - 1) : null, all = r ? a.concat(r) : a, lg = Math.max(...all) / Math.max(1, Math.min(...all)) > 12, f = (v) => lg ? Math.log(Math.max(1e5, v)) : v, mn = Math.min(...all.map(f)), mx = Math.max(...all.map(f)); const P = (q) => q.map((v, i) => `${(i / (q.length - 1) * w).toFixed(1)},${(h - 3 - (f(v) - mn) / (mx - mn || 1) * (h - 6)).toFixed(1)}`).join(' '); return `<svg class="net" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">${r ? `<polyline points="${P(r)}" class="ref"/>` : ''}<polyline points="${P(a)}"/></svg>`; }
  function life() {
    const s = G.s, n = G.net(), h = G.house(), nx = HOUSES[h + 1], rs = G.canRest(), lr = G.loanRoom();
    $('p-life').innerHTML = `<div class="home" style="background-image:url(./assets/room-${h}.webp)"><div><small>지금 사는 곳</small><b>${HOUSES[h].name}</b>${nx ? `<span>${nx.name}까지 ${money(nx.min - n)}</span><i><em style="width:${Math.max(2, Math.min(100, n / nx.min * 100))}%"></em></i>` : '<span>더 올라갈 곳이 없어요</span>'}</div></div>
      ${G.L.papers ? `<button type="button" class="act" data-act="paper"><span><b>내일 신문</b><small>보름 안에 있을 일과 오를 종목을 미리 봅니다</small></span><em>${s.papers}장</em></button>` : ''}
      <button type="button" class="act" data-act="rest" ${rs ? '' : 'disabled'}><span><b>일주일 쉬기</b><small>멘탈 +${BAL.mental.rest}. 쉬는 5일 동안에는 사고팔 수 없어요</small></span><em>${rs ? '쉬기' : `${BAL.restCool - (s.g - s.restAt)}일 뒤`}</em></button>
      <div class="act two"><span><b>은행 대출</b><small>1년 이자 ${Math.round(BAL.loanRate * 100)}%. ${lr >= 10000 ? `${money(lr)} 더 빌릴 수 있어요` : '더는 못 빌려요'}${s.loan > 1 ? ` · 빚 ${money(s.loan)}` : ''}</small></span><div><button type="button" data-act="borrow" ${lr >= 10000 ? '' : 'disabled'}>빌리기</button><button type="button" data-act="repay" ${s.loan > 1 && s.cash > 1 ? '' : 'disabled'}>갚기</button></div></div>
      ${!s.vip ? `<button type="button" class="act vip" data-act="vip"><span><b>황금열쇠 VIP방</b><small>"무조건 오르는 종목만 드립니다." 가입비 100만 원</small></span><em>가입</em></button>` : s.vip.on ? '<button type="button" class="act vip" data-act="unvip"><span><b>황금열쇠 VIP방</b><small>가입해 있어요. 연락이 오면 찌라시에 뜹니다</small></span><em>나가기</em></button>' : ''}
      <div class="graph"><small>내 돈 ${s.hist.length > 2 ? '' : '(며칠 지나면 그려집니다)'}</small>${netSvg(s.hist, 320, 80)}</div>
      <div class="set">${SET()}</div>`;
  }
  // 넓은 화면 오른쪽 칸: 소식이 아직 안 열렸으면 내 주식을 보여 준다
  const seen = (p) => (WIDE.matches && p === 'market' ? (has('news') ? 'feed' : 'mine') : p);
  function go(p) {
    pane = p; if (p === 'feed') { unread = 0; } if (!WIDE.matches) backStock();
    for (const k of ['market', 'mine', 'feed', 'life']) $('p-' + k).hidden = WIDE.matches ? !(k === 'market' || k === seen(p)) : k !== p; nav(); side();
    if (p === 'market') rows();
  }
  function side() { const p = seen(pane); if (p === 'mine') mine(); else if (p === 'feed') feed(); else if (p === 'life') life(); }
  function nav() { const N = { market: '시장', mine: '내 주식', feed: '소식', life: '생활' }, p = seen(pane); $('nav').querySelectorAll('button').forEach((b) => { const k = b.dataset.p; b.innerHTML = `${I[k]}<span>${N[k]}</span>${k === 'feed' && unread ? `<u>${Math.min(99, unread)}</u>` : ''}`; b.className = k === p ? 'on' : ''; }); }

  /* ---------- 주문 ---------- */
  // 누르면 바로 사고판다. 시간이 멈춰 있는 동안에는 되돌릴 수 있다
  function ready() { if (travel && travel.rest) { toast('쉬는 동안에는 사고팔 수 없어요'); return false; } if (turn()) halt(true); else if (!run && G.s.t > 0) { toast('고수는 멈춘 동안 주문할 수 없어요'); return false; } return true; }
  const keep = () => { snap = turn() ? JSON.stringify(G.s) : null; };
  function order(dir, id = cur, one) {
    if (!ready()) return; const why = G.blocked(id) || (dir < 0 ? G.canShort(id) : ''); if (why) { sfx.alert(); return toast(why); }
    if (G.s.cash < 10000) return toast('현금이 없어요. 가진 것을 팔거나 월급날을 기다리세요');
    const lv = one || world.by[id].fake || !G.L.levs.includes(lev) ? 1 : lev, amt = G.s.cash * part; keep(); const r = G.open(id, amt, lv, dir); if (r.err) { sfx.alert(); return toast(r.err); }
    sfx.buy(); if (navigator.vibrate) navigator.vibrate(12); done(`${G.name(id)} ${money(amt)} ${dir > 0 ? '샀어요' : '공매도했어요'}`); if (lesson() < 2) { G.s.ez.c = 2; coach(); }
  }
  function sell(f, id = cur) { if (!ready()) return; const n = G.name(id); keep(); const sd = G.s.pos[id]?.d; const r = G.close(id, f); if (r.err) return toast(r.err); if (lesson() === 2 && !G.s.pos[id]) { G.s.ez.c = 0; coach(); } if (turn()) pop(r.pnl); if (turn()) done(`${n} ${f < 1 ? '절반 ' : ''}${sd < 0 ? '갚았어요' : '팔았어요'} ${r.pnl >= 0 ? '+' : '−'}${money(Math.abs(r.pnl))} (${pct(r.roi)})`, r.pnl); else refresh(); }
  function refresh() { stock(true); questTick(); const y = $('rows').scrollTop; rows(); $('rows').scrollTop = y; side(); hud(true); draw(); }
  function done(t, pnl) { refresh(); const e = document.createElement('div'); e.className = 'toast did ' + (pnl > 0 ? 'good' : pnl < 0 ? 'bad' : ''); e.innerHTML = `<span>${esc(t)}</span>${snap ? '<button type="button" data-act="undo">되돌리기</button>' : ''}`; document.querySelectorAll('.did').forEach((x) => x.remove()); add(e, 5000); }
  function guard() { const P = G.s.pos[cur], o = (k, v, t) => `<button type="button" data-g="${k}:${v}" class="${P[k] === v ? 'on' : ''}">${t}</button>`; sheet(`<h2>자동으로 팔기</h2><p class="sub">정한 값에 닿으면 알아서 정리합니다. 밤사이 크게 뛰면 더 나쁜 값에 팔릴 수 있어요.</p><div class="gd"><b>손해가 이만큼 나면</b><div>${o('sl', 0, '끔')}${o('sl', 0.05, '−5%')}${o('sl', 0.1, '−10%')}${o('sl', 0.2, '−20%')}</div><b>이만큼 벌면</b><div>${o('tp', 0, '끔')}${o('tp', 0.1, '+10%')}${o('tp', 0.3, '+30%')}${o('tp', 1, '+100%')}</div></div><button type="button" class="big" data-close>됐어요</button>`); }

  /* ---------- 알림 ---------- */
  function toast(t) { document.querySelectorAll('.toast:not(.did)').forEach((x) => x.remove()); const e = document.createElement('div'); e.className = 'toast'; e.textContent = t; add(e, 2600); }
  function add(e, ms) { const b = $('push'); place(); b.prepend(e); while (b.children.length > 2) b.lastChild.remove(); setTimeout(() => { e.classList.add('out'); setTimeout(() => e.remove(), 260); }, ms); }
  function place() { const h = $('hud').getBoundingClientRect(); const a = !turn() || lesson() < 2 || (cur && innerHeight > innerWidth) ? $(cur ? 'st-act' : 'nav') : $('next'); document.documentElement.style.setProperty('--hh', Math.round(h.bottom) + 'px'); document.documentElement.style.setProperty('--pb', Math.max(0, Math.round(innerHeight - a.getBoundingClientRect().top)) + 8 + 'px'); }
  function push(who, text, id, cls = '') { const e = document.createElement('button'); e.type = 'button'; e.className = 'pushc ' + cls; e.innerHTML = `<b>${esc(who)}</b><span>${esc(text)}</span>`; if (id) e.dataset.s = id; add(e, skip ? 1600 : 4200); }
  let bandT; function band(tag, text, tn) { const b = $('band'); b.hidden = false; b.className = 'band ' + (tn > 0 ? 'good' : tn < 0 ? 'bad' : ''); b.children[0].textContent = tag; b.children[1].textContent = text; b.style.animation = 'none'; void b.offsetWidth; b.style.animation = ''; clearTimeout(bandT); bandT = setTimeout(() => { b.hidden = true; }, 2900); }
  const face = (k) => `<div class="face" style="background-image:url(./assets/char-${k}.webp)"></div>`;

  function on(k, x) {
    if (!G && k !== 'x') return;
    if (k === 'day') { if (!has('life')) G.s.mental = 100; }
    else if (k === 'news') { const mineN = x.ids.some((i) => G.s.pos[i]); if (digest) digest.news.push({ h: x.h, tone: x.tone, big: x.big, mine: mineN }); else ticker(); if ((x.big || mineN) && !(pane === 'feed' && !cur)) unread++; if (x.big && x.k === 'real') { if (!turn()) band('속보', x.h, x.tone); if (!travel || travel.n < 2) sfx.cutin(x.tone < 0); } else if (!turn() && (mineN || x.k === 'room')) push(x.k === 'room' ? '소문' : '내 종목 소식', x.h, x.ids[0], x.tone < 0 ? 'bad' : 'good'); if (x.k === 'real' && (x.big || mineN)) stopSkip(); nav(); if (pane === 'feed' || WIDE.matches) side(); if (cur && stTab === 'news') stFeed(); }
    else if (k === 'rumor') { unread++; if (digest) digest.rumors.push(Talk.rumorText(x)); else { sfx.ping(); push(x.src === 'vip' ? '황금열쇠 VIP방' : G.s.src[x.src].n, Talk.rumorText(x), x.id, 'rumor'); stopSkip(); } nav(); if ((pane === 'feed' || WIDE.matches) && feedTab === 'rumor') side(); }
    else if (k === 'closed') { const w = x.pnl >= 0; if (x.why === '강제 청산') { sfx.crash(); stopSkip(); if (navigator.vibrate) navigator.vibrate([60, 40, 120]); sheet(`${face('bear')}<h2>강제 청산</h2><p class="sub">${esc(x.n)}${x.d < 0 ? ' 공매도가' : ' 값이'} 버틸 수 있는 선을 넘었어요. 증권사가 알아서 정리했습니다.</p><div class="amt"><strong class="dn">−${money(Math.abs(x.pnl))}</strong><small>${pct(x.roi)}</small></div><button type="button" class="big" data-close>받아들이기</button>`); } else if (x.why === '상장폐지') { sfx.over(); stopSkip(); sheet(`${face('bear')}<h2>상장폐지</h2><p class="sub">${esc(x.n)}, 이제 사고팔 수 없습니다.</p><div class="amt"><strong class="${tone(x.pnl)}">${w ? '+' : '−'}${money(Math.abs(x.pnl))}</strong><small>${pct(x.roi)}</small></div><button type="button" class="big" data-close>알겠어요</button>`); } else if (x.why !== '뇌동매매') { w ? sfx.sell() : sfx.lose(); if (!turn() || x.why) push(x.why || (x.d > 0 ? '팔았어요' : '갚았어요'), `${x.n} ${w ? '+' : '−'}${money(Math.abs(x.pnl))} (${pct(x.roi)})`, null, w ? 'good' : 'bad'); if (x.roi > 1 && x.pnl > 3e6) { stopSkip(); setTimeout(() => { if (!open()) sheet(`${face('bull')}<h2>${x.roi >= 4 ? Math.round(x.roi + 1) + '배로 불렸어요' : '두 배 넘게 벌었어요'}</h2><p class="sub">${esc(x.n)}</p><div class="amt"><strong class="up">+${money(x.pnl)}</strong><small>${pct(x.roi)}</small></div><button type="button" class="big" data-close>계속하기</button>`); }, 350); } } if (cur === x.id) stock(true); room(); }
    else if (k === 'salary') { if (digest) digest.pay = (digest.pay || 0) + x; else { sfx.coin(); push('월급날', `저축 +${money(x)}`, null, 'good'); } }
    else if (k === 'breaker') { sfx.cutin(true); if (turn()) { G.halt = 0; halt(true); if (!open()) band('거래 중단', `코스피 ${pct(x)}, 서킷브레이커 발동`, -1); return; } stopSkip(); $('app').classList.add('halted'); band('거래 중단', `코스피 ${pct(x)}, 서킷브레이커 발동`, -1); actKey = ''; }
    else if (k === 'resume') { $('app').classList.remove('halted'); actKey = ''; toast('거래가 다시 열렸어요'); }
    else if (k === 'panic') { sfx.over(); stopSkip(); sheet(`${face('bear')}<h2>멘탈이 나갔습니다</h2><p class="sub">${x.n ? `정신을 차려 보니 <b>${esc(x.n)}</b>을(를) 전부 정리한 뒤였어요.` : '며칠 동안 아무것도 손에 잡히지 않았어요.'} 손해가 크게 나는 날이 이어지면 멘탈이 깎입니다. 생활에서 쉬어 가세요.</p><button type="button" class="big" data-close>심호흡하기</button>`); }
    else if (k === 'open') { dayN++; if (!travel && (cat !== '전체' || dayN % 2 === 0)) { const y = $('rows').scrollTop; rows(); $('rows').scrollTop = y; } if (cur) { $('st-name').textContent = G.name(cur); if (stTab === 'talk' && !travel) stFeed(); } if (!travel && !(pane === 'feed' && $('feed').scrollTop > 40) && pane !== 'life') side(); room(); if (resting > 0 && --resting === 0) { speed = restSpeed; run = false; buttons(); toast('푹 쉬었습니다'); } if (skip > 0 && --skip === 0) buttons(); if (G.s.mode === 'career' && dayN % 5 === 0) save(); }
    else if (k === 'year') yearEnd(x);
    else if (k === 'over') over(x);
  }
  let dayN = 0, resting = 0, restSpeed = 1;
  function stopSkip() { if (skip) { skip = 0; buttons(); } halt(false); }

  /* ---------- 날짜 넘기기 (초보, 보통) ---------- */
  const REST_AT = 0.6; // 그날 소식이 거의 나오고 장이 끝나기 전에 멈춰 선다
  function pass(n, per, rest, calm) {
    if (trip && trip.end) tripClose(); if (!G || G.over || G.waiting || travel || open() || (n && lesson() < 2)) return; if (n && !calm && unlock()) return; snap = null; period = null; document.querySelectorAll('.did').forEach((x) => x.remove()); $('band').hidden = true;
    const near = {}; for (const i in G.s.pos) if (G.risk(G.s.pos[i]) < 0.06) near[i] = 1; travel = { g: Math.min(G.s.g + n, G.end + 1), n, per, rest, calm, near, from: G.net(), g0: G.s.g }; digest = { news: [], rumors: [], pay: 0 }; run = true; buttons(); tripOpen(n, rest);
  }
  // force: 꼭 멈춰야 할 때. 아니면 여러 날을 넘기는 중에만 멈춘다
  function halt(force) { if (!travel || travel.arriving || (!force && (travel.n < 2 || travel.rest || travel.calm || !has('news')))) return; arrive(); }
  function arrive() {
    const r = travel && travel.rest, k5 = travel && travel.n >= 5, stop = travel && travel.stop; if (trip) { trip.k = G ? G.s.g - trip.g : 0; trip.pay = digest?.pay || 0; } if (travel) { travel.arriving = true; const k = G ? G.s.g - travel.g0 : 0; if (k > 1 && travel.from > 0) period = { t: travel.n === 5 && k >= 5 ? (r ? '쉬는 동안' : '일주일') : k >= 21 ? '한 달' : k + '일 동안', d: G.net() - travel.from - (digest?.pay || 0), n: travel.from }; } run = false; travel = null; buttons(); if (!G) return; hud(true); if (digest) { digestLine(); digest = null; } const y = $('rows').scrollTop; rows(); $('rows').scrollTop = y; if (cur) { stock(true); draw(); } if (pane !== 'life' || !G.over) side(); nav(); if (r) toast('푹 쉬었습니다'); save(); if (k5 && lesson() === 2 && !open()) firstResult(); else if (stop && !open()) crossSheet(stop); else if (G.s.cxp && !open()) { tripClose(); crossResult(); } else { const note = rankNote(), ms = tripEnd(note) || 500; if (note && ms === 500) toast(note); if (!open()) questTick(); setTimeout(() => { if (G && !travel) unlock(); }, ms); }
  }
  function travelTick(dt) {
    let ms = dt * BAL.dayMs / travel.per; const step = BAL.dayMs * 0.05;
    while (ms > 0 && run && travel && !G.over && !G.waiting) {
      G.tick(Math.min(ms, step)); ms -= step; if (!G || !travel) return;
      if (!travel.rest) for (const i in G.s.pos) if (!travel.near[i] && G.risk(G.s.pos[i]) < 0.06) { travel.near[i] = 1; sfx.heart(); arrive(); return toast(`${G.name(i)}, 강제 청산이 코앞이에요`); }
      if (G.s.t >= REST_AT) { const c = crossAt(); if (c) { travel.stop = c; return arrive(); } }
      if (G.s.g > travel.g || (G.s.g === travel.g && G.s.t >= REST_AT)) return arrive();
    }
  }
  function save() { if (!G || G.over || G.waiting || cross) return; store.set(G.s.mode === 'career' ? 'save' : 'saveY', JSON.stringify({ ...JSON.parse(G.save()), date: G.date, netv: G.net() })); }

  /* ---------- 결산 ---------- */
  function yearEnd(y) {
    const r = G.s.years[y], gain = r.to - r.from - r.put, ro = r.from > 0 ? gain / (r.from + r.put / 2) : 0; run = false; sheetPause = false; buttons(); (ro > r.kospi ? sfx.levelUp : sfx.ach)(); const nm = ([i, v]) => `<li><span>${esc(G.name(i))}</span><b class="${tone(v)}">${pct(v, 0)}</b></li>`;
    sheet(`<h2>${y}년 결산</h2><div class="vs"><div><small>나</small><b class="${tone(ro)}">${pct(ro)}</b></div><div><small>코스피</small><b class="${tone(r.kospi)}">${pct(r.kospi)}</b></div></div><p class="sub center">${ro > r.kospi ? '시장을 이겼어요.' : ro > 0 ? '벌긴 했지만 시장보다는 못했어요.' : '아쉬운 한 해였어요.'} 지금 ${money(r.to)}</p>${rankLine()}<h3>올해 가장 많이 오른 것</h3><ul class="rank">${r.best.up.map(nm).join('')}</ul><h3>가장 많이 떨어진 것</h3><ul class="rank">${r.best.down.map(nm).join('')}</ul><button type="button" class="big" data-act="next">${y + 1}년으로</button><button type="button" class="ghost" data-act="quit2">저장하고 나가기</button><aside class="ad end-ad" data-ad hidden aria-label="광고"></aside>`, true); window.showAds?.();
  }
  function rankLine() { const T = Play.table(G, BAL.start); if (!T) return ''; return `<h3>다섯 명 중 ${T.findIndex((x) => x.k === 'me') + 1}등</h3><ul class="cmp">${T.map((x) => `<li class="${x.k === 'me' ? 'me' : ''}"><span>${x.n}${x.w ? ` (${x.w})` : ''}</span><b>${money(x.v)}</b></li>`).join('')}</ul>`; }
  async function nextYear(stay) { const y = +G.date.slice(0, 4) + 1; wait(`${y}년으로 가는 중`); try { await world.year(y); } catch { return sheet('<h2>다음 해 시세를 못 가져왔어요</h2><p class="sub">인터넷 연결을 확인해 주세요.</p><button type="button" class="big" data-act="next">다시 하기</button>', true); } if (world.cal[y + 1]) world.year(y + 1).catch(() => {}); G.go(); save(); closeSheet(); if (stay) { hud(true); rows(); if (turn()) pass(0, 1100); else { run = true; buttons(); } } }
  function result() { const s = G.s, K = world.idx.kospi, k0 = K[Math.max(0, s.gStart - 1)] || K[s.gStart], ref = s.hist.map((_, i) => BAL.start * ((K[s.gStart + i - 1] || k0).c / k0.c)); return { n: G.net(), grade: G.grade(), ref, sam: G.ifHeld('005930'), btc: G.ifHeld('btc'), etf: G.ifHeld('069500') }; }
  const GRADE = { S: '전설의 개미', A: '여의도가 부르는 사람', B: '솜씨 좋은 개미', C: '잘 버틴 개미', D: '수업료를 낸 개미', E: '눈물의 개미', F: '빈손' };
  function over(why) {
    run = false; sheetPause = false; buttons(); const s = G.s, r = result(), key = s.mode === 'career' ? 'career' : 'y' + s.year0, b = store.get('best') || {}, nb = !b[key] || r.n > b[key].n; if (nb) { b[key] = { n: r.n, g: r.grade, l: s.level }; store.set('best', b); } store.del(s.mode === 'career' ? 'save' : 'saveY'); (r.grade <= 'C' || r.grade === 'S' ? sfx.levelUp : sfx.over)();
    const cmp = (t, v) => v ? `<li><span>${t}</span><b>${money(v)}</b><em class="${r.n > v ? 'ok' : 'no'}">${r.n > v ? '내가 이김' : '졌음'}</em></li>` : '';
    sheet(`<div class="cardimg" style="background-image:url(./assets/${why === 'broke' ? 'char-bear' : 'room-' + G.house()}.webp)"></div><div class="grade g-${r.grade}">${r.grade}</div><h2 class="center">${why === 'broke' ? '남은 돈이 없습니다' : GRADE[r.grade]}</h2><div class="amt"><strong>${money(r.n)}</strong><small>넣은 돈 ${money(s.put)} · ${pct(r.n / s.put - 1)}${nb && Object.keys(b).length ? ' · 최고 기록' : ''}</small></div>
      <div class="graph">${netSvg(s.hist, 320, 90, r.ref)}<small><i class="k1"></i>나 <i class="k2"></i>코스피</small></div>
      <h3>월급까지 그냥 묻어 뒀다면</h3><ul class="cmp">${cmp('삼성전자', r.sam)}${cmp('비트코인', r.btc)}${cmp('KODEX 200', r.etf)}</ul>
      <ul class="facts"><li><span>가장 잘한 거래</span><b>${s.st.best && s.st.best.pnl > 0 ? `${esc(s.st.best.n)} +${money(s.st.best.pnl)}` : '없음'}</b></li><li><span>가장 아픈 거래</span><b>${s.st.worst && s.st.worst.pnl < 0 ? `${esc(s.st.worst.n)} −${money(-s.st.worst.pnl)}` : '없음'}</b></li><li><span>거래 / 이긴 비율</span><b>${s.st.trades}번 / ${s.st.sold ? Math.round(s.st.win / s.st.sold * 100) : 0}%</b></li><li><span>강제 청산 / 홧김에 팔기</span><b>${s.st.liq}번 / ${s.st.panic}번</b></li>${s.cxs ? `<li><span>갈림길</span><b>${s.cxs.n}번 중 ${s.cxs.ok}번 잘 고름</b></li>` : ''}</ul>
      <button type="button" class="big" data-act="card">성적표 그림 저장</button><button type="button" class="big big--3" data-act="again">처음 화면으로</button><aside class="ad end-ad" data-ad hidden aria-label="광고"></aside>`, true);
    window.showAds?.();
  }
  async function card() {
    const s = G.s, r = result(), c = document.createElement('canvas'), W = c.width = 1080, H = c.height = 1350, x = c.getContext('2d'), F = (w, z, f = '"Pretendard Variable", Pretendard, sans-serif') => { x.font = `${w} ${z}px ${f}`; }; const im = new Image(); im.src = `./assets/room-${G.house()}.webp`; await im.decode().catch(() => {});
    x.fillStyle = '#0d1019'; x.fillRect(0, 0, W, H); const iw = 760 * im.width / im.height || 0; if (iw) x.drawImage(im, (W - iw) / 2, 0, iw, 760); const gr = x.createLinearGradient(0, 180, 0, 780); gr.addColorStop(0, 'rgba(13,16,25,.25)'); gr.addColorStop(1, '#0d1019'); x.fillStyle = gr; x.fillRect(0, 0, W, 780);
    x.fillStyle = '#ffc857'; F(400, 58, '"Black Han Sans", sans-serif'); x.fillText('영끌 투자 생존기', 72, 122); x.fillStyle = '#fff'; F(600, 34); x.fillText(`${s.mode === 'career' ? '2016 ~ 2026 완주' : s.year0 + '년 한 해'} · ${G.L.name}`, 72, 176);
    F(400, 300, '"Black Han Sans", sans-serif'); x.fillStyle = '#fff'; x.fillText(r.grade, 66, 500); F(800, 54); x.fillText(G.over === 'broke' ? '빈손' : GRADE[r.grade], 72, 590); F(800, 92); x.fillText(money(r.n), 72, 706); const q = r.n / s.put - 1; F(700, 40); x.fillStyle = q >= 0 ? '#ff5d66' : '#5b9dff'; x.fillText(`넣은 돈 ${money(s.put)} → ${pct(q)}`, 72, 768);
    const gx = 72, gy = 830, gw = W - 144, gh = 250, all = s.hist.concat(r.ref), lg = Math.max(...all) / Math.max(1, Math.min(...all)) > 12, f = (v) => lg ? Math.log(Math.max(1e5, v)) : v, mn = Math.min(...all.map(f)), mx = Math.max(...all.map(f)); const ln = (a, col, w) => { x.beginPath(); a.forEach((v, i) => { const X = gx + i / (a.length - 1) * gw, Y = gy + gh - (f(v) - mn) / (mx - mn || 1) * gh; i ? x.lineTo(X, Y) : x.moveTo(X, Y); }); x.strokeStyle = col; x.lineWidth = w; x.lineJoin = 'round'; x.stroke(); }; ln(r.ref, '#6c7690', 4); ln(s.hist, '#ffc857', 7); F(600, 28); x.fillStyle = '#ffc857'; x.fillText('나', gx, gy + gh + 48); x.fillStyle = '#9aa3b8'; x.fillText('코스피', gx + 60, gy + gh + 48);
    F(600, 32); x.fillStyle = '#c9cfdf'; x.fillText('가장 잘한 거래', 72, 1206); x.fillText('강제 청산', 72, 1260); x.fillStyle = '#fff'; x.textAlign = 'right'; F(700, 34); x.fillText(s.st.best && s.st.best.pnl > 0 ? `${s.st.best.n} +${money(s.st.best.pnl)}` : '없음', W - 72, 1206); x.fillText(`${s.st.liq}번`, W - 72, 1260); x.textAlign = 'left'; F(600, 28); x.fillStyle = '#8b93a9'; x.fillText('invest.jsbean.art', 72, 1314);
    c.toBlob(async (b) => { const file = new File([b], 'invest-result.png', { type: 'image/png' }); if (navigator.canShare && navigator.canShare({ files: [file] }) && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } } const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }, 'image/png');
  }
  function home() { run = false; travel = null; digest = null; snap = null; G = null; tripClose(); cross = null; $('coach').hidden = true; ezClass(); document.body.classList.remove('turn'); room.h = undefined; $('app').hidden = true; $('title').hidden = false; document.body.classList.remove('playing', 'in-stock'); $('edge').className = 'edge'; $('push').replaceChildren(); $('band').hidden = true; tense = false; closeSheet(); A.stopBGM(); title(); $('title').scrollTop = 0; if (history.state?.inv) history.back(); }

  /* ---------- 시간 ---------- */
  // 가진 것이 청산되기 직전이거나 시장이 무너지는 날에는 시간이 느리게 간다
  let tense = false;
  function slow() {
    if (resting || !G) return 1; let r = 9; for (const i in G.s.pos) r = Math.min(r, G.risk(G.s.pos[i])); const k = world.index('kospi', G.s.g, Math.min(1, G.s.t)); const on = r < 0.06 || (Object.keys(G.s.pos).length > 0 && k && k.r < -0.04);
    if (on !== tense) { tense = on; $('b-speed').classList.toggle('slow', on); $('b-speed').textContent = on ? '느리게' : speed + '배'; if (on) { stopSkip(); sfx.heart(); } } return on ? 0.45 : 1;
  }
  let last = 0, tH = 0, tR = 0, tF = 0, tC = 0;
  function loop(t) {
    requestAnimationFrame(loop); let dt = Math.min(100, t - last); last = t; if (!G || $('app').hidden) return;
    if (run && travel) { travelTick(dt); if (!G) return; }
    else if (run && !turn() && !G.over && !G.waiting) { const sl = slow(); let ms = dt * (resting || skip ? 16 : sl < 1 ? sl : speed); while (ms > 0 && run && G && !G.over && !G.waiting) { G.tick(Math.min(ms, 120)); ms -= 120; } if (!G) return; }
    if (t - tH > 90) { tH = t; hud(); if (trip && travel) tripTick(); } if (t - tR > 260) { tR = t; rowTick(); if (cur) stock(); if (pane === 'mine' && (!cur || WIDE.matches)) { const y = $('p-mine').scrollTop; mine(); $('p-mine').scrollTop = y; } }
    if (t - tC > (run ? 45 : 250)) { tC = t; draw(); } if (run && !travel && !skip && t - tF > 1300) { tF = t; if (cur && stTab === 'talk' && $('st-feed').scrollTop < 30 && $('st-body').scrollTop < 30) stFeed(); }
  }

  /* ---------- 누르기 ---------- */
  const ACT = {
    open() { closeSheet(); sfx.bell(); if (turn()) pass(0, lesson() < 9 ? 1100 : 1400); else { run = true; buttons(); } }, buy: () => order(1), short: () => order(-1), guard,
    ezskip() { openAll(); ACT.open(); }, ezall: () => openAll(), ezgo() { closeSheet(); go('market'); }, ezkeep() { closeSheet(); graduate(); }, howto,
    ezsell() { const id = Object.keys(G.s.pos)[0]; closeSheet(); if (id) G.close(id, 1); snap = null; refresh(); graduate(); },
    rank: rankSheet, cxsell: () => crossGo('sell'), cxstay: () => crossGo('stay'), cxbuy: () => crossGo('buy'),
    go1: () => pass(1, 1100), go5: () => pass(5, 420), go21: () => pass(21, 230), halt() { if (travel && !travel.rest) arrive(); },
    lev() { const L = G.L.levs; lev = L[(L.indexOf(lev) + 1) % L.length]; stock(true); }, all() { if (!ready()) return; keep(); let sum = 0, n = 0; for (const id of Object.keys(G.s.pos)) { const r = G.close(id, 1); if (r.ok) { sum += r.pnl; n++; } } if (n) done(`${n}종목 정리 ${sum >= 0 ? '+' : '−'}${money(Math.abs(sum))}`, sum); },
    undo() { if (!snap || travel) return; G.s = JSON.parse(snap); snap = null; coach(); document.querySelectorAll('.did').forEach((x) => x.remove()); closeSheet(); sfx.tap(); refresh(); room(); toast('되돌렸어요'); }, next: () => nextYear(true), again: home, card,
    paper() { if (!G.s.papers) return toast('올해 신문은 다 봤어요. 해가 바뀌면 다시 생깁니다'); const p = G.readPaper(); if (!p) return; snap = null; document.querySelectorAll('.did').forEach((x) => x.remove()); sfx.skill(); sheet(`<div class="paper"><h2>내일 신문</h2><p>${day(p.d)}에 몰래 본 앞날</p>${p.ev.length ? p.ev.map((e) => `<div class="pe"><b>${day(e.d)}</b><span>${esc(e.h)}</span></div>`).join('') : '<div class="pe"><span>보름 안에는 큰 소식이 없습니다.</span></div>'}<h3>열흘 뒤 값</h3><ul>${[...p.mine.map((m) => [...m, 1]), ...[...p.up, ...p.down].filter((m) => !p.mine.some((q) => q[0] === m[0]))].map(([i, v, my]) => `<li><span>${my ? '내 ' : ''}${esc(G.name(i))}</span><b class="${v > 0 ? 'u' : 'd'}">${pct(v, 0)}</b></li>`).join('')}</ul></div><button type="button" class="big" data-close>접어 두기</button>`); life(); },
    rest() { if (turn()) { if (travel || !G.rest()) return; life(); pass(5, 420, true); return; } if (!G.rest()) return; resting = 5; restSpeed = speed; run = true; skip = 0; buttons(); life(); toast('일주일 쉬러 갑니다'); },
    borrow() { const m = G.loanRoom(); sheet(`<h2>얼마를 빌릴까요?</h2><p class="sub">1년 이자 ${Math.round(BAL.loanRate * 100)}%. 갚을 때까지 날마다 조금씩 늘어납니다.</p><div class="q3">${[0.25, 0.5, 1].map((f) => `<button type="button" data-loan="${m * f}">${money(m * f)}</button>`).join('')}</div><button type="button" class="ghost" data-close>취소</button>`); },
    repay() { snap = null; const x = G.repay(Infinity); sfx.coin(); toast(`${money(x)} 갚았어요`); life(); hud(true); },
    vip() { sheet('<h2>황금열쇠 VIP방</h2><p class="sub">"저희 회원님들은 이미 부자입니다. 가입비 100만 원은 이틀이면 버십니다. 오늘까지만 받습니다."</p><button type="button" class="big big--3" data-act="vip2">100만 원 내고 가입</button><button type="button" class="big" data-close>안 할래요</button>'); },
    vip2() { snap = null; closeSheet(); if (G.joinVip()) { sfx.coin(); toast('가입했어요. 곧 연락이 옵니다'); } else toast('현금이 모자라요'); life(); hud(true); }, unvip() { G.leaveVip(); toast('나왔어요. 가입비는 돌려주지 않는답니다'); life(); },
    sfx() { A.toggleSFX(); side(); }, bgm() { A.toggleBGM(); side(); }, quit() { save(); home(); }, contY() { const s = store.get('saveY'); if (!s) return; level = s.level; start('year', 0, s); },
    leave() { sheet('<h2>첫 화면으로 나갈까요?</h2><p class="sub">지금까지 한 것은 저장돼요. 언제든 이어서 할 수 있어요.</p><button type="button" class="big" data-close>계속하기</button><button type="button" class="ghost" data-act="quit">저장하고 나가기</button>'); },
    fav() { const i = fav.indexOf(cur); if (i < 0) fav.push(cur); else fav.splice(i, 1); store.set('fav', fav); star(); sfx.tap(); rows(); },
    async quit2() { await nextYear(false); home(); }
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) { if (e.target === $('veil') && !sheetLock && !$('sheet').querySelector('.wait,[data-act=open]')) closeSheet(); return; } const d = b.dataset;
    if (d.close !== undefined) closeSheet(); else if (d.act) { if (!b.disabled) ACT[d.act](b); } else if (d.year) { start('year', +d.year); } else if (d.l) { level = d.l; store.set('level', level); closeSheet(); title(); }
    else if (d.s && G) { if (open()) closeSheet(); sfx.tap(); openStock(d.s); if (b.classList.contains('pushc')) b.remove(); } else if (b.id === 'b-find') { const f = $('findbox'); f.hidden = !f.hidden; if (f.hidden) { find = $('find').value = ''; } cats(); rows(); if (!f.hidden) $('find').focus(); }
    else if (d.c) { cat = d.c; find = $('find').value = ''; $('findbox').hidden = true; cats(); rows(); $('rows').scrollTop = 0; b.scrollIntoView?.({ inline: 'center', block: 'nearest' }); $('cats').querySelector('.on')?.scrollIntoView({ inline: 'center', block: 'nearest' }); }
    else if (d.p) { sfx.tap(); go(d.p); } else if (d.f) { feedTab = d.f; feed(); $('feed').scrollTop = 0; } else if (d.t) { stTab = d.t; $('st-seg').querySelectorAll('button').forEach((q) => q.classList.toggle('on', q === b)); stFeed(); $('st-feed').scrollTop = 0; } else if (d.n) { bars = +d.n; $('range').querySelectorAll('button').forEach((q) => q.classList.toggle('on', q === b)); draw(); }
    else if (d.part) { part = +d.part; store.set('part', part); sfx.tap(); stock(true); if (pane === 'feed') feed(); } else if (d.sell) sell(+d.sell); else if (d.q) { const [k, id] = d.q.split(':'); if (k === 's') sell(1, id); else order(k === 'b' ? 1 : -1, id, true); } else if (d.loan) { snap = null; const x = G.borrow(+d.loan); closeSheet(); sfx.coin(); toast(`${money(x)} 빌렸어요`); life(); hud(true); }
    else if (d.g) { const [k, v] = d.g.split(':'), P = G.s.pos[cur]; if (P) { G.guard(cur, k === 'sl' ? +v : P.sl, k === 'tp' ? +v : P.tp); guard(); stock(true); } }
  });
  document.addEventListener('input', (e) => { if (e.target.id === 'find') { find = e.target.value; rows(); $('rows').scrollTop = 0; } });
  const toggle = () => { if (!G || G.over || G.waiting || open() || resting) return; if (turn()) return travel ? ACT.halt() : pass(1, 1100); run = !run; if (!run) skip = 0; buttons(); save(); };
  $('b-play').onclick = toggle; $('b-speed').onclick = () => { speed = speed === 1 ? 2 : speed === 2 ? 5 : 1; skip = 0; buttons(); }; $('b-skip').onclick = () => { if (open() || resting) return; if (skip) skip = 0; else { skip = 15; run = true; } buttons(); };
  $('trip').onclick = () => { if (trip && trip.end) tripClose(); }; $('st-back').innerHTML = I.back; $('st-back').onclick = backStock; $('ticker').onclick = () => { feedTab = $('ticker').dataset.to || 'news'; go('feed'); };
  $('t-go').onclick = () => { if (store.get('save')) sheet('<h2>새로 시작할까요?</h2><p class="sub">하던 판은 지워집니다.</p><button type="button" class="big" id="t-new">새로 시작</button><button type="button" class="ghost" data-close>취소</button>'); else start('career', 2016); }; $('sheet').addEventListener('click', (e) => { if (e.target.id === 't-new') { store.del('save'); start('career', 2016); } }); $('t-cont').onclick = () => { const s = store.get('save'); level = s.level; start('career', 0, s); }; $('t-year').onclick = yearSheet; $('t-lv').onclick = levelSheet;
  addEventListener('keydown', (e) => { if (!G || /input/i.test(e.target.tagName)) return; if (e.code === 'Space' && !open()) { e.preventDefault(); toggle(); } else if (e.key === 'Escape') { if (open() && !sheetLock) closeSheet(); else if (!open()) backStock(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden && G) { if (travel) arrive(); save(); if (run) { run = false; skip = 0; buttons(); } A.stopBGM(); } else if (G && A.isBGMOn()) A.startBGM(); });
  WIDE.addEventListener('change', () => { if (!G) return; go(pane); if (WIDE.matches && !cur) openStock('005930'); }); addEventListener('resize', () => { if (G) draw(); });
  addEventListener('pagehide', save);
  const cv = $('chart'), at = (e) => { probe = e.clientX - cv.getBoundingClientRect().left; draw(); }, off = () => { if (probe !== null) { probe = null; draw(); } };
  cv.addEventListener('pointerdown', (e) => { if (!G) return; cv.setPointerCapture(e.pointerId); at(e); }); cv.addEventListener('pointermove', (e) => { if (G && (probe !== null || e.pointerType === 'mouse')) at(e); }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) cv.addEventListener(k, off);
  // 창을 아래로 쓸면 닫힌다
  let y0 = null; const sh = $('sheet');
  sh.addEventListener('touchstart', (e) => { y0 = sh.classList.contains('can') && sh.scrollTop <= 0 ? e.touches[0].clientY : null; }, { passive: true });
  sh.addEventListener('touchmove', (e) => { if (y0 === null) return; const d = e.touches[0].clientY - y0; if (d < -6) { y0 = null; sh.style.transform = ''; } else sh.style.transform = `translateY(${Math.max(0, d)}px)`; }, { passive: true });
  sh.addEventListener('touchend', (e) => { if (y0 === null) return; const d = e.changedTouches[0].clientY - y0; y0 = null; sh.style.transform = ''; if (d > 90) closeSheet(); });
  // 휴대폰의 뒤로 가기: 창 닫기, 종목에서 목록으로, 시장으로, 그다음에 나갈지 묻기
  const hold = () => { if (!history.state?.inv) history.pushState({ inv: 1 }, ''); };
  addEventListener('popstate', () => { if (!G) return; hold(); if (open()) { if (!sheetLock && $('sheet').querySelector('[data-close]')) closeSheet(); } else if (cur && !WIDE.matches) backStock(); else if (pane !== 'market') go('market'); else ACT.leave(); });
  window.__inv = { questTick, crossAt, get g() { return G; }, get world() { return world; }, set run(v) { if (!turn()) { run = v; buttons(); } }, pass, get travel() { return travel; }, get run() { return run; }, start, openStock };
  boot().then(() => { title(); requestAnimationFrame(loop); setTimeout(warm, 1200); const y = +new URLSearchParams(location.search).get('y'); if (YEARS[y]) { history.replaceState(null, '', location.pathname); start('year', y); } }).catch(() => { title(); $('t-err').hidden = false; });
  title();
})();
