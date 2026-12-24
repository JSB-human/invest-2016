// 공략 페이지를 실제 시세로 만든다. 실행: node tools/guide.mjs
import fs from 'node:fs';
const L=JSON.parse(fs.readFileSync('data/list.json')),name=Object.fromEntries(L.list.map(m=>[m.id,m.name.replace(/ \(.*\)$/,'')]));
const WHAT={2016:'영국의 유럽연합 탈퇴 투표와 미국 대선. 하루에 크게 빠졌다가 금방 돌아온 날이 많습니다.',2017:'반도체가 끌고 비트코인이 폭발한 해. 연말의 열기는 다음 해 1월에 식습니다.',2018:'무역 전쟁과 10월 급락. 가지고만 있으면 잃기 쉬운 해라 공매도를 연습하기 좋습니다.',2019:'오르내림이 잦고 바이오 종목에서 큰 사고가 이어졌습니다.',2020:'3월에 무너지고 연말까지 쉬지 않고 올랐습니다. 3월을 빚 없이 지나는 게 전부입니다.',2021:'1월에 가장 뜨겁고 뒤로 갈수록 식습니다. 코인은 봄과 가을에 두 번 꼭대기를 만들었습니다.',2022:'금리가 오르며 거의 모두 떨어진 해. 5월에는 루나가 사라집니다.',2023:'2차전지와 AI의 해. 여름의 뜨거움이 가을까지 가지는 않았습니다.',2024:'미국과 코인은 오르고 국내는 힘들었던 해. 8월 5일과 12월 초를 조심하세요.',2025:'4월에 관세 때문에 무너진 뒤 국내 주식이 무섭게 올랐습니다.',2026:'처음부터 끝까지 가장 크게 흔들리는 해입니다. 빌려서 사기에는 가장 위험합니다.'};
const pc=(x,d=0)=>(x>=0?'+':'−')+Math.abs(x*100).toLocaleString('ko',{maximumFractionDigits:d,minimumFractionDigits:d})+'%';
const last={};let k0;const rows=[],cards=[];const years={};
for(let y=2015;y<=2026;y++){const Y=JSON.parse(fs.readFileSync(`data/${y}.json`)),r=[];for(const id in Y.p){const c=Y.p[id][0].filter(Boolean).at(-1);if(last[id]&&c&&id!=='lunc')r.push([name[id],c/last[id]-1]);if(c)last[id]=c}
 const K=Y.i.kospi,k=K.at(-1)[0];if(y>2015){r.sort((a,b)=>b[1]-a[1]);let w=[0],b=[0];K.forEach((v,i)=>{const p=i?K[i-1][0]:k0,q=v[0]/p-1;if(q<w[0])w=[q,Y.days[i]];if(q>b[0])b=[q,Y.days[i]]});const D=d=>`${+d.slice(0,2)}월 ${+d.slice(2)}일`;
 rows.push(`<tr><th scope="row">${y}</th><td>${pc(k/k0-1,1)}</td><td>${r.slice(0,2).map(x=>`${x[0]} ${pc(x[1])}`).join('<br>')}</td><td>${r.slice(-2).reverse().map(x=>`${x[0]} ${pc(x[1])}`).join('<br>')}</td></tr>`);
 years[y]={r:[...r],k:K.map(v=>v[0]),days:Y.days,k0,w,b};
 cards.push(`<h3><a href="./${y}/">${y}년 자세히 보기</a></h3>\n<p>${WHAT[y]} 코스피가 가장 많이 빠진 날은 ${D(w[1])}(${pc(w[0],1)}), 가장 많이 오른 날은 ${D(b[1])}(${pc(b[0],1)})입니다.</p>`)}k0=k}
const old=fs.readFileSync('guide/index.html','utf8'),T='영끌 투자 생존기 공략: 해마다 오른 종목과 버티는 법',De='실제 시세로 하는 투자 게임의 공략. 2016년부터 2026년까지 해마다 가장 많이 오르고 떨어진 종목, 강제 청산 기준, 찌라시 가려 듣는 법을 정리했습니다.';
let h=old.slice(0,old.indexOf('<main>')).replace(/<title>.*?<\/title>/,`<title>${T}</title>`).replace(/(name="description" content=")[^"]*/,`$1${De}`).replace(/(og:title" content=")[^"]*/,`$1${T}`).replace(/(og:description" content=")[^"]*/,`$1${De}`).replace(/(og:site_name" content=")[^"]*/,'$1영끌 투자 생존기');
h+=`<main>
<h1>영끌 투자 생존기 공략</h1>
<p class="lead">1,000만 원으로 2016년 첫 거래일에 시작합니다. 종목 ${L.list.length}개의 값은 실제로 있었던 그대로라서, 그때 무슨 일이 있었는지 아는 만큼 유리합니다.</p>
<p><a class="play" href="../">게임 시작하기</a></p>
<h2>해마다 이런 일이 있었습니다</h2>
<p>게임에 들어 있는 종목 가운데 한 해 동안 가장 많이 오르고 떨어진 것들입니다. 미국 주식과 코인은 원화로 바꾼 값입니다.</p>
<div class="tw"><table><thead><tr><th scope="col">해</th><th scope="col">코스피</th><th scope="col">많이 오른 종목</th><th scope="col">많이 떨어진 종목</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>
<aside class="ad" data-ad hidden aria-label="광고"></aside>
<h2>날짜 넘기기와 사고팔기</h2>
<p>초보와 보통에서는 아래 단추로 하루, 일주일, 한 달을 넘길 때만 시간이 갑니다. 초보로 처음 하면 하는 법을 하나씩 알려 주고, 소식과 찌라시, 공매도 같은 것은 날짜가 지나면 차례로 열립니다. 급할 것 없으니 소식과 토론방을 읽고 정하세요. 한 달을 넘기다가도 강제 청산이 가까워지면 저절로 멈춥니다. 잘못 산 것은 날짜를 넘기기 전까지 되돌릴 수 있습니다. 고수에서는 시간이 저절로 흐르고 멈춘 동안에는 주문할 수 없습니다.</p>
<h2>강제 청산 피하기</h2>
<p>빌려서 사면 정해진 만큼 값이 움직였을 때 증권사가 알아서 정리합니다. 나중에 값이 돌아와도 소용이 없습니다.</p>
<div class="tw"><table><thead><tr><th scope="col">크기</th><th scope="col">샀을 때 버티는 하락</th><th scope="col">공매도에서 버티는 상승</th></tr></thead><tbody><tr><th scope="row">안 빌림</th><td>끝까지</td><td>82%</td></tr><tr><th scope="row">2배</th><td>44%</td><td>36%</td></tr><tr><th scope="row">3배</th><td>26%</td><td>21%</td></tr><tr><th scope="row">5배</th><td>11%</td><td>9%</td></tr></tbody></table></div>
<p>산 뒤에는 종목 화면의 ‘자동으로 팔기’를 켜 두세요. 다만 밤사이 값이 크게 뛰면 정한 값보다 나쁘게 팔릴 수 있습니다.</p>
<h2>공매도는 이렇게</h2>
<ul>
<li>값이 떨어지면 벌고 오르면 잃습니다. 오르는 데는 끝이 없어서 그냥 사는 것보다 위험합니다.</li>
<li>국내 주식은 2020년 3월 16일부터 2021년 5월 2일까지, 2023년 11월 6일부터 2025년 3월 30일까지 공매도를 할 수 없습니다. 실제로 막혀 있던 때입니다.</li>
<li>그럴 때는 코스피가 떨어지면 오르는 ‘KODEX 200선물인버스2X’를 사면 됩니다. 오래 들고 있으면 닳아 없어지니 짧게 쓰세요.</li>
</ul>
<h2>찌라시 가려 듣기</h2>
<ul>
<li>찌라시방 여섯 곳은 맞히는 정도가 저마다 다르고, 판을 새로 시작할 때마다 섞입니다.</li>
<li>열흘 뒤에 맞았는지 표시됩니다. 초반에는 사지 말고 성적만 보다가 잘 맞는 곳을 골라 따라가세요.</li>
<li>자주 틀리는 곳도 쓸모가 있습니다. 반대로 하면 됩니다.</li>
<li>‘가상 종목’은 게임에서 지어낸 회사입니다. 며칠은 무섭게 오르지만 어느 날 하한가가 이어지고 상장폐지됩니다.</li>
<li>돈을 받는 VIP방은 처음 몇 번만 맞습니다.</li>
</ul>
<h2>토론방 읽기</h2>
<p>분위기 막대가 끝까지 올라 모두 들떠 있으면 살 사람은 이미 다 산 뒤일 때가 많습니다. 비명만 가득할 때가 오히려 바닥에 가까웠던 적도 많지만, 다시 오르지 못한 종목도 있으니 뉴스와 함께 보세요.</p>
<h2>멘탈 지키기</h2>
<p>하루에 크게 잃으면 멘탈이 깎이고, 0이 되면 가장 많이 잃고 있는 종목을 홧김에 팔아 버립니다. 40 아래로 내려가면 생활에서 일주일 쉬세요. 쉬는 동안에도 시장은 움직이니 위험한 것은 먼저 정리해 두는 편이 좋습니다.</p>
<aside class="ad" data-ad hidden aria-label="광고"></aside>
<h2>해마다 조심할 날</h2>
${cards.join('\n')}
<h2>등급 기준</h2>
<div class="tw"><table><thead><tr><th scope="col">등급</th><th scope="col">2016년부터 끝까지</th><th scope="col">한 해만</th></tr></thead><tbody><tr><th scope="row">S</th><td>100억 원 이상</td><td>넣은 돈의 3배</td></tr><tr><th scope="row">A</th><td>10억 원 이상</td><td>1.7배</td></tr><tr><th scope="row">B</th><td>3억 원 이상</td><td>1.2배</td></tr><tr><th scope="row">C</th><td>넣은 돈 이상</td><td>넣은 돈 이상</td></tr><tr><th scope="row">D</th><td>절반 이상 남음</td><td>60% 이상 남음</td></tr></tbody></table></div>
<h2>실제와 다른 점</h2>
<p>하루의 시작 값, 가장 높은 값, 가장 낮은 값, 끝난 값은 실제 시세이고 그 사이 움직임은 게임에서 이어 그렸습니다. 주식 쪼개기는 지금 기준으로 맞춰 두어서 그때 보던 숫자와 다를 수 있습니다. 배당과 세금은 없습니다. 뉴스는 실제로 있었던 일이고, 찌라시와 토론방 글, 가상 종목은 모두 지어낸 것입니다.</p>
</main>
<footer>게임은 투자 권유가 아니며 지난 시세가 앞으로를 말해 주지 않습니다. 만든 곳은 <a href="https://jsbean.art/">JSBean</a>입니다.</footer>
</div>
<script src="../ads.js?v=3" defer></script>
</body>
</html>
`;fs.writeFileSync('guide/index.html',h);console.log(rows.join('\n').replace(/<[^>]+>/g,' '));console.log(cards.map(c=>c.replace(/<[^>]+>/g,'')).join('\n'));
/* ---------- 해마다 한 쪽 ---------- */
globalThis.window={};await import('../data/events.js');const EV=globalThis.window.EVENTS;
const TITLE={2016:'브렉시트와 트럼프의 해',2017:'비트코인과 반도체의 해',2018:'검은 10월의 해',2019:'무역 전쟁의 해',2020:'코로나 폭락과 반등의 해',2021:'삼천피와 게임스톱의 해',2022:'금리와 루나의 해',2023:'2차전지와 AI의 해',2024:'엔비디아와 8월 급락의 해',2025:'사천피의 해',2026:'가장 높이 올랐다가 크게 흔들린 해'};
const TIP={
2016:['처음 시작하는 해라 현금이 1,000만 원뿐입니다. 한 종목에 다 넣기보다 서너 곳으로 나누면 한 번의 실수로 끝나지 않습니다.','6월과 11월의 큰 투표 앞뒤로는 빌린 돈을 줄여 두세요. 하루 만에 빠졌다가 며칠 안에 돌아온 날이 많아, 버틸 수만 있으면 됩니다.'],
2017:['코인은 하루에 10% 넘게 움직이는 날이 흔합니다. 같은 돈이라도 주식보다 적게 넣어야 비슷한 크기로 흔들립니다.','크게 벌었다면 절반만 팔아 보세요. 더 오르면 남은 절반이 벌고, 떨어져도 번 돈은 지켜집니다.'],
2018:['아무것도 안 하고 현금으로 있는 것도 방법입니다. 이 해에는 그냥 들고만 있던 사람이 가장 많이 잃었습니다.','공매도를 처음 써 본다면 빌리지 않고 작은 돈으로 해 보세요. 떨어지던 종목도 하루에 10% 넘게 튀어 오르는 날이 있습니다.'],
2019:['바이오 종목은 시험 결과 한 번에 며칠씩 하한가가 이어지기도 합니다. 가진 돈의 큰 부분을 한 곳에 두지 마세요.','오르내림이 잦은 해에는 자동으로 팔기를 너무 좁게 두면 잔손해만 쌓입니다. 10%보다 넓게 잡아 보세요.'],
2020:['3월이 오기 전에 빚을 모두 갚고 현금을 남겨 두세요. 떨어지는 동안 사는 사람은 많지만, 바닥까지 현금이 남은 사람은 적습니다.','3월 16일부터는 국내 주식 공매도가 막힙니다. 더 떨어질 것 같다면 인버스 상품을 써야 합니다.','한 번에 다 사지 말고 일주일 간격으로 나누어 사면 바닥을 맞히지 못해도 괜찮습니다.'],
2021:['연초의 뜨거움이 한 해 내내 가지는 않습니다. 코스피가 가장 높은 날을 지나면 새로 사는 돈을 줄여 보세요.','짧은 동안 몇 배로 뛴 종목은 떨어질 때도 그만큼 빠릅니다. 따라 살 때는 없어져도 되는 돈만 넣으세요.'],
2022:['거의 모두가 떨어진 해라 현금과 공매도의 차례입니다. 다만 떨어지는 해에도 며칠씩 크게 오르는 날이 있어 빌린 공매도는 위험합니다.','5월의 루나는 며칠 만에 거의 0이 됩니다. 많이 떨어졌다고 싸진 것은 아니라는 걸 보여 준 일입니다.'],
2023:['여름까지 몇 배로 오른 2차전지 종목은 가을에 크게 내려옵니다. 토론방 분위기가 끝까지 들뜨면 조금씩 덜어 내세요.','11월 6일부터 국내 주식 공매도가 다시 막힙니다. 치고 있던 것은 갚을 수 있지만 새로 칠 수는 없습니다.'],
2024:['8월 초의 급락은 며칠 만에 상당 부분 돌아왔습니다. 빌리지 않은 사람에게는 놀란 하루였고, 빌린 사람에게는 끝이었습니다.','국내와 미국의 차이가 컸던 해입니다. 두 시장에 나누어 두면 한쪽이 쉬는 동안 다른 쪽이 벌어 줍니다.'],
2025:['많이 오른 해일수록 인버스 상품은 빠르게 닳습니다. 떨어질 것 같다는 느낌만으로 오래 들고 있지 마세요.','3월 31일부터 국내 주식 공매도를 다시 할 수 있습니다.'],
2026:['게임이 끝나는 해입니다. 이미 목표만큼 벌었다면 마지막 몇 달은 지키는 쪽이 등급에 유리합니다.','꼭대기에서 크게 흔들리는 해라 빌린 돈으로 버티기가 가장 어렵습니다. 빚부터 줄이세요.']};
const DD=d=>`${+d.slice(0,2)}월 ${+d.slice(2)}일`,ED=d=>`${+d.slice(5,7)}월 ${+d.slice(8,10)}일`,num=n=>Math.round(n).toLocaleString('ko');
const head=h.slice(0,h.indexOf('<main>')),urls=[];
for(const y in years){const Y=years[y],k=Y.k,n=k.length,mn=Math.min(...k),mx=Math.max(...k),im=k.indexOf(mn),ix=k.indexOf(mx),end=k[n-1]/Y.k0-1,part=+y===2026;
 const X=i=>(i/(n-1)*700+10).toFixed(1),V=v=>(214-(v-mn)/(mx-mn)*190).toFixed(1);let mt='',cur='';Y.days.forEach((d,i)=>{const m=d.slice(0,2);if(m!==cur){cur=m;if((+m-1)%3===0)mt+=`<text x="${Math.max(12,X(i))}" y="244">${+m}월</text>`}});
 const svg=`<svg class="yr" viewBox="0 0 720 252" role="img" aria-label="${y}년 코스피 움직임. 가장 낮은 날 ${DD(Y.days[im])} ${num(mn)}, 가장 높은 날 ${DD(Y.days[ix])} ${num(mx)}"><polyline points="${k.map((v,i)=>X(i)+','+V(v)).join(' ')}"/><circle class="u" cx="${X(ix)}" cy="${V(mx)}" r="6"/><circle class="d" cx="${X(im)}" cy="${V(mn)}" r="6"/>${mt}</svg>`;
 const mon=[];let p=Y.k0;for(let m=1;m<=12;m++){const L=k.filter((_,i)=>+Y.days[i].slice(0,2)===m);if(!L.length)continue;const c=L.at(-1);mon.push([m,c/p-1]);p=c}
 const li=(a)=>a.map(([t,v])=>`<tr><th scope="row">${t}</th><td class="${v>=0?'u':'d'}">${pc(v)}</td></tr>`).join('');
 const news=EV.filter(e=>e[0].startsWith(y)&&!(part&&e[0]>'2026-12-22')).map(e=>`<li><b>${ED(e[0])}</b><span>${e[3]}</span></li>`).join('\n');
 const ttl=`${y}년 주식시장 정리: 많이 오른 종목, 떨어진 종목, 있었던 일`,de=`${TITLE[y]}. 코스피 ${pc(end,1)}. 많이 오른 종목은 ${Y.r.slice(0,3).map(x=>x[0]).join(', ')}, 많이 떨어진 종목은 ${Y.r.slice(-3).reverse().map(x=>x[0]).join(', ')}. 달마다의 움직임과 그해 뉴스를 한 쪽에 모았습니다.`;
 let o=head.replace(/<title>.*?<\/title>/,`<title>${ttl}</title>`).replace(/(name="description" content=")[^"]*/,`$1${de}`).replace(/(og:title" content=")[^"]*/,`$1${ttl}`).replace(/(og:description" content=")[^"]*/,`$1${de}`).replaceAll('https://invest.jsbean.art/guide/',`https://invest.jsbean.art/guide/${y}/`).replaceAll('"../','"../../').replace(' aria-current="page"','');
 o+=`<main>
<h1>${y}년, ${TITLE[y]}</h1>
<p class="lead">${WHAT[y]}${part?' 12월 하순까지의 기록입니다.':''}</p>
${svg}
<p>코스피는 한 해 동안 <b>${pc(end,1)}</b> 움직여 ${num(k[n-1])}에서 ${part?'멈춰 있습니다':'끝났습니다'}. 가장 높았던 날은 ${DD(Y.days[ix])}(${num(mx)}), 가장 낮았던 날은 ${DD(Y.days[im])}(${num(mn)})입니다. 하루에 가장 많이 빠진 날은 ${DD(Y.w[1])}(${pc(Y.w[0],1)}), 가장 많이 오른 날은 ${DD(Y.b[1])}(${pc(Y.b[0],1)})이었습니다.</p>
<h2>달마다 코스피</h2>
<ul class="mon">${mon.map(([m,v])=>`<li><small>${m}월</small><b class="${v>=0?'u':'d'}">${pc(v,1)}</b></li>`).join('')}</ul>
<h2>가장 많이 오른 종목 10</h2>
<p>게임에 들어 있는 종목 가운데 한 해 전부터 거래된 것만 셌습니다. 미국 주식과 코인은 원화로 바꾼 값입니다.</p>
<div class="tw"><table class="two"><tbody>${li(Y.r.slice(0,10))}</tbody></table></div>
<h2>가장 많이 떨어진 종목 10</h2>
<div class="tw"><table class="two"><tbody>${li(Y.r.slice(-10).reverse())}</tbody></table></div>
<aside class="ad" data-ad hidden aria-label="광고"></aside>
<h2>그해 있었던 일</h2>
<ul class="ev">
${news}
</ul>
<h2>게임에서 ${y}년을 넘기려면</h2>
<ul>${TIP[y].map(t=>`<li>${t}</li>`).join('')}</ul>
<p><a class="play" href="../../?y=${y}">${y}년 살아 보기</a></p>
<nav class="yn" aria-label="다른 해">${years[+y-1]?`<a href="../${+y-1}/">← ${+y-1}년</a>`:''}<a href="../">공략 처음으로</a>${years[+y+1]?`<a href="../${+y+1}/">${+y+1}년 →</a>`:''}</nav>
<aside class="ad" data-ad hidden aria-label="광고"></aside>
</main>
<footer>지난 시세를 모은 글이며 투자 권유가 아닙니다. 만든 곳은 <a href="https://jsbean.art/">JSBean</a>입니다.</footer>
</div>
<script src="../../ads.js?v=3" defer></script>
</body>
</html>
`;fs.mkdirSync(`guide/${y}`,{recursive:true});fs.writeFileSync(`guide/${y}/index.html`,o);urls.push(`guide/${y}/`)}
const day=new Date().toISOString().slice(0,10);
fs.writeFileSync('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['','guide/',...urls,'privacy/'].map(u=>`  <url><loc>https://invest.jsbean.art/${u}</loc><lastmod>${day}</lastmod></url>`).join('\n')}\n</urlset>\n`);
