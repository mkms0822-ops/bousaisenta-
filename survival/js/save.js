// セーブデータ、ホーム画面への追加
{
const $=q=>document.querySelector(q),UI=G.UI,PRE='ikinobi-sv:',E=t=>String(t??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const AREA=['home','town','konbini','mall','mallroof','gym','train'];
const who=u=>u&&u.id?u.id.toLowerCase():'_',key=(u,n)=>PRE+who(u)+':'+n;
let warned=0;G.savedAt=0;
const put=(k,s)=>{try{localStorage.setItem(k,JSON.stringify({at:Date.now(),s}));G.savedAt=Date.now();return 1}catch(e){if(!warned){warned=1;UI.toast('セーブできない','ブラウザの保存が使えない。プライベートモードや、端末の空き容量を確かめる。',1)}return 0}};
// 保存した記録を、いまの版の形にそろえる。途中で閉じた場面は、安全な所まで戻す
const fix=s=>{try{if(!s||s.v!=1||!G.SCN[s.scn]||!AREA.includes(s.area)||!s.st)return null;s=Object.assign(G.newState(s.scn,s.gender,s.age??2,s.mode||3),s);if(s.over)return s;
  if(s.phase=='intro'){const n=G.newState(s.scn,s.gender,s.age,s.mode);n.user=s.user;return n}
  if(s.phase=='meet'){s.area='gym';s.x=-33;s.z=-305}s.phase='free';if(s.pend){delete s.done[s.pend];s.pend=null}
  if(!isFinite(s.x)||!isFinite(s.z)||!isFinite(s.T))return null;return s}catch(e){return null}};
const read=k=>{try{const r=JSON.parse(localStorage.getItem(k)),s=r&&fix(r.s);return s?{k,at:+r.at||0,s,n:k.slice(k.lastIndexOf(':')+1)}:null}catch(e){return null}};
// 前の版の記録を引き継ぐ
try{const o=JSON.parse(localStorage.getItem('ikinobi1'));if(o){const k=key(o.user,'a');if(fix(o)&&!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify({at:Date.now(),s:o}));localStorage.removeItem('ikinobi1')}}catch(e){}

G.save=()=>{const s=G.S;if(!s||s.over||s.phase!='free')return 0;return put(key(s.user,'a'),s)};
G.saveIntro=()=>put(key(G.S.user,'a'),G.S);
G.saveEnd=type=>put(key(G.S.user,'a'),{...G.S,over:true,end:type});
G.saves=()=>{const L=[];try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith(PRE)){const r=read(k);if(r)L.push(r)}}}catch(e){}return L.sort((a,b)=>b.at-a.at)};
G.autoOf=u=>read(key(u,'a'));
G.load=()=>G.saves()[0]?.s||null;
for(const e of['pagehide','beforeunload','freeze'])(e=='freeze'?document:window).addEventListener(e,()=>G.save());

const two=v=>String(v).padStart(2,'0'),when=t=>{const d=new Date(t),n=new Date();return(d.toDateString()==n.toDateString()?'今日 ':`${d.getMonth()+1}月${d.getDate()}日 `)+d.getHours()+':'+two(d.getMinutes())};
G.saveWhen=when;
const gone=s=>{const h=Math.floor(s.T/60);return s.over?'最終判定':s.phase=='intro'?'始まりの場面':h<1?`発災から${Math.floor(s.T)}分`:h<24?`発災から${h}時間`:`発災から${Math.floor(h/24)}日${h%24?h%24+'時間':''}`};
G.saveText=s=>`${G.SCN[s.scn].p}・${G.AGES[s.age].n}・${s.mode}日　${gone(s)}`;

// ---- 設定画面のセーブ欄 ----
G.saveHTML=()=>{const u=G.S.user;return`<h3>セーブ</h3><p>${G.savedAt?`自動セーブ：${when(G.savedAt)}`:'自動セーブは有効'}</p><p class="note">数秒ごとと、行動のたびに、この端末のブラウザに保存している。閉じても、タイトルの「つづきから」で戻れる。</p><div class="svs">${[1,2,3].map(n=>{const r=read(key(u,n));return`<button class="ln" data-sv="${n}"><b>セーブ${n}</b><span>${r?E(gone(r.s))+'　'+when(r.at):'空き'}</span></button>`}).join('')}</div>`};
G.saveBind=b=>{b.querySelector('.svs').onclick=e=>{const q=e.target.closest('button');if(!q)return;const s=G.S,k=key(s.user,q.dataset.sv);if(localStorage.getItem(k)&&!q.dataset.ok){q.dataset.ok=1;q.querySelector('span').textContent='もう一度押すと、上書きする';return}if(s.phase=='free'&&G.save()&&put(k,s)){G.snd('get');UI.show('menu');UI.toast(`セーブ${q.dataset.sv}に保存した`,G.saveText(s))}}};

// ---- タイトルのセーブデータ画面 ----
const ov=$('#ov'),shut=()=>{ov.hidden=true;ov.innerHTML=''};
const enc=async s=>{const t=new TextEncoder().encode(JSON.stringify(s));let b=t,p='IKI0:';if(window.CompressionStream){b=new Uint8Array(await new Response(new Blob([t]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());p='IKI1:'}let o='';for(let i=0;i<b.length;i+=8192)o+=String.fromCharCode(...b.subarray(i,i+8192));return p+btoa(o)};
const dec=async t=>{t=t.replace(/\s/g,'');const p=t.slice(0,5);if(p!='IKI0:'&&p!='IKI1:'||t.length>4e5)return null;const b=Uint8Array.from(atob(t.slice(5)),c=>c.charCodeAt(0)),x=p=='IKI1:'?await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text():new TextDecoder().decode(b);if(x.length>4e6)return null;
 // 他人から受け取った文字列でも安全なように、画面の部品になりうる記号は取りのぞく
 const cl=v=>typeof v=='string'?v.replace(/[<>"'`&]/g,''):Array.isArray(v)?v.map(cl):v&&typeof v=='object'?Object.fromEntries(Object.entries(v).filter(([k])=>k!='__proto__').map(([k,w])=>[cl(k),cl(w)])):v;
 const s=cl(JSON.parse(x));if(s.user){const n=G.Rank.nameOK(s.user.name),i=G.Rank.idOK(s.user.id);s.user=n&&i?{name:n,id:i}:null}return fix(s)};
UI.saves=play=>{const draw=(msg='')=>{const L=G.saves();ov.hidden=false;ov.innerHTML=`<div class="bx wd"><h2>セーブデータ</h2>${L.length?`<ul class="svl">${L.map((r,i)=>`<li><div><b>${r.n=='a'?'自動セーブ':'セーブ'+E(r.n)}　${E(r.s.user?r.s.user.name:'ログインなし')}</b><span>${E(G.saveText(r.s))}</span><small>${when(r.at)} に保存</small></div><div class="chips"><button class="ln go1" data-go="${i}">${r.s.over?'結果を見る':'つづきから'}</button><button class="ln" data-ex="${i}">移す</button><button class="ln" data-rm="${i}">消す</button></div></li>`).join('')}</ul>`:'<p>まだ、保存した記録がない。</p>'}<div id="mv"></div><p class="note" id="svm" role="status">${E(msg)}</p><details><summary>ほかの端末やアプリから、記録を受け取る</summary><p class="note">元の端末で「移す」を押すと出る文字を、ここに貼りつける。iPhoneでは、Safariとホーム画面のアイコンで保存場所が別になるので、続きを移すときにも使う。</p><textarea id="im" rows="3" aria-label="移す文字" placeholder="IKI1:…"></textarea><div class="chips"><button class="ln" id="imb">受け取る</button></div></details><div class="go"><button class="ln" id="cx">閉じる</button></div></div>`;
  $('#cx').onclick=shut;const say=t=>{$('#svm').textContent=t};
  $('#imb').onclick=async()=>{let s=null;try{s=await dec($('#im').value)}catch(e){}if(!s)return say('読み取れなかった。文字が途中で切れていないか確かめる。');const a=G.autoOf(s.user),n=!a||a.s.over?'a':[1,2,3].find(n=>!read(key(s.user,n)));if(!n)return say('セーブの空きがない。どれかを消してから、もう一度受け取る。');if(put(key(s.user,n),s))draw('記録を受け取った。')};
  ov.onclick=async e=>{const q=e.target.closest('button');if(!q)return;const d=q.dataset;if(d.go!=null){const r=L[d.go];shut();play(r.s)}
   else if(d.rm!=null){if(!q.dataset.ok){q.dataset.ok=1;q.textContent='本当に消す'}else{localStorage.removeItem(L[d.rm].k);draw('消した。')}}
   else if(d.ex!=null){const t=await enc(L[d.ex].s);$('#mv').innerHTML='<label>移す文字<textarea rows="3" readonly id="mvt"></textarea></label>';$('#mvt').value=t;$('#mvt').select();try{await navigator.clipboard.writeText(t);say('コピーした。移す先の「セーブデータ」を開いて、貼りつける。')}catch(x){say('この文字を全部コピーして、移す先で貼りつける。')}}}};
 draw()};
// 続きがあるときに、新しく始めるか確かめる
UI.askNew=(r,play,fresh)=>{ov.hidden=false;ov.onclick=null;ov.innerHTML=`<div class="bx"><h2>前回の続きがある</h2><p>${E(r.s.user?r.s.user.name:'ログインなし')}の自動セーブ<br><b>${E(G.saveText(r.s))}</b><br><span class="note">${when(r.at)} に保存</span></p><div class="go"><button class="big" id="c1">つづきから</button><button class="ln" id="c2">新しく始める</button><button class="ln" id="cx">戻る</button></div><p class="note">新しく始めると、この自動セーブは新しいゲームに置きかわる。セーブ1〜3は残る。</p></div>`;$('#c1').onclick=()=>{shut();play(r.s)};$('#c2').onclick=()=>{shut();fresh()};$('#cx').onclick=shut;$('#c1').focus()};

// ---- ホーム画面に追加 ----
let dp=null;const solo=()=>matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches||navigator.standalone===true;
G.canInstall=()=>!!$('link[rel=manifest]')&&!solo();
addEventListener('beforeinstallprompt',e=>{e.preventDefault();dp=e});
addEventListener('appinstalled',()=>{dp=null;$('#inst')?.remove();UI.toast('アイコンを追加した','次からは、アイコンを押すだけで始められる。')});
UI.install=async()=>{if(dp){const p=dp;dp=null;p.prompt();try{await p.userChoice}catch(e){}return}
 const u=navigator.userAgent,ios=/iPhone|iPad|iPod/.test(u)||/Macintosh/.test(u)&&navigator.maxTouchPoints>1,an=/Android/.test(u),inapp=/Line\/|Instagram|FBAN|FBAV|Twitter/i.test(u);
 const st=inapp?['このページのメニューから「ブラウザで開く」を選ぶ（iPhoneはSafari、AndroidはChrome）','開いたページで、もう一度「アイコンを追加」を押す']:ios?['画面の共有ボタン（四角から上向きの矢印）を押す','「ホーム画面に追加」を選ぶ','右上の「追加」を押す']:an?['ブラウザの右上のメニュー（︙）を押す','「ホーム画面に追加」または「アプリをインストール」を選ぶ','「インストール」を押す']:['ChromeかEdgeで、このページを開く','アドレス欄の右はしにある、インストールのアイコンを押す','「インストール」を押す'];
 ov.onclick=null;ov.hidden=false;ov.innerHTML=`<div class="bx"><h2>アイコンを追加する</h2><div class="ins"><img src="i/192.png" alt="" width="76" height="76"><ol>${st.map(t=>`<li>${t}</li>`).join('')}</ol></div>${ios?`<p class="note">iPhoneやiPadでは、ブラウザとアイコンのアプリで保存場所が別になる。${G.load()?'いまの続きを使うには、先に「セーブデータ」の「移す」で文字をコピーして、アイコンから開いたあとに貼りつける。':'追加したら、次からはアイコンから遊ぶ。'}</p>`:''}<div class="go"><button class="big" id="cx">分かった</button></div></div>`;$('#cx').onclick=shut;$('#cx').focus()};
if($('link[rel=manifest]')&&'serviceWorker'in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
}
