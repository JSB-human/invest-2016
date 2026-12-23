import {raw,LIST} from './prices.mjs';
const y=process.argv[2];for(const [s,n,g] of LIST){const d=raw[s]?.d;if(!d||g==='ETF')continue;const k=Object.keys(d);const o=[];for(let i=1;i<k.length;i++){if(!k[i].startsWith(y))continue;const r=100*(d[k[i]][3]/d[k[i-1]][3]-1);o.push([k[i].slice(5),r])}
o.sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]));console.log(n,o.slice(0,g==='코인'?4:4).filter(x=>Math.abs(x[1])>(g==='코인'?20:9)).map(x=>x[0]+' '+x[1].toFixed(0)).join(', '))}
