// 共通の道具：乱数、質感、形をまとめる仕組み
const G = window.G = { areas:{}, objs:[], roofs:{}, U:{ uP:{value:new THREE.Vector3()}, uC:{value:new THREE.Vector3()}, uCut:{value:0} } };
{
const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, smooth=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v)};
G.clamp=clamp;G.lerp=lerp;G.smooth=smooth;
G.rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};

// 地形の高さ（海 z=400、自宅 z=28、高台 z<-235）
G.hgt=(x,z)=>{
  if(z>400) return Math.max(-7,.6-(z-400)*.11);
  if(z>-130) return 3-z*.006;
  return lerp(3.78,22,smooth(-130,-238,z));
};
{ const s=G.smooth; G.smooth=(a,b,v)=>a<b?s(a,b,v):1-s(b,a,v); }

// ---- 質感 ----
function cv(s,f){const c=document.createElement('canvas');c.width=c.height=s;f(c.getContext('2d'),s);return c}
function noise(g,s,n,a,b,al){const r=G.rng(n*7+s);for(let i=0;i<n;i++){const v=a+(b-a)*r()|0;g.fillStyle=`rgba(${v},${v},${v},${al})`;const k=1+r()*2.4;g.fillRect(r()*s,r()*s,k,k)}}
function blotch(g,s,n,a,b,al,R){const r=G.rng(n*3+1);for(let i=0;i<n;i++){const v=a+(b-a)*r()|0,x=r()*s,y=r()*s,q=R*(.4+r());for(const ox of[-s,0,s])for(const oy of[-s,0,s]){if(x+ox+q<0||x+ox-q>s||y+oy+q<0||y+oy-q>s)continue;const d=g.createRadialGradient(x+ox,y+oy,0,x+ox,y+oy,q);d.addColorStop(0,`rgba(${v},${v},${v},${al})`);d.addColorStop(1,`rgba(${v},${v},${v},0)`);g.fillStyle=d;g.fillRect(x+ox-q,y+oy-q,q*2,q*2)}}}
const TX={
 asphalt:[4,(g,s)=>{g.fillStyle='#b9b9b9';g.fillRect(0,0,s,s);blotch(g,s,22,120,230,.25,70);noise(g,s,9000,90,240,.35)}],
 concrete:[4,(g,s)=>{g.fillStyle='#d6d6d6';g.fillRect(0,0,s,s);blotch(g,s,26,150,240,.25,80);noise(g,s,3500,140,250,.25);g.fillStyle='rgba(60,60,60,.16)';g.fillRect(0,s/2,s,2);g.fillRect(0,0,s,2)}],
 tile:[1.6,(g,s)=>{g.fillStyle='#a8a8a8';g.fillRect(0,0,s,s);const r=G.rng(5),h=s/8,w=s/4;for(let y=0;y<8;y++)for(let x=-1;x<5;x++){const v=205+r()*45|0;g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(x*w+(y%2?w/2:0)+1.5,y*h+1.5,w-3,h-3)}}],
 plaster:[3,(g,s)=>{g.fillStyle='#ececec';g.fillRect(0,0,s,s);blotch(g,s,18,215,250,.25,70);noise(g,s,4000,215,250,.25)}],
 siding:[1.8,(g,s)=>{g.fillStyle='#e6e6e6';g.fillRect(0,0,s,s);noise(g,s,2500,190,250,.3);for(let y=0;y<8;y++){g.fillStyle='rgba(40,40,40,.4)';g.fillRect(0,y*s/8,s,2);g.fillStyle='rgba(255,255,255,.5)';g.fillRect(0,y*s/8+2,s,2)}}],
 roof:[1.8,(g,s)=>{const r=G.rng(9);for(let y=0;y<8;y++)for(let x=0;x<8;x++){const v=170+r()*60|0,d=g.createLinearGradient(x*s/8,0,(x+1)*s/8,0);d.addColorStop(0,`rgb(${v*.55|0},${v*.55|0},${v*.55|0})`);d.addColorStop(.45,`rgb(${v},${v},${v})`);d.addColorStop(1,`rgb(${v*.6|0},${v*.6|0},${v*.6|0})`);g.fillStyle=d;g.fillRect(x*s/8,y*s/8,s/8,s/8);g.fillStyle='rgba(0,0,0,.4)';g.fillRect(x*s/8,y*s/8,s/8,3)}}],
 wood:[2,(g,s)=>{const r=G.rng(4);for(let y=0;y<8;y++){let x=-r()*s/2;while(x<s){const w=s*(.35+r()*.4),v=195+r()*50|0;g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(x,y*s/8,w,s/8);for(let i=0;i<9;i++){g.fillStyle=`rgba(80,80,80,${.05+r()*.12})`;g.fillRect(x,y*s/8+r()*s/8,w,1)}g.fillStyle='rgba(30,30,30,.45)';g.fillRect(x,y*s/8,1.5,s/8);x+=w}g.fillStyle='rgba(30,30,30,.4)';g.fillRect(0,y*s/8,s,1.5)}}],
 soil:[6,(g,s)=>{g.fillStyle='#bdbdbd';g.fillRect(0,0,s,s);blotch(g,s,40,150,220,.18,60);noise(g,s,12000,90,240,.33)}],
 block:[1.6,(g,s)=>{g.fillStyle='#8c8c8c';g.fillRect(0,0,s,s);const r=G.rng(8);for(let y=0;y<4;y++)for(let x=-1;x<3;x++){const v=195+r()*40|0;g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(x*s/2+(y%2?s/4:0)+2,y*s/4+2,s/2-4,s/4-4)}noise(g,s,5000,130,240,.25)}],
 fabric:[.6,(g,s)=>{g.fillStyle='#dedede';g.fillRect(0,0,s,s);for(let i=0;i<s;i+=4){g.fillStyle='rgba(60,60,60,.13)';g.fillRect(i,0,2,s);g.fillRect(0,i,s,2)}noise(g,s,3000,170,255,.3)}],
 floor:[1.2,(g,s)=>{g.fillStyle='#b5b5b5';g.fillRect(0,0,s,s);const r=G.rng(15);for(let y=0;y<2;y++)for(let x=0;x<2;x++){const v=232+r()*14|0;g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(x*s/2+1,y*s/2+1,s/2-2,s/2-2)}noise(g,s,1500,205,250,.3)}],
 leaf:[1,(g,s)=>{g.fillStyle='#8f8f8f';g.fillRect(0,0,s,s);const r=G.rng(31);for(let i=0;i<2600;i++){const v=90+r()*165|0;g.fillStyle=`rgba(${v},${v},${v},.75)`;g.beginPath();g.ellipse(r()*s,r()*s,5+r()*4,2+r()*2,r()*6.3,0,6.3);g.fill()}}],
 mud:[7,(g,s)=>{g.fillStyle='#a5a5a5';g.fillRect(0,0,s,s);blotch(g,s,50,50,230,.35,50);noise(g,s,5000,60,240,.3)}],
};
G.initMats=maxA=>{
  const M=G.M={}, size=512;
  const cut=m=>{m.onBeforeCompile=s=>{Object.assign(s.uniforms,G.U);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>','#include <project_vertex>\nvec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvWP=(modelMatrix*wq).xyz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;uniform vec3 uP,uC;uniform float uCut;').replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
      if(uCut>0.&&vWP.y>uP.y+1.05&&distance(vWP.xz,uP.xz)>.85){vec3 dd=uC-uP;float tt=dot(vWP-uP,dd)/dot(dd,dd);if(tt>.03&&tt<1.1){float rr=distance(vWP,uP+dd*tt);float ed=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.99,78.23)))*43758.5);if(rr<uCut*(.8+.2*ed))discard;}}`)};
    m.customProgramCacheKey=()=>'cut';return m};
  G.cut=cut;
  for(const k in TX){const[sc,f]=TX[k],c=cv(size,f),t=new THREE.CanvasTexture(c),b=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;for(const q of[t,b]){q.wrapS=q.wrapT=THREE.RepeatWrapping;q.anisotropy=Math.min(8,maxA)}
    M[k]=cut(new THREE.MeshStandardMaterial({map:t,bumpMap:b,bumpScale:k=='tile'||k=='roof'||k=='block'?1.4:k=='plaster'||k=='fabric'||k=='wood'?.12:k=='concrete'?.3:k=='floor'?.1:.6,roughness:k=='tile'?.55:k=='floor'?.32:k=='wood'?.6:k=='mud'?.86:.92,vertexColors:true}));M[k].userData.sc=sc}
  const S=(n,o)=>{M[n]=cut(new THREE.MeshStandardMaterial({vertexColors:true,...o}));M[n].userData.sc=1};
  S('plain',{roughness:.78});S('gloss',{roughness:.28,metalness:.05});S('metal',{roughness:.38,metalness:.75});
  S('skin',{roughness:.62});for(const q of[M.leaf.map,M.leaf.bumpMap])q.repeat.set(3,2.2);M.leaf.bumpScale=3;
  S('glass',{roughness:.06,metalness:.1,transparent:true,opacity:.28,depthWrite:false});
  S('win',{roughness:.1,metalness:.35});
  M.glow=cut(new THREE.MeshBasicMaterial({vertexColors:true}));M.glow.userData.sc=1;
  S('double',{roughness:.9,side:THREE.DoubleSide});
  S('decal',{roughness:.95,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6});
  M.sign={};
  G.initPrint(maxA);
};
// 文字入りの看板
G.sign=(text,o={})=>{
  const w=o.w||512,h=o.h||128,c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');
  g.fillStyle=o.bg||'#fff';g.fillRect(0,0,w,h);if(o.band){g.fillStyle=o.band;g.fillRect(0,h*.82,w,h*.18)}
  g.fillStyle=o.fg||'#222';g.textAlign='center';g.textBaseline='middle';
  const L=text.split('\n');let fs=Math.min(h/L.length*.68,o.fs||999);g.font=`900 ${fs}px "Noto Sans JP","Noto Sans CJK JP",sans-serif`;
  const mw=Math.max(...L.map(l=>g.measureText(l).width));if(mw>w*.92){fs*=w*.92/mw;g.font=`900 ${fs}px "Noto Sans JP","Noto Sans CJK JP",sans-serif`}
  L.forEach((l,i)=>g.fillText(l,w/2,h*(o.band?.44:.52)+(i-(L.length-1)/2)*fs*1.22));
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
  return G.cut(new THREE.MeshStandardMaterial({map:t,roughness:.7,side:o.side||THREE.FrontSide}));
};
G.signMesh=(text,W,H,x,y,z,ry,o)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(W,H),G.sign(text,{w:512,h:Math.max(32,512*H/W|0),...o}));m.position.set(x,y,z);m.rotation.y=ry||0;return m};

// ---- 形をまとめて1つのメッシュにする ----
const col=new THREE.Color(), V=new THREE.Vector3(), NM=new THREE.Matrix3();
const cache={};
const prim=G.prim={
  sph_l:()=>new THREE.SphereGeometry(.5,8,6), cap_l:()=>new THREE.CapsuleGeometry(.5,1,2,7), cyl_l:()=>new THREE.CylinderGeometry(.5,.5,1,7).translate(0,.5,0), tor_l:()=>new THREE.TorusGeometry(.5,.08,4,10), dome_l:()=>new THREE.SphereGeometry(.5,9,5,0,Math.PI*2,0,Math.PI/2), smile_l:()=>new THREE.TorusGeometry(.5,.13,3,6,Math.PI).rotateZ(Math.PI), ring_l:()=>new THREE.TorusGeometry(.5,.035,3,10),
  cyl:()=>new THREE.CylinderGeometry(.5,.5,1,14).translate(0,.5,0), cone:()=>new THREE.ConeGeometry(.5,1,14).translate(0,.5,0),
  sph:()=>new THREE.SphereGeometry(.5,16,12), ico:()=>new THREE.IcosahedronGeometry(.5,1), rock:()=>new THREE.IcosahedronGeometry(.5,0),
  cap:()=>new THREE.CapsuleGeometry(.5,1,5,14), tor:()=>new THREE.TorusGeometry(.5,.08,8,24),
  ring:()=>new THREE.TorusGeometry(.5,.035,8,28), smile:()=>new THREE.TorusGeometry(.5,.13,6,16,Math.PI).rotateZ(Math.PI),
  // 顔：あごに向かって細くなる球 / 髪：顔の前だけ内側へ引っこめた球
  face:()=>{const g=new THREE.SphereGeometry(.5,G.lod?13:28,G.lod?10:22),p=g.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const d=Math.max(0,-y*2);x*=1-.34*d*d;z*=z>0?1-.10*d*d:1-.42*d;p.setXYZ(i,x,y,z)}g.computeVertexNormals();return g},
  hair:()=>{const g=new THREE.SphereGeometry(.5,G.lod?15:36,G.lod?11:26),p=g.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const f=G.smooth(.02,.16,z)*G.smooth(.27+.35*x*x,.2+.35*x*x,y),k=1-.3*f;p.setXYZ(i,x*k,y*k,z*k)}g.computeVertexNormals();return g},
  get face_l(){return this.face}, get hair_l(){return this.hair},
  dome:()=>new THREE.SphereGeometry(.5,18,9,0,Math.PI*2,0,Math.PI/2),
};
class Kit{
  constructor(g){this.g=g;this.b={};this.st=[];this.m=new THREE.Matrix4()}
  push(x,y,z,ry=0,rx=0,rz=0,s=1){this.st.push(this.m.clone());this.m.multiply(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),new THREE.Vector3(s,s,s)));return this}
  pop(){this.m=this.st.pop();return this}
  buf(n){return this.b[n]||(this.b[n]={p:[],n:[],u:[],c:[],i:[]})}
  mat(x,y,z,r){const q=new THREE.Quaternion();if(r)q.setFromEuler(new THREE.Euler(r.rx||0,r.ry||0,r.rz||0,'YXZ'));return new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),q,new THREE.Vector3(1,1,1)).premultiply(this.m)}
  // y は底面
  box(n,x,y,z,w,h,d,c='#fff',r){
    const b=this.buf(n),m=this.mat(x,y,z,r),s=G.M[n].userData.sc,X=w/2,Z=d/2;NM.setFromMatrix4(m);col.set(c);
    const F=[[0,0,1,w,h,[-X,0,Z],[X,0,Z],[X,h,Z],[-X,h,Z]],[0,0,-1,w,h,[X,0,-Z],[-X,0,-Z],[-X,h,-Z],[X,h,-Z]],[1,0,0,d,h,[X,0,Z],[X,0,-Z],[X,h,-Z],[X,h,Z]],[-1,0,0,d,h,[-X,0,-Z],[-X,0,Z],[-X,h,Z],[-X,h,-Z]],[0,1,0,w,d,[-X,h,Z],[X,h,Z],[X,h,-Z],[-X,h,-Z]],[0,-1,0,w,d,[-X,0,-Z],[X,0,-Z],[X,0,Z],[-X,0,Z]]];
    const uo=(x*.37+z*.21)%1;
    for(const f of F){const k=b.p.length/3;for(let i=0;i<4;i++){V.set(...f[5+i]).applyMatrix4(m);b.p.push(V.x,V.y,V.z);V.set(f[0],f[1],f[2]).applyMatrix3(NM).normalize();b.n.push(V.x,V.y,V.z);b.c.push(col.r,col.g,col.b);b.u.push(uo+(i==1||i==2?f[3]:0)/s,(i>1?f[4]:0)/s)}b.i.push(k,k+1,k+2,k,k+2,k+3)}
    return this}
  geo(n,g,m,c='#fff',us=1){
    const b=this.buf(n),k=b.p.length/3,P=g.attributes.position,N=g.attributes.normal,T=g.attributes.uv;col.set(c);NM.getNormalMatrix(m);
    for(let i=0;i<P.count;i++){V.fromBufferAttribute(P,i).applyMatrix4(m);b.p.push(V.x,V.y,V.z);V.fromBufferAttribute(N,i).applyMatrix3(NM).normalize();b.n.push(V.x,V.y,V.z);b.c.push(col.r,col.g,col.b);b.u.push(T?T.getX(i)*us:0,T?T.getY(i)*us:0)}
    if(g.index)for(let i=0;i<g.index.count;i++)b.i.push(k+g.index.getX(i));else for(let i=0;i<P.count;i++)b.i.push(k+i);
    return this}
  // 円柱・球など。cyl/cone は底面、他は中心
  p(kind,n,x,y,z,w,h,d,c,r){const lk=G.lod&&prim[kind+'_l']?kind+'_l':kind,g=cache[lk]||(cache[lk]=prim[lk]());const m=this.mat(x,y,z,r).multiply(new THREE.Matrix4().makeScale(w,h,d));return this.geo(n,g,m,c)}
  tri(n,a,b2,c2,c='#fff',uv){const b=this.buf(n),k=b.p.length/3,A=new THREE.Vector3(...a).applyMatrix4(this.m),B=new THREE.Vector3(...b2).applyMatrix4(this.m),C=new THREE.Vector3(...c2).applyMatrix4(this.m),nn=B.clone().sub(A).cross(C.clone().sub(A)).normalize();col.set(c);[A,B,C].forEach((v,i)=>{b.p.push(v.x,v.y,v.z);b.n.push(nn.x,nn.y,nn.z);b.c.push(col.r,col.g,col.b);b.u.push(...(uv?uv[i]:[v.x*.4,v.y*.4+v.z*.4]))});b.i.push(k,k+1,k+2);return this}
  quad(n,a,b,c,d,co,uw=1,uh=1){return this.tri(n,a,b,c,co,[[0,0],[uw,0],[uw,uh]]).tri(n,a,c,d,co,[[0,0],[uw,uh],[0,uh]])}
  // 切妻屋根。棟は x 方向
  gable(n,x,y,z,w,h,d,c,wall,wc){const X=w/2,Z=d/2,s=G.M[n].userData.sc,L=Math.hypot(Z,h);this.push(x,y,z);
    this.quad(n,[-X,0,Z],[X,0,Z],[X,h,0],[-X,h,0],c,w/s,L/s);this.quad(n,[X,0,-Z],[-X,0,-Z],[-X,h,0],[X,h,0],c,w/s,L/s);
    this.quad(n,[X,-.12,Z],[-X,-.12,Z],[-X,h-.12,0],[X,h-.12,0],'#777',w/s,L/s);this.quad(n,[-X,-.12,-Z],[X,-.12,-Z],[X,h-.12,0],[-X,h-.12,0],'#777',w/s,L/s);
    const xi=X-.45;for(const q of[1,-1]){const a=[q*xi,0,Z-.4],b=[q*xi,0,-Z+.4],t=[q*xi,h-.18,0];q>0?this.tri(wall,a,b,t,wc):this.tri(wall,b,a,t,wc)}
    this.box('plain',0,h-.06,0,w+.05,.14,.22,'#4a4a4c');return this.pop()}
  // 寄棟
  hip(n,x,y,z,w,h,d,c){const X=w/2,Z=d/2,R=Math.max(.3,X-Z),s=G.M[n].userData.sc,L=Math.hypot(Z,h);this.push(x,y,z);
    this.quad(n,[-X,0,Z],[X,0,Z],[R,h,0],[-R,h,0],c,w/s,L/s);this.quad(n,[X,0,-Z],[-X,0,-Z],[-R,h,0],[R,h,0],c,w/s,L/s);this.tri(n,[X,0,Z],[X,0,-Z],[R,h,0],c,[[0,0],[d/s,0],[d/2/s,L/s]]);this.tri(n,[-X,0,-Z],[-X,0,Z],[-R,h,0],c,[[0,0],[d/s,0],[d/2/s,L/s]]);
    this.quad('plain',[-X,0,-Z],[X,0,-Z],[X,0,Z],[-X,0,Z],'#8a8178');return this.pop()}
  // 地形に沿う面
  patch(n,x0,z0,x1,z1,off,c,st=8,f){const b=this.buf(n),nx=Math.max(1,Math.ceil((x1-x0)/st)),nz=Math.max(1,Math.ceil((z1-z0)/st)),k=b.p.length/3,s=G.M[n].userData.sc;col.set(c);const q=new THREE.Color();
    for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=lerp(x0,x1,i/nx),z=lerp(z0,z1,j/nz),h=G.hgt(x,z)+(f?f(x,z):0);b.p.push(x,h+off,z);const e=.5,dz=(G.hgt(x,z+e)-G.hgt(x,z-e)),l=Math.hypot(1,dz);b.n.push(0,1/l,-dz/l);q.copy(col);const v=.93+.12*Math.abs(Math.sin(x*.13+z*.09)*Math.cos(z*.07));b.c.push(q.r*v,q.g*v,q.b*v);b.u.push(x/s,-z/s)}
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=k+j*(nx+1)+i;b.i.push(a,a+nx+1,a+1,a+1,a+nx+1,a+nx+2)}return this}
  build(o={}){const out=[];for(const n in this.b){const b=this.b[n],g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(b.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(b.u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(b.c,3));g.setIndex(b.i);const m=new THREE.Mesh(g,G.M[n]);m.castShadow=n!='glass'&&n!='glow'&&!o.noCast;m.receiveShadow=n!='glow';m.matrixAutoUpdate=!o.static;this.g.add(m);out.push(m)}this.b={};return out}
}
G.Kit=Kit;

// ---- 歩ける場所の格子 ----
class Area{
  constructor(id,x0,z0,x1,z1,c,yf,o={}){Object.assign(this,{id,x0,z0,x1,z1,c,yf,...o});this.w=Math.ceil((x1-x0)/c);this.h=Math.ceil((z1-z0)/c);this.g=new Uint8Array(this.w*this.h);this.r=o.r??.28;G.areas[id]=this}
  idx(x,z){const i=Math.floor((x-this.x0)/this.c),j=Math.floor((z-this.z0)/this.c);return i<0||j<0||i>=this.w||j>=this.h?-1:j*this.w+i}
  rect(x,z,w,d,v=1,pad=this.r){const a=Math.floor((x-w/2-pad-this.x0)/this.c),b=Math.ceil((x+w/2+pad-this.x0)/this.c),e=Math.floor((z-d/2-pad-this.z0)/this.c),f=Math.ceil((z+d/2+pad-this.z0)/this.c);for(let j=Math.max(0,e);j<Math.min(this.h,f);j++)for(let i=Math.max(0,a);i<Math.min(this.w,b);i++)this.g[j*this.w+i]=v}
  free(x,z){const i=this.idx(x,z);return i>=0&&!this.g[i]}
  near(x,z,R=6){if(this.free(x,z))return[x,z];for(let r=this.c;r<R;r+=this.c)for(let a=0;a<16;a++){const X=x+Math.cos(a*Math.PI/8)*r,Z=z+Math.sin(a*Math.PI/8)*r;if(this.free(X,Z))return[X,Z]}return null}
  // A*（8方向）。届かない時は一番近い所まで
  path(sx,sz,tx,tz){
    const W=this.w,H=this.h,g=this.g,s=this.idx(sx,sz);let t=this.idx(clamp(tx,this.x0,this.x1-.01),clamp(tz,this.z0,this.z1-.01));if(s<0)return null;
    const N=W*H;if(!this.gs){this.gs=new Float32Array(N);this.fr=new Int32Array(N);this.sn=new Int32Array(N);this.k=0}this.k++;
    const gs=this.gs,fr=this.fr,sn=this.sn,K=this.k,ti=t%W,tj=t/W|0,hq=[],hv=[];
    const hh=i=>{const a=Math.abs(i%W-ti),b=Math.abs((i/W|0)-tj);return a>b?a+.414*b:b+.414*a};
    const push=(i,f)=>{let n=hq.length;hq.push(i);hv.push(f);while(n){const p=n-1>>1;if(hv[p]<=f)break;hq[n]=hq[p];hv[n]=hv[p];n=p}hq[n]=i;hv[n]=f};
    const pop=()=>{const r=hq[0],i=hq.pop(),f=hv.pop(),L=hq.length;if(L){let n=0;for(;;){let c=n*2+1;if(c>=L)break;if(c+1<L&&hv[c+1]<hv[c])c++;if(hv[c]>=f)break;hq[n]=hq[c];hv[n]=hv[c];n=c}hq[n]=i;hv[n]=f}return r};
    gs[s]=0;fr[s]=-1;sn[s]=K;push(s,hh(s));let best=s,bh=hh(s),it=0;
    while(hq.length&&it++<150000){const i=pop();const hi=hh(i);if(hi<bh){bh=hi;best=i}if(i==t){best=t;break}const x=i%W,y=i/W|0;
      for(let dy=-1;dy<2;dy++)for(let dx=-1;dx<2;dx++){if(!dx&&!dy)continue;const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=W||ny>=H)continue;const j=ny*W+nx;if(g[j])continue;if(dx&&dy&&(g[y*W+nx]||g[ny*W+x]))continue;const c=gs[i]+(dx&&dy?1.414:1);if(sn[j]!=K||c<gs[j]-1e-4){sn[j]=K;gs[j]=c;fr[j]=i;push(j,c+hh(j)*1.001)}}}
    let P=[],i=best;while(i>=0){P.push([this.x0+(i%W+.5)*this.c,this.z0+((i/W|0)+.5)*this.c]);i=fr[i]}P.reverse();
    const out=[P[0]];let a=0;while(a<P.length-1){let b=Math.min(P.length-1,a+60);while(b>a+1&&!this.los(P[a],P[b]))b--;out.push(P[b]);a=b}
    out.reached=best==t;return out}
  los(a,b){const d=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(d/(this.c*.45));for(let i=1;i<n;i++)if(!this.free(lerp(a[0],b[0],i/n),lerp(a[1],b[1],i/n)))return false;return true}
}
G.Area=Area;
// 触れる物の登録
G.obj=o=>{G.objs.push(o);return o};
}
