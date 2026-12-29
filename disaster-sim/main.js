import { Engine, S, K, clamp, lerp, PI } from './engine.js';
import { SC, GROUPS, VARS } from './scenarios.js';
import { Sound } from './audio.js';
import { CH } from './choices.js';
import { CLIPS, clipProps, clipRun, clipView } from './clips.js';
const $ = i => document.getElementById(i), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const FLASH = ['bolt', 'hail', 'typhoon', 'tornado', 'river', 'inland', 'metro', 'lpgm', 'quake'];
$('list').innerHTML = GROUPS.map(([g, ids]) => `<h2>${g}</h2><div class="g">${ids.map(i => `<button class="c" data-i="${i}" style="background-image:url(h/${i}.webp)"><span><em data-b="${i}" hidden></em><b>${SC[i].name}</b><small>${SC[i].sub}</small></span></button>`).join('')}</div>`).join('');
let E, id = null, t = 0, wall = 0, playing = false, speed = 1, auto = true, busy = 0, last = 0, pi = -1, slow = 0, view = { yaw: 0, pitch: 0, fov: 80 }, zoom = 1, high = false, lastUi = 0;
const snd = new Sound(), PLAY = 'M7 4l13 8-13 8z', PAUSE = 'M8 5v14M16 5v14', AGAIN = 'M4 12a8 8 0 108-8H7M10 1L7 4l3 3';
const yawOf = u => -(u - .5) * 2 * PI, pitOf = v => (.5 - v) * PI, wrap = a => a - 2 * PI * Math.floor((a + PI) / (2 * PI));
if (matchMedia('(prefers-reduced-motion:reduce)').matches) $('sq').setAttribute('aria-pressed', 'false');
function fail(m) { $('er').hidden = false; $('em').textContent = m; playing = false; }
const vset = i => Object.entries(VARS).find(([, g]) => g.v.some(x => x[0] == i));
async function open(i, keep) {
  const my = ++busy, pk = keep ? E?.k : null, pt0 = keep && t; id = i; const vs = vset(i); $('vr').hidden = !vs; if (vs) { $('vr').innerHTML = `<i>${vs[1].l}</i>` + vs[1].v.map(x => `<button data-v="${x[0]}" aria-pressed="${x[0] == i}">${x[1]}</button>`).join(''); $('vr').querySelector('[aria-pressed=true]').scrollIntoView({ block: 'nearest', inline: 'center' }); } const d = SC[i]; $('home').hidden = true; $('play').hidden = false; $('er').hidden = true; $('ld').hidden = false; $('ld').style.backgroundImage = `linear-gradient(rgba(0,0,0,.55),rgba(0,0,0,.55)),url(h/${i}.webp)`; $('lb').style.width = '4%'; $('lt').textContent = '実写の空間を読み込んでいます'; $('lw').hidden = !FLASH.includes(vs ? vs[0] : i); scrollTo(0, 0); playing = false; snd.stop();
  $('nm').textContent = d.name; document.title = d.name + '｜自然災害リアルシミュレーター';
  try {
    if (!E) { E = new Engine($('cv')); $('cv').addEventListener('webglcontextlost', e => { e.preventDefault(); fail('端末のメモリが足りず、描画が止まりました。ほかのアプリやタブを閉じて、もう一度開いてください。'); E = null; }); }
    E.resize(); await E.load(d, (g, n) => { if (my == busy) $('lb').style.width = n ? 5 + 80 * Math.min(1, g / n) + '%' : Math.min(85, 5 + g / 4e4) + '%', $('lt').textContent = `実写の空間を読み込んでいます ${(g / 1e6).toFixed(1)}MB`; });
    if (my != busy) return; E.k = pk ?? d.def; levels(); prep(); t = keep && vs[1].keep && mode == 'see' ? pt0 : 0; pi = -1; qstart(); auto = true; high = false; zoom = 1; $('vw').setAttribute('aria-pressed', 'false'); $('vw').hidden = !!d.interior || d.sky === false; aim(t, 1); play(true); $('ld').hidden = true; $('hint').textContent = 'ドラッグで見回す・ピンチで拡大'; $('hint').style.opacity = 1; clearTimeout(hT); hT = setTimeout(() => $('hint').style.opacity = 0, 4200); E.noShake = $('sq').getAttribute('aria-pressed') == 'false';
  } catch (e) { console.error(e); if (my == busy) fail(/webgl/i.test(e.message) ? 'この端末・ブラウザでは3D表示(WebGL2)が使えません。別のブラウザでお試しください。' : '読み込みに失敗しました。通信状況を確認して、もう一度お試しください。'); }
}
// 水没する時刻を先に調べ、その後は高い視点へ移す
function prep() { const d = SC[id]; E.tS = 1e9; E.hS = 0; if (!d.lift) return; for (let q = 0; q <= d.dur; q += .5) { E.reset(); E.puff.begin(); d.update(q, E, E.st, E.k); const y = E.waterY(0, 0); if (y > -.02 && E.tS > 1e8) E.tS = q; E.hS = Math.max(E.hS, y); } }
function levels() { const d = SC[id]; $('lv').innerHTML = d.levels.map((l, i) => `<button data-k="${i}" aria-pressed="${i == E.k}">${l}</button>`).join(''); $('lv').setAttribute('aria-label', d.lvName); marks(); }
const phases = () => SC[id].phasesBy ? SC[id].phasesBy[E.k] : SC[id].phases;
function marks() { $('tm').innerHTML = phases().slice(1).map(p => `<i style="left:${p[0] / SC[id].dur * 100}%"></i>`).join(''); pi = -1; }
function home() { busy++; id = null; qclear(); badges(); playing = false; snd.stop(); $('play').hidden = true; $('home').hidden = false; document.title = '自然災害リアルシミュレーター'; document.body.classList.remove('clean'); $('cl').setAttribute('aria-pressed', 'true'); E?.clear(); }
function play(p) { playing = p; $('pl').setAttribute('aria-label', p ? '一時停止' : '再生'); $('pi').setAttribute('d', p ? PAUSE : t >= SC[id]?.dur ? AGAIN : PLAY); }
function aim(tt, a) { const c = SC[id].cams; const f = j => { let q = K(tt, c.map(x => [x[0], x[j]])); return q; }; const ty = yawOf(f(1)), tp = pitOf(f(2)); let fv = f(3); const asp = E.cam.aspect; if (asp < 1) fv = Math.min(88, fv * 1.04); else fv = Math.max(24, fv * lerp(1, .8, clamp(asp - 1))); view.yaw += wrap(ty - view.yaw) * a; view.pitch += (tp - view.pitch) * a; view.fov0 = fv; }
const pad = n => String(n).padStart(2, '0');
function clock() { if (qz?.alt) return SC[qz.alt].name; const d = SC[id], m = K(t, d.clock); if (d.cu == '秒') return `発生から ${Math.floor(m)}秒`; if (d.clock.at(-1)[1] >= 120) return `${Math.floor(m / 60)}時間${pad(Math.floor(m % 60))}分`; return `経過 ${Math.floor(m)}分${pad(Math.floor(m * 60 % 60))}秒`; }
function person(d, snow) { const y = clamp(d / 1.7) * 100; return `<div id="pp"><svg viewBox="0 0 50 112" role="img" aria-label="身長170cmの人との比較"><defs><clipPath id="pc"><circle cx="25" cy="13" r="8"/><path d="M15 25h20l5 32-5 1-4-19v69h-6V72h-1v36h-6V39l-4 19-5-1z"/></clipPath></defs><g clip-path="url(#pc)"><rect width="50" height="112" fill="rgba(255,255,255,.9)"/><rect y="${108 - y * 1.03}" width="50" height="112" fill="${snow ? '#7fb2dd' : '#a8743a'}"/></g><path d="M0 ${108 - y * 1.03}h50" stroke="${snow ? '#cfe6fb' : '#f0b46c'}" stroke-width="2"/></svg></div>`; }
function ui() {
  const d = SC[id], P = phases(); let i = 0; while (i + 1 < P.length && t >= P[i + 1][0]) i++; if (i != pi) { pi = i; $('ph').textContent = P[i][1]; $('ds').textContent = P[i][2]; $('at').textContent = P[i][3]; } $('ck').textContent = clock(); const f = t / d.dur * 100; $('tf').style.width = f + '%'; $('tk').style.left = f + '%'; $('sk').value = f * 10; $('sk').setAttribute('aria-valuetext', clock() + ' ' + P[i][1]);
  const g = d.gauges(t, E.k, E); $('ga').innerHTML = g.map(x => `<div class="gg"><i>${esc(x.l)}</i><b>${esc(x.v)}</b><u>${esc(x.u)}</u></div>`).join('') + (g[0].depth !== undefined ? person(g[0].depth || 0, g[0].snow) : ''); const w = d.warn?.(t); $('wn').hidden = !w; if (w) { $('wn').textContent = w; $('wn').style.background = w.includes('レベル5') ? '#0c000c' : w.includes('レベル4') ? '#8a1a8f' : '#d3251c'; }
}
const cur = () => SC[qz?.alt || id];
function draw(dt) {
  const d = cur(), c = qz?.clip; if (c) { E.clip = { ...c, s: clamp(t - c.to, 0, c.d) }; if (auto) { const [u, v, f] = clipView(c, E.clip.s), a = E.cam.aspect; view.yaw = yawOf(u); view.pitch = pitOf(v); view.fov0 = a < 1 ? Math.min(92, f * 1.06) : Math.max(24, f * lerp(1, .8, clamp(a - 1))); } } else { E.clip = null; if (auto) aim(t, 1 - Math.exp(-dt * 1.6)); } view.fov = clamp((view.fov0 || 80) / zoom, 24, 100); let L = 0; if (c); else if (qz?.force != null) L = qz.force ? Math.max(1.3, E.waterY(0, 0) + 1.4) : 0; else if (d.lift && t > E.tS + 2) L = S(E.tS + 2.2, E.tS + 6, t) * (E.hS + (d.up || 2.4)); if (high && !c) L = Math.max(L, 1.3); E.lift = L; E.frame(t, view, wall);
}
function loop(n) {
  requestAnimationFrame(loop); const dt = Math.min(.1, (n - last) / 1000); last = n; if (!id || !E?.sc || !$('ld').hidden || !$('er').hidden) return; wall += playing ? dt * speed : 0; if (playing) { t += dt * speed; if (t >= cur().dur) { t = cur().dur; play(false); } qtick(); }
  draw(dt); snd.set(cur().audio(t, E.k, E), t, playing, wall, E.under); if (n - lastUi > 120) { lastUi = n; ui(); }
  // 端末が重いときは解像度を下げる
  if (playing) { slow = slow * .96 + (dt > .045 ? 1 : 0) * .04; if (slow > .7 && E.q > .55) { E.q -= .15; slow = 0; E.resize(); } }
}
// ---- 選んで体験: 決められた時刻で映像を止め、行動を選ぶと、その結果の映像と理由を見せる ----
const MODE = 'dsim-mode', BEST = 'dsim-best', store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { } } };
let mode = store.get(MODE) == 'try' ? 'try' : 'see', qz = null, qT = 0, best = {}; try { best = JSON.parse(store.get(BEST)) || {}; } catch { }
const VD = [['危険な行動', 'bad'], ['まだ不十分', 'mid'], ['正しい行動', 'good']], FX = { water: '水にのまれる', hit: '大けがのおそれ', smoke: '煙に巻かれる', dark: '動けなくなる', bury: '土砂に埋まる', snow: '雪で動けなくなる', shock: '感電' };
function badges() { for (const e of $('list').querySelectorAll('[data-b]')) { const ids = vset(e.dataset.b)?.[1].v.map(x => x[0]) || [e.dataset.b], n = ids.reduce((a, i) => a + (best[i] || 0), 0), m = ids.reduce((a, i) => a + CH[i].length, 0); e.hidden = mode != 'try'; e.textContent = n ? `${n}/${m}問 正解` : `${m}問`; } for (const b of $('md').children) b.setAttribute('aria-pressed', b.dataset.m == mode); $('mt').textContent = mode == 'try' ? '途中で映像が止まります。とる行動を選ぶと、その結果と理由が分かります。' : '始まりから被害の跡まで、映像と解説を通して見ます。'; }
function setMode(m) { mode = m; store.set(MODE, m); badges(); if (id && qz?.alt) return void open(id); if (id && E?.sc) { t = 0; auto = true; E.k = SC[id].def; levels(); prep(); qstart(); play(true); } }
function qclear() { clearTimeout(qT); qz = null; if (E) E.clip = null; $('fx').className = ''; $('qz').hidden = true; document.body.classList.remove('try', 'ask'); }
function qstart() { qclear(); $('mp').textContent = mode == 'try' ? '映像で見る' : '選んで体験'; if (mode != 'try' || !CH[id]) return; const Q = CH[id]; qz = { i: 0, st: 'run', first: [], force: null, ord: Q.map(q => { const o = q.a.map((_, i) => i); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; }) }; document.body.classList.add('try'); qnum(); if (CLIPS[id]) { E.clipRun = clipRun; qz.ready = clipProps(E, id).catch(e => { if (e) console.error(e); }); } }
const qnum = () => { $('qn').textContent = `質問 ${Math.min(qz.i + 1, CH[id].length)}/${CH[id].length}`; };
function qtick() { if (!qz) return; const q = CH[id][qz.i]; if (qz.st == 'run' && q && t >= q.t) { t = q.t; ask(); } else if (qz.st == 'res') { if (qz.fxT != null && t >= qz.fxT) { $('fx').className = CLS(CH[id][qz.i].a[qz.now]) + ' q'; qz.fxT = null; } if (t >= qz.end) { play(false); if (qz.clip) { qz.st = 'shown'; result(); } } } }
const panel = f => { $('qz').hidden = false; document.body.classList.add('ask'); $('qz').className = f; $('qz').scrollTop = 0; $('qh').focus({ preventScroll: true }); };
async function ask() { if (qz.alt && !await place(null)) return; qz.clip = null; const q = CH[id][qz.i]; clearTimeout(qT); qz.st = 'ask'; qz.force = null; t = q.t; auto = true; $('fx').className = ''; play(false); qnum(); $('qk').textContent = `質問 ${qz.i + 1} / ${CH[id].length}`; $('qh').textContent = q.q; $('qe').hidden = $('qr').hidden = true; $('qa').hidden = false; $('qa').innerHTML = qz.ord[qz.i].map((j, n) => `<button type="button" data-j="${j}"><i>${n + 1}</i>${q.a[j][0]}</button>`).join(''); $('qb').innerHTML = ''; panel('ask'); }
const CLS = q => q[1] == 2 ? 'safe' : q[1] ? '' : q[3] || 'dark';
// 別の場所の映像へ移る / 元の災害へ戻る
async function place(n) { const my = qz, k = E.k; $('ld').hidden = false; $('ld').style.backgroundImage = `linear-gradient(rgba(0,0,0,.7),rgba(0,0,0,.7)),url(h/${id}.webp)`; $('lt').textContent = n ? '移動しています' : '元の場所へ戻ります'; $('lb').style.width = '40%'; try { E.clip = null; if (n) qz.alt = n; await E.load(SC[n || id], () => { }); if (qz != my) return false; E.k = k; if (!n) { qz.alt = null; prep(); await clipProps(E, id); } else if (SC[n].props) await clipProps(E, n); } catch (e) { console.error(e); if (qz == my) fail('読み込みに失敗しました。通信状況を確認して、もう一度お試しください。'); return false; } $('ld').hidden = true; return qz == my; }
async function pick(j) {
  const q = CH[id][qz.i], a = q.a[j], my = qz, c = CLIPS[id]?.[qz.i]?.[j]; qz.first[qz.i] ??= j; qz.now = j; qz.st = 'load'; $('qz').hidden = true; if (c) { await my.ready; if (qz != my) return; } if (c?.sc && qz.alt != c.sc && !await place(c.sc)) return; if (qz != my) return;
  qz.st = 'res'; qz.clip = c || null; t = c ? c.to : q.to; qz.end = c ? Math.min(c.to + c.d, cur().dur) : Math.min(q.to + 7, SC[id].dur); qz.fxT = c ? c.to + (a[1] == 0 ? c.hit - .06 : c.d - .3) : null; qz.force = c ? null : a[1] == 2 ? q.lf ?? 0 : a[1] == 0 && a[3] == 'water' && SC[id].lift ? 0 : null; auto = true; if (!c) aim(t, 1); document.body.classList.add('ask'); void $('fx').offsetWidth; $('fx').className = qz.fxT != null ? '' : CLS(a) + (c ? ' q' : ''); play(true); clearTimeout(qT); if (!c) qT = setTimeout(() => { if (qz == my && qz.st == 'res') result(); }, matchMedia('(prefers-reduced-motion:reduce)').matches ? 900 : 2800); }
function result() { const q = CH[id][qz.i], a = q.a[qz.now], v = VD[a[1]], last = qz.i + 1 >= CH[id].length; $('qk').textContent = `あなたの行動: ${a[0]}`; $('qh').textContent = v[0]; $('qa').hidden = $('qr').hidden = true; $('qe').hidden = false; $('qe').innerHTML = (a[1] == 2 ? `<b>${q.at}で無事</b>` : a[1] == 0 ? `<b>${a[3] == 'bury' && id == 'q_park' ? '下敷きになる' : FX[a[3]] || '命の危険'}</b>` : '') + a[2]; $('qb').innerHTML = (a[1] < 2 ? '<button type="button" data-q="again">選び直す</button>' : '') + `<button type="button" data-q="next" class="p">${last ? '結果を見る' : '続きを見る'}</button>`; panel(v[1]); }
async function next() { if (qz.alt && !await place(null)) return; qz.clip = null; const q = CH[id][qz.i]; clearTimeout(qT); $('fx').className = ''; qz.force = null; qz.i++; if (qz.i >= CH[id].length) return summary(); $('qz').hidden = true; document.body.classList.remove('ask'); qz.st = 'run'; t = q.t + .01; auto = true; aim(t, 1); qnum(); play(true); }
function summary() { const Q = CH[id], n = Q.filter((q, i) => q.a[qz.first[i]][1] == 2).length, bad = Q.some((q, i) => q.a[qz.first[i]][1] == 0); qz.st = 'end'; play(false); if (n > (best[id] || 0)) { best[id] = n; store.set(BEST, JSON.stringify(best)); } $('qk').textContent = `${SC[id].name}の結果 (最初の選択で採点)`; $('qh').textContent = `${Q.length}問中 ${n}問 正解`; $('qa').hidden = true; $('qe').hidden = false; $('qe').textContent = n == Q.length ? 'すべて命を守る行動でした。家族や同僚とも話しておくと、いざという時に迷いません。' : bad ? '命に関わる選択がありました。正しい行動を確かめて、もう一度試してください。' : '大きな危険は避けられました。より安全な行動も確かめてください。'; $('qr').hidden = false; $('qr').innerHTML = Q.map((q, i) => { const a = q.a[qz.first[i]], g = q.a.find(x => x[1] == 2); return `<li class="${VD[a[1]][1]}"><b>${a[1] == 2 ? '正解' : a[1] ? '不十分' : '危険'}</b><span>${a[0]}${a[1] == 2 ? '' : `<small>正しい行動: ${g[0]}</small>`}</span></li>`; }).join(''); $('qb').innerHTML = '<button type="button" data-q="home">ほかの災害を選ぶ</button><button type="button" data-q="see">映像と解説で見る</button><button type="button" data-q="redo" class="p">もう一度挑戦する</button>'; panel(n == Q.length ? 'good' : bad ? 'bad' : 'mid'); }
$('qa').onclick = e => { const b = e.target.closest('[data-j]'); if (b && qz?.st == 'ask') { snd.start(); pick(+b.dataset.j); } };
$('qb').onclick = e => { const q = e.target.closest('[data-q]')?.dataset.q; if (!q) return; if (q == 'next') next(); else if (q == 'again') ask(); else if (q == 'home') back(); else if (q == 'see') setMode('see'); else if (q == 'redo') setMode('try'); };
$('qs').onclick = () => { const q = qz && CH[id][qz.i]; if (q && qz.st == 'run') { t = q.t; auto = true; aim(t, 1); ask(); } };
$('md').onclick = e => { const b = e.target.closest('[data-m]'); if (b) setMode(b.dataset.m); }; $('mp').onclick = () => setMode(mode == 'try' ? 'see' : 'try'); badges();
requestAnimationFrame(loop);
// オープニング: 起動したときに一度だけ。災害を直接開くリンクでは出さない
const op = { show() { $('op').hidden = false; $('op').classList.remove('out'); $('os').hidden = false; $('ov').hidden = true; $('oa').focus({ preventScroll: true }); }, play() { const v = $('ov'); $('op').hidden = false; $('op').classList.remove('out'); $('os').hidden = true; v.hidden = false; if (!v.src) v.src = 'opening.mp4'; v.currentTime = 0; v.play().catch(e => { console.warn(e); op.end(); }); }, end() { $('ov').pause(); $('op').classList.add('out'); setTimeout(() => { if ($('op').classList.contains('out')) $('op').hidden = true; }, 520); } };
$('oa').onclick = $('re').onclick = () => { snd.start(); op.play(); }; $('ox').onclick = op.end; $('ov').onended = $('ov').onerror = op.end;
const go = () => { const h = location.hash.slice(1); if (SC[h] && !SC[h].hidden) { if (h != id) open(h); } else if (id) home(); };
addEventListener('hashchange', go);
$('list').onclick = e => { const b = e.target.closest('[data-i]'); if (b) { snd.start(); location.hash = b.dataset.i; if (id != b.dataset.i) open(b.dataset.i); } };
const back = () => { try { history.replaceState(null, '', '#'); } catch { location.hash = ''; } home(); }; $('bk').onclick = $('eb').onclick = back;
$('vr').onclick = e => { const b = e.target.closest('[data-v]'); if (!b || b.dataset.v == id) return; const v = b.dataset.v; try { history.replaceState(null, '', '#' + v); } catch { } open(v, 1); };
$('pl').onclick = () => { snd.start(); if (qz && qz.st != 'run') return; if (t >= SC[id].dur) { t = 0; auto = true; } play(!playing); };
$('lv').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; E.k = +b.dataset.k; for (const x of $('lv').children) x.setAttribute('aria-pressed', x == b); prep(); marks(); if (t >= SC[id].dur) { t = 0; } play(true); };
$('sp').onclick = e => { let b = e.target.closest('[data-s]'); if (!b) return; if (innerWidth <= 560) b = b.nextElementSibling || $('sp').firstElementChild; speed = +b.dataset.s; for (const x of $('sp').children) x.setAttribute('aria-pressed', x == b); };
$('sk').oninput = e => { t = e.target.value / 1000 * SC[id].dur; play(playing); ui(); };
let hT; const say = m => { $('hint').textContent = m; $('hint').style.opacity = 1; clearTimeout(hT); hT = setTimeout(() => $('hint').style.opacity = 0, 1800); };
const tog = (el, f) => $(el).onclick = () => { const v = $(el).getAttribute('aria-pressed') != 'true'; $(el).setAttribute('aria-pressed', v); f(v); };
tog('vw', v => { high = v; say(v ? '高さ約3mから見る' : '地上の視点'); }); tog('sq', v => { E.noShake = !v; say(v ? '揺れの演出: 入' : '揺れの演出: 切'); }); tog('so', v => { snd.on = v; snd.start(); say(v ? '音: 入' : '音: 切'); }); tog('cl', v => { document.body.classList.toggle('clean', !v); say(v ? '説明を表示' : '映像だけを表示'); });
const pt = new Map(); let pd = 0; const cv = $('cv');
cv.onpointerdown = e => { snd.start(); cv.setPointerCapture(e.pointerId); pt.set(e.pointerId, [e.clientX, e.clientY]); pd = 0; };
cv.onpointermove = e => { const p = pt.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pt.set(e.pointerId, [e.clientX, e.clientY]); if (pt.size == 1) { const s = view.fov * PI / 180 / cv.clientHeight; if (Math.abs(dx) + Math.abs(dy) > 0) auto = false; view.yaw += dx * s; view.pitch = clamp(view.pitch + dy * s, -1.45, 1.45); } else if (pt.size == 2) { const [a, b] = [...pt.values()], q = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pd) zoom = clamp(zoom * q / pd, .85, 3); pd = q; } };
cv.onpointerup = cv.onpointercancel = e => { pt.delete(e.pointerId); pd = 0; }; cv.ondblclick = () => { auto = true; zoom = 1; };
cv.addEventListener('wheel', e => { e.preventDefault(); zoom = clamp(zoom * Math.exp(-e.deltaY * .0012), .85, 3); }, { passive: false });
addEventListener('resize', () => { if (E && id) E.resize(); });
addEventListener('visibilitychange', () => { if (document.hidden) { snd.stop(); if (id && playing) play(false); } });
addEventListener('keydown', e => { if (e.key == 'Escape' && !$('op').hidden) return op.end(); if (!id || e.target.matches('button')) return; if (e.key == ' ') { e.preventDefault(); $('pl').click(); } else if (e.key == 'Escape') back(); else if (qz && /^[123]$/.test(e.key) && !$('qa').hidden) $('qa').children[e.key - 1]?.click(); else if (!e.target.matches('input') && /^Arrow/.test(e.key)) { auto = false; if (e.key == 'ArrowLeft') view.yaw += .08; if (e.key == 'ArrowRight') view.yaw -= .08; if (e.key == 'ArrowUp') view.pitch += .05; if (e.key == 'ArrowDown') view.pitch -= .05; } });
go(); if (!id && !SC[location.hash.slice(1)] && !window.__still) op.show();
// 全画面
const full = () => { try { document.fullscreenElement ? document.exitFullscreen() : $('play').requestFullscreen(); } catch { } };
$('fs').onclick = full; $('fs').hidden = !document.fullscreenEnabled; addEventListener('keydown', e => { if (id && e.key.toLowerCase() == 'f' && !e.ctrlKey && !e.metaKey) full(); });
document.addEventListener('fullscreenchange', () => { if (E && id) E.resize(); });
// オフライン対応
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(e => console.warn(e)); else $('ofb').hidden = true;
const saved = () => { $('ofb').hidden = true; $('ofs').textContent = '保存済みです。通信がなくても、すべての災害を体験できます。'; };
(async () => { try { const { files, cache } = await (await fetch('files.json')).json(); const c = await caches.open(cache), n = (await c.keys()).length; if (n >= files.length) saved(); } catch { } })();
$('ofb').onclick = async () => {
  const b = $('ofb'); b.disabled = true;
  try { const { files, cache } = await (await fetch('files.json')).json(), c = await caches.open(cache); let n = 0; const q = files.slice(), one = async () => { while (q.length) { const f = q.shift(); if (!await c.match(f)) { const r = await fetch(f, { cache: 'reload' }); if (!r.ok) throw new Error(f); await c.put(f, r); } $('ofs').textContent = `保存中 ${Math.round(++n / files.length * 100)}%`; } }; await Promise.all([one(), one(), one(), one()]); try { await navigator.storage?.persist?.(); } catch { } saved(); }
  catch (e) { console.warn(e); b.disabled = false; $('ofs').textContent = '保存できませんでした。通信と空き容量を確認して、もう一度押してください。'; }
};
