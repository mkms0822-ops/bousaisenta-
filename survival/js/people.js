// 町と避難所の人々、動物、救助の車両
{
const PI=Math.PI,Kit=G.Kit,pick=(a,r)=>a[r()*a.length|0];
const TOP=['#5b6f80','#8a5a4a','#6d7d5a','#a9a08c','#7a5a74','#3f4f5f','#b08a52','#93a6a0','#9c4a42','#4d6a58','#c9bda6','#55585c'],BOT=['#3c4148','#4a4540','#5b5346','#2f3742','#6a6258'],HR=['#1d1916','#2b1d17','#3a281d','#15130f'],SK=['#d9a883','#e3b795','#c99570','#dcb08c'];
// 見た目を作る
G.look=(t,seed)=>{const r=G.rng(seed*131+7),L={base:/w|girl/.test(t)?(t=='oldw'?'mother':r()<.5?'female':'mother'):'male',h:.97+r()*.07,skin:pick(SK,r),hair:pick(HR,r),top:pick(TOP,r),bot:pick(BOT,r),sh:/w|girl/.test(t)?.19:.212,key:t+seed};L.coat=pick(['#3d4f63','#6e4a3c','#56623f','#7b6a52','#5c3f52','#2f4a4a','#8a7448','#454a52','#7c3a33','#4a5f73'],r);
 if(t=='w')L.h-=.05;if(t=='boy'||t=='girl'){L.h=.6+r()*.13;L.hs=1.32;L.sh=.185;L.top=pick(['#c9563f','#4b86a8','#e0b03f','#5f9a68','#d98aa0'],r);if(t=='girl')L.base='female'}
 if(t=='teen'){L.h=.94;L.hs=1.06}if(t=='oldm'||t=='oldw'){L.hair=pick(['#b9b4ac','#d6d2ca','#8f8a83'],r);L.h=.91;if(t=='oldw')L.base='mother'}
 if(t=='staff'){L.vest='#d8c93a';L.base=seed%2?'female':'male'}if(t=='clerk'){L.top='#e9e4d6';L.apron='#c2452d'}if(t=='vol'){L.vest='#3f9a72'}
 if(t=='fire'){L.top='#c8742a';L.bot='#c8742a';L.helmet='#d8d9d6';L.sh=.225}if(t=='police'){L.top='#2f4a6b';L.bot='#23344a';L.cap='#1d2c42';L.sh=.22}if(t=='wide'){L.top='#2b3f63';L.bot='#2b3f63';L.helmet='#e9e6da';L.vest='#e0762b';L.sh=.225}
 if(t=='sdf'){L.top='#5f6848';L.bot='#575f42';L.helmet='#4f583c';L.sh=.225}if(t=='medic'){L.top='#9fb8c9';L.bot='#7d98ad';L.helmet='#f1efe8';L.sh=.215}return L};
// 1つのメッシュに焼きこむ（人が多くても軽くするため）
const cache={},MX=new THREE.Matrix4(),V=new THREE.Vector3(),N=new THREE.Matrix3();
function bake(L,mode,sp,ph,win){const key=[L.key,mode,sp,ph,win].join();if(cache[key])return cache[key];G.lod=1;const h=new G.Human(L);h.wear('n',{nobag:1,winter:win,coat:win&&!L.vest&&!L.helmet&&!L.apron&&mode!='lie',knit:win&&/[13579]$/.test(L.key)&&!L.helmet&&!L.cap});G.lod=0;
 h.ph=ph-(sp>0?5.2+sp*1.15:1.4);h.pose(sp,1,mode);h.g.updateMatrixWorld(true);const P=[],Nn=[],C=[],I=[];h.g.traverse(o=>{if(!o.isMesh)return;const g=o.geometry,p=g.attributes.position,n=g.attributes.normal,c=g.attributes.color,k=P.length/3;N.getNormalMatrix(o.matrixWorld);for(let i=0;i<p.count;i++){V.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);P.push(V.x,V.y,V.z);V.fromBufferAttribute(n,i).applyMatrix3(N).normalize();Nn.push(V.x,V.y,V.z);C.push(c.getX(i),c.getY(i),c.getZ(i))}for(let i=0;i<g.index.count;i++)I.push(k+g.index.getX(i));g.dispose()});
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(Nn,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);return cache[key]=g}
const FR=8;
const person=(d,win)=>{const g=new THREE.Group(),L=d.look,m=new THREE.Mesh(bake(L,d.pose||null,0,0,win),G.M.skin);m.castShadow=true;if(d.pose=='lie'){m.rotation.x=-PI/2;m.position.y=.12}g.add(m);g.m=m;if(d.walk)g.fr=Array.from({length:FR},(_,i)=>bake(L,null,d.spd||1.3,i/FR*PI*2,win));
 if(d.ex){const k=new Kit(g);k.round=.01;d.ex(k);k.build()}return g};
// 小物・動物
const X=G.PX={
 dog:k=>{k.p('cap','fabric',.55,.34,0,.2,.3,.2,'#b98a54',{rx:PI/2});k.p('sph','fabric',.55,.52,.28,.19,.18,.22,'#c39a66');k.p('sph','plain',.55,.49,.39,.06,.05,.06,'#1c1714');for(const s of[-1,1]){k.p('cone','fabric',.55+s*.06,.58,.27,.06,.1,.04,'#8f6a3e');for(const q of[-.14,.15])k.p('cyl','fabric',.55+s*.06,0,q,.055,.26,.055,'#b98a54')}k.p('cap','fabric',.55,.46,-.26,.05,.16,.05,'#c39a66',{rx:-.7});k.box('fabric',.28,.5,.2,.5,.01,.01,'#b8301f',{rz:-.5})},
 cage:k=>{k.box('gloss',.5,0,0,.38,.04,.3,'#6f7f86');k.box('gloss',.5,.3,0,.38,.03,.3,'#8fa0a6');for(let i=0;i<7;i++)k.box('metal',.33+i*.057,.04,.15,.01,.26,.01,'#ccc');k.p('sph','fabric',.5,.13,0,.2,.16,.18,'#d9a560');k.p('sph','fabric',.55,.22,.06,.11,.1,.1,'#d9a560')},
 cane:k=>{k.p('cyl','wood',.22,0,.42,.025,.78,.025,'#7d5b3c',{rx:-.08});k.p('cap','wood',.22,.79,.36,.03,.06,.03,'#7d5b3c',{rx:PI/2})},
 chair:k=>{for(const s of[-1,1]){k.p('ring','plain',s*.29,.3,-.05,.6,.6,.9,'#222',{ry:PI/2});k.box('metal',s*.25,.3,0,.03,.4,.03,'#b9bdbe')}k.box('fabric',0,.44,0,.46,.05,.44,'#3a5a6b');k.box('fabric',0,.48,-.22,.46,.46,.04,'#3a5a6b')},
 smoke:k=>{k.p('cyl','plain',-.1,1.47,.3,.01,.07,.01,'#f4f1ec',{rx:PI/2});k.p('sph','glow',-.1,1.47,.375,.016,.016,.016,'#ff7a3a')},
 bag:k=>{k.p('soft','fabric',0,1.12,-.24,.36,.46,.22,'#4d5f52')},
 box:k=>{k.box('plain',0,.92,.36,.44,.3,.32,'#b58c5c');k.label('box',0,1.07,.522,.36,.24)},
 stick:k=>{k.p('cyl','plain',.2,0,.5,.02,1.15,.02,'#f4f4f0',{rx:-.3})},
 tarp:k=>{k.p('quilt','double',0,.02,0,2.2,.1,1.7,'#3f6fa0')},
};
// 車両
const wheel=(k,x,z,r=.45)=>{k.p('cyl','plain',x,r,z,r*2,.26,r*2,'#151617',{rz:PI/2});k.p('cyl','metal',x,r,z,r,.28,r,'#a9adb0',{rz:PI/2})};
const truck=(k,L,c,cab,o={})=>{k.round=.05;const W=2.2;k.box('plain',0,.5,0,W-.3,.3,L-.3,'#2a2c2d');k.box('gloss',0,.75,L/2-1,W,1.75,2,cab);k.box('win',0,1.6,L/2-.06,W-.2,.75,.1,'#1b262b');for(const s of[-1,1]){k.box('win',s*(W/2-.02),1.6,L/2-.85,.08,.65,1,'#1b262b');k.box('glow',s*.8,.95,L/2+.01,.3,.16,.04,'#d9d6c8');k.box('gloss',s*(W/2+.16),1.7,L/2-.2,.14,.35,.1,'#222')}
 if(!o.open)k.box('gloss',0,.75,-1,W,o.h||1.8,L-2.2,c);for(const s of[-1,1])for(const z of[L/2-1.1,-L/2+1.3,...(L>7?[-L/2+2.5]:[])])wheel(k,s*(W/2-.12),z)};
const VEH={
 fire:k=>{truck(k,7.2,'#c3281a','#c3281a');k.box('metal',0,2.6,-1,.7,.12,5.6,'#d3d7d7');for(let i=0;i<9;i++)k.box('metal',0,2.72,-3.4+i*.6,.7,.05,.06,'#aeb3b4');for(const s of[-1,1]){k.box('gloss',s*1.11,1.35,-1,.02,.14,5,'#f4f1ec');for(let i=0;i<4;i++)k.box('metal',s*1.11,1.55,-2.8+i*1.2,.03,.85,1.05,'#b9bfc0')}},
 amb:k=>{truck(k,5.2,'#f4f4f0','#f4f4f0',{h:1.95});for(const s of[-1,1]){k.box('gloss',s*1.11,1.25,-.4,.02,.2,4,'#c3281a');k.box('gloss',s*1.12,1.9,-1.2,.02,.5,.16,'#c3281a');k.box('gloss',s*1.12,2.07,-1.2,.02,.16,.5,'#c3281a')}},
 sdf:k=>{truck(k,7.6,'#5c6545','#5c6545',{open:1});k.round=.02;k.box('plain',0,.75,-1,2.2,.12,5.3,'#4a5238');for(const s of[-1,1])k.box('plain',s*1.08,.85,-1,.06,.55,5.3,'#566040');k.p('cap','fabric',0,1.55,-1,2.15,3.1,1.9,'#4f583c',{rx:PI/2})},
 police:k=>{G.car(k,0,0,-PI/2,'#f1f1ee',0);k.box('gloss',0,.33,0,1.72,.4,4.1,'#17191b')},
};
const LAMP={fire:[2.62,2.6],amb:[2.85,1.4],police:[1.55,.1]};
// ---- 管理 ----
const P=G.P={g:null,list:[],veh:[],walk:[],dyn:[]};
const undo=()=>{for(const[A,i,v]of P.dyn)A.g[i]=v;P.dyn=[]};
const block=(A,x,z,w,d)=>{const q=A.g.slice();A.rect(x,z,w,d);for(let i=0;i<q.length;i++)if(q[i]!=A.g[i])P.dyn.push([A,i,q[i]])};
P.clear=()=>{if(P.g){G.scene.remove(P.g)}undo();P.list=[];P.veh=[];P.walk=[];P.g=null};
// 人を足す：{id,area,x,z,ry,pose,look,when,label,f,walk}
P.add=d=>{const a=G.areas[d.area],o={...d,Y:0};o.y0=(d.area=='town'?G.hgt(d.x,d.z):a.yf(d.x,d.z))+(d.y||0);o.Y=o.y0+(d.pose=='floor'||d.pose=='hurt'||d.pose=='lie'?.95:1.75)*(d.look.h||1);o.npc=1;P.list.push(o);return o};
const show=o=>{if(!o.g3){o.g3=person(o,G.S.season=='winter'&&(G.outdoorArea(o.area)||o.area=='gym'));P.g.add(o.g3)}o.g3.visible=true;o.g3.position.set(o.x,o.y0,o.z);o.g3.rotation.y=o.ry||0};
G.outdoorArea=a=>a=='town'||a=='mallroof';
P.init=()=>{P.clear();P.g=new THREE.Group();G.scene.add(P.g);crowd();walkers();vehicles();G.society&&G.society();P.t=9};
// 町を歩く人：交差点をたどる
const RX=[-120,-60,0,60,120],RZ=[-125,-70,-10,60],BAD=[[0,-70,-10],[60,-70,-10],[-60,-70,-10],[-120,-10,60]];
const nb=(x,z)=>{const o=[],i=RX.indexOf(x),j=RZ.indexOf(z);if(z==-244){if(Math.abs(x)==120)o.push([x,-125]);o.push([x==0?120:0,-244]);if(x==0)o.push([-120,-244]);return o}if(i>0)o.push([RX[i-1],z]);if(i<4)o.push([RX[i+1],z]);for(const q of[j-1,j+1])if(RZ[q]!=null){const a=Math.min(z,RZ[q]),b=Math.max(z,RZ[q]);if(!BAD.some(t=>t[0]==x&&t[1]==a&&t[2]==b))o.push([x,RZ[q]])}if(j==0&&Math.abs(x)==120)o.push([x,-244]);return o};
function walkers(){const r=G.rng((G.S.T|0)+5),T=['m','w','m','oldm','w','teen','m','w','oldw','m','vol','w'];T.forEach((t,i)=>{const a=[pick(RX,r),pick(RZ,r)],o=P.add({id:'wk'+i,area:'town',x:a[0]+2.4,z:a[1]+2.4,look:G.look(t,i+20),walk:1,spd:t[0]=='o'?.85:1.35,ex:i%3?X.bag:null,label:t=='vol'?'ボランティア':t[0]=='o'?'歩いている高齢者':'町の人',when:s=>s.T>(a[1]<-60?200:380)+i*25&&(G.isLight()||i%4==0)&&(t!='vol'||s.T>2880),f:s=>G.chat(s,i,t)});o.at=a;o.to=pick(nb(...a),r);o.r=r;P.walk.push(o)});
 // 体育館で走り回る子どもたち
 for(let i=0;i<4;i++){const o=P.add({id:'kid'+i,area:'gym',x:-24,z:-311,look:G.look(i%2?'girl':'boy',i+60),walk:1,spd:2.6,ring:i,when:s=>s.T>1000+i*90&&G.hour(s.T)>7&&G.hour(s.T)<(s.flags.quiet?18:22.5),label:i?null:'走り回る子どもたち',f:G.kids});P.walk.push(o)}}
function crowd(){const A=(id,t,x,z,ry,pose,from,o={})=>P.add({id,area:o.area||'gym',x,z,ry,pose,look:G.look(t,o.s||P.list.length+3),when:s=>s.T>=from&&(!o.to||s.T<o.to)&&(!o.w||o.w(s)),...o});
 const B=[-44,-38.8,-33.6,-28.4,-23.2];
 [['oldw',0,0,'lie'],['m',1,0,'sit'],['w',3,0,'sit'],['oldm',4,0,'lie'],['w',0,1,'sit'],['oldm',1,1,'sit'],['m',2,1,'lie'],['w',3,1,'lie'],['oldw',4,1,'sit']].forEach(([t,i,j,p],n)=>A('bd'+n,t,B[i]+(p=='sit'?.4:0),(j?-304:-319)+(p=='lie'?(j?-.84:.84):0),p=='lie'?(j?PI:0):PI/2,p,420+n*95,{y:p=='lie'?.45:-.02}));
 [['m',-38,-311.5],['w',-36.6,-312.4],['girl',-37.2,-310.3],['oldw',-39.5,-312.3],['oldm',-39.3,-310.5]].forEach(([t,x,z],n)=>A('fl'+n,t,x,z,Math.atan2(-38.2-x,-311.4-z),'floor',600+n*80));
 [['m',-30.5,-323,0],['w',-28,-323,0],['teen',-26.2,-323,0],['oldm',-19,-322.6,-.6],['w',-17,-321.5,-.8],['m',-46.5,-300.2,PI/2],['teen',-16.5,-313,-PI/2]].forEach(([t,x,z,ry],n)=>A('wl'+n,t,x,z,ry,'floor',800+n*110));
 A('gst1','staff',-18.4,-299.8,PI,'talk',360,{s:1,label:'避難所の運営本部',f:G.opsDesk});A('gst2','staff',-17.2,-299.8,PI,null,500,{s:2});A('gst3','staff',-27,-307.3,.6,'talk',1500,{s:4});
 A('dst','staff',-24.2,-299.6,PI,'talk',3000,{s:6,label:'物資の配布',f:G.distDesk});
 // 校庭
 const t={area:'town'};A('sy1','m',-43.6,-268,PI,null,1500,t);A('sy2','w',-43.2,-266.6,PI,null,1520,t);A('sy3','oldw',-42.8,-265.2,PI,'old',1540,{...t,ex:X.cane});
 A('sy4','w',-9,-299.4,0,'talk',900,{...t,ex:X.dog,label:'犬を連れた人',f:s=>G.trouble(s,'pet')});A('sy5','m',-56.5,-301,PI/2,'talk',1100,{...t,ex:X.smoke,label:'たばこを吸う人',f:s=>G.trouble(s,'smoke')});
 A('sk1','vol',20,-286.6,0,'talk',2400,{...t,label:'炊き出し',f:G.soup,w:s=>G.hour(s.T)>7&&G.hour(s.T)<20});A('sk2','vol',21.6,-286.6,0,null,2400,{...t,w:s=>G.hour(s.T)>7&&G.hour(s.T)<20});
 [['m',20.3,-283],['w',20.6,-281.8],['oldm',20.4,-280.6],['girl',21.2,-280.3],['w',20.5,-279.3]].forEach(([q,x,z],n)=>A('sq'+n,q,x,z,PI,null,2400,{...t,w:s=>{const h=G.hour(s.T);return h>7&&h<9||h>11&&h<13.5||h>16.5&&h<19}}));
 // 店
 A('clk','clerk',74.3,12.6,PI/2,'talk',0,{area:'konbini',s:3,w:s=>G.clerk('konbini')});A('kc1','w',79,13.2,0,null,420,{area:'konbini',w:s=>G.isLight()});A('kc2','m',84.6,15.6,1.2,null,480,{area:'konbini',w:s=>G.isLight()});
 A('mck','clerk',90,93.2,PI,'talk',0,{area:'mall',s:5,w:s=>G.clerk('mall')});A('mc1','m',83.9,80.6,PI/2,'sit',400,{area:'mall'});A('mc2','w',95.9,81,-PI/2,'sit',420,{area:'mall'});
 // 屋上へ逃げた人
 A('rf1','m',76,92,1,'floor',18,{area:'mallroof',to:900});A('rf2','w',77,92.8,2,'floor',18,{area:'mallroof',to:900});A('rf3','boy',76.5,94,2.5,'floor',18,{area:'mallroof',to:900});A('rf4','oldm',82,88,0,'floor',22,{area:'mallroof',to:900});
}
G.clerk=w=>{const T=G.S.T;return T<16||T>340};
function vehicles(){const S=G.S,A=G.areas.town,V2=(t,x,z,ry,from,crew,o={})=>{const g=new THREE.Group(),k=new Kit(g);VEH[t](k);k.build();const y=G.hgt(x,z);g.position.set(x,y+.05,z);g.rotation.y=ry;let l=null;if(LAMP[t]){l=new THREE.Mesh(new THREE.BoxGeometry(t=='police'?1:1.3,.16,.3),new THREE.MeshBasicMaterial({color:0xff2a12}));l.position.set(0,LAMP[t][0],LAMP[t][1]);g.add(l)}g.visible=false;P.g.add(g);P.veh.push({g,l,from,to:o.to||1e9,x,z,w:Math.abs(Math.sin(ry))>.7?7.4:2.6,d:Math.abs(Math.sin(ry))>.7?2.6:7.4,when:o.when});
   crew.forEach(([c,dx,dz,r,p],i)=>P.add({id:'cr'+t+x+i,area:'town',x:x+dx,z:z+dz,ry:r,pose:p||null,look:G.look(c,i+3),when:s=>s.T>=from&&s.T<(o.to||1e9)&&(!o.when||o.when(s)),label:i?null:o.label,f:o.f}))};
 V2('fire',101.5,-122.3,PI/2,160,[['fire',-6,3,.4,'talk'],['fire',-7.4,4.4,1,null],['fire',3,4.6,3.4,null]],{label:'消防隊',f:s=>G.crew(s,'消防隊')});
 V2('amb',66,-127.2,-PI/2,185,[['medic',5,2.4,0,'talk'],['medic',6.4,1.6,-.6,null]],{label:'救急隊',f:s=>G.crew(s,'救急隊')});
 V2('police',122,-75,0,250,[['police',-3.4,2,-1,'talk']],{label:'警察官',f:s=>G.crew(s,'警察官')});
 V2('fire',-62,-63,0,420,[['fire',3.4,3,2.4,null],['fire',3.8,-2,1.8,'talk']]);
 V2('sdf',-36,-262,PI/2,620,[['sdf',-6,2.6,.6,'talk'],['sdf',-7,3.8,1.5,null],['sdf',5,3,-.6,null]],{label:'自衛隊員',f:s=>G.crew(s,'自衛隊員')});V2('sdf',-36,-266,PI/2,620,[]);
 V2('police',3,-76,.2,1500,[['police',-2.6,3,.5,null]]);
 const wide={when:s=>s.mode==7,label:'広域緊急援助隊',f:s=>G.crew(s,'広域緊急援助隊')};V2('fire',57.6,-66,PI,4320,[['wide',4,6,2.6,'talk'],['wide',5.4,7,3,null],['wide',3,8.4,2,null],['wide',6.6,5,3.6,null]],wide);V2('police',62.6,-63,PI,4320,[],wide);
 // 仮設トイレ・炊き出しのテント・配布の机
 const g=P.site=new THREE.Group(),k=new Kit(g),y=G.schoolY+.05;P.g.add(g);k.round=.03;for(let i=0;i<4;i++){k.box('gloss',-48.5+i*1.5,y,-271.5,1.15,2.25,1.15,'#8fb0b8');k.box('gloss',-48.5+i*1.5,y+2.25,-271.5,1.25,.14,1.25,'#e6e9e7');k.box('gloss',-48.5+i*1.5,y+.1,-270.91,.8,1.95,.04,'#dfe6e6');k.box('metal',-48.2+i*1.5,y+1,-270.87,.05,.14,.04,'#777')}k.build();g.add(G.signMesh('仮設トイレ',2.2,.4,-46.2,y+2.75,-270.9,0,{bg:'#1b4c7a',fg:'#fff',side:2}));
 const g2=P.tent=new THREE.Group(),q=new Kit(g2);P.g.add(g2);for(const x of[18.6,23])for(const z of[-288.4,-285])q.p('cyl','metal',x,y,z,.06,2.3,.06,'#d3d7d7');q.hip('double',20.8,y+2.3,-286.7,5,.9,4,'#f1efe8');q.round=.02;q.box('wood',20.8,y+.72,-285.4,3.6,.05,.7,'#a87c50');for(const x of[19.2,22.4])q.box('metal',x,y,-285.4,.05,.72,.6,'#8f9494');q.p('pail','metal',20.2,y+.77,-285.4,.6,.5,.6,'#cfd3d4');q.p('pail','metal',21.5,y+.77,-285.4,.5,.4,.5,'#cfd3d4');for(let i=0;i<6;i++)q.p('bowl','gloss',22.1+(i%2)*.18,y+.77+(i>>1)*.05,-285.3,.15,.07,.15,'#f4f1ec');q.build();g2.add(G.signMesh('炊き出し',2,.42,20.8,y+2.2,-284.68,0,{bg:'#c2452d',fg:'#fff',side:2}));
 const g3=P.desk=new THREE.Group(),w=new Kit(g3),Y=G.schoolY;P.g.add(g3);w.round=.015;w.box('metal',-24.2,Y,-300.4,2.6,.7,.7,'#d9d4c8');for(let i=0;i<12;i++)w.box('plain',-27.6+(i%4)*.62,Y+(i>>2)*.42,-299.2,.58,.4,.48,i%2?'#b58c5c':'#ad8351');for(let i=0;i<4;i++)w.label('box',-27.6+i*.62,Y+1.04,-299.445,.5,.34,{ry:PI});w.label('water',-23.4,Y+.9,-300.4,.2,.2);for(let i=0;i<6;i++)w.p('pet','gloss',-25.2+i*.11,Y+.7,-300.4,.07,.21,.07,'#8fc4dc');w.build();
}
P.update=(dt,s)=>{if(!P.g)return;P.t=(P.t||0)+dt;const chk=P.t>.5;if(chk)P.t=0;const T=s.T;
 if(chk){for(const o of P.list){o.on=o.area==s.area&&(!o.when||o.when(s))&&Math.hypot(o.x-s.x,o.z-s.z)<95;if(o.on)show(o);else if(o.g3)o.g3.visible=false}
  for(const v of P.veh){const on=T>=v.from&&T<v.to&&(!v.when||v.when(s));v.g.visible=on&&(s.area=='town'||s.area=='home'||s.area=='mallroof');if(on&&!v.b){v.b=1;if(Math.hypot(v.x-s.x,v.z-s.z)>6||s.area!='town')block(G.areas.town,v.x,v.z,v.w,v.d)}}
  if(G.noClerk)G.noClerk.visible=!G.clerk('konbini');P.site.visible=T>=1440;P.tent.visible=T>=2400;P.desk.visible=T>=3000;if(T>=1440&&!P.sb){P.sb=1;}}
 const bl=Math.sin(performance.now()*.012)>0;for(const v of P.veh)if(v.l&&v.g.visible)v.l.material.color.setHex(bl?0xff3a1a:0x3a0a06);
 for(const o of P.walk){if(!o.on||!o.g3)continue;let dx,dz,mv=o.spd;if(o.ring!=null){const a=performance.now()*.00052*(1+o.ring*.06)+o.ring*1.5,x=-24+Math.cos(a)*(4.2+Math.sin(a*3)*.5),z=-311.5+Math.sin(a)*2.9;dx=x-o.x;dz=z-o.z;o.x=x;o.z=z}
  else{const near=s.area=='town'&&Math.hypot(o.x-s.x,o.z-s.z);if(o.hold||near<2.1)mv=0;else{const tx=o.to[0]+(o.to[0]?2.6:4.2),tz=o.to[1]+2.6;dx=tx-o.x;dz=tz-o.z;const l=Math.hypot(dx,dz);if(l<.4){const p=o.at,c=nb(...o.to).filter(q=>q[0]!=p[0]||q[1]!=p[1]);o.at=o.to;o.to=(c.length?c:nb(...o.to))[o.r()*(c.length||1)|0]||p}else{const q=Math.min(l,o.spd*dt);o.x+=dx/l*q;o.z+=dz/l*q}}}
  if(mv){o.ph=(o.ph||0)+dt*(5.2+o.spd*1.15)/(PI*2)*FR;o.g3.m.geometry=o.g3.fr[(o.ph|0)%FR];o.ry=Math.atan2(dx,dz)}else{o.g3.m.geometry=o.g3.fr[2];if(o.hold)o.ry=Math.atan2(s.x-o.x,s.z-o.z)}
  o.y0=G.areas[o.area].yf(o.x,o.z);o.Y=o.y0+1.78*o.look.h;o.g3.position.set(o.x,o.y0,o.z);o.g3.rotation.y=o.ry||0}
};
P.spots=()=>P.list.filter(o=>o.on&&o.label&&o.f);
G.say=(t,p=1,v=.5)=>{if(G.muted)return;try{const u=new SpeechSynthesisUtterance(t);u.lang='ja-JP';u.pitch=p;u.volume=v;u.rate=.85;speechSynthesis.cancel();speechSynthesis.speak(u)}catch(e){}};
}
