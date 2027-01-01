// 最終判定（1000点満点）とランキング
{
const c=(v,a=0,b=1)=>Math.max(a,Math.min(b,isFinite(v)?v:0)),avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
/* それぞれ0〜1で評価し、配点をかける */
G.score=type=>{const s=G.S,t=s.st,END=G.END(),T=Math.min(END,s.T),days=Math.max(1,T/1440),hi=s.hist,dead=type=='dead'||type=='tsunami',good=s.log.filter(l=>l.ok==2).length,bad=s.log.filter(l=>l.ok===0).length,mm=i=>avg(hi.map(a=>a[i]))/100;
 const tempOK=c(1-Math.abs(t.temp-36.6)/2),sleep=Object.values(s.sl||{}).slice(0,Math.ceil(days)),meals=Object.values(s.meal||{});
 const body=c((t.hp*.5+mm(1)*50)/100),mind=c((t.mind*.5+mm(2)*50)/100),will=c((t.will*.5+mm(3)*50)/100),food=c((t.food*.4+mm(4)*60)/70),water=c((t.water*.4+mm(5)*60)/75);
 const km=s.walk*2.5/1000,walkE=c(1-Math.max(0,km/days-2.2)/5),loadE=c(1-(s.overM||0)/(days*150)),hpLow=hi.length?Math.min(...hi.map(a=>a[1])):0,keep=c(hpLow/70);
 const clot=c(1-(s.clotMax||0)/100),wc=c((s.wcN||0)/days/3),hyg=c(((s.hyg||0)/days)/3);
 const sleepE=c(avg(sleep.length?sleep:[0])/360),mealE=c(avg(meals.length?meals:[0])/2.6),rhythm=c(sleepE*.6+mealE*.4);
 const info=c((s.radio.log.length+(s.flags.hazmap?2:0)+(s.flags.scout?2:0))/(s.mode==7?24:14)),judge=c((good+2)/(good+bad*2.2+4))*c((good+bad)/(s.mode==7?30:18)*.6+.4);
 const help=c((s.helped||0)/(s.mode==7?12:6)),aid=c((s.helpers||0)/(s.mode==7?8:4)),soc=c((s.soc||0)/(s.mode==7?220:100)),ops=c((s.opsN||0)/(s.mode==7?10:4)*.6+(s.tr||0)/(s.mode==7?12:5)*.4),team=c((s.team||0)/80),solve=c((s.solve||0)/80);
 const P=[['体の状態',[['体力',body,45],['精神力',mind,35],['気力',will,30],['空腹度',food,25],['水分',water,30],['体温',tempOK,25]]],
  ['健康管理',[['エコノミークラス症候群の予防',clot,40],['トイレを我慢しない',wc,25],['衛生（手洗い・手当て）',hyg,25]]],
  ['避難生活の効率',[['無駄な移動が少ない',walkE,35],['荷物を詰めこみすぎない',loadE,35],['体力の温存',keep,40],['規則正しい生活（睡眠・食事）',rhythm,50]]],
  ['判断と情報',[['とっさの判断',judge,110],['情報の集め方',info,50]]],
  ['助け合いと社会貢献',[['助けた人',help,110],['助けてもらう力',aid,50],['社会貢献度',soc,80],['避難所運営',ops,90],['チームワーク',team,35],['問題解決力',solve,35]]]];
 let sum=0;const cats=P.map(([n,L])=>{const it=L.map(([a,v,m])=>({n:a,v,ten:Math.max(1,Math.round(v*10)),pt:Math.round(v*m),max:m})),p=it.reduce((x,y)=>x+y.pt,0);sum+=p;return{n,it,pt:p,max:it.reduce((x,y)=>x+y.max,0)}});
 const live=dead?c(T/END)*.7:1;if(s.flags.crime)sum-=40;if(s.flags.greedy)sum-=25;const total=Math.round(c(sum*live,0,1000)),rk=total>=850?'S':total>=700?'A':total>=540?'B':total>=380?'C':total>=220?'D':'E';
 return{total,rank:rk,cats,live,km,good,bad,clot:s.clotMax||0,msg:{S:'地域を支えながら、自分の命も守りきった。',A:'落ち着いた判断で、周りの人の力にもなった。',B:'生き延びる力がある。次は、休む時間と助け合いを。',C:'危ない場面がいくつもあった。備えと判断を見直したい。',D:'命が危うかった。最初の1時間の行動から、もう一度。',E:'まず「身を守る・水・体温・トイレ」の四つから。'}[rk]}};

// ---- 登録とランキング ----
const LS={get:(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const nameOK=n=>{n=String(n||'').normalize('NFKC').trim();return[...n].length>=1&&[...n].length<=12&&!/[\u0000-\u001f\u007f<>]/.test(n)?n:null},idOK=i=>/^[A-Za-z0-9]{4,16}$/.test(i||'')?i:null;
const local={ // この端末の中だけの記録。GASと同じ返事をする
 login(q){const U=LS.get('ikinobi-users',{}),k=q.id.toLowerCase();if(U[k]&&U[k].name!=q.name)return{ok:0,err:'dup'};if(U[k]&&q.mode=='reg')return{ok:0,err:'own'};const nw=!U[k];if(nw&&q.mode=='login')return{ok:0,err:'none'};U[k]=U[k]||{id:q.id,name:q.name};LS.set('ikinobi-users',U);return{ok:1,isNew:nw}},
 submit(q){const l=this.login({...q,mode:'sub'});if(!l.ok)return l;const L=LS.get('ikinobi-rank',[]),k=q.id.toLowerCase(),i=L.findIndex(r=>r.id.toLowerCase()==k&&r.scn==q.scn&&r.age==q.age&&r.days==q.days);if(i<0)L.push({...q,at:Date.now()});else if(L[i].score<q.score)L[i]={...q,at:Date.now()};L.sort((a,b)=>b.score-a.score);LS.set('ikinobi-rank',L.slice(0,500));const S=L.filter(r=>r.scn==q.scn&&r.age==q.age&&r.days==q.days);return{ok:1,pos:S.findIndex(r=>r.id.toLowerCase()==k)+1,total:S.length,best:S.find(r=>r.id.toLowerCase()==k).score}},
 top(q){return{ok:1,rows:LS.get('ikinobi-rank',[]).filter(r=>(!q.scn||r.scn==q.scn)&&(!q.age||r.age==q.age)&&(!q.days||r.days==q.days)).slice(0,100).map(({name,id,scn,age,days,score,grade,helped})=>({name,tag:id.slice(0,2)+'…',mine:!!q.id&&id.toLowerCase()==q.id.toLowerCase(),scn,age,days,score,grade,helped}))}}};
const call=async q=>{if(!window.RANK_URL)return local[q.action=='register'?'login':q.action]({...q,mode:q.action=='register'?'reg':'login'});const ab=new AbortController(),t=setTimeout(()=>ab.abort(),15000);try{const r=await fetch(window.RANK_URL,{method:'POST',body:JSON.stringify(q),headers:{'Content-Type':'text/plain;charset=utf-8'},signal:ab.signal});return await r.json()}catch(e){await new Promise(r=>setTimeout(r,50));return window.RANK_URL?{ok:0,err:'net'}:call(q)}finally{clearTimeout(t)}};
G.Rank={online:()=>!!window.RANK_URL,nameOK,idOK,call,ERR:{dup:'IDが重複しています。このIDは、ほかの名前で登録されています。別のIDにしてください。',own:'この名前とIDは、すでに登録されています。自分の登録なら「登録済み」からログインしてください。',none:'この名前とIDの組み合わせは見つかりません。「新しく登録する」を選んでください。',name:'名前は1〜12文字で入れてください（< > は使えません）。',id:'IDは半角のローマ字と数字で、4〜16文字にしてください。',net:'ランキングにつながりませんでした。通信を確かめて、もう一度お試しください。',bad:'登録できませんでした。もう一度お試しください。'},
 me:()=>LS.get('ikinobi-me',null),setMe:m=>LS.set('ikinobi-me',m)};
}
