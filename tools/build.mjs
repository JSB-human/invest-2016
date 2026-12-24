// tools/raw 의 시세를 게임용으로 줄여 data/<해>.json 으로 쓴다. 실행: node tools/build.mjs
import fs from 'node:fs';
import {raw,LIST,IDX} from './prices.mjs';
const skip=new Set(['SQQQ','LUNA1-USD']);
const ID=s=>s.replace(/\.(KS|KQ)$/,'').replace('SUI20947','SUI').replace('-USD','').toLowerCase();
const cal=Object.keys(raw['005930.KS'].d).filter(d=>d>='2015-09-01');
// 인적분할로 끊긴 값을 잇는다 (분할 비율을 앞 시세에 곱함)
for(const [y,day] of [['086520.KQ','2021-05-28'],['009540.KS','2017-05-10']]){const d=raw[y].d,k=Object.keys(d),i=k.indexOf(day);const f=d[k[i]][0]/d[k[i-1]][3];for(const x of k.slice(0,i))d[x]=d[x].map((v,j)=>j<4?v*f:v)}
const fx=raw['KRW=X'].d,fxk=Object.keys(fx);
const at=(o,ks,day)=>{let lo=0,hi=ks.length-1,r=-1;while(lo<=hi){const m=lo+hi>>1;if(ks[m]<=day){r=m;lo=m+1}else hi=m-1}return r};
const rnd=v=>v>=1000?Math.round(v):v>=100?+v.toFixed(1):v>=1?+v.toFixed(2):+v.toPrecision(3);
const years={};for(const d of cal){(years[d.slice(0,4)]??={days:[],p:{},i:{}}).days.push(d.slice(5).replace('-',''))}
const rows=(s,usd)=>{const o=raw[s].d,ks=Object.keys(o),kr=/\.K[SQ]$/.test(s)||s.startsWith('^K');let prevEnd=-1,out={};
 cal.forEach((day,n)=>{const e=at(o,ks,day);if(e<0)return;const from=n?at(o,ks,cal[n-1]):e-1;let r;
  if(e===from){const c=o[ks[e]][3];r=[c,c,c,c,kr?0:1]}
  else{const seg=ks.slice(from+1,e+1).map(k=>o[k]);r=[seg[0][0],Math.max(...seg.map(x=>x[1])),Math.min(...seg.map(x=>x[2])),seg.at(-1)[3],kr?seg.at(-1)[4]:1]}
  const m=usd?fx[fxk[at(fx,fxk,day)]][3]:1;r=[r[0]*m,r[1]*m,r[2]*m,r[3]*m,r[4]];
  let [a,h,l,c]=r;if(!(a>0))a=c;if(!(l>0))l=Math.min(a,c);if(!(h>0))h=Math.max(a,c);if(kr){const cap=1.9;if(h/c>cap)h=Math.max(a,c);if(c/l>cap)l=Math.min(a,c)}
  h=Math.max(h,a,c);l=Math.min(l,a,c);out[day]=[a,h,l,c,r[4]]});return out};
const pm=(x,c)=>Math.round((x/c-1)*1000);
// 합병 전 껍데기 회사 시절이나 값이 없던 때는 뺀다
const FROM={RKLB:'2021-08-26',JOBY:'2021-08-12',OKLO:'2024-05-13',SMR:'2022-05-04',SOFI:'2021-06-02',VRT:'2020-02-11','AVAX-USD':'2020-09-23',LCID:'2021-07-26',IONQ:'2021-10-01','SHIB-USD':'2021-05-10','214150.KQ':'2017-12-28'};
const meta=[];
for(const [s,name,g] of LIST){if(skip.has(s)||!raw[s])continue;const usd=!/\.K[SQ]$/.test(s),r=rows(s,usd),id=ID(s);if(FROM[s])for(const d of Object.keys(r))if(d<FROM[s])delete r[d];meta.push({id,name,g,usd:usd?1:0,first:Object.keys(r)[0]});
 for(const [y,Y] of Object.entries(years)){const c=[],o=[],h=[],l=[],z=[];let any=0;Y.days.forEach((d,i)=>{const v=r[y+'-'+d.slice(0,2)+'-'+d.slice(2)];if(!v){c.push(0);o.push(0);h.push(0);l.push(0);return}any=1;c.push(rnd(v[3]));o.push(pm(v[0],v[3]));h.push(pm(v[1],v[3]));l.push(pm(v[2],v[3]));if(!v[4])z.push(i)});
  if(any)Y.p[id]=z.length?[c,o,h,l,z]:[c,o,h,l]}}
for(const [s,n] of IDX){const r=rows(s,false);for(const [y,Y] of Object.entries(years))Y.i[{'^KS11':'kospi','^KQ11':'kosdaq','^IXIC':'nasdaq','KRW=X':'fx'}[s]]=Y.days.map(d=>{const v=r[y+'-'+d.slice(0,2)+'-'+d.slice(2)];return [+v[3].toFixed(s==='KRW=X'?1:2),pm(v[0],v[3]),pm(v[1],v[3]),pm(v[2],v[3])]})}
// 거래량 0: 여러 종목이 같은 날 0이면 자료 오류로 보고, 나흘 넘게 이어질 때만 거래정지로 둔다
for(const Y of Object.values(years)){const cnt={};for(const p of Object.values(Y.p))for(const i of p[4]||[])cnt[i]=(cnt[i]||0)+1;
 for(const [id,p] of Object.entries(Y.p)){if(!p[4])continue;if(meta.find(m=>m.id===id).g==='ETF'){p.length=4;continue}const s=new Set(p[4].filter(i=>cnt[i]<=6)),keep=[...s].filter(i=>{let a=i,b=i;while(s.has(a-1))a--;while(s.has(b+1))b++;return b-a>=3});p.length=4;if(keep.length)p.push(keep)}}
fs.mkdirSync('data',{recursive:true});
for(const [y,Y] of Object.entries(years))fs.writeFileSync(`data/${y}.json`,JSON.stringify(Y));
fs.writeFileSync('data/list.json',JSON.stringify({cal:Object.fromEntries(Object.entries(years).map(([y,Y])=>[y,Y.days.length])),list:meta}));
console.log(meta.length,'종목',cal.length,'일');
