// 描画エンジン: 実写360°写真 + 奥行き → 立体化し、その中に水・煙・土砂・雪・瓦礫を合成する
import * as THREE from 'three';

export const PI = Math.PI;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const S = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// キーフレーム補間 [[t,v],...]
export const K = (t, k) => {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (t < k[i][0]) return lerp(k[i - 1][1], k[i][1], (t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]));
  return k[k.length - 1][1];
};
export const H = (i, s = 0) => { const x = Math.sin(i * 127.1 + s * 311.7 + 17.3) * 43758.5453; return x - Math.floor(x); };
// パノラマ上の位置(u,v) → 方向 / 地上座標
export const dir = (u, v = .5) => { const o = (u - .5) * 2 * PI, a = (.5 - v) * PI; return new THREE.Vector3(Math.sin(o) * Math.cos(a), Math.sin(a), -Math.cos(o) * Math.cos(a)); };
export const at = (u, r, y = 0) => { const o = (u - .5) * 2 * PI; return new THREE.Vector3(Math.sin(o) * r, y, -Math.cos(o) * r); };

export const COMMON = /* glsl */`
#define PI 3.14159265
precision highp float; precision highp sampler2D;
uniform sampler2D uMap,uMask,uSkyf,uStorm,uNoise,uDist;
uniform float uTime,uOver,uSat,uFogD,uSkyFog,uFlash,uDark,uTorch,uGround,uSkyLum,uHasSky;
uniform vec3 uTint,uFogC,uStormC,uFwd,uGlowP,uGlowC,uLight,uEye;
vec2 d2uv(vec3 d){return vec2(atan(d.x,-d.z)/(2.*PI)+.5,.5-asin(clamp(d.y,-1.,1.))/PI);}
float luma(vec3 c){return dot(c,vec3(.3,.59,.11));}
vec3 grade(vec3 c){c=mix(vec3(luma(c)),c,uSat);return c*uTint;}
float nz(vec2 p){return textureLod(uNoise,p,0.).r;}
vec3 stormSky(vec3 d,float lod){vec2 uv=d2uv(d);vec2 q=vec2(uv.x+uTime*.0012+(nz(uv*2.+uTime*.002)-.5)*.02,clamp(uv.y/.46875,0.,.985));
  return textureLod(uStorm,q,lod).rgb*uStormC*(1.+uFlash*3.);}
vec3 skyCol(vec3 d,float lod){vec2 uv=d2uv(d);float m=textureLod(uMask,uv,0.).r;
  vec3 s=mix(textureLod(uSkyf,uv,0.).rgb,textureLod(uMap,uv,lod).rgb,smoothstep(.55,1.,m))*uSkyLum;
  s=mix(s,stormSky(d,lod),uOver);return mix(s,uFogC,uSkyFog*(1.-smoothstep(.15,1.,d.y)*.5));}
float lightAt(vec3 P){float d=length(P-uEye);float t=uTorch*smoothstep(.80,.995,dot((P-uEye)/d,uFwd))/(1.+d*d*.012);return uDark+t;}
vec3 fogit(vec3 c,float d){return mix(c,uFogC*max(uDark,.02),1.-exp(-d*uFogD));}
float scnDist(vec3 d){return .3*exp(textureLod(uDist,d2uv(d),0.).r*9.0280);}
vec3 envAt(vec3 P,vec3 R,float lod){vec3 d=normalize(P+R*20.);float b=dot(P,R),p2=dot(P,P);for(int i=0;i<3;i++){float D=clamp(scnDist(d),1.5,300.);d=normalize(P+R*max(.6,-b+sqrt(max(b*b-p2+D*D,.01))));}vec2 uv=d2uv(d);float m=textureLod(uMask,uv,0.).r*uHasSky;
  vec3 a=grade(textureLod(uMap,uv,lod).rgb)*uDark;a=fogit(a,30.);if(m<.02)return a;return mix(a,skyCol(d,lod)*mix(1.,uDark,1.-uHasSky),m);}
`;

const BG_V = COMMON + /* glsl */`
uniform vec4 uC[3],uCp[3];uniform vec3 uP[15];uniform vec4 uPF[3];uniform vec4 uPS[3];
uniform float uSnowH,uSnow;
centroid varying vec2 vUv;centroid varying vec3 vW,vN,vP0;varying vec3 vCov;varying float vCol,vEd;varying vec2 vCx;
float wrapd(float x){return x-floor(x+.5);}
float pm(int i,vec2 uv,float hi){vec4 F=uPF[i];if(F.x<=0.)return 0.;float n=textureLod(uNoise,uv*vec2(9.,6.)+float(i)*.31,F.w>.014?4.:0.).r-.5,n2=(nz(uv*vec2(40.,24.)+.2)-.5)*hi;n*=.4+.6*hi;
  float r=0.;for(int j=0;j<4;j++){vec3 a=uP[i*5+j],b=uP[i*5+j+1];if(uv.y>=a.y&&uv.y<b.y){float t=(uv.y-a.y)/(b.y-a.y);t=mix(t,t*t*(3.-2.*t),.6);
    float c=mix(a.x,b.x,t)+n*.018,w=mix(a.z,b.z,t)*(1.+n*.9+n2*.5);r=1.-abs(wrapd(uv.x-c))/max(w,.0001);}}
  if(r<=0.)return 0.;if(hi<.5){float fw=max(F.w*3.,.03);return smoothstep(0.,.95,r)*smoothstep(-.2,1.,(F.x-uv.y+n*F.w*2.-abs(wrapd(uv.x-uP[i*5+4].x))*uPS[i].z)/fw);}float f=smoothstep(0.,F.w,F.x-uv.y+(n+n2*.6*smoothstep(.015,.009,F.w))*F.w*2.-abs(wrapd(uv.x-uP[i*5+4].x))*uPS[i].z);return smoothstep(0.,.35,r)*f;}
void main(){vUv=uv;vP0=position;vN=normal;vec3 p=position;float d=length(p.xz);vec3 rd=normalize(p);
  float h=p.y-uGround;vCol=0.;vEd=0.;
  vCx=vec2(0.);for(int i=0;i<3;i++){vec4 c=uC[i],q=uCp[i];if(q.x<=0.)continue;float w=wrapd(uv.x-c.x),jg=(nz(vec2(uv.y*7.,float(i)*.37+.1))-.5)*.10+(nz(vec2(uv.y*31.,.6))-.5)*.05;float m=step(abs(w),c.y*(.97+jg))*step(c.z,d)*step(d,c.w);
    if(m>0.&&h>.25){float sd=w/c.y,n=nz(vec2(uv.x*7.,.3))-.5;float dr=q.x*(1.+.30*sd*sign(q.y)+n*.22);float y2=h>dr?h-dr:h*.12;vec3 tg=vec3(-rd.z,0.,rd.x);
      p+=(tg*q.y+vec3(-rd.x,0.,-rd.z)*q.z)*min(h,11.);p.y=uGround+y2+.05;vCol=max(vCol,m*clamp(q.x/2.6,0.,1.));vEd=max(vEd,m*step(.25,q.x));vCx=vec2(dr,q.w);}}
  vCov=vec3(pm(0,uv,1.),pm(1,uv,1.),pm(2,uv,1.));for(int i=0;i<3;i++)if(uPF[i].y>0.&&uPF[i].x>0.)vCov[i]=max(vCov[i],pm(i,uv,0.)*1.15);
  for(int i=0;i<3;i++){if(uPF[i].x<=0.||uPF[i].y==0.)continue;float m=pm(i,uv,0.);float th=uPF[i].y*m*(.45+.55*nz(position.xz*.055)+.5*nz(position.xz*.17));if(th>=0.)p.y+=th;else p+=rd*-th;}
  if(uSnowH>0.)p.y+=uSnowH*max(smoothstep(.55,.9,normal.y),smoothstep(.75,.3,position.y-uGround))*(.85+.3*nz(position.xz*.06));
  vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;

const BG_F = COMMON + /* glsl */`
uniform sampler2D uSoil,uSnowT,uRub;uniform vec4 uPF[3];uniform vec4 uPS[3];uniform vec3 uP[15];uniform vec3 uMat[3];
uniform sampler2D uSoilN,uCliff,uCliffN;uniform vec4 uSh[14];uniform float uPD[3];uniform vec3 uSunW;uniform float uLeaf,uSnTop,uHzK,uIsBg,uFlat,uSnowH,uWet,uSnow,uCrack,uMudY,uMud,uSway,uRipple,uMurkY,uAsh,uPhotoSh;uniform vec3 uMurkC;
centroid varying vec2 vUv;centroid varying vec3 vW,vN,vP0;varying vec3 vCov;varying float vCol,vEd;varying vec2 vCx;uniform float uCull;uniform vec4 uCl,uSp[3];uniform vec2 uClN;uniform float uClK,uSpV[3];uniform sampler2D uClT;uniform sampler2D uCity,uOffT;uniform float uWin,uOffK;uniform vec3 uCityO;
float hole(vec2 p){vec2 q=(p-uCl.xy)/uCl.z;if(q.x<0.||q.y<0.||q.x>=uClN.x||q.y>=uClN.y)return 0.;return texelFetch(uClT,ivec2(q),0).r;}
vec3 tri(sampler2D t,vec3 p,vec3 n,float s){return mix(texture2D(t,vec2(p.x+p.z,p.y)*s).rgb,texture2D(t,p.xz*s).rgb,smoothstep(.35,.7,n.y));}
vec3 earth2(sampler2D t,sampler2D nt,vec2 u,float s){vec3 a=texture2D(nt,u*s).xyz*2.-1.;vec3 L=normalize(vec3(.45,.6,.65));return texture2D(t,u*s).rgb*(.35+1.15*max(dot(normalize(vec3(a.xy*1.7,a.z)),L),0.));}
vec3 earth(sampler2D t,sampler2D nt,vec3 p,vec3 n,float s,float st){float k=smoothstep(.35,.7,n.y);vec3 rd=normalize(vec3(p.x,0.,p.z)+1e-4),tg=vec3(-rd.z,0.,rd.x);vec2 u1=vec2(dot(p,tg),p.y*st)*s,u2=p.xz*s;
  vec3 c=mix(texture2D(t,u1).rgb,texture2D(t,u2).rgb,k);vec3 a=mix(texture2D(nt,u1).xyz,texture2D(nt,u2).xyz,k)*2.-1.;vec3 T=mix(tg,vec3(1.,0.,0.),k),B=mix(vec3(0.,1.,0.),vec3(0.,0.,-1.),k);vec3 N=normalize(n+(T*a.x+B*a.y)*1.5);return c*(.42+1.0*max(dot(N,uSunW),0.)+.25*N.y);}
void main(){vec2 uv=d2uv(normalize(vP0));uv.x=vUv.x+(uv.x-vUv.x-floor(uv.x-vUv.x+.5));vec2 uv0=uv;float d=length(vW-uEye);vec3 V=(vW-uEye)/d;float gh=vP0.y-uGround;
  if(uSway>0.){vec3 lo=textureLod(uMap,uv,5.5).rgb;float g=smoothstep(.0,.35,(lo.g*1.03-max(lo.r*.92,lo.b))/max(lo.g,.01))*smoothstep(.6,3.,gh);
    float a=sin(uTime*2.3+uv.x*70.)+.6*sin(uTime*4.1+uv.y*50.+uv.x*30.)+.5;uv+=vec2(.0013,.0006)*uSway*g*(a*.6+1.2*(nz(vec2(uTime*.13,uv.x*2.))-.3));}
  float m=textureLod(uMask,uv,0.).r*uHasSky;if(m>.6-.35*clamp((1.-uSkyLum)*1.5,0.,1.))discard;
  if(vEd>.04&&vEd<.96&&gh>.8)discard;
  float lod=textureQueryLodE(uv);
  vec3 c=textureGrad(uMap,uv,dFdx(vUv),dFdy(vUv)).rgb;
  // 窓のある部屋: 消灯時の写真への切り替えと、窓の外の景色(建物の揺れに合わせて動く)
  if(uWin>.5){if(uOffK>0.)c=mix(c,textureGrad(uOffT,uv,dFdx(vUv),dFdy(vUv)).rgb,uOffK);float w=textureLod(uMask,uv,0.).r;if(w>.004){vec2 g=d2uv(V);g.x+=.34;vec2 q=(g+uCityO.xy-vec2(.64,.385))/vec2(.39,.2151);
    q.x+=uCityO.z*smoothstep(.570,.584,q.x)*smoothstep(.648,.634,q.x)*smoothstep(.86,.34,q.y);vec3 cy=textureGrad(uCity,q,dFdx(g)/vec2(.39,.2151),dFdy(g)/vec2(.39,.2151)).rgb;c=mix(c,cy*(1.+.25*uOffK),w);}}
  if(uCull>.5&&gh>.3){ivec2 sz=textureSize(uDist,0);ivec2 ip=ivec2(int(fract(vUv.x)*float(sz.x)),int(clamp(vUv.y,0.,.999)*float(sz.y)));vec3 dd=.3*exp(texelFetch(uDist,ip,0).rgb*9.028);float dI=length(vP0);
    if(dd.b>dd.g*(1.22+(1.-uFlat)*.045/max(abs(vP0.y/dI),.02))&&abs(dI/dd.r-1.)>.05){float T=.10;if(uFlat>.5&&uIsBg<.5&&gh<2.3){float dB=.3*exp(texelFetch(uDist,ivec2(ip.x,min(ip.y+4,sz.y-1)),0).r*9.028);if(abs(dB/dd.g-1.)<.08)T=.8;}
      float off=length(uEye)+vCol*3.+uSnowH;if(dI>dd.g*1.015+T&&off*(1./dd.g-1./max(dI,dd.g*1.01))>.005)discard;}}
  float L=clamp(luma(textureLod(uMap,vUv,6.5).rgb)/max(luma(uLight),.02),.45,1.5);vec3 lit=uLight*L;
  vec3 n=normalize(vN);float up=smoothstep(.72,.95,n.y);float N1=nz(vP0.xz*.045),N2=nz(vP0.xz*.31),N3=nz(vP0.xz*1.7);
  // 崩れた面
  float hole0=0.;
  if(vCol>.01){float bn=vCx.y;vec2 q=vec2(vUv.x*6.2832*length(vP0.xz),vP0.y);float n1=nz(q*.031+.2),n2=nz(q*.12+.6),n3=nz(q*.55);
    float cr=abs(nz(q*vec2(.045,.03)+.4)-.5)+(n3-.5)*.05;c*=1.-.8*vCol*smoothstep(.030,.004,cr);                       // 大きな亀裂
    float ps=smoothstep(.60,.66,n1*.55+n2*.40+(n3-.5)*.18)*vCol;vec3 br=tri(uRub,vP0,n,.5)*lit*vec3(.80,.62,.50)*(.5+.8*n3);c=mix(c,br,ps);                // はがれた外壁
    float ho=smoothstep(.69,.72,n2*.6+n1*.35+(n3-.5)*.2)*vCol;c=mix(c,lit*vec3(.05,.045,.04)*(.5+n3),ho);              // 抜けた穴
    float cz=smoothstep(vCx.x+1.1,vCx.x+.15,gh+(n2-.5)*1.4);c=mix(c,tri(uRub,vW,n,.42)*lit*1.15*(.35+.9*n3),cz*vCol);                                  // つぶれた階
    c*=1.-.22*vCol*n2;
    if(bn>0.){float ch=smoothstep(.75-.95*bn,1.05-.75*bn,n1*.5+n2*.35+.25*n3);vec3 cc=vec3(luma(c))*vec3(.16,.14,.13)+lit*.018;c=mix(c,cc,clamp(ch*1.15,0.,.97));hole0=bn*smoothstep(.45,.8,ch)*(smoothstep(.66,.80,nz(q*.35+vec2(uTime*.013,-uTime*.03)))*.28+ho*.6*(.5+.7*nz(q*.3+vec2(0.,-uTime*.25)))+.25*smoothstep(.02,.0,cr));}}
  // ひび割れ
  if(uCrack>0.&&gh<.6){float w=.008+.020*uCrack;float a=abs(nz(vP0.xz*.021+.13)-.5),b=abs(nz(vP0.xz*.055+.6)-.5),e=abs(nz(vP0.xz*.19)-.5);float j=(N3-.5)*.03;
    float g=max(smoothstep(w,.0,a+j*.6),max(.8*smoothstep(w*.7,.0,b+j),.5*smoothstep(w*.5,0.,e+j)*step(.5,N1)))*smoothstep(.05,.6,uCrack+N1-.45)*up;c*=1.-.9*g*(uCl.w>.5?smoothstep(15.,6.,d):smoothstep(90.,20.,d));}
  else if(uCrack>.35&&gh>.6&&n.y<.5&&uCl.w<.5){vec2 q=vec2(vUv.x*2.*PI*length(vP0.xz),vP0.y);float a=abs(nz(q*.05)-.5)+(nz(q*.6)-.5)*.05;c*=1.-.75*smoothstep(.02*uCrack,.004,a)*smoothstep(.4,.6,nz(q*.02));}
  // 土砂・溶岩・雪崩・滑動の流路
  vec3 glow=vec3(2.1,.52,.06)*hole0;float cvT=0.;
  // 柱のせん断破壊: X形の亀裂、かぶりコンクリートのはく落、鉄筋の露出
  for(int i=0;i<3;i++){vec4 z=uSp[i];if(z.w<=0.)continue;vec2 q=vec2((vUv.x-z.x)/z.z,(vUv.y-z.y)/uSpV[i]);if(abs(q.x)>1.||abs(q.y)>1.25)continue;float e1=nz(q*vec2(.11,.16)+z.x),e2=nz(q*vec2(.5,.7)+.3)-.5;float x1=abs(q.y-q.x*.85+(e1-.5)*.5+e2*.10),x2=abs(q.y+q.x*.85+(e1-.5)*.4-e2*.12);float am=z.w;
    float ck=max(smoothstep(.05*am+.012,.004,x1),smoothstep(.045*am+.01,.004,x2)*step(.25,am));float sp=smoothstep(.0,.10,am*.62-min(x1,x2)-abs(q.y)*.25+e2*.35-.10)*step(.35,am);
    float gr=nz(q*vec2(1.7,2.3)+z.x);vec3 cn=vec3(1.45,1.38,1.26)*luma(lit)*(.34+.42*e1+.45*gr)*(1.-.35*smoothstep(.55,.8,nz(q*vec2(.9,1.2))));float rx=abs(fract(q.x*2.5+.5)-.5),ry=abs(fract(q.y*4.+.5+q.x*.03)-.5);float rb=max(smoothstep(.085,.055,rx),smoothstep(.07,.045,ry)*.8);cn=mix(cn*.78,vec3(.30,.15,.08)*luma(lit)*2.4*(.35+.9*smoothstep(.085,.0,rx)),rb*step(.05,sp)*step(.42,e1+gr*.3));
    c*=1.-.88*ck;c=mix(c,cn,sp);c=mix(c,c*.6,smoothstep(.02,.4,sp)*(1.-smoothstep(.4,.9,sp)));}
  // 天井の穴
  if(uCl.w>.5&&n.y<-.25&&vW.y>1.){vec2 jt=(vec2(nz(vW.xz*.11),nz(vW.zx*.11+.4))-.5)*.34*uCl.z*(uCl.z<.7?.10:.6);vec2 hp=vW.xz+jt;if(hole(hp)>.5){float vy=max(V.y,.06);float lu=luma(uLight);vec2 q1=vW.xz+V.xz*(.10/vy),q2=vW.xz+V.xz*((uClK>.5?.55:1.15)/vy);
      vec3 ib=texture2D(uRub,q2*.22).rgb*lu*(uClK>.5?1.1:.42)*(.25+.6*nz(q2*.04));float bm=smoothstep(.10,.07,abs(fract(q2.x/2.4)-.5))*(uClK>.5?0.:1.);ib=mix(ib,vec3(.30,.29,.27)*lu*.9,bm);
      if(uClK<.5){vec2 q3=vW.xz+V.xz*(.32/vy);float g=max(smoothstep(.035,.02,abs(fract(q3.x/.46)-.5)),smoothstep(.022,.012,abs(fract(q3.y/.92+.02*sin(q3.x*3.))-.5)));ib=mix(ib,vec3(.62,.64,.66)*lu*(.6+.8*nz(q3*.2)),g*.75);}
      else{float g=max(smoothstep(.06,.035,abs(fract(q1.x/.3)-.5)),smoothstep(.06,.035,abs(fract(q1.y/.3)-.5)));ib=mix(ib,vec3(.17,.09,.05)*lu*2.2,g*.7);}
      ib*=1.-.8*uOffK;c=ib;if(hole(hp+V.xz*((uClK>.5?.24:.05)/vy))<.5)c=vec3(.72,.69,.64)*lu*(1.3+.9*nz(vW.xz*.7))*(1.-.8*uOffK);}
    else{vec2 e=vec2(.22*uCl.z,0.);float nb=max(max(hole(hp+e.xy),hole(hp-e.xy)),max(hole(hp+e.yx),hole(hp-e.yx)));c*=1.-.35*nb*nz(vW.xz*.5);float ck=abs(nz(vW.xz*.05+.3)-.5);c*=1.-.6*nb*smoothstep(.03,.0,ck);}}
  for(int i=0;i<3;i++){float k=vCov[i];if(k<.01)continue;float mt=uPS[i].x;vec3 q=vW;float fl=uPS[i].y;float ns=nz(uv*vec2(50.,30.)),nf=nz(uv*vec2(170.,110.));
    k=smoothstep(.10,.34,k+(nf-.5)*.22);cvT=max(cvT,k);
    if(mt<.5){ // 泥・土砂
vec3 nn=n;vec2 wv=d2uv(normalize(vW))*vec2(6.2832,-3.1416)*uPD[i];vec3 qf=q+normalize(vec3(q.x,0.,q.z))*fl;
      vec3 s=earth(uSoil,uSoilN,qf,nn,.21,1.);vec3 s2=earth(uSoil,uSoilN,qf*.31+vec3(3.,1.,7.),nn,.21,1.);s=mix(s,s2,.42);s=mix(s,mix(earth2(uSoil,uSoilN,wv,.21),earth2(uSoil,uSoilN,wv,.055),.5)*(.62+.8*clamp(nz(wv*.010)*.7+nz(wv*.034)*.45-.1,0.,1.)),max(smoothstep(14.,34.,d),max(smoothstep(.565,.535,uv.y),smoothstep(.545,.515,-wv.y/(3.1416*uPD[i])))));float c2=nz(uv*vec2(9.,14.)-vec2(0.,fl*.01)),c3=nz(uv*vec2(36.,50.));
      s*=uMat[i]*mix(vec3(luma(uLight)),lit,.35)*3.0*(.55+.55*c2+.3*c3);float sp=pow(1.-max(dot(-V,vec3(0.,1.,0.)),0.),4.)*.10*uWet;s=mix(s,envAt(vW,reflect(V,vec3((nf-.5)*.5,1.,(ns-.5)*.5)),4.),sp);c=mix(c,s,k);
    }else if(mt<1.5){ // 溶岩
      vec2 lq=uv*vec2(52.,30.);float w1=nz(lq*.6+3.)-.5;vec2 l2=lq*vec2(1.,.45)-vec2(w1*.5,fl*.018);float a=1.-abs(2.*nz(l2*.55)-1.),b=1.-abs(2.*nz(l2*1.6+.4)-1.),g3=nz(l2*4.);
      float hot=(smoothstep(.72,1.,a)*.9+smoothstep(.80,1.,b)*.55)*uPS[i].w;float front=smoothstep(uPF[i].w*3.,0.,uPF[i].x-uv.y),head=smoothstep(.05,0.,uv.y-uP[i*5].y);float core=smoothstep(.55,.95,vCov[i]);hot=clamp(hot*(.55+.5*g3)+front*.35*g3+head*.8*core+core*.16,0.,1.);
      vec3 cr=vec3(.020,.016,.015)*(.4+g3)*L;vec3 em=mix(vec3(.55,.022,.002),vec3(2.5,.62,.05),smoothstep(.12,.75,hot))*smoothstep(.03,.3,hot);em=mix(em,vec3(3.2,1.7,.45),smoothstep(.75,1.,hot));c=mix(c,cr,k);glow+=em*k;
    }else if(mt<2.5){ // 雪崩の堆積
      float c1=nz(q.xz*.09),c2=nz(q.xz*.33+q.y*.2),c3=nz(q.xz*1.15+q.y*.5);vec3 s=vec3(.93,.97,1.03)*luma(uLight)*2.7*(.30+.35*c1+.55*c2+.42*c3);s=mix(s,s*vec3(.72,.82,1.),smoothstep(.55,.3,c2));vec2 lx=normalize(uSunW.xz+1e-3)*.22;float h0=nz(q.xz*.061)+.5*nz(q.zx*.187+.3),hx=nz((q.xz+lx)*.061)+.5*nz((q.zx+lx.yx)*.187+.3);s*=clamp(.88+(h0-hx)*3.4,.35,1.4)*.86;c=mix(c,s,k);
    }else if(mt<3.5){ // 斜面の滑動: 写真そのものを滑らせる
      float sh=uPS[i].w*(.75+.5*nz(vec2(uv.x*14.,.3))+.25*(ns-.5));float v0=uv.y-sh;float head=uP[i*5].y+(nz(vec2(uv.x*20.,.7))-.5)*.02;
      float sg=uPS[i].w;vec2 e0=vec2(uv.x*6.2832,-uv.y*3.1416-sg*2.)*uPD[i]*.55;e0+=(vec2(nz(e0*.004),nz(e0.yx*.004+.4))-.5)*2.4;vec2 e2=e0*vec2(1.,.62);float gl=nz(e2*.013),gm=nz(e2*.05+.3);
      #define SR(a) (nz((a)*.005)*1.5+nz((a)*.013+.2)*.8+nz((a)*.034+.6)*.36+nz((a)*.09)*.16)
      float h0=SR(e2),rl=clamp(1.+(h0-SR(e2+vec2(1.1,-1.5)))*2.2,.30,2.0);vec3 so=mix(earth2(uSoil,uSoilN,e0,.27),earth2(uSoil,uSoilN,e0.yx+3.,.075),.5);
      float rk=smoothstep(.56,.70,nz(e2*.008+.7)*.6+gm*.4);so=mix(so,earth2(uRub,uSoilN,e0*.8,.19)*vec3(.74,.66,.56),rk*.6);so=mix(so,so*vec3(1.25,1.02,.80),smoothstep(.45,.62,gl));
      float ril=smoothstep(.035,.0,abs(nz(vec2(e0.x*.012+.012*nz(e0*.012),e0.y*.0016))-.5))*.45;so*=1.-ril;so*=.55+.9*smoothstep(.02,.45,vCov[i]);
      so*=uMat[i]*mix(vec3(luma(uLight)),lit,.10)*3.4*rl*(.52+.70*gl+.28*gm);      vec3 ph=textureLod(uMap,vec2(uv.x+(ns-.5)*sh*.25,v0),1.).rgb;float rubl=smoothstep(.75,.2,ns+.25-uPS[i].z*.0)*uPF[i].z;
      vec3 s=mix(mix(ph,so,clamp(rubl*1.3,0.,1.)),so,max(smoothstep(-.004,.006,head+.004-v0),smoothstep(.05,.3,textureLod(uMask,vec2(uv.x,v0-.006),0.).r)));c=mix(c,s,k);
    }else{ // 階段・通路を流れ落ちる水
      float a=textureLod(uNoise,vec2(uv.x*21.,uv.y*1.6-uTime*.55),1.5).r,b=textureLod(uNoise,vec2(uv.x*47.+.3,uv.y*3.4-uTime*1.05),1.).r;float st=smoothstep(.34,.72,a*.55+b*.5);vec3 s=mix(uMat[i]*lit*1.5,lit*2.3,st);c=mix(c,s,smoothstep(.0,.8,vCov[i])*(.42+.5*st));}
  }
  // 降灰
  if(uAsh>0.){float a=uAsh*smoothstep(.1,.7,n.y)*(.7+.5*N2);c=mix(c,vec3(.24,.235,.23)*lit*1.5*(.75+.4*N3),clamp(a,0.,.94));}
  // 積雪
  if(uSnow>0.){float bur=smoothstep(.35,.0,vP0.y-uGround-uSnowH*1.1)*smoothstep(.12,.4,uSnowH);float cov=max(bur*1.2,uSnow*1.6-(1.-smoothstep(-.05,.6,n.y))*1.62-.5*nz(uv*vec2(90.,60.))*(1.-uSnow*.6)+luma(c)*.1);{vec3 lo=textureLod(uMap,vUv,4.).rgb;float vg=max(smoothstep(.02,.18,(lo.g-max(lo.b,lo.r*.9))/max(lo.g,.02)),smoothstep(.075,.035,luma(lo))*step(uv.x,.6)*step(.36,uv.x))*smoothstep(1.,2.2,gh);cov-=vg*(1.0+.9*(nz(uv*vec2(260.,170.))-.5));cov-=step(uSnTop,gh)*2.;if(uSnowH>0.)c=mix(c,vec3(.80,.84,.90)*luma(lit)*1.9,smoothstep(.02,.18,(lo.g-max(lo.b,lo.r*.9))/max(lo.g,.02)+step(uv.x,.6)*step(.36,uv.x)*smoothstep(.075,.035,luma(lo)))*smoothstep(1.,2.2,gh)*uSnow*(.18+.62*smoothstep(.50,.66,nz(uv*vec2(71.,53.))*.55+nz(uv.yx*vec2(173.,131.))*.45)));}float s=smoothstep(.12,.5,cov);
    vec3 sn=mix(texture2D(uSnowT,vP0.xz*.25).rgb,texture2D(uSnowT,vP0.xz*.035).rgb,.5);if(uSnowH>0.)sn=mix(vec3(.56),sn,.30)*(.93+.14*texture2D(uSnowT,vP0.xz*.9).r/.39)*(.90+.20*nz(vP0.xz*.22));sn=mix(vec3(luma(sn)),sn,.4)*mix(luma(uLight),luma(lit),.35)*4.6*vec3(.97,1.,1.04)*(.84+.24*N1+.10*N2);c=mix(c,sn,s);}
  // 泥の跡
  if(uMud>0.){float a=uMud*smoothstep(.12,-.05,vP0.y-uMudY+(nz(uv*vec2(50.,8.))-.5)*.25);vec3 mu=vec3(.30,.235,.16)*lit*1.35*(.7+.6*N2);c=mix(c,mix(c*vec3(.8,.72,.6),mu,.45+.5*up),a);}
  // 濡れ
  if(uWet>0.){float w=uWet*up*(uHasSky>.5?1.:smoothstep(.15,.04,gh))*(1.-uSnow)*(1.-.85*cvT);c*=1.-.45*w;float pud=smoothstep(.62-.3*uWet,.75-.2*uWet,N1*.7+N2*.35);vec3 rn=vec3(0.,1.,0.);
    if(uRipple>0.&&d<14.){vec2 g=vP0.xz*5.;vec2 id=floor(g);float ph=fract(uTime*1.7+fract(sin(dot(id,vec2(12.9,78.2)))*43758.5));vec2 o=fract(g)-.5;float r=length(o);rn.xz+=o*sin((r-ph*.5)*50.)*smoothstep(.12,0.,abs(r-ph*.5))*(1.-ph)*uRipple*2.;}
    rn=normalize(rn);float F=.03+.97*pow(1.-max(dot(-V,rn),0.),5.);c=mix(c,envAt(vW,reflect(V,rn),3.5-2.*pud),w*F*(.35+.65*pud));}
  for(int i=0;i<14;i++){vec4 q=uSh[i];if(q.w<=0.)continue;vec3 e=vW-q.xyz;e.y*=1.6;c*=1.-.62*exp(-dot(e,e)/(q.w*q.w));}
  c=grade(c);
  float hz=uHzK*clamp(uOver+(1.-uSkyLum)*2.+uSkyFog,0.,1.);if(hz>0.){vec2 e=vec2(.0011,0.);float q=max(m,.85*max(max(textureLod(uMask,vUv+e.xy,0.).r,textureLod(uMask,vUv-e.xy,0.).r),max(textureLod(uMask,vUv+e.yx*1.6,0.).r,textureLod(uMask,vUv-e.yx*1.6,0.).r)));c=mix(c,min(c,skyCol(normalize(vP0),0.)*.9),smoothstep(.04,.45,q*uHasSky)*hz);
    if(gh>1.2){vec2 e3=vec2(.007,0.);float q3=max(max(textureLod(uMask,vUv+e3.xy,0.).r,textureLod(uMask,vUv-e3.xy,0.).r),max(textureLod(uMask,vUv+e3.yx,0.).r,textureLod(uMask,vUv-e3.yx*1.6,0.).r));vec3 g0=textureLod(uMap,vUv,0.).rgb;float mxc=max(g0.r,max(g0.g,g0.b)),st0=(mxc-min(g0.r,min(g0.g,g0.b)))/max(mxc,.01);float lv=smoothstep(.02,.2,(textureLod(uMap,vUv,4.).g-textureLod(uMap,vUv,4.).b));vec3 sk0=skyCol(normalize(vP0),0.);c=mix(c,min(c,sk0*.95),smoothstep(.25,.5,q3)*smoothstep(.22,.42,mxc)*smoothstep(.45,.2,st0)*hz*uHasSky*(uLeaf));}}
  vec3 b0=c;c+=c*uFlash*1.5;
  c*=lightAt(vW);c+=b0*uGlowC/(1.+dot(vW-uGlowP,vW-uGlowP)*.004)+glow;
  c=fogit(c,d);
  if(uMurkY>-50.&&uEye.y<uMurkY)c=mix(uMurkC,c,exp(-d*1.6));
  gl_FragColor=vec4(c,1.);}`.replace('float lod=textureQueryLodE(uv);\n', '');

const SKY_F = COMMON + /* glsl */`varying vec3 vD;void main(){vec3 d=normalize(vD);vec3 c=skyCol(d,0.);gl_FragColor=vec4(c*max(uDark,.05),1.);}`;

const WATER_V = COMMON + /* glsl */`
uniform float uBase,uH,uFront,uLen,uAmp,uCrest,uScale,uSlope;uniform vec2 uBd;varying vec3 vW;varying float vFr;
float wv(vec2 p){return sin(p.x*.9+uTime*1.7)*.5+sin(p.y*1.3-uTime*2.1+p.x*.4)*.35+sin(dot(p,vec2(2.1,1.4))+uTime*3.1)*.2+(nz(p*.03+uTime*.012)-.5)*2.2;}
void main(){vec3 p=position;float s=dot(p.xz,uBd);float n=(nz(p.xz*.02+.3)-.5)*9.+(nz(p.xz*.11+uTime*.02)-.5)*3.;float f=uFront-s+n*min(1.,uLen*.12);
  float k=smoothstep(0.,uLen,f);float cr=exp(-pow((f-uLen*.55)/(uLen*.5+.4),2.));vFr=max(cr,smoothstep(0.,uLen*.6,f)*exp(-max(f,0.)/14.))*step(.01,uH);
  float sq=max(0.,-2.-s);p.y=uBase+uSlope*sq*sq/(sq+6.)*k+uH*k+uCrest*cr*step(.01,uH)*(.6+.8*nz(p.xz*.035-uBd*uTime*.03));p.y+=wv(p.xz)*uAmp*(.3+.7*clamp(k+step(uH,.001),0.,1.)+vFr);vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;

const WATER_F = COMMON + /* glsl */`
uniform sampler2D uWN,uSoil,uSoilN;uniform vec3 uWCol,uSunW;uniform float uGrit;uniform vec4 uFP;uniform float uLow;
#define uTintL(x) x
uniform float uFoam,uTurb,uRipple,uClip,uRough,uMurkY,uHF;uniform vec2 uFlow;uniform vec3 uMurkC;varying vec3 vW;varying float vFr;
vec2 wn(vec2 p){return texture2D(uWN,p).xy*2.-1.;}
void main(){vec3 r=vW-uEye;float d=length(r);vec3 V=r/d;float dO=length(vW);float sd=scnDist(vW/dO);float th=sd-dO;if(uClip>.5&&th<-.02)discard;
  float dep=vW.y-uGround;if(uLow>.5&&dep<.03){if(th<.02)discard;dep=.06;}
  float p1=fract(uTime*.22),p2=fract(uTime*.22+.5),mx=abs(1.-2.*p1);vec2 q=vW.xz;vec2 fl=uFlow*4.5;
  vec2 n=mix(wn(q*.23-fl*.23*p1)+wn(q*.071-fl*.071*p1+.3),wn(q*.23-fl*.23*p2+.41)+wn(q*.071-fl*.071*p2+.7),mx);n+=.6*wn(q*.9+uTime*.05);
  if(uRipple>0.&&d<16.){vec2 g=q*4.;vec2 id=floor(g);float ph=fract(uTime*1.5+fract(sin(dot(id,vec2(12.9,78.2)))*43758.5));vec2 o=fract(g)-.5;float rr=length(o);n+=o*sin((rr-ph*.5)*46.)*smoothstep(.13,0.,abs(rr-ph*.5))*(1.-ph)*uRipple*7.*smoothstep(16.,5.,d);}
  vec3 gN=normalize(cross(dFdx(vW),dFdy(vW)));if(gN.y<0.)gN=-gN;
  float rg=uRough*(.10+.16/(1.+d*.05));vec3 N=normalize(mix(vec3(0.,1.,0.),gN,.75)+vec3(n.x,0.,n.y)*rg);bool under=dot(V,normalize(mix(vec3(0.,1.,0.),gN,.9)))>.0&&uEye.y<vW.y;float df=.55+.6*max(dot(N,normalize(vec3(.35,.75,-.25))),0.);
  float F=.025+.975*pow(1.-clamp(dot(-V,N),0.,1.),5.);vec3 R=reflect(V,N);R.y=abs(R.y)+.01;
  vec3 re=envAt(vW,R,1.5+uRough*1.5);vec3 body=grade(uWCol*uLight*2.6)*lightAt(vW)*(.8+.35*nz(q*.03-fl*.01))*df;
  if(uGrit>0.){vec2 fd=normalize(uFlow+1e-4);vec2 qa=vec2(dot(q,fd),dot(q,vec2(-fd.y,fd.x)));float sp=length(fl);vec2 wb=(vec2(nz(q*.05+.2),nz(q*.05+.7))-.5)*.9;vec2 g1=(qa+wb-vec2(sp*p1,0.))*vec2(.105,.165),g2=(qa+wb-vec2(sp*p2,0.))*vec2(.105,.165)+.37;
    vec3 m1=mix(texture2D(uSoil,g1).rgb,texture2D(uSoil,g2).rgb,mx),m2=mix(texture2D(uSoil,g1*4.3).rgb,texture2D(uSoil,g2*4.3).rgb,mx),nn=mix(texture2D(uSoilN,g1).xyz,texture2D(uSoilN,g2).xyz,mx)*2.-1.,n3=mix(texture2D(uSoilN,g1*3.1).xyz,texture2D(uSoilN,g2*3.1).xyz,mx)*2.-1.;
    vec2 k1=(qa-vec2(sp*p1,0.))*vec2(.022,.11),k2=(qa-vec2(sp*p2,0.))*vec2(.022,.11)+.4;float rib=mix(nz(k1),nz(k2),mx),rb2=mix(nz(k1*3.3),nz(k2*3.3),mx);
    vec3 MN=normalize(vec3(nn.x*.55+n3.x*.45+(rib-.5)*2.6,1.15,nn.y*.55+n3.y*.45+(rb2-.5)*2.2));float l0=mix(.075,luma(m1*.5+m2*.5),.45);float sh=.34+.95*max(dot(MN,normalize(vec3(.35,.75,-.3))),0.);
    vec3 mud=grade(vec3(l0)*uWCol*uLight*19.*(.60+.55*rib+.25*rb2))*lightAt(vW)*sh*df;vec3 mr=reflect(V,normalize(mix(N,MN,.45)));mr.y=abs(mr.y)+.02;float mf=.03+.75*pow(1.-clamp(dot(-V,normalize(mix(N,MN,.55))),0.,1.),4.);mud=mix(mud,envAt(vW,mr,4.),mf*smoothstep(.3,.65,rb2*.5+rib*.5));body=mix(body,mud,uGrit);F*=1.-.8*uGrit;}
  float a=1.-exp(-max(th,0.)*uTurb);a*=smoothstep(.0,.05,dep+.01+step(uClip,-1.));
  float fn=mix(nz(q*.13-fl*.13*p1),nz(q*.13-fl*.13*p2+.37),mx),fm=mix(nz(q*.6-fl*.6*p1),nz(q*.6-fl*.6*p2+.37),mx);
  vec2 wq=q+(vec2(fn,fm)-.5)*2.2-fl*.10*sin(p1*3.14);float r1=1.-abs(2.*nz(wq*.085)-1.),r2=1.-abs(2.*nz(wq*.24+.3)-1.),r3=1.-abs(2.*nz(wq*.7+.6)-1.);float r4=1.-abs(2.*nz(wq*2.1+.1)-1.);float lace=(smoothstep(.70,1.,r1)*.18+smoothstep(.62,1.,r2)*.55+smoothstep(.55,1.,r3)*.6)*(.45+.8*smoothstep(.3,1.,r4));
  float fo=uFoam*(lace*smoothstep(.36,.72,fn)*1.1+smoothstep(.7,.9,fn*.6+fm*.5)*.5)+smoothstep(.7,.0,th)*uFoam*.8*smoothstep(.25,.7,fm)+vFr*uHF*smoothstep(.40,.95,fm*.45+fn*.45+lace*.42);if(uFP.w>0.){float e=length(vW.xz-uFP.xy)/uFP.z;fo+=uFP.w*exp(-e*e)*smoothstep(.25,.75,fm*.6+fn*.35+lace*.3);}fo=clamp(fo,0.,1.);
  vec3 foam=grade(uLight*vec3(1.75,1.68,1.52)*(.45+.5*fm+.35*lace)*df)*lightAt(vW);
  vec3 c=mix(body,re,F*(1.-.35*uRough*.5));c+=uLight*uTintL(uTint)*pow(max(dot(R,uSunW),0.),90.)*3.*(1.-uOver)*uDark;c=mix(c,foam,fo*.8);a=clamp(max(a,max(F*.8,fo))*smoothstep(-.01,.03,dep+.02),0.,1.);
  c=fogit(c,d);if(under){c=mix(uMurkC*1.5,c*.4,.2);a=1.;}
  gl_FragColor=vec4(c,a);}`;

const PUFF_V = COMMON + /* glsl */`
attribute vec4 iA,iB,iC;varying float vFl;varying vec2 vQ;varying vec4 vC;varying vec3 vW;varying float vE,vS;varying vec2 vRt,vLQ;varying float vSd;
void main(){vec2 q=position.xy;float r=iB.z>.95?0.:iB.x;vLQ=q;vFl=iB.w;vSd=fract(iB.x*.731);vec2 q2=vec2(q.x*cos(r)-q.y*sin(r),q.x*sin(r)+q.y*cos(r));vec3 c=iA.xyz;vec4 mv=viewMatrix*vec4(c,1.);
  mv.xy+=q2*iA.w;vW=(inverse(viewMatrix)*mv).xyz;vS=iA.w;vRt=vec2(cos(r),sin(r));float t=floor(iB.y+.5);vQ=(q+.5)*.5+vec2(mod(t,2.),floor(t/2.))*.5;vC=iC;vE=iB.z;gl_Position=projectionMatrix*mv;}`;
const PUFF_F = COMMON + /* glsl */`
uniform sampler2D uPuff;uniform float uSoft;uniform vec4 uC[3],uCp[3];uniform vec3 uSunV,uSunC,uAmb;varying vec2 vQ;varying vec4 vC;varying vec3 vW;varying float vE,vS;varying vec2 vRt,vLQ;varying float vSd,vFl;
void main(){float dd=length(vW-uEye);
  if(vE>.95){float x0=vLQ.x;float y=vLQ.y+.5,x=vLQ.x+(nz(vec2(vSd*7.,y*.30-uTime*.35))-.5)*.85*y+(nz(vec2(vSd*3.+x0*.9,y*1.1-uTime*.8))-.5)*.22;float n=nz(vec2(x*.42+vSd*5.,y*.26-uTime*.42+vSd*3.)),n2=nz(vec2(x*1.1+vSd*2.,y*.7-uTime*.9));
    float f=(n*1.15+n2*.75+.10)*(1.-y*.95)-pow(abs(x)*2.25/(.62+.30*(1.-y)),2.)*.80;float a=smoothstep(.10,.42,f)*vC.a*smoothstep(0.,.26,y+(n-.5)*.12);if(a<.004)discard;vec3 c=mix(vec3(1.3,.16,.015),vec3(2.4,.85,.12),smoothstep(.2,.55,f));c=mix(c,vec3(3.2,2.0,.8),smoothstep(.55,.95,f));gl_FragColor=vec4(mix(c,uFogC,(1.-exp(-dd*uFogD))*.6),a);return;}
  vec4 t=texture2D(uPuff,vQ);float er=nz(vQ*.9+vSd+uTime*.006);float ta=t.a*smoothstep(-.05,.55,t.a+(er-.5)*.7);float a=ta*vC.a*1.12;a=min(a,.97);if(a<.004)discard;t.rgb*=.8+.4*er;
  vec2 l=vec2(uSunV.x*vRt.x+uSunV.y*vRt.y,-uSunV.x*vRt.y+uSunV.y*vRt.x);
  t.rgb=clamp(t.rgb,0.,1.);float lt=mix(1.-t.r,t.r,step(0.,l.x))*abs(l.x)+mix(1.-t.g*.9,t.g,step(0.,l.y))*abs(l.y)+mix(.35,t.b,step(0.,uSunV.z))*abs(uSunV.z);
  vec3 c=vC.rgb*(uSunC*pow(lt,1.7)*1.45+uAmb*(.30+.80*t.g));float d=length(vW-uEye);float dO=length(vW);
  float sd=scnDist(vW/dO);{float pu=d2uv(vW/dO).x;for(int i=0;i<3;i++){float q=pu-uC[i].x;q=abs(q-floor(q+.5));if(uCp[i].x>.5&&q<uC[i].y&&sd>uC[i].z)sd=1e4;}}a*=clamp((sd-dO+vS*uSoft)/(vS*.45),0.,1.)*smoothstep(.2,1.6,d/max(vS*.35,.5));
  a*=smoothstep(0.,.32,(vW.y-vFl)/vS+.02);c*=lightAt(vW)*(1.+uFlash);c=mix(c,mix(vec3(.5,.035,.004),vec3(1.7,.40,.04),t.b*t.b),vE);c=mix(fogit(c,d),c,vE*.7);gl_FragColor=vec4(c,a);}`;

const DROP_V = COMMON + /* glsl */`
attribute vec4 iR;uniform vec3 uVel,uBox;uniform float uSize,uStreak,uKind,uAmt;varying vec2 vQ;varying float vA;
void main(){vec3 b=uBox;float sp=.8+.4*fract(iR.w*7.3);vec3 v=uVel*sp;vec3 p=iR.xyz*b+v*uTime;
  if(uKind>.5){p.xz+=vec2(sin(uTime*1.1+iR.w*40.),cos(uTime*.9+iR.w*60.))*.35;}
  p=mod(p-uEye,b)-b*.5+uEye;vec3 vd=p-uEye;float d=length(vd);vec3 ax=uKind>.5?vec3(0.,1.,0.):normalize(v);vec3 sd=normalize(cross(ax,vd));vec3 u2=uKind>.5?normalize(cross(vd,sd)):ax;
  float w=uSize*(uKind>.5?(.6+iR.w):1.)*max(1.,d*.09);w=max(w,d*(uKind>.5?.0030:.0024));vec3 q=p+sd*position.x*w+u2*position.y*(uKind>.5?w:uStreak*sp);
  vQ=position.xy*2.;vA=step(iR.w,uAmt)*smoothstep(.6,3.2,d)*smoothstep(b.x*.5,b.x*.36,d);if(vA<=0.)q=vec3(0.,-9e3,0.);gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}`;
const DROP_F = COMMON + /* glsl */`uniform vec3 uCol;uniform float uAl,uKind;varying vec2 vQ;varying float vA;
void main(){float a=uKind>.5?smoothstep(1.,.2,length(vQ)):(1.-abs(vQ.x))*(1.-vQ.y*vQ.y);gl_FragColor=vec4(uCol*uLight*2.4*(max(uDark,.06)+uTorch*.5)*(1.+uFlash*2.),a*uAl*vA);}`;

const SPL_V = COMMON + /* glsl */`
attribute vec4 iR;uniform float uAmt,uSplY;varying vec2 vQ;varying float vA;float h1(float n){return fract(sin(n)*43758.5453);}
void main(){float t=uTime*(2.2+iR.w)+iR.x*9.;float id=floor(t),f=fract(t);vec2 o=vec2(h1(id*1.3+iR.y*91.),h1(id*2.1+iR.z*57.));float r=1.2+11.*o.x;float a=o.y*6.2832;vec3 c=vec3(uEye.x+cos(a)*r,uSplY+.01,uEye.z+sin(a)*r);
  float s=(.022+.045*f)*(.7+.6*iR.w);vec3 vd=c-uEye;vec3 sd=normalize(cross(vec3(0.,1.,0.),vd));vec3 q=c+sd*position.x*s*2.+vec3(0.,1.,0.)*(position.y+.5)*s*1.25;vQ=vec2(position.x*2.,position.y+.5);vA=step(iR.w,uAmt)*(1.-f)*smoothstep(13.,5.,r)*smoothstep(.5,1.2,uEye.y-uSplY);gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}`;
const SPL_F = COMMON + /* glsl */`varying vec2 vQ;varying float vA;void main(){float r=abs(vQ.x);float a=smoothstep(.22,.0,abs(vQ.y-r*r*1.1-.05))*smoothstep(1.,.75,r)+.5*smoothstep(.3,0.,length(vQ-vec2(0.,.1)));gl_FragColor=vec4(uLight*2.6*(max(uDark,.06)+uTorch*.4),a*vA*.42);}`;

const POST_F = /* glsl */`
precision highp float;uniform sampler2D tD,tB,uNoise;uniform float uBloom;uniform vec2 uRes;uniform float uTime,uDrops,uUnder,uGrain,uExp,uVig;uniform vec3 uMurkC,uFade;uniform float uFadeA;varying vec2 vUv;
vec3 h3(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
vec2 drop(vec2 uv,float s,float t){vec2 g=uv*s;vec2 id=floor(g);vec3 r=h3(id);vec2 o=fract(g)-.5-(r.xy-.5)*.6;float life=fract(t*.12*(.5+r.z)+r.x*7.);o.y+=(life>.7?(life-.7)*1.4:0.)*step(.6,r.z);
  float R=.03+.13*r.z*r.z;float k=smoothstep(R,R*.35,length(o*vec2(1.,.82)))*step(r.y,uDrops*.55)*smoothstep(0.,.05,life)*smoothstep(1.,.92,life);return -o*k*.55;}
void main(){vec2 uv=vUv;float asp=uRes.x/uRes.y;vec2 a=vec2(uv.x*asp,uv.y);vec2 o=vec2(0.);
  if(uDrops>0.)o=drop(a,6.,uTime)+drop(a+3.7,11.,uTime*1.3)*.6;
  if(uUnder>0.)uv+=uUnder*.012*vec2(sin(uv.y*18.+uTime*2.),cos(uv.x*15.+uTime*1.7));
  uv+=o*vec2(1./asp,1.)*.35;uv=clamp(uv,.001,.999);vec3 c=texture2D(tD,uv).rgb;vec2 px=1./uRes;vec3 bl4=(texture2D(tD,uv+vec2(px.x,0.)).rgb+texture2D(tD,uv-vec2(px.x,0.)).rgb+texture2D(tD,uv+vec2(0.,px.y)).rgb+texture2D(tD,uv-vec2(0.,px.y)).rgb)*.25;c+=clamp((c-bl4)*.55,-.06,.06);
  if(length(o)>.002)c*=1.+o.y*1.1;
  c+=texture2D(tB,vUv).rgb*uBloom;c*=uExp;c=max(c,0.);c=mix(c,uMurkC*(.5+.9*vUv.y),uUnder*.86);if(uUnder>0.){float b=texture2D(uNoise,vec2(a.x*2.,a.y*1.5-uTime*.25)).b;c+=uUnder*uMurkC*smoothstep(.78,.9,b)*.8;}
  c=mix(c,uFade,uFadeA);
  c=mix(c,1.-exp(-c*1.05),smoothstep(.75,1.6,max(c.r,max(c.g,c.b))));
  c=mix(c*12.92,1.055*pow(max(c,vec3(.0031)),vec3(1./2.4))-.055,step(.0031308,c));
  c=mix(c,c*c*(3.-2.*c),.42);
  float v=length((vUv-.5)*vec2(min(asp,1.),1.));c*=1.-uVig*smoothstep(.3,.85,v);
  float g=h3(gl_FragCoord.xy+fract(uTime)*917.).x-.5;c+=g*uGrain;gl_FragColor=vec4(c,1.);}`;

function noiseTex(N = 256) {
  const layer = seed => {
    const out = new Float32Array(N * N); let amp = 1;
    for (let o = 4; o <= 128; o *= 2) {
      const g = new Float32Array(o * o); for (let i = 0; i < o * o; i++) g[i] = H(i, seed + o);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const fx = x / N * o, fy = y / N * o, ix = fx | 0, iy = fy | 0; let tx = fx - ix, ty = fy - iy; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
        const a = g[iy * o + ix], b = g[iy * o + (ix + 1) % o], c = g[(iy + 1) % o * o + ix], d = g[(iy + 1) % o * o + (ix + 1) % o];
        out[y * N + x] += amp * lerp(lerp(a, b, tx), lerp(c, d, tx), ty);
      } amp *= .55;
    }
    // 順位で平坦化して 0..1 を一様に
    let mn = 1e9, mx = -1e9, s = 0; for (const v of out) { mn = Math.min(mn, v); mx = Math.max(mx, v); s += v; } s /= out.length; let sd = 0; for (const v of out) sd += (v - s) ** 2; sd = Math.sqrt(sd / out.length);
    return out.map(v => clamp(.5 + (v - s) / sd * .19));
  };
  const a = layer(1), b = layer(9), d = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) { d[i * 4] = a[i] * 255; d[i * 4 + 1] = b[i] * 255; d[i * 4 + 2] = clamp(H(i, 3)) * 80 + b[i] * 175; d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

const b0 = b => b.uSnowH.value;
export class Engine {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    r.outputColorSpace = THREE.LinearSRGBColorSpace; r.autoClear = false; r.toneMapping = THREE.NoToneMapping;
    this.mobile = matchMedia('(pointer:coarse)').matches || innerWidth < 700;
    this.maxTex = r.capabilities.maxTextureSize; this.q = 1;
    this.cam = new THREE.PerspectiveCamera(70, 1, .08, 6000); this.cam.rotation.order = 'YXZ';
    this.noise = noiseTex(); this.cache = new Map(); this.models = null;
    const t1 = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); t1.needsUpdate = true; this.black = t1;
    const u = this.u = {}; const D = {
      uMap: t1, uMask: t1, uSkyf: t1, uStorm: t1, uNoise: this.noise, uDist: t1, uTime: 0, uOver: 0, uSat: 1, uFogD: 0, uSkyFog: 0, uFlash: 0, uDark: 1, uTorch: 0, uGround: -1.65, uSkyLum: 1, uHasSky: 1,
      uTint: new THREE.Vector3(1, 1, 1), uFogC: new THREE.Vector3(.5, .52, .55), uStormC: new THREE.Vector3(.6, .62, .66), uFwd: new THREE.Vector3(0, 0, -1), uGlowP: new THREE.Vector3(), uGlowC: new THREE.Vector3(), uLight: new THREE.Vector3(.3, .3, .3), uEye: new THREE.Vector3(),
      uMurkY: -99, uMurkC: new THREE.Vector3(.06, .045, .025), uRipple: 0
    };
    for (const k in D) u[k] = { value: D[k] };
    const v4 = n => Array.from({ length: n }, () => new THREE.Vector4());
    this.bg = { uC: { value: v4(3) }, uCp: { value: v4(3) }, uP: { value: Array.from({ length: 15 }, () => new THREE.Vector3()) }, uPF: { value: v4(3) }, uPS: { value: v4(3) }, uMat: { value: Array.from({ length: 3 }, () => new THREE.Vector3(1, 1, 1)) },
      uSoil: { value: t1 }, uSnowT: { value: t1 }, uRub: { value: t1 }, uWet: { value: 0 }, uSnow: { value: 0 }, uSnowH: { value: 0 }, uCrack: { value: 0 }, uMudY: { value: -9 }, uMud: { value: 0 }, uSway: { value: 0 }, uAsh: { value: 0 }, uSnowObj: { value: 0 }, uSnTop: { value: 99 }, uHzK: { value: 1 }, uLeaf: { value: 0 }, uPD: { value: [20, 20, 20] }, uCull: { value: 0 }, uFlat: { value: 1 }, uIsBg: { value: 0 }, uSoilN: { value: t1 }, uCliff: { value: t1 }, uCliffN: { value: t1 }, uSh: { value: Array.from({ length: 14 }, () => new THREE.Vector4()) }, uSunW: { value: new THREE.Vector3(0, 1, 0) }, uCl: { value: new THREE.Vector4() }, uClN: { value: new THREE.Vector2(1, 1) }, uClK: { value: 0 }, uClT: { value: t1 }, uCity: { value: t1 }, uOffT: { value: t1 }, uWin: { value: 0 }, uOffK: { value: 0 }, uCityO: { value: new THREE.Vector3() }, uSp: { value: v4(3) }, uSpV: { value: [.1, .1, .1] } };
    this.w = { uBase: 0, uH: 0, uFront: 0, uLen: 4, uAmp: .02, uCrest: 0, uBd: new THREE.Vector2(0, 1), uWN: t1, uWCol: new THREE.Vector3(.3, .24, .16), uFoam: .2, uTurb: 6, uClip: 0, uSlope: 0, uLow: 0, uGrit: 0, uFP: new THREE.Vector4(), uRough: 1, uHF: 1, uFlow: new THREE.Vector2() };
    for (const k in this.w) this.w[k] = { value: this.w[k] }; this.w.uSunW = this.bg.uSunW; this.w.uSoil = this.bg.uSoil; this.w.uSoilN = this.bg.uSoilN;
    this.pf = { uSoft: { value: .25 }, uC: this.bg.uC, uCp: this.bg.uCp, uPuff: { value: t1 }, uSunV: { value: new THREE.Vector3() }, uSunC: { value: new THREE.Vector3(1, 1, 1) }, uAmb: { value: new THREE.Vector3(.5, .5, .5) } };
    this.sunDir = new THREE.Vector3(.3, .8, -.2).normalize();
    this.drops = { rain: this.mkDrops(this.mobile ? 5000 : 9000, 0), snow: this.mkDrops(this.mobile ? 4500 : 8000, 1) };
    { const m = this.drops.spl = this.mkDrops(this.mobile ? 420 : 900, 0); const base = m.material; m.material = this.mat(SPL_V, SPL_F, { ...m.un, uSplY: { value: -1.65 } }, { transparent: true, depthWrite: false, side: THREE.DoubleSide }); base.dispose(); m.un = m.material.uniforms; m.renderOrder = 4; }
    this.post = { tD: { value: null }, tB: { value: null }, uBloom: { value: .5 }, uNoise: { value: this.noise }, uRes: { value: new THREE.Vector2(1, 1) }, uTime: u.uTime, uDrops: { value: 0 }, uUnder: { value: 0 }, uGrain: { value: .028 }, uExp: { value: 1 }, uVig: { value: .35 }, uMurkC: u.uMurkC, uFade: { value: new THREE.Vector3() }, uFadeA: { value: 0 } };
    this.pq = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: this.post, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: POST_F, depthTest: false, depthWrite: false })); this.pq.frustumCulled = false;
    this.ps = new THREE.Scene(); this.ps.add(this.pq);
    this.blm = { tD: { value: null }, uD: { value: new THREE.Vector2() }, uTh: { value: 0 } }; const bq = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: this.blm, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D tD;uniform vec2 uD;uniform float uTh;varying vec2 vUv;vec3 g(vec2 o){vec3 c=texture2D(tD,vUv+o).rgb;c=min(c,vec3(5.));float m=max(c.r,max(c.g,c.b));return uTh>0.?c*smoothstep(uTh,uTh+.8,m):c;}void main(){vec3 c=g(vec2(0.))*.196;c+=(g(uD*1.41)+g(-uD*1.41))*.297;c+=(g(uD*3.29)+g(-uD*3.29))*.094;c+=(g(uD*5.6)+g(-uD*5.6))*.011;gl_FragColor=vec4(c,1.);}', depthTest: false, depthWrite: false })); bq.frustumCulled = false; this.bs = new THREE.Scene(); this.bs.add(bq);
    this.resize();
  }
  mat(vs, fs, un, o = {}) { return new THREE.ShaderMaterial({ uniforms: { ...this.u, ...un }, vertexShader: vs, fragmentShader: fs, ...o }); }
  resize() {
    const c = this.r.domElement, w = c.clientWidth || innerWidth, h = c.clientHeight || innerHeight;
    const dpr = Math.min(devicePixelRatio || 1, this.mobile ? 1.6 : 1.5) * this.q; this.r.setPixelRatio(1); const W = Math.max(2, Math.round(w * dpr)), Hh = Math.max(2, Math.round(h * dpr)); this.r.setSize(W, Hh, false);
    this.rt?.dispose(); this.rt = new THREE.WebGLRenderTarget(W, Hh, { type: THREE.HalfFloatType, samples: this.mobile ? 2 : 4 }); const bw = Math.max(2, W >> 2), bh = Math.max(2, Hh >> 2); this.b1?.dispose(); this.b2?.dispose(); this.b1 = new THREE.WebGLRenderTarget(bw, bh, { type: THREE.HalfFloatType, depthBuffer: false }); this.b2 = this.b1.clone(); this.post.tB.value = this.b1.texture;
    this.post.tD.value = this.rt.texture; this.post.uRes.value.set(W, Hh); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
  }
  // --- 読み込み ---
  async blob(url, on) {
    const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); const n = +r.headers.get('content-length') || 0;
    if (!on || !r.body) return r.blob(); const rd = r.body.getReader(), ch = []; let g = 0; for (; ;) { const { done, value } = await rd.read(); if (done) break; ch.push(value); g += value.length; on(g, n); } return new Blob(ch, { type: r.headers.get('content-type') || '' });
  }
  async bmp(url, on, opt = {}) { const b = await this.blob(url, on); return createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...opt }); }
  async tex(url, { srgb = true, repeat = false, on, max, mip = true } = {}) {
    if (this.cache.has(url)) return this.cache.get(url);
    let b = await this.bmp(url, on); const lim = Math.min(this.maxTex, max || 1e5);
    if (b.width > lim) { const c = document.createElement('canvas'); c.width = lim; c.height = Math.round(b.height * lim / b.width); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); b.close(); b = c; }
    const t = new THREE.Texture(b); t.flipY = false; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    t.generateMipmaps = mip; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
  }
  async common() {
    if (this.ready) return; const [p, w, s, sn, rb, st, mj] = await Promise.all([this.tex('t/puff.webp', { srgb: false }), this.tex('t/wn.jpg', { srgb: false, repeat: true }), this.tex('t/soil.webp', { repeat: true }), this.tex('t/snow.webp', { repeat: true }), this.tex('t/debris.webp', { repeat: true }), this.tex('t/storm.webp', { max: this.mobile ? 2048 : 4096 }), fetch('m/models.json').then(r => r.json())]);
    const ex = await Promise.all(['soil_n', 'cliff_n', 'cliff', 'plank', 'iron', 'kawara', 'conc'].map(n => this.tex(`t/${n}.webp`, { repeat: true, srgb: !n.endsWith('_n') }))); [this.bg.uSoilN.value, this.bg.uCliffN.value, this.bg.uCliff.value] = ex; this.T = { plank: ex[3], iron: ex[4], kawara: ex[5], conc: ex[6] };
    this.pf.uPuff.value = p; this.w.uWN.value = w; this.bg.uSoil.value = s; this.bg.uSnowT.value = sn; this.bg.uRub.value = rb; this.u.uStorm.value = st; this.mj = mj; this.ready = true;
  }
  async model(n) {
    const key = 'M' + n; if (this.cache.has(key)) return this.cache.get(key); const j = this.mj[n];
    const dec = (s, T) => new T(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer); const p = dec(j.p, Int16Array), P = new Float32Array(p.length); for (let i = 0; i < p.length; i++) P[i] = p[i] / 65000 * j.s;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(dec(j.n, Int8Array), 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(dec(j.u, Float32Array), 2)); g.setIndex(new THREE.BufferAttribute(dec(j.i, Uint16Array), 1));
    const t = await this.tex(`m/${n}.webp`, { repeat: true }); const o = { g, dim: j.dim, m: this.std({ map: t, roughness: .9, normalMap: j.nm ? await this.tex(`m/${n}_n.webp`, { repeat: true, srgb: false }) : null, normalScale: new THREE.Vector2(1.3, 1.3) }) }; this.cache.set(key, o); return o;
  }
  // 3D物体の材質。暗さ・霧・懐中電灯を写真側と揃える
  std(o) {
    const m = new THREE.MeshStandardMaterial({ metalness: 0, roughness: .85, ...o }); const u = this.u;
    m.onBeforeCompile = s => { Object.assign(s.uniforms, { uDark: u.uDark, uTorch: u.uTorch, uFogD: u.uFogD, uFogC: u.uFogC, uFwd: u.uFwd, uEye2: u.uEye, uTint: u.uTint, uOffK: this.bg.uOffK, uFlash: u.uFlash, uGr: u.uGround, uSnO: this.bg.uSnowObj });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;varying float vSn;uniform float uSnO;').replace('#include <begin_vertex>', `#include <begin_vertex>\n#ifndef USE_INSTANCING
if(uSnO>0.){vec3 wn0=normalize(mat3(modelMatrix)*objectNormal);transformed+=(inverse(mat3(modelMatrix))*vec3(0.,1.,0.))*uSnO*smoothstep(.35,.85,wn0.y);}
vSn=1.;
#else
vSn=0.;
#endif`).replace('#include <project_vertex>', `#include <project_vertex>\nvec4 wpp=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwpp=instanceMatrix*wpp;\n#endif\nvWp=(modelMatrix*wpp).xyz;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;varying float vSn;uniform float uDark,uTorch,uFogD,uFlash,uGr,uSnO,uOffK;uniform vec3 uFogC,uFwd,uEye2,uTint;').replace('#include <opaque_fragment>', `float dd=length(vWp-uEye2);float tt=uTorch*smoothstep(.80,.995,dot((vWp-uEye2)/dd,uFwd))/(1.+dd*dd*.012);outgoingLight*=mix(.5,1.,smoothstep(-.02,.45,vWp.y-uGr));if(uSnO>0.){vec3 wn=inverseTransformDirection(normal,viewMatrix);float k=smoothstep(.25,.6,wn.y)*smoothstep(0.,.06,uSnO)*vSn;outgoingLight=mix(outgoingLight,vec3(.80,.84,.90)*(.55+.45*wn.y),k);}if(uOffK>0.){vec3 wn=inverseTransformDirection(normal,viewMatrix);float zz=vWp.z+5.4;outgoingLight*=mix(1.,(.27+.95*exp(-max(zz,0.)/2.6))*(.30+.95*max(-wn.z*.85+wn.y*.35,0.)),uOffK);}outgoingLight*=uTint*(uDark+tt)*(1.+uFlash*1.5);outgoingLight=mix(outgoingLight,uFogC*max(uDark,.02),1.-exp(-dd*uFogD));\n#include <opaque_fragment>`); };
    return m;
  }
  async pano(id, { on, ground = -1.65, sky = true, interior = false, bare = false, win = false } = {}) {
    const max = this.mobile ? (this.maxTex >= 8192 && (navigator.deviceMemory || 8) > 3 ? 6144 : 4096) : 6144;
    const [map, db, mask, skyf, bmap, bdb] = await Promise.all([this.tex(`p/${id}.webp`, { on, max }), this.bmp(`p/${id}_d.png`), sky ? this.tex(`p/${id}_m.webp`, { srgb: false, mip: false }) : win ? this.tex(`p/${id}_w.webp`, { srgb: false, mip: false }) : interior ? this.tex(`p/${id}_w.webp`, { srgb: false, mip: false }) : this.black, sky ? this.tex(`p/${id}_s.webp`, { mip: false }) : this.black, interior || bare ? null : this.tex(`p/${id}_b.webp`), interior || bare ? null : this.bmp(`p/${id}_bd.png`)]);
    const W = db.width, Hh = db.height, c = document.createElement('canvas'); c.width = W; c.height = Hh; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(db, 0, 0); const px = x.getImageData(0, 0, W, Hh).data;
    const L = new Float32Array(W * Hh), sk = new Uint8Array(W * Hh); for (let i = 0; i < W * Hh; i++) { L[i] = (px[i * 4] * 256 + px[i * 4 + 1]) / 65535; sk[i] = px[i * 4 + 2]; }
    // 空の画素へ手前の奥行きを少し広げ、輪郭のにじみを防ぐ
    const L0 = L.slice(); if (sky) for (let i = 0; i < W * Hh; i++) if (sk[i] > 90) L0[i] = 1;
    if (sky) { const bad = new Uint8Array(W * Hh); const far = Math.log(330 / .3) / 9.0280; for (let i = 0; i < W * Hh; i++) bad[i] = sk[i] > 60 || (i < W * Hh / 2 && L[i] > far) ? 1 : 0;
      for (let it = 0; it < 7; it++) { const o = L.slice(), f = bad.slice(); for (let yy = 1; yy < Hh - 1; yy++) for (let xx = 0; xx < W; xx++) { const i = yy * W + xx; if (!f[i]) continue; let m = 9; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1]]) { const j = (yy + b) * W + (xx + a + W) % W; if (!f[j]) m = Math.min(m, o[j]); } if (m < 9) { L[i] = m; bad[i] = 0; } } } }
    const NX = this.mobile ? 768 : 1024, rr = Math.ceil(W / NX) + 1; const mnOf = (L, sg = 1) => { if (sg < 0) { const N = L.map(v => 1 - v); return mnOf(N).map(v => 1 - v); } const mn = new Float32Array(W * Hh), tmp = new Float32Array(W * Hh);
    for (let yy = 0; yy < Hh; yy++) for (let xx = 0; xx < W; xx++) { let m = 9; for (let a = -rr; a <= rr; a++) { const q = L[yy * W + (xx + a + W) % W]; if (q < m) m = q; } tmp[yy * W + xx] = m; }
    for (let yy = 0; yy < Hh; yy++) for (let xx = 0; xx < W; xx++) { let m = 9; for (let a = -rr; a <= rr; a++) { const q = tmp[clamp(yy + a, 0, Hh - 1) * W + xx]; if (q < m) m = q; } mn[yy * W + xx] = m; } return mn; }; const mn = mnOf(L), mx = mnOf(L, -1);
    const mk2 = (A, B, C) => { const hf = new Uint16Array(W * Hh * 4), h = THREE.DataUtils.toHalfFloat; for (let i = 0; i < W * Hh; i++) { hf[i * 4] = h(A[i]); hf[i * 4 + 1] = h(B[i]); hf[i * 4 + 2] = h(C[i]); } const t = new THREE.DataTexture(hf, W, Hh, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; return t; };
    const dt = mk2(L0, mn, mx);
    const dist = (u, v) => { const xx = clamp(Math.floor((u - Math.floor(u)) * W), 0, W - 1), yy = clamp(Math.floor(v * Hh), 0, Hh - 1); return .3 * Math.exp(L[yy * W + xx] * 9.0280); };
    // 立体メッシュ
    const g = this.surf(NX, dist); let bgl = null;
    if (bdb) { x.drawImage(bdb, 0, 0); const q = x.getImageData(0, 0, W, Hh).data, B = new Float32Array(W * Hh), M = new Uint8Array(W * Hh * 4); for (let i = 0; i < W * Hh; i++) { B[i] = (q[i * 4] * 256 + q[i * 4 + 1]) / 65535; M[i * 4] = q[i * 4 + 2]; M[i * 4 + 3] = 255; }
      const m = new THREE.DataTexture(M, W, Hh); m.minFilter = m.magFilter = THREE.LinearFilter; m.wrapS = THREE.RepeatWrapping; m.needsUpdate = true; const bd = (u, v) => .3 * Math.exp(B[clamp(Math.floor(v * Hh), 0, Hh - 1) * W + clamp(Math.floor((u - Math.floor(u)) * W), 0, W - 1)] * 9.028); bgl = { map: bmap, mask: m, dt: mk2(B, mnOf(B), mnOf(B, -1)), g: this.surf(this.mobile ? 512 : 768, bd) }; }
    // 平均光量と環境マップ
    const ec = document.createElement('canvas'); ec.width = 256; ec.height = 128; const ex = ec.getContext('2d'); const im = map.image; ex.drawImage(im, 0, 0, im.width * .25, im.height, 192, 0, 64, 128); ex.drawImage(im, im.width * .25, 0, im.width * .75, im.height, 0, 0, 192, 128);
    const eid = ex.getImageData(0, 0, 256, 128), ed = eid.data; const lin = v => Math.pow(v / 255, 2.2), av = [0, 0, 0]; let n = 0; for (let i = 70 * 256; i < 118 * 256; i++) { av[0] += lin(ed[i * 4]); av[1] += lin(ed[i * 4 + 1]); av[2] += lin(ed[i * 4 + 2]); n++; }
    const l = (av[0] + av[1] + av[2]) / 3 / n; const light = new THREE.Vector3(lerp(l, av[0] / n, .35), lerp(l, av[1] / n, .35), lerp(l, av[2] / n, .35)).multiplyScalar(clamp(.22 / l, .8, 1.5));
    { const o = new Uint8ClampedArray(ed); for (let i = 0; i < o.length; i += 4) { const g = o[i] * .3 + o[i + 1] * .59 + o[i + 2] * .11; for (let j = 0; j < 3; j++) o[i + j] = g + (o[i + j] - g) * .2; } ex.putImageData(new ImageData(o, 256, 128), 0, 0); }
    const et = new THREE.CanvasTexture(ec); et.mapping = THREE.EquirectangularReflectionMapping; et.colorSpace = THREE.SRGBColorSpace;
    return { map, mask, skyf, dt, dist, g, bgl, light, et, ground, L, W, H: Hh };
  }
  // 方位×仰角の格子を奥行きで押し出した立体面
  surf(NX, dist) {
    const NY = NX / 2, P = new Float32Array((NX + 1) * (NY + 1) * 3), U = new Float32Array((NX + 1) * (NY + 1) * 2); let k = 0;
    for (let j = 0; j <= NY; j++) { const a = (.5 - j / NY) * PI, ca = Math.cos(a), sa = Math.sin(a); for (let i = 0; i <= NX; i++, k++) { const u = i / NX, o = (u - .5) * 2 * PI, r = dist(i == NX ? 0 : u, j / NY); P[k * 3] = Math.sin(o) * ca * r; P[k * 3 + 1] = sa * r; P[k * 3 + 2] = -Math.cos(o) * ca * r; U[k * 2] = u; U[k * 2 + 1] = j / NY; } }
    const I = new Uint32Array(NX * NY * 6); k = 0; for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + 1, e = a + NX + 1, f = e + 1; I[k++] = a; I[k++] = e; I[k++] = b; I[k++] = b; I[k++] = e; I[k++] = f; }
    const N = new Int8Array((NX + 1) * (NY + 1) * 3), q = 3; k = 0; for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++, k += 3) { const A = (j * (NX + 1) + (i + q) % NX) * 3, B = (j * (NX + 1) + (i - q + NX) % NX) * 3, C = (Math.max(0, j - q) * (NX + 1) + i) * 3, D = (Math.min(NY, j + q) * (NX + 1) + i) * 3; const ax = P[A] - P[B], ay = P[A + 1] - P[B + 1], az = P[A + 2] - P[B + 2], bx = P[C] - P[D], by = P[C + 1] - P[D + 1], bz = P[C + 2] - P[D + 2]; let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; const n = (j * (NX + 1) + i) * 3, s = (x * P[n] + y * P[n + 1] + z * P[n + 2] > 0 ? -127 : 127) / (Math.hypot(x, y, z) || 1); N[k] = x * s; N[k + 1] = y * s; N[k + 2] = z * s; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3, true)); g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
  }
  // --- シーン構築 ---
  async load(def, on) {
    await this.common(); this.clear();
    const p = this.p = await this.pano(def.pano, { on, ground: def.ground ?? -1.65, sky: def.sky !== false, bare: !!def.bare, win: !!def.win }); { const [c, o] = def.win ? await Promise.all([this.tex(`p/${def.pano}_c.webp`), this.tex(`p/${def.pano}_o.webp`, { max: this.mobile ? 2048 : 4096 })]) : [this.black, this.black]; this.bg.uCity.value = p.city = c; this.bg.uOffT.value = p.offt = o; this.bg.uWin.value = def.win ? 1 : 0; } this.bg.uCl.value.set(0, 0, 1, 0);
    const sc = this.sc = new THREE.Scene(); const u = this.u; this.def = def;
    u.uMap.value = p.map; u.uMask.value = p.mask; u.uSkyf.value = p.skyf; u.uDist.value = p.dt; u.uGround.value = p.ground; u.uLight.value.copy(p.light); u.uHasSky.value = def.sky === false ? 0 : 1;
    this.sunDir.copy(def.sun ? dir(...def.sun) : new THREE.Vector3(.35, .8, -.3)).normalize();
    const pm = new THREE.PMREMGenerator(this.r); this.env = pm.fromEquirectangular(p.et); pm.dispose(); sc.environment = this.env.texture;
    this.sunL = new THREE.DirectionalLight(0xffffff, (def.sunI ?? .8) * 2.4); this.sunL.position.copy(this.sunDir).multiplyScalar(50); sc.add(this.sunL);
    const sky = new THREE.Mesh(new THREE.SphereGeometry(4000, 48, 32), this.mat('varying vec3 vD;uniform vec3 uEye;void main(){vD=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+uEye,1.);}', SKY_F, {}, { side: THREE.BackSide, depthWrite: false, depthTest: false })); sky.renderOrder = -10; sky.frustumCulled = false; if (def.sky !== false) sc.add(sky);
    this.bgm = new THREE.Mesh(p.g, this.mat(BG_V, BG_F, this.bg, { side: THREE.DoubleSide })); this.bgm.renderOrder = -5; this.bgm.frustumCulled = false; sc.add(this.bgm); this.bg.uFlat.value = def.natural ? 0 : 1; this.bg.uLeaf.value = def.leafy ? 1 : 0; this.bg.uHzK.value = def.nohz ? 0 : 1; this.pf.uSoft.value = def.bare ? 0 : def.soft ?? .25; this.bg.uSunW.value.copy(this.sunDir);
    if (p.bgl) { const b = p.bgl, m = this.mat(BG_V, BG_F, { ...this.bg, uMap: { value: b.map }, uMask: { value: b.mask }, uDist: { value: b.dt }, uIsBg: { value: 1 } }, { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 40 }); this.bg2 = new THREE.Mesh(b.g, m); this.bg2.frustumCulled = false; this.bg2.renderOrder = -4; sc.add(this.bg2);
      const m3 = this.mat(BG_V, BG_F, { ...m.uniforms, uCull: { value: 0 } }, { side: THREE.DoubleSide }); this.bg3 = new THREE.Mesh(b.g, m3); this.bg3.frustumCulled = false; this.bg3.renderOrder = -6; this.bg3.onAfterRender = r => r.clearDepth(); sc.add(this.bg3); }
    this.water = this.mkWater(this.w); this.water.visible = false; sc.add(this.water);
    this.puff = this.mkPuffs(this.mobile ? 900 : 1500); sc.add(this.puff.mesh);
    sc.add(this.drops.rain, this.drops.snow, this.drops.spl);
    this.int = null; if (def.interior) await this.loadInterior(def.interior);
    this.reset(); this.st = def.build ? await def.build(this) : {}; this.r.compile(sc, this.cam);
  }
  async loadInterior(id) {
    const p = await this.pano(id, { ground: -1.0, sky: false, interior: true }), sc = new THREE.Scene(), v = { ...this.u };
    const un = {}; for (const k in this.u) un[k] = this.u[k]; Object.assign(un, { uMap: { value: p.map }, uMask: { value: p.mask }, uDist: { value: p.dt }, uGround: { value: -1.0 }, uLight: { value: p.light }, uHasSky: { value: 1 }, uEye: { value: new THREE.Vector3() }, uDark: { value: 1 }, uFogD: { value: 0 }, uTorch: { value: 0 }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uMurkY: { value: -99 }, uDrop: { value: 0 }, uOut: { value: 0 }, uSat: { value: 1 } });
    const vs = 'varying vec2 vUv;varying vec3 vW;void main(){vUv=uv;vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}';
    const inF = COMMON + `uniform float uOut;varying vec2 vUv;varying vec3 vW;void main(){vec2 uv=d2uv(normalize(vW));uv.x=vUv.x+(uv.x-vUv.x-floor(uv.x-vUv.x+.5));float m=texture2D(uMask,uv).r;if(m>.5)discard;vec3 c=grade(textureGrad(uMap,uv,dFdx(vUv),dFdy(vUv)).rgb);c*=uDark*(1.+uFlash);gl_FragColor=vec4(c,1.);}`;
    const glF = COMMON + `uniform float uDrop,uOut;varying vec2 vUv;varying vec3 vW;vec3 h3(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
      float dr(vec2 g,float t,out vec2 o){vec2 id=floor(g);vec3 r=h3(id);o=fract(g)-.5-(r.xy-.5)*.5;float l=fract(t*.35*(.5+r.z)+r.x*5.);o.y-=max(l-.55,0.)*1.2*step(.5,r.z);float R=.08+.2*r.z*r.z;return smoothstep(R,R*.6,length(o))*step(r.y,uDrop*.8)*smoothstep(0.,.04,l)*smoothstep(1.,.9,l);}
      void main(){float m=texture2D(uMask,vUv).r;if(m<.5)discard;vec2 g=vUv*vec2(2.,1.)*46.;vec2 o,o2;float a=dr(g,uTime,o),b=dr(g*2.1+7.,uTime*1.2,o2);vec3 c=uLight*2.*uDark;float k=max(a*(.25+smoothstep(-.02,.12,o.y)*.5),b*.35);vec3 col=mix(vec3(.02),c*1.6,smoothstep(-.05,.1,o.y));
      float wl=smoothstep(.012,0.,abs(vW.y-uOut));gl_FragColor=vec4(mix(col,c*1.2,wl),max(k*.8,.05+wl*.35));}`;
    const m1 = new THREE.Mesh(p.g, new THREE.ShaderMaterial({ uniforms: un, vertexShader: vs, fragmentShader: inF, side: THREE.DoubleSide })); const m2 = new THREE.Mesh(p.g, new THREE.ShaderMaterial({ uniforms: un, vertexShader: vs, fragmentShader: glF, side: THREE.DoubleSide, transparent: true, depthWrite: false })); m1.frustumCulled = m2.frustumCulled = false; m1.renderOrder = -2; m2.renderOrder = -1; sc.add(m2, m1);
    const wu = {}; for (const k in this.w) wu[k] = { value: this.w[k].value?.clone && !this.w[k].value.isTexture ? this.w[k].value.clone() : this.w[k].value }; wu.uClip.value = 1; wu.uAmp.value = .006; wu.uTurb.value = 5; wu.uRough.value = .8; wu.uHF.value = 0;
    const wm = this.mkWater(wu, un, 3); sc.add(wm); const cam = this.cam.clone(); this.int = { sc, cam, un, wu, wm, p };
    sc.environment = this.env.texture; sc.add(new THREE.AmbientLight(0xffffff, .2));
  }
  mkWater(un, base, rmax = 900) {
    const A = this.mobile ? 160 : 224, R = this.mobile ? 120 : 170, P = new Float32Array((A + 1) * (R + 1) * 3); let k = 0; for (let j = 0; j <= R; j++) { const r = .04 * Math.pow(rmax / .04, Math.pow(j / R, .8)); for (let i = 0; i <= A; i++) { const a = i / A * 2 * PI; P[k++] = Math.sin(a) * r; P[k++] = 0; P[k++] = Math.cos(a) * r; } }
    const I = []; for (let j = 0; j < R; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i; I.push(a, a + A + 1, a + 1, a + 1, a + A + 1, a + A + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(I);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...(base || this.u), ...un }, vertexShader: WATER_V, fragmentShader: WATER_F, transparent: true, side: THREE.DoubleSide })); m.frustumCulled = false; m.renderOrder = 2; return m;
  }
  mkPuffs(N) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const A = {}; for (const k of ['iA', 'iB', 'iC']) { A[k] = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); A[k].setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, A[k]); }
    const mesh = new THREE.Mesh(g, this.mat(PUFF_V, PUFF_F, this.pf, { transparent: true, depthWrite: false })); mesh.frustumCulled = false; mesh.renderOrder = 5; const L = [];
    const eye = this.u.uEye.value, eng = this;
    return {
      mesh, N, begin() { L.length = 0; }, add(x, y, z, s, rot, tile, r, gg, b, a, e = 0) { if (a > .004 && L.length < N * 1.6) L.push([x, y, z, s, rot, tile, r, gg, b, a, e, 0]); },
      end() { const wt = eng.w.uBase.value > -40 && !eng.def.interior; for (const p of L) p[11] = (p[0] - eye.x) ** 2 + (p[1] - eye.y) ** 2 + (p[2] - eye.z) ** 2; L.sort((a, b) => b[11] - a[11]); const n = Math.min(N, L.length), o = L.length - n; for (let i = 0; i < n; i++) { const p = L[i + o]; A.iA.array.set([p[0], p[1], p[2], p[3]], i * 4); A.iB.array.set([p[4], p[5], p[10], wt ? eng.surfY(p[0], p[2]) : -1e4], i * 4); A.iC.array.set([p[6], p[7], p[8], p[9]], i * 4); } g.instanceCount = n; mesh.visible = n > 0; for (const k in A) { A[k].clearUpdateRanges(); A[k].addUpdateRange(0, n * 4); A[k].needsUpdate = true; } }
    };
  }
  mkDrops(N, kind) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const R = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) R[i] = Math.random(); g.setAttribute('iR', new THREE.InstancedBufferAttribute(R, 4)); g.instanceCount = N;
    const un = { uVel: { value: new THREE.Vector3(0, kind ? -1.4 : -9, 0) }, uBox: { value: new THREE.Vector3(26, 18, 26) }, uSize: { value: kind ? .03 : .013 }, uStreak: { value: .95 }, uKind: { value: kind }, uAmt: { value: 0 }, uCol: { value: new THREE.Vector3(1, 1, 1) }, uAl: { value: kind ? .9 : .36 } };
    const m = new THREE.Mesh(g, this.mat(DROP_V, DROP_F, un, { transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.frustumCulled = false; m.renderOrder = 6; m.un = un; return m;
  }
  // 実写の車を奥行きつきで置く。pt(x,y) は切り抜き画像上の点(0..1) → 車の座標
  async car(name, { yaw = 0, bri = 1, dmg = null } = {}) {
    const j = (this.cars ??= await fetch('m/cars.json').then(r => r.json()))[name], map = await this.tex(`m/${name}.webp`); const { gw, gh } = j, C = new THREE.Vector3(), loc = (a, b) => { const x = clamp(a) * gw, y = clamp(b) * gh, i = Math.min(gw - 1, x | 0), k = Math.min(gh - 1, y | 0), f = x - i, g = y - k, q = (m, n) => j.d[n * (gw + 1) + m]; return dir(j.x + a * j.w, j.y + b * j.h).multiplyScalar(lerp(lerp(q(i, k), q(i + 1, k), f), lerp(q(i, k + 1), q(i + 1, k + 1), f), g)); };
    C.copy(loc(.5, .6)); C.y = -1.65; const P = [], U = [], I = []; for (let b = 0; b <= gh; b++) for (let a = 0; a <= gw; a++) { const p = loc(a / gw, b / gh).sub(C); P.push(p.x, p.y, p.z); U.push(a / gw, b / gh); if (a < gw && b < gh) { const k = b * (gw + 1) + a; I.push(k, k + gw + 1, k + 1, k + 1, k + gw + 1, k + gw + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); const un = { uCar: { value: map }, uBri: { value: bri }, uDirt: { value: -99 }, uDmg: { value: 0 }, uCrk: { value: dmg?.crk || this.black }, uDnt: { value: dmg?.dnt || this.black }, uHasD: { value: dmg ? 1 : 0 } };
    const m = new THREE.Mesh(g, this.mat('varying vec2 vUv;varying vec3 vW;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', COMMON + `uniform sampler2D uCar,uCrk,uDnt;uniform float uBri,uDirt,uDmg,uHasD;varying vec2 vUv;varying vec3 vW;
      void main(){vec2 u=vUv;vec3 dn=vec3(0.);float on=0.;if(uHasD>.5){vec4 D=texture2D(uDnt,u);on=step(.02,D.a)*smoothstep(D.b-.004,D.b+.012,uDmg);dn.xy=(D.rg-.5)*2.*on;u+=dn.xy*vec2(.016,.024);}
        vec4 a=texture2D(uCar,vUv);if(a.a<.5)discard;vec4 q=texture2D(uCar,u);vec3 c=(q.a>.6?q.rgb/q.a:a.rgb/a.a);
        if(uHasD>.5){float s=dot(dn.xy,vec2(-.35,-.93));c*=clamp(1.+s*.72,.42,1.8);c+=uLight*1.1*pow(max(s,0.),2.5);
          vec4 K=texture2D(uCrk,vUv),K2=texture2D(uCrk,vUv+vec2(.0014,.0022));float k1=K.r*smoothstep(1.-K.g/max(K.r,.02)-.01,1.-K.g/max(K.r,.02)+.02,uDmg),k2=K2.r*smoothstep(1.-K2.g/max(K2.r,.02)-.01,1.-K2.g/max(K2.r,.02)+.02,uDmg);c*=mix(1.,.40,K.b);c*=1.-.8*k2;c=mix(c,vec3(1.05,1.10,1.12)*(uLight*2.6+.14),clamp(k1*1.3,0.,.96));}
        float dt=smoothstep(uDirt+.10,uDirt-.12,vW.y+(nz(vUv*vec2(3.,.6))-.5)*.10);c=mix(c,c*vec3(.55,.46,.34)+uLight*vec3(.18,.14,.09),dt*.75);
        c=grade(c*uBri)*lightAt(vW)*(1.+uFlash)*mix(.55,1.,smoothstep(-.02,.30,vW.y-uGround));gl_FragColor=vec4(fogit(c,length(vW-uEye)),1.);}`, un, { side: THREE.DoubleSide })); m.frustumCulled = false; m.renderOrder = 0;
    const G = new THREE.Group(); G.rotation.order = 'YXZ'; const R = new THREE.Matrix4().makeRotationY(-yaw * 2 * PI), H0 = C.clone().applyMatrix4(R); m.rotation.y = -yaw * 2 * PI; G.add(m); G.position.copy(H0); this.sc.add(G); return { G, m, un, home: H0, pt: (a, b) => loc(a, b).sub(C).applyMatrix4(R), yaw };
  }
  // インスタンス群 (瓦礫・ひょう等)。f(i,t,o) が o.pos/rot/s を設定、falseで非表示
  inst(geo, mat, n, f, order = 1) { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.renderOrder = order; const o = new THREE.Object3D(); o.rotation.order = 'YXZ'; m.upd = t => { let any = 0; for (let i = 0; i < n; i++) { o.scale.setScalar(1); if (f(i, t, o) === false) o.scale.setScalar(0); else { any = 1; if (m.sh) this.shadow(o.position, m.sh * o.scale.x); } o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.visible = !!any; m.instanceMatrix.needsUpdate = true; }; this.sc.add(m); (this.insts ??= []).push(m); return m; }
  shadow(p, r) { if (p.y - this.p.ground > r * 2.2) return; this.shL.push([p.x, p.y - r * .35, p.z, r, p.x * p.x + p.z * p.z]); }
  reset() {
    this.shL = [];
    const u = this.u, b = this.bg; u.uOver.value = 0; u.uSat.value = 1; u.uFogD.value = 0; u.uSkyFog.value = 0; u.uFlash.value = 0; u.uDark.value = 1; u.uTorch.value = 0; u.uSkyLum.value = 1; u.uTint.value.set(1, 1, 1); u.uFogC.value.set(.5, .52, .55); u.uStormC.value.set(.6, .62, .66); u.uGlowC.value.set(0, 0, 0); u.uRipple.value = 0; u.uMurkY.value = -99; u.uMurkC.value.set(.06, .045, .025);
    b.uSp.value.forEach(v => v.set(0, 0, 0, 0)); b.uSnTop.value = 99; for (const k of ['uWet', 'uSnow', 'uSnowH', 'uCrack', 'uMud', 'uSway', 'uAsh', 'uSnowObj']) b[k].value = 0; for (let i = 0; i < 3; i++) { b.uC.value[i].set(0, 0, 0, 0); b.uCp.value[i].set(0, 0, 0, 0); b.uPF.value[i].set(0, 0, 0, .02); b.uPS.value[i].set(0, 0, 0, 0); b.uMat.value[i].set(1, 1, 1); }
    const w = this.w; w.uBase.value = -99; w.uH.value = 0; w.uAmp.value = .02; w.uCrest.value = 0; w.uFoam.value = .2; w.uTurb.value = 6; w.uRough.value = 1; w.uHF.value = 1; w.uLen.value = 4; w.uClip.value = 0; w.uSlope.value = 0; w.uLow.value = 0; w.uGrit.value = 0; w.uFP.value.set(0, 0, 1, 0); w.uFlow.value.set(0, 0); w.uWCol.value.set(.3, .24, .16); this.pf.uSunC.value.set(.9, .88, .84); this.pf.uAmb.value.set(.42, .45, .5);
    this.drops.rain.un.uAmt.value = 0; this.drops.snow.un.uAmt.value = 0; this.eye = new THREE.Vector3(); this.tilt = [0, 0, 0]; b.uOffK.value = 0; b.uCityO.value.set(0, 0, 0); this.shake = 0; this.post.uDrops.value = 0; this.post.uExp.value = 1; this.post.uFadeA.value = 0; this.under = false;
  }
  path(i, pts, front, thick, mat, soft, p3 = 0, p4 = 0, skew = 0, hot = 0) { const b = this.bg; for (let j = 0; j < 5; j++) b.uP.value[i * 5 + j].set(...pts[Math.min(j, pts.length - 1)]); b.uPF.value[i].set(front, thick, p3, soft); { const m = pts[2] || pts[0], key = i + '_' + m[0].toFixed(3) + m[1].toFixed(3); b.uPD.value[i] = (this.pdc ??= {})[this.def.pano + key] ??= clamp(this.p.dist(m[0], m[1]), 4, 60); } b.uPS.value[i].set(mat, p4, skew, hot); }
  rain(a, wx = 0, wz = 0) { const r = this.drops.rain.un; r.uAmt.value = clamp(a); r.uVel.value.set(wx, -9, wz); this.u.uRipple.value = clamp(a); }
  snow(a, wx = 0, wz = 0, vy = -1.4) { const r = this.drops.snow.un; r.uAmt.value = clamp(a); r.uVel.value.set(wx, vy, wz); }
  storm(k, col = [.55, .57, .6], tint = [.62, .66, .72], sat = .62) { const u = this.u; u.uOver.value = clamp(k * 1.25); u.uStormC.value.set(...col); u.uTint.value.set(lerp(1, tint[0], k), lerp(1, tint[1], k), lerp(1, tint[2], k)); u.uSat.value = lerp(1, sat, k); }
  waterY(x, z) { const w = this.w, s = x * w.uBd.value.x + z * w.uBd.value.y, k = S(0, w.uLen.value, w.uFront.value - s); return w.uBase.value + w.uH.value * k; }
  // 画面に描かれる水面そのものの高さ (波・先端の乱れ・傾きまで頂点シェーダーと同じ式)。物を浮かべるときはこちらを使う
  nz(x, y) { const d = this.noise.image.data, N = 256; x = x * N - .5; y = y * N - .5; const X = Math.floor(x), Y = Math.floor(y), a = x - X, b = y - Y, g = (i, j) => d[(((j % N) + N) % N * N + ((i % N) + N) % N) * 4] / 255; return lerp(lerp(g(X, Y), g(X + 1, Y), a), lerp(g(X, Y + 1), g(X + 1, Y + 1), a), b); }
  surfY(x, z) {
    const w = this.w, T = this.u.uTime.value, bx = w.uBd.value.x, bz = w.uBd.value.y, s = x * bx + z * bz, L = w.uLen.value, Hh = w.uH.value, on = Hh >= .01 ? 1 : 0;
    const f = w.uFront.value - s + ((this.nz(x * .02 + .3, z * .02 + .3) - .5) * 9 + (this.nz(x * .11 + T * .02, z * .11 + T * .02) - .5) * 3) * Math.min(1, L * .12), k = S(0, L, f), cr = Math.exp(-(((f - L * .55) / (L * .5 + .4)) ** 2)), fr = Math.max(cr, S(0, L * .6, f) * Math.exp(-Math.max(f, 0) / 14)) * on, sq = Math.max(0, -2 - s);
    const wv = Math.sin(x * .9 + T * 1.7) * .5 + Math.sin(z * 1.3 - T * 2.1 + x * .4) * .35 + Math.sin(x * 2.1 + z * 1.4 + T * 3.1) * .2 + (this.nz(x * .03 + T * .012, z * .03 + T * .012) - .5) * 2.2;
    return w.uBase.value + w.uSlope.value * sq * sq / (sq + 6) * k + Hh * k + w.uCrest.value * cr * on * (.6 + .8 * this.nz(x * .035 - bx * T * .03, z * .035 - bz * T * .03)) + wv * w.uAmp.value * (.3 + .7 * clamp(k + (Hh <= .001 ? 1 : 0)) + fr);
  }
  frame(t, view, wall) {
    const { u, def, cam } = this; u.uTime.value = wall; this.reset(); this.puff.begin(); def.update(this.clip?.sp ? this.clip.to + this.clip.s * this.clip.sp : t, this, this.st, this.clip?.k ?? this.k); this.clip && this.clipRun?.(this, t, view); const int0 = this.int; if (int0 && this.clip?.out && this.clip.s > this.clip.out) this.int = null; this.puff.end();
    if (this.insts) for (const m of this.insts) m.upd(t);
    if (this.sc) for (const o of this.sc.children) if (o.sh && o.visible) this.shadow(o.position, o.sh); this.shL.sort((a, b) => a[4] - b[4]); this.bg.uSh.value.forEach((v, i) => { const q = this.shL[i]; q ? v.set(q[0], q[1], q[2], q[3]) : v.set(0, 0, 0, 0); });
    const e = this.eye; e.y += this.lift || 0; let rx = 0, ry = 0, rz = 0; const sh = this.shake * (this.noShake ? .12 : 1), ps = def.bare ? .02 : 1, rs = def.bare ? 1.5 : 1; if (sh > 0) { const n = (f, s) => Math.sin(wall * f + s) * .6 + Math.sin(wall * f * 1.73 + s * 2.1) * .4; e.x += n(9.1, 1) * sh * .09 * ps; e.y += n(12.3, 4) * sh * .05 * ps; e.z += n(8.3, 7) * sh * .09 * ps; rx = n(10.7, 2) * sh * .022 * rs; ry = n(8.7, 5) * sh * .022 * rs; rz = n(7.3, 9) * sh * .03 * rs; }
    { const q = this.noShake ? .15 : 1; rx += this.tilt[0] * q; ry += this.tilt[1] * q; rz += this.tilt[2] * q; }
    const hh = this.noShake ? 0 : 1; rx += hh * (Math.sin(wall * .9) * .0022 + Math.sin(wall * 2.3) * .0011); ry += hh * Math.sin(wall * .7 + 1) * .0026;
    this.bg.uCull.value = (e.length() > .25 || this.bg.uCp.value.some(q => q.x > 0) || this.bg.uSnowH.value > 0) && !def.cont ? 1 : 0; if (this.bg2) this.bg3.visible = this.bg2.visible = this.bg.uCull.value > 0; cam.position.copy(e); cam.rotation.set(view.pitch + rx, view.yaw + ry, rz); cam.fov = view.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); u.uEye.value.copy(e); cam.getWorldDirection(u.uFwd.value); if (this.clip && this.insts) for (const m of this.insts) if (m.lk) m.upd(t);
    this.water.visible = this.w.uBase.value > -40; this.drops.rain.visible = this.drops.rain.un.uAmt.value > .01; { const sp = this.drops.spl; sp.un.uAmt.value = u.uRipple.value; sp.visible = !this.int && sp.un.uAmt.value > .05; sp.un.uSplY.value = Math.max(this.p.ground + b0(this.bg), this.water.visible ? this.waterY(e.x, e.z) : -99); } this.drops.snow.visible = this.drops.snow.un.uAmt.value > .01;
    this.water.visible && !this.int && (() => { const y = this.waterY(e.x, e.z); if (y > e.y - .32 && y < e.y + .45) { e.y = y + .32 + Math.sin(wall * 1.3) * .04; cam.position.copy(e); cam.updateMatrixWorld(); u.uEye.value.copy(e); } })(); const wy = this.water.visible ? this.waterY(e.x, e.z) + .02 : -99; this.wy = wy; const un = !this.int && e.y < wy ? 1 : 0; this.under = !!un; this.post.uUnder.value = un ? S(-.02, .1, wy - e.y) : 0; if (e.y < wy) u.uMurkY.value = wy;
    { const o = u.uOver.value, T = u.uTint.value; this.pf.uSunC.value.multiply(T).multiplyScalar(1 - .55 * o); this.pf.uAmb.value.multiply(T).multiplyScalar(1 - .12 * o); } this.pf.uSunV.value.copy(this.sunDir).transformDirection(cam.matrixWorldInverse); this.sc.environmentIntensity = this.def.envI ?? 3.6;
    const r = this.r; r.setRenderTarget(this.rt); r.clear(); r.render(this.sc, cam);
    if (this.int) { const n = this.int; r.clearDepth(); n.cam.copy(cam); n.cam.near = .03; n.cam.position.set(e.x * 0, 0, 0); n.cam.updateProjectionMatrix(); n.un.uTime = u.uTime; n.un.uFwd.value = u.uFwd.value; n.wm.visible = n.wu.uBase.value > -1; r.render(n.sc, n.cam); }
    if (int0 && this.clip) { r.clearDepth(); cam.layers.set(1); r.render(this.sc, cam); cam.layers.set(0); } this.int = int0;
    const bp = (src, dst, x, y, th) => { this.blm.tD.value = src.texture; this.blm.uD.value.set(x / dst.width, y / dst.height); this.blm.uTh.value = th; r.setRenderTarget(dst); r.render(this.bs, cam); }; bp(this.rt, this.b2, 1, 0, 1.02); bp(this.b2, this.b1, 0, 1, 0); bp(this.b1, this.b2, 2.6, 0, 0); bp(this.b2, this.b1, 0, 2.6, 0);
    r.setRenderTarget(null); r.render(this.ps, cam);
  }
  clear() {
    if (this.sc) { const keep = new Set([this.drops.rain, this.drops.snow, this.drops.spl]); this.sc.traverse(o => { if (keep.has(o)) return; if (o.isInstancedMesh) o.dispose(); else if (o.isMesh && o.material?.isShaderMaterial) { o.geometry.dispose(); o.material.dispose(); } }); for (const p of [this.p, this.int?.p]) if (p) for (const k of ['map', 'mask', 'skyf', 'dt', 'et', 'city', 'offt']) if (p[k] && p[k] !== this.black) { p[k]?.image?.close?.(); p[k]?.dispose(); if (p.bgl) { for (const k of ['map', 'mask', 'dt']) { p.bgl[k].image?.close?.(); p.bgl[k].dispose(); } p.bgl = null; } } this.env?.dispose(); this.sc.clear(); }
    this.insts = null; this.int = null; this.sc = null;
  }
}

// 時刻tだけで決まる粒子放出 (巻き戻し・早送りに対応)
export function emit(t, t0, t1, rate, life, f) { const a = Math.max(0, Math.ceil((t - life - t0) * rate)), b = Math.floor((Math.min(t, t1) - t0) * rate); for (let i = a; i <= b; i++) { const age = t - t0 - i / rate; if (age >= 0 && age <= life) f(i, age, age / life); } }

// 日本の電柱
export function pole(E, h = 9) {
  const g = new THREE.Group(), con = E.std({ color: 0x9a968d, roughness: .95 }), met = E.std({ color: 0x6d7274, roughness: .6 }), dk = E.std({ color: 0x2c2d2e }); const add = (ge, m, x, y, z, r) => { const o = new THREE.Mesh(ge, m); o.position.set(x, y, z); if (r) o.rotation.set(...r); g.add(o); };
  add(new THREE.CylinderGeometry(.095, .16, h, 12), con, 0, h / 2, 0); for (const y of [h - .4, h - 1.3]) { add(new THREE.BoxGeometry(1.7, .08, .08), met, 0, y, .1); for (const x of [-.75, 0, .75]) add(new THREE.CylinderGeometry(.05, .06, .2, 8), con, x, y + .14, .1); }
  add(new THREE.CylinderGeometry(.27, .27, .75, 14), met, .42, h - 2.4, 0); add(new THREE.CylinderGeometry(.29, .29, .05, 14), dk, .42, h - 2.0, 0); for (let i = 0; i < 9; i++) add(new THREE.CylinderGeometry(.012, .012, .34, 5), met, i % 2 ? .17 : -.17, 2.2 + i * .4, 0, [0, 0, PI / 2]);
  g.arms = [h - .4, h - 1.3]; g.h = h; return g;
}
export function wires(E, poles) {
  const N = 14, list = []; for (let i = 0; i + 1 < poles.length; i++) for (const a of poles[i].arms) for (const x of [-.75, 0, .75]) list.push([poles[i], poles[i + 1], x, a]); const P = new Float32Array(list.length * N * 6), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x0b0b0c })); m.frustumCulled = false; E.sc.add(m); const a = new THREE.Vector3(), b = new THREE.Vector3();
  m.upd = (cut = 0, wob = 0, t = 0) => { let k = 0; list.forEach(([p, q, x, y], j) => { a.set(x, y + .2, .1); b.copy(a); p.updateMatrixWorld(); q.updateMatrixWorld(); p.localToWorld(a); q.localToWorld(b); const sag = .45 + a.distanceTo(b) * .02 + cut * 2.5 * H(j); const pt = s => [lerp(a.x, b.x, s) + Math.sin(t * 5 + j + s * 6) * wob * .25 * Math.sin(s * PI), Math.max(E.p.ground + .03, lerp(a.y, b.y, s) - sag * 4 * s * (1 - s) + Math.sin(t * 7 + j) * wob * .2 * Math.sin(s * PI)), lerp(a.z, b.z, s)]; for (let i = 0; i < N; i++) { P.set(pt(i / N), k); P.set(pt((i + 1) / N), k + 3); k += 6; } }); g.attributes.position.needsUpdate = true; }; return m;
}
export { THREE };
