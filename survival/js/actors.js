// 人物、空と天気、火災、津波
{
const PI=Math.PI,{lerp,clamp,smooth}=G;
// ---- 人物 ----
const LOOK={
  male:{h:1.02,skin:'#d9a883',hair:'#1d1916',top:'#46586a',bot:'#4a4a4c',sh:.215},
  female:{h:.96,skin:'#e3b795',hair:'#2b1d17',top:'#b98a86',bot:'#5b6270',sh:.19},
  mother:{h:.93,skin:'#d9b093',hair:'#77706b',top:'#7d6a8c',bot:'#4c4a4f',sh:.195}};
G.Human=class{
  constructor(kind){const c=typeof kind=='object';this.kind=c?kind.base:kind;this.L=c?kind:LOOK[kind];this.g=new THREE.Group();this.ph=0;this.wear('')}
  wear(key,w={}){if(this.key===key&&this.root)return;this.key=key;if(this.root)this.g.remove(this.root);
    const L=this.L,R=this.root=new THREE.Group();this.g.add(R);R.scale.setScalar(L.h);const J=this.J={},M=G.M;
    const jt=(n,p,x,y,z)=>{const o=new THREE.Group();o.position.set(x,y,z);p.add(o);J[n]=o;return o};
    const kit=(o,f)=>{const k=new G.Kit(o);f(k);k.build()};const fem=this.kind!='male';
    const top=w.coat?(L.coat||'#2f3a3c'):L.top,sl=w.coat||w.winter?top:null,bot=L.bot;
    const hip=jt('hip',R,0,.9,0);
    kit(hip,k=>{k.p('cap','fabric',0,-.02,0,.32,.12,.22,bot);k.p('sph','fabric',0,-.05,0,.35,.24,.25,bot)});
    const tor=jt('tor',hip,0,.04,0);
    kit(tor,k=>{const s=L.sh*2+(w.coat?.1:.02),d=w.coat?.3:.225;k.p('cap','fabric',0,.13,0,s*.82,.16,d,top);k.p('cap','fabric',0,.33,0,s,.17,d*1.03,top);k.p('sph','fabric',0,.43,0,s*1.02,.2,d*.92,top);
      if(w.coat){k.p('cyl','fabric',0,-.16,0,s*.98,.28,d*1.12,top);k.p('tor','fabric',0,.53,0,.24,.24,.5,L.coat||'#263032',{rx:PI/2});k.box('metal',0,-.12,d*.55,.015,.6,.015,'#9aa')}
      if(w.paper&&!w.coat){k.p('cyl','plain',0,.05,0,s*1.06,.34,d*1.18,'#d8d5ca');for(let i=0;i<6;i++)k.box('plain',0,.09+i*.05,d*.6,.22,.012,.01,'#8d8b84')}
      if(w.poncho){k.p('cone','glass',0,-.42,0,.95,1.25,.8,'#e4eef0');k.p('cyl','glass',0,-.42,0,.8,.75,.6,'#e4eef0')}
      if(L.vest){k.p('cap','gloss',0,.22,0,s*1.0,.26,d*1.13,L.vest);k.box('glow',0,.2,d*.585,s*.62,.03,.006,'#e9e6da');k.box('glow',0,.2,-d*.585,s*.62,.03,.006,'#e9e6da')}if(L.apron){k.box('fabric',0,-.22,d*.56,s*.8,.62,.012,L.apron)}
      if(w.towel)k.p('tor','fabric',0,.53,0,.25,.25,.55,'#8fb7c4',{rx:PI/2});
      k.p('cap','fabric',0,.435,0,.1,L.sh*1.35,.115,top,{rz:PI/2});if(!w.nobag){
      k.box('fabric',-.02,-.02,-.2,.34,.36,.14,'#5a4a36');k.box('fabric',.13,.02,-.12,.035,.5,.02,'#4a3c2b');k.box('fabric',-.15,.02,-.12,.035,.5,.02,'#4a3c2b');
      for(const x of[-.14,.12])k.box('fabric',x,.1,d*.5,.035,.4,.015,'#4a3c2b')}
      if(w.water)k.p('cap','glass',.02,.1,-.33,.3,.16,.2,'#a9d3e2');
      k.p('cyl','skin',0,.5,.005,.105,.13,.11,L.skin)});
    const hd=jt('head',tor,0,.72,.01);if(L.hs)hd.scale.setScalar(L.hs);
    kit(hd,k=>{const s=L.skin,h=L.hair;k.p('face','skin',0,0,0,.19,.27,.215,s);k.p('sph','skin',0,-.016,.104,.026,.034,.026,s);
      for(const e of[-1,1]){k.p('sph','skin',e*.093,-.002,-.008,.026,.058,.04,s);k.p('sph','gloss',e*.039,.018,.0885,.036,.0165,.018,'#f1ece4');k.p('sph','gloss',e*.0385,.0175,.0935,.0165,.0165,.012,'#2a1a12');k.box('plain',e*.039,.0255,.0965,.038,.0035,.006,'#3a2820',{ry:e*.32});k.box('plain',e*.04,.043,.0955,.042,.006,.007,h,{rz:-e*.1,ry:e*.34})}
      k.p('smile','plain',0,-.062,.0945,.046,.012,.012,'#a35a50');if(this.kind=='mother'){for(const e of[-1,1]){k.p('ring','plain',e*.0395,.016,.106,.05,.042,.05,'#5a463a',{ry:e*.12});k.box('plain',e*.078,.02,.05,.003,.004,.1,'#5a463a')}k.box('plain',0,.02,.109,.026,.003,.003,'#5a463a')}
      // 髪
      k.p('hair','plain',0,.026,-.012,.222,.262,.25,h);k.p('sph','plain',-.02,.098,.052,.15,.06,.1,h,{rz:.22});
      if(this.kind=='female'){k.p('sph','plain',0,-.03,-.062,.2,.25,.14,h);k.p('cap','plain',0,-.15,-.095,.11,.16,.06,h);for(const e of[-1,1])k.p('cap','plain',e*.092,-.03,.02,.03,.1,.05,h)}else if(this.kind=='mother'){for(const e of[-1,1])k.p('cap','plain',e*.093,-.012,.01,.036,.075,.075,h);k.p('sph','plain',0,-.03,-.06,.205,.17,.13,h)}
      if(L.helmet){k.p('dome','gloss',0,.05,-.008,.262,.24,.285,L.helmet);k.p('cyl','gloss',0,.045,.0,.285,.012,.31,L.helmet);k.box('gloss',0,.12,.12,.06,.03,.012,'#f4f1ec')}if(L.cap){k.p('dome','fabric',0,.05,-.01,.24,.16,.25,L.cap);k.box('fabric',0,.05,.14,.16,.012,.1,L.cap)}
      if(w.knit){k.p('dome','fabric',0,.05,-.01,.25,.27,.26,'#8b3a31');k.p('tor','fabric',0,.055,-.01,.225,.235,.35,'#742e27',{rx:PI/2})}
      if(w.mask)k.p('sph','fabric',0,-.045,.06,.15,.11,.12,'#dfe6e6')});
    for(const[e,n]of[[1,'R'],[-1,'L']]){
      const a=jt('arm'+n,tor,-e*(L.sh+(w.coat?.055:.02)),.45,0),wd=w.coat?.12:.082;
      kit(a,k=>{k.p('sph','fabric',e*.012,-.012,0,wd*1.12,wd*1.05,wd*1.1,top);k.p('cap',sl?'fabric':'skin',0,-.13,0,wd,.135,wd,sl||L.skin);if(!sl)k.p('cap','fabric',0,-.06,0,wd*1.25,.07,wd*1.25,top)});
      const f=jt('fore'+n,a,0,-.27,0);kit(f,k=>{k.p('cap',sl?'fabric':'skin',0,-.11,0,wd*.86,.12,wd*.86,sl||L.skin);k.p('sph','skin',0,-.27,.008,.07,.1,.05,w.glove?'#3c3f3a':L.skin);k.p('sph','skin',e*.028,-.255,.025,.026,.06,.03,w.glove?'#3c3f3a':L.skin)});
      const l=jt('leg'+n,hip,-e*.088,-.05,0);kit(l,k=>{k.p('cap','fabric',0,-.19,0,.148,.22,.155,bot)});
      const s=jt('shin'+n,l,0,-.41,0);kit(s,k=>{k.p('cap','fabric',0,-.17,-.005,.112,.22,.118,bot);k.p('sph','plain',0,-.4,.045,.1,.09,.25,w.bare?L.skin:'#d9d5ca');if(!w.bare)k.box('plain',0,-.44,.045,.095,.03,.25,'#2a2a2a')})}
    if(w.umb){const u=new THREE.Group();J.foreR.add(u);u.position.set(0,-.27,.02);kit(u,k=>{k.p('cyl','metal',0,-.05,0,.018,.95,.018,'#888');k.p('cone','double',0,.68,0,1.15,.26,1.15,'#33465c')});this.um=u;}else this.um=null;
    this.w=w;R.traverse(o=>{if(o.isMesh)o.castShadow=true})}
  pose(sp,dt,mode){const J=this.J,t=this.ph+=dt*(sp>0?5.2+sp*1.15:1.4),s=Math.sin(t),c=Math.cos(t),A=clamp(sp*.17,0,.75);
    const k=1-Math.exp(-dt*12),S=(o,x,y=0,z=0)=>{o.rotation.x=lerp(o.rotation.x,x,k);o.rotation.y=lerp(o.rotation.y,y,k);o.rotation.z=lerp(o.rotation.z,z,k)};
    let hy=.9;
    if(mode=='crouch'){hy=.48;S(J.hip,.25);S(J.legR,-1.75);S(J.legL,-1.5);S(J.shinR,2.2);S(J.shinL,2.1);S(J.tor,.55);S(J.head,.4);S(J.armR,-2.5,0,.5);S(J.armL,-2.5,0,-.5);S(J.foreR,-1.5);S(J.foreL,-1.5)}
    else if(mode=='sit'){hy=.52;S(J.hip,0);S(J.legR,-1.5,0,.12);S(J.legL,-1.5,0,-.12);S(J.shinR,1.45);S(J.shinL,1.45);S(J.tor,.14);S(J.head,.18+Math.sin(t*.5)*.03);S(J.armR,-.7,0,.1);S(J.armL,-.7,0,-.1);S(J.foreR,-.8,0,.4);S(J.foreL,-.8,0,-.4)}
    else if(mode=='floor'){hy=.15;S(J.hip,-.12);S(J.legR,-1.45,.55,.3);S(J.legL,-1.45,-.55,-.3);S(J.shinR,2.15);S(J.shinL,2.15);S(J.tor,.22);S(J.head,.12);S(J.armR,-.75,0,.1);S(J.armL,-.75,0,-.1);S(J.foreR,-.7,0,.5);S(J.foreL,-.7,0,-.5)}
    else if(mode=='lie'){hy=.9;S(J.hip,0);S(J.legR,.02,0,.05);S(J.legL,-.12,0,-.05);S(J.shinR,.05);S(J.shinL,.3);S(J.tor,0);S(J.head,.1,.3);S(J.armR,-.3,0,.25);S(J.armL,-.15,0,-.2);S(J.foreR,-1.1,0,.6);S(J.foreL,-.2)}
    else if(mode=='old'){hy=.88;S(J.hip,.05);S(J.legR,-.08);S(J.legL,.1);S(J.shinR,.1);S(J.shinL,.1);S(J.tor,.42);S(J.head,-.25);S(J.armR,-.75,0,.05);S(J.foreR,-.45);S(J.armL,-.2,0,-.05);S(J.foreL,-.3)}
    else if(mode=='talk'){S(J.hip,0);S(J.legR,.03);S(J.legL,-.05);S(J.shinR,.03);S(J.shinL,.06);S(J.tor,.06);S(J.head,.02,.15);S(J.armR,-.85,0,.15);S(J.foreR,-1.1);S(J.armL,-.15,0,-.1);S(J.foreL,-.5)}
    else if(mode=='hurt'){hy=.17;S(J.hip,-.25);S(J.legR,-1.5,0,.1);S(J.legL,-1.1,0,-.1);S(J.shinR,.15);S(J.shinL,1.5);S(J.tor,.3);S(J.head,.35);S(J.armR,-1.0,0,-.1);S(J.armL,-.9,0,.1);S(J.foreR,-.3);S(J.foreL,-.4)}
    else if(mode=='wave'){S(J.hip,0);S(J.legR,0);S(J.legL,0);S(J.shinR,0);S(J.shinL,0);S(J.tor,0);S(J.head,0,Math.sin(t)*.1);S(J.armR,-2.7,0,-.3+Math.sin(t*5)*.25);S(J.foreR,-.4);S(J.armL,.05,0,-.1);S(J.foreL,-.2)}
    else{S(J.hip,sp>3?.12:0);S(J.legR,-s*A);S(J.legL,s*A);S(J.shinR,sp?Math.max(0,c)*A*1.9:.02);S(J.shinL,sp?Math.max(0,-c)*A*1.9:.02);S(J.tor,Math.sin(t)*(sp?0:.012),s*A*.18);S(J.head,sp?-.05:0,sp?0:Math.sin(t*.4)*.12);
      if(this.w.umb){S(J.armR,-.75,0,-.12);S(J.foreR,-1.35)}else{S(J.armR,s*A*.9,0,.07);S(J.foreR,-.15-A*.7)}S(J.armL,-s*A*.9,0,-.07);S(J.foreL,-.15-A*.7);hy+=Math.abs(c)*A*.04}
    J.hip.position.y=lerp(J.hip.position.y,hy,k);if(this.um)this.um.rotation.x=2.1-(mode?0:0)}
};
// ---- 空 ----
const skyU={top:{value:new THREE.Color()},hor:{value:new THREE.Color()},sun:{value:new THREE.Vector3(0,1,0)},sc:{value:new THREE.Color()},star:{value:0},cloud:{value:.4},glow:{value:0},t:{value:0}};
G.sky=new THREE.Mesh(new THREE.SphereGeometry(1400,32,20),new THREE.ShaderMaterial({side:1,depthWrite:false,fog:false,uniforms:skyU,vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 d;uniform vec3 top,hor,sun,sc;uniform float star,cloud,glow,t;
 float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
 float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
 void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,top,pow(y,.42));float s=max(dot(v,sun),0.);c+=sc*(pow(s,900.)*6.+pow(s,12.)*.22);
 vec2 g=floor(v.xz/(abs(v.y)+.25)*190.);float q=h(g);c+=star*step(.9965,q)*vec3(.8,.88,1.)*(.4+.6*sin(t*2.+q*900.))*smoothstep(.05,.3,v.y);
 if(v.y>0.02){float m=smoothstep(1.-cloud*.95,1.25-cloud*.5,fb(v.xz/(v.y+.18)*1.5+t*.004)+.28);vec3 cc=mix(hor*.75,hor*1.12+sc*.12,fb(v.xz/(v.y+.18)*3.));c=mix(c,cc,m*.85*smoothstep(.02,.2,v.y));}
 c+=vec3(.55,.17,.04)*glow*pow(1.-y,7.);gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}));G.sky.frustumCulled=false;G.sky.renderOrder=-10;
const C=s=>new THREE.Color(s);
const DAY=[C('#2f6fb3'),C('#b9d3e3')],DUSK=[C('#2c3a66'),C('#e08a55')],NIGHT=[C('#04070f'),C('#0c1522')],GREY=[C('#7d868e'),C('#aeb5b9')],GN=[C('#080a0f'),C('#141a22')];
// h=時刻, w={cloud,wet}
G.setSky=(R,h,season,w,fire)=>{
  const win=season=='winter',rise=win?6.6:5,set=win?17.3:18.8,mid=(rise+set)/2,el=Math.cos((h-mid)/(set-rise)*PI)*(win?.62:1.25),az=(h-mid)/12*PI;
  const day=smooth(-.05,.28,el),dusk=Math.exp(-(((el-.03)/.13)**2)),cl=w.cloud,A=new THREE.Color(),B=new THREE.Color();
  A.copy(NIGHT[0]).lerp(DAY[0],day).lerp(DUSK[0],dusk*.7);B.copy(NIGHT[1]).lerp(DAY[1],day).lerp(DUSK[1],dusk*.75*(1-cl*.6));
  const gr=cl*.85;A.lerp(new THREE.Color().copy(GN[0]).lerp(GREY[0],day),gr);B.lerp(new THREE.Color().copy(GN[1]).lerp(GREY[1],day),gr);
  skyU.top.value.copy(A);skyU.hor.value.copy(B);const n=el<-.02,sd=skyU.sun.value.set(-Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)).normalize();if(n)sd.set(.45,.62,.64).normalize();
  skyU.sc.value.set(n?'#8fa6c8':dusk>.3?'#ffb27a':'#fff1d8').multiplyScalar((n?.28:1)*(1-cl*.85));skyU.star.value=(1-day)*(1-cl);skyU.cloud.value=.25+cl*.75;skyU.glow.value=fire*(1-day)*.42;
  const L=R.sun;L.color.set(n?'#8ea9d6':'#ffe9cf').lerp(C('#ff9a5a'),n?0:dusk*.6);L.intensity=(n?.55:lerp(.3,3.1,day))*(1-cl*.72);R.dir.copy(sd);
  R.hemi.color.copy(B).lerp(C('#ffffff'),.25);R.hemi.groundColor.set(win?'#5d574b':'#6b6350').multiplyScalar(lerp(.35,1,day));R.hemi.intensity=lerp(1.5,1.35,day)+cl*.25;
  R.scene.fog.color.copy(B);R.scene.fog.far=lerp(lerp(620,900,day),240,w.wet*.9);R.scene.fog.near=w.wet>.3?8:40;R.day=day;return day};
// ---- 降水 ----
G.rain=(()=>{const N=2600,p=new Float32Array(N*6),e=new Float32Array(N*2),r=G.rng(4);for(let i=0;i<N;i++){const a=[r()*36-18,r()*20,r()*36-18];p.set([...a,...a],i*6);e[i*2+1]=1}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('e',new THREE.BufferAttribute(e,1));
  const u={t:{value:0},c:{value:new THREE.Vector3()},a:{value:0},col:{value:C('#c9d6e0')}};
  const m=new THREE.LineSegments(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:u,vertexShader:'attribute float e;uniform float t;uniform vec3 c;varying float f;void main(){vec3 p=position;p.y-=t*22.;p=mod(p-c+vec3(18.,6.,18.),vec3(36.,20.,36.))-vec3(18.,6.,18.)+c;p.y+=e*.7;f=e;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',fragmentShader:'uniform float a;uniform vec3 col;varying float f;void main(){gl_FragColor=vec4(col,a*(.12+.3*f));}'}));m.frustumCulled=false;m.u=u;return m})();
G.snow=(()=>{const N=3200,p=new Float32Array(N*3),r=G.rng(6);for(let i=0;i<N;i++)p.set([r()*36,r()*20,r()*36],i*3);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));const u={t:{value:0},c:{value:new THREE.Vector3()},a:{value:0},b:{value:1}};
  const m=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:u,vertexShader:'uniform float t;uniform vec3 c;void main(){vec3 p=position;p.y-=t*1.7;p.x+=sin(t*.7+position.z*3.)*.6;p.z+=cos(t*.6+position.x*3.)*.5;p=mod(p-c+vec3(18.,6.,18.),vec3(36.,20.,36.))-vec3(18.,6.,18.)+c;vec4 v=viewMatrix*vec4(p,1.);gl_PointSize=min(9.,46./-v.z);gl_Position=projectionMatrix*v;}',fragmentShader:'uniform float a,b;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(b),a*smoothstep(.5,.15,d));}'}));m.frustumCulled=false;m.u=u;return m})();
// ---- 火と煙 ----
G.makeFire=()=>{const g=new THREE.Group(),r=G.rng(9),mk=(N,vs,fs,bl)=>{const n=G.fires.length*N,p=new Float32Array(n*3),s=new Float32Array(n*4);let i=0;for(const f of G.fires)for(let j=0;j<N;j++,i++){p.set([f.x+(r()-.5)*7*f.s,G.hgt(f.x,f.z)+.2+r()*1.4,f.z+(r()-.5)*6*f.s],i*3);s.set([r(),r(),r(),f.s],i*4)}
    const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.BufferAttribute(p,3));ge.setAttribute('s',new THREE.BufferAttribute(s,4));const u={t:{value:0},k:{value:1},px:{value:800},lit:{value:1},nt:{value:1}};const m=new THREE.Points(ge,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:bl,uniforms:u,vertexShader:vs,fragmentShader:fs}));m.frustumCulled=false;m.u=u;g.add(m);return m};
  const sm=mk(60,`attribute vec4 s;uniform float t,k,px;varying float a,q,l;void main(){float f=fract(s.x+t*(.035+.02*s.y));vec3 p=position;p.y+=f*48.*s.w;p.x+=f*f*34.+sin(s.z*20.+f*5.)*3.*f;p.z-=f*f*16.;p.x+=(s.y-.5)*10.*f;p.z+=(s.z-.5)*10.*f;vec4 v=viewMatrix*vec4(p,1.);gl_PointSize=min(520.,px*(4.+f*21.)*s.w/-v.z);a=smoothstep(0.,.08,f)*(1.-f)*.42*(.35+.65*k);q=s.z;l=exp(-f*9.);gl_Position=projectionMatrix*v;}`,
    `varying float a,q,l;uniform float lit,k,nt;void main(){vec2 c=gl_PointCoord-.5;float d=length(c)+.05*sin(c.x*17.+q*9.)*cos(c.y*15.+q*5.);float e=smoothstep(.5,.06,d);vec3 co=mix(vec3(.05),vec3(.33),q*.6)*mix(.35,1.,lit)+vec3(1.,.32,.07)*l*k*.55*nt;gl_FragColor=vec4(co,a*e);}`,THREE.NormalBlending);
  const fl=mk(70,`attribute vec4 s;uniform float t,k,px;varying float f,q;void main(){f=fract(s.x+t*(.55+.4*s.y));vec3 p=position;p.y+=f*(5.+3.*s.z)*s.w*k;p.x+=sin(t*3.+s.y*30.)*.35*f+f*1.1;p.x=mix(p.x,p.x,1.);vec4 v=viewMatrix*vec4(p,1.);gl_PointSize=min(420.,px*(3.4-2.3*f)*s.w*k/-v.z);q=s.z;gl_Position=projectionMatrix*v;}`,
    `varying float f,q;uniform float k;void main(){vec2 c=gl_PointCoord-.5;c.y*=.8;float d=length(c)+.06*sin(c.y*22.+q*30.+f*9.);float e=smoothstep(.48,.02,d);vec3 co=mix(vec3(1.,.72,.26),vec3(.95,.2,.03),clamp(f*1.3+d,0.,1.));gl_FragColor=vec4(co*e*(1.-f)*.62*k,1.);}`,THREE.AdditiveBlending);
  fl.renderOrder=3;sm.renderOrder=2;g.sm=sm;g.fl=fl;return g};
// ---- 海と津波 ----
G.WAVES=[[33,43,66,3.15],[104,119,150,3.7],[172,184,208,2.8],[300,314,340,2]];
G.seaLevel=m=>{let y=-.6;if(m>18&&m<33)y-=smooth(18,30,m)*2.6*(1-smooth(30,33,m)*.4);for(const[a,b,c,h]of G.WAVES)if(m>a&&m<c){const u=m<b?smooth(a,b,m):1-smooth(b,c,m);y=Math.max(y,-.6+(h+.6)*u)}return y};
G.makeSea=()=>{const g=new THREE.PlaneGeometry(1700,1500,1,1).rotateX(-PI/2).translate(0,0,540),u={t:{value:0},hor:skyU.hor,top:skyU.top,sun:skyU.sun,sc:skyU.sc,mud:{value:0},far:{value:800},fc:{value:new THREE.Color()}};
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,uniforms:u,vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',fragmentShader:`varying vec3 w;uniform vec3 hor,top,sun,sc,fc;uniform float t,mud,far;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.7,78.2)))*4375.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
  float H(vec2 p){return n(p*.35+vec2(0,-t*(.5+mud*2.)))*.6+n(p*1.1+vec2(t*.4,-t*(.8+mud*3.)))*.3+n(p*3.1-t*.7)*.12;}
  void main(){vec2 p=w.xz;float ds=distance(cameraPosition,w),fd=exp(-ds/70.);float e=.12,a=H(p);vec3 N=normalize(vec3((a-H(p+vec2(e,0)))*(1.2+mud)*(.12+.88*fd),1.*e*4.,(a-H(p+vec2(0,e)))*(1.2+mud)*(.12+.88*fd)));vec3 V=normalize(cameraPosition-w);float F=.04+.96*pow(1.-max(dot(N,V),0.),4.);
  float lum=dot(hor,vec3(.33));vec3 deep=mix(vec3(.02,.09,.12),vec3(.16,.13,.095),mud)*(.25+lum*1.5);vec3 c=mix(deep,mix(hor,top,.35),F*mix(.9,.45,mud));c+=sc*pow(max(dot(reflect(-V,N),sun),0.),160.)*1.4;
  float foam=smoothstep(.62,.8,n(p*.5+vec2(0,-t*2.))*n(p*2.3+vec2(t,-t*3.))*1.9);c=mix(c,vec3(.62,.58,.5)*(.2+lum),foam*mud*.7*(.15+.85*fd));float d=distance(cameraPosition,w);c=mix(c,fc,smoothstep(80.,far,d));gl_FragColor=vec4(c,mix(.93,.96,mud));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`}));m.frustumCulled=false;m.u=u;
  // 漂流物
  const dg=new THREE.Group(),r=G.rng(17),k=new G.Kit(dg);G.drift=[];for(let i=0;i<26;i++){const o=new THREE.Group(),q=new G.Kit(o);if(i%5==0)G.car(q,0,0,0,['#c9cccd','#7a1f1c','#25405e'][i%3],-.75,{});else for(let j=0;j<6;j++)q.box('wood',(r()-.5)*2.4,-.06+r()*.1,(r()-.5)*2,.2,.14,1.4+r()*2.6,['#6e5338','#84745f','#a39783'][j%3],{ry:r()*3});q.build();o.userData={x:(r()-.5)*300,z:r(),p:r()*6};dg.add(o);G.drift.push(o)}
  m.dg=dg;return m};
G.updateSea=(m,min,t,day)=>{const L=G.seaLevel(min),base=min>33&&min<360?1:min>360&&min<900?.5:0;m.position.y=L;m.u.t.value=t;m.u.mud.value=base;m.level=L;
  const on=L>.9;m.dg.visible=on;if(on){const reach=Math.max(-130,(3-L)/.006);for(const o of G.drift){const u=o.userData;const z=lerp(reach+8,395,u.z);let x=u.x+Math.sin(t*.1+u.p)*4;x=Math.round((x)/60)*60+((x%7))*.6;o.position.set(x,L+Math.sin(t*1.3+u.p)*.08,z+Math.sin(t*.07+u.p)*6);o.rotation.set(Math.sin(t+u.p)*.06,u.p+t*.03,Math.cos(t*.8+u.p)*.06)}}return L};
}
