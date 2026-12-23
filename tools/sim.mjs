// 화면 없이 엔진을 돌려 균형과 오류를 본다. 실행: node tools/sim.mjs
import fs from 'node:fs';import {createRequire} from 'node:module';const require=createRequire(import.meta.url);
globalThis.window=globalThis;require('../data/events.js');const E=require('../js/engine.js');
const L=JSON.parse(fs.readFileSync('data/list.json'));
const load=y=>JSON.parse(fs.readFileSync(`data/${y}.json`));
const won=n=>(n/1e8>=1?(n/1e8).toFixed(1)+'억':Math.round(n/1e4)+'만');
const bots={
 '무작위 1배':(G,r)=>{if(r()<.12){const ids=G.w.list.filter(m=>!m.fake&&G.w.listed(m.id,G.s.g));G.open(ids[r()*ids.length|0].id,G.s.cash*.3,1,1)}for(const i in G.s.pos)if(r()<.04)G.close(i)},
 '무작위 3배+숏':(G,r)=>{if(r()<.12){const ids=G.w.list.filter(m=>!m.fake&&G.w.listed(m.id,G.s.g));G.open(ids[r()*ids.length|0].id,G.s.cash*.4,Math.max(...G.L.levs),r()<.5?1:-1)}for(const i in G.s.pos)if(r()<.06)G.close(i)},
 '찌라시 다 믿기':(G)=>{const x=G.s.rumors[0];if(x&&x.g===G.s.g&&!G.s.pos[x.id])G.open(x.id,G.s.cash*.4,1,x.dir);for(const i in G.s.pos)if(G.s.g-G.s.pos[i].g>=10)G.close(i)},
 '잘 맞는 곳만':(G)=>{const x=G.s.rumors[0];if(x&&x.g===G.s.g&&typeof x.src==='number'){const s=G.s.src[x.src];if(s.ok+s.no>=3&&s.ok/(s.ok+s.no)>.6)G.open(x.id,G.s.cash*.5,1,x.dir)}for(const i in G.s.pos)if(G.s.g-G.s.pos[i].g>=10)G.close(i)},
 '강한 종목 따라가기':(G)=>{if(G.s.g%20===0){for(const i in G.s.pos)G.close(i);const a=G.w.list.filter(m=>!m.fake&&G.w.listed(m.id,G.s.g)&&G.w.listed(m.id,G.s.g-60)).map(m=>[m.id,G.past(m.id,60)]).sort((x,y)=>y[1]-x[1]).slice(0,4);for(const [i] of a)G.open(i,G.s.cash*.3,1,1)}},
 '떨어진 것 줍기':(G)=>{if(G.s.g%20===0){for(const i in G.s.pos)G.close(i);const a=G.w.list.filter(m=>!m.fake&&G.w.listed(m.id,G.s.g)&&G.w.listed(m.id,G.s.g-60)).map(m=>[m.id,G.past(m.id,60)]).sort((x,y)=>x[1]-y[1]).slice(0,4);for(const [i] of a)G.open(i,G.s.cash*.3,1,1)}},
};
async function run(bot,mode,year,level,seed){const w=new E.World(L.list.map(x=>({...x})),L.cal,load);await w.year(year-1);await w.year(year);if(w.cal[year+1])await w.year(year+1);
 const ev={};const G=new E.Game(w,window.EVENTS,{mode,year,level,seed},(k)=>{ev[k]=(ev[k]||0)+1});const r=E.rng(seed);let last=-1,guard=0;
 while(!G.over&&guard++<4e5){if(G.waiting){const y=w.yearOf(G.s.g)+1;await w.year(y);if(w.cal[y+1])await w.year(y+1);G.go()}G.tick(300);if(G.s.g!==last&&G.s.t>.5){last=G.s.g;bots[bot](G,r)}
  const n=G.net();if(!Number.isFinite(n))throw new Error('NaN '+G.date+JSON.stringify(G.s.pos))}
 // 저장했다 되살려도 같은 값인지
 const c=E.Game.restore(w,window.EVENTS,JSON.parse(G.save()));if(Math.abs(c.net()-G.net())>1)console.log('저장 어긋남',c.net(),G.net());return {G,ev}}
const only=process.argv[2]||'year';
for(const b of Object.keys(bots)){const out=[];
 if(only==='career'){for(const s of [1,2,3]){const {G}=await run(b,'career',2016,'normal',s);out.push(`${won(G.net())}(${G.over},청산${G.s.st.liq},패닉${G.s.st.panic},${G.grade()})`)}}
 else for(const y of [2016,2018,2020,2021,2022,2024,2026]){const {G,ev}=await run(b,'year',y,'normal',y);out.push(`${y}:${won(G.net())}/${G.grade()} 청산${G.s.st.liq} 패닉${G.s.st.panic}`);if(b==='무작위 1배'&&y===2020)console.log('  소식 수',ev)}
 console.log(b.padEnd(12),out.join('  '))}
