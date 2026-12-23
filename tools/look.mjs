import {raw} from './prices.mjs';
const m=s=>{const d=raw[s].d,k=Object.keys(d),o={};for(const x of k)o[x.slice(0,7)]=d[x][3];return o};
const k=m('^KS11'),s=m('005930.KS'),h=m('000660.KS'),b=m('BTC-USD'),u=m('KRW=X'),n=m('^IXIC'),q=m('^KQ11');
for(const x of Object.keys(k).filter(x=>x>='2024-12'))console.log(x,k[x]|0,q[x]|0,n[x]|0,s[x],h[x],b[x]|0,u[x]|0);
for(const t of ['^KS11','^IXIC','BTC-USD']){const d=raw[t].d,ks=Object.keys(d);console.log(t,ks.map((x,i)=>i?[x,100*(d[x][3]/d[ks[i-1]][3]-1)]:null).filter(x=>x&&(Math.abs(x[1])>(t=='BTC-USD'?13:4))).map(x=>x[0]+' '+x[1].toFixed(1)).join(', '))}
for(const t of ['122630.KS','069500.KS','^KS11','252670.KS']){const d=raw[t].d;for(const x of Object.keys(d).filter(x=>x>'2026-07-27'&&x<'2026-08-06'))console.log(t,x,d[x].map(v=>+v.toFixed(0)).join(' '))}
