// ラジオの音楽：SOSビーコンの収録曲（music/）と、その場で作る演奏
{
G.STATIONS=[
 {n:'音楽なし',d:'災害情報だけを受け取る'},
 {n:'深夜のピアノ',d:'ゆっくりした独奏',bpm:60},
 {n:'朝のギター',d:'やわらかい爪弾き',bpm:84},
 {n:'ナイトジャズ',d:'低音とエレピの三人組',bpm:104},
 {n:'オルゴール',d:'小さな子守歌',bpm:72}];
G.musicVol=.6;
// 収録曲の再生。S.radio.song に曲のファイル名
let el,eg,cs='';
G.songEl=()=>el;G.songTick=live=>{const A=G.AC,s=G.S;if(!A)return;const k=live&&s.radio.on&&s.radio.song||'';if(!el){if(!k)return;el=new Audio();el.preload='none';el.addEventListener('ended',()=>{const q=G.S;if(q&&q.radio.song){const t=G.SONGS.find(a=>a[1]==q.radio.song),L=G.SONGS.filter(a=>a[0]==t[0]);q.radio.song=L[(L.indexOf(t)+1)%L.length][1];if(G.UI.open=='radio')G.UI.show('radio')}});el.addEventListener('error',()=>{if(cs)G.UI.toast('曲を読み込めなかった','通信を確かめて、もう一度選ぶ。');});try{eg=A.createGain();eg.gain.value=0;A.createMediaElementSource(el).connect(eg);eg.connect(G.master)}catch(e){eg=null}}
 if(k!=cs){cs=k;if(k){el.src='music/'+k+'.mp3';el.play().catch(()=>{})}else el.pause()}
 const v=k?G.musicVol*1.1*(performance.now()<duck?.12:1):0;if(eg)eg.gain.setTargetAtTime(v,A.currentTime,.2);else el.volume=Math.min(1,v)};
let bus,out,timer=0,cur=0,step=0,next=0,duck=0,rnd=Math.random,last=0,hiss;
const f=m=>440*Math.pow(2,(m-69)/12);
// 和音進行（根音からの半音）
const CH={1:[[57,60,64,67],[53,57,60,64],[48,55,60,64],[55,59,62,65],[50,57,60,65],[52,56,59,62]],2:[[48,55,60,64],[45,52,57,60],[53,57,60,65],[55,59,62,67]],3:[[50,53,57,60],[55,59,62,65],[48,52,55,59],[57,61,64,67]],4:[[60,64,67],[57,60,64],[65,69,72],[67,71,74]]};
const SC={1:[69,72,74,76,79,81],2:[72,74,76,79,81,84],3:[65,67,69,72,74,76],4:[84,86,88,91,93,96]};
function init(){const A=G.AC;bus=A.createGain();out=A.createGain();out.gain.value=0;const hp=A.createBiquadFilter(),lp=A.createBiquadFilter();hp.type='highpass';hp.frequency.value=170;lp.type='lowpass';lp.frequency.value=4600;
 const dl=A.createDelay(1),fb=A.createGain(),wet=A.createGain();dl.delayTime.value=.27;fb.gain.value=.3;wet.gain.value=.2;bus.connect(hp);bus.connect(dl);dl.connect(fb).connect(dl);dl.connect(wet).connect(hp);hp.connect(lp).connect(out).connect(G.master);
 const b=A.createBuffer(1,A.sampleRate*2,A.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*.5;const s=A.createBufferSource();s.buffer=b;s.loop=true;hiss=A.createGain();hiss.gain.value=.006;s.connect(hiss).connect(hp);s.start()}
function note(m,t,d,v,type){const A=G.AC,g=A.createGain(),P=type=='piano'?[[1,1,'triangle'],[2,.28,'sine'],[3,.1,'sine']]:type=='pluck'?[[1,1,'triangle'],[2,.35,'triangle'],[4,.08,'sine']]:type=='ep'?[[1,1,'sine'],[2,.3,'sine'],[7,.05,'sine']]:type=='box'?[[1,1,'sine'],[4,.25,'sine'],[6.8,.09,'sine']]:[[1,1,'sine'],[2,.25,'triangle']];
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+(type=='bass'?.02:.006));g.gain.exponentialRampToValueAtTime(v*.32,t+d*.35);g.gain.exponentialRampToValueAtTime(.0004,t+d);g.connect(bus);for(const[r,a,w]of P){const o=A.createOscillator(),q=A.createGain();o.type=w;o.frequency.value=f(m)*r;q.gain.value=a;o.connect(q).connect(g);o.start(t);o.stop(t+d+.05)}}
function brush(t,v){const A=G.AC,n=A.sampleRate*.09|0,b=A.createBuffer(1,n,A.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2);const s=A.createBufferSource(),h=A.createBiquadFilter(),g=A.createGain();h.type='highpass';h.frequency.value=2600;g.gain.value=v;s.buffer=b;s.connect(h).connect(g).connect(bus);s.start(t)}
const mel=()=>{const a=SC[cur];last=Math.max(0,Math.min(a.length-1,last+((rnd()*5|0)-2)));return a[last]};
function bar8(t,dt){const i=step%8,b=(step/8|0),C=CH[cur],c=C[b%C.length],rest=b%8==7;
 if(cur==1){if(i==0)note(c[0]-12,t,4.2,.17,'piano');if(i%2==0)note(c[(i/2)%c.length],t,2.2,.075,'piano');if(!rest&&[0,3,4,6].includes(i)&&rnd()<.62)note(mel(),t+rnd()*.02,2.8,.12,'piano')}
 else if(cur==2){const p=[0,2,1,3,0,2,3,1];note(c[p[i]]+(i==0?-12:0),t,1.5,i==0?.17:.1,'pluck');if(!rest&&i%2==0&&rnd()<.42)note(mel(),t,1.4,.12,'pluck')}
 else if(cur==3){const sw=i%2?dt*.3:0;if(i%2==0){const w=[c[0]-12,c[1]-12,c[2]-12,C[(b+1)%C.length][0]-11];note(w[i/2],t,.55,.26,'bass')}if(i==2||i==5)for(const n of c)note(n+12,t+sw,.8,.045,'ep');brush(t+sw,i%4==2?.13:.045);if(!rest&&rnd()<.4)note(mel(),t+sw,.7,.1,'ep')}
 else if(cur==4){if(i%2==0)note(c[(i/2)%c.length]+12,t,1.6,.06,'box');if(!rest&&[0,2,3,4,6].includes(i)&&rnd()<.72)note(mel(),t,2.1,.1,'box')}
 step++}
G.musicDuck=()=>{duck=performance.now()+3200};
G.musicTick=live=>{const A=G.AC,s=G.S;if(!A)return;G.songTick(live);const ch=live&&s.radio.on&&!s.radio.song&&!G.muted&&(G.STATIONS[s.radio.ch]||{}).bpm?s.radio.ch:0;if(ch&&!bus)init();if(!bus)return;
 if(ch!=cur){cur=ch;step=0;last=2;next=A.currentTime+.25;if(ch){const r=G.rng(ch*97+(s.T|0));rnd=r}}
 out.gain.setTargetAtTime(cur?G.musicVol*1.5*(performance.now()<duck?.12:1):0,A.currentTime,.18);
 if(!cur){timer=0;return}const dt=30/G.STATIONS[cur].bpm;if(next<A.currentTime)next=A.currentTime+.05;while(next<A.currentTime+.7){bar8(next,dt);next+=dt}};
}
