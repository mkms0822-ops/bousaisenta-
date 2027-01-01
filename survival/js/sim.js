// 体調・時間・出来事の計算
{
const {clamp,lerp}=G,H=60;
G.newState=(scn,gender,age=2,mode=3)=>{const c=G.SCN[scn],inv={};G.START.forEach(i=>inv[i]=1);if(gender=='female'){inv.sanitary=1;inv.cosme=1}
 return{v:1,scn,gender,age,mode,res:{},sup:{},stash:{home:{},gym:{}},helped:0,helpers:0,soc:0,team:20,solve:20,ops:0,opsN:0,tr:0,wcN:0,clot:0,clotMax:0,hyg:0,sl:{},meal:{},overM:0,tankHome:0,user:null,season:c.season,h0:c.h0,T:0,st:{hp:100,mind:82,will:88,food:c.season=='winter'?58:74,water:78,temp:36.6},inv,ml:250,tank:0,toilet:20,
 money:{10000:1,5000:0,1000:5,500:1,100:4,10:2,5:1,1:2},phone:50,air:false,lamp:false,mob:10000,radio:{on:false,lv:5,log:[],i:0,new:0},flags:scn=='winter'||scn=='summer'?{}:{shoes:1},worn:{},taken:{},cool:{},
 log:[],hist:[],done:{},area:c.area,x:0,z:0,yaw:0,speed:1,step:0,phase:'intro',still:0,meet:null,seen:{},calls:0,msgs:[],sns:{},cart:{},walk:0}};
const S=()=>G.S;
G.phOn=s=>s.phone>0&&!s.off;G.online=s=>s.T>=720&&G.phOn(s)&&!s.air;
G.hour=T=>(G.S.h0+T/60)%24;G.dayN=T=>Math.floor((G.S.h0+T/60)/24)+1;
G.clock=T=>{const m=Math.floor(G.S.h0*60+T);return`${Math.floor(m/60)%24}:${String(m%60).padStart(2,'0')}`};
G.moneySum=s=>Object.entries(s.money).reduce((a,[k,v])=>a+k*v,0);
G.coin=(s,v)=>(s.money[v]||0)>0;
// お釣りの出ない支払い：いちばん払いすぎない組み合わせ
G.payPlan=(s,amt)=>{const D=[10000,5000,1000,500,100,10,5,1];let best=null;const f=(i,left,use)=>{if(left<=0){const o=-left;if(!best||o<best.over)best={over:o,use:{...use}};return}if(i>=D.length)return;const n=Math.min(s.money[D[i]]||0,Math.ceil(left/D[i]));for(let q=n;q>=0;q--){use[D[i]]=q;f(i+1,left-q*D[i],use)}use[D[i]]=0};f(0,amt,{});return best};
G.pay=(s,amt)=>{const p=G.payPlan(s,amt);if(!p)return null;for(const k in p.use)s.money[k]-=p.use[k];return p};
G.isLight=()=>{const h=G.hour(G.S.T),w=G.S.season=='winter';return w?h>6.4&&h<17.4:h>4.8&&h<18.9};
G.weather=T=>{const s=G.S,bump=(a,b,c,d)=>G.smooth(a,b,T)*(1-G.smooth(c,d,T));
 if(s.season=='winter'){const q=Math.max(bump(400,440,640,690),bump(1230,1290,1560,1620),bump(3000,3060,3420,3500),bump(6900,6960,7500,7600));return{cloud:Math.max(.35,q),wet:q,kind:'snow',n:q>.35?'雪':q>.1?'くもり':G.isLight()?'くもり':'くもり'}}
 const q=Math.max(bump(170,195,255,285),bump(3050,3080,3160,3200),bump(5900,5930,6400,6460));return{cloud:Math.max(.18,q),wet:q,kind:'rain',n:q>.35?'雷雨':q>.08?'くもり':'晴れ'}};
G.outTemp=T=>{const h=G.hour(T),s=G.S;return s.season=='winter'?2+4.2*Math.max(0,Math.cos((h-14)/12*Math.PI))-(h>2&&h<8?1.2*Math.sin((h-2)/6*Math.PI):0)-(h>18||h<2?.6:0):s.season=='summer'?31+4.2*Math.cos((h-13.5)/12*Math.PI)-G.weather(T).wet*4:20};
G.airTemp=()=>{const s=G.S,o=G.outTemp(s.T),k=Math.exp(-s.T/420);
 if(s.area=='home')return s.season=='winter'?o+3+(s.flags.sealed?3:0)+13*Math.exp(-s.T/280):o+1-8*Math.exp(-s.T/90);
 if(s.area=='gym')return o+(s.season=='winter'?3.5:-1.5);if(s.area=='train')return o+(s.x>14?4:1);if(s.area=='mall'||s.area=='konbini')return o+(s.season=='winter'?3:-2.5);return o};
G.effTemp=(moving,rest)=>{const s=G.S,w=s.worn,out=G.outdoor(),win=s.season=='winter';let e=G.airTemp()+(moving?4:0);
 if(win){e+=(w.coat?8:0)+(w.paper?4.5:0)+(w.poncho?(out?3:1.5):0)+(w.knit?2:0)+(w.towel?1.5:0)+(w.wrap?1.5:0)+(w.foil?3:0)+(w.blanket?(rest?7:3.5):0)+2;if(rest)e+=s.flags.bedding||s.area=='gym'?4:(s.flags.nearbed?2:-2);if(out)e-=2;const wet=out?G.weather(s.T).wet:0;if(wet>.3&&!w.poncho&&!w.umb)e-=5}
 else{if(out&&G.isLight()){const sun=1-G.weather(s.T).cloud;e+=2.5*sun-(w.umb?4:0)-(w.hat?2:0)}if(w.wet>s.T)e-=4.5;if(s.flags.fan&&!moving)e-=1.2;if(rest)e-=1.5}return e};
G.outdoor=()=>S().area=='town'||S().area=='mallroof'||(S().area=='train'&&S().x<14);
// かばんの重さ（kg）
G.WT={phone:.2,radio:.2,wallet:.1,iccard:0,umbrella:.3,mobat:.25,cable:.05,hanky:0,pen:.2,tissue:.05,sanitary:.1,cosme:.2,newspaper:.3,cardboard:.8,polybag:.03,wrap:.3,foil:.2,tape:.2,scissors:.1,towel:.15,blanket:1.4,coat:0,knit:.1,sneaker:0,tote:.1,uchiwa:.05,tea:1.1,bread:.35,banana:.15,choco:.05,tuna:.1,noodle:.1,onigiri:.11,rice:.1,water5:.52,ice:.3,battery:.05,candle:.4,hazmap:.03,medkit:.35,tp:.15,petb:.03,bucket:.5,book:.2,umbbag:.01,floormap:.02,alumi:.06,ktoilet:.08,lantern:.3,hat:.1};
G.weight=()=>{const s=G.S;let w=s.ml/1000+s.tank;for(const i in s.inv)w+=(G.WT[i]??.2)*s.inv[i];return w};
G.over=()=>Math.max(0,G.weight()-G.AG().cap);
G.fx=(f={})=>{const t=G.S.st;for(const k in f)t[k]=k=='temp'?clamp(t.temp+f[k],33,42):clamp(t[k]+f[k],0,100)};
// 時間を dm 分進める
G.step=(dm,o={})=>{
 const s=G.S,t=s.st,h=dm/60,w=s.season=='winter',out=G.outdoor(),light=G.isLight()||(G.powered(s.T)&&s.area=='home')||(s.T>1500&&s.area=='gym'),a=G.AG();if(s.over)return;
 s.T+=dm;
 const e=G.effTemp(o.moving,o.rest);let tg=36.6;if(e<17)tg-=(17-e)*.2;else if(e>31)tg+=(e-31)*.2;if(t.water<20&&!w)tg+=.5;if(w)tg=Math.min(tg,36.9);tg=36.6+(tg-36.6)*a.tmp;
 t.temp+=(tg-t.temp)*(1-Math.exp(-h*(Math.abs(tg-36.6)<.2?1.4:.62)));
 t.water-=h*(w?2.7:(e>33?6.4:3.8))*(o.moving?1.35:1)*(o.rest?.75:1);t.food-=h*(o.rest?1.5:2.3)*(w&&e<14?1.2:1);
 t.will+=h*(o.rest?(10+(s.flags.bedding||s.area=='gym'?3:0))*a.rec*(s.area=='gym'&&s.T>900&&!s.flags.quiet?.8:1):-1.1*a.sta);if(t.food<12||t.water<15)t.will-=h*2.5;
 t.mind+=h*(o.rest?1.5*(s.area=='gym'&&s.T>900&&!s.flags.quiet?.6:1):-1.15*a.md)+(s.flags.met&&s.area=='gym'?h*.5:0)-(light||s.lamp?0:h*.7)+(s.radio.on?h*(s.radio.ch||s.radio.song?1.1:.35):0)-(s.T<60?h*3:0);
 let d=0;if(t.temp<35.2)d-=(35.2-t.temp)*7+1.5;if(t.temp>38.3)d-=(t.temp-38.3)*11+2.5;if(t.water<15)d-=4;if(t.water<=0)d-=5;if(t.food<=0)d-=2.4;if(t.mind<=5)d-=1.2;d*=a.dmg;if(!d)d=(o.rest?2.1:.35)*a.rec;t.hp+=d*h;
 for(const k of['hp','mind','will','food','water'])t[k]=clamp(t[k],0,100);t.temp=clamp(t.temp,33,42);
 s.toilet=Math.min(100,s.toilet+h*5.5*a.wc*(o.rest?.7:1));
 if(s.toilet>70&&(s.cool.wcT||0)<s.T&&s.phase=='free'){s.cool.wcT=s.T+150;G.UI.toast('トイレに行きたい','飲むほど近くなる。行くだけでも、体力を使う。')}
 const ov=G.over();if(ov>0&&o.moving){s.overM+=dm;t.will-=h*ov*2.2*a.sta;t.hp-=h*ov*.8*a.sta}
 s.clot=clamp(s.clot+h*((s.still>130&&!o.rest?5:o.rest&&s.still>300?1.6:-1)*a.clot+(t.water<30?2.2:0)+(s.toilet>90?1.5:0))-(o.moving?h*14:0),0,100);s.clotMax=Math.max(s.clotMax,s.clot);if(s.clot>=75&&(s.cool.clot||0)<s.T){s.cool.clot=s.T+200;G.UI.toast('ふくらはぎが、はれて痛む','エコノミークラス症候群の危険がある。歩く、足首を回す、水を飲む。',1);t.hp-=6*a.dmg}
 {const hh=G.hour(s.T);if(o.rest&&(hh>=21||hh<6.5)){const k=Math.floor((s.h0*60+s.T-720)/1440);s.sl[k]=(s.sl[k]||0)+dm}}s.still=o.moving?Math.max(0,s.still-dm*6):s.still+dm;
 if(s.off)s.lamp=false;else s.phone=Math.max(0,s.phone-h*(s.air?1:2)-(s.lamp?h*6:0));if(s.phone<=0)s.lamp=false;
 if(s.radio.on){s.radio.lv-=h*(s.radio.ch||s.radio.song?.7:.5);if(s.radio.lv<=0){s.radio.lv=0;s.radio.on=false;G.UI&&G.UI.toast('ラジオの電池が切れた','時計やマウスの単3電池が使えるかもしれない。')}}
 while(s.radio.i<G.RADIO.length&&G.RADIO[s.radio.i][0]<=s.T){const m=G.RADIO[s.radio.i++];if(s.radio.on)G.radioGet(m,0)}
 if(!s.hist.length||s.T-s.hist[s.hist.length-1][0]>=20)s.hist.push([s.T,t.hp,t.mind,t.will,t.food,t.water,t.temp].map(v=>Math.round(v*10)/10));
 if(G.powered(s.T)&&s.area=='home'&&!s.off&&s.phone<100)s.phone=Math.min(100,s.phone+h*30);
 for(const[m,p]of G.SHAKES)if(s.T>=m&&!s.done['s'+m]&&s.phase=='free'){s.done['s'+m]=1;if(s.T-m<30){G.shake(p,9);G.UI.toast('余震',s.area=='home'&&!s.flags.shelfmove?'倒れた棚が、また音を立てた。':'頭を守り、収まるのを待つ。');G.fx({mind:-2})}}
 const L=G.warning(s.T),pw=G.warning(s.T-dm);if(L&&pw&&L[0]!=pw[0]&&(s.radio.on||G.online(s)))G.UI.toast(L[0]+'に切り替わった','低い土地には、まだ戻らない。');
 for(const[a]of G.WAVES)if(s.T>=a-6&&!s.done['w'+a]){s.done['w'+a]=1;if(s.T<a+4&&G.lowPlace())G.UI.toast('海の方から、地鳴りのような音がする','いますぐ、高い所へ。',1)}
 if(!s.over&&s.phase=='free'){if(G.lowPlace()&&G.seaLevel(s.T)>G.groundY()+.18)return G.finish('tsunami');if(t.hp<=0)return G.finish('dead');if(s.T>=G.END())return G.finish('end')}
};
G.groundY=()=>{const s=G.S,a=G.areas[s.area];return a?a.yf(s.x,s.z):99};
G.lowPlace=()=>['town','konbini','mall'].includes(G.S.area)&&G.groundY()<4.4;
G.radioGet=(m,rep)=>{const s=G.S;if(s.radio.log.some(l=>l[0]==m[0]))return;s.radio.log.push([m[0],Math.round(s.T)]);s.radio.log.sort((a,b)=>a[0]-b[0]);s.radio.new++;if(m[1]=='道路情報'||m[1]=='土砂災害に注意')G.revealAll();G.musicDuck();G.UI&&G.UI.radioAlert(m,rep)};
G.radioToggle=()=>{const r=G.S.radio;if(r.lv<=0){G.UI.toast('電池がない','単3電池を2本、見つけよう。');return}r.on=!r.on;G.snd('click');if(r.on){const a=G.RADIO.filter(m=>m[0]<=G.S.T).slice(-3);a.forEach(m=>G.radioGet(m,1));if(!a.length)G.UI.toast('ラジオをつけた','まだ、詳しい情報は流れてこない。')}G.UI.hud()};
G.revealAll=()=>{for(const k of['fis','house','fire','slide','wire','fis2'])G.S.seen[k]=1};
G.BLOCKED=[['fis',0,-38,'大きな亀裂'],['house',60,-46,'倒壊家屋'],['fire',-60,-40,'火災'],['slide',0,-178,'土砂崩れ'],['wire',-60,82,'切れた電線'],['fis2',-120,28,'亀裂']];

// まとまった時間を進める。出来事が起きたら途中で止まる
G.advance=(min,o={})=>{const s=G.S;let i=0;while(i<min&&!s.over){const d=Math.min(1,min-i);G.step(d,o);i+=d;if(o.stop&&(G.dueEvent()||s.done._wake!=null)){s.done._wake=null;break}}return i};
G.dueEvent=()=>{const s=G.S;if(s.phase!='free'||s.over)return null;for(const e of G.EVENTS)if(!s.done[e.id]||e.rep){let k=false;try{k=e.at(s)}catch(_){ }if(k)return e}
 return null};
// 選択肢・使い方の共通の実行
G.optState=(o)=>{const s=G.S;if(s.age===0&&s.phase=='free'&&o.ok===0&&((o.fx&&o.fx.hp<=-12)||(o.sc&&o.sc.hp<=-20)))return'10代前半では、危険なのでできない';if(o.need){if(o.need.hp&&s.st.hp<o.need.hp)return'体力が足りない。先に休む';if(o.need.will&&s.st.will<o.need.will)return'気力が足りない。先に休む'}if(o.of)for(const i of o.of)if(!(s.inv[i]>0))return'あと必要：'+G.ITEMS[i].n;if(o.use)for(const i in o.use)if((s.inv[i]||0)<o.use[i])return'あと必要：'+G.ITEMS[i].n;if(o.cond){const c=o.cond(s);if(c!==true)return typeof c=='string'?c:'いまはできない'}if(o.wear&&o.wear!='wet'&&s.worn[o.wear])return'もう身につけている';if(o.wear=='wet'&&s.worn.wet>s.T)return'まだ冷たい';if(o.flag&&typeof o.flag=='string'&&o.of&&s.flags[o.flag]&&o.flag!='fan')return'もう済んだ';const c=s.cool[o.t];if(c>s.T)return`あと${Math.ceil((c-s.T)/60)}時間ほどしてから`;return true};
G.run=(o,q)=>{const s=G.S,b={...s.st},ml=s.ml,tk=s.tank,ph=s.phone,T0=s.T;s.toastX=s.toastX||'';
 if(o.pre)o.pre(s);const msg=typeof o.m=='function'?o.m(s):o.m;
 if(o.use)for(const i in o.use){s.inv[i]-=o.use[i];if(s.inv[i]<=0)delete s.inv[i]}
 if(o.get)for(const i in o.get)s.inv[i]=(s.inv[i]||0)+o.get[i];
 if(o.sc){const a=G.AG(),c=o.sc;let hp=c.hp||0,w=c.will||0,m=c.mind||0;if(hp<0)hp*=.55+.45*a.sta;if(w<0)w*=a.sta;if(m<0)m*=a.md;
  if(o.work){const hungry=s.st.food<30,none=!G.hasFood(s);if(hungry||none&&s.st.food<55){const e=(a.k=='60'||a.k=='70'?26:a.k=='10b'?9:14)*(hungry?1:.5);hp-=e;s.toastX+=e>12?'　食べていない体に無理がかかり、目の前が暗くなった。':'　空腹で、力が入らなかった。'}}
  G.fx({hp,will:w,mind:m});if(c.temp)G.fx({temp:c.temp})}
 if(o.help)s.helped+=o.help;if(o.aid)s.helpers+=o.aid;if(o.soc)s.soc=Math.max(0,s.soc+o.soc);if(o.team)s.team=clamp(s.team+o.team,0,100);if(o.solve)s.solve=clamp(s.solve+o.solve,0,100);if(/手を|手当て|ふく|清潔|消毒/.test(o.t))s.hyg++;if(o.fx&&o.fx.food>6){const k=G.dayN(s.T);s.meal[k]=(s.meal[k]||0)+1}
 if(o.fx)G.fx(o.fx);if(o.phone)s.phone=clamp(s.phone+o.phone,0,100);
 for(const f of[].concat(o.flag||[]))s.flags[f]=1;if(o.wear){s.worn[o.wear]=o.wear=='wet'?s.T+110:1;G.dress&&G.dress()}
 if(o.meet)s.meet=o.meet;if(o.backup)s.flags.backup=1;if(o.cool)s.cool[o.t]=s.T+o.cool;
 if(o.min){if(o.work)for(let i=0;i<o.min&&!s.over;i+=60){G.advance(Math.min(60,o.min-i),{moving:false});s.still=0;s.clot=Math.max(0,s.clot-6)}else G.advance(o.min,{moving:false})}if(o.run)o.run(s);if(o.post)o.post(s);
 let rested=0;if(o.rest){s.flags.nearbed=1;rested=G.advance(o.rest,{rest:true,stop:true});s.flags.nearbed=0}
 if(o.ok>=0&&(o.w||q))s.log.push({T:T0,ok:o.ok,q:q||'',t:o.t.replace(/（[^）]*）$/,''),w:o.w||''});
 const d=[];const nm={hp:'体力',mind:'精神状態',will:'気力',food:'満腹',water:'水分'};if(!o.rest)for(const k in nm){const v=Math.round(s.st[k]-b[k]);if(Math.abs(v)>=2)d.push([nm[k],v])}const dt=Math.round((s.st.temp-b.temp)*10)/10;if(Math.abs(dt)>=.2)d.push(['体温',dt]);if(s.ml!=ml&&!o.rest)d.push(['飲み水ml',Math.round(s.ml-ml)]);if(s.tank!=tk)d.push(['生活用水L',Math.round((s.tank-tk)*10)/10]);if(s.phone-ph>3||s.phone-ph<-3)d.push(['スマホ%',Math.round(s.phone-ph)]);if(o.help)d.push(['助けた人',o.help]);if(o.aid)d.push(['助けてくれた人',o.aid]);if(o.soc)d.push(['社会貢献',o.soc]);
 const r={ok:o.ok,m:(msg||'')+(s.toastX||''),w:o.w,d,rested,full:!o.rest||rested>=o.rest-.5,get:o.get,t:o.t,o};s.toastX='';G.save();return r};

// ---- 保存 ----
G.save=()=>{try{if(G.S&&!G.S.over)localStorage.setItem('ikinobi1',JSON.stringify(G.S))}catch(e){}};
G.load=()=>{try{const s=JSON.parse(localStorage.getItem('ikinobi1'));return s&&s.v==1&&G.SCN[s.scn]?Object.assign(G.newState(s.scn,s.gender,s.age??2,s.mode||3),s):null}catch(e){return null}};
G.clearSave=()=>{try{localStorage.removeItem('ikinobi1')}catch(e){}};

// ---- いまの目標 ----
G.goal=()=>{const s=G.S,t=s.st,T=s.T,w=G.warning(T);
 if(G.lowPlace()&&T<360){const n=G.WAVES.find(a=>a[1]>T);return n?`高い所へ。自宅10階、モール屋上、高台小学校のどれかへ（あと約${Math.max(1,Math.round(n[0]-T))}分）`:'水が引くまで、高い所で待つ'}
 if(s.area=='train')return s.x>14?'先頭車両のはしごから降りる':'黄色い手すりの避難階段で、地上へ下りる';
 if(s.season=='winter'&&t.temp<35.9)return'体が冷えている。着る物を重ね、床から体を離す';if(s.season=='summer'&&t.temp>37.7)return'体が熱い。日陰に入り、ぬらした布で冷やす';
 if(t.water<30)return s.ml>0?'水を飲む（カバン→飲み水）':'飲み水を探す。受水槽、給水所';if(t.food<22)return'何か食べる';if(t.will<20)return'休む場所を見つけて横になる';
 if(s.area=='home'){if(!s.flags.shoes)return'割れたガラスから足を守る物を探す';if(s.season=='winter'&&!s.worn.coat)return'寒い。着る物を探す';if(!s.flags.breaker||!s.flags.gas)return'ガスの元栓とブレーカーを確かめる';if(s.toilet>45&&!s.inv.ktoilet)return'簡易トイレを作る（ポリ袋と紙）';if(!s.flags.waterbag)return'水を運べる入れ物を作る'}
 if(T<1080&&!G.lowPlace())return w&&T<540?'警報が解けるまで、高い所で体力と水を守る':'外へは玄関から出られる。水、給水所、通れる道を確かめる';
 if(T>=720&&!s.meet)return s.off&&s.phone>0?'スマホの電源を入れて、通信を確かめる':s.phone>0?`スマホで${G.kin()}と連絡を取り、会う場所を決める`:'公衆電話から171で伝言を残す';
 if(s.meet=='school'&&!s.flags.met){if(T<1860)return`発災33時間（${G.clock(1980)}）ごろ、高台小学校で${G.kin()}と会う。それまで体を守る`;return G.S.z<-245||s.area=='gym'?`高台小学校で、${G.kin()}を待つ`:'高台小学校へ向かう。東西どちらかの坂を使う'}
 if(s.meet&&!s.flags.met)return'待ち合わせの場所は、本当に安全だろうか。スマホか171で伝え直す';if(s.toilet>70)return'トイレに行く。我慢は体に悪い';if(G.over()>0)return`かばんが重すぎる（${G.weight().toFixed(1)}kg）。荷物を置いていく`;if(s.ops)return(s.cool.shift||0)>T?'次の当番まで、食べて、飲んで、眠る':'運営本部で、次の当番に入る（無理なら抜けてもいい）';if(!G.hasFood(s)&&T>2900)return'食べ物がない。避難所で物資か炊き出しを受け取る';if(G.openRes(s)&&T<1500)return'助けを呼ぶ声がする家がある。自分の体力と相談する';return`発災から${s.mode*24}時間を生き延びる`};
}
