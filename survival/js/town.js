// 町：道路、家、マンション、公園、高架、学校、海
{
const H=G.hgt, R=G.rng(77), pick=(a,r=R)=>a[r()*a.length|0], PI=Math.PI;
const RX=[-120,-60,0,60,120], RZ=[-125,-70,-10,60,130,200,280,360];
const BX=[[-170,-125],[-115,-65],[-55,-8],[8,55],[65,115],[125,170]];
const BZ=[[-120,-75],[-65,-15],[-5,55],[65,125],[135,195],[205,275],[285,355]];
G.roadsX=RX;G.roadsZ=RZ;G.blocksX=BX;G.blocksZ=BZ;
G.fires=[{x:-71,z:-38,s:1.5},{x:-52,z:-44,s:1.2},{x:100,z:-98,s:1.3},{x:-30,z:92,s:1.1},{x:-92,z:18,s:.9}];

// ---- 車 ----
const carBody=(()=>{const s=new THREE.Shape();s.moveTo(-2.1,.32);s.lineTo(-2.15,.75);s.quadraticCurveTo(-2.1,.98,-1.7,1);s.lineTo(1.05,.98);s.quadraticCurveTo(1.9,.92,2.1,.72);s.lineTo(2.12,.32);for(const x of[1.32,-1.32]){s.lineTo(x+.38,.32);s.absarc(x,.32,.38,0,PI,false);}s.closePath();return new THREE.ExtrudeGeometry(s,{depth:1.56,bevelEnabled:true,bevelSize:.06,bevelThickness:.06,bevelSegments:2,curveSegments:6}).translate(0,0,-.78)})();
const carTop=(h,b)=>{const s=new THREE.Shape();s.moveTo(-1.75+b,.95);s.quadraticCurveTo(-1.7+b,h,-1.2,h);s.lineTo(.1,h);s.quadraticCurveTo(.5,h-.03,1.15,.95);s.closePath();return new THREE.ExtrudeGeometry(s,{depth:1.36,bevelEnabled:true,bevelSize:.04,bevelThickness:.05,bevelSegments:1,curveSegments:5}).translate(0,0,-.68)};
const top1=carTop(1.48,.1),top2=carTop(1.72,-.15);
G.car=(k,x,z,ry,c,y,o={})=>{k.push(x,y??H(x,z),z,ry,o.rx||0,o.rz||0);const R0=k.round;k.round=.02;const t=o.van?top2:top1,h=o.van?1.76:1.52;
  k.geo('gloss',carBody,k.m,c);k.geo('win',t,k.m,'#1a2024');k.box('gloss',-.55,h-.05,0,1.45,.06,1.3,c);
  for(const s of[1,-1]){for(const q of[1.32,-1.32]){k.p('cyl','plain',q,.32,s*.72-s*.1,.64,.2,.64,'#161616',{rx:s*PI/2});k.p('cyl','metal',q,.32,s*.72+s*.02,.36,.1,.36,'#a9adb0',{rx:s*PI/2})}
    k.box('gloss',-.35,.98,s*.76,.07,h-1.02,.04,c);k.box('glow',2.1,.68,s*.56,.06,.13,.3,'#8d8f8c');k.box('plain',-2.16,.72,s*.62,.06,.16,.24,'#7c1712');k.box('gloss',.85,1,s*.92,.14,.12,.12,c)}
  k.box('plain',-2.2,.46,0,.04,.15,.34,'#e8e8e0');k.box('plain',2.17,.42,0,.05,.1,.9,'#1c1e20');k.box('plain',2.19,.52,0,.03,.12,.32,'#e8e8e0');k.box('metal',2.16,.66,0,.04,.04,.7,'#c9cdce');for(const s of[1,-1]){for(const q of[.35,-.75])k.box('metal',q,.86,s*.846,.16,.022,.02,'#c9cdce');k.box('plain',-.2,.36,s*.845,1.9,.08,.02,'#1c1e20');for(const q of[1.32,-1.32])for(let i=0;i<5;i++)k.box('plain',q+Math.cos(i*1.257)*.09,.305+Math.sin(i*1.257)*.09,s*.79,.034,.034,.012,'#3a3d3f')}k.round=R0;k.pop()};
const CC=['#e9e9e6','#c9cccd','#2a2c2f','#7b8288','#7a1f1c','#25405e','#d9d4c6'];

// ---- 家 ----
const WC=['#e8dfcf','#d9d2c4','#cfd3d2','#efece4','#c4b59d','#b9a48a','#a9b0ae','#e2d3bb'],RC=['#4d5358','#3d4a5c','#6a4436','#5b5b5b','#3a3f3c','#74665a'];
const win=(k,x,y,z,w,h,ry=0,lit)=>{k.push(x,y,z,ry);k.box('metal',0,-.05,.0,w+.12,h+.1,.07,'#b7babb');k.box(lit?'glow':'win',0,0,.025,w,h,.05,lit||'#27323a');k.box('metal',0,0,.055,.05,h,.04,'#b7babb');k.box('plain',0,-.1,.06,w+.2,.05,.14,'#d4d2cc');k.pop()};
G.win=win;
function house(k,x,z,ry,r,o={}){
  const w=8+r()*1.8,d=6.6+r()*1.4,wc=pick(WC,r),rc=pick(RC,r),wm=r()<.6?'siding':'plaster',two=r()<.85,fh=2.75;
  k.push(x,(o.y??H(x,z))+.1,z,ry,o.rx||0,o.rz||0);
  k.box('concrete',0,-1.4,0,w+.1,1.8,d+.1,'#9c9a95');
  k.box(wm,0,.4,0,w,fh*(two?2:1),d,wc);
  if(two){const lw=r()<.35?pick(['#8a6b4f','#6b6f72','#a08766'],r):null;if(lw)k.box(wm,0,.4,0,w+.04,fh,d+.04,lw);k.box('plain',0,.4+fh-.08,0,w+.12,.16,d+.12,'#8b857b')}
  const top=.4+fh*(two?2:1);
  if(r()<.62)k.gable('roof',0,top-.05,0,w+1.3,1.5+r()*.7,d+1.4,rc,wm,wc);else k.hip('roof',0,top-.05,0,w+1.3,1.5+r()*.5,d+1.3,rc);
  k.box('plain',0,top-.12,d/2+.66,w+1.2,.12,.1,'#6d6a66');
  // 玄関
  const dx=(r()<.5?-1:1)*w*.27;k.box('plain',dx,.4,d/2+.03,1,2.1,.08,pick(['#4a3224','#2f3537','#5c4030'],r));k.box('metal',dx+.36,1.35,d/2+.09,.04,.3,.05,'#c9c9c9');k.box('plain',dx,2.6,d/2+.5,1.7,.12,1.05,'#77726a');k.box('concrete',dx,-.3,d/2+.6,1.5,.55,1.2,'#aaa7a1');k.box('metal',dx-.7,-.2,d/2+.95,.08,2.8,.08,'#8f8f8f');
  win(k,-dx*.95,.75,d/2,2.3,1.75);
  if(two){win(k,dx*.9,fh+1.2,d/2,1.6,1.1);win(k,-dx*.95,fh+.7,d/2,2.2,1.75);
    k.box('plain',-dx*.95,fh+.35,d/2+.6,3.1,.14,1.2,'#c9c5bd');for(let i=0;i<9;i++)k.box('metal',-dx*.95-1.45+i*.3625,fh+.49,d/2+1.15,.04,.85,.04,'#d9d9d6');k.box('metal',-dx*.95,fh+1.33,d/2+1.15,3.05,.06,.08,'#d9d9d6');
    win(k,-w/2,fh+1.2,r()*2-1,1.3,1,-PI/2);win(k,w/2,fh+1.2,r()*2-1,1.3,1,PI/2);win(k,-w*.2,fh+1.2,-d/2,1.5,1,PI);win(k,w*.22,1.3,-d/2,1.2,.9,PI)}
  win(k,w/2,1.2,-.6,1.1,1,PI/2);
  k.box('plain',-w/2-.35,.05,d*.2,.34,.62,.85,'#dcdcd6');k.p('cyl','plain',-w/2-.54,.36,d*.2,.42,.02,.42,'#7d7d7d',{rz:PI/2});
  k.box('metal',w/2+.06,.3,d/2-.3,.08,top-.3,.08,'#8c8984');
  k.pop()}
function lot(k,x,z,ry,r,W=12.4,D=16){
  const y=H(x,z)+.1,f=ry?-1:1;
  k.patch('soil',x-W/2,z-D/2,x+W/2,z+D/2,.1,pick(['#8f8a78','#a19a88','#87866e','#9b9b95'],r),8);
  house(k,x+(r()-.5)*.8,z-f*1.7,ry,r);
  // 塀
  const ft=z+f*(D/2-.35);if(r()<.72){const c=pick(['#a8a59d','#c2bdb0','#8d8c88'],r),gx=(r()-.5)*4;for(const s of[-1,1]){const a=s<0?x-W/2:x+gx+1.5,b=s<0?x+gx-1.5:x+W/2;if(b>a)k.box('block',(a+b)/2,y-.4,ft,b-a,1.6,.16,c)}}
  k.box('block',x+W/2,y-.4,z,.14,1.5,D,'#a6a39b');
  if(r()<.42)G.car(k,x+W/2-3.4,z+f*(D/2-2.6),f>0?PI/2:-PI/2,pick(CC,r),y,{van:r()<.5});
  else if(r()<.7){const tx=x-W/2+1.5,tz=z+f*(D/2-1.9),s=1+r()*.7;k.p('cyl','plain',tx,y,tz,.16,1.6*s,.16,'#51402f');for(let i=0;i<4;i++)k.p('ico','leaf',tx+(r()-.5)*s,y+1.6*s+r()*.7*s,tz+(r()-.5)*s,1.4*s,1.2*s,1.4*s,pick(['#566b42','#5f7649','#4c603c'],r))}
}
// つぶれた家
function wreck(k,x,z,ry,r,y0){
  const y=(y0??H(x,z));k.push(x,y,z,ry,(r()-.5)*.1,(r()<.5?1:-1)*(.12+r()*.16));const wc=pick(WC,r),w=8.5,d=7;
  k.box('plaster',0,-.4,0,w,2.7,d,wc);k.gable('roof',0,2.2,0,w+1.4,1.8,d+1.4,pick(RC,r),'plaster',wc);win(k,-2,.6,d/2,2.1,1.3);win(k,2,.7,d/2,1.4,1);k.box('win',1,.4,d/2+.06,.05,1.8,.03,'#111',{rz:.6});k.pop();
  for(let i=0;i<46;i++){const a=r()*PI*2,q=3.4+r()*3.4,px=x+Math.cos(a)*q,pz=z+Math.sin(a)*q*.85;k.box(r()<.5?'wood':'plaster',px,y+.05+r()*.5,pz,.12+r()*.2,.09,1+r()*2.4,pick(['#8b6b4a','#6e5338','#b8ab98','#9b8c78'],r),{ry:r()*PI,rx:(r()-.5)*.8,rz:(r()-.5)*.5})}
  for(let i=0;i<30;i++){const a=r()*PI*2,q=4+r()*3;k.box('roof',x+Math.cos(a)*q,y+.05,z+Math.sin(a)*q,.34,.05,.3,'#50565a',{ry:r()*3,rx:r()*.6})}
}
G.wreck=wreck;
// 商店・ビル
const SHOP=[['喫茶 みなも','#5a2d20'],['北浜書店','#1d4d3a'],['理容 タカセ','#23355e'],['そば処 すみ田','#3a2a22'],['あおば薬局','#1f6b46'],['カメラの光洋','#7a1f1c'],['洋品 マルイチ','#54304e'],['ふじ鍼灸院','#355b63'],['酒店 大黒','#6b2a1c'],['まるや青果','#2e5f2d'],['文具のイトウ','#264a78'],['歯科 はまの','#3c6f82']];let shopI=0;
function shop(k,g,x,z,ry,r,W,D){
  const f=2+(r()*4|0),fh=3.3,y=H(x,z)+.1,c=pick(['#cbbfae','#b5b3ad','#d8d2c6','#9fa3a3','#a98f7a'],r),m=pick(['tile','plaster','concrete'],r),[nm,bg]=SHOP[shopI++%SHOP.length];
  k.push(x,y,z,ry);k.box(m,0,-1,0,W-.3,fh*f+1,D,c);k.box('concrete',0,fh*f,0,W-.1,.7,D+.2,'#a5a39d');k.box('win',0,fh*f+.25,0,W-.9,.5,D-.6,'#55565a');
  k.box('plain',0,0,D/2+.02,W-.9,2.6,.1,'#2b2d2e');k.box('win',-W*.14,.35,D/2+.09,W*.5,2.1,.05,'#33434a');k.box('metal',W*.28,0,D/2+.09,1.1,2.2,.06,'#80868a');k.box('metal',W*.28-.4,.8,D/2+.14,.04,.7,.05,'#ddd');
  k.box('fabric',0,2.65,D/2+.65,W-.9,.08,1.3,bg,{rx:.22});
  for(let i=1;i<f;i++)for(let q=-1;q<=1;q++)win(k,q*W*.29,i*fh+.9,D/2,W*.22,1.5);
  for(let i=0;i<f;i++)for(const q of[-2.6,1.6]){win(k,W/2-.15,i*fh+1,q,1.6,1.4,PI/2);win(k,-W/2+.15,i*fh+1,q,1.6,1.4,-PI/2)}
  k.box('plain',W*.2,fh*f+.7,-D*.2,1.7,1.4,1.2,'#9a9c9c');
  k.pop();const s=G.signMesh(nm,W-1.2,.95,0,0,0,0,{bg,fg:'#f4efe4'});s.position.set(x+Math.sin(ry)*(D/2+.1),y+3.2,z+Math.cos(ry)*(D/2+.1));s.rotation.y=ry;g.add(s)}
// 電柱
function pole(k,x,z,lean=0,o={}){const y=H(x,z);k.push(x,y,z,o.ry||0,0,lean);k.p('cyl','concrete',0,-.5,0,.34,10,.34,'#a9a7a1');for(const h of[8.8,8.1])k.box('metal',0,h,0,1.9,.1,.1,'#6f7374');for(const q of[-.85,0,.85])k.p('cyl','plain',q,8.9,0,.1,.24,.1,'#e8e6de');if(o.tr)k.p('cyl','metal',.42,6.6,0,.62,1.1,.62,'#8f9596');k.box('plain',0,1.6,.17,.24,1.1,.02,o.tr?'#e0c53a':'#ddd');k.pop()}
const wires=(g,list)=>{const p=[];for(const[a,b,ax]of list)for(const q of[-.85,0,.85]){let pv;for(let i=0;i<=8;i++){const t=i/8,x=G.lerp(a[0],b[0],t)+(ax?0:q),z=G.lerp(a[1],b[1],t)+(ax?q:0),y=G.lerp(H(...a),H(...b),t)+9.1-Math.sin(t*PI)*.9;if(pv)p.push(...pv,x,y,z);pv=[x,y,z]}}const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.add(new THREE.LineSegments(ge,new THREE.LineBasicMaterial({color:0x17191b})))};
// 自動販売機
G.vending=(k,x,y,z,ry,c,o={})=>{k.push(x,y,z,ry,o.rx||0,o.rz||0);const R0=k.round;k.round=.03;k.box('plain',0,0,0,1.0,.07,.62,'#2b2d2e');k.box('gloss',0,.06,0,1.1,1.84,.74,c);k.round=.008;k.box('plain',0,.98,.355,.98,.84,.03,'#e9ece9');for(let j=0;j<3;j++){k.box('metal',0,1.0+j*.265,.4,.96,.014,.09,'#b9bfc0');for(let i=0;i<8;i++){const x1=-.4+i*.115;(i+j)%3?(k.p('petS','glass',x1,1.014+j*.265,.4,.06,.19,.06,'#dfeef0'),k.wrapL(['water','tea','p6','p8','p13'][(i*3+j)%5],x1,1.07+j*.265,.4,.0615,.0615,.07,0,2,10),k.box('plain',x1,1.2+j*.265,.4,.022,.016,.022,'#f1efe8')):(k.p('canS','metal',x1,1.014+j*.265,.4,.066,.12,.066,'#c9cdce'),k.wrapL(['p9','p13','p8'][j],x1,1.026+j*.265,.4,.0675,.0675,.095,0,2,10));k.box('gloss',x1,.985+j*.265,.449,.05,.014,.008,'#5a3a36')}}k.box('glass',0,.97,.46,1.0,.86,.012,'#cfe3e6');k.box('metal',0,.955,.4,1.04,.025,.12,'#c9cdce');k.box('metal',0,1.825,.4,1.04,.025,.12,'#c9cdce');for(const q of[-.515,.515])k.box('metal',q,.955,.4,.025,.89,.12,'#c9cdce');
 k.box('plain',-.08,.22,.372,.7,.2,.02,'#17191a');k.box('glass',-.08,.24,.384,.66,.15,.01,'#8a9a9c');k.box('metal',.38,.6,.375,.2,.3,.014,'#d3d7d7');k.box('plain',.38,.81,.383,.09,.012,.006,'#111');k.box('plain',.38,.72,.383,.14,.03,.004,'#1c2a22');k.p('bolt','metal',.44,.65,.38,.03,.014,.03,'#e6e8e8',{rx:PI/2});k.box('plain',.38,.5,.375,.14,.07,.012,'#17191a');k.label('ic',-.3,.68,.3745,.24,.15);k.round=R0;k.pop()};
G.tree=(k,x,z,s,c,r=R)=>{const y=H(x,z);k.p('cyl','plain',x,y-.2,z,.26*s,2.6*s,.26*s,'#4c3d2f');for(let i=0;i<7;i++)k.p('ico','leaf',x+(r()-.5)*2.2*s,y+(2.7+r()*1.6)*s,z+(r()-.5)*2.2*s,(1.7+r())*s,(1.4+r()*.6)*s,(1.7+r())*s,pick(c,r))};

G.buildTown=function*(winter){G.wrecks=[];
  const T=G.town=new THREE.Group(),pre=G.pre=new THREE.Group(),post=G.post=new THREE.Group(),so=G.south=new THREE.Group(),sa=G.southAfter=new THREE.Group();T.add(pre,post,so,sa);sa.visible=false;
  const A=new G.Area('town',-176,-330,176,398,1,(x,z)=>H(x,z),{r:.45,outdoor:true});
  const leaf=winter?['#6b6a4e','#77714f','#5a6346','#837a5a']:['#56713f','#617d49','#4a6538','#6e8650'],ground=winter?'#8f866c':'#7f8f5c';
  let k=new G.Kit(T);
  // 地面
  k.patch('soil',-420,-560,420,-126,-.18,ground,14);k.patch('soil',-420,-126,-176,404,-.18,ground,20);k.patch('soil',176,-126,420,404,-.18,ground,20);k.patch('concrete',-176,-126,176,404,-.18,'#b3b0a8',20);
  k.patch('soil',-420,404,420,470,-.1,'#cbb995',10);
  for(const x of RX){const w=x?4:6;for(const[a,b]of[[-244,-126],[-126,398]])k.patch('asphalt',x-w,a,x+w,b,0,'#6a6b6d',a<-200?4:8)}
  RZ.forEach(z=>{const X=[-176,...RX,176];for(let i=0;i<X.length-1;i++){const a=X[i]+(i?(X[i]?4:6):0),b=X[i+1]-(i<X.length-2?(X[i+1]?4:6):0);k.patch('asphalt',a,z-4,b,z+4,0,'#6a6b6d',20)}});
  k.patch('asphalt',-124,-248,124,-240,.02,'#6a6b6d',8);
  const D=new G.Kit(T);// 白線
  for(let z=-238;z<396;z+=7){if(RZ.some(q=>Math.abs(q-z-1.5)<7))continue;D.patch('decal',-.08,z,.08,z+3.2,.03,'#d8d6cd')}
  for(const x of RX)for(const z of RZ){const w=x?4:6;for(const s of[-1,1]){for(let i=-w+.8;i<w-.4;i+=1)D.patch('decal',x+i,z+s*5.4-.0-1.1*(s<0?1:0),x+i+.5,z+s*5.4+1.1*(s>0?1:0)+(s<0?1.1:0),.03,'#d8d6cd')}}
  for(const x of RX)if(x)for(const s of[-1,1])for(const[a,b]of BZ)D.patch('decal',x+s*3.3-.06,a,x+s*3.3+.06,b,.03,'#cfcdc4',20);
  D.build({noCast:1});k.build({noCast:1});yield .08;
  // 街区。既定では街区の中は通れない
  for(const[a,b]of BX)for(const[c,d]of BZ)A.rect((a+b)/2,(c+d)/2,b-a,d-c,1,-.2);
  A.rect(-174,0,6,900,1);A.rect(174,0,6,900,1);
  const open=(x0,z0,x1,z1)=>A.rect((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,0,-.45);G.openRect=open;
  for(let bz=0;bz<BZ.length;bz++){
    const[z0,z1]=BZ[bz],par=bz>=5?so:T,kk=new G.Kit(par),pk=new G.Kit(pre),qk=new G.Kit(post);
    for(let bx=0;bx<BX.length;bx++){
      const[x0,x1]=BX[bx],r=G.rng(bz*31+bx*7+3);
      kk.patch('concrete',x0,z0,x1,z1,.08,'#a9a8a3',20);
      kk.box('concrete',(x0+x1)/2,H(0,z0)-.1,z0,x1-x0,.24,.16,'#b9b7b1');kk.box('concrete',(x0+x1)/2,H(0,z1)-.1,z1,x1-x0,.24,.16,'#b9b7b1');
      if((bz==2&&bx>=2&&bx<=4)||(bz==3&&bx==4))continue;
      const shopSide=(bx==2||bx==3)&&bz<6,W=x1-x0,n=Math.floor((W-(shopSide?13:0))/12.2),lw=(W-(shopSide?13:0))/n,rows=Math.floor((z1-z0)/16),dz=(z1-z0)/rows;
      if(shopSide){const sx=bx==2?x1-6.2:x0+6.2,ry=bx==2?PI/2:-PI/2,m=Math.floor((z1-z0)/9.5),q=(z1-z0)/m;for(let i=0;i<m;i++){const sz=z0+q*(i+.5);if(bz==4&&Math.abs(sz-165)<11)continue;shop(kk,par,sx,sz,ry,r,q,10.5)}}
      for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
        const x=x0+(shopSide&&bx==3?13:0)+lw*(i+.5),z=z0+dz*(j+.5);if(bz==4&&Math.abs(z-165)<15)continue;
        const ry=j<rows/2?PI:0,fire=G.fires.some(f=>Math.hypot(f.x-x,f.z-z)<7.5),q=r();
        if(fire||q<.13){lot(pk,x,z,ry,G.rng(j*9+i+bz*5+bx),lw,dz);qk.patch('soil',x-lw/2,z-dz/2,x+lw/2,z+dz/2,.1,fire?'#3b3632':'#948c7c',8);if(!fire&&bz<2)G.wrecks.push([x,z]);if(fire)burnt(qk,x,z,r);else wreck(qk,x,z,ry,r,H(x,z)+.1)}
        else if(q<.2){// 駐車場
          kk.patch('asphalt',x-lw/2,z-dz/2,x+lw/2,z+dz/2,.1,'#77787a',8);for(let c=0;c<3;c++)if(r()<.75)G.car(kk,x-lw/2+2.2+c*2.9,z,PI/2,pick(CC,r),H(x,z)+.1,{van:r()<.4})}
        else if(q<.27){for(let c=0;c<5;c++)G.tree(kk,x+(r()-.5)*(lw-4),z+(r()-.5)*(dz-5),.8+r()*.5,leaf,r)}
        else lot(kk,x,z,ry,r,lw,dz)}
    }
    kk.build();pk.build();qk.build();yield .1+bz*.07}
  function burnt(q,x,z,r){const y=H(x,z)+.1;for(let i=0;i<14;i++)q.box('wood',x-4+(i%5)*2,y,z-3+(i/5|0)*3,.18,1.8+r()*2.8,.18,'#1b1512',{rx:(r()-.5)*.4,rz:(r()-.5)*.4});for(let i=0;i<34;i++)q.box('wood',x+(r()-.5)*8,y+r()*.8,z+(r()-.5)*7,.16,.12,1+r()*3,pick(['#17110e','#241a15','#0e0c0b'],r),{ry:r()*3,rx:(r()-.5)*.7});q.box('roof',x,y+1.3,z,6.5,.16,4.5,'#26282a',{rx:.25,rz:.2})}
  special(T,A,leaf,winter);yield .68;
  hill(T,A,leaf);yield .74;
  street(T,A,leaf);yield .8;
  quake(A);south(sa,A);yield .84;
};

// ---- 特別な区画 ----
function special(T,A,leaf,winter){
  const k=new G.Kit(T),open=G.openRect,g3=H(30,28)+.1;
  // === マンション（12階建て） x13..47 z21..34 ===
  const X0=13,X1=47,ZN=22.6,ZS=32.6,FH=3;G.homeY=g3+27+.02;
  k.box('concrete',30,g3-1,27.6,34.6,1.3,12.6,'#8f8d88');
  k.box('tile',30,g3+.3,(ZN+ZS)/2,34,26.7,ZS-ZN,'#b39a83');          // 1〜9階
  k.box('tile',34,g3+27,(ZN+ZS)/2,26,3,ZS-ZN,'#b39a83');            // 10階の他の部屋
  const top=G.roofs.home=new THREE.Group();T.add(top);const tk=new G.Kit(top);
  tk.box('tile',30,g3+30,(ZN+ZS)/2,34,6,ZS-ZN,'#b39a83');tk.box('concrete',30,g3+36,27.6,35,1.1,13.6,'#a5a19a');tk.box('concrete',20,g3+37,27,5,2.6,5,'#a5a19a');tk.p('cyl','metal',38,g3+37.1,27,2.4,2,2.4,'#b9c0c2');
  for(let f=0;f<12;f++){const y=g3+f*FH+.0,q=f>=10?tk:k,open10=f==9;
    q.box('concrete',30,y-.12,33.4,34.2,.2,1.7,'#c8c4bc');q.box('concrete',30,y-.12,21.8,34.2,.2,1.7,'#c8c4bc');
    if(f)for(let u=0;u<4;u++){const cx=17.25+u*8.5;if(!(open10&&u==0)){
        q.box('win',cx-1.6,y+.1,ZS+.03,3.2,2.1,.06,'#222d34');q.box('win',cx+2,y+.1,ZS+.03,2.2,2.1,.06,'#222d34');q.box('metal',cx-1.6,y+.1,ZS+.07,.06,2.1,.05,'#ccc');
        q.box('plain',cx-1.8,y+.05,ZN-.04,.95,2.1,.08,'#5a4636');win(q,cx+1.4,y+1,ZN,1.5,1,PI)}
      q.box('concrete',cx+4.25,y,33.4,.12,2.85,1.6,'#c2beb6')}
    if(f&&!(open10)){q.box('concrete',30,y,34.2,34.2,.35,.1,'#d9d4ca');for(let i=0;i<57;i++)q.box('metal',13.2+i*.6,y+.35,34.2,.04,.75,.04,'#e3e1da');q.box('metal',30,y+1.08,34.2,34.2,.07,.09,'#e3e1da')}
    if(f){q.box('concrete',30,y,21,34.2,1.1,.12,'#cfc9bf')}}
  // 1階の入口
  k.box('plain',17,g3+.28,ZN-.06,4.4,2.6,.1,'#2d3133');k.box('glass',17,g3+.3,ZN-.12,3.8,2.4,.05,'#9cc');k.box('concrete',17,g3+2.75,20.2,6,.25,4,'#bdb8ae');for(const x of[14.4,19.6])k.box('tile',x,g3-.2,18.6,.4,3,.4,'#b39a83');
  T.add(G.signMesh('シーサイド北町',3.4,.5,17,g3+3.3,18.15,PI,{bg:'#4b3b30',fg:'#efe6d6'}));
  // 屋外階段
  k.box('concrete',10.9,g3-1,27,3.6,1.2,6.4,'#97948e');for(let f=0;f<10;f++)for(const s of[0,1]){for(let i=0;i<8;i++)k.box('concrete',10.1+s*1.6,g3+f*3+(s?1.5:0)+i*.1875,s?29-i*.5:25.2+i*.5,1.4,.2,.52,'#b3b0aa');k.box('metal',10.9,g3+f*3+(s?0:1.4)-.05,s?24.6:29.6,3.2,.12,1,'#9b9e9e')}for(const x of[9.2,12.6])for(const z of[24.2,30])k.box('metal',x,g3-.2,z,.16,31,.16,'#7d8182');
  for(let f=1;f<11;f++)for(const x of[9.2])k.box('metal',x,g3+f*3+.9,27.1,.06,.06,5.8,'#7d8182');
  // 受水槽
  k.box('concrete',50.5,g3-.3,26,5,.9,5,'#a6a39c');k.box('gloss',50.5,g3+.6,26,3.8,2.2,3.8,'#d7dcdb');for(let i=0;i<4;i++)k.box('metal',48.6,g3+.6,24.3+i*1.13,.06,2.2,.06,'#9aa');k.p('cyl','metal',48.2,g3+.55,24.6,.07,.5,.07,'#b98d3f',{rz:PI/2});
  T.add(G.signMesh('受水槽\n非常用給水栓',1.3,.6,48.4,g3+1.9,26.6,-PI/2,{bg:'#fff',fg:'#1b4c7a',h:236}));
  // 駐車場と植え込み
  k.patch('asphalt',8,-5,55,19,.1,'#717274',12);for(let i=0;i<9;i++){const x=24+i*3;k.patch('decal',x-.05,10,x+.05,16,.13,'#ddd');if([0,2,3,6,7].includes(i))G.car(k,x+1.5,13,PI/2,CC[i%7],H(x,13)+.1,{van:i%3==0})}
  for(let i=0;i<6;i++)G.tree(k,12+i*8,38+(i%2)*3,.9,leaf);for(let i=0;i<5;i++)G.tree(k,12+i*10,50,.8,leaf);k.patch('soil',8,35.4,55,55,.12,winter?'#8c8468':'#74854f',8);
  open(8,-5,55,20.4);open(8,35,55,55);open(48,19,55,36);A.rect(50.5,26,5,5,1);A.rect(10.9,27,3.6,6.4,1);for(const i of[0,2,3,6,7])A.rect(25.5+i*3,13,1.7,4.2,1);A.rect(14.4,18.6,.4,.4);A.rect(19.6,18.6,.4,.4);open(8,20,9,36);
  // === 公園 x-55..-8 z-5..55 ===
  k.patch('soil',-55,-5,-8,55,.12,winter?'#b0a283':'#b5a98a',10);open(-55,-5,-8,55);
  const tr=[[-52,-2],[-44,-2],[-34,-3],[-24,-2],[-12,0],[-52,14],[-53,30],[-51,46],[-40,52],[-26,52],[-12,51],[-11,36]];for(const[x,z]of tr){G.tree(k,x,z,1.15,leaf);A.rect(x,z,.5,.5)}
  const by=H(-30,20)+.12;// かまどベンチ
  k.box('concrete',-24,by,14,2.2,.42,.6,'#9a958c');k.round=.015;for(const q of[-.24,0,.24])k.box('wood',-24,by+.42,14+q,2.4,.07,.2,'#a87c50');A.rect(-24,14,2.4,.8);for(const q of[-.19,0,.19])k.box('wood',-34,by+.42,14+q,2,.05,.16,'#a87c50');for(const y of[.62,.76])k.box('wood',-34,by+y,14.3,2,.1,.03,'#a87c50',{rx:.15});k.round=0;k.box('metal',-34.8,by,14,.08,.42,.5,'#444');k.box('metal',-33.2,by,14,.08,.42,.5,'#444');A.rect(-34,14,2,.6);
  // 手押しポンプの防災井戸
  k.box('concrete',-40,by,28,1.6,.5,1.6,'#a5a29a');k.p('cyl','metal',-40,by+.5,28,.26,1,.26,'#2f5b46');k.box('metal',-40.25,by+1.55,28,1.1,.07,.07,'#2f5b46',{rz:.25});k.p('cyl','metal',-39.7,by+1.1,28,.09,.45,.09,'#2f5b46',{rz:-PI/2});A.rect(-40,28,1.6,1.6);T.add(G.signMesh('防災井戸（飲用不可）',1.8,.5,-40,by+2.3,28,0,{side:2,bg:'#fff',fg:'#1b4c7a'}));k.p('cyl','metal',-40.95,by,28,.05,2.6,.05,'#888');
  // マンホールトイレ
  for(let i=0;i<4;i++)k.p('cyl','metal',-20+i*2,by-.02,42,.75,.05,.75,'#5d6264');T.add(G.signMesh('災害用マンホールトイレ',2.6,.5,-17,by+1.6,43.4,0,{side:2,bg:'#1f6b46',fg:'#fff'}));k.p('cyl','metal',-18.2,by,43.45,.05,1.9,.05,'#888');k.p('cyl','metal',-15.8,by,43.45,.05,1.9,.05,'#888');
  // 遊具
  k.push(-30,by,36);for(const s of[-1.6,1.6]){k.p('cyl','metal',s,0,-.7,.08,2.4,.08,'#c4872b',{rx:.28});k.p('cyl','metal',s,0,.7,.08,2.4,.08,'#c4872b',{rx:-.28})}k.box('metal',0,2.26,0,3.3,.08,.08,'#c4872b');for(const s of[-.7,.7]){for(const q of[-.2,.2])k.box('metal',s+q,.55,0,.02,1.72,.02,'#888');k.box('plain',s,.5,0,.5,.05,.2,'#7a2c22')}k.pop();A.rect(-30,36,3.6,2);
  // 電話ボックス
  const px=-10.5,pz=-1.5,py=H(px,pz)+.12;for(const[a,b]of[[-.45,-.45],[.45,-.45],[-.45,.45],[.45,.45]])k.box('metal',px+a,py,pz+b,.07,2.3,.07,'#c9cccb');k.box('gloss',px,py+2.2,pz,1.05,.22,1.05,'#3c7a5c');for(const[a,b,w,d]of[[0,-.45,.85,.03],[-.45,0,.03,.85],[.45,0,.03,.85]])k.box('glass',px+a,py+.15,pz+b,w,2,d,'#bfe0dd');k.box('plain',px,py+.95,pz-.3,.4,.5,.22,'#4d8a68');k.box('plain',px-.12,py+1,pz-.17,.07,.3,.07,'#1c1c1c');A.rect(px,pz-.2,1.1,.9);T.add(G.signMesh('公衆電話',.9,.2,px,py+2.31,pz+.54,0,{bg:'#3c7a5c',fg:'#fff'}));
  // === コンビニの敷地 ===
  k.patch('asphalt',65,-5,95,24,.1,'#6d6e70',10);open(65,-5,95,6.8);for(let i=0;i<5;i++)k.patch('decal',70+i*3-.05,1,70+i*3+.05,6,.13,'#ddd');G.car(k,88,3.6,PI/2,'#c9cccd',H(88,3)+.1);A.rect(88,3.6,1.8,4.3);
  {const r=G.rng(8);for(let i=0;i<4;i++)lot(k,71+i*12.4,46,0,r,12.4,17);lot(k,71,32,0,r,12.4,14);for(const z of[4,20])lot(k,104,z,PI,r,18,16);lot(k,96,34,0,r,12.4,12);lot(k,108,34,0,r,12.4,12)}
  // === モール x66..114 z65..125 ===
  k.patch('asphalt',65,65,115,125,.1,'#717274',12);open(65,65,115,125);const my=G.mallY=H(90,77)+.17;
  k.box('concrete',90,my-1.2,98,46,1.2,42,'#9a9893');
  // 屋上駐車場（津波避難ビル）
  const mr=G.roofs.mall=new THREE.Group();T.add(mr);const rk=new G.Kit(mr);rk.box('concrete',90,my+5.2,98,46,.4,42,'#b7b4ad');rk.box('plaster',90,my+5.6,98,45.6,3.4,41.6,'#d8d3c8');rk.box('asphalt',90,my+9,98,46,.35,42,'#7a7b7d');for(const[x,z,w,d]of[[90,77.1,46,.2],[90,118.9,46,.2],[67.1,98,.2,42],[112.9,98,.2,42]])rk.box('concrete',x,my+9.35,z,w,1.05,d,'#c9c5bc');for(let i=0;i<7;i++)if(i!=3)G.car(rk,74+i*5,112,PI/2,CC[i],my+9.35,{van:i%2});rk.box('plaster',72,my+9.35,83,6,3,6,'#d8d3c8');rk.box('plain',72,my+9.4,86.05,1.2,2.2,.1,'#5b6468');
  mr.add(G.signMesh('ハマノモール',14,2.4,90,my+7.3,76.9,PI,{bg:'#b23a26',fg:'#fff6ea'}));mr.add(G.signMesh('津波避難ビル',6,1.4,72,my+7,76.88,PI,{bg:'#0d7a52',fg:'#fff'}));mr.add(G.signMesh('津波避難ビル',6,1.4,66.88,my+7,98,-PI/2,{bg:'#0d7a52',fg:'#fff'}));
  // 外階段
  for(let i=0;i<30;i++)k.box('metal',65.7,my-.1+i*.31,84+i*.62,1.3,.1,.64,'#a8acad');k.box('metal',65.05,my+4,93,.06,.06,20,'#a8acad',{rx:-.464});A.rect(65.7,94,1.4,20);
  A.rect(90,98,46,42,1);{const M=G.areas.mallroof=new G.Area('mallroof',67,77,113,119,.5,()=>my+9.37,{r:.4,outdoor:true});for(const[x,z,w,d]of[[90,77.1,46,.3],[90,118.9,46,.3],[67.1,98,.3,42],[112.9,98,.3,42],[72,83,6,6]])M.rect(x,z,w,d);for(let i=0;i<7;i++)if(i!=3)M.rect(74+i*5,112,1.8,4.4)}
  for(let i=0;i<4;i++)G.tree(k,70+i*13,69,.9,leaf);for(let i=0;i<4;i++)A.rect(70+i*13,69,.6,.6);
  // === 高架 z=165 ===
  const dy=G.deckY=8.8;for(let x=-168;x<172;x+=14){if(RX.some(q=>Math.abs(q-x)<7.5))continue;k.box('concrete',x,H(x,165)-1,165,2,dy-H(x,165),6,'#a9a59d')}
  k.box('concrete',0,dy-1.1,165,356,1.1,11,'#b4b0a7');for(const s of[-1,1])k.box('concrete',0,dy,165+s*5.4,356,1.1,.2,'#bfbbb2');k.box('soil',0,dy,165,356,.12,6.4,'#75706a');
  for(const s of[-2.2,2.2])for(const q of[-.53,.53])k.box('metal',0,dy+.2,165+s*.0+q+(s>0?1.6:-1.6),356,.12,.08,'#8b6f5b');for(let x=-176;x<176;x+=1.2)for(const s of[-1.6,1.6])k.box('concrete',x,dy+.08,165+s,.26,.13,2.1,'#8f8b84');
  for(let x=-168;x<172;x+=28){k.box('metal',x,dy,160.4,.2,6.4,.2,'#7a7f80');k.box('metal',x,dy+5.9,163,.14,.14,5.4,'#7a7f80')}
  // 高架の避難階段（x=2 付近、北側）
  k.box('metal',-10.5,dy-.1,157.6,3.4,.14,4,'#a2a6a6');for(let i=0;i<22;i++)k.box('metal',-10.5,dy-.3-i*.3,155.4-i*.5,1.5,.08,.52,'#a2a6a6');for(const s of[-.8,.8])k.box('metal',-10.5+s,H(0,150)+3.1,150,.06,.06,12.4,'#c4872b',{rx:-.54});
  k.build();tk.build();rk.build();
}
// ---- 高台 ----
function hill(T,A,leaf){
  const k=new G.Kit(T),r=G.rng(5);
  // 斜面は道だけ通れる
  A.rect(-61,-184,108,112,1,0);A.rect(61,-184,108,112,1,0);A.rect(-150,-184,50,112,1,0);A.rect(150,-184,50,112,1,0);A.rect(0,-184,0,0,0);
  A.rect(-150,-245,50,14,1,0);A.rect(150,-245,50,14,1,0);
  // 木（インスタンス）
  const pts=[];for(let i=0;i<2600;i++){const x=(r()-.5)*640,z=-132-r()*330;if(Math.abs(x)<176&&z>-242&&(Math.abs(x)<9||Math.abs(Math.abs(x)-120)<7))continue;if(z<-236&&z>-332&&Math.abs(x)<128)continue;if(z>-250&&z<-236&&Math.abs(x)<130)continue;pts.push([x,z,.9+r()*1.1])}
  for(let i=0;i<500;i++){const s=r()<.5?-1:1;pts.push([s*(180+r()*150),-130+r()*330,.9+r()*.9])}
  const crown=(()=>{const g=new THREE.IcosahedronGeometry(1,1),p=g.attributes.position,q=G.rng(3),mp={};for(let i=0;i<p.count;i++){const ky=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(2)).join();const s=mp[ky]??(mp[ky]=.8+q()*.45);p.setXYZ(i,p.getX(i)*s,p.getY(i)*s*1.15,p.getZ(i)*s)}g.computeVertexNormals();const c=new Float32Array(p.count*3).fill(1);g.setAttribute('color',new THREE.BufferAttribute(c,3));return g})();
  const far=new THREE.OctahedronGeometry(1.08,0);far.setAttribute('color',new THREE.BufferAttribute(new Float32Array(far.attributes.position.count*3).fill(1),3));pts.sort((a,b)=>(a[1]<-235||Math.abs(a[0])>205?1:0)-(b[1]<-235||Math.abs(b[0])>205?1:0));const nr=pts.filter(a=>!(a[1]<-235||Math.abs(a[0])>205)).length;
  const c1=new THREE.InstancedMesh(crown,G.M.leaf,nr*2),c2=new THREE.InstancedMesh(far,G.M.leaf,(pts.length-nr)*2),cm={setMatrixAt(i,m){i<nr*2?c1.setMatrixAt(i,m):c2.setMatrixAt(i-nr*2,m)},setColorAt(i,c){i<nr*2?c1.setColorAt(i,c):c2.setColorAt(i-nr*2,c)}},tg=new THREE.CylinderGeometry(.12,.2,2.4,6).translate(0,1.2,0);tg.setAttribute('color',new THREE.BufferAttribute(new Float32Array(tg.attributes.position.count*3).fill(1),3));const tm=new THREE.InstancedMesh(tg,G.M.plain,pts.length),m=new THREE.Matrix4(),c=new THREE.Color();
  pts.forEach(([x,z,s],i)=>{const y=H(x,z)+Math.max(0,(Math.abs(x)-176)*.12)*(Math.abs(x)>176?1:0)-.2;m.makeScale(s,s*1.2,s).setPosition(x,y,z);tm.setMatrixAt(i,m);tm.setColorAt(i,c.set('#4b3c2d'));for(let j=0;j<2;j++){const q=s*(j?1.15:1.7);m.makeRotationY(r()*6).scale(new THREE.Vector3(q,q*1.1,q)).setPosition(x+(r()-.5)*s,y+s*(j?4.3:2.9),z+(r()-.5)*s);cm.setMatrixAt(i*2+j,m);c.set(leaf[r()*leaf.length|0]).multiplyScalar(.75+r()*.45);cm.setColorAt(i*2+j,c)}});
  c1.receiveShadow=true;T.add(c1,c2,tm);c1.frustumCulled=c2.frustumCulled=tm.frustumCulled=false;
  // 学校
  const y=G.schoolY=22.05;k.patch('soil',-60,-328,60,-250,.05,'#b9a988',10);
  const bl=(x,z,w,d,f)=>{k.box('concrete',x,y-1,z,w,1.1,d,'#99958d');k.box('plaster',x,y,z,w,f*3.5,d,'#d9d1bf');k.box('concrete',x,y+f*3.5,z,w+.6,.8,d+.6,'#b2aa9a');for(let i=0;i<f;i++)for(let q=0;q<w/4-1;q++){win(k,x-w/2+3+q*4,y+i*3.5+1,z+d/2,3,1.7);if(i)win(k,x-w/2+3+q*4,y+i*3.5+1,z-d/2,3,1.7,PI)}};
  bl(22,-312,64,11,3);k.box('plain',22,y,-306.3,4,3,.4,'#3c4446');k.p('cyl','plain',22,y+8.4,-306.25,2,.12,2,'#f2f0e8',{rx:PI/2});k.box('plain',22,y+8.4,-306.1,.08,.8,.05,'#222');k.box('plain',22.25,y+8.4,-306.1,.55,.07,.05,'#222');
  A.rect(22,-312,64,11);for(const x of[-61,61])k.box('block',x,y-.6,-290,.2,1.9,78,'#a8a49a');A.rect(-61,-290,.3,80);A.rect(61,-290,.3,80);A.rect(0,-329,130,2);
  for(const[a,b]of[[-61,-6],[6,61]]){k.box('block',(a+b)/2,y-.6,-250.4,b-a,1.9,.2,'#a8a49a');A.rect((a+b)/2,-250.4,b-a,.3)}A.rect(-96,-292,66,82,1,0);A.rect(96,-292,66,82,1,0);A.rect(-150,-292,60,82,1,0);A.rect(150,-292,60,82,1,0);
  for(const x of[-6.4,6.4]){k.box('tile',x,y-.3,-250.4,.8,2.4,.8,'#8a6a55')}T.add(G.signMesh('高台小学校',1.9,.42,-7.9,y+1.05,-250.26,0,{bg:'#3d3a35',fg:'#efe8d8'}));T.add(G.signMesh('指定避難所\n指定緊急避難場所',2.6,1.2,9.5,y+1.2,-250.26,0,{bg:'#0d7a52',fg:'#fff',h:236}));
  // 給水タンク置き場・備蓄倉庫・掲示板
  k.box('plaster',50,y,-262,6,2.7,4,'#c9c3b2');k.box('metal',50,y,-259.95,2.4,2.2,.08,'#8d9698');k.box('metal',50,y+2.7,-262,6.4,.15,4.4,'#67787a');A.rect(50,-262,6,4);T.add(G.signMesh('防災備蓄倉庫',2.8,.45,50,y+2.45,-259.9,0,{bg:'#0d7a52',fg:'#fff'}));k.box('plain',52.2,y+1.2,-259.95,.35,.45,.12,'#b23a26');
  k.box('wood',12,y+.9,-254,2.6,1.4,.1,'#8a6844');k.box('plain',12,y+1,-253.93,2.3,1.2,.02,'#e8e2d2');for(const s of[-1.2,1.2])k.box('wood',12+s,y,-254,.1,2.4,.1,'#6e5236');A.rect(12,-254,2.6,.3);
  for(let i=0;i<10;i++){G.tree(k,-56+i*12.4,-326,1.1,leaf);if(Math.abs(-56+i*12.4)>9)G.tree(k,-56+i*12.4,-253,1,leaf)}
  for(const x of[-30,28]){k.box('metal',x,y,-292,.1,2.1,.1,'#ddd');k.box('metal',x,y,-286,.1,2.1,.1,'#ddd');k.box('metal',x,y+2.05,-289,.1,.1,6,'#ddd')}
  k.build();
  // 給水タンク（14時間後）と臨時バス（33時間後）
  const wt=G.tankG=new THREE.Group();T.add(wt);const wk=new G.Kit(wt);wk.box('metal',28,y,-263.4,3,.35,2,'#7d8486');wk.p('cap','gloss',28,y+1.25,-263.4,1.5,1.5,1.5,'#e6eae9',{rz:PI/2});for(const q of[-.6,0,.6])wk.p('cyl','metal',28+q,y+.45,-262.5,.07,.3,.07,'#b98d3f',{rx:PI/2});wk.build();wt.add(G.signMesh('応急給水所\n1人6リットルまで',1.8,.8,28,y+2.6,-262.4,0,{bg:'#1b4c7a',fg:'#fff',h:226,side:2}));
  const bs=G.busG=new THREE.Group();T.add(bs);const bk=new G.Kit(bs);bk.push(20,G.hgt(20,-244)+.02,-243,0);bk.box('gloss',0,.35,0,9.4,2.6,2.4,'#e7e2d2');bk.box('gloss',0,.35,0,9.42,.8,2.44,'#a34a2c');bk.box('win',0,1.5,0,8.8,1,2.46,'#1e272c');for(const a of[-3,3])for(const q of[-1.1,1.1])bk.p('cyl','plain',a,.45,q,.9,.24,.9,'#151515',{rx:PI/2});bk.pop();bk.build();bs.add(G.signMesh('臨時',1.4,.5,20,G.hgt(20,-244)+2.7,-244.27,PI,{bg:'#121414',fg:'#f0a35a'}));
  // 山並み
  const ridge=(d,h,c,seed,n=300)=>{const r=G.rng(seed),p=[],ix=[];let a=0;const ph=[r()*6,r()*6,r()*6];for(let i=0;i<=n;i++){const t=PI*(-.06+1.12*i/n),x=Math.cos(t)*d*1.25,z=-Math.sin(t)*d-60,yy=h*(.55+.25*Math.sin(t*5+ph[0])+.14*Math.sin(t*13+ph[1])+.06*Math.sin(t*31+ph[2])+.025*Math.sin(t*67+ph[0])+.015*Math.sin(t*131+ph[1]))*Math.min(1,.4+Math.min(i,n-i)/40);p.push(x,-12,z,x,yy,z);if(i<n){a=i*2;ix.push(a,a+2,a+1,a+1,a+2,a+3)}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({color:c,side:2}));T.add(m)};
  ridge(470,120,'#4c5b45',2);ridge(640,190,'#52625a',7);
}
// ---- 街路の物 ----
function street(T,A,leaf){
  const k=new G.Kit(T),q=new G.Kit(G.post),p=new G.Kit(G.pre),L=[],LP=[];
  for(const x of RX){const o=x?4.7:7.2;let pv=null;for(let z=-112;z<350;z+=27){if(Math.abs(z-165)<9||RZ.some(a=>Math.abs(a-z)<5.5)){z+=7}const pt=[x+o,z],bad=(x==60&&z>-60&&z<-25)||(x==-60&&z>60&&z<100);if(bad){pole(p,...pt);q.push(pt[0]-4,H(...pt)+.4,pt[1],.5,0,0);q.p('cyl','concrete',0,0,0,.34,9,.34,'#a9a7a1',{rz:PI/2-.04});q.pop();if(pv)LP.push([pv,pt,0]);pv=null;continue}pole(k,...pt,0,{tr:(z+x)%2==0});if(pv)L.push([pv,pt,0]);pv=pt}}
  wires(T,L);wires(G.pre,LP);
  // 信号（消えている）
  for(const x of[0,60,-60])for(const z of[-10,60,130]){const o=x?5:7.4,X=x+o,Z=z+5.2,y=H(X,Z);k.p('cyl','metal',X,y,Z,.16,5.6,.16,'#8f9494');k.box('metal',X-1.6,y+5.3,Z,3.2,.08,.08,'#8f9494');k.box('plain',X-2.6,y+5,Z,1.25,.42,.22,'#3b4040');['#1d3b33','#3a3417','#3c1815'].forEach((c,i)=>k.p('cyl','gloss',X-3+i*.4,y+5.21,Z+.12,.3,.03,.3,c,{rx:PI/2}))}
  // 避難誘導標識
  const sg=(x,z,ry,t)=>{const y=H(x,z)+.1;k.p('cyl','metal',x,y,z,.08,2.7,.08,'#9aa');T.add(G.signMesh(t,1.9,.62,x,y+2.4,z+.06*Math.cos(ry),ry,{side:2,bg:'#0d7a52',fg:'#fff',h:166}))};
  sg(8.4,-4,0,'津波避難場所\n高台小学校 600m');sg(-55.6,56,0,'津波避難場所\n高台小学校 750m');sg(65,56,0,'津波避難ビル\nハマノモール 屋上');sg(-115,-71,0,'津波避難場所\n↑ この先の坂');sg(116,-71,0,'津波避難場所\n↑ この先の坂');sg(9,128,0,'津波避難場所\n高台小学校 900m');sg(8.6,-120,0,'高台小学校\n↑ 坂の上');
  // 自動販売機・バス停
  G.vending(k,-9.4,H(-9,8)+.12,8,PI/2,'#a52c22');G.vending(k,-9.4,H(-9,9.4)+.12,9.3,PI/2,'#e4e2dc');A.rect(-9.4,8.7,1,2.4);G.vending(q,66.4,H(66,-3)+.45,-2,0,'#25508a',{rx:-1.45});A.rect(66.4,-2,1.4,2);
  k.p('cyl','metal',8.4,H(8,2),2,.07,2.3,.07,'#888');k.p('cyl','gloss',8.4,H(8,2)+2.1,2.0,.5,.05,.5,'#2d5b8a',{rx:PI/2});k.box('plain',8.4,H(8,2)+1.1,2,.4,.6,.04,'#e8e6de');
  // 乗り捨てられた車
  for(const[x,z,ry,c]of[[-2.6,-66,1.4,'#7b8288'],[2.8,20,1.75,'#e9e9e6'],[-3,48,1.5,'#7a1f1c'],[3.4,112,1.2,'#25405e'],[-62,34,1.7,'#c9cccd'],[122,-52,1.5,'#d9d4c6'],[40,-12,.1,'#2a2c2f'],[-88,62,.2,'#e9e9e6'],[84,58.5,3,'#7b8288'],[58,96,1.6,'#25405e'],[-118,-96,1.7,'#c9cccd'],[20,132,0,'#e9e9e6']]){G.car(q,x,z,ry,c);A.rect(x,z,Math.abs(Math.cos(ry))>.7?4.2:1.9,Math.abs(Math.cos(ry))>.7?1.9:4.2)}
  // バス（ずっと停まっている）
  const b=(kk,x,z)=>{const y=H(x,z);kk.box('gloss',x,y+.35,z,2.3,2.5,9,'#e7e2d2');kk.box('gloss',x,y+.35,z,2.34,.75,9.02,'#1d6a59');kk.box('win',x,y+1.5,z,2.36,.95,8.4,'#1e272c');for(const s of[-1,1])for(const w of[-3,3])kk.p('cyl','plain',x+s*1.05,y+.45,z+w,.9,.24,.9,'#151515',{rz:PI/2})};b(k,4.2,-88);A.rect(4.2,-88,2.4,9);
  k.build();p.build();q.build()}
// ---- 揺れのあとの道 ----
function quake(A){
  const k=new G.Kit(G.post),r=G.rng(21),D='decal';
  const crack=(x,z,len,ang,w)=>{let px=x,pz=z;const n=Math.ceil(len/1.4);for(let i=0;i<n;i++){const a=ang+(r()-.5)*1.1,nx=px+Math.cos(a)*1.4,nz=pz+Math.sin(a)*1.4,ww=w*(.35+Math.sin((i+.5)/n*PI)*.8),ox=-Math.sin(a)*ww/2,oz=Math.cos(a)*ww/2,h=(a,b)=>H(a,b)+.05;k.quad(D,[px+ox,h(px,pz),pz+oz],[nx+ox,h(nx,nz),nz+oz],[nx-ox,h(nx,nz),nz-oz],[px-ox,h(px,pz),pz-oz],'#0b0a0a');px=nx;pz=nz}};
  for(let i=0;i<70;i++){const v=r()<.6,x=v?pick(RX,r)+(r()-.5)*6:(r()-.5)*330,z=v?-120+r()*470:pick(RZ,r)+(r()-.5)*6;crack(x,z,4+r()*9,r()*PI,.1+r()*.25)}
  // 大きな地割れ：大通り z=-38（通れない）
  const fis=(x,z,w)=>{for(let i=-w;i<w;i+=.9){const j=Math.sin(i*1.3)*.7;k.quad(D,[x+i,H(x,z)+.06,z+1.5+j],[x+i+.95,H(x,z)+.06,z+1.5+Math.sin((i+.9)*1.3)*.7],[x+i+.95,H(x,z)+.06,z-1.5+Math.sin((i+.9)*1.7)*.6],[x+i,H(x,z)+.06,z-1.5+Math.sin(i*1.7)*.6],'#050404')}
    for(let i=-w;i<w;i+=1.5)for(const s of[-1,1])k.box('asphalt',x+i+r(),H(x,z)-.15+r()*.15,z+s*(2.2+r()*.7),1.6,.3,1.7,'#5f6062',{rx:s*(.12+r()*.28),ry:(r()-.5)*.5,rz:(r()-.5)*.2});A.rect(x,z,w*2+4,4.4)};
  fis(0,-38,7);fis(-120,28,4.6);
  // 倒壊した家が道をふさぐ：x=60
  wreck(k,59,-42,.4,r);wreck(k,61,-50,1.2,r);A.rect(60,-46,14,16);
  // 火災で通れない：x=-60 z=-40 / 土砂崩れ：大通りの坂 z=-178
  A.rect(-60,-40,14,22);
  for(let i=0;i<150;i++){const x=(r()-.5)*17,z=-178+(r()-.5)*15,s=.5+r()*1.8;k.p('rock','soil',x,H(x,z)+r()*1.5*(1-Math.abs(z+178)/9),z,s*1.3,s,s*1.2,pick(['#7a6446','#6a563c','#8b7455','#5d5a52'],r),{ry:r()*6,rx:r()*6})}k.p('cyl','plain',-3,H(0,-174)+1.4,-175,.4,9,.4,'#4b3c2d',{rz:1.45,ry:.5});A.rect(0,-178,20,17);
  // 液状化で浮いたマンホール
  for(const[x,z]of[[2,75],[-60.5,118],[60,180],[-2,226],[30,131]]){const y=H(x,z);k.p('cyl','concrete',x,y-.2,z,1.1,1.1,1.1,'#98958e');k.p('cyl','metal',x,y+.9,z,.8,.06,.8,'#565b5d');A.rect(x,z,1,1);k.p('cyl','mud',x,y-.0,z,4.4,.04,3.6,'#8d8371')}
  // 倒れたブロック塀
  for(const[x,z,ry]of[[-55.2,-20,0],[64,-22,0],[8.5,-60,0],[115.4,20,0],[-65,30,0]]){for(let i=0;i<14;i++)k.box('block',x+(r()-.5)*2.6,H(x,z)+.02+r()*.2,z+(r()-.5)*7,.4,.2,.2,'#a09d95',{ry:r()*3,rx:(r()-.5)*.6});k.box('block',x,H(x,z)+.05,z,1.5,.16,4,'#a6a39b',{rz:.08})}
  // 落ちたガラスと看板
  for(let i=0;i<220;i++){const s=r()<.5?-1:1,x=s*(6.4+r()*1.8),z=-60+r()*250;k.box('win',x,H(x,z)+.06,z,.1+r()*.2,.01,.06+r()*.2,'#9fb7bd',{ry:r()*3})}
  for(const z of[-24,84,104,142])k.box('gloss',7.2*(z%20?1:-1),H(0,z)+.1,z,.12,1,3.4,pick(['#a52c22','#23355e','#2e5f2d'],r),{rz:1.3,ry:.4});
  // 切れた電線
  G.wireSpot=[-62,82];const p=[];for(let i=0;i<24;i++){const f=t=>{const u=t/24;return[-55.3-u*7,H(-60,82)+Math.max(.06,8.8*(1-u*1.6)**2*(u<.62?1:0)),80+u*4+Math.sin(u*9)*.5]};p.push(...f(i),...f(i+1))}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));G.post.add(new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0x111111})));
  k.build()}
// ---- 津波のあとの海側 ----
function south(g,A){const k=new G.Kit(g),r=G.rng(63);k.patch('mud',-176,60,176,398,.13,'#6b5f4c',14);
  for(let i=0;i<900;i++){const x=(r()-.5)*346,z=205+r()*185;k.box(r()<.6?'wood':'plaster',x,H(x,z)+r()*.6,z,.15+r()*.4,.12+r()*.25,1+r()*3.6,pick(['#6e5338','#84745f','#5a4a38','#a39783'],r),{ry:r()*3,rx:(r()-.5)*.6,rz:(r()-.5)*.4})}
  for(let i=0;i<14;i++)wreck(k,(r()-.5)*320,215+r()*150,r()*3,r);for(let i=0;i<26;i++){const x=(r()-.5)*320,z=140+r()*220;G.car(k,x,z,r()*6,pick(CC,r),H(x,z)+.3,{rz:(r()-.5)*1.2,rx:(r()-.5)*.9})}
  k.build()}
}
