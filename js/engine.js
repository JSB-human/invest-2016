/* 투자 생존기 엔진. 화면 없이도 돌아간다(tools/sim.mjs 에서 시험). 돈은 모두 원 단위. */
(function (root) {
  'use strict';

  // 균형 값은 여기서만 고친다
  const BAL = {
    start: 10000000,
    dayMs: 8000,                 // 1배속에서 하루가 지나는 시간
    fee: 0.0015,                 // 사고팔 때 수수료
    levRate: 0.08, shortRate: 0.05, loanRate: 0.07, // 1년 이자
    keep: 0.10,                  // 남은 돈이 전체 금액의 10% 아래로 내려가면 강제 청산
    mental: { loss: 1.1, maxLoss: 20, gain: 0.45, maxGain: 6, calm: 0.7, tense: 0.15, liq: 12, rest: 35, panic: 45 },
    restDays: 5, restCool: 20,
    loanMin: 10000000, loanShare: 0.5,
    vipFee: 1000000
  };
  const LEVELS = {
    easy:   { name: '초보', salary: 1000000, levs: [1, 2],       papers: 3, turn: true,  pauseTrade: true,  record: true,  autoStop: true },
    normal: { name: '보통', salary: 500000,  levs: [1, 2, 3],    papers: 0, turn: true,  pauseTrade: true,  record: true,  autoStop: false },
    hard:   { name: '고수', salary: 300000,  levs: [1, 2, 3, 5], papers: 0, turn: false, pauseTrade: false, record: false, autoStop: false }
  };
  const HOUSES = [
    { min: -Infinity, name: '신림동 고시원' },
    { min: 1e8, name: '오피스텔 원룸' },
    { min: 1e9, name: '한강뷰 아파트' },
    { min: 1e10, name: '여의도 펜트하우스' }
  ];
  // 공매도가 막혀 있던 때 (국내 주식)
  const SHORT_BAN = [['2020-03-16', '2021-05-02'], ['2023-11-06', '2025-03-30']];
  // 찌라시를 보내는 곳. 얼마나 맞는지는 판마다 섞는다.
  const SOURCES = ['여의도 찌라시방', '회사 동기 단톡방', '전업 10년 차 김선배', '증권사 다니는 사촌 형', '동네 주식 모임', '새벽 세 시 텔레그램'];
  const HIT = [0.82, 0.68, 0.58, 0.48, 0.38, 0.25];
  const FAKES = ['떡상바이오', '가즈아테크', '대박홀딩스', '한방리튬', '존버제약', '영차로보틱스'];

  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rng = (seed) => { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = (x) => x * x * (3 - 2 * x);

  /* ---------- 시세 창고 ---------- */
  class World {
    constructor(list, cal, load) {
      this.list = list; this.load = load; this.cal = cal;
      this.by = {}; for (const m of list) this.by[m.id] = m;
      this.off = {}; let n = 0; for (const y of Object.keys(cal)) { this.off[y] = n; n += cal[y]; } this.total = n;
      this.days = new Array(n); this.px = {}; this.idx = { kospi: [], kosdaq: [], nasdaq: [], fx: [] }; this.have = {};
      for (const m of list) this.px[m.id] = { c: [], o: [], h: [], l: [], z: {} };
    }
    async year(y) {
      if (this.have[y] || !this.cal[y]) return;
      const Y = await this.load(y); const f = this.off[y];
      Y.days.forEach((d, i) => { this.days[f + i] = `${y}-${d.slice(0, 2)}-${d.slice(2)}`; });
      for (const id in Y.p) {
        const [c, o, h, l, z] = Y.p[id], P = this.px[id]; if (!P) continue;
        for (let i = 0; i < c.length; i++) { if (!c[i]) continue; P.c[f + i] = c[i]; P.o[f + i] = c[i] * (1 + o[i] / 1000); P.h[f + i] = c[i] * (1 + h[i] / 1000); P.l[f + i] = c[i] * (1 + l[i] / 1000); }
        for (const i of z || []) P.z[f + i] = 1;
      }
      for (const k in Y.i) Y.i[k].forEach((v, i) => { this.idx[k][f + i] = { c: v[0], o: v[0] * (1 + v[1] / 1000), h: v[0] * (1 + v[2] / 1000), l: v[0] * (1 + v[3] / 1000) }; });
      this.have[y] = true;
    }
    first(y) { return this.off[y]; }
    last(y) { return this.off[y] + this.cal[y] - 1; }
    yearOf(g) { return +this.days[g].slice(0, 4); }
    listed(id, g) { return this.px[id] && this.px[id].c[g] > 0; }
    halted(id, g) { return !!this.px[id].z[g]; }
    prev(id, g) { const c = this.px[id].c; for (let i = g - 1; i >= 0 && i > g - 30; i--) if (c[i]) return c[i]; return this.px[id].o[g]; }
    bar(id, g) { const P = this.px[id]; return P.c[g] ? { o: P.o[g], h: P.h[g], l: P.l[g], c: P.c[g] } : null; }
    // 하루 안에서 시가 → 저가/고가 → 종가로 움직이는 값
    walk(key, b, g, t) {
      if (t <= 0) return { p: b.o, h: b.o, l: b.o };
      if (t >= 1) return { p: b.c, h: b.h, l: b.l };
      const r = rng(hash(key + g)); const lowFirst = (b.c >= b.o) !== (r() < 0.25);
      const t1 = 0.14 + r() * 0.26, t2 = t1 + 0.18 + r() * 0.3, a = lowFirst ? b.l : b.h, z = lowFirst ? b.h : b.l;
      const w = (b.h - b.l) * 0.09, ph = r() * 6.28, f1 = 17 + r() * 14, f2 = 41 + r() * 20;
      const seg = t < t1 ? [b.o, a, t / t1] : t < t2 ? [a, z, (t - t1) / (t2 - t1)] : [z, b.c, (t - t2) / (1 - t2)];
      const env = Math.sin(Math.PI * seg[2]);
      let p = seg[0] + (seg[1] - seg[0]) * smooth(seg[2]) + w * env * (Math.sin(f1 * t + ph) * 0.65 + Math.sin(f2 * t) * 0.35);
      p = clamp(p, b.l, b.h);
      const seen = [b.o, p]; if (t >= t1) seen.push(a); if (t >= t2) seen.push(z);
      return { p, h: Math.max(...seen), l: Math.min(...seen) };
    }
    live(id, g, t) { const b = this.bar(id, g); if (!b) return null; const w = this.walk(id, b, g, t); return { o: b.o, ...w }; }
    index(k, g, t) { const b = this.idx[k][g]; const w = this.walk('#' + k, b, g, t); const pv = (this.idx[k][g - 1] || { c: b.o }).c; return { p: w.p, r: w.p / pv - 1 }; }
  }

  /* ---------- 한 판 ---------- */
  class Game {
    constructor(world, events, opt, emit) {
      this.w = world; this.emit = emit || (() => {}); this.L = LEVELS[opt.level]; this.evAll = events;
      const g0 = world.first(opt.year), seed = opt.seed || (Math.random() * 1e9 | 0);
      const hit = HIT.slice(), r = rng(seed); for (let i = hit.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [hit[i], hit[j]] = [hit[j], hit[i]]; }
      this.s = {
        v: 3, mode: opt.mode, level: opt.level, year0: opt.year, seed, g: g0, gStart: g0, t: 0,
        cash: BAL.start, loan: 0, put: BAL.start, pos: {}, mental: 100, restAt: -99,
        hist: [BAL.start], peak: BAL.start, news: [], rumors: [], src: SOURCES.map((n, i) => ({ n, p: hit[i], ok: 0, no: 0 })),
        rumorAt: g0 + 3, papers: this.L.papers, paper: null, vip: null, fakes: [], fakeAt: g0 + 25 + (r() * 30 | 0),
        log: [], st: { trades: 0, win: 0, liq: 0, panic: 0, best: null, worst: null, shorts: 0, shortPnl: 0 }, years: {}, uid: 1
      };
      this.halt = 0; this.prep();
    }
    static restore(world, events, save, emit) {
      const G = Object.create(Game.prototype); G.w = world; G.emit = emit || (() => {}); G.evAll = events; G.s = save; G.L = LEVELS[save.level]; G.halt = 0;
      for (const f of save.fakes) G.makeFake(f); G.prep(true); return G;
    }
    get date() { return this.w.days[this.s.g]; }
    get end() { return this.s.mode === 'year' ? this.w.last(this.s.year0) : this.w.total - 1; }
    r() { const x = rng(this.s.seed + this.s.uid * 7919); this.s.uid++; return x(); }

    price(id) { const x = this.w.live(id, this.s.g, this.s.t); return x ? x.p : 0; }
    change(id) { const p = this.price(id); return p ? p / this.w.prev(id, this.s.g) - 1 : 0; }
    past(id, n) { const c = this.w.px[id].c, p = this.price(id); let q = c[Math.max(0, this.s.g - n)]; if (!q) for (let i = this.s.g - n; i <= this.s.g; i++) if (c[i]) { q = c[i]; break; } return q ? p / q - 1 : 0; }
    name(id) { const d = this.date, m = this.w.by[id]; for (const [i, until, n] of root.OLDNAMES || []) if (i === id && d < until) return n; if (id === 'lunc') return '루나'; return m ? m.name : id; }

    eq(p) { const q = this.price(p.id) || p.last || p.e; return p.m + p.d * (q - p.e) * p.q; }
    net() { let n = this.s.cash - this.s.loan; for (const id in this.s.pos) n += this.eq(this.s.pos[id]); return n; }
    house() { const n = this.net(); let k = 0; HOUSES.forEach((h, i) => { if (n >= h.min) k = i; }); return k; }
    liqPrice(p) { if (p.d > 0) return p.m >= p.e * p.q * 0.999 ? 0 : (p.q * p.e - p.m) / ((1 - BAL.keep) * p.q); return (p.m + p.q * p.e) / ((1 + BAL.keep) * p.q); }
    risk(p) { const l = this.liqPrice(p); if (!l) return Infinity; const q = this.price(p.id); return p.d > 0 ? q / l - 1 : l / q - 1; }

    canShort(id) {
      const m = this.w.by[id]; if (m.fake) return '이 종목은 공매도할 수 없어요';
      if (m.g === 'ETF') return '이 상품은 공매도 대신 인버스를 사세요';
      if (!m.usd && SHORT_BAN.some(([a, b]) => this.date >= a && this.date <= b)) return '지금은 국내 주식 공매도가 금지된 때예요';
      return '';
    }
    blocked(id) {
      if (this.halt > 0) return '거래가 잠시 멈췄어요';
      if (!this.w.listed(id, this.s.g)) return '아직 살 수 없는 종목이에요';
      if (this.w.halted(id, this.s.g)) return '거래정지 중인 종목이에요';
      return '';
    }
    open(id, amount, lev, dir) {
      const why = this.blocked(id) || (dir < 0 ? this.canShort(id) : ''); if (why) return { err: why };
      const S = this.s, old = S.pos[id]; if (old && old.d !== dir) return { err: '먼저 가진 것을 정리하세요' };
      if (this.w.by[id].fake && lev > 1) lev = 1;
      amount = Math.min(amount, S.cash / (1 + BAL.fee * lev)); if (!(amount >= 1000)) return { err: '현금이 모자라요' };
      const p = this.price(id), q = amount * lev / p, fee = amount * lev * BAL.fee;
      S.cash -= amount + fee;
      if (old) { old.e = (old.e * old.q + p * q) / (old.q + q); old.q += q; old.m += amount; old.in += amount; }
      else S.pos[id] = { id, d: dir, q, e: p, m: amount, in: amount, g: S.g, sl: this.L.autoStop && lev > 1 ? 0 : 0, tp: 0, hi: 0 };
      S.st.trades++; if (dir < 0) S.st.shorts++;
      this.mark(id, dir > 0 ? 'B' : 'S', p); this.emit('trade', { id, dir, lev, amount, p }); return { ok: true, p };
    }
    close(id, part = 1, why = '') {
      const S = this.s, P = S.pos[id]; if (!P) return { err: '가진 게 없어요' };
      if (!why && this.blocked(id)) return { err: this.blocked(id) };
      const p = this.price(id) || P.last || P.e, fee = p * P.q * part * BAL.fee, back = this.eq(P) * part - fee, pnl = back - P.in * part, roi = pnl / (P.in * part);
      S.cash += back; if (S.cash < 0) { S.loan -= S.cash; S.cash = 0; }
      const rec = { id, n: this.name(id), d: P.d, pnl, roi, date: this.date, why };
      if (part >= 0.999) delete S.pos[id]; else { P.q *= 1 - part; P.m *= 1 - part; P.in *= 1 - part; }
      S.log.unshift(rec); if (S.log.length > 60) S.log.pop();
      if (pnl > 0) S.st.win++; S.st.sold = (S.st.sold || 0) + 1; if (P.d < 0) S.st.shortPnl += pnl;
      if (!S.st.best || pnl > S.st.best.pnl) S.st.best = rec; if (!S.st.worst || pnl < S.st.worst.pnl) S.st.worst = rec;
      this.mark(id, 'X', p); this.emit('closed', rec); return { ok: true, pnl, roi };
    }
    mark(id, k, p) { (this.s.marks ||= []).push([id, this.s.g, k, p]); if (this.s.marks.length > 80) this.s.marks.shift(); }
    guard(id, sl, tp) { const P = this.s.pos[id]; if (P) { P.sl = sl; P.tp = tp; } }

    loanRoom() { return Math.max(0, Math.max(BAL.loanMin, this.net() * BAL.loanShare) - this.s.loan); }
    borrow(x) { x = Math.min(x, this.loanRoom()); if (x < 1000) return 0; this.s.loan += x; this.s.cash += x; return x; }
    repay(x) { x = Math.min(x, this.s.loan, this.s.cash); this.s.loan -= x; this.s.cash -= x; return x; }

    /* ----- 하루 준비: 오늘 나올 소식 ----- */
    prep(quiet) {
      const S = this.s, g = S.g, d = this.date, pv = this.w.days[g - 1] || '2000', q = [];
      for (const [dt, ids, tone, h] of this.evAll) if (dt > pv && dt <= d) q.push({ k: 'real', d: dt, ids: ids ? ids.split(' ').filter((i) => this.w.listed(i, g)) : [], tone, h, t: 0.05 + (hash(h) % 100) / 700, big: !ids });
      for (const m of this.w.list) if (!m.fake && this.w.px[m.id].c[g] && !this.w.px[m.id].c[g - 1] && g > 0) { let was = false; for (let i = g - 2; i > g - 9 && i >= 0; i--) if (this.w.px[m.id].c[i]) was = true; if (!was) q.push({ k: 'new', d, ids: [m.id], tone: 1, h: `새로 살 수 있는 종목: ${this.name(m.id)}`, t: 0.02 }); }
      const K = this.w.idx.kospi, a = K[g - 1], b = K[g]; const said = q.some((x) => x.big || /코스피/.test(x.h));
      if (a && b) {
        const r = b.c / a.c - 1; const top = Math.max(...K.slice(Math.max(0, g - 250), g).map((x) => x ? x.c : 0));
        if (Math.abs(r) >= 0.04 && !said) q.push({ k: 'data', d, ids: [], tone: r > 0 ? 1 : -1, h: `코스피 ${(r * 100).toFixed(1).replace('-', '')}% ${r > 0 ? '급등' : '급락'} 마감, ${Math.round(b.c).toLocaleString()}`, t: 0.93, big: true });
        const step = b.c >= 4000 ? 1000 : 500, lv = Math.floor(b.c / step) * step; if (b.c > top && a.c < lv && !said) q.push({ k: 'data', d, ids: [], tone: 1, h: `코스피, 처음으로 ${lv.toLocaleString()} 넘겨 마감`, t: 0.95, big: true });
      }
      const has = new Set(q.flatMap((x) => x.ids)), mv = [];
      for (const m of this.w.list) { if (m.fake || has.has(m.id) || !this.w.listed(m.id, g) || !this.w.listed(m.id, g - 1)) continue; const r = this.w.px[m.id].c[g] / this.w.prev(m.id, g) - 1; if (Math.abs(r) >= (m.g === '코인' ? 0.22 : /3배|레버리지/.test(m.name) ? 0.2 : 0.165)) mv.push([m, r]); }
      mv.sort((x, y) => Math.abs(y[1]) - Math.abs(x[1])).slice(0, 2).forEach(([m, r], i) => q.push({ k: 'data', d, ids: [m.id], tone: r > 0 ? 1 : -1, h: `${this.name(m.id)}, 하루 ${Math.abs(r * 100).toFixed(0)}% ${!m.usd && r > 0.294 ? '올라 상한가' : !m.usd && r < -0.294 ? '떨어져 하한가' : r > 0 ? '급등' : '급락'}`, t: 0.86 + i * 0.05 }));
      this.queue = q.filter((x) => !quiet || x.t > S.t).sort((x, y) => x.t - y.t); this.cb = false;
      if (!quiet) this.gossip();
    }
    gossip() {
      const S = this.s, g = S.g, w = this.w;
      for (const f of S.fakes) { const k = g - f.g; if (k === 1) this.queue.push({ k: 'room', ids: [f.id], tone: 1, h: `요즘 난리 난 종목: ${f.n}`, t: 0.3 }); if (k === f.up + 1 && !f.dead) this.queue.push({ k: 'room', ids: [f.id], tone: -1, h: `${f.n}, 공시 없이 하한가`, t: 0.4 }); if (k === f.len) { f.dead = 1; if (S.pos[f.id]) this.close(f.id, 1, '상장폐지'); this.queue.push({ k: 'room', ids: [f.id], tone: -1, h: `${f.n} 상장폐지. 대표는 연락이 끊겼습니다`, t: 0.01 }); } }
      if (g >= S.fakeAt && g < this.end - 25) { const n = FAKES[S.fakes.length % FAKES.length], f = { id: 'fake' + S.fakes.length, n, g, seed: S.seed + g, up: 7 + (this.r() * 6 | 0) }; S.fakes.push(f); this.makeFake(f); S.fakeAt = g + 90 + (this.r() * 90 | 0); if (S.vip && S.vip.on) this.rumor(f.id, 1, 'vip', 0.12); }
      if (S.vip && S.vip.on && S.vip.left > 0 && g >= S.vip.next) { const c = this.pick(true); if (c) { this.rumor(c.id, c.dir, 'vip', 0.2); S.vip.left--; S.vip.next = g + 8; } }
      if (g < S.rumorAt || g > this.end - 6) return; S.rumorAt = g + 3 + (this.r() * 4 | 0);
      const i = this.r() * S.src.length | 0, c = this.pick(this.r() < S.src[i].p); if (c) this.rumor(c.id, c.dir, i, 0.15 + this.r() * 0.6);
      // 오래된 소식 정리
      if (S.news.length > 160) S.news.length = 160; if (S.rumors.length > 60) S.rumors.length = 60;
    }
    // 앞으로 열흘 사이 크게 움직일 종목을 골라, 맞는(true) 또는 틀린(false) 방향을 말한다
    pick(right) {
      const g = this.s.g, L = []; for (const m of this.w.list) { if (m.fake || m.g === 'ETF' || !this.w.listed(m.id, g - 1) || !this.w.listed(m.id, g + 10) || this.w.halted(m.id, g) || this.w.halted(m.id, g + 10) || this.s.rumors.slice(0, 6).some((x) => x.id === m.id)) continue; const r = this.w.px[m.id].c[g + 10] / this.w.px[m.id].c[g - 1] - 1; if (Math.abs(r) > 0.07) L.push([m.id, r]); }
      if (!L.length) return null; const [id, r] = L[this.r() * L.length | 0]; return { id, dir: (r > 0) === right ? 1 : -1 };
    }
    rumor(id, dir, src, t) { this.queue.push({ k: 'rumor', id, dir, src, t, ids: [id] }); this.queue.sort((a, b) => a.t - b.t); }
    makeFake(f) {
      const r = rng(f.seed), P = { c: [], o: [], h: [], l: [], z: {} }; let p = 900 + r() * 1800; f.len = f.up + 9;
      for (let i = -25; i <= f.len; i++) { const g = f.g + i; if (g < 0) continue; const k = i <= 0 ? (r() - 0.5) * 0.03 : i <= f.up ? 0.07 + r() * 0.2 : i <= f.up + 4 ? -0.3 : 0; const o = i > f.up && i <= f.up + 4 ? p * (i === f.up + 1 ? 1.05 : 0.72) : p * (1 + k * 0.2 * r()); const c = p * (1 + k); P.c[g] = c; P.o[g] = o; P.h[g] = Math.max(o, c) * (1 + r() * 0.03); P.l[g] = Math.min(o, c) * (1 - r() * 0.03); if (i > f.up + 4) { P.z[g] = 1; P.o[g] = P.h[g] = P.l[g] = c; } p = c; }
      this.w.px[f.id] = P; this.w.by[f.id] = { id: f.id, name: f.n, g: '가상', fake: 1, usd: 0 }; if (!this.w.list.some((m) => m.id === f.id)) this.w.list.push(this.w.by[f.id]);
    }

    /* ----- 시간 ----- */
    tick(ms) {
      if (this.over) return; const S = this.s;
      if (this.halt > 0) { this.halt -= ms; if (this.halt <= 0) { this.halt = 0; this.emit('resume'); } return; }
      S.t += ms / BAL.dayMs;
      while (this.queue.length && this.queue[0].t <= S.t) this.publish(this.queue.shift());
      if (!this.cb && this.w.index('kospi', S.g, Math.min(1, S.t)).r <= -0.08) { this.cb = true; this.halt = 4200; this.emit('breaker', this.w.index('kospi', S.g, Math.min(1, S.t)).r); }
      this.check(); if (S.t >= 1) { S.t = 1; this.check(); this.endDay(); }
    }
    publish(x) {
      const S = this.s;
      if (x.k === 'rumor') { const o = { id: x.id, dir: x.dir, src: x.src, g: S.g, d: this.date, p: this.price(x.id), n: this.name(x.id), seed: this.r() }; S.rumors.unshift(o); this.emit('rumor', o); return; }
      const o = { k: x.k, d: this.date, g: S.g, ids: x.ids, tone: x.tone, h: x.h, big: !!x.big }; S.news.unshift(o); this.emit('news', o);
    }
    check() {
      const S = this.s;
      for (const id in S.pos) {
        const P = S.pos[id]; if (this.w.halted(id, S.g) || !this.w.listed(id, S.g)) continue; const p = P.last = this.price(id), eq = this.eq(P);
        if ((P.d < 0 || P.m < P.e * P.q * 0.999) && eq <= BAL.keep * p * P.q) { S.st.liq++; S.mental = Math.max(0, S.mental - BAL.mental.liq); this.close(id, 1, '강제 청산'); continue; }
        const roi = P.d * (p / P.e - 1);
        if (P.sl && roi <= -P.sl) this.close(id, 1, '손절'); else if (P.tp && roi >= P.tp) this.close(id, 1, '익절');
      }
    }
    endDay() {
      const S = this.s, M = BAL.mental, d = this.date; let tense = false;
      for (const id in S.pos) { const P = S.pos[id], val = P.last * P.q; const lent = P.d > 0 ? Math.max(0, P.e * P.q - P.m) : 0; const cost = lent * BAL.levRate / 250 + (P.d < 0 ? val * BAL.shortRate / 250 : 0); P.m -= cost; if (lent > 1 || P.d < 0) tense = true; }
      S.loan += S.loan * BAL.loanRate / 250;
      const n = this.net(), y = S.hist[S.hist.length - 1], r = y > 0 ? (n - (S.paid || 0)) / y - 1 : 0; S.paid = 0;
      if (r < -0.02) S.mental -= Math.min(M.maxLoss, -r * 100 * M.loss); else if (r > 0.02) S.mental += Math.min(M.maxGain, r * 100 * M.gain); S.mental = clamp(S.mental + (tense ? M.tense : M.calm), 0, 100);
      S.hist.push(n); S.peak = Math.max(S.peak, n); this.judge(); this.emit('day', { r, n });
      if (S.mental <= 0) { S.st.panic++; let bad = null; for (const id in S.pos) if (!this.w.halted(id, S.g) && (!bad || this.eq(S.pos[id]) - S.pos[id].in < this.eq(S.pos[bad]) - S.pos[bad].in)) bad = id; const nm = bad ? this.name(bad) : ''; if (bad) this.close(bad, 1, '뇌동매매'); S.mental = M.panic; this.emit('panic', { n: nm }); }
      if (n <= 0 && !Object.keys(S.pos).length || n < -BAL.start * 2) { return this.finish('broke'); }
      const yr = d.slice(0, 4); if (S.g >= this.end) { this.closeYear(+yr); return this.finish('done'); }
      const next = S.g + 1, nd = this.w.days[next];
      if (!nd || nd.slice(0, 4) !== yr) { this.closeYear(+yr); this.waiting = true; this.emit('year', +yr); return; }
      this.go();
    }
    // 다음 날로 (해가 바뀔 때는 화면이 다음 해 시세를 받은 뒤 부른다)
    go() {
      const S = this.s, was = this.date.slice(5, 7); this.waiting = false; S.g++; S.t = 0;
      if (this.date.slice(5, 7) !== was) { S.cash += this.L.salary; S.put += this.L.salary; S.paid = this.L.salary; this.emit('salary', this.L.salary); }
      if (this.date.slice(5, 7) === '01' && was === '12') S.papers = this.L.papers;
      if (S.pos.lunc && this.date >= '2022-05-20') { this.close('lunc', 1, '상장폐지'); }
      this.prep(); this.emit('open');
    }
    closeYear(y) {
      const S = this.s, a = Math.max(S.gStart, this.w.first(y)), from = S.hist[a - S.gStart], K = this.w.idx.kospi, best = this.bestOf(a, S.g);
      S.years[y] = { from, to: this.net(), put: S.g - a > 0 ? this.L.salary * new Set(this.w.days.slice(a, S.g + 1).map((d) => d.slice(5, 7))).size - this.L.salary * (y === S.year0 ? 1 : 0) : 0, kospi: K[S.g].c / K[Math.max(0, a - 1)].c - 1, best };
    }
    bestOf(a, b) { const L = []; for (const m of this.w.list) { if (m.fake) continue; const c = this.w.px[m.id].c, s = c[Math.max(0, a - 1)] || c[a]; if (s && c[b]) L.push([m.id, c[b] / s - 1]); } L.sort((x, y) => y[1] - x[1]); return { up: L.slice(0, 3), down: L.slice(-1) }; }
    judge() {
      for (const x of this.s.rumors) { if (x.res || this.s.g < x.g + 10) continue; const p = this.w.px[x.id].c[this.s.g]; const r = p ? p / x.p - 1 : -1; x.res = (r > 0) === (x.dir > 0) ? 1 : -1; x.r = r; if (typeof x.src === 'number') this.s.src[x.src][x.res > 0 ? 'ok' : 'no']++; }
    }
    finish(why) { this.over = why; this.emit('over', why); }

    /* ----- 생활 ----- */
    // 초보만: 앞으로 보름 안에 날 소식과, 가진 종목이 열흘 뒤 오를지 내릴지
    readPaper() {
      const S = this.s; if (!S.papers) return null; S.papers--; const g = S.g, end = Math.min(g + 15, this.end), last = this.w.days[end]; if (!last) return null;
      const ev = this.evAll.filter(([d]) => d > this.date && d <= last).slice(0, 3).map(([d, ids, tone, h]) => ({ d, tone, h }));
      const f = Math.min(g + 10, this.end), L = []; for (const m of this.w.list) { if (m.fake || !this.w.listed(m.id, g) || !this.w.listed(m.id, f)) continue; L.push([m.id, this.w.px[m.id].c[f] / this.price(m.id) - 1]); }
      L.sort((a, b) => b[1] - a[1]); const mine = Object.keys(S.pos).filter((i) => !this.w.by[i].fake).map((i) => [i, (L.find((x) => x[0] === i) || [0, 0])[1]]);
      return S.paper = { d: this.date, ev, mine, up: L.slice(0, 2), down: L.slice(-1) };
    }
    canRest() { return this.s.g - this.s.restAt >= BAL.restCool; }
    rest() { if (!this.canRest()) return false; this.s.restAt = this.s.g; this.s.mental = clamp(this.s.mental + BAL.mental.rest, 0, 100); return true; }
    joinVip() { const S = this.s; if (S.vip || S.cash < BAL.vipFee) return false; S.cash -= BAL.vipFee; S.vip = { on: true, left: 2, next: S.g + 1 }; S.fakeAt = Math.min(S.fakeAt, S.g + 22); return true; }
    leaveVip() { if (this.s.vip) this.s.vip.on = false; }

    // 같은 돈을 그냥 묻어 뒀다면
    ifHeld(id) { const S = this.s, c = this.w.px[id].c, sal = this.L.salary; let q = 0, m = ''; for (let g = S.gStart; g <= S.g; g++) { if (!c[g]) continue; const mm = (this.w.days[g] || '').slice(0, 7); if (!mm) return null; if (g === S.gStart) q = BAL.start / this.w.px[id].o[g]; else if (mm !== m) q += sal / this.w.px[id].o[g]; m = mm; } return q * c[S.g]; }
    grade() { const n = this.net(), x = n / this.s.put; if (this.over === 'broke') return 'F'; if (this.s.mode === 'year') return x >= 3 ? 'S' : x >= 1.7 ? 'A' : x >= 1.2 ? 'B' : x >= 1 ? 'C' : x >= 0.6 ? 'D' : 'E'; return n >= 1e10 ? 'S' : n >= 1e9 ? 'A' : n >= 3e8 ? 'B' : x >= 1 ? 'C' : x >= 0.5 ? 'D' : 'E'; }
    save() { const S = this.s; return JSON.stringify({ ...S, news: S.news.slice(0, 60), rumors: S.rumors.slice(0, 30) }); }
  }

  const api = { World, Game, BAL, LEVELS, HOUSES, SOURCES, hash, rng };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; root.Engine = api;
})(typeof window !== 'undefined' ? window : globalThis);
