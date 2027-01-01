// 室内：自宅10階、コンビニ、モール、電車、体育館
{
const H=G.hgt,PI=Math.PI,pick=(a,r)=>a[r()*a.length|0];
G.furn=[];                       // 地震で動く家具 {g,a:[x,y,z,rx,ry,rz],b:[...]}
const V3=(...a)=>new THREE.Vector3(...a);
G.buildInteriors=function*(sc){
  const T=G.town,winter=sc.season=='winter';G.lampMats=[];
  home(T,winter);yield .88;konbini(T);yield .9;mall(T,sc.id=='mall');yield .93;train(T);yield .95;gym(T);yield .97};
const AFT=G.after=[];             // 地震後だけ見える物
function fur(par,a,b,f){const g=new THREE.Group(),k=new G.Kit(g);k.round=.014;f(k);k.build();par.add(g);const o={g,a,b:b||a};G.furn.push(o);return o}
G.setQuake=t=>{// 0=前 1=後
  for(const o of G.furn){const e=t<=0?0:t>=1?1:t*t*(3-2*t),q=i=>o.a[i]+(o.b[i]-o.a[i])*e;o.g.position.set(q(0),q(1),q(2));o.g.rotation.set(q(3),q(4),q(5),'YXZ')}
  const d=t>=.6;for(const g of G.after)g.visible=d;G.post.visible=d;G.pre.visible=!d};

function home(T,winter){
  const X=13,Z=22.6,Y=G.homeY,g=G.homeG=new THREE.Group();g.position.set(X,Y,Z);T.add(g);
  const k=new G.Kit(g),rf=new THREE.Group();G.roofs.home.add(rf);rf.position.set(X,Y,Z);const rk=new G.Kit(rf);
  const A=new G.Area('home',12.4,20.9,47.2,34.4,.15,()=>Y,{r:.2});A.g.fill(1);const op=(x0,z0,x1,z1)=>A.rect(X+(x0+x1)/2,Z+(z0+z1)/2,x1-x0,z1-z0,0,-.2),bl=(x,z,w,d)=>A.rect(X+x,Z+z,w,d);
  const wc='#e9e4d9',WH=2.55;
  k.box('wood',4,-.02,5,8,.03,10,'#b98a5c');k.box('concrete',4,-.03,-.8,8,.02,1.6,'#a9a69f');k.box('concrete',4,-.03,10.75,8,.02,1.6,'#9f9c95');k.box('concrete',6.4,-.01,.65,1.5,.025,1.2,'#8b8780');k.box('floor',1.6,-.005,1.5,3.1,.02,2.9,'#dfe5e4');
  rk.box('plaster',4,WH,5,8,.12,10,'#efece4');rk.box('concrete',4,WH,10.8,8,.12,1.6,'#c8c4bc');
  // 壁
  k.box('plaster',.05,0,5,.1,WH,10,wc);k.box('plaster',7.95,0,5,.1,WH,10,wc);
  k.box('plaster',2.9,0,.05,5.8,WH,.12,wc);k.box('plaster',7.5,0,.05,1,WH,.12,wc);k.box('plaster',6.4,2.1,.05,1.2,WH-2.1,.12,wc); // 北。玄関 x5.8..7
  k.box('plaster',3.2,0,.35,.1,WH,.6,wc);k.box('plaster',3.2,0,2.35,.1,WH,1.3,wc);k.box('plaster',3.2,2.05,1.15,.1,WH-2.05,1.1,wc);k.box('plaster',1.6,0,3,3.2,WH,.1,wc); // 浴室・トイレ
  k.box('plaster',.55,0,9.98,1.1,WH,.12,wc);k.box('plaster',6.9,0,9.98,2.1,WH,.12,wc);k.box('plaster',3.5,2.15,9.98,4.8,WH-2.15,.12,wc);
  for(const[x,w]of[[2.3,2.4]]){k.box('glass',x+2.3,.05,9.98,w,2.1,.03,'#bcd6da');k.box('metal',x+1.12,.03,9.98,.06,2.12,.07,'#8d9292');k.box('metal',x+3.48,.03,9.98,.06,2.12,.07,'#8d9292')}k.box('metal',3.5,2.12,9.98,4.8,.06,.1,'#8d9292');
  for(const[x,z,w,d]of[[4,3.06,0,0]]);k.box('plain',4,0,.13,7.8,.08,.02,'#b8ad9b');k.box('plain',.12,0,6.5,.02,.08,7,'#b8ad9b');k.box('plain',7.88,0,5.5,.02,.08,9,'#b8ad9b');
  // 玄関扉（開いている）
  fur(g,[7,0,.05,0,PI,0],[7,0,.05,0,PI-1.45,0],q=>{q.box('plain',.6,0,0,1.18,2.08,.06,'#5a4636');q.p('cyl','metal',1.08,.95,-.06,.04,.2,.04,'#ccc')});
  // 共用廊下と階段
  k.box('metal',.1,0,-.8,.05,1.1,1.5,'#888');
  // 台所
  k.round=.012;const cb=(z,w)=>{k.box('gloss',.665,.1,z,.02,.7,w-.02,'#d8d0c0');k.box('metal',.685,.72,z,.014,.014,w*.5,'#b9bdbe')};
  k.box('plain',.34,0,4.5,.56,.1,2.44,'#3a3833');k.box('gloss',.34,.1,4.5,.62,.74,2.5,'#c9c0ae');for(const z of[3.56,4.18,4.8,5.42])cb(z,.62);
  k.box('metal',.36,.84,4.5,.68,.035,2.54,'#c3c7c8');k.box('metal',.36,.7,4.0,.44,.02,.62,'#8f9698');for(const[x,z,w,d]of[[.36,3.68,.46,.02],[.36,4.32,.46,.02],[.13,4,.02,.64],[.59,4,.02,.64]])k.box('metal',x,.7,z,w,.178,d,'#aab0b2');k.box('plain',.36,.872,4,.42,.006,.6,'#6c7375');
  k.p('cyl','metal',.12,.875,4,.05,.03,.05,'#d9dddd');k.p('cyl','metal',.12,.9,4,.026,.22,.026,'#d9dddd');k.p('tor','metal',.2,1.12,4,.17,.17,.16,'#d9dddd');k.p('cyl','metal',.285,1.05,4,.024,.07,.024,'#d9dddd');k.box('metal',.12,.93,4.05,.02,.02,.09,'#d9dddd');
  k.box('gloss',.36,.876,5.12,.54,.014,.62,'#1b1d1e');for(const z of[4.96,5.28]){k.p('ring','metal',.34,.892,z,.17,.17,.4,'#4a4d4e',{rx:PI/2});for(let i=0;i<4;i++)k.box('metal',.34+Math.cos(i*PI/2)*.065,.89,z+Math.sin(i*PI/2)*.065,.07,.012,.012,'#3a3c3d',{ry:-i*PI/2});k.p('bolt','gloss',.63,.79,z,.045,.03,.045,'#26292a',{rz:-PI/2})}
  k.p('pail','gloss',.34,.9,5.28,.23,.15,.23,'#b8432e');k.p('cap2','gloss',.34,1.045,5.28,.235,.02,.235,'#a43a27');k.p('sph','plain',.34,1.075,5.28,.035,.03,.035,'#1a1a1a');k.box('plain',.34,1.0,5.44,.03,.02,.12,'#1a1a1a');
  k.p('vase','metal',.33,.9,4.96,.17,.12,.17,'#cfd3d4');k.p('ring','plain',.33,1.03,4.96,.13,.14,.3,'#222');k.p('sph','metal',.33,1.02,4.96,.16,.05,.16,'#cfd3d4');
  k.box('wood',.22,.878,4.52,.3,.02,.24,'#c39a68');k.p('vase','plain',.17,.878,3.5,.12,.17,.12,'#e8e2d4');for(let i=0;i<5;i++)k.p('cap','wood',.17+Math.cos(i*1.3)*.025,1.12,3.5+Math.sin(i*1.3)*.025,.014,.12,.014,['#b98a5c','#8d6b48','#cfd3d4'][i%3],{rx:(i-2)*.09,rz:Math.cos(i)*.12});
  k.box('gloss',.21,1.62,4.5,.38,.74,2.5,'#d8d1c2');for(const z of[3.56,4.18,4.8]){k.box('gloss',.41,1.64,z,.018,.7,.6,'#e2dbcc');k.box('metal',.425,1.68,z+.2,.012,.012,.12,'#b9bdbe')}k.box('metal',.3,1.52,5.42,.5,.11,.62,'#a3a9ab');k.box('metal',.22,1.63,5.42,.3,.5,.6,'#b3b8ba');for(let i=0;i<4;i++)k.box('plain',.3,1.516,5.22+i*.13,.4,.006,.09,'#6c7274');
  for(let j=0;j<5;j++)for(let i=0;i<17;i++)k.box('gloss',.108,.9+j*.125,3.31+i*.147,.006,.118,.14,(i+j)%7?'#eef0ec':'#cfdad6');
  k.box('fabric',.71,.45,4.45,.012,.3,.22,'#d9a44e');
  // 浴室・トイレ・洗面
  const Wt='#f4f5f2';k.round=.05;k.box('gloss',.55,0,1.18,.9,.56,.1,Wt);k.box('gloss',.55,0,2.86,.9,.56,.1,Wt);k.box('gloss',.15,0,2.02,.1,.56,1.7,Wt);k.box('gloss',.97,0,2.02,.1,.56,1.7,Wt);k.round=.01;k.box('gloss',.55,.05,2.02,.76,.02,1.6,Wt);k.box('win',.55,.34,2.02,.74,.012,1.6,'#86b4bd');
  k.box('gloss',.55,.565,2.55,.84,.03,.62,'#dfe4e1');k.p('cyl','metal',.14,.95,1.7,.03,.12,.03,'#d3d7d8',{rz:-PI/2});k.p('cap2','metal',.24,1.7,1.5,.13,.03,.13,'#d3d7d8',{rz:.5});k.p('cyl','metal',.13,.95,1.5,.018,.85,.018,'#d3d7d8');
  k.push(2.45,0,2.35);k.p('vase','gloss',0,0,-.02,.27,.34,.34,Wt);k.p('bowl','gloss',0,.14,-.03,.4,.24,.5,Wt);k.p('ring','gloss',0,.395,-.04,.37,.47,.85,'#fbfbf8',{rx:PI/2});k.p('cyl','win',0,.27,-.04,.24,.01,.3,'#8fb8c2');k.round=.04;k.box('gloss',0,.36,.3,.4,.44,.18,Wt);k.box('gloss',0,.79,.3,.42,.035,.2,'#fafaf6');k.box('gloss',0,.41,.17,.35,.42,.03,'#fafaf6',{rx:-.16});k.round=.01;k.p('bolt','metal',.215,.7,.3,.04,.03,.04,'#cfd3d4',{rz:-PI/2});k.pop();
  k.box('metal',3.12,.85,2.15,.02,.02,.16,'#cfd3d4');k.p('jar','plain',3.07,.8,2.1,.11,.11,.11,'#fbfaf6',{rx:PI/2});
  k.box('gloss',1.75,.02,.36,.66,.66,.42,'#d8d1c2');k.box('plain',1.75,.05,.572,.006,.6,.004,'#8c8577');for(const x of[1.7,1.8])k.box('metal',x,.36,.58,.012,.12,.014,'#b9bdbe');k.box('gloss',1.75,.68,.38,.72,.05,.48,Wt);k.p('bowl','gloss',1.75,.66,.4,.44,.12,.34,'#e6ebe9');k.p('cyl','metal',1.75,.73,.2,.03,.16,.03,'#d9dddd');k.box('metal',1.75,.87,.26,.026,.022,.14,'#d9dddd');k.box('gloss',1.75,1.1,.13,.66,.85,.05,'#cfc7b7');k.box('win',1.75,1.13,.16,.6,.79,.006,'#a9bcc0');k.p('pet','gloss',2.0,.73,.24,.06,.16,.06,'#5fa8a0');k.p('cup','gloss',1.5,.73,.25,.07,.09,.07,'#d98a6a');k.p('cap','gloss',1.5,.83,.25,.01,.09,.01,'#3f8a66',{rz:.2});
  k.box('fabric',2.5,1.0,.13,.36,.6,.03,'#c9b7a2');k.box('metal',2.5,1.6,.14,.46,.02,.03,'#cfd3d4');
  // 洗濯機
  k.round=.03;k.box('gloss',2.75,0,.42,.56,.92,.54,'#e9ebe8');k.round=.008;k.p('ring','metal',2.75,.48,.695,.4,.4,.7,'#b9bdbe');k.p('cyl','win',2.75,.48,.688,.33,.012,.33,'#26323a',{rx:PI/2});k.box('gloss',2.75,.8,.692,.5,.09,.006,'#cfd5d5');k.p('bolt','metal',2.9,.845,.694,.05,.02,.05,'#e6e8e8',{rx:PI/2});
  // 作り付けの収納・分電盤・靴箱
  k.box('gloss',7.55,0,2.9,.7,2.3,2,'#d5cbb8');for(const z of[2.41,3.39]){k.box('gloss',7.19,.05,z,.022,2.2,.95,'#e0d7c5');k.box('metal',7.17,.95,z+(z<3?.38:-.38),.02,.26,.02,'#a9a08e')}
  k.box('gloss',5.3,1.72,.17,.5,.36,.1,'#f0eee8');for(let i=0;i<8;i++){k.box('plain',5.11+i*.055,1.82,.224,.04,.15,.012,'#33373a');k.box('plain',5.11+i*.055,1.9,.232,.016,.035,.014,'#e8e6e0')}
  k.box('wood',7.6,0,.62,.55,.95,1.0,'#a98660');for(const z of[.38,.86])k.box('wood',7.325,.05,z,.02,.85,.46,'#b7936b');k.p('vase','gloss',7.6,.95,.45,.14,.2,.14,'#5f8a94');for(let i=0;i<6;i++)k.p('ico','leaf',7.6+Math.cos(i)*.07,1.25+i*.03,.45+Math.sin(i)*.07,.13,.12,.13,'#6b8a4e');k.label('art',7.88,1.55,.75,.42,.42,{ry:-PI/2});
  // 壁の物・エアコン・敷物
  k.round=.03;k.box('gloss',.26,2.1,8.2,.22,.29,.86,'#f3f2ee');k.round=.006;k.box('plain',.375,2.13,8.2,.006,.035,.78,'#8d9292');k.box('glow',.374,2.3,8.5,.004,.012,.012,'#3a4a42');
  k.box('wood',.12,1.45,7.05,.03,.5,.5,'#6e4f35');k.label('art',.137,1.7,7.05,.44,.44,{ry:PI/2});k.label('cal',.107,1.55,5.98,.34,.34,{ry:PI/2});
  k.label('rug',3.7,.006,8.15,2.6,2.0,{rx:-PI/2});for(const z of[1,-1])for(let i=0;i<44;i++)k.box('fabric',2.42+i*.0595,.002,8.15+z*1.03,.012,.004,.07,'#d9d2c0');
  k.box('gloss',7.87,1.0,7.4,.02,.12,.08,'#f3f2ee');k.box('gloss',3.27,1.1,.55,.02,.12,.08,'#f3f2ee');
  // カーテン
  k.p('drape','double',1.4,.05,9.82,.62,2.16,.12,'#8ea599');k.p('drape','double',5.62,.05,9.82,.62,2.16,.12,'#8ea599');for(const x of[1.4,5.62])k.box('fabric',x,.95,9.82,.5,.05,.15,'#6f8479');k.p('cyl','metal',1,2.24,9.82,.03,5.1,.03,'#6b5a46',{rz:-PI/2});
  // バルコニー
  k.box('concrete',4,0,11.55,8,.35,.1,'#d9d4ca');for(let i=0;i<14;i++)k.box('metal',.3+i*.57,.35,11.55,.04,.75,.04,'#e3e1da');k.box('metal',4,1.08,11.55,8,.07,.09,'#e3e1da');k.box('plain',7.2,.02,10.7,.9,.7,.36,'#dcdcd6');k.p('cyl','plain',7,.36,10.9,.5,.03,.5,'#777',{rx:PI/2});
  // ---- 動く家具 ----
  fur(g,[6.75,0,8.3,0,0,0],[6.55,0,8.15,0,.08,0],q=>{q.round=.03;q.box('wood',0,.1,0,1.28,.2,2.12,'#8a6442');for(const x of[-.56,.56])for(const z of[-.98,.98])q.box('wood',x,0,z,.08,.12,.08,'#5f432b');q.box('wood',0,.1,-1.08,1.3,.86,.07,'#7d5b3c');q.box('wood',0,.52,-1.035,1.1,.34,.03,'#94704c');q.p('soft','fabric',0,.38,.02,1.22,.24,2.08,'#f3f1ea');q.p('quilt','double',.0,.43,.36,1.5,.14,1.75,winter?'#6d849a':'#b9d0d3');q.p('soft','fabric',.02,.55,-.36,1.2,.09,.3,winter?'#e6e2d6':'#f4f2ec');q.p('soft','fabric',-.02,.57,-.77,.72,.17,.42,'#fbfaf5',{ry:.05});q.p('soft','fabric',.12,.64,-.62,.36,.14,.32,'#c98a5a',{ry:.4,rx:-.4})});
  fur(g,[7.72,0,5.4,0,-PI/2,0],[7.55,.14,5.35,1.45,-PI/2,0],q=>{for(const x of[-.46,.46])q.box('wood',x,0,0,.035,1.98,.3,'#7b5a3c');q.box('wood',0,.02,-.14,.92,1.94,.012,'#5b412b');q.box('wood',0,0,.0,.92,.05,.3,'#6e4f35');for(let i=0;i<6;i++)q.box('wood',0,.05+i*.375,0,.92,.028,.3,'#7b5a3c');for(let i=0;i<5;i++){const n=i%2;for(let j=0;j<(n?1:2);j++){const x=n?.12:-.24+j*.42,w=.36;q.box('plain',x,.08+i*.375,-.01,w,.27,.2,'#e9e2d0');q.label('spine',x,.215+i*.375,.0915,w,.268)}if(n){q.p('vase','gloss',-.26,.08+i*.375,.03,.13,.18,.13,'#b8593f');q.box('gloss',-.1,.08+i*.375,.02,.03,.2,.16,'#e6e2d6');q.label('art',-.1,.18+i*.375,.03,.14,.14,{ry:.5})}}});
  fur(g,[.42,0,8,0,PI/2,0],[.5,0,7.95,0,PI/2+.1,0],q=>{for(const x of[-.7,.7])for(const z of[-.15,.15])q.box('wood',x,0,z,.05,.08,.05,'#3f2c1d');q.box('wood',0,.07,0,1.6,.35,.42,'#7d5a3d');for(const x of[-.52,.52]){q.box('wood',x,.1,.212,.5,.29,.014,'#8e6847');q.p('sph','metal',x+(x<0?.18:-.18),.25,.225,.03,.03,.03,'#cbb27a')}q.box('plain',0,.1,.205,.5,.29,.01,'#241a13');q.box('gloss',0,.12,.17,.36,.06,.22,'#1c1f20');q.box('glow',.13,.145,.284,.012,.012,.002,'#3a4a42')});
  fur(g,[.45,.42,8,0,PI/2,0],[1.35,.06,7.9,1.5,PI/2+.2,0],q=>{q.round=.012;q.box('gloss',0,.08,0,1.26,.74,.035,'#17191a');q.box('plain',0,.2,-.03,.7,.4,.04,'#222526');q.label('tvb',0,.455,.0185,1.22,.69);q.box('plain',0,.02,-.01,.09,.1,.05,'#1a1c1d');q.box('gloss',0,0,0,.52,.02,.24,'#1f2223');q.box('metal',0,.088,.0186,.08,.01,.002,'#8f9495')});
  fur(g,[3.6,0,8.1,0,0,0],[3.75,0,8.3,0,.35,0],q=>{q.round=.02;if(winter)q.p('quilt','double',0,.2,0,1.95,.34,1.6,'#a2453a');q.box('wood',0,.36,0,1.06,.05,.78,'#a5764a');q.box('wood',0,.345,0,.94,.03,.66,'#7c5633');for(const x of[-.44,.44])for(const z of[-.3,.3])q.box('wood',x,0,z,.06,.36,.06,'#7c5633');q.p('cup','gloss',.32,.41,-.18,.08,.085,.08,'#e8e2d4');q.p('ring','gloss',.37,.455,-.18,.05,.06,.3,'#e8e2d4');q.box('plain',-.3,.41,-.2,.06,.022,.19,'#2a2d2f',{ry:.3});for(let i=0;i<6;i++)q.p('cyl','plain',-.3+(i%2-.5)*.022,.432,-.24+(i>>1)*.03,.012,.004,.012,'#9aa0a2')});
  if(!winter)for(const[x,z,c]of[[2.75,8.9,'#c98a5a'],[4.75,7.35,'#5f7f8a']]){k.p('soft','fabric',x,.07,z,.52,.14,.52,c,{ry:x})}else k.p('soft','fabric',2.55,.07,9.0,.52,.14,.52,'#5f7f8a',{ry:.5});
  fur(g,[4.4,0,4.9,0,0,0],[4.4,0,4.9,0,.05,0],q=>{q.round=.022;q.box('wood',0,.69,0,1.42,.045,.88,'#b98957');q.box('wood',0,.61,0,1.22,.08,.66,'#a57a4c');for(const x of[-.63,.63])for(const z of[-.36,.36])q.box('wood',x,0,z,.07,.69,.07,'#9a7046');q.push(.42,.735,.2,-.35);q.round=.006;q.box('metal',0,0,0,.33,.014,.23,'#b3b8ba');q.label('kb',0,.0148,0,.31,.21,{rx:-PI/2});q.box('metal',0,.005,-.145,.33,.225,.008,'#a5abad',{rx:-.32});q.label('tvb',0,.115,-.176,.31,.2,{rx:-.32});q.pop();q.p('vase','gloss',.02,.735,-.22,.11,.13,.11,'#e8e2d4');for(let i=0;i<5;i++)q.p('ico','leaf',.02+Math.cos(i*1.3)*.05,.93+i*.02,-.22+Math.sin(i*1.3)*.05,.09,.09,.09,i%2?'#d9a9b0':'#7f9a5c')});
  const ch=q=>{q.round=.014;q.box('wood',0,.41,0,.43,.035,.42,'#a87c50');q.p('soft','fabric',0,.462,.01,.38,.05,.37,'#7f948c');for(const x of[-.18,.18]){q.box('wood',x,0,.17,.036,.41,.036,'#94693f');q.box('wood',x,0,-.18,.036,.88,.036,'#94693f',{rx:-.04})}for(const y of[.6,.7,.8])q.box('wood',0,y,-.195,.34,.05,.018,'#a87c50');for(const z of[-.17,.17])q.box('wood',0,.2,z,.34,.024,.02,'#94693f')};
  fur(g,[4,0,4.2,0,0,0],[3.3,.2,3.75,-1.5,.6,0],ch);fur(g,[4.8,0,5.7,0,PI,0],[5.3,.0,6.3,0,2.2,0],ch);
  fur(g,[.45,0,6.3,0,PI/2,0],[.85,0,6.2,0,PI/2-.25,0],q=>{q.round=.03;q.box('plain',0,0,-.01,.58,.05,.58,'#3a3d3e');q.box('gloss',0,.05,-.02,.62,1.72,.6,'#d9dcda');q.box('gloss',0,1.12,.295,.612,.64,.05,'#e6e9e7');q.box('gloss',0,.44,.295,.612,.665,.05,'#e6e9e7');q.box('gloss',0,.07,.295,.612,.355,.05,'#e6e9e7');q.round=.01;for(const[y,h]of[[1.16,.4],[.68,.38],[.3,.08]]){q.box('metal',-.25,y,.345,.022,h,.022,'#b3b9ba');}q.label('haz',.12,1.5,.3215,.2,.15);q.box('gloss',.06,1.57,.323,.02,.02,.012,'#c3341f');q.box('gloss',.18,1.57,.323,.02,.02,.012,'#2f6b8a');q.label('cal',.08,1.27,.3215,.13,.13);q.box('gloss',.12,1.32,.323,.02,.02,.012,'#3f8a66');q.label('p5',-.06,1.42,.3215,.08,.08,{rz:.1})});
  fur(g,[7.7,0,.0+4.2+.45,0,-PI/2,0],[7.7,0,4.62,0,-PI/2,0],q=>{});
  fur(g,[2.2,0,3.32,0,0,0],[2.25,.13,3.6,1.42,.05,0],q=>{q.box('wood',0,0,0,.92,1.72,.36,'#a5845d');q.box('wood',0,1.7,.005,.96,.035,.4,'#8d6e4a');for(const x of[-.225,.225]){q.box('wood',x,.82,.184,.435,.84,.014,'#b4926a');q.box('win',x,.88,.189,.34,.72,.01,'#5f7276');q.p('sph','metal',x*.12,1.2,.205,.026,.026,.026,'#cbb27a');q.box('wood',x,.06,.184,.435,.5,.014,'#b4926a');q.box('wood',x,.09,.19,.35,.42,.008,'#a5845d');q.p('sph','metal',x*.12,.34,.205,.026,.026,.026,'#cbb27a')}for(const y of[.6])for(const x of[-.225,.225]){q.box('wood',x,y,.184,.435,.2,.014,'#b4926a');q.p('sph','metal',x,y+.1,.205,.026,.026,.026,'#cbb27a')}});
  fur(g,[.42,.9,3.45,0,PI/2,0],[1.2,.02,3.6,0,2.2,.3],q=>{q.round=.02;q.box('gloss',0,.01,0,.48,.29,.36,'#d9dbd8');q.box('win',-.06,.045,.181,.31,.215,.008,'#14181a');q.box('metal',.115,.05,.2,.016,.2,.016,'#a9afb0');q.box('plain',.18,.05,.181,.09,.2,.006,'#33383a');q.box('glow',.18,.21,.185,.06,.022,.002,'#27302a');for(let i=0;i<9;i++)q.box('gloss',.155+(i%3)*.025,.08+(i/3|0)*.032,.185,.016,.018,.004,'#cfd3d3');for(const x of[-.2,.2])q.box('plain',x,0,0,.04,.015,.28,'#222')});
  // 照明
  const lp=G.lamp=new THREE.Group();lp.position.set(4,WH,7);rf.add(lp);const lk=new G.Kit(lp);lk.box('plain',0,-.5,0,.02,.5,.02,'#333');lk.p('lampS','double',0,-.74,0,.6,.3,.6,'#eee3cb');lk.p('sph','glow',0,-.68,0,.1,.12,.1,'#fff3d2');lk.p('cap2','plain',0,-.04,0,.12,.04,.12,'#eee');lk.build();
  // ---- 地震後の散らかり ----
  const a=new THREE.Group();g.add(a);AFT.push(a);const ak=new G.Kit(a),r=G.rng(12);ak.round=.006;
  for(let i=0;i<34;i++)ak.box('plain',5.2+r()*2,.02+r()*.12,4.4+r()*2.2,.15,.03+r()*.02,.21,pick(['#8a2f24','#d8cfb8','#2b4a63','#3f6248','#b98d3f','#e6e2d6'],r),{ry:r()*6,rx:(r()-.5)*.3});
  for(let i=0;i<70;i++)ak.box('gloss',1.1+r()*2,.01+r()*.02,3.7+r()*2,.03+r()*.1,.012,.03+r()*.08,pick(['#f2f0ea','#e8e4da','#7d9aa8','#dfe6e6'],r),{ry:r()*6,rx:(r()-.5)*.5});
  for(let i=0;i<26;i++)ak.box('win',1.4+r()*4.4,.01,9.2+r()*.6,.03+r()*.12,.008,.03+r()*.1,'#a5bcc0',{ry:r()*6});
  for(let i=0;i<9;i++)ak.p('quilt','double',5.6+r()*1.4,.03+r()*.03,1.6+r()*2.4,.55+r()*.35,.07,.45+r()*.35,pick(['#6d7d6a','#b8a98f','#3f4c5b','#8f5a4a','#ddd6c8'],r),{ry:r()*6});
  ak.p('plate','gloss',1.6,.01,4.9,.26,.03,.26,'#f2f0ea',{rx:.1});ak.p('bowl','gloss',2.0,.02,5.0,.14,.07,.14,'#5f8a94',{rx:.9});ak.p('cup','gloss',1.3,.045,5.35,.08,.09,.08,'#d98a6a',{rz:1.5});for(let i=0;i<10;i++)ak.label('book',5.3+r()*1.8,.045+i*.004,4.5+r()*2,.15,.21,{rx:-PI/2,ry:r()*6});ak.p('cyl','plain',2.7,.08,8.8,.2,.28,.2,'#8d5a3b',{rz:1.4});ak.p('ico','leaf',3.0,.12,8.9,.4,.3,.4,'#4b6b3a');ak.p('ico','soil',2.75,.02,8.7,.4,.06,.35,'#4a3a2b');
  // 壁のひび
  for(const[x,y,z,s]of[[.105,.8,7,1],[.105,1.2,6.3,.7],[7.89,1.1,7,-1]])for(let i=0;i<7;i++)ak.box('plain',x,y+i*.14,z+Math.sin(i*2.1)*.06+i*.04,.004,.17,.008,'#5b554b',{rx:Math.cos(i*2)*.5});ak.build();
  k.round=0;k.build();rk.build();
  op(3.35,.1,7.9,9.9);op(.1,3.1,7.9,9.9);op(.15,.15,3.15,2.95);op(5.95,-1.5,6.9,.5);op(-.4,-1.5,8,-.12);op(2.6,.45,4,1.95);op(1.15,9.3,3.5,11.4);op(.1,10.1,7.9,11.4);
  for(const b of[[.36,4.5,.66,2.5],[.55,2,.85,1.7],[2.45,2.45,.5,.8],[1.75,.42,.7,.45],[7.55,2.9,.7,2],[6.6,8.2,1.25,2.2],[6.7,5.35,1.9,.9],[.45,8,.5,1.6],[1.45,7.9,.5,1.1],[3.75,8.3,.9,.7],[4.4,4.9,1.3,.75],[.7,6.2,.7,.6],[2.25,4.2,.8,1.3],[7.2,10.7,.9,.4]])bl(...b);
  bl(1.2,10,.1,.1);G.homeXZ=(x,z)=>[X+x,Z+z];
}

const PC=['#b33a2a','#e3c04a','#e9e4d6','#3f7a52','#2f5688','#d77a33','#8a4b7a','#f1efe8','#5c3a26'];
function shelf(k,x,z,ry,L,r,o={}){k.push(x,o.y||0,z,ry,o.rx||0,0);const R0=k.round;k.round=.01;k.box('metal',0,0,0,L,.12,.8,'#7f8586');k.box('gloss',0,.1,0,L,1.5,.03,'#d3d6d4');for(const q of[-L/2,L/2])k.box('metal',q,.1,0,.04,1.52,.06,'#9aa0a1');for(const s of[-1,1])for(let j=0;j<4;j++){k.box('metal',0,.14+j*.37,s*.22,L,.022,.38,'#dcdfde');k.box('plain',0,.128+j*.37,s*.415,L,.042,.008,'#f4f2ec');for(let q=-L/2+.25;q<L/2-.1;q+=.46)k.box('plain',q,.134+j*.37,s*.4205,.09,.03,.003,r()<.5?'#ffe07a':'#fff');let u=-L/2+.12;while(u<L/2-.1){if(r()<(o.f??.55)){const t=r(),n=1+r()*3|0;for(let i=0;i<n&&u<L/2-.1;i++){G.goods(k,u,.163+j*.37,s*(.3-r()*.05),r,{t,ry:s<0?PI:0});u+=t>.64?.085:.165}}else u+=.17}}k.round=R0;k.pop()}
const mess=(k,n,r,f)=>{for(let i=0;i<n;i++){const[x,z]=f();r()<.5?G.goods(k,x,.03,z,r,{rx:-PI/2+(r()-.5)*.2,ry:r()*6}):G.goods(k,x,.045,z,r,{rz:PI/2,ry:r()*6,t:.64+r()*.36})}};
G.PC=PC;
function konbini(T){
  const x0=73,x1=87,z0=8.5,z1=19.5,Y=G.konY=H(80,8.5)+.2,g=new THREE.Group();g.position.y=Y;T.add(g);const k=new G.Kit(g),r=G.rng(33);G.konG=g;
  const A=new G.Area('konbini',72,7.5,88,20.5,.2,()=>Y,{r:.22});for(const q of[[80,z0,15,.4],[80,z1,15,.4],[x0,14,.4,12],[x1,14,.4,12]])A.rect(...q);
  const T1=G.areas.town;T1.rect(80,14,14.4,11.2);
  k.box('concrete',80,-1.2,14,14.6,1.2,11.6,'#a3a09a');k.box('floor',80,-.01,14,14,.03,11,'#c3c4bd');
  for(const q of[[80,z1,14.2,.2],[x0,14,.2,11],[x1,14,.2,11]])k.box('plaster',q[0],0,q[1],q[2],3.1,q[3],'#e4e0d6');
  for(const[a,b]of[[73,78.6],[81.2,87]]){k.box('glass',(a+b)/2,.35,z0,b-a,2.35,.05,'#a9c8cc');k.box('plaster',(a+b)/2,0,z0,b-a,.35,.2,'#dcd8ce');for(let x=a;x<=b;x+=1.4)k.box('metal',x,.35,z0,.06,2.4,.08,'#c9cccc')}k.box('metal',80,2.7,z0,14.2,.4,.22,'#dcd8ce');
  k.box('glass',79.1,.05,z0-.1,1.1,2.6,.04,'#a9c8cc');
  const rf=G.roofs.konbini=new THREE.Group();g.add(rf);const rk=new G.Kit(rf);rk.box('concrete',80,3.1,14,14.6,.5,11.6,'#b9b6ae');rk.box('plaster',80,3.02,14,13.8,.08,10.8,'#eee');rk.box('gloss',80,3.1,z0-.35,14.7,.95,.3,'#f2efe6');rk.box('gloss',80,3.2,z0-.52,14.7,.2,.05,'#c2452d');rk.box('gloss',80,3.75,z0-.52,14.7,.12,.05,'#2f6b8a');for(let i=0;i<4;i++)rk.box('plain',75.5+i*3,2.96,14,1.3,.06,.3,'#cfd0cc');rk.build();
  rf.add(G.signMesh('マルマート',4,.62,80,3.6,z0-.56,PI,{bg:'#f2efe6',fg:'#c2452d'}));
  // 陳列棚（1つは倒れている）
  shelf(k,81.5,12,0,6,r,{f:.35});shelf(k,81.5,14.4,0,6,r,{f:.35});shelf(k,81.8,16.6,.12,5.6,r,{rx:.0,f:.3});
  for(const q of[[81.5,12,6,.9],[81.5,14.4,6,.9],[81.8,16.6,5.8,1.2]])A.rect(...q);
  // 冷蔵ケース
  k.box('gloss',80.5,0,18.9,11,2.3,.9,'#c3c8c8');k.box('plain',80.5,.2,18.46,10.6,1.95,.02,'#c9d3d3');for(let j=0;j<4;j++){k.box('metal',80.5,.25+j*.47,18.42,10.6,.02,.16,'#e6e9e8');let u=75.4;while(u<85.6){if(r()<.22)G.goods(k,u,.27+j*.47,18.41,r,{t:.7,ry:PI});u+=.1}}for(let i=0;i<9;i++)k.box('metal',75.4+i*1.27,.2,18.3,.05,1.95,.05,'#999');k.box('glass',80.5,.2,18.32,10.4,1.9,.02,'#9bb');A.rect(80.5,18.9,11,1);
  // レジ
  k.box('gloss',75.2,0,12.5,.8,1,4.6,'#d7d0c0');k.box('wood',75.2,1,12.5,.9,.05,4.7,'#8d6b48');k.round=.02;k.box('gloss',75.2,1.05,11.6,.42,.1,.42,'#33383b');k.box('gloss',75.12,1.15,11.6,.05,.3,.38,'#26292b',{rz:-.15});k.label('tvb',75.152,1.3,11.6,.34,.24,{ry:PI/2});k.box('gloss',75.4,1.05,11.95,.09,.05,.17,'#e6e2d6');for(let i=0;i<9;i++)k.box('plain',75.38+(i%3)*.02,1.1,11.9+(i/3|0)*.03,.013,.006,.02,'#33383b');k.round=0;k.box('plain',75.2,1.05,13.2,.35,.02,.26,'#e9e6dc');k.box('gloss',75,1.05,14.2,.6,.5,.6,'#c2452d');A.rect(75.2,12.5,.9,4.7);k.box('plaster',73.5,0,12.5,.4,2.2,4,'#b9b2a4');for(let j=0;j<3;j++){k.box('metal',73.8,.88+j*.4,12.5,.2,.02,3.9,'#dcdfde');for(let i=0;i<20;i++)G.goods(k,73.8,.9+j*.4,10.7+i*.19,r,{ry:PI/2,t:r()*.42})}
  k.box('gloss',85.9,0,9.6,1.4,1.3,.7,'#d9d9d3');k.box('plain',85.9,1.3,9.6,1.2,.25,.5,'#40464a');A.rect(85.9,9.6,1.5,.8);k.box('plain',86.8,0,13,.12,2,.9,'#5e6e72');
  // 床の散乱
  mess(k,130,r,()=>[76.3+r()*9.8,9.4+r()*8.6]);for(let i=0;i<40;i++)k.box('win',74+r()*12,.02,8.8+r()*1.3,.1*r()+.03,.01,.08,'#a5bcc0',{ry:r()*6});
  k.build();const bg=G.signMesh('店員不在',.5,.2,75.7,1.2,13.2,PI/2,{bg:'#fff',fg:'#333'});g.add(bg);G.noClerk=bg;
}

function mall(T,full){
  const Y=G.mallY,g=G.mallG=new THREE.Group();g.position.y=Y;T.add(g);const k=new G.Kit(g),r=G.rng(91),x0=67,x1=113,z0=77,z1=119;
  const A=new G.Area('mall',66,75,114,120,.25,()=>Y,{r:.28});for(const q of[[90,z0,47,.4],[90,z1,47,.4],[x0,98,.4,43],[x1,98,.4,43]])A.rect(...q);
  k.box('floor',90,-.01,98,46,.03,42,'#c9c3b5');k.box('floor',90,0,98,6,.025,42,'#c9b99d');
  for(const[x,z,w,d]of[[90,z1,46,.3],[x0,98,.3,42],[x1,98,.3,42]])k.box('plaster',x,0,z,w,5.3,d,'#d8d3c8');for(const[a,b]of[[67,86],[94,113]]){k.box('plaster',(a+b)/2,0,z0,b-a,.5,.3,'#c9c5bc');k.box('glass',(a+b)/2,.5,z0,b-a,3.6,.05,'#a9c8cc');for(let x=a;x<=b;x+=2.4)k.box('metal',x,.5,z0,.1,3.6,.14,'#777d7e');k.box('plaster',(a+b)/2,4.1,z0,b-a,1.2,.3,'#d8d3c8')}k.box('plaster',90,3.2,z0,8,2.1,.3,'#d8d3c8');for(const x of[86.6,93.4])k.box('glass',x,.05,z0,1.2,3.1,.05,'#a9c8cc');
  const mr=G.roofs.mall,rk=new G.Kit(mr);rk.box('plaster',90,Y+5.05,98,45.8,.12,41.8,'#e9e6de');for(let i=0;i<8;i++)for(let j=0;j<5;j++)rk.box('plain',70.5+i*5.6,Y+4.98,81+j*8.5,2.4,.06,.5,'#c3c4c0');rk.build();
  // 柱
  for(const x of[78,86,94,102])for(const z of[86,98,110]){k.box('tile',x,0,z,.95,5.05,.95,'#bfae94');A.rect(x,z,.95,.95)}
  // 店舗の仕切りと看板
  const st=[['ファッション ルナ',72.5,'#54304e'],['くつの大和',72.5,'#1d4d3a'],['アウトドア 峰',72.5,'#7a3b1c'],['キッチン＆雑貨',107.5,'#264a78'],['電器のヒカリ',107.5,'#7a1f1c'],['ベーカリー麦',107.5,'#6b4a1c']];
  st.forEach(([n,x,bg],i)=>{const z=84+(i%3)*14,L=x<90;k.box('plaster',x+(L?0:0),0,z+7,11,4,.2,'#e5dfd2');A.rect(x,z+7,11,.3);k.box('gloss',L?78:102,3.1,z,.3,.9,12.8,bg);g.add(G.signMesh(n,6,.7,(L?78.17:101.83),3.55,z,L?PI/2:-PI/2,{bg,fg:'#f4efe4'}));
    for(let j=0;j<3;j++){const sx=x+(L?-3.4:-3)+j*3.1,tip=r()<.4;if(sx>x1-1.2||sx<x0+1.2)continue;shelf(k,sx,z-1,PI/2,5.2,r,{f:.3});if(tip)mess(k,9,r,()=>[sx+(r()-.5)*2,z-1+(r()-.5)*5]);A.rect(sx,z-1,.9,5.2)}});
  // エスカレーター・案内所・ソファ
  k.push(90,0,103);for(let i=0;i<16;i++)k.box('metal',0,i*.31,i*.5,1.3,.12,.5,'#6d7274');for(const s of[-.75,.75]){k.box('glass',s,2.7,3.8,.05,.9,9,'#acc',{rx:-.555});k.box('plain',s,3.4,3.8,.12,.08,9.2,'#1a1a1a',{rx:-.555})}k.pop();A.rect(90,107,1.8,8.5);
  k.p('cyl','gloss',90,0,92,3,1.05,3,'#d2c6b0');k.p('cyl','wood',90,1.05,92,3.2,.06,3.2,'#8d6b48');A.rect(90,92,3,3);g.add(G.signMesh('インフォメーション',2,.4,90,1.95,90.6,PI,{bg:'#3d3a35',fg:'#fff',side:2}));
  for(const[x,z]of[[84.2,81],[95.8,81],[84.2,104]]){k.round=.05;k.box('fabric',x,.1,z,.9,.2,2.2,'#7a4c36');for(const q of[-.53,.53])k.p('soft','fabric',x,.38,z+q,.92,.22,1.06,'#9a6a50');k.box('fabric',x+(x<90?-.38:.38),.2,z,.18,.62,2.2,'#8a5a42');for(const q of[-1.08,1.08])k.box('wood',x,0,z+q*.9,.8,.1,.06,'#3f2c1d');k.round=0;A.rect(x,z,.9,2.2)}
  k.box('gloss',93.2,0,116.6,.4,1.3,.4,'#c0392b');k.box('plain',86.8,0,118.7,1.1,2.1,.1,'#5b6468');
  g.add(G.signMesh('非常口',1.6,.5,86.8,2.6,118.8,PI,{bg:'#0d7a52',fg:'#fff'}));g.add(G.signMesh('非常口',1.6,.5,90,2.9,77.25,0,{bg:'#0d7a52',fg:'#fff'}));g.add(G.signMesh('津波避難 屋上駐車場へ →',3.2,.55,90,2.3,77.25,0,{bg:'#0d7a52',fg:'#fff'}));
  // 傘袋・新聞ラック
  k.box('metal',92.6,0,78.3,.4,.9,.3,'#9aa');k.box('glass',92.6,.5,78.1,.2,.7,.05,'#dff');k.box('wood',85.2,0,88.6,.9,1.1,.35,'#7d5b3c');A.rect(85.2,88.6,.9,.4);A.rect(92.6,78.3,.4,.3);
  // 自販機・水飲み器
  G.vending(k,97,0,118.4,PI,'#25508a');A.rect(97,118.4,1.1,.8);k.box('gloss',99,0,118.5,.5,.9,.4,'#c9cccc');A.rect(99,118.5,.5,.4);k.build();
  // 落ちた天井
  const a=new THREE.Group();g.add(a);AFT.push(a);const ak=new G.Kit(a);for(let i=0;i<60;i++)ak.box('plaster',69+r()*42,.03+r()*.2,79+r()*38,.6+r()*.7,.05,.6+r()*.6,'#ddd8cc',{ry:r()*6,rx:(r()-.5)*.4,rz:(r()-.5)*.4});for(let i=0;i<9;i++)ak.box('metal',70+r()*40,.1,80+r()*36,2.4,.08,.5,'#c3c4c0',{ry:r()*6,rx:.2,rz:.12});for(let i=0;i<260;i++)ak.box('win',68+r()*44,.02,77.6+r()*3,.05+r()*.16,.01,.05+r()*.1,'#a5bcc0',{ry:r()*6});mess(ak,120,r,()=>[68+r()*44,79+r()*38]);ak.build();
}

function train(T){
  const D=G.deckY,g=G.trainG=new THREE.Group();T.add(g);const F=D+1.12,Zc=166.6,k=new G.Kit(g),rf=G.roofs.train=new THREE.Group();g.add(rf);const rk=new G.Kit(rf);
  const A=new G.Area('train',-14,159,36,170,.2,(x,z)=>x>14&&x<34.2?F:D+.13,{r:.2});A.rect(11,159.3,60,.4);A.rect(11,170,60,1.2);
  const car=(x0,det)=>{const xc=x0+10;for(const s of[-1,1]){const z=Zc+s*1.42;k.box('metal',xc,D+.95,z,20,.95,.08,'#cdd2d3');k.box('gloss',xc,D+1.35,z+s*.045,20,.22,.02,'#1d6a59');k.box('metal',xc,D+2.78,z,20,.5,.08,'#cdd2d3');
      for(let i=0;i<4;i++){const dx=x0+2.6+i*4.95;k.box('metal',dx,D+1.0,z,1.3,1.95,.1,'#b9bfc0');k.box('win',dx,D+1.95,z+s*.052,.95,.8,.01,'#1b262b');if(i<3){k.box('glass',dx+2.47,D+1.9,z,3.55,.9,.03,'#a9c8cc');for(const q of[.7,4.25])k.box('metal',dx+q,D+1.88,z,.08,.95,.1,'#b9bfc0')}}
      k.box('metal',x0+.95,D+1.88,z,1.9,.95,.08,'#cdd2d3');k.box('metal',x0+19.3,D+1.88,z,1.4,.95,.08,'#cdd2d3')}
    k.box('plain',xc,D+.7,Zc,19.8,.35,2.6,'#33383a');for(const q of[3,17])for(const w of[-1,1])for(const s of[-.75,.75])k.p('cyl','metal',x0+q+w,D+.72,Zc+s,.8,.12,.8,'#4a4e50',{rx:PI/2});
    rk.box('metal',xc,D+3.28,Zc,20,.2,2.9,'#b3b9ba');rk.box('plain',xc,D+3.48,Zc,3,.32,1.9,'#9ca3a5');rk.box('plain',xc,D+3.2,Zc,19.6,.06,2.6,'#ece9e1');rk.box('plain',xc,D+3.17,Zc,19,.04,.28,'#cfd0cb');
    k.box('metal',x0+20,D+1,Zc,.1,2.3,2.8,'#c2c7c8')};
  car(14,1);car(34.6);car(55.2);
  k.box('gloss',24,F-.03,Zc,19.9,.04,2.72,'#8f8b80');
  for(const s of[-1,1]){k.box('metal',14,D+1,Zc+s*.95,.12,2.3,.9,'#1d6a59');k.box('glow',13.92,D+1.35,Zc+s*1,.04,.16,.3,'#777');for(let i=0;i<3;i++){const x=19.07+i*4.95;k.box('fabric',x,F,Zc+s*1.1,3.4,.42,.5,'#3f6b5b');k.box('fabric',x,F+.42,Zc+s*1.3,3.4,.45,.12,'#3f6b5b');A.rect(x,Zc+s*1.12,3.4,.5);for(const q of[-1.75,1.75])k.p('cyl','metal',x+q,F,Zc+s*.88,.035,2.1,.035,'#d5d9da');k.box('metal',x,F+1.72,Zc+s*1.0,3.4,.03,.35,'#c5c9ca');for(let j=0;j<7;j++){k.box('plain',x-1.5+j*.5,F+1.55,Zc+s*.75,.02,.3,.02,'#d8d4c8');k.p('tor','plain',x-1.5+j*.5,F+1.5,Zc+s*.75,.14,.14,.14,'#e8e4d8')}}}
  k.box('metal',14,D+3.02,Zc,.12,.3,2.8,'#1d6a59');
  A.rect(24,Zc-1.45,20.4,.1);A.rect(24,Zc+1.45,20.4,.1);A.rect(34,Zc,.3,3);A.rect(14,Zc-1,.2,.75);A.rect(14,Zc+1,.2,.75);
  for(let i=0;i<4;i++)k.box('metal',13.6-i*.22,D+.85-i*.24,Zc,.24,.05,.8,'#c4872b');
  // 床の荷物
  const r=G.rng(6);k.p('soft','fabric',22,F+.16,Zc+.3,.42,.32,.2,'#4a5a6b',{ry:.6});k.p('ring','fabric',22,F+.33,Zc+.3,.16,.18,.5,'#2c3742',{ry:.6});k.box('plain',27.5,F,Zc-.3,.3,.02,.42,'#ddd8cc',{ry:.4});k.box('plain',17.6,F,Zc+.35,.26,.02,.2,'#b33a2a',{ry:1.4});for(let i=0;i<20;i++)k.box('win',16+r()*16,F+.01,Zc+(r()-.5)*1.4,.06,.01,.05,'#a5bcc0',{ry:r()*6});
  k.build();rk.build();
  g.add(G.signMesh('安全確認済　先頭車両のはしごから降りて\n北側の避難階段へ　津波避難は高台へ',2.4,.46,14.12,F+1.98,Zc,PI/2,{bg:'#121414',fg:'#f0a35a',h:98}));
}

function gym(T){
  const Y=G.schoolY,x0=-52,x1=-14,z0=-324,z1=-298,g=new THREE.Group();g.position.y=Y;T.add(g);const k=new G.Kit(g),r=G.rng(2),cx=-33,cz=-311;
  const A=new G.Area('gym',-53,-325,-13,-296.5,.25,()=>Y,{r:.25});for(const q of[[cx,z0,38,.4],[cx-10.5,z1,17,.4],[cx+10.5,z1,17,.4],[x0,cz,.4,26],[x1,cz,.4,26]])A.rect(...q);G.areas.town.rect(cx,cz,38.6,26.6);
  k.box('concrete',cx,-1,cz,39,1,27,'#99958d');k.box('wood',cx,-.01,cz,38,.03,26,'#c08f58');
  for(const[x,z,w,d]of[[cx,z0,38,.3],[x0,cz,.3,26],[x1,cz,.3,26],[cx-10.5,z1,17,.3],[cx+10.5,z1,17,.3]]){k.box('plaster',x,0,z,w,2.8,d,'#ddd5c4');k.box('plaster',x,4.4,z,w,2.2,d,'#ddd5c4');k.box('glass',x,2.8,z,w>d?w:.05,1.6,w>d?.05:d,'#b9d3d6')}k.box('plaster',cx,2.8,z1,4,3.8,.3,'#ddd5c4');
  const rf=G.roofs.gym=new THREE.Group();g.add(rf);const rk=new G.Kit(rf),n=14;for(let i=0;i<n;i++){const a=PI*(.18+.64*i/n),b=PI*(.18+.64*(i+1)/n),R=16.2,p=t=>[cz-Math.cos(t)*R,Math.sin(t)*R-2.2-.0];const[za,ya]=p(a),[zb,yb]=p(b);rk.quad('double',[x0-.6,ya,za],[x0-.6,yb,zb],[x1+.6,yb,zb],[x1+.6,ya,za],i%2?'#5f7f78':'#65867e');for(const x of[x0,x1])rk.quad('double',[x,6.4,za],[x,6.4,zb],[x,yb,zb],[x,ya,za],'#ddd5c4')}rk.build();
  for(const z of[-318,-304])k.box('plain',cx,.02,z,34,.005,.06,'#f0ead8');for(const x of[-50,-33,-16])k.box('plain',x,.02,cz,.06,.005,22,'#f0ead8');k.p('tor','plain',cx,.02,cz,3.6,3.6,.05,'#b33a2a',{rx:PI/2});
  k.box('wood',x0+2.6,0,cz,5,1,16,'#8f6a42');A.rect(x0+2.6,cz,5,16);k.box('fabric',x0+.5,1,cz,.2,5,15,'#7a2c22');
  for(const s of[[x1-.6,1]]){k.box('plain',s[0]-.7,3,cz,.08,1.1,1.8,'#f2f0ea');k.p('tor','metal',s[0]-1,3.1,cz,.5,.5,.5,'#c4552b',{rx:PI/2})}
  // 段ボールベッドと間仕切り
  for(let j=0;j<2;j++)for(let i=0;i<5;i++){const x=-44+i*5.2,z=-319+j*15;k.round=.012;for(let q=0;q<4;q++)for(let w=0;w<2;w++)k.box('plain',x-.24+w*.48,0,z-.73+q*.487,.472,.38,.48,(q+w)%2?'#b58c5c':'#ad8351');k.label('box',x+.4805,.19,z+.24,.4,.34,{ry:PI/2});k.p('soft','fabric',x,.42,z,.94,.09,1.92,'#a3b0b8');k.p('soft','fabric',x,.49,z+(j?.6:-.6),.6,.1,.34,'#f1efe8');k.p('quilt','double',x,.46,z+(j?-.2:.2),1.05,.08,1.2,'#8f7a68');k.round=0;k.box('plain',x-1.35,0,z,.04,1.3,2.3,'#c29b69');k.box('plain',x,0,z+(j?1.3:-1.3),2.7,1.3,.04,'#c29b69');A.rect(x,z,1,2);A.rect(x-1.35,z,.1,2.3);A.rect(x,z+(j?1.3:-1.3),2.7,.1)}
  k.box('metal',-18,0,-301,1.8,.7,.6,'#d9d4c8');k.box('plain',-18,.72,-301,.6,.02,.4,'#fff');A.rect(-18,-301,1.8,.6);k.build();
  g.add(G.signMesh('体育館　避難所',3,.6,cx,3.4,z1+.18,0,{bg:'#0d7a52',fg:'#fff'}));
}
}
