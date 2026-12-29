// 15の災害シナリオ。update(t,E,st,k) は時刻tだけで状態が決まるので、時間を自由に巻き戻せる
import { COMMON, THREE, H, S, K, PI, lerp, clamp, at, dir, emit, pole, wires } from './engine.js';
import { lpgm } from './lpgm.js';
import { bolt } from './bolt.js';
import { CLIPSC } from './clips.js';
const V3 = THREE.Vector3, G = -1.65;
const mesh = async (E, n, s = 1) => { const o = await E.model(n), m = new THREE.Mesh(o.g, o.m); m.scale.setScalar(s); m.sh = Math.min(1.5, Math.max(o.dim[0], o.dim[2]) * s * .42); m.dim = o.dim.map(d => d * s); E.sc.add(m); return m; };
const box = (E, c, n, dims, f, o = {}) => E.inst(new THREE.BoxGeometry(...dims), E.std({ color: c, ...o }), n, f);
const surf = (E, u, v) => dir(u, v).multiplyScalar(E.p.dist(u, v));
const depthTxt = d => d < .005 ? '0' : d < 1 ? Math.round(d * 100) : d.toFixed(1); const depthU = d => d < 1 ? 'cm' : 'm';
const gd = d => ({ l: '浸水の深さ', v: depthTxt(d), u: depthU(d), depth: d });

// 一帯に漂う瓦礫 (水面に乗って流れる)
async function floats(E, spec) {
  const L = []; let i = 0;
  for (const [n, c, s] of spec) for (let j = 0; j < c; j++, i++) { const m = await mesh(E, n, s * (.85 + .3 * H(i, 4))); m.i = i; L.push(m); }
  return (t, t0, vel, opt = {}) => { const bd = E.w.uBd.value, w = opt.w || 22; for (const m of L) { const i = m.i, lag = H(i, 1) * (opt.spread || 26), s = (opt.s0 ?? -60) + vel * (t - t0 - lag) * (.75 + .4 * H(i, 2)), l = (H(i, 3) - .5) * 2 * w + Math.sin(t * .3 + i) * 1.2; let x = bd.x * s - bd.y * l, z = bd.y * s + bd.x * l; const r = Math.hypot(x, z); if (r < 2.6) { const q = 2.6 / Math.max(r, .1); x *= q; z *= q; } const y = E.surfY(x, z), dep = y - E.p.ground, h = m.dim[1]; m.visible = dep > h * .45 && t > t0 + lag * .5; m.position.set(x, Math.max(E.p.ground + h * .5, y + h * (.03 + .06 * Math.sin(t * 1.3 + i))), z); m.rotation.set(Math.sin(t * .9 + i) * .16, i * 2.1 + t * .16 * (H(i, 5) - .5) * 2, Math.cos(t * 1.1 + i * 2) * .16); } };
}
// 形と質感のある瓦礫
const boardG = (l, h, w) => { const g = new THREE.BoxGeometry(l, h, w), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * l * .5, u.getY(i) * .066 + .4); return g; };
const waveG = (w, l, a, n, sx = 1) => { const g = new THREE.PlaneGeometry(w, l, n * 6, 1).rotateX(-PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Math.sin((p.getX(i) / w + .5) * n * 2 * PI) * a); g.computeVertexNormals(); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * sx, u.getY(i) * sx); return g; };
const wood = (E, n, l, h, w, f) => { const m = E.inst(boardG(l, h, w), E.std({ map: E.T.plank, color: 0xffffff, roughness: 1, envMapIntensity: .8 }), n, f), cs = [0x9c948a, 0x877b6e, 0x6a625b, 0xa89a88, 0x5a5450, 0x8d7f70], c = new THREE.Color(); for (let i = 0; i < n; i++) m.setColorAt(i, c.set(cs[i % 6])); return m; };
const sheets = (E, n, f) => E.inst(waveG(.9, 1.8, .018, 9), E.std({ map: E.T.iron, metalness: .35, roughness: .55, side: THREE.DoubleSide, envMapIntensity: .5 }), n, f);
const chunks = async (E, n, f) => { const o = await E.model('rock_07'); return E.inst(o.g, E.std({ map: E.T.conc, color: 0x8d8880, normalMap: o.m.normalMap, roughness: 1 }), n, f); };
const planks = (E, n, c = 0x7a6248) => { const st = { t: 0 }; st.m = wood(E, n, 1, .045, .15, (i, t, o) => st.f ? st.f(i, t, o) : false); return st; };
const drift = (E, t0, vel, w, spread, s0 = -60) => (i, t, o) => { const bd = E.w.uBd.value, lag = H(i, 11) * spread, s = s0 + vel * (t - t0 - lag) * (.8 + .4 * H(i, 12)), l = (H(i, 13) - .5) * 2 * w; const x = bd.x * s - bd.y * l, z = bd.y * s + bd.x * l; if (t < t0 + lag * .4 || Math.hypot(x, z) < 1.2) return false; const y = E.surfY(x, z); if (y - E.p.ground < .1) return false; const k = .5 + H(i, 14) * 2.4; o.position.set(x, y + .02 + Math.sin(t * 2 + i) * .02, z); o.rotation.set(Math.sin(t * 1.4 + i) * .1, H(i, 15) * 6 + t * (H(i, 16) - .5) * .5, Math.cos(t * 1.2 + i) * .1); o.scale.set(k, 1, .6 + H(i, 17) * 2.2); };

// 斜面を駆け下り、観測者を呑み込む煙の流れ (火砕流・雪煙・土煙)
function surge(E, t, o) {
  const { t0, dur, u, v0, v1 = .53, wid = .05, col, rate = 30, life = 12, size = .16, rise = .02, reach = 1, a = .95, em = 0 } = o; const P = E.puff; if (t < t0) return;
  const pts = o.pts || (o.pts = [0, .25, .5, .75, 1].map(q => surf(E, u, lerp(v0, v1, q))).concat([at(u, 9, G), at(u + .5, 14, G), at(u + .5, 60, G)]));
  const pos = q => { const x = clamp(q) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(x)); return pts[i].clone().lerp(pts[i + 1], x - i); };
  const D = pts[0].length();
  emit(t, t0, t0 + dur, rate, life, (i, age, f) => { const tb = (i / rate) / dur, q = Math.pow(tb, 1.25) * reach; const c = pos(q - H(i, 1) * .16 * q); const r = Math.max(c.length(), 6), lat = (H(i, 2) + H(i, 12) - 1) * 1.35 * wid * 2 * PI * r * (1 + q * 1.2); const tx = -Math.cos((u - .5) * 2 * PI), tz = -Math.sin((u - .5) * 2 * PI); const dq = pos(Math.min(1, q + .02 * S(0, 3, age))); const sz = size * r * (.35 + .9 * Math.sqrt(f + .05)) * (.7 + .7 * H(i, 3)); const g = o.shade ? o.shade(i) : 1;
    P.add(dq.x + tx * lat, Math.max(dq.y + sz * .25 + rise * D * age * (.4 + H(i, 4)) * .35, G + sz * .2), dq.z + tz * lat, sz, H(i, 5) * 6 + age * .15 * (H(i, 6) - .5), i % 4, col[0] * g, col[1] * g, col[2] * g, a * S(0, .06, f) * (1 - S(.6, 1, f)), em * (1 - f) * H(i, 7)); });
}
const flash = (t, a, k) => { let f = 0; for (const x of a) { const d = t - x; if (d > 0 && d < .7) f = Math.max(f, (d < .08 ? 1 : d < .16 ? .15 : d < .26 ? .8 : Math.exp(-(d - .26) * 9) * .8)); } return f * k; };

const P2 = (E, p, z, i, a, al) => E.puff.add(p.x, p.y, p.z, z, H(i, 5) * 6 + a * .05, i % 4, .38, .355, .32, al);
// 同じ災害を、違う場所・違う視点で見る
export const VARS = { quake: { l: '場所', v: [['quake', '住宅街'], ['q_metro', '地下鉄のホーム'], ['q_park', '地下駐車場'], ['q_hall', '劇場']] }, car: { l: '視点', keep: 1, v: [['car', '車内から'], ['car_out', '車外から']] } };
export const GROUPS = [['地震・津波・火山', ['quake', 'tsunami', 'volcano']], ['長周期地震動(高い建物)', ['lpgm']], ['水害', ['river', 'inland', 'metro', 'car']], ['風・雷・雹・雪', ['tornado', 'typhoon', 'bolt', 'hail', 'snow', 'avalanche']], ['土砂災害', ['shallow', 'deep', 'debris']]];

export const SC = {
  lpgm, bolt, ...CLIPSC,
  quake: {
    soft: .05, name: '地震', sub: '住宅街・地下鉄・駐車場・劇場', pano: 'quake', dur: 84, lvName: '震度', levels: ['5強', '6強', '7'], def: 2, sun: [.4, .25], sunI: .35, clock: [[0, 0], [84, 84]], cu: '秒',
    cams: [[0, .47, .5, 78], [9, .45, .49, 80], [15, .36, .49, 78], [27, .40, .48, 80], [36, .62, .48, 80], [52, .62, .47, 78], [70, .5, .48, 82], [84, .42, .48, 82]],
    phases: [[0, '平常時', 'ふだんの住宅街。塀や電柱、家の壁のすぐ横に立っている。', '塀・電柱・自動販売機から離れて歩く習慣をつける。', 0],
    [4, '初期微動', '小刻みな揺れ(P波)が届いた。大きな揺れ(S波)まで数秒しかない。', 'かばんや腕で頭を守り、塀や建物から離れる。', 3],
    [9, '主要動', '立っていられない揺れ。ブロック塀が道路側へ倒れ、瓦やガラスが降ってくる。', '広い場所で姿勢を低くする。無理に走らない。', 5],
    [24, '建物の倒壊', '耐震性の低い木造家屋は1階から押しつぶされる。電柱も傾き、電線が垂れる。', '傾いた建物・垂れた電線には近づかない。', 5],
    [46, '揺れが収まる', '土ぼこりで視界が悪い。道路は亀裂と瓦礫でふさがれる。', '落下物に注意して広い場所へ。周囲の人に声をかける。', 4],
    [60, '火災の発生', '倒壊した家から出火。断水と道路の寸断で消火が遅れる。余震も続く。', '火災の風上側へ早めに避難。避難前に自宅のブレーカーを落とす。', 5]],
    async build(E) {
      const st = {}, P = [at(.335, 11.5, G), at(.455, 26, G), at(.488, 48, G), at(.12, 13, G)]; st.p = P.map((p, i) => { const g = pole(E, 9); g.position.copy(p); g.rotation.y = -.5 + i * .05; E.sc.add(g); return g; }); st.w = wires(E, [st.p[3], st.p[0], st.p[1], st.p[2]]);
      const A = at(.205, 6.2, G), B = at(.30, 7.2, G), n = 13, row = 6, d = B.clone().sub(A).divideScalar(n), yaw = Math.atan2(-d.z, d.x), out = new V3(-d.z, 0, d.x).normalize(); if (out.dot(A) > 0) out.negate();
      const tx = blockTex(); st.wall = E.inst(new THREE.BoxGeometry(.39, .19, .12), E.std({ map: tx, roughness: .95 }), n * row, (i, t, o) => { const c = i % n, r = i / n | 0, x = A.clone().addScaledVector(d, c + .5 + (r % 2 ? .25 : 0)); const k = E.k, tf = 13 + H(c >> 2, 6) * 6 + H(i, 7) * .25, go = k >= 1 || (c > 8), y0 = .1 + r * .2, f = go ? clamp((t - tf) / (.35 + r * .07)) : 0; const th = f * f * PI / 2 * .97, far = y0 * Math.sin(th) + S(.9, 1, f) * H(i, 8) * .7, y = Math.max(.07 + H(i, 3) * .1 * f, y0 * Math.cos(th)); o.position.set(x.x + out.x * far, G + y, x.z + out.z * far); const j = E.amp * .02 * (1 - f); o.position.x += Math.sin(t * 31 + r) * j; o.rotation.set(0, yaw + S(.8, 1, f) * (H(i, 9) - .5) * 1.4, 0); o.rotateX(-th * (out.dot(new V3(Math.sin(yaw), 0, Math.cos(yaw))) > 0 ? -1 : 1) + S(.9, 1, f) * (H(i, 10) - .5) * .4); o.scale.set(d.length() / .4, 1, 1); });
      st.tiles = E.inst(waveG(.28, .28, .022, 1, .16), E.std({ map: E.T.kawara, color: 0xd0d4dc, side: THREE.DoubleSide }), 320, (i, t, o) => { const u = i < 110 ? .245 + H(i, 1) * .11 : .56 + H(i, 1) * .24, t0 = 11 + H(i, 2) * 30; if (E.k == 0 && i % 3) return false; if (t < t0) return false; const r = Math.max(5, E.p.dist(u, .455) * (.72 + .2 * H(i, 3))), h0 = 5 + H(i, 4) * 3, ti = Math.sqrt(2 * h0 / 9.8), a = Math.min(t - t0, ti); const p = at(u, r - a * 1.1 - H(i, 5), G + Math.max(.03, h0 - 4.9 * a * a)); o.position.copy(p); a < ti ? o.rotation.set(t * 5 * H(i, 6), i, t * 7 * H(i, 7)) : o.rotation.set((H(i, 8) - .5) * .3, i, (H(i, 9) - .5) * .3); });
      const rf = (i, t, o) => { const g = i % 2, t0 = g ? 33 : 25; if (E.k < 1 || t < t0) return false; const u = g ? .635 + (H(i, 1) - .5) * (E.k == 2 ? .085 : .05) : .3 + (H(i, 1) - .5) * .07, r = E.p.dist(u, .5) * (.62 + .3 * H(i, 2)), f = S(0, 1.6, t - t0 - H(i, 3)); if (f <= 0) return false; o.position.copy(at(u, r + (1 - f) * 2, G + lerp(3, .1 + H(i, 4) * .7, f * f))); o.rotation.set((H(i, 5) - .5) * 1.4, i * 1.7, (H(i, 6) - .5) * 1.4); o.scale.set(.6 + H(i, 7) * 2, 1, 1); }; st.rub = wood(E, 210, .9, .07, .13, rf); (await chunks(E, 190, (i, t, o) => { if (rf(i + 300, t, o) === false) return false; o.position.y = G + .08 + (o.position.y - G) * .45; o.scale.setScalar(.7 + 2.6 * H(i, 9) ** 2); })).sh = .2;
      st.b0 = backing(E, .306, .042); st.b1 = backing(E, .635, .054);
      return st;
    },
    update(t, E, st, k) {
      const amp = [.45, .8, 1.25][k]; const env = S(4, 5, t) * .12 + S(8.5, 12, t) * (1 - S(36, 50, t)) + S(66, 67, t) * (1 - S(69, 73, t)) * .3; E.amp = env * amp; E.shake = env * amp * 1.5; const b = E.bg;
      b.uCrack.value = S(14, 40, t) * [.3, .75, 1][k]; b.uSway.value = env * 2;
      if (k >= 1) { const c = S(24, 26.5, t); b.uC.value[0].set(.306, .044, 6, 3000); b.uCp.value[0].set(c * c * (k == 2 ? 2.9 : 1.1), -c * .05 * k, c * .05, 0); }
      if (k >= 1) { const c = S(32, 35.5, t); b.uC.value[1].set(.635, k == 2 ? .05 : .03, 6, 3000); b.uCp.value[1].set(c * c * (k == 2 ? 3.3 : 1.5), -c * .045 * k, c * .06, S(57, 80, t) * .97); st.b1.up(c * c * (k == 2 ? 3.3 : 1.5), k == 2 ? 1 : .6); st.b0.up(S(24, 26.5, t) ** 2 * (k == 2 ? 2.9 : 1.1), 1); } else { st.b0.up(0); st.b1.up(0); }
      const P = E.puff, dust = (u, r, t0, n, s, l = 15) => emit(t, t0, t0 + 3.5, n / 3.5, l, (i, a, f) => { const x = u + (H(i, 1) - .5) * .11, q = at(x, r * (.75 + .5 * H(i, 2)) - Math.min(a, 6) * .7, G); const z = s * (.4 + Math.sqrt(f) * 1.7) * (.6 + .7 * H(i, 3)); P.add(q.x + a * .25, G + z * .3 + H(i, 4) * 3.4 * S(0, 5, a) * (1 + f), q.z, z, H(i, 5) * 6 + a * .05, i % 4, .30, .27, .235, .33 * S(0, .03, f) * (1 - f) ** 1.7); });
      dust(.25, 7, 14.4, 16, 1.6, 12); if (k >= 1) dust(.306, E.p.dist(.306, .5), 24.6, 60, 6); if (k >= 1) dust(.635, E.p.dist(.635, .5), 32.6, 80, 9);
      E.u.uFogD.value = S(26, 36, t) * .0042 * k * (1 - .7 * S(44, 64, t)); E.u.uFogC.value.set(.36, .325, .28);
      const tl = [.02, .1, 1.35][k], c = S(27, 29.4, t); st.p.forEach((p, i) => { const w = Math.sin(t * 6 + i) * E.amp * .035; p.rotation.z = w + (i == 0 ? c * c * -tl : i == 1 ? S(20, 40, t) * .09 * k : S(16, 40, t) * -.05 * k); p.rotation.x = w * .6; }); st.w.upd(S(27, 29, t) * (k == 2 ? 1 : .25 * k), E.amp + .05, t);
      if (k >= 1) { const u = .635, r = E.p.dist(u, .5) * 1.02, gr = S(58, 72, t); smokeFire(E, t, 58, u, r, gr, k == 2 ? 3.8 : 2.6); E.u.uGlowP.value.copy(at(u, r * .85, G + 2)); E.u.uGlowC.value.set(1.3, .5, .12).multiplyScalar(gr * (.8 + .2 * Math.sin(t * 13))); E.u.uTint.value.setScalar(1 - .18 * gr); }
    },
    gauges: (t, k, E) => [{ l: '現在の震度', v: E.amp < .02 ? '0' : E.amp < .12 ? '3' : E.amp < .3 ? '4' : E.amp < .42 ? '5弱' : E.amp < .6 ? '5強' : E.amp < .72 ? '6弱' : E.amp < 1.05 ? '6強' : '7', u: '' }, { l: '建物', v: t < 24 ? (t < 11 ? '無被害' : 'ひび・落下物') : ['ひび・落下物', '一部で倒壊', '倒壊多数'][k], u: '' }],
    audio: (t, k, E) => ({ rumble: Math.min(1, E.amp * 1.1), crack: E.amp > .3 ? E.amp : 0, wind: .05, fire: k ? S(58, 72, t) : 0 })
  },
  q_metro: quakeVar({
    name: '地震', sub: '地下鉄のホームで強い揺れに遭う', pano: 'qmetro', ground: -1.65, sun: [.3, .1], out: [40, 21, 17], em: .26, crack: .28, fog: .8,
    cams: [[0, .11, .48, 84], [10, .12, .45, 84], [15, .15, .39, 88], [24, .13, .41, 88], [34, .08, .47, 86], [46, .47, .46, 88], [60, .60, .50, 86], [72, .62, .44, 88], [84, .58, .50, 86]],
    phases: [[0, '平常時', '地下のホーム。地上の様子は分からず、出口は階段だけ。', 'ふだんから、別の出口と階段の位置を見ておく。', 0],
    [4, '初期微動', '小刻みな揺れ。レールや案内板が鳴り始める。', 'ホームの端から離れ、柱や壁のそばで姿勢を低くする。', 3],
    [9, '主要動', '立っていられない揺れ。天井の板が次々に外れて落ちてくる。', 'かばんで頭を守る。階段へ走らない。将棋倒しの危険がある。', 5],
    [21, '停電', '照明が消え、非常灯だけになる。土ぼこりで先が見えない。', 'その場で動かず、目が慣れるのを待つ。スマホのライトを使う。', 5],
    [46, '揺れが収まる', '床は落ちた天井材でふさがれている。余震でさらに落ちてくる。', '線路に下りない。係員の指示に従い、天井を見ながら移動する。', 4],
    [62, '地上へ', '一つの出口に人が集まると危険。', '混んでいない階段を選び、壁づたいにゆっくり上る。海の近くなら、地上に出たら高い所へ。', 4]],
    async build(E) { return { c: await ceiling(E, { y: 3.95, cell: 1.45, n: [22, 12], x0: -15.95, z0: -8.7, col: 0xcfc8bb, th: .035, split: 1, pile: .16, chips: 130, rods: 170, near: 2.1, da: .26, when: (x, z, i, k) => Math.abs(z) < 4.6 || Math.abs(x) < 4.6 ? (H(i, 41) < [.07, .24, .46][k] ? 11.5 + 24 * H(i, 42) ** 1.3 + (H(i, 43) < .06 ? 34 : 0) : 0) : 0 }) }; },
    upd(t, E, st, k) { if (k) for (const [u, s] of [[.03, 0], [.545, 5]]) emit(t, 15 + s, 24 + s, 5, 14, (i, a, f) => { const p = at(u + (H(i, 1) - .5) * .05, Math.max(5, 20 - a * 1.5), -.6 + H(i, 2) * 2.4); P2(E, p, 1.6 + 3.4 * Math.sqrt(f), i, a, .20 * S(0, .1, f) * (1 - f)); }); }
  }),
  q_park: quakeVar({
    name: '地震', sub: '地下駐車場で強い揺れに遭う', pano: 'qpark', ground: -1.65, sun: [.05, .2], out: [60, 31, 28], em: .24, crack: 1,
    cams: [[0, .33, .49, 80], [9, .34, .50, 72], [15, .355, .505, 52], [22, .37, .49, 66], [28, .44, .45, 84], [40, .47, .50, 84], [54, .74, .50, 78], [68, .46, .47, 84], [84, .40, .50, 84]],
    phases: [[0, '平常時', '頭上には何百トンものコンクリート。それを支えているのは柱だけ。', '出入口と階段の位置を確かめてから車を離れる。', 0],
    [4, '初期微動', '小刻みな揺れ。配管と車が鳴り始める。', '車から離れすぎず、柱・壁・配管の真下を避ける。', 3],
    [9, '主要動', '柱にX形のひびが入り、コンクリートがはがれて鉄筋が見える。', '姿勢を低くし、車の横で頭を守る。車の下には入らない。', 5],
    [22, '柱の破壊', '支えを失った天井が、大きな塊のまま落ちてくる。', 'ひびの入った柱と、たわんだ天井から離れる。', 5],
    [46, '揺れが収まる', '停電し、粉じんで息がしづらい。車の警報が鳴り続ける。', '口をハンカチで覆う。エンジンをかけない(ガソリン漏れと排ガスの危険)。', 4],
    [62, '避難', '余震で崩落が広がるおそれがある。', '車を置いて、徒歩で階段から地上へ。エレベーターは使わない。', 5]],
    async build(E) { const st = { c: await ceiling(E, { y: 2.82, cell: 1.7, n: [9, 6], x0: -9.2, z0: -11.2, slab: 1, col: 0xa39f94, th: .24, split: 1, pile: .5, chips: 260, rods: 220, near: 3.2, da: .34, when: (x, z, i, k) => { const c = at(.43, 8), d = Math.hypot((x - c.x) * .8, z - c.z); return k == 0 ? 0 : d < (k == 2 ? 4.1 : 1.7) + (H(i, 41) - .5) * 1.5 ? 23 + d * .55 + H(i, 42) * 1.6 + (d > 3.2 ? 30 * H(i, 43) : 0) : 0; } }) }; st.a = [[.2045, .515], [.4085, .518]].map(p => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xff8a1a, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); s.position.copy(dir(...p).multiplyScalar(E.p.dist(...p) * .88)); s.scale.setScalar(.8); E.sc.add(s); return s; }); return st; },
    upd(t, E, st, k) { const q = S(11, 24, t) * [.35, .75, 1][k], b = E.bg; [[.3525, .5335, .0175, .072], [.7585, .528, .0135, .062], [.1605, .519, .0118, .042]].forEach((c, i) => { b.uSp.value[i].set(c[0], c[1], c[2], q * [1, .8, .62][i]); b.uSpV.value[i] = c[3]; }); const bl = t > 13 && Math.sin(t * 9) > 0 ? 1 : 0; st.a.forEach(s => { s.visible = !!bl; }); if (bl && E.off) { E.u.uGlowP.value.copy(st.a[0].position); E.u.uGlowC.value.set(.10, .045, .008); }
      if (k) emit(t, 12, 34, 7, 5, (i, a, f) => { const c = i % 2 ? [.3525, 6.0] : [.7585, 7.4], p = at(c[0] + (H(i, 1) - .5) * .03, c[1] - .5, -.9 + H(i, 2) * 1.6 - a * .15); P2(E, p, .5 + 1.5 * f, i, a, .30 * S(0, .06, f) * (1 - f)); }); }
  }),
  q_hall: quakeVar({
    name: '地震', sub: '劇場の客席で強い揺れに遭う', pano: 'qhall', ground: -2.0, sun: [.5, .1], out: [44, 24, 21], em: .27, crack: 0,
    cams: [[0, .50, .46, 86], [8, .38, .45, 86], [13, .19, .36, 88], [20, .06, .34, 88], [32, .03, .42, 88], [46, .07, .50, 86], [62, -.10, .40, 88], [84, .04, .46, 88]],
    phases: [[0, '平常時', '高い天井は、細い金具でつり下げられた「つり天井」であることが多い。', '席に着いたら、非常口を2か所確かめる。', 0],
    [4, '初期微動', '照明が揺れ、天井がきしみ始める。', '座席の間に身を伏せ、かばんや上着で頭を守る。', 3],
    [9, '主要動', 'つり天井の金具が外れ、重い天井板が高さ十数メートルから落ちてくる。', '出口へ走らない。座席の間で頭と首を守り続ける。', 5],
    [24, '停電', '客席は暗闇になる。落下は揺れが続くかぎり止まらない。', '揺れが収まるまで姿勢を低く保つ。', 5],
    [46, '揺れが収まる', '座席と通路は天井材で埋まっている。残った天井も落ちるおそれがある。', '係員の案内を待ち、落ちた天井の穴の真下を避けて動く。', 4],
    [62, '避難', '一つの出口に殺到すると転倒事故につながる。', '近い非常口へ、押さずに歩いて避難する。', 4]],
    async build(E) { return { c: await ceiling(E, { y: 12.0, cell: 2.1, n: [17, 16], x0: -17.85, z0: -4.2, col: 0xb9a78f, th: .06, split: 2, pile: .35, chips: 260, rods: 200, near: 3.4, dust: [.46, .40, .34], da: .26, when: (x, z, i, k) => { const c = Math.hypot((x - 1) * .75, (z - 13) * .7); return c < [1.6, 5, 9.5][k] + (H(i, 41) - .5) * 4 ? 12.5 + c * 1.5 + H(i, 42) * 7 + (H(i, 43) < .07 ? 30 : 0) : 0; } }) }; }
  }),
  tsunami: {
    name: '津波', sub: '港の岸壁に津波が押し寄せる', pano: 'port', dur: 92, lvName: '津波の高さ', levels: ['50cm', '2m', '8m'], def: 1, sun: [.1, .2], sunI: .9, clock: [[0, 0], [20, 28], [92, 48]], cu: '分', lift: 1,
    cams: [[0, .12, .49, 80], [16, .06, .505, 74], [30, .05, .51, 78], [40, .2, .52, 82], [56, .42, .53, 84], [74, .5, .53, 84], [92, .3, .53, 84]],
    phases: [[0, '地震の直後', '強い揺れの後、大津波警報が出た。海はまだ静かに見える。', '海を見に行かず、すぐに高台か津波避難ビルの上階へ。', 5],
    [12, '海面の異変', '岸壁の水位がじわじわ上がる。引き波なしで、いきなり来ることも多い。', 'ここで逃げ始めても間に合わない。走って、より高い所へ。', 5],
    [22, '第一波の到達', '津波は「高い波」ではなく、海全体が流れ込んでくる水のかたまり。', '近くの頑丈な建物の3階以上へ駆け上がる。', 5],
    [36, '市街地へ浸入', '30cmでも足を取られて動けなくなる。車や木材が凶器となって流れる。', '流されたら、浮く物につかまって体力を保つ。', 5],
    [56, '最高水位', '水は黒く濁り、建物の下層階は瓦礫で破壊される。', '水が引いても地上に降りない。第二波以降の方が高いことがある。', 5],
    [74, '引き波', '海へ戻る流れも速く、人や車を沖へ引きずり込む。', '警報が解除されるまで、半日以上でも高い所にとどまる。', 5]],
    async build(E) { return { f: await floats(E, [['covered_car', 4, 1], ['barrel_03', 5, 1], ['wooden_crate_01', 5, 1.5], ['dead_tree_trunk_02', 3, 1.2], ['trashbag', 5, 1], ['utility_box_01', 2, 1], ['plastic_crate_02', 5, 1.1]]), pl: planks(E, E.mobile ? 260 : 460), ir: sheets(E, 26, (i, t, o) => { const r = E.irf ? E.irf(i + 600, t, o) : false; o.scale.setScalar(.8 + .7 * H(i, 3)); return r; }) }; },
    update(t, E, st, k) {
      const w = E.w, d = at(.06, 1).negate(), Hm = [.5, 2, 8][k]; w.uBd.value.set(d.x, d.z); const back = S(76, 92, t);
      w.uBase.value = G + lerp(-1.4, -.06, S(8, 22, t)) + S(30, 36, t) * .1 - back * .02; const vf = [5, 6.5, 8.5][k]; w.uFront.value = -86 + (t - 20) * vf; w.uH.value = Hm * lerp(.62, 1, S(30, 56, t)) * (1 - back * .75); w.uLen.value = [2.5, 4, 8][k]; w.uCrest.value = [.12, .6, 2.2][k] * (1 - S(40, 60, t)); w.uAmp.value = .02 + S(20, 30, t) * [.03, .07, .13][k];
      w.uFoam.value = .25 + .75 * S(20, 30, t) * (1 - .4 * S(55, 75, t)); w.uTurb.value = 9; w.uWCol.value.set(.115, .10, .08); const fv = lerp(1, -1.2, S(70, 78, t)) * S(18, 26, t) * [1, 1.6, 2.2][k]; w.uFlow.value.set(d.x * fv, d.z * fv); w.uRough.value = 1 + S(20, 30, t);
      const s = w.uFront.value, P = E.puff; if (t > 20 && s < 90) for (let i = 0; i < 170; i++) { const l = (H(i, 1) - .5) * 110, c = (t * .8 + H(i, 2)) % 1, q = s - w.uLen.value * (.1 + 1.1 * H(i, 3)) + c * 1.5, x = d.x * q - d.z * l, z = d.z * q + d.x * l, y = E.waterY(x, z); const sz = (1 + c * 1.8) * [.7, 1.7, 4][k] * (.5 + H(i, 4)); P.add(x, y + Math.sin(c * PI) * [.2, .8, 2.6][k] * H(i, 6), z, sz, H(i, 5) * 6, i % 4, .95, .93, .88, .6 * (1 - c) * S(0, .2, c)); }
      st.f(t, 27, vf * .8, { w: 26, spread: 34, s0: -45 }); st.pl.f = drift(E, 24, vf * .72, 40, 40, -45); E.irf = st.pl.f;
      E.bg.uMud.value = S(30, 34, t); E.bg.uMudY.value = G + Hm * .98 * S(28, 56, t); E.shake = S(20, 34, t) * (1 - S(55, 75, t)) * .1 * k; st.sub = { d: Hm };
    },
    gauges: (t, k, E) => [gd(Math.max(0, E.waterY(0, 0) - G)), { l: '津波の速さ', v: t < 20 ? '接近中' : t < 74 ? ['18', '25', '36'][k] : '引き波', u: t >= 20 && t < 74 ? 'km/h' : '' }],
    audio: (t, k) => ({ rumble: S(14, 30, t) * (.4 + .2 * k), water: S(14, 32, t) * (.5 + .25 * k), wind: .15, crack: S(30, 40, t) * (1 - S(65, 80, t)) * .35 * k, siren: 1 - S(26, 34, t) })
  },
  volcano: {
    natural: 1, cont: 1, name: '火山噴火', sub: '山頂の噴火を、向かいの尾根から見る', pano: 'volcano', dur: 90, lvName: '現象', levels: ['噴石と灰', '火砕流', '溶岩流'], def: 1, sun: [.03, .3], sunI: .5, clock: [[0, 0], [30, 4], [90, 40]], cu: '分',
    cams: [[0, .47, .42, 82], [10, .48, .33, 88], [28, .48, .37, 86], [46, .47, .43, 86], [90, .47, .43, 86]],
    phasesBy: [
      [[0, '噴火前', '噴気が増え、小さな地震が続いている。', '噴火警戒レベルと立入規制を必ず確認する。', 3], [7, '噴火', '山頂から噴煙が一気に立ち昇る。前ぶれがほとんどないこともある。', 'すぐに火口から離れる。写真を撮らない。', 5], [18, '噴石の落下', '大きな噴石は風に流されず、数十秒で落ちてくる。建物の屋根も突き破る。', '岩陰・シェルター・頑丈な建物へ。ヘルメットやリュックで頭を守る。', 5], [44, '降灰', '灰で昼でも暗くなる。灰はガラス質で、目・のど・肺を傷める。', 'マスクとゴーグルを着ける。コンタクトレンズは外す。', 4], [68, '灰に覆われる', '数mmの灰で道路は滑り、鉄道・電気・水道が止まる。', '車の運転を避ける。雨を含んだ灰は重く、屋根が抜けることもある。', 4]],
      [[0, '噴火前', '噴気が増え、小さな地震が続いている。', '噴火警戒レベルと立入規制を必ず確認する。', 3], [7, '噴火', '大量の噴煙柱が立ち昇る。', '火口・谷筋からできるだけ遠くへ。', 5], [22, '噴煙柱の崩壊', '重い噴煙が崩れ、山腹をなだれ落ち始めた。これが火砕流。', '見えてから逃げても間に合わない。事前の避難だけが命を守る。', 5], [32, '火砕流の流下', '数百℃の火山灰と岩とガスが、時速100km以上で斜面を駆け下りる。', '尾根や海の上も越えてくるため、谷を避けるだけでは足りない。', 5], [47, '火砕流に呑まれる', '一帯は高温の灰と闇に包まれる。生存は極めて難しい。', '(ここから先は、避難が済んでいなければ助からない)', 5], [66, '通過後', '森は焼け、すべてが灰色に覆われる。積もった灰は後の雨で土石流になる。', '噴火が収まっても立入規制を守る。雨の日は川に近づかない。', 5]],
      [[0, '噴火前', '噴気が増え、小さな地震が続いている。', '噴火警戒レベルと立入規制を必ず確認する。', 3], [7, '溶岩の噴出', '山頂から約1,000℃の溶岩があふれ出した。', '流れる方向(低い所・谷筋)から離れる。', 5], [26, '溶岩流の流下', '多くは人が歩いて逃げられる速さだが、止めることはできない。', '落ち着いて、溶岩の進む方向と直角に離れる。', 5], [48, '森林の炎上', '木々や建物は触れる前から燃え上がる。', '有毒ガスと火災の煙を避け、風上へ。', 5], [70, '埋め尽くされる', '流れた跡は岩に変わり、道路も集落も元には戻らない。', '固まって見えても内部は高温。絶対に上に乗らない。', 5]]],
    async build(E) {
      const st = { r: Array.from({ length: 34 }, (_, i) => { const u = i < 16 ? .30 + H(i, 1) * .36 : .38 + H(i, 1) * .2, r = i < 16 ? 4.5 + H(i, 2) * 16 : 0; const p = i < 16 ? surf(E, u, .54 + H(i, 2) * .16).multiplyScalar(.98) : surf(E, u, .40 + H(i, 2) * .08); return { t: 17 + H(i, 3) * 24, p, f: 5 + H(i, 4) * 2, s: i < 16 ? .16 + H(i, 5) * .34 : p.length() * .012 * (1 + H(i, 5)) }; }) };
      st.top = surf(E, .477, .335); const o = await E.model('namaqualand_boulder_03'), m = E.std({ map: o.m.map, color: new THREE.Color(.24, .225, .22) }); E.inst(o.g, m, 34, (i, t, q) => { if (E.k == 2 && i % 3) return false; const b = st.r[i], p = bomb(st, b, t); if (!p) return false; q.position.copy(p); q.position.y -= b.s * .30 * S(b.f - .1, b.f, t - b.t); q.scale.setScalar(b.s * .8); const e = Math.min(t, b.t + b.f); q.rotation.set(e * 3 + i, e * 2.1, e); }); return st;
    },
    update(t, E, st, k) {
      const P = E.puff, u = E.u, b = E.bg, top = st.top, D = top.length(), on = S(7, 12, t), side = new V3(1, 0, -.1); const pw = [1, 1.25, .55][k];
      const col = k == 2 ? [.30, .28, .27] : [.175, .16, .15]; const sd = E.sunDir;
      emit(t, 0, 99, 1.5, 6, (i, a, f) => P.add(top.x + a * .6, top.y + a * D * .012, top.z, D * .03 * (1 + f * 2), i, i % 4, .8, .8, .82, .4 * (1 - f)));
      emit(t, 7, 99, E.mobile ? 13 : 20, 24, (i, a, f) => { const r = Math.pow(f, .55), h = D * 1.15 * pw * (1 - Math.exp(-a * .16)), ang = H(i, 1) * 6.28, rr = D * (.012 + .20 * r * (.4 + H(i, 2) * .7)) * pw + D * S(.5, 1, f) * .15, w = D * .30 * f * f; const s = D * (.075 + .36 * r) * (.7 + .5 * H(i, 3)) * pw, g = (.62 + .35 * H(i, 4)) * (.75 + .75 * clamp(Math.cos(ang) * sd.x + Math.sin(ang) * sd.z + .25 + .4 * H(i, 7))); P.add(top.x + Math.cos(ang) * rr + side.x * w, top.y + h * (.82 + .3 * H(i, 5)), top.z + Math.sin(ang) * rr * .6, s, H(i, 6) * 6 + a * .04 * (i % 2 ? 1 : -1), i % 4, col[0] * g, col[1] * g, col[2] * g, .97 * S(0, .015, f) * (1 - S(.75, 1, f)), (k == 2 ? .75 : .35) * Math.exp(-a * 1.6)); });
      // 噴出の赤熱
      emit(t, 7, 99, 26, 3.2, (i, a, f) => { const an = H(i, 1) * 6.28, v = D * (.05 + .07 * H(i, 2)) * (k == 2 ? 1.2 : 1); P.add(top.x + Math.cos(an) * v * a * .35, top.y + v * a - D * .022 * a * a, top.z + Math.sin(an) * v * a * .3, D * .011 * (1 - f * .5), 0, i % 4, .3, .1, .05, .9 * (1 - f), .93); });
      E.shake = on * (.12 + .12 * (1 - S(12, 24, t))) + (k == 1 ? S(40, 48, t) * (1 - S(56, 64, t)) * .7 : 0); u.uOver.value = 0; u.uGlowP.value.copy(top); u.uGlowC.value.set(2.4, .7, .15).multiplyScalar(on * (k == 2 ? .8 : .3) * 50 * D * D * .00002);
      if (k != 2) for (const r of st.r) { const n = 14; for (let j = 0; j < n; j++) { const q = t - j * .055, p = bomb(st, r, q, 1); if (p && q < r.t + r.f) P.add(p.x, p.y, p.z, r.s * (1.8 + j * .4), j + r.t, j % 4, .22, .20, .19, .45 * (1 - j / n), j < 2 ? .5 : 0); } const a = t - r.t - r.f; if (a > 0 && a < 5) for (let j = 0; j < 7; j++) { const f = a / 5, an = j * .9; P.add(r.p.x + Math.cos(an) * r.s * 3 * Math.sqrt(f), r.p.y + r.s * (1 + 5 * Math.sqrt(f) * H(j, 2)), r.p.z + Math.sin(an) * r.s * 3 * Math.sqrt(f), r.s * (2.2 + 6 * Math.sqrt(f)), j, j % 4, .17, .155, .14, .45 * (1 - f)); } if (a > 0 && a < .4) E.shake += .5 * r.s / (1 + r.p.length() * .1); }
      if (k == 0) { const a = S(38, 66, t); u.uDark.value = 1 - .72 * a; u.uFogD.value = .02 * a; u.uFogC.value.set(.30, .29, .28); u.uSkyFog.value = a; b.uAsh.value = S(40, 84, t); u.uSat.value = 1 - .5 * a; E.snow(a * .9, 1.2, .4, -1.0); E.drops.snow.un.uCol.value.set(.42, .40, .38); E.drops.snow.un.uSize.value = .02; u.uTint.value.setScalar(1 - .2 * on); }
      if (k == 1) {
        surge(E, t, st.s ??= { t0: 23, dur: 30, u: .472, v0: .345, v1: .5, wid: .055, col: [.25, .225, .205], rate: E.mobile ? 26 : 40, life: 15, size: .34, rise: .035, em: .03, shade: i => .55 + .75 * H(i, 9) * (.6 + .4 * H(i, 4)) }); b.uAsh.value = S(30, 60, t);
        E.path(0, [[.477, .33, .012], [.473, .38, .05], [.465, .44, .08], [.46, .52, .12], [.46, .6, .2]], K(t, [[23, .33], [44, .56], [48, .75]]) * (t > 23 ? 1 : 0), 0, 0, .02); b.uMat.value[0].set(.5, .48, .47);
        const eng = S(45.5, 48.5, t) * (1 - S(60, 74, t)); u.uDark.value = 1 - .93 * eng - .25 * S(30, 50, t) * (1 - eng); u.uFogD.value = eng * .8 + S(48, 60, t) * .008; u.uFogC.value.set(.2, .17, .15).lerp(new V3(.32, .31, .3), S(60, 75, t)); u.uSkyFog.value = Math.max(eng, S(48, 60, t) * .85); u.uSat.value = 1 - .7 * S(46, 60, t); E.snow(S(48, 52, t), 7 * eng + 1, 2, -1.2); E.drops.snow.un.uCol.value.set(.5 + 2.5 * eng, .42 + .5 * eng, .36); E.drops.snow.un.uSize.value = .022;
        if (eng > .1) for (let i = 0; i < 26; i++) { const c = (t * .35 + H(i, 1)) % 1, a = H(i, 2); const p = at(a, 5 - 3 * c, G + H(i, 3) * 4); P.add(p.x, p.y, p.z, 3.5, i + t * .3, i % 4, .2, .16, .14, .6 * eng * Math.sin(c * PI), .22 * H(i, 4) * eng); }
      }
      if (k == 2) {
        const f = t > 8 ? 1 : 0, dk = S(20, 60, t); E.path(0, [[.477, .328, .006], [.47, .37, .012], [.452, .42, .020], [.44, .465, .032], [.43, .56, .055]], f * K(t, [[8, .325], [30, .385], [60, .455], [90, .54]]), D * .004, 1, .010, 0, t, .1, 1); E.path(1, [[.478, .33, .004], [.492, .37, .009], [.515, .41, .014], [.53, .45, .022], [.54, .52, .03]], f * K(t, [[14, .33], [50, .40], [90, .462]]), D * .003, 1, .010, 0, t * .8, .1, 1);
        u.uTint.value.set(1 - .55 * dk, 1 - .62 * dk, 1 - .6 * dk); u.uSkyLum.value = 1 - .72 * dk; u.uSkyFog.value = .25 * dk; u.uFogC.value.set(.16, .10, .08); u.uSat.value = 1 - .2 * dk;
        const fr = K(t, [[8, .325], [30, .385], [60, .455], [90, .54]]); emit(t, 24, 99, 7, 9, (i, a, q) => { const tb = 24 + i / 7, v = K(tb, [[8, .325], [30, .385], [60, .455], [90, .54]]), uu = K(v, [[.328, .477], [.37, .47], [.42, .452], [.465, .44], [.56, .43]]) + (H(i, 1) - .5) * .05; const p = surf(E, uu, Math.max(.35, v - .015 * H(i, 2))), s = p.length(); P.add(p.x + a * .02 * s, p.y + s * .03 * a, p.z, s * (.03 + .10 * q), H(i, 3) * 6, i % 4, .12, .11, .11, .7 * S(0, .1, q) * (1 - q), q < .15 ? .9 * (1 - q / .15) : 0); }); E.snow(.12 * dk, .5, 0, -.8); E.drops.snow.un.uCol.value.set(2.2, .7, .15); E.drops.snow.un.uSize.value = .012;
      }
    },
    gauges: (t, k) => [{ l: '噴火警戒レベル', v: t < 7 ? '3' : '5', u: t < 7 ? '入山規制' : '避難' }, k == 0 ? { l: '降灰の厚さ', v: (S(40, 88, t) * 12).toFixed(0), u: 'mm' } : k == 1 ? { l: '火砕流', v: t < 23 ? '未発生' : t < 60 ? '100超' : '通過', u: t >= 23 && t < 60 ? 'km/h' : '' } : { l: '溶岩の温度', v: t < 8 ? '—' : '約1,000', u: t < 8 ? '' : '℃' }],
    audio: (t, k) => ({ rumble: S(7, 11, t) * .8 + (k == 1 ? S(36, 48, t) * (1 - S(60, 72, t)) * .6 : 0), wind: .1 + (k == 1 ? S(40, 48, t) * (1 - S(58, 70, t)) : 0), crack: k == 0 ? S(20, 24, t) * (1 - S(44, 50, t)) * .7 : 0, fire: k == 2 ? S(30, 50, t) : 0 })
  },
  river: {
    name: '外水氾濫', sub: '川があふれ、堤防が決壊する', pano: 'river', dur: 90, lvName: '氾濫の規模', levels: ['越水だけ', '決壊', '大規模決壊'], def: 1, sun: [.5, .2], sunI: .2, clock: [[0, 0], [38, 180], [90, 330]], cu: '分', lift: 1,
    cams: [[0, .10, .51, 80], [30, .13, .525, 76], [40, .12, .52, 80], [55, .3, .53, 84], [90, .52, .53, 84]],
    phases: [[0, '大雨が続く', '上流で大雨。川の水位が上がり、濁った水が岸に迫る。', 'ハザードマップと川の水位情報を確認し、避難の準備をする。', 3],
    [18, '氾濫危険水位', '柵の足元まで水が来た。いつあふれてもおかしくない。', '危険な場所から全員避難。暗くなる前に動く。', 4],
    [31, '越水', '川の水が岸を越えた。越えた水が堤防を裏から削っていく。', '川と直角の方向へ、少しでも高い場所へ。', 5],
    [41, '決壊', '堤防が切れ、家を押し流す勢いの水が一気に流れ込む。', '外へ出るのは危険。頑丈な建物の上階へ垂直避難。', 5],
    [60, '浸水の拡大', '流れのある水は、膝の高さでも大人が立っていられない。', '救助を待つ。2階以上で、窓から見える位置に。', 5],
    [78, '湛水', '低い土地では水が何日も引かない。泥と汚水、感染症が残る。', '片付けは長靴・手袋・マスクで。消毒を忘れない。', 5]],
    async build(E) { return { f: await floats(E, [['dead_tree_trunk_02', 3, 1.1], ['trashbag', 4, 1], ['plastic_crate_02', 4, 1.1], ['metal_trash_can', 2, 1], ['barrel_03', 3, 1], ['covered_car', 2, 1], ['plastic_monobloc_chair_01', 3, 1]]), pl: planks(E, E.mobile ? 120 : 220) }; },
    update(t, E, st, k) {
      const w = E.w, d = at(.14, 1).negate(), Hm = [.35, 1.0, 2.6][k]; w.uBd.value.set(d.x, d.z); E.storm(1, [.40, .42, .46], [.46, .51, .58], .5); E.u.uFogD.value = .004; E.u.uFogC.value.set(.33, .35, .37); E.rain(lerp(.5, .95, S(0, 20, t)), 1.6, .6); E.bg.uWet.value = .9; E.post.uDrops.value = .8;
      w.uLow.value = 1; w.uBase.value = G + K(t, [[0, -.95], [18, -.35], [31, .02], [40, .10], [90, .14]]); w.uH.value = Hm * S(38, 72, t); w.uFront.value = -26 + (t - 38) * [2.5, 4, 6][k]; w.uLen.value = 8; w.uCrest.value = [.03, .22, .7][k] * S(38, 40, t) * (1 - S(50, 64, t)); w.uAmp.value = .02 + .05 * S(36, 44, t) * k; w.uFoam.value = .25 + .5 * S(36, 44, t) * (1 - .6 * S(64, 88, t)); w.uTurb.value = 8; w.uWCol.value.set(.30, .235, .15); const f = S(26, 40, t) * (1 - .8 * S(66, 86, t)) * (1 + k * .5); w.uFlow.value.set(d.x * f + .6 * d.z, d.z * f - .6 * d.x);
      const s = w.uFront.value, P = E.puff; if (k && t > 38 && s < 60) for (let i = 0; i < 60; i++) { const l = (H(i, 1) - .5) * 44, c = (t + H(i, 2)) % 1, q = s - w.uLen.value * (.1 + .6 * H(i, 3)), x = d.x * q - d.z * l, z = d.z * q + d.x * l; P.add(x, E.waterY(x, z) + Math.sin(c * PI) * .5 * k, z, (.6 + c) * 1.6 * k * (.5 + H(i, 4)), H(i, 5) * 6, i % 4, .62, .56, .46, .5 * (1 - c) * S(0, .2, c)); }
      st.f(t, 42, [1.6, 2.6, 4][k], { w: 14, spread: 30, s0: -22 }); st.pl.f = drift(E, 40, [1.6, 2.6, 4][k], 22, 34, -22); E.bg.uMud.value = S(40, 46, t); E.bg.uMudY.value = G + Hm * S(38, 72, t); E.u.uFlash.value = flash(t, [9, 27, 53], .5);
    },
    gauges: (t, k, E) => [gd(Math.max(0, E.waterY(0, 0) - G)), { l: '川の水位', v: t < 18 ? '避難判断' : t < 31 ? '氾濫危険' : '氾濫発生', u: '' }],
    warn: t => t < 18 ? 'レベル3 氾濫警報' : t < 31 ? 'レベル4 氾濫危険警報' : 'レベル5 氾濫特別警報',
    audio: (t, k) => ({ rain: .7, water: .25 + S(30, 44, t) * (.4 + .2 * k) * (1 - .5 * S(66, 86, t)), rumble: S(37, 42, t) * (1 - S(55, 70, t)) * .3 * k, wind: .2 })
  },
  inland: {
    name: '内水氾濫', sub: '下水があふれ、住宅街が水に沈む', pano: 'suburb', dur: 80, lvName: '浸水の深さ', levels: ['15cm', '50cm', '1m'], def: 1, sun: [.6, .2], sunI: .2, clock: [[0, 0], [80, 75]], cu: '分',
    cams: [[0, .6, .505, 82], [20, .60, .55, 72], [34, .62, .545, 74], [50, .56, .53, 80], [80, .60, .52, 84]],
    phases: [[0, '猛烈な雨', '1時間に100mm級の雨。側溝と下水の排水能力をたちまち超える。', '低い土地・地下・半地下から離れる。', 3],
    [16, '道路の冠水', '川から遠い場所でも、行き場を失った雨水が道路にたまり始める。', '早めに屋内へ。土のうや水のうで玄関を守る。', 4],
    [28, 'マンホールの噴出', '下水が逆流し、マンホールのふたが外れて水が噴き出す。', '冠水した道は歩かない。ふたの外れた穴や側溝は見えない。', 4],
    [46, '床上への浸水', '濁った水で足元が見えない。膝の高さで歩行は難しくなる。', '無理に外へ避難せず、建物の2階以上へ。', 5],
    [66, '孤立', '車は動かず、停電と断水も起きる。水には汚水が混じる。', 'ブレーカーを落とす。水に触れたら手足を洗い、消毒する。', 5]],
    async build(E) {
      const st = { mh: at(.625, 5.2, G) }; const c = E.std({ color: 0x4d4a47, metalness: .5, roughness: .55 }); st.lid = new THREE.Mesh(new THREE.CylinderGeometry(.31, .31, .05, 28), c); E.sc.add(st.lid); st.f = await floats(E, [['trashbag', 4, 1], ['plastic_crate_02', 3, 1.1], ['cardboard_box_01', 3, 1.2], ['plastic_monobloc_chair_01', 2, 1], ['metal_trash_can', 1, 1]]); st.pl = planks(E, 60); return st;
    },
    update(t, E, st, k) {
      const w = E.w, dm = [.15, .5, 1][k], lv = K(t, [[8, -.04], [16, .02], [30, .10], [50, .1 + (dm - .1) * .75], [74, dm]]); w.uBd.value.set(.6, -.8); E.storm(1, [.34, .36, .41], [.52, .56, .64], .6); E.u.uFogD.value = .011; E.u.uFogC.value.set(.26, .28, .31); E.rain(1, .8, .4); E.bg.uWet.value = 1; E.post.uDrops.value = 1;
      w.uBase.value = G + lv; w.uAmp.value = .006 + .012 * S(30, 60, t); w.uFoam.value = .12; w.uTurb.value = 9; w.uRough.value = .8; w.uWCol.value.set(.27, .22, .155); w.uFlow.value.set(.35, -.45);
      const g = S(28, 30, t), P = E.puff, m = st.mh, ht = (1.1 + .5 * k) * g * (.8 + .2 * Math.sin(t * 7)) * (1 - .55 * S(55, 78, t)); const pop = clamp((t - 28.3) / 1.4); st.lid.position.set(m.x + pop * 1.3, Math.max(G + .03, G + .03 + 5 * pop * (1 - pop) * (pop < 1 ? 1 : 0)), m.z + pop * .5); st.lid.rotation.set(pop < 1 ? pop * 9 : .08, 0, pop < 1 ? pop * 5 : .12);
      if (g > 0) emit(t, 28, 999, E.mobile ? 70 : 120, .95, (i, a) => { const an = H(i, 1) * 6.28, sp = .2 + H(i, 2) * .75, v = Math.sqrt(2 * 9.8 * ht) * (.7 + .35 * H(i, 3)), y = v * a - 4.9 * a * a; if (y < lv - .05 && a > .2) return; P.add(m.x + Math.cos(an) * (.16 + sp * a), G + Math.max(y, 0) + .05, m.z + Math.sin(an) * (.16 + sp * a), .28 + a * .45, H(i, 4) * 6, i % 4, .82, .76, .66, .5 * (1 - a * .8)); });
      st.f(t, 34, .55, { w: 7, spread: 26, s0: -7 }); st.pl.f = drift(E, 30, .5, 12, 30, -9); E.u.uFlash.value = flash(t, [5, 13.5, 24, 39, 58, 71], .9);
    },
    gauges: (t, k, E) => [gd(Math.max(0, E.w.uBase.value - G)), { l: '1時間の雨量', v: Math.round(K(t, [[0, 60], [15, 110], [60, 100], [80, 80]])), u: 'mm' }],
    warn: t => t < 16 ? 'レベル3 大雨警報' : t < 46 ? 'レベル4 大雨危険警報' : 'レベル5 大雨特別警報',
    audio: (t) => ({ rain: 1, water: S(28, 32, t) * .5, wind: .15, thunder: [5, 13.5, 24, 39, 58, 71] })
  },
  metro: {
    name: '地下街の浸水', sub: '地上の水が階段から流れ込む', pano: 'metro', ground: -1.6, sky: false, dur: 84, lvName: '浸水の深さ', levels: ['30cm', '1m', '天井近くまで'], def: 1, sun: [.5, .1], sunI: .3, clock: [[0, 0], [84, 22]], cu: '分',
    cams: [[0, .95, .50, 84], [8, .992, .515, 46], [27, .990, .522, 44], [33, .97, .545, 80], [42, 1.0, .535, 84], [52, 1.27, .525, 84], [64, 1.33, .52, 86], [84, 1.36, .505, 86]],
    phases: [[0, '地上は豪雨', '地下では雨の強さも、地上の冠水も分からない。', '大雨の予報が出たら、地下に長居しない。', 3],
    [10, '流入が始まる', '地上から階段を伝って水が流れてきた。地下は「水が最後に集まる場所」。', '迷わず地上へ。エレベーターは使わない。', 4],
    [26, '階段が滝になる', '階段の水が足首を超えると、上るのは急に難しくなる。', '手すりにつかまり、水の来ない別の出口を探す。', 5],
    [44, '停電', '照明が落ちる。水圧でドアも開かなくなる(水深30〜50cmが目安)。', 'スマホのライトと誘導灯を頼りに、壁づたいに高い方へ。', 5],
    [62, '出口を失う', '水はわずかな時間で背丈に迫る。逃げ遅れると脱出できない。', '地下の浸水は「早く出る」以外に助かる方法がない。', 5]],
    async build(E) {
      const ex = exitSign(E); ex.position.set(-6.2, .55, -3.88); ex.rotation.y = -.223; // 通路の右壁に取り付け
      const L = []; let i = 0; for (const [n, c, s] of [['trashbag', 3, 1], ['cardboard_box_01', 4, 1.2], ['plastic_monobloc_chair_01', 2, 1], ['plastic_crate_02', 2, 1], ['metal_trash_can', 1, 1]]) for (let j = 0; j < c; j++, i++) { const m = await mesh(E, n, s); m.i = i; L.push(m); }
      return { ex, L, cs: cascade(E) };
    },
    update(t, E, st, k) {
      const g = -1.6, w = E.w, dm = [.3, 1, 2.35][k], P = E.puff, lv = K(t, [[11, .02], [18, .04], [28, .13], [50, dm * .5], [78, dm]]), am = S(7.5, 12, t) * .5 + S(17, 26, t) * .5, nx = -.42, nz = -.908;
      // 階段の下から床へ広がり、通路の奥へ進む
      w.uBd.value.set(nx, nz); w.uBase.value = g - .02 + (t > 34 ? lv * S(34, 46, t) : 0); w.uH.value = lv + .02 - (t > 34 ? lv * S(34, 46, t) : 0); w.uLen.value = lerp(2.2, 6, S(18, 30, t)); w.uFront.value = K(t, [[10.5, -9.4], [16, -5.5], [24, 1], [34, 24], [46, 60]]) + 1.2; if (t < 10.5) w.uH.value = 0, w.uBase.value = -99;
      w.uAmp.value = .0025 + .018 * S(28, 46, t); w.uFoam.value = .10 + .15 * S(24, 36, t); w.uHF.value = .35; w.uTurb.value = lerp(9, 6, S(20, 40, t)); w.uWCol.value.set(.31, .25, .165); const v = lerp(.35, .9, S(14, 30, t)); w.uFlow.value.set(nx * v, nz * v); w.uRough.value = lerp(.35, .85, S(16, 40, t)); w.uFP.value.set(.3, 8.6, 2.6 + S(20, 34, t) * 1.6, am * 1.1);
      st.cs.uAm.value = am; st.cs.uT.value = t; st.cs.uCol.value.set(.36, .30, .21);
      if (t > 10) emit(t, 10, 999, 26, 1.1, (i, a, f) => { const st0 = H(i, 1) < .55, x = st0 ? .3 - H(i, 2) * .9 : 1 + H(i, 2) * 1.4, y = Math.max(g + lv, g + .1); P.add(x, y + .12 + a * .25 - a * a * .35, 9.0 - a * .7, (.25 + .55 * f) * (.6 + .6 * am), H(i, 4) * 6, i % 4, .8, .77, .70, .16 * am * (1 - f) * S(0, .15, f)); });
      const out = t > 44 ? 1 : 0, fk = t > 40 && t < 44 ? (Math.sin(t * 13) > -.3 - .5 * Math.sin(t * 1.7) ? 1 : .15) : 1; E.u.uDark.value = out ? .10 : fk; E.u.uTorch.value = out * .8; E.u.uFogD.value = .008 * am; E.u.uFogC.value.set(.35, .33, .28); E.bg.uWet.value = S(10, 24, t) * .8; E.bg.uMud.value = S(26, 36, t) * .7; E.bg.uMudY.value = g + lv;
      E.u.uGlowP.value.copy(st.ex.position); E.u.uGlowC.value.set(.006, .035, .018).multiplyScalar(.4 + out);
      // 漂流物は、床のある所(階段下 → 広場 → 通路)だけを流れる
      const W = [[.6, 7.6], [.9, 3.6], [-2.2, 1.0], [-8, -1.6], [-20, -5.7]], y0 = g + lv; for (const m of st.L) { const i = m.i, t0 = 27 + H(i, 1) * 26, q = Math.max(0, (t - t0) * (.055 + .03 * H(i, 2))) + H(i, 3) * .5, a = Math.min(3, Math.floor(q)), b = Math.min(1, q - a), p = W[a], n = W[a + 1], dx = n[0] - p[0], dz = n[1] - p[1], dl = Math.hypot(dx, dz), o = (H(i, 4) - .5) * 1.9 + Math.sin(t * .35 + i) * .2, x = lerp(p[0], n[0], b) - dz / dl * o, z = lerp(p[1], n[1], b) + dx / dl * o, h = m.dim[1]; m.visible = t > t0 && lv > h * .28 && Math.hypot(x, z) > 1.5; m.position.set(x, Math.max(g + h * .5, E.surfY(x, z) + h * (-.14 + .04 * Math.sin(t * 1.3 + i))), z); m.rotation.set(Math.sin(t * .9 + i) * .14, i * 2.1 + t * .2 * (H(i, 5) - .5) * 2, Math.cos(t * 1.1 + i * 2) * .14); }
      if (k == 2) E.eye.y = Math.min(.55, Math.max(0, g + lv + .22) * S(66, 74, t));
    },
    gauges: (t, k, E) => [gd(t < 24 ? 0 : Math.max(0, E.waterY(0, 0) + 1.6)), { l: '照明', v: t < 40 ? '正常' : t < 44 ? '点滅' : '停電', u: '' }],
    audio: (t, k) => ({ water: .1 + S(10, 30, t) * .75, rain: .15, rumble: S(26, 40, t) * .15, wind: 0 })
  },
  car: {
    cont: 1, name: '車の浸水', sub: '冠水したアンダーパス。車内と車外から', pano: 'underpass', interior: 'car', dur: 84, lvName: '水深', levels: ['30cm', '60cm', '1.5m'], def: 2, sun: [.64, .4], sunI: .3, clock: [[0, 0], [14, .3], [84, 12]], cu: '分',
    cams: [[0, .605, .49, 80], [16, .60, .50, 80], [30, .63, .53, 82], [44, .70, .53, 84], [60, .62, .54, 84], [84, .72, .52, 84]],
    phases: [[0, '豪雨の運転', '前がよく見えないまま、線路や道路の下をくぐる道に入る。', '大雨のときはアンダーパスを通らない。迷わず引き返す。', 3],
    [12, '冠水路に進入', '水面からは深さが分からない。止まれず、水の中へ。', '水たまりに見えても進入しない。速度を出すほど壊れやすい。', 4],
    [24, 'エンジン停止', '吸気口や電気系に水が入り、止まる。再始動はしない方がよい。', 'すぐにシートベルトを外し、ドアが開くうちに車外へ。', 5],
    [40, '車内に浸水', 'ドアの隙間から水が入る。水圧でドアは重く、開かなくなっていく。', '窓を開けて脱出。開かなければ脱出用ハンマーで横の窓を割る。', 5],
    [60, '閉じ込め', 'ドアの半分を超えると、内側からはほぼ開けられない。', 'フロントガラスは割れない。側面か後ろの窓を割る。', 5],
    [72, '最後の手段', '車内外の水位差が小さくなると水圧が減り、ドアが開くことがある。', '落ち着いて息を吸い、足でドアを押す。外へ出たら屋根や高い所へ。', 5]],
    async build(E) { return { f: await floats(E, [['trashbag', 3, 1], ['cardboard_box_01', 2, 1.3], ['plastic_crate_02', 3, 1.1]]) }; },
    update(t, E, st, k) {
      const w = E.w, dm = [.3, .6, 1.5][k], lv = K(t, [[0, .05], [12, .12], [20, Math.min(dm, .35)], [40, dm * .55 + .1], [76, dm]]), mv = K(t, [[0, 0], [3, .3], [10, 3], [16, 4.6], [20, 5]]), f = at(.64, 1), fl = S(.85, 1.3, lv), y = -.33 + fl * .25 + (fl ? Math.sin(t * 1.1) * .03 * fl : 0); E.eye.set(f.x * mv, y, f.z * mv); w.uBd.value.set(f.x, f.z);
      w.uBase.value = G + lv; w.uAmp.value = .012 + .03 * S(12, 18, t) * (1 - S(22, 34, t)); w.uFoam.value = .18 + .6 * S(11, 15, t) * (1 - S(20, 30, t)); w.uTurb.value = 10; w.uWCol.value.set(.26, .21, .145); w.uFlow.value.set(-f.x * .5, -f.z * .5); E.u.uTint.value.set(.42, .47, .54); E.u.uSat.value = .6; E.u.uFogD.value = .02; E.u.uFogC.value.set(.23, .26, .30); E.u.uSkyFog.value = .6; E.u.uTorch.value = t < 26 ? .55 : 0; E.bg.uWet.value = 1; E.bg.uMud.value = 0;
      const P = E.puff, sp = S(10.5, 12, t) * (1 - S(16, 19, t)); if (sp > 0) for (let i = 0; i < 70; i++) { const c = (t * 1.6 + H(i, 1)) % 1, sd = i % 2 ? 1 : -1, x = f.x * (mv + 1.6 - c * 1.2) - f.z * sd * (.9 + c * 2.2), z = f.z * (mv + 1.6 - c * 1.2) + f.x * sd * (.9 + c * 2.2); P.add(x, G + lv + Math.sin(c * PI) * 1.5 * H(i, 2), z, .5 + c, H(i, 3) * 6, i % 4, .8, .77, .7, .5 * sp * (1 - c)); }
      E.shake = sp * .5 + (t < 14 ? .08 : 0); st.f(t, 24, .4, { w: 4, spread: 20, s0: -3 });
      const n = E.int, cab = K(t, [[34, -.05], [44, .08], [60, Math.max(.0, (lv - .3) * .55)], [80, Math.max(0, lv - .3) * .98]]) * S(34, 38, t) - (t < 36 ? .05 : 0); const off = S(24, 24.4, t); n.un.uDark.value = lerp(.85, .30, off) * (1 - .25 * S(40, 76, t)) + .12 * off * (Math.sin(t * 9) > 0 && t < 58 ? 1 : 0); n.un.uTint.value.set(.62, .68, .76); n.un.uDrop.value = 1; n.un.uOut.value = G + lv - y;
      n.wu.uBase.value = cab > .01 ? -1.0 + cab : -99; n.wu.uWCol.value.set(.24, .20, .14); n.wu.uFoam.value = .15; n.wu.uAmp.value = .006; n.wu.uFlow.value.set(.12, .06); n.wu.uTurb.value = 9; E.post.uUnder.value = S(1.0, 1.12, cab); st.cab = cab; E.lv = lv;
    },
    gauges: (t, k, E) => [{ l: '車外の水深', v: depthTxt(E.lv || 0), u: depthU(E.lv || 0), depth: E.lv || 0 }, { l: 'ドア', v: (E.lv || 0) < .3 ? '開く' : (E.lv || 0) < .6 ? '非常に重い' : '開かない', u: '' }],
    warn: t => t < 12 ? 'レベル3 大雨警報' : 'レベル4 大雨危険警報',
    audio: (t, k) => ({ rain: .75, water: S(10, 13, t) * (1 - S(18, 24, t)) * .8 + S(36, 48, t) * .35, rumble: t < 24 ? .25 : 0, hazard: 0 })
  },
  car_out: {
    cont: 1, nohz: 1, name: '車の浸水', sub: '冠水した道に入る車を外から見る', pano: 'underpass', dur: 84, lvName: '水深', levels: ['30cm', '60cm', '1.5m'], def: 2, sun: [.64, .4], sunI: .3, clock: [[0, 0], [14, .3], [84, 12]], cu: '分',
    cams: [[0, .628, .505, 62], [9, .620, .52, 58], [16, .608, .535, 56], [30, .600, .53, 56], [46, .598, .52, 58], [66, .602, .515, 60], [84, .606, .51, 66]],
    phases: [[0, '低い道へ向かう車', '線路や道路の下をくぐる道は、周りの雨水が集まって先に沈む。', '大雨のときはアンダーパスを通らない。迷わず引き返す。', 3],
    [10, '水に入る', '運転席からは深さが分からない。勢いよく入ると、ボンネットまで水をかぶる。', '水たまりに見えても進入しない。', 4],
    [24, 'エンジン停止', '吸気口や電気系に水が入り、車は動かなくなる。', 'すぐにシートベルトを外し、ドアが開くうちに車外へ。', 5],
    [40, '車体が浮く', '水深が増すと車体が浮き、重いエンジン側から沈む。流されることもある。', '窓を開けて脱出。開かなければ脱出用ハンマーで横の窓を割る。', 5],
    [60, '閉じ込め', '外の水圧でドアは開かない。外から助けるのも難しくなる。', '見かけたら近づかず、119番へ。水に入って助けようとしない。', 5]],
    async build(E) { const C = await E.car('carw', { yaw: .302, bri: .85 }), st = { C, f: await floats(E, [['trashbag', 3, .9], ['cardboard_box_01', 1, .8], ['plastic_crate_02', 2, .9]]) }; st.h = [lampAt(E, C, [.545, .565], 0xfff2d8, 1), lampAt(E, C, [.095, .56], 0xfff2d8, .7)]; st.z = [lampAt(E, C, [.735, .485], 0xff8a14, .5), lampAt(E, C, [.595, .485], 0xff8a14, .5), lampAt(E, C, [.095, .50], 0xff8a14, .4)]; return st; },
    update(t, E, st, k) {
      const w = E.w, dm = [.3, .6, 1.5][k], lv = K(t, [[0, .04], [12, .10], [20, Math.min(dm, .30)], [40, dm * .55 + .1], [76, dm]]), C = st.C, hd = at(.637, 1), s = K(t, [[0, 26], [5, 17], [9, 8.6], [11, 5.2], [13.5, 2.3], [17, .35], [20, 0]]), fl = S(.55, .95, lv), sink = S(56, 82, t) * fl, rise = Math.max(0, lv - .58) * (1 - .62 * sink), a = Math.atan2(hd.x, hd.z), dr = S(38, 78, t) * fl;
      C.G.position.set(C.home.x + hd.x * s + dr * .55, G + rise + Math.sin(t * 1.15) * .025 * fl + (t < 14 ? Math.sin(t * 17) * .008 : 0), C.home.z + hd.z * s + dr * .5); const pt = -(.05 * fl + .085 * sink) + Math.sin(t * .9) * .008 * fl + (t > 10 && t < 13 ? -.02 * Math.sin((t - 10) * 3.1) : 0), rl = Math.sin(t * .75 + 1) * .012 * fl - .035 * sink; C.G.rotation.set(0, 0, 0); C.G.rotateOnWorldAxis(new V3(hd.z, 0, -hd.x).normalize(), pt); C.G.rotateOnWorldAxis(new V3(hd.x, 0, hd.z).normalize(), rl); C.G.rotateOnWorldAxis(new V3(0, 1, 0), -.11 * dr); C.un.uDirt.value = t > 11 ? G + Math.max(lv + .06, .42 * S(11, 12.5, t)) : -99;
      w.uBd.value.set(-hd.x, -hd.z); w.uBase.value = G + lv; const sp = S(9.4, 10.6, t) * (1 - S(15, 19, t)); w.uAmp.value = .008 + .028 * S(10, 14, t) * (1 - S(20, 32, t)) + .006 * fl; w.uFoam.value = .14 + .3 * sp; w.uTurb.value = 9; w.uWCol.value.set(.26, .21, .145); w.uFlow.value.set(-hd.x * .45, -hd.z * .45); w.uFP.value.set(C.G.position.x - hd.x * 1.3, C.G.position.z - hd.z * 1.3, 2.3, sp * 1.5 + .10); E.storm(.92, [.34, .37, .42], [.40, .45, .52], .55); E.u.uOver.value = 0; E.u.uSkyLum.value = .92; E.u.uSat.value = .5; E.u.uFogD.value = .005; E.u.uFogC.value.set(.15, .17, .20); E.u.uSkyFog.value = 0; E.bg.uWet.value = 1; E.u.uDark.value = .9; E.bg.uMudY.value = G + lv; E.bg.uMud.value = S(24, 40, t) * .5;
      const P = E.puff, cp = C.G.position; if (sp > 0) for (let i = 0; i < 210; i++) { const c = (t * 1.7 + H(i, 1)) % 1, sd = i % 2 ? 1 : -1, l = sd * (.75 + c * (1 + 1.5 * H(i, 4))), f = 1.5 - c * 1.4 + (H(i, 5) - .5) * .8, x = cp.x - hd.x * f - hd.z * l, z = cp.z - hd.z * f + hd.x * l; if (Math.hypot(x, z) < 1.3) continue; P.add(x, G + lv + Math.sin(c * PI) * 1.5 * H(i, 2) * sp + .05, z, .10 + .55 * c * (.5 + H(i, 7)), H(i, 3) * 6, i % 4, 1.5, 1.42, 1.28, .46 * sp * (1 - c)); }
      if (t < 11) for (let i = 0; i < 20; i++) { const c = (t * 2 + H(i, 1)) % 1, l = (i % 2 ? .7 : -.7); P.add(cp.x + hd.x * (1 + c * 2) - hd.z * l, G + .15 + c * .4, cp.z + hd.z * (1 + c * 2) + hd.x * l, .3 + c * .9, i, i % 4, 1.2, 1.25, 1.3, .24 * (1 - c)); }
      if (t > 23 && t < 38) emit(t, 23, 36, 3, 3, (i, a, f) => { const p = C.pt(.3, .5).add(cp); P.add(p.x + (H(i, 1) - .5) * .6, p.y + .1 + a * .45, p.z, .3 + f * 1.1, i, i % 4, .5, .52, .54, .18 * S(0, .1, f) * (1 - f)); });
      if (fl > 0 && t > 44) emit(t, 44, 80, 5, 1.6, (i, a, f) => { const l = (H(i, 1) - .5) * 1.6, x = cp.x - hd.x * 1.9 - hd.z * l, z = cp.z - hd.z * 1.9 + hd.x * l; P.add(x, G + lv + .03, z, .12 + .22 * f, i, i % 4, .62, .58, .5, .4 * (1 - f)); });
      st.f(t, 24, .28, { w: 3.6, spread: 24, s0: -9 });
      const on = t < 23.5 ? 1 : t < 26 ? (Math.sin(t * 13) > 0 ? .5 : .1) : 0, wy = G + lv; st.h.forEach(m => { const y = m.getWorldPosition(new V3()).y; m.material.opacity = on * .9 * S(-.12, .05, y - wy); m.visible = on > 0; }); const hz = t > 25 && t < 66 && (t * 1.35 % 1) < .5 ? 1 : 0; st.z.forEach(m => { m.visible = !!hz; m.material.opacity = .85 * S(-.10, .05, m.getWorldPosition(new V3()).y - wy) + .12; }); E.u.uGlowP.value.set(cp.x - hd.x * 4, G + .6, cp.z - hd.z * 4); E.u.uGlowC.value.set(.55, .52, .44).multiplyScalar(on * .55); if (hz) { E.u.uGlowP.value.copy(cp); E.u.uGlowC.value.set(.10, .045, .006); } E.shake = 0; E.lv = lv;
    },
    gauges: (t, k, E) => [{ l: '水深', v: depthTxt(E.lv || 0), u: depthU(E.lv || 0), depth: E.lv || 0 }, { l: '車', v: t < 10 ? '走行中' : t < 24 ? '進入' : (E.lv || 0) < .6 ? '停止' : t < 60 ? '浮き始める' : '沈む', u: '' }],
    warn: t => t < 12 ? 'レベル3 大雨警報' : 'レベル4 大雨危険警報',
    audio: (t, k) => ({ rain: .6, water: S(9, 11.5, t) * (1 - S(17, 24, t)) * .9 + .2, rumble: t < 24 ? .12 : 0, hazard: 0 })
  },
  tornado: {
    leafy: 1, name: '竜巻', sub: '郊外の道路に竜巻が迫る', pano: 'plain', dur: 80, lvName: '日本版改良藤田', levels: ['JEF1', 'JEF3', 'JEF5'], def: 1, sun: [.56, .3], sunI: .25, clock: [[0, 0], [80, 9]], cu: '分',
    cams: [[0, .42, .46, 86], [14, .40, .45, 84], [28, .43, .45, 86], [40, .50, .45, 90], [48, .60, .46, 90], [62, .74, .46, 86], [80, .82, .46, 84]],
    phases: [[0, '真っ黒な雲', '急に暗くなり、冷たい風が吹き出した。積乱雲が真上に近づくサイン。', '雷注意報・竜巻注意情報を確認し、頑丈な建物へ向かう。', 2],
    [12, 'ろうと雲', '雲の底から渦が垂れ下がり、地面に届いた。', '車・プレハブ・物置から離れ、頑丈な建物の中へ。', 4],
    [26, '急接近', '竜巻は時速数十kmで移動する。ゴーッという音と耳の異常を感じる。', '1階の窓のない部屋で、机の下に入り頭を守る。', 5],
    [39, '直撃', '飛んでくる木材や看板が最大の凶器。車も横転し、浮き上がる。', '屋外で逃げ場がなければ、側溝や物陰で身を伏せる。', 5],
    [54, '通過', '数分の出来事で、進路の幅だけが帯のように壊される。', '別の竜巻が続くことがある。すぐに外へ出ない。', 4],
    [68, '被害の跡', '倒れた電柱、散乱した瓦礫。釘やガラスによるけがも多い。', '垂れた電線に触れない。厚底の靴と手袋で行動する。', 3]],
    async build(E) {
      const st = {}; st.p = [at(.33, 16, G), at(.46, 24, G), at(.52, 50, G), at(.15, 26, G)].map(p => { const g = pole(E, 10); g.position.copy(p); g.rotation.y = .4; E.sc.add(g); return g; }); st.w = wires(E, [st.p[3], st.p[0], st.p[1], st.p[2]]); st.car = await mesh(E, 'covered_car', 1); st.x = (t) => { const k = E.k, m = [55, 24, 12][k]; const a = K(t, [[0, .31], [26, .36], [36, .43], [44, .56], [52, .72], [66, .84], [80, .87]]), r = K(t, [[0, 420], [14, 330], [26, 170], [36, m + 45], [44, m], [52, m + 35], [66, 210], [80, 420]]); return at(a, r, G); };
      const R0 = () => [6, 13, 24][E.k]; st.R0 = R0; const orb = (i, t, o, far) => { const c = st.x(t), r0 = R0(), h = H(i, 1), rr = r0 * (.5 + H(i, 2) * (1.2 + far) + h * h * 1.5), w = (5.5 - 2.5 * H(i, 2)) * 11 / (r0 + 6), a = i * 2.4 + t * w; const cy = (t * .16 * (1 + H(i, 3)) + H(i, 4)) % 1; if (t < 15 + H(i, 5) * 12) return false; o.position.set(c.x + Math.cos(a) * rr, G + .3 + cy * r0 * 4 * h, c.z + Math.sin(a) * rr); o.rotation.set(t * 5 * H(i, 6) + i, t * 4, t * 6 * H(i, 7)); return true; };
      const pf = (i, t, o) => { if (E.k == 0 && i % 3) return false; if (orb(i, t, o, 1.5) === false) return false; const s = .5 + H(i, 8) * 1.8; o.scale.set(s, 1, .6 + H(i, 9) * 1.4); }; wood(E, 190, 1.2, .05, .2, pf); sheets(E, 46, (i, t, o) => { const r = pf(i + 400, t, o); o.scale.setScalar(.7 + .6 * H(i, 9)); return r; });
      st.gr = wood(E, 180, 1, .05, .16, (i, t, o) => { const u = .3 + H(i, 1) * .6, r = 3.5 + H(i, 2) * 40; if (E.k == 0 && i % 4) return false; if (t < 40 + H(i, 3) * 9 + r * .05) return false; o.position.copy(at(u, r, G + .04 + H(i, 5) * .1)); o.rotation.set((H(i, 6) - .5) * .3, i * 1.3, (H(i, 7) - .5) * .3); o.scale.set(.4 + H(i, 8) * 2.2, 1, .7 + H(i, 9) * 2.5); }); return st;
    },
    update(t, E, st, k) {
      const P = E.puff, u = E.u, c = st.x(t), r = Math.hypot(c.x, c.z), R0 = st.R0(), near = clamp(1 - (r - R0) / 150), hit = clamp(1 - (r - R0 * 1.2) / (R0 * 2.5 + 18)); E.storm(1, [.50, .53, .55], [.62, .65, .67], .6); u.uFogD.value = .0007 + hit * .013; u.uFogC.value.set(.25, .245, .23); E.bg.uSway.value = .5 + near * 4;
      const touch = S(10, 17, t), top = 78 + R0 * 1.5, N = E.mobile ? 330 : 520; for (let i = 0; i < N; i++) { const h0 = (i + H(i, 1)) / N, h = 1 - h0; if (h < 1 - touch) continue; const y = h * top, rr = R0 * (.42 + .55 * h + 2.6 * h ** 5) * (.85 + .3 * H(i, 2)), w = 7.5 / (1 + h * 3) * 12 / (R0 + 6), a = i * 2.399 - t * w * -1, bx = Math.sin(h * 3 + t * .5) * R0 * .7 * h, bz = Math.cos(h * 2.3 + t * .4) * R0 * .5 * h; const s = R0 * (.62 + .9 * h + 3.0 * h ** 4), g = .8 + .35 * H(i, 3); P.add(c.x * (1 + .06 * h) + Math.cos(a) * rr + bx, G + y, c.z * (1 + .06 * h) + Math.sin(a) * rr + bz, s, a * .6, i % 4, .105 * g, .105 * g, .11 * g, (.80 + .15 * (1 - h)) * S(0, .05, touch - (1 - h) + .04)); }
      if (touch > .8) for (let i = 0; i < (E.mobile ? 90 : 150); i++) { const f = (t * .35 + H(i, 1)) % 1, a = i * 2.4 + t * 3.2 * 10 / (R0 + 5), rr = R0 * (.7 + f * 2.2 * (.6 + H(i, 2) * .6)); P.add(c.x + Math.cos(a) * rr, G + R0 * (.15 + f * .9 * H(i, 3)), c.z + Math.sin(a) * rr, R0 * (.7 + f * 1.3), a, i % 4, .175, .155, .13, .8 * Math.sin(f * PI) * (touch - .8) * 5); }
      for (let i = 0; i < 40; i++) { const a = i / 40 * 6.28 + t * .09, q = (.5 + H(i, 1)) * (60 + R0 * 3); P.add(c.x * 1.06 + Math.cos(a) * q, G + top * (1.04 + .1 * H(i, 2)), c.z * 1.06 + Math.sin(a) * q, 65 + R0 * 2, i + t * .03, i % 4, .085, .09, .095, .8); }
      if (hit > .05) for (let i = 0; i < 40; i++) { const f = (t * .8 + H(i, 1)) % 1, a = H(i, 2) * 6.28; P.add(Math.cos(a) * 9 + (f - .5) * 22, G + H(i, 3) * 4, Math.sin(a) * 9, 5, i + t, i % 4, .36, .32, .27, .55 * hit * Math.sin(f * PI)); }
      E.rain(.15 + .45 * hit, 9 * near, 3 * near); E.shake = hit * [.35, .7, 1][k]; const fall = S(41, 43.5, t); st.p.forEach((p, i) => { const s = Math.sin(t * 5 + i) * near * .03; p.rotation.z = s + (k == 0 ? .06 : i < 2 || k == 2 ? fall * fall * (1.5 - .1 * i) * (i % 2 ? -1 : 1) : .1 * fall); }); st.w.upd(fall * (k ? 1 : .2), near * 2 + .1, t);
      
      const cr = clamp((t - 40.5) / 5), m = st.car, a0 = at(.40, 13, G + .7), lift = k ? Math.sin(cr * PI) * [0, 1.6, 7][k] : 0; m.position.set(a0.x + cr * [.0, 9, 20][k], G + (cr > 0 && cr < 1 ? .9 : .7) + lift + (cr >= 1 && k ? .1 : 0), a0.z + cr * [0, 3, 4][k]); m.rotation.set(0, 1.1 + cr * 2 * k, k ? cr * PI * (k == 1 ? 1 : 3) : 0); E.wind = [45, 74, 100][k] * Math.pow(clamp(1.15 - (r - R0) / 160), 1.5); u.uFlash.value = flash(t, [6, 19, 33, 57], .6); E.r0 = r;
    },
    gauges: (t, k, E) => [{ l: '竜巻までの距離', v: Math.max(0, Math.round((E.r0 - [5, 11, 20][k]) / 10) * 10), u: 'm' }, { l: '付近の風速', v: Math.round(8 + (E.wind || 0)), u: 'm/s' }],
    audio: (t, k, E) => ({ wind: clamp(.25 + (E.wind || 0) / 70), rumble: clamp((E.wind || 0) / 90), rain: .2, crack: t > 38 && t < 53 ? .7 : 0, thunder: [6, 19, 33, 57] })
  },
  typhoon: {
    name: '台風', sub: '並木のある街路で暴風雨にさらされる', pano: 'trees', leafy: 1, dur: 84, lvName: '台風の強さ', levels: ['強い', '非常に強い', '猛烈な'], def: 1, sun: [.5, .2], sunI: .15, clock: [[0, 0], [84, 480]], cu: '分',
    cams: [[0, .45, .47, 84], [20, .42, .44, 84], [38, .38, .47, 84], [52, .44, .49, 82], [84, .52, .49, 84]],
    phases: [[0, '接近前', '風が強まり、断続的に雨。まだ歩けるが、これが最後の避難の機会。', 'ベランダの物を片付け、明るいうちに避難を終える。', 3],
    [16, '強風域', '平均風速15m/sで傘は役に立たず、20m/sを超えると立っていられない。', '不要な外出をしない。田畑や用水路の見回りに行かない。', 3],
    [32, '暴風域', '看板や屋根材が飛び、車を横転させる力になる。', '窓から離れ、カーテンと雨戸を閉めて屋内にとどまる。', 4],
    [46, '倒木・電柱の倒壊', '街路樹と電柱が倒れて道路をふさぐ。停電は数日続くこともある。', '外へ出ない。切れた電線には絶対に近づかない。', 5],
    [68, '吹き返し', '中心が過ぎると、反対向きの強い風が急に吹き出す。', '静かになっても外へ出ず、暴風が収まるのを確認する。', 4]],
    async build(E) {
      const st = {}; st.p = [at(.30, 9, G), at(.445, 20, G), at(.47, 42, G)].map(p => { const g = pole(E, 9); g.position.copy(p); g.rotation.y = .3; E.sc.add(g); return g; }); st.w = wires(E, st.p); st.tr = await mesh(E, 'dead_tree_trunk_02', 2.1); st.tr2 = await mesh(E, 'dead_tree_trunk_02', 1.5); st.b = []; for (const [n, s] of [['trashbag', 1], ['cardboard_box_01', 1.2], ['plastic_crate_02', 1.1], ['plastic_monobloc_chair_01', 1], ['metal_trash_can', 1]]) st.b.push(await mesh(E, n, s));
      const fly = (n, geo, m, sp, h, th) => E.inst(geo, m, n, (i, t, o) => { const w = E.wind / 60; if (w < th + H(i, 1) * .5) return false; const c = (t * (w * sp) * (.6 + .6 * H(i, 2)) / 40 + H(i, 3)) % 1, rev = E.rev, x = (c - .5) * 44 * rev, z = (H(i, 4) - .5) * 26; o.position.set(x, G + .1 + H(i, 5) * h * (.6 + .4 * Math.sin(t * 2 + i)) + Math.abs(Math.sin(t * 1.7 + i)) * .5, z - 5); o.rotation.set(t * 9 * H(i, 6) + i, t * 7 * H(i, 7), i); o.scale.setScalar(.6 + H(i, 8)); });
      fly(260, new THREE.PlaneGeometry(.09, .06), E.std({ color: 0x5d6b2c, side: THREE.DoubleSide }), 26, 6, .22); fly(40, new THREE.CylinderGeometry(.012, .02, .9, 5), E.std({ color: 0x4a3b2c }), 22, 4, .45); fly(16, waveG(.9, 1.6, .018, 9), E.std({ map: E.T.iron, metalness: .35, roughness: .55, side: THREE.DoubleSide }), 24, 5, .6); fly(24, waveG(.28, .28, .022, 1, .16), E.std({ map: E.T.kawara, side: THREE.DoubleSide }), 23, 4, .7);
      st.lit = E.inst(new THREE.PlaneGeometry(.09, .06).rotateX(-PI / 2), E.std({ color: 0x5a6a30, side: THREE.DoubleSide }), 420, (i, t, o) => { if (t < 12 + H(i, 1) * 50) return false; o.position.copy(at(H(i, 2), 1.5 + H(i, 3) * 16, G + .012)); o.rotation.y = i; o.scale.setScalar(.7 + H(i, 4)); }); return st;
    },
    update(t, E, st, k) {
      const mx = [40, 50, 62][k], w = K(t, [[0, 10], [16, 17], [32, mx * .7], [46, mx], [62, mx * .9], [68, mx * .45], [74, mx * .8], [84, mx * .6]]), gu = 1 + .22 * Math.sin(t * .9) + .13 * Math.sin(t * 2.7); E.wind = w; const rev = E.rev = t > 70 ? -1 : 1, a = w / 60; E.storm(1, [.40, .42, .45], [.58, .63, .68], .55); E.u.uFogD.value = .005 + a * .022 * gu; E.u.uFogC.value.set(.34, .36, .38); E.rain(.4 + a, w * .42 * gu * rev, 3); E.bg.uWet.value = 1; E.bg.uSway.value = a * 5.5 * gu; E.post.uDrops.value = 1; E.shake = a * a * .45 * gu; const W = E.w; W.uBase.value = G + K(t, [[20, -.05], [50, .035], [84, .06]]); W.uAmp.value = .008; W.uTurb.value = 5; W.uFlow.value.set(rev * a * 2, .2); W.uBd.value.set(1, 0);
      const P = E.puff; for (let i = 0; i < 46; i++) { const c = (t * w / 38 * (.7 + .5 * H(i, 1)) + H(i, 2)) % 1, p = (c - .5) * 60 * rev; P.add(p, G + .8 + H(i, 3) * 2.5, -4 - H(i, 4) * 26, 3.5 + 5 * H(i, 5), i + t * .4, i % 4, .8, .85, .9, .17 * a * gu * Math.sin(c * PI)); }
      const f = S(46, 47.8, t) * (k ? 1 : 0), T = st.tr, tp = at(.40, 8.5, G); T.visible = f > 0; { const an = lerp(1.35, .10, f * f); T.position.set(tp.x - 3.4 + Math.cos(an) * 4.2, G + .5 + Math.sin(an) * 4.2, tp.z); T.rotation.set(0, 0, an); } const f2 = S(56, 57.6, t) * (k == 2 ? 1 : 0), t2 = at(.55, 10, G); st.tr2.visible = f2 > 0; { const an = lerp(1.35, .08, f2 * f2); st.tr2.position.set(t2.x + 2 - Math.cos(an) * 3, G + .4 + Math.sin(an) * 3, t2.z); st.tr2.rotation.set(0, 0, -an); }
      if (f > .9 && t < 52) for (let i = 0; i < 16; i++) { const q = (t - 47.6) / 4; if (q > 0) P.add(T.position.x + (H(i, 1) - .5) * 7 + q * 3, G + .4 + q, T.position.z + (H(i, 2) - .5) * 3, 1 + q * 2, i, i % 4, .6, .62, .62, .4 * (1 - q)); }
      const c = S(50, 52, t); st.p.forEach((p, i) => { p.rotation.z = Math.sin(t * 4 + i) * a * .03 + [-.02, -.09, -1.38][k] * (i == 0 ? c * c : c * .05); }); st.w.upd(c * [.05, .3, 1][k], a * 2 * gu, t);
      st.b.forEach((m, i) => { const s = 14 + i * 9, c2 = clamp((t - s) / 6), p = at(.36 + i * .05, 5 + i * 1.6, G); m.position.set(p.x + c2 * 26 + (c2 ? 0 : 0), G + m.dim[1] * .5 + Math.abs(Math.sin(c2 * 16)) * .8 * (1 - c2), p.z); m.rotation.set(0, i, c2 * -22); m.visible = c2 < 1; }); E.u.uFlash.value = flash(t, [36, 59], .5);
    },
    gauges: (t, k, E) => [{ l: '平均風速', v: Math.round(E.wind || 0), u: 'm/s' }, { l: '最大瞬間風速', v: Math.round((E.wind || 0) * 1.5), u: 'm/s' }],
    audio: (t, k, E) => ({ wind: clamp((E.wind || 0) / 50), rain: .7, rumble: .15, crack: t > 45 && t < 53 && k ? .8 : 0 })
  },
  hail: {
    name: '雹(ひょう)', sub: '晴れた街に突然、氷のかたまりが降る', pano: 'hail', dur: 64, lvName: '雹の直径', levels: ['1cm', '3cm', '5cm超'], def: 2, sun: [.56, .3], sunI: .5, clock: [[0, 0], [64, 22]], cu: '分',
    cams: [[0, .60, .47, 84], [12, .64, .50, 80], [19, .70, .535, 58], [26, .728, .528, 34], [34, .728, .520, 29], [40, .742, .532, 29], [45, .722, .535, 40], [52, .70, .54, 62], [64, .66, .52, 80]],
    phases: [[0, '急な天気の変化', '青空が一転して黒い雲に覆われ、冷たい風が吹く。', 'すぐに頑丈な建物の中へ。軒下や木の下は不十分。', 2],
    [13, '降り始め', '大粒の雨に混じって氷が落ちてくる。', '屋外にいたら、かばんや上着で頭を守りながら屋内へ。', 3],
    [22, '激しい降雹', '直径5cmの雹は時速100kmほどで落ち、窓や車のガラスを割る。', '窓から離れ、カーテンを閉める。車なら安全な場所に止め、毛布などで身を守る。', 4],
    [44, '一面の氷', '道路は氷の粒で滑りやすく、農作物や屋根、太陽光パネルに被害が出る。', '車はスリップに注意。割れたガラスに触れない。', 3]],
    async build(E) {
      const st = {}, g = new THREE.IcosahedronGeometry(1, 1); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = new V3().fromBufferAttribute(p, i); v.multiplyScalar(.86 + .28 * H(Math.round(v.x * 9) * 31 + Math.round(v.y * 9) * 7 + Math.round(v.z * 9), 2)); p.setXYZ(i, v.x, v.y, v.z); } smoothN(g); const N = E.mobile ? 1500 : 2600;
      E.inst(g, E.std({ color: 0xe9f1f6, roughness: .3, envMapIntensity: .55 }), N, (i, t, o) => { const t0 = 14 + 30 * Math.pow(H(i, 1), .8) + (i % 7) * .05, a = t - t0; if (a < -.5) return false; const r0 = [.006, .016, .031][E.k] * (.7 + .6 * H(i, 2)), r = 1.3 + 13 * Math.pow(H(i, 3), .75), u = .35 + H(i, 4) * .5, P = at(u, r, G); let y, x = 0; if (a < 0) { y = -a * [14, 22, 32][E.k]; } else { const T1 = .38 + .2 * H(i, 5), T2 = .2; const h1 = 1.225 * T1 * T1; if (a < T1) { y = 4.9 * a * (T1 - a); x = a; } else if (a < T1 + T2) { const b = a - T1; y = 4.9 * b * (T2 - b); x = T1 + b * .6; } else { y = 0; x = T1 + T2 * .6; } } const an = i * 2.4; o.position.set(P.x + Math.cos(an) * x * .9, G + r0 * .8 + y, P.z + Math.sin(an) * x * .9); o.rotation.set(i, i * 2 + x * 9, x * 12); o.scale.setScalar(r0); });
      st.D = [0, 1, 2].map(k => hailDamage(E, k)); const C = st.C = await E.car('carg', { yaw: .302, bri: .95, dmg: st.D[2] }); // 車の上で跳ねる雹
      E.inst(g, E.std({ color: 0xe9f1f6, roughness: .3, envMapIntensity: .55 }), 110, (i, t, o) => { const hv = E.hv; if (!hv || H(i, 60) > hv) return false; const q = t * 1.7 + H(i, 61), n = Math.floor(q), a = (q - n) / 1.7, j = i + n * 131, D = st.D[2], Q = i % 5 < 3 ? D.hood : i % 5 == 3 ? D.glass : D.roof, c = D.qd(Q, H(j, 62), H(j, 63)), p = C.pt(c[0] / 800, c[1] / 480).add(C.home), r0 = [.006, .016, .031][E.k] * (.7 + .6 * H(j, 64)), v = [14, 22, 32][E.k], th = .12, an = H(j, 65) * 6.3; if (a < th) { p.y += (th - a) * v; p.x -= (th - a) * 1.5; } else { const b = a - th; p.y += b * (1.6 + 1.6 * H(j, 66)) - 4.9 * b * b; p.x += Math.cos(an) * b * 1.3; p.z += Math.sin(an) * b * 1.3; if (p.y < G + .02) return false; } o.position.copy(p); o.scale.setScalar(r0); o.rotation.set(j, a * 14, j * 2); });
      return st;
    },
    update(t, E, st, k) {
      const s = S(3, 13, t), hv = S(14, 20, t) * (1 - S(42, 48, t)); E.storm(s, [.36, .38, .42], [.55, .60, .66], .65); E.u.uFogD.value = s * .004 + hv * .009; E.u.uFogC.value.set(.42, .45, .48); E.bg.uSway.value = s * 1.4; E.bg.uWet.value = S(13, 20, t) * .9; E.rain(hv * .45 + .15 * S(12, 15, t) * (1 - S(48, 56, t)), 1.5, 1); const r = E.drops.snow.un; E.snow(hv * .6, 1.2, .6, -[15, 22, 30][k]); r.uSize.value = [.012, .024, .04][k]; r.uCol.value.set(1.3, 1.35, 1.4); r.uAl.value = .85; E.bg.uSnow.value = S(24, 48, t) * [.42, .40, .36][k]; E.bg.uSnTop.value = .5; E.shake = hv * .05 * (1 + k);
      const P = E.puff; if (hv > 0) for (let i = 0; i < 40; i++) { const c = (t * 2.2 + H(i, 1)) % 1, n = Math.floor(t * 2.2 + H(i, 1)), p = at(.38 + H(i + n * 13, 2) * .45, 3 + H(i + n * 7, 3) * 16, G + .1); P.add(p.x, p.y, p.z, .25 + c * .5, i, i % 4, .9, .95, 1, .22 * hv * (1 - c)); } E.u.uFlash.value = flash(t, [9, 17, 29, 40], .7); E.hv = hv; const C = st.C, D = st.D[k]; C.un.uDnt.value = D.dnt; C.un.uCrk.value = D.crk; C.un.uDmg.value = K(t, [[15, 0], [22, .14], [44, 1]]); C.G.position.set(C.home.x + Math.sin(t * 23) * .003 * hv, G + Math.sin(t * 31) * .004 * hv * k, C.home.z); { const g = (a, b) => { const p = C.pt(a, b).add(C.home); p.y = G + .02; return p; }, A = g(.36, .94), B = g(.085, .655), D2 = g(.93, .83), md = (p, q, f) => p.clone().lerp(q, f), M = B.clone().add(D2).sub(A); for (const [p, r] of [[A, .42], [B, .42], [D2, .42], [md(A, D2, .35), .55], [md(A, D2, .7), .55], [md(A, B, .3), .5], [md(A, B, .6), .55], [md(A, M, .3), .8], [md(A, M, .55), .9], [md(D2, M, .4), .8]]) E.shL.push([p.x, p.y, p.z, r, 0]); }
    },
    gauges: (t, k, E) => [{ l: '落下速度', v: t < 14 ? '—' : E.hv < .05 ? '0' : ['50', '80', '110'][k], u: t < 14 ? '' : 'km/h(目安)' }, { l: '被害', v: t < 18 ? 'なし' : k == 0 ? '葉・農作物' : t < 23 ? '車のへこみ' : k == 1 ? 'へこみ・ガラスに傷' : 'ガラスの破損', u: '' }],
    audio: (t, k, E) => ({ rain: .2 + .3 * (E.hv || 0), hail: (E.hv || 0) * (.5 + .25 * k), wind: S(3, 13, t) * .35, thunder: [9, 17, 29, 40] })
  },
  snow: {
    name: '豪雪', sub: '一晩で街が雪に埋もれる', pano: 'city', dur: 80, lvName: '積雪の深さ', levels: ['30cm', '1m', '2m'], def: 1, sun: [.6, .2], sunI: .3, clock: [[0, 0], [80, 1080]], cu: '分',
    cams: [[0, .68, .5, 84], [22, .66, .52, 80], [44, .55, .5, 82], [60, .74, .51, 82], [80, .66, .5, 84]],
    phases: [[0, '降り始め', '湿った雪が路面を覆い始める。都市部では数cmで交通が乱れる。', '不要な外出を控える。車には冬用タイヤ・スコップ・毛布を。', 2],
    [18, '視界不良', '吹雪で周囲が真っ白になり、方向が分からなくなる(ホワイトアウト)。', '運転中なら無理をせず、安全な場所に避難して待つ。', 3],
    [36, '立ち往生', '車が動けなくなる。排気口が埋まると、車内に一酸化炭素が流れ込む。', 'エンジンを切る。かけるなら排気口まわりを何度も除雪する。', 4],
    [54, '埋もれる街', '屋根の雪は1平方mで数百kgになることも。倒壊や落雪が起きる。', '除雪は必ず2人以上で。命綱とヘルメットを着ける。', 5],
    [70, '孤立', '物流が止まり、停電や断水で集落が孤立する。', '食料・水・暖房を備蓄し、不要な外出をしない。', 5]],
    async build(E) { const st = {}; st.c = [await mesh(E, 'covered_car', 1), await mesh(E, 'covered_car', 1)]; return st; },
    update(t, E, st, k) {
      const hm = [.3, 1, 2][k], h = hm * K(t, [[4, 0], [30, .3], [60, .8], [80, 1]]), bl = S(14, 24, t) * (1 - .55 * S(62, 78, t)), gu = .6 + .4 * Math.sin(t * .7) * Math.sin(t * .31 + 1), dk = S(20, 50, t) * (1 - S(62, 78, t)); E.storm(1, [.78, .80, .84], [.92 - .22 * dk, .95 - .2 * dk, 1 - .16 * dk], .6); E.u.uFogD.value = .003 + bl * .030 * gu; E.u.uFogC.value.set(.74 - .26 * dk, .77 - .26 * dk, .81 - .25 * dk); E.u.uSkyFog.value = .3 + .6 * bl; E.bg.uSnow.value = S(2, 26, t); E.bg.uSnowH.value = h; E.bg.uSnTop.value = .9 + h; E.bg.uSnowObj.value = Math.min(.55, h * .7); E.bg.uSway.value = bl * 1.2 * gu; E.snow(.35 + .65 * bl, 1 + bl * 9 * gu, 1 + bl * 3, -1.6); const r = E.drops.snow.un; r.uSize.value = .032; r.uCol.value.set(1.5, 1.55, 1.65); r.uAl.value = .9; E.post.uDrops.value = .25 * bl;
      E.eye.y = Math.max(0, h - .75) * .9; st.c.forEach((c, i) => { const p = at([.655, .72][i], [8.5, 13][i], G); c.position.set(p.x, G + .7, p.z); c.rotation.y = [.9, .75][i]; c.sh = 1.6; });
      const P = E.puff; for (let i = 0; i < 40; i++) { const c = (t * .22 * (1 + bl * 2) + H(i, 1)) % 1, y = G + h + .3 + H(i, 3) * 2.5; P.add((c - .5) * 50, y, -5 - H(i, 4) * 25, 4 + 5 * H(i, 5), i + t * .2, i % 4, .95, 1, 1.05, .22 * bl * gu * Math.sin(c * PI)); } E.h = h; E.bl = bl;
    },
    gauges: (t, k, E) => [{ l: '積雪', v: Math.round((E.h || 0) * 100), u: 'cm', depth: E.h, snow: 1 }, { l: '見通し', v: (E.bl || 0) > .7 ? '50m未満' : (E.bl || 0) > .3 ? '200m' : '1km以上', u: '' }],
    audio: (t, k, E) => ({ wind: .15 + (E.bl || 0) * .8 })
  },
  avalanche: {
    natural: 1, cont: 1, name: '雪崩', sub: '雪山の斜面が一気に崩れ落ちる', pano: 'alps', dur: 72, lvName: '種類', levels: ['全層', '表層', '大規模表層'], def: 1, sun: [.60, .24], sunI: .9, clock: [[0, 0], [72, 6]], cu: '分',
    cams: [[0, .60, .46, 70], [12, .60, .455, 58], [24, .60, .465, 70], [36, .60, .48, 80], [54, .60, .49, 82], [72, .60, .485, 82]],
    phases: [[0, '静かな雪山', '大量の新雪が古い雪の上に積もっている。急な斜面ほど危ない。', '雪庇・亀裂・小さな雪の落下を見たら、斜面に近づかない。', 3],
    [10, '亀裂が走る', '斜面を横切る割れ目。雪の板が、下の弱い層の上を滑り出す。', '流れの真横へ、できるだけ早く離れる。', 5],
    [18, '流下', '表層雪崩は時速100〜200km、全層雪崩は時速40〜80kmで迫る。', '仲間が巻き込まれたら、消えた地点を目で追い続ける。', 5],
    [34, '巻き込まれる', '雪煙の爆風と雪の塊に呑まれる。上下の感覚もなくなる。', '泳ぐように浮上を試み、止まる前に口の前へ手で空間を作る。', 5],
    [50, 'デブリの堆積', '止まった雪はコンクリートのように締まり、自力では動けない。', '救助は時間との勝負。約15分を過ぎると生存率が急に下がる。', 5]],
    async build(E) { const st = {}, bo = await E.model('namaqualand_boulder_03'); E.inst(bo.g, E.std({ color: 0xb4bcc6, normalMap: bo.m.normalMap, normalScale: new THREE.Vector2(1.8, 1.8), roughness: 1 }), 260, (i, t, o) => { const u = .6 + (H(i, 1) - .5) * .42, r = 3.2 + 34 * H(i, 2) ** 1.3, t0 = [46, 38, 37][E.k] + H(i, 3) * 3 - r * .04; if (t < t0) return false; if (E.k == 0 && i % 2) return false; const f = S(0, 2.5, t - t0), s = (.10 + .30 * H(i, 4) ** 2) * (1 + .5 * E.k); o.position.copy(at(u, r + (1 - f) * 16, G + .30 + s * .5 + (1 - f) * 1.4 * Math.abs(Math.sin(f * 14 + i)))); o.rotation.set(i + f * 6, i * 2, f * 7); o.scale.setScalar(s * .75); }); return st; },
    update(t, E, st, k) {
      const b = E.bg, u = E.u, uu = .6, wid = [.022, .032, .055][k], t0 = 12, arr = [44, 36, 34][k]; const fr = t > t0 ? K(t, [[t0, .425], [t0 + 8, .445], [arr - 4, .478], [arr, .53], [arr + 4, .78]]) : 0; E.path(0, [[uu - .004, .452, wid * .5], [uu - .006, .466, wid * 1.5], [uu, .485, wid * 3.4], [uu, .53, wid * 6.5], [uu, .78, .45]], fr, .55 * S(arr - 1, arr + 5, t), 2, .008);
      const sc = [.6, 1, 1.5][k]; surge(E, t, st['s' + k] ??= { t0, dur: arr - t0 + 5, u: uu, v0: .43, v1: .478, wid: wid * 1.1, col: k == 0 ? [.62, .64, .67] : [.70, .72, .75], shade: i => .75 + .4 * H(i, 9), rate: (E.mobile ? 20 : 32) * (k ? 1 : .6), life: 17, size: .19 * sc, rise: k ? .02 : .006, a: k ? .92 : .7 });
      const eng = S(arr - 1, arr + 1, t) * (1 - S(arr + 8, arr + 18, t)) * (k ? 1 : .55); u.uFogC.value.set(.80, .84, .90); u.uFogD.value = eng * .9 + .003 * S(arr, arr + 5, t) * (1 - S(60, 72, t)); u.uSkyFog.value = eng; u.uDark.value = 1 - .45 * eng; E.shake = S(t0 + 6, arr, t) * (1 - S(arr + 6, arr + 12, t)) * [.4, .7, 1][k]; E.snow(eng + .15 * S(arr, arr + 3, t) * (1 - S(58, 70, t)), 8 * eng + .6, 5 * eng, -1.2); E.drops.snow.un.uCol.value.set(1.4, 1.45, 1.5); E.drops.snow.un.uSize.value = .035; E.fr = clamp((t - t0) / (arr - t0)); u.uOver.value = 0; E.pf.uAmb.value.set(.88, .92, 1); E.pf.uSunC.value.set(.62, .60, .56);
    },
    gauges: (t, k, E) => [{ l: '雪崩の速さ', v: t < 12 ? '—' : t > 50 ? '0' : ['40〜80', '100〜200', '200前後'][k], u: t < 12 ? '' : 'km/h' }, { l: '埋没からの時間', v: t < [46, 40, 38][k] ? '—' : ((t - [46, 40, 38][k]) * .55).toFixed(0), u: t < [46, 40, 38][k] ? '' : '分' }],
    audio: (t, k) => ({ wind: .15 + S(26, 36, t) * (1 - S(44, 54, t)) * .9, rumble: S(12, 34, t) * (1 - S(42, 52, t)), crack: t > 11.5 && t < 14 ? .8 : 0 })
  },
  shallow: {
    natural: 1, cont: 1, name: '表層崩壊', sub: '豪雨で道路わきの斜面が崩れる', pano: 'cut', dur: 68, lvName: '崩壊の規模', levels: ['小規模', '中規模', '大規模'], def: 1, sun: [.58, .28], sunI: .2, clock: [[0, 0], [68, 40]], cu: '分',
    cams: [[0, .26, .47, 80], [16, .26, .455, 70], [28, .26, .465, 76], [40, .26, .49, 82], [68, .27, .49, 84]],
    phases: [[0, '長雨と豪雨', '地面にしみ込んだ雨で、厚さ0.5〜2mほどの表土がゆるんでいる。', '土砂災害警戒区域に住む人は、早めに避難する。', 3],
    [14, '前兆', '斜面から濁った水が噴き出し、小石がぱらぱら落ちる。木がきしむ。', 'すぐに斜面から離れる。前兆がないまま崩れることも多い。', 4],
    [27, '崩壊', '表土が木ごと滑り落ちた。崩れてから届くまで、わずか数秒。', '斜面と反対側の、2階以上の部屋へ。', 5],
    [36, '道路を埋める', '土砂が道路をふさぎ、車や家を押しつぶす。', '崩れた土砂に近づかない。続けて崩れるおそれがある。', 5],
    [54, '崩壊の跡', '茶色い地肌がむき出しになる。雨がやんでも崩れることがある。', '通報して離れる。避難指示が解除されるまで戻らない。', 5]],
    build: E => slideBuild(E, { u: .262, w: .16, r0: 4.5, r1: 15, tr: 9 }),
    update(t, E, st, k) {
      const b = E.bg, rn = K(t, [[0, .75], [40, 1], [54, .6], [68, .35]]), w = [.030, .052, .085][k], u = .262, g = S(27, 32.5, t); wetStorm(E, rn, t); E.path(0, [[u + .006, .398, w * .16], [u + .003, .415, w * .72], [u - .003, .445, w * .98], [u, .485, w * .95], [u, .492, w * .9]], t > 26.5 ? .60 : 0, -.7 * g, 3, .004, S(27, 33, t) * 1.3, 0, 0, g * g * .09); b.uMat.value[0].set(1.5, 1.4, 1.3);
      const f = t > 28 ? K(t, [[28, .455], [31, .52], [34, [.555, .60, .68][k]], [68, [.56, .61, .70][k]]]) : 0; E.path(1, [[u, .462, w * .5], [u, .485, w * 1.2], [u - .002, .52, w * 1.7], [u, .57, w * 2.3], [u, .74, w * 3.2]], f, [.7, 1.1, 1.5][k], 0, .02, 0, Math.min(t, 40) * .12, .12); b.uMat.value[1].set(1.45, 1.35, 1.25);
      E.path(2, [[u + .01, .43, .002], [u + .012, .45, .003], [u + .008, .47, .004], [u + .01, .49, .006], [u + .01, .53, .015]], t > 14 && t < 29 ? K(t, [[14, .43], [20, .53]]) : 0, 0, 4, .01); b.uMat.value[2].set(.8, .55, .32);
      st.upd(t, k, 28); const P = E.puff, r = E.p.dist(u, .47); emit(t, 27.2, 33, 22, 7, (i, a, q) => { const p = surf(E, u + (H(i, 1) - .5) * w * 2.4, .44 + H(i, 2) * .05), s = p.length() * .22 * (.4 + 1.2 * Math.sqrt(q)); P.add(p.x * (1 - a * .03), p.y + a * .2, p.z * (1 - a * .03), s, H(i, 3) * 6, i % 4, .40, .32, .23, .42 * S(0, .08, q) * (1 - q)); });
      E.shake = S(26.5, 28, t) * (1 - S(33, 38, t)) * (.35 + .25 * k);
    },
    gauges: (t, k) => [{ l: '崩れた土砂', v: t < 27 ? '0' : Math.round([80, 600, 3500][k] * S(27, 34, t) / 10) * 10, u: 'm³(想定)' }, { l: '24時間の雨量', v: Math.round(K(t, [[0, 210], [40, 290], [68, 310]])), u: 'mm' }],
    warn: t => t < 14 ? 'レベル3 土砂災害警報' : t < 27 ? 'レベル4 土砂災害危険警報' : 'レベル5 土砂災害特別警報',
    audio: (t, k) => ({ rain: K(t, [[0, .7], [40, .9], [68, .4]]), rumble: S(26, 28, t) * (1 - S(33, 40, t)) * .9, crack: t > 16 && t < 34 ? .4 + .4 * S(26, 28, t) : 0, wind: .15 })
  },
  deep: {
    natural: 1, cont: 1, name: '深層崩壊', sub: '山が深い岩盤ごと滑り落ちる', pano: 'hill', dur: 80, lvName: '崩壊の規模', levels: ['大規模', '巨大', '最大級'], def: 1, sun: [.55, .35], sunI: .2, clock: [[0, 0], [28, 600], [80, 660]], cu: '分',
    cams: [[0, .33, .45, 78], [18, .32, .42, 66], [30, .32, .43, 74], [44, .33, .47, 82], [80, .33, .475, 84]],
    phases: [[0, '記録的な大雨', '総雨量が数百mmを超え、水が岩盤の深くまでしみ込んでいる。', '山から離れた場所へ広域避難する。家の2階では助からない。', 4],
    [16, '山の変形', '山頂付近に亀裂と段差。地鳴りが響き、わき水が濁ったり止まったりする。', '異変に気づいたら通報し、できるだけ遠くへ。', 4],
    [28, '山体の崩落', '森が立ったまま動き出す。表土だけでなく、深い岩盤から一気に滑る。', '川沿い・谷の出口・山すそから離れる。', 5],
    [42, '土砂の到達', '膨大な土砂がふもとの畑、道路、集落を丸ごと埋める。', '規模が大きく、直前の避難では間に合わない。', 5],
    [60, '天然ダム', '土砂が川をせき止めると湖ができ、決壊すれば下流を土石流が襲う。', '下流の人も、川の水が急に減ったらすぐ高台へ。', 5]],
    build: E => slideBuild(E, { u: .335, w: .22, r0: 5, r1: 34, tr: 16 }),
    update(t, E, st, k) {
      const b = E.bg, u = .322, w = [.060, .085, .11][k], cre = S(16, 27, t) * .008, g = S(28, 41, t); wetStorm(E, K(t, [[0, .8], [36, .9], [60, .5], [80, .3]]), t); E.path(0, [[u + .008, .345, w * .18], [u + .004, .366, w * .66], [u - .004, .405, w * .98], [u, .44, w * 1.2], [u, .468, w * 1.2]], t > 15 ? .62 : 0, -4 * g, 3, .004, S(30, 42, t) * 1.2, 0, 0, cre + g * g * .13); b.uMat.value[0].set(1.45, 1.4, 1.35);
      const f = t > 31 ? K(t, [[31, .43], [38, .475], [44, .54], [48, [.57, .62, .72][k]], [80, [.575, .63, .74][k]]]) : 0; E.path(1, [[u, .435, w * .8], [u, .465, w * 1.4], [u, .5, w * 1.9], [u, .57, w * 2.6], [u, .76, .36]], f, [1.1, 1.6, 2.1][k] * S(31, 46, t), 0, .02, 0, Math.min(t, 50) * .1, .10); b.uMat.value[1].set(1.3, 1.25, 1.2);
      st.upd(t, k + 1, 38); const P = E.puff; emit(t, 28.5, 48, E.mobile ? 18 : 30, 13, (i, a, q) => { const tb = i / (E.mobile ? 18 : 30), v = lerp(.40, .50, S(2, 17, tb)) - H(i, 2) * .05, p = surf(E, u + (H(i, 1) - .5) * w * 2.6, v), r = p.length(), s = r * .20 * (.4 + 1.2 * Math.sqrt(q)); P.add(p.x * (1 - a * .012), p.y + r * .012 * a, p.z * (1 - a * .012), s, H(i, 3) * 6 + a * .03, i % 4, .50, .43, .35, .72 * S(0, .06, q) * (1 - q)); });
      { const fg = S(40, 48, t) * (1 - S(54, 72, t)); E.u.uFogD.value += .012 * fg; E.u.uSkyFog.value = .5 * fg; } E.shake = S(16, 20, t) * .07 + S(27, 31, t) * (1 - S(46, 56, t)) * (.5 + .25 * k);
    },
    gauges: (t, k) => [{ l: '崩壊土砂量', v: t < 28 ? '0' : Math.round([20, 150, 1000][k] * S(28, 44, t)), u: '万m³(想定)' }, { l: '総雨量', v: Math.round(K(t, [[0, 720], [30, 980], [80, 1100]])), u: 'mm' }],
    warn: t => t < 28 ? 'レベル4 土砂災害危険警報' : 'レベル5 土砂災害特別警報',
    audio: (t, k) => ({ rain: K(t, [[0, .75], [36, .85], [80, .35]]), rumble: S(15, 20, t) * .25 + S(27, 31, t) * (1 - S(46, 56, t)) * .85, crack: t > 17 && t < 46 ? .3 + .5 * S(27, 30, t) : 0, wind: .1 })
  },
  debris: {
    natural: 1, cont: 1, name: '土石流', sub: '沢の上流から岩と泥が押し寄せる', pano: 'gorge', leafy: 1, dur: 74, lvName: '規模', levels: ['小規模', '中規模', '大規模'], def: 1, sun: [.5, .2], sunI: .2, clock: [[0, 0], [74, 26]], cu: '分', lift: 1, up: 1.1,
    cams: [[0, .28, .5, 82], [14, .27, .55, 78], [30, .265, .485, 74], [40, .27, .51, 82], [56, .32, .53, 84], [74, .36, .53, 84]],
    phases: [[0, '沢の増水', '大雨で沢の水が濁り、流木が混じり始めた。', '沢や渓流のそばから離れる。', 3],
    [13, '前兆', '雨が続くのに水が急に減った。上流で土砂が沢をふさいでいる。土のにおい、山鳴り。', '今すぐ避難。流れに対して直角の方向へ、高い所へ。', 4],
    [29, '土石流の先端', '巨大な岩が先頭に集まり、地響きとともに時速20〜40kmで来る。', '沢を背にして逃げない。横方向へ。', 5],
    [38, '直撃', '岩・流木・泥水が一体となり、家も橋も壊していく。', '逃げ場がなければ、頑丈な建物の2階以上の山と反対側へ。', 5],
    [56, '繰り返す流れ', '一度で終わらず、第二波・第三波が続くことがある。', '収まっても沢に近づかない。救助は専門機関に任せる。', 5]],
    async build(E) {
      const st = { d: at(.264, 1).negate() }, bo = await E.model('namaqualand_boulder_03'), ro = await E.model('rock_07');
      // 泥の面(E.surfY)に、大きさに応じて沈めて乗せる。先頭ほど大きな岩が集まる
      const put = (o, n, col, size, sink, spin, ofs, w0, w1) => { const hh = o.dim[1] / 2, m = E.inst(o.g, E.std({ map: o.m.map, normalMap: o.m.normalMap, color: new THREE.Color(...col), roughness: .75 }), n, (i, t, q) => {
        const D = flowD(t), s = D - ofs(i); if (t < 31.5 || s > 9 || s < -34 || i > n * [.55, .8, 1][E.k]) return false; const d = st.d, l = (H(i, 3) - .5) * 2 * lerp(w0, w1, S(-26, -4, s)) + Math.sin(s * .12 + i) * .35, x = d.x * s - d.z * l, z = d.z * s + d.x * l; if (Math.hypot(x, z) < 1.7) return false;
        const sz = size(i) * [.72, 1, 1.25][E.k], y = E.surfY(x, z), mo = Math.sin(s * .9 + i * 2.3), h = hh * sz; if (y - G < h * .5) return false;
        q.position.set(x, y - h * (sink + .22 * H(i, 7) + .12 * mo), z); q.scale.setScalar(sz); const r = spin * s; q.rotation.set(r * (.5 + .5 * H(i, 5)) + mo * .15, i * 1.9 + s * .05, (H(i, 6) - .5) * .7 + mo * .12); }); m.sh = 0; return m; };
      const head = i => .5 + 3.2 * H(i, 1), tail = i => 3 + 168 * H(i, 1) ** 1.25;
      put(bo, 34, [.47, .52, .64], i => .22 + .36 * H(i, 4) ** 1.5, .22, .55, head, 1.4, 4);
      put(bo, 170, [.47, .52, .64], i => .12 + .32 * H(i, 4) ** 1.8, .30, .10, tail, 1.6, 5.5);
      put({ g: ro.g, dim: ro.dim, m: { map: E.T.conc, normalMap: ro.m.normalMap } }, 380, [.20, .19, .185], i => 1.0 + 3.0 * H(i, 4) ** 2, .26, .4, i => i < 120 ? head(i) * 1.3 : tail(i), 1.6, 5);
      st.tr = []; for (let i = 0; i < 8; i++) { const m = await mesh(E, i % 2 ? 'dead_tree_trunk' : 'dead_tree_trunk_02', i % 2 ? 1.5 : .8); m.i = i; m.sh = 0; st.tr.push(m); } return st;
    },
    update(t, E, st, k) {
      const w = E.w, d = st.d, Hm = [.45, 1.0, 1.3][k], P = E.puff, D = flowD(t), run = S(31.5, 35, t); wetStorm(E, 1, t); w.uBd.value.set(d.x, d.z); w.uSlope.value = .11; w.uBase.value = G + K(t, [[0, -.12], [10, .08], [13, .08], [17, -.2], [31, -.15], [38, .1], [74, .12]]); if (t < 31.5) w.uSlope.value = 0;
      w.uFront.value = D; w.uH.value = t > 31.5 ? Hm * (1 - .35 * S(46, 54, t) + .33 * S(57, 61, t) * (1 - S(66, 74, t))) : 0; w.uLen.value = 2.6; w.uCrest.value = Hm * .55 * (1 - .8 * S(-14, -3, D)); w.uAmp.value = .03 + run * .035 * (1 + k * .3);
      w.uWCol.value.set(.27, .21, .155); w.uGrit.value = run * .95; w.uTurb.value = 14; w.uFoam.value = lerp(.3, .07, run); w.uHF.value = .16; w.uRough.value = lerp(1.4, 2.4, run); const f = t < 31.5 ? 1 : 3.2 * lerp(1, .45, S(56, 74, t)); w.uFlow.value.set(d.x * f, d.z * f);
      // 先端で跳ね上がる泥
      if (t > 31.5 && t < 60) for (let i = 0; i < 90; i++) { const c = (t * 1.5 + H(i, 2)) % 1, s = Math.min(D, 7) - 5 * H(i, 3) ** 1.5 + c * 1.2, l = (H(i, 1) - .5) * 2 * lerp(1.8, 5, S(-26, -4, s)), x = d.x * s - d.z * l, z = d.z * s + d.x * l; if (Math.hypot(x, z) < 1.8) continue; P.add(x, E.surfY(x, z) + Math.sin(c * PI) * (.35 + .5 * H(i, 6)) * Math.sqrt(Hm), z, (.22 + .5 * c) * (.6 + .6 * H(i, 4)), H(i, 5) * 6, i % 4, .34, .265, .19, .5 * (1 - c) * S(0, .2, c) * (1 - .75 * S(2, 12, D))); }
      for (const m of st.tr) { const i = m.i, s = D - (4 + i * 17 + 8 * H(i, 1)), l = (H(i, 3) - .5) * 6, x = d.x * s - d.z * l, z = d.z * s + d.x * l; m.visible = s > -32 && s < 9 && Math.hypot(x, z) > 2.4; m.position.set(x, E.surfY(x, z) - m.dim[1] * .12, z); m.rotation.set(s * .05 + i, Math.atan2(d.x, d.z) + PI / 2 + (H(i, 6) - .5) * 1.3 + Math.sin(s * .1) * .2, Math.sin(s * .4 + i) * .07); }
      E.bg.uMud.value = S(36, 42, t); E.bg.uMudY.value = G + .1 + Hm; E.shake = S(16, 24, t) * .05 + S(29, 36, t) * (1 - .7 * S(48, 60, t)) * (.35 + .25 * k);
    },
    gauges: (t, k, E) => [{ ...gd(Math.max(0, E.waterY(0, 0) - G)), l: '足元の泥の深さ' }, { l: '土石流の速さ', v: t < 30 ? '—' : ['20', '30', '40'][k], u: t < 30 ? '' : 'km/h' }],
    warn: t => t < 13 ? 'レベル3 土砂災害警報' : t < 29 ? 'レベル4 土砂災害危険警報' : 'レベル5 土砂災害特別警報',
    audio: (t, k) => ({ rain: .75, water: K(t, [[0, .35], [12, .45], [16, .1], [29, .12], [38, .9], [74, .6]]), rumble: S(14, 20, t) * .2 + S(28, 36, t) * .8 * (1 - .5 * S(50, 74, t)), crack: t > 31 && t < 60 ? .8 : 0 })
  }
};
SC.x_sawa = { ...SC.debris, props: 1, name: '下流の沢' };
// 灰の積もった沢。雨で灰まじりの土石流になる
SC.x_deiryu = { ...SC.debris, props: 1, name: '灰の積もった沢', update(t, E, st, k) { SC.debris.update(t, E, st, k); E.bg.uAsh.value = .85; E.u.uSat.value *= .35; E.w.uWCol.value.set(.17, .165, .16); } };
const flowD = t => K(t, [[31.5, -34], [44, 54], [56, 104], [58, 113], [64, 148], [74, 172]]); // 土石流が進んだ距離(m)。泥の先端・岩・流木が同じ速さで動く
// 地上から階段と、エスカレーターの踏み段を流れ落ちる水。写真の段に合わせた形の上だけに描く
function cascade(E) {
  const X0 = 740, Y0 = 1420, WW = 340, HH = 300, c = document.createElement('canvas'); c.width = WW * 2; c.height = HH * 2; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); const pl = (p, close = 1) => { x.beginPath(); p.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo']((a - X0) * 2, (b - Y0) * 2)); if (close) x.closePath(); };
  x.fillStyle = '#f00'; pl([[966, 1706], [966, 1681], [984, 1681], [984, 1657], [1002, 1657], [1002, 1635], [1019, 1635], [1019, 1613], [1034, 1613], [1034, 1593], [1050, 1593], [1050, 1575], [1064, 1560], [1064, 1707]]); x.fill();
  x.fillStyle = '#0f0'; pl([[806, 1682], [848, 1642], [888, 1600], [948, 1562], [990, 1525], [1064, 1458], [1064, 1478], [1000, 1545], [955, 1605], [905, 1652], [858, 1674]]); x.fill();
  x.strokeStyle = '#000'; for (const [w, p] of [[13, [[760, 1592], [945, 1581]]], [13, [[944, 1582], [1066, 1456]]], [13, [[852, 1590], [852, 1712]]], [8, [[958, 1575], [958, 1655]]], [8, [[1038, 1488], [1038, 1556]]]]) { x.lineWidth = w * 2; pl(p, 0); x.stroke(); }
  const tx = new THREE.CanvasTexture(c); tx.flipY = false; const h = 1.6, q = .195 / .31, z0 = 9.27, N = 40, pos = [], uv = [], id = [];
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const a = i / N, b = j / N, u = (X0 + a * WW - 1000) / 6144, v = (Y0 + b * HH) / 3072, D = dir(u, v), t = (-h - q * z0) / (D.y - q * D.z), fl = -h / Math.min(D.y, -1e-4), r = (t > 0 && t * D.z > z0 ? t : fl) * .985; pos.push(D.x * r, D.y * r, D.z * r); uv.push(a, b); if (i < N && j < N) { const k = j * (N + 1) + i; id.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id);
  const un = { uM: { value: tx }, uAm: { value: 0 }, uT: { value: 0 }, uCol: { value: new V3() } }, m = new THREE.Mesh(g, E.mat('varying vec2 vUv;varying vec3 vW;void main(){vUv=uv;vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', COMMON + `uniform sampler2D uM;uniform float uAm;uniform vec3 uCol;varying vec2 vUv;varying vec3 vW;
    void main(){vec2 m2=texture2D(uM,vUv).rg;float m=max(m2.r,m2.g);if(m<.02||uAm<=0.)discard;vec3 P=vW/.985;float sz=(P.z-${z0.toFixed(3)})/.31,st=floor(sz),f=fract(sz);
      float ph=(sz)*.31*1.18;float sp=uTime*(1.5+.5*m2.r);
      float j=(nz(vec2(P.x*.8,st*.23))-.5);f=fract(sz+j*.16);
      float a=nz(vec2(P.x*.5,ph*.06-uTime*.10)),b=nz(vec2(P.x*1.3+st*.03+sp*.02,ph*.12+sp*.30)),c=nz(vec2(P.x*3.1+st*.07,ph*.22+sp*.62)),e=nz(vec2(P.x*.45+st*.21,uTime*.25+st*.17));
      float hit=smoothstep(.30,.0,f)*.9+smoothstep(.78,1.,f)*.45;
      float cov=clamp(smoothstep(.95-uAm*1.2,1.25-uAm*1.05,a*.7+e*.3+.15*b),uAm*uAm*.93,1.);
      float wh=clamp((.18+hit*.75)*(.35+1.1*b)*(.55+.6*e)+smoothstep(.45,.85,b*.45+c*.55)*.55,0.,1.)*(.4+.6*uAm);
      vec3 col=uCol*uLight*2.9*(.62+.5*b+.1*c),fo=uLight*vec3(2.45,2.36,2.16)*(.62+.5*c);col=grade(mix(col,fo,wh))*lightAt(vW);col=fogit(col,length(vW-uEye));
      gl_FragColor=vec4(col,m*cov*clamp(.55+.45*wh+.3*uAm,0.,.97));}`, un, { transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  m.frustumCulled = false; m.renderOrder = 1; E.sc.add(m); return un;
}
function bomb(st, b, t, tr) { const a = t - b.t; if (a < 0) return null; if (a >= b.f) return tr ? null : b.p; const f = a / b.f, p = st.top.clone().lerp(b.p, f), D = st.top.length(); p.y += 4 * f * (1 - f) * D * .55; return p; }
function wetStorm(E, r, t) { E.storm(1, [.52, .54, .56], [.76, .79, .82], .66); E.u.uFogD.value = .0012 + .0022 * r; E.u.uFogC.value.set(.36, .38, .40); E.rain(r * .8, 1.2, .5); E.bg.uWet.value = .85; E.post.uDrops.value = .8 * r; }
function smokeFire(E, t, t0, u, r, g, s) { const P = E.puff; emit(t, t0, 999, 17, 15, (i, a, f) => { const p = at(u + (H(i, 1) - .5) * .06, r, G + 2.2), z = s * (.6 + 3.0 * Math.sqrt(f)); P.add(p.x + a * .9, p.y + a * 1.8 * (.8 + .4 * H(i, 2)) + 1, p.z, z * (.4 + .6 * g), H(i, 3) * 6 + a * .05, i % 4, .055, .05, .05, .90 * S(0, .08, f) * (1 - S(.6, 1, f)) * g); }); if (g > 0) for (let i = 0; i < 46; i++) { const gi = S(H(i, 6) * .6, H(i, 6) * .6 + .4, g), p = at(u + (H(i, 1) - .5) * .088, r * (.955 + .04 * H(i, 2)), G), z = s * (.20 + .62 * H(i, 3) ** 2) * gi * (.8 + .2 * Math.sin(t * 7 + i * 1.7)), lv = i % 3 ? H(i, 5) * .7 : 1 + H(i, 5) * 3.6; if (gi > .02) P.add(p.x, p.y + lv + z * .42, p.z, z, i * .37, 0, 1, 1, 1, .9, 1); } }
const roofY = (E, u) => { const q = surf(E, u, .46), r = Math.hypot(q.x, q.z); let v = .46; while (v > .15 && E.p.dist(u, v) * Math.cos((.5 - v) * PI) < r * 2) v -= .004; return Math.min(16, Math.tan((.5 - v) * PI) * r); };
// 外壁の裂け目から見える室内 (空が抜けて見えないようにする)
function backing(E, u, w) { const n = 24, P = [], U = [], I = []; for (let i = 0; i <= n; i++) { const a = u - w + 2 * w * i / n, r = Math.max(...[-.012, 0, .012].flatMap(d => [.44, .46, .48].map(v => { const q = surf(E, a + d, v); return Math.hypot(q.x, q.z); }))) * 1.10, b = at(a, r, 0), h = roofY(E, a) - G - .7; P.push(b.x, 0, b.z, b.x, Math.max(1, h), b.z); U.push(i * .5, 0, i * .5, h * .3); if (i < n) { const k = i * 2; I.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const m = new THREE.Mesh(g, E.std({ map: E.bg.uRub.value, color: 0x4d443c, side: THREE.DoubleSide, roughness: 1, envMapIntensity: .5 })); m.position.y = G; m.frustumCulled = false; m.visible = false; E.sc.add(m); const H0 = P[Math.floor(n / 2) * 6 + 4]; m.up = (d, f = 1) => { m.visible = d > .1; m.scale.y = Math.max(.1, (H0 - d * 1.35) * .80 / H0); if (f < 1) g.setDrawRange(Math.round(n * (1 - f) / 2) * 6, Math.round(n * f) * 6); else g.setDrawRange(0, n * 6); }; return m; }
// --- 屋内の地震 (天井の落下・停電・柱の破壊) ---
// (x,z)の真下にある床や座席の高さ
const floorAt = (E, x, z) => { const u = Math.atan2(x, -z) / (2 * PI) + .5, r = Math.hypot(x, z); for (let v = .97; v > .505; v -= .006) { const q = dir(u, v).multiplyScalar(E.p.dist(u, v)); if (Math.hypot(q.x, q.z) >= r) return q.y; } return E.p.ground; };
const grain = rough => { const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); x.fillStyle = '#d8d6d0'; x.fillRect(0, 0, n, n); for (let i = 0; i < (rough ? 9000 : 2500); i++) { const v = 120 + 130 * H(i, 1) | 0, r = rough ? .6 + 2.6 * H(i, 4) ** 5 : .5 + H(i, 4); x.fillStyle = `rgba(${v},${v - 2},${v - 8},${rough ? .5 : .16})`; x.beginPath(); x.arc(H(i, 2) * n, H(i, 3) * n, r, 0, 7); x.fill(); } for (let i = 0; i < 26; i++) { const g = x.createRadialGradient(0, 0, 1, 0, 0, 1); x.save(); x.translate(H(i, 5) * n, H(i, 6) * n); const r = 20 + 50 * H(i, 7); x.scale(r, r); g.addColorStop(0, `rgba(70,66,58,${.05 + .13 * H(i, 8)})`); g.addColorStop(1, 'rgba(70,66,58,0)'); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
export async function ceiling(E, o) {
  const [nx, nz] = o.n, N = nx * nz, d = new Uint8Array(N), T = new THREE.DataTexture(d, nx, nz, THREE.RedFormat); T.minFilter = T.magFilter = THREE.NearestFilter; T.unpackAlignment = 1; T.needsUpdate = true; const b = E.bg; b.uClT.value = T; b.uClN.value.set(nx, nz); b.uCl.value.set(o.x0, o.z0, o.cell, 1); b.uClK.value = o.slab ? 1 : 0;
  const cx = i => o.x0 + (i % nx + .5) * o.cell, cz = i => o.z0 + ((i / nx | 0) + .5) * o.cell, fl = Float32Array.from({ length: N }, (_, i) => o.flat ? o.flat(cx(i), cz(i)) : floorAt(E, cx(i), cz(i))), S2 = o.split || 2, M = S2 * S2, tf = i => { const x = o.when(cx(i), cz(i), i, E.k); return x && Math.hypot(cx(i), cz(i)) > (o.near || 1.9) ? x : 1e9; }, w = o.cell / S2;
  const pc = E.inst(new THREE.BoxGeometry(1, 1, 1), E.std({ map: grain(o.slab), color: o.col, roughness: .95, envMapIntensity: .7 }), N * M, (j, t, q) => {
    const i = j / M | 0, p = j % M, t0 = tf(i), a = t - t0; if (a < 0) return false; const h0 = o.y - fl[i], ti = Math.sqrt(2 * h0 / 9.8), f = Math.min(a / ti, 1), g = S(0, .5, a - ti), ox = (p % S2 - (S2 - 1) / 2) * w, oz = ((p / S2 | 0) - (S2 - 1) / 2) * w, sp = 1 + f * .12 + g * (.35 + .5 * H(j, 3)), tl = (H(i, 5) - .5) * 1.7 * f, tn = (H(i, 6) - .5) * 1.7 * f, kt = o.tilt ?? 1, rs = o.th * .6 + H(j, 7) * (o.pile || .22);
    q.position.set(cx(i) + ox * sp + g * (H(j, 1) - .5) * .5, Math.max(fl[i] + rs, o.y - 4.9 * Math.min(a, ti) ** 2 - ox * tn - oz * tl), cz(i) + oz * sp + g * (H(j, 2) - .5) * .5); q.rotation.set(lerp(tl, (H(j, 8) - .5) * .8 * kt, g), g * (H(j, 9) - .5) * 1.2, lerp(tn, (H(j, 10) - .5) * .8 * kt, g)); q.scale.set(w * (.97 - .22 * H(j, 11)), o.th, w * (.97 - .22 * H(j, 12))); }); pc.sh = o.cell * .5;
  // 細かい破片
  const ch = await chunks(E, o.chips || 150, (i, t, q) => { const c = Math.floor(H(i, 1) * N), t0 = tf(c), a = t - t0 - H(i, 2) * .3; if (a < 0) return false; const h0 = o.y - fl[c], ti = Math.sqrt(2 * h0 / 9.8), f = Math.min(a, ti), g = S(0, .5, a - ti); q.position.set(cx(c) + (H(i, 3) - .5) * o.cell * (1 + g * 1.6), Math.max(fl[c] + .05, o.y - 4.9 * f * f), cz(c) + (H(i, 4) - .5) * o.cell * (1 + g * 1.6)); q.rotation.set(i + f * 6, i * 2, f * 7); q.scale.setScalar((o.slab ? .7 : .35) * (.4 + 1.6 * H(i, 5) ** 2)); }); ch.sh = 0;
  // 穴の縁から垂れ下がる鉄筋・下地の金具
  E.inst(new THREE.CylinderGeometry(1, 1, 1, 5).translate(0, -.5, 0), E.std({ color: o.slab ? 0x4a2c1c : 0x9a9c9e, metalness: .5, roughness: .6 }), o.rods || 120, (i, t, q) => { const c = Math.floor(H(i, 21) * N), a = t - tf(c); if (a < 0) return false; const e = i % 4, s = (H(i, 22) - .5) * o.cell, k = o.cell * .5; q.position.set(cx(c) + (e == 0 ? -k : e == 1 ? k : s), o.y + .08, cz(c) + (e == 2 ? -k : e == 3 ? k : s)); const sw = Math.sin(t * 3 + i) * Math.exp(-a * .25) * .4 + (H(i, 24) - .5) * .8; q.rotation.set(sw, 0, (H(i, 25) - .5) * .9 + sw * .5); const r = o.slab ? .009 : .012; q.scale.set(r, (.3 + .9 * H(i, 23) ** 2) * (o.slab ? 1 : 1.4), r); });
  return t => { for (let i = 0; i < N; i++) d[i] = t >= tf(i) ? 255 : 0; T.needsUpdate = true;
    const P = E.puff, dc = o.dust || [.40, .37, .33]; for (let i = 0; i < N; i++) { const t0 = tf(i), a = t - t0; if (a < 0 || a > 9) continue; const ti = Math.sqrt(2 * (o.y - fl[i]) / 9.8); for (let j = 0; j < 3; j++) { const b = a - (j ? ti : 0), L = j ? 8 : 3, f = b / L; if (b < 0 || f > 1) continue; const z = o.cell * (.6 + 2.0 * Math.sqrt(f)) * (.7 + .6 * H(i, 30 + j)), an = H(i, 33 + j) * 6.3, x = cx(i) + Math.cos(an) * b * .35 * Math.exp(-f), y = cz(i) + Math.sin(an) * b * .35 * Math.exp(-f); if (Math.hypot(x, y) < 1.2) continue; P.add(x, j ? fl[i] + z * .28 + b * .12 : o.y - b * 1.2, y, z, H(i, 36 + j) * 6 + b * .06, (i + j) % 4, dc[0], dc[1], dc[2], (o.da || .30) * S(0, .05, f) * (1 - f) ** 1.6); } } };
}
function quakeAmp(t, k) { const e = S(4, 5, t) * .12 + S(8.5, 12, t) * (1 - S(36, 50, t)) + S(66, 67, t) * (1 - S(69, 73, t)) * .3; return [e, e * [.45, .8, 1.25][k]]; }
function quakeVar(o) { return {  cont: 1, bare: 1, sky: false, dur: 84, lvName: '震度', levels: ['5強', '6強', '7'], def: 2, sunI: .3, clock: [[0, 0], [84, 84]], cu: '秒', ...o,
  update(t, E, st, k) { const [env, amp] = quakeAmp(t, k), u = E.u; E.amp = amp; E.shake = amp * 1.5; E.bg.uCrack.value = S(13, 38, t) * [.15, .5, .8][k] * (o.crack ?? 1);
    const ob = o.out[k], off = t > ob ? 1 : 0, fk = t > ob - 4 && t < ob ? (Math.sin(t * 13) > -.3 - .5 * Math.sin(t * 1.7) ? 1 : .25) : 1; E.off = off; u.uDark.value = off ? lerp(.05, o.em ?? .13, S(ob + .6, ob + 2.2, t)) : fk; u.uTorch.value = off * .95 * S(ob + 2, ob + 3.5, t); u.uFogC.value.set(.36, .34, .31); u.uFogD.value = S(14, 32, t) * .010 * (k + .4) * (1 - .6 * S(48, 80, t)) * (o.fog ?? 1); st.c?.(t); o.upd?.(t, E, st, k, env, amp); },
  gauges: (t, k, E) => [{ l: '現在の震度', v: E.amp < .02 ? '0' : E.amp < .12 ? '3' : E.amp < .3 ? '4' : E.amp < .42 ? '5弱' : E.amp < .6 ? '5強' : E.amp < .72 ? '6弱' : E.amp < 1.05 ? '6強' : '7', u: '' }, { l: '照明', v: t < o.out[k] - 4 ? '正常' : t < o.out[k] ? '点滅' : t > 900 ? '' : '停電', u: '' }],
  audio: (t, k, E) => ({ rumble: Math.min(1, E.amp * 1.1), crack: E.amp > .3 ? E.amp : 0, wind: 0 }) }; }

// --- 雹で傷つく車 ---
function hailDamage(E, k) {
  const W = 1600, Hh = 960, qd = (Q, a, b) => [0, 1].map(j => lerp(lerp(Q[0][j], Q[1][j], a), lerp(Q[3][j], Q[2][j], a), b)), px = p => [p[0] * 2, p[1] * 2];
  const glass = [[250, 70], [478, 82], [575, 168], [298, 172]], hood = [[302, 178], [586, 172], [698, 258], [527, 278]], roof = [[150, 51], [425, 66], [445, 70], [245, 64]];
  // へこみ: 面の傾き(R,G)と、できる時刻(B)
  const w2 = W / 2, h2 = Hh / 2, d = new Uint8Array(w2 * h2 * 4); for (let i = 0; i < w2 * h2; i++) { d[i * 4] = d[i * 4 + 1] = 128; }
  const nD = [0, 70, 130][k]; for (let i = 0; i < nD; i++) { const Q = i % 9 == 8 ? roof : hood, a = .04 + .92 * H(i, 1), b = .06 + .88 * H(i, 2), c = qd(Q, a, b), e = .02, ax = qd(Q, a + e, b).map((v, j) => (v - c[j]) / e), ay = qd(Q, a, b + e).map((v, j) => (v - c[j]) / e), R = (.020 + .034 * H(i, 3)) * [1, .8, 1.15][k], A = [ax[0] * R / 1.3, ax[1] * R / 1.3], B = [ay[0] * R / .85, ay[1] * R / .85], dt = A[0] * B[1] - A[1] * B[0], ex = Math.abs(A[0]) + Math.abs(B[0]) + 1, ey = Math.abs(A[1]) + Math.abs(B[1]) + 1, bt = Math.pow(i / nD, .85) * .96 + .02;
    for (let y = Math.floor(c[1] - ey); y <= c[1] + ey; y++) for (let x = Math.floor(c[0] - ex); x <= c[0] + ex; x++) { if (x < 0 || y < 0 || x >= w2 || y >= h2) continue; const dx = x - c[0], dy = y - c[1], p = (dx * B[1] - dy * B[0]) / dt, q = (A[0] * dy - A[1] * dx) / dt, r = Math.hypot(p, q); if (r > 1) continue; const sl = Math.sin(r * PI) * (r < .72 ? 1 : .7), n = Math.hypot(p, q) || 1, o = (y * w2 + x) * 4, al = 1 - S(.8, 1, r); if (al < .12 && d[o + 3] > 0) continue; d[o] = 128 + 127 * sl * p / n * al; d[o + 1] = 128 + 127 * sl * q / n * al; d[o + 2] = bt * 255; d[o + 3] = 60 + 195 * al; } }
  const dnt = new THREE.DataTexture(d, w2, h2); dnt.minFilter = dnt.magFilter = THREE.LinearFilter; dnt.needsUpdate = true;
  // ひび: 衝突点から放射状と同心円状に広がる (クモの巣状)
  const cv = document.createElement('canvas'); cv.width = W; cv.height = Hh; const x = cv.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, W, Hh); x.save(); x.beginPath(); for (const [i, p] of [[249, 69], [440, 72], [500, 96], [577, 166], [560, 175], [420, 178], [300, 171], [284, 158]].entries()) x[i ? 'lineTo' : 'moveTo'](...px(p)); x.closePath(); x.fillStyle = '#00f'; x.fill(); x.clip(); x.lineCap = 'round';
  const hits = [[], [[.62, .55, .55, .22], [.22, .35, .8, .12]], [[.52, .52, .18, .50], [.20, .66, .33, .34], [.80, .60, .46, .40], [.36, .24, .58, .32], [.70, .22, .68, .30], [.10, .30, .80, .24], [.60, .82, .88, .3]]][k];
  hits.forEach(([a, b, bt, size], hi) => { const P = (r, th) => px(qd(glass, a + Math.cos(th) * r / 1.35, b + Math.sin(th) * r / .8)), col = (v, r) => { const q = Math.min(.97, bt + r * .16), V = Math.round(255 * v); return `rgb(${V},${Math.round(V * (1 - q))},255)`; }, n = 19 + hi % 5, sp = [];
    for (let i = 0; i < n; i++) { let th = (i + (H(i, hi + 40) - .5) * .8) / n * 2 * PI; const L = size * (.35 + .75 * H(i, hi + 50)), pts = [[0, th]]; for (let j = 1; j <= 12; j++) { th += (H(i * 13 + j, hi + 60) - .5) * .10; pts.push([L * j / 12, th]); } sp.push([L, pts]); for (let j = 1; j <= 12; j++) { x.strokeStyle = col(.95 - .45 * j / 12, pts[j][0]); x.lineWidth = 3.0 - 1.7 * j / 12; x.beginPath(); x.moveTo(...P(...pts[j - 1])); x.lineTo(...P(...pts[j])); x.stroke(); } }
    const at2 = (i, r) => { const [L, p] = sp[(i + n) % n], q = Math.min(11.99, r / L * 12), j = q | 0; return lerp(p[j][1], p[j + 1][1], q - j); }; for (let g = 1; g < 15; g++) { const r = size * .72 * Math.pow(g / 14, 1.35) + .006; for (let i = 0; i < n; i++) { const m = sp[i][0], m2 = sp[(i + 1) % n][0]; if (r > Math.min(m, m2) || H(i * 17 + g, hi + 70) > .92 - .45 * g / 14) continue; const t1 = at2(i, r), t2 = at2(i + 1, r) + (i == n - 1 ? 2 * PI : 0); x.strokeStyle = col(.85 - .35 * g / 14, r); x.lineWidth = 2.3 - 1.0 * g / 14; x.beginPath(); x.moveTo(...P(r, t1)); x.lineTo(...P(r * (.93 + .05 * H(i, g)), (t1 + t2) / 2)); x.lineTo(...P(r * (.97 + .06 * H(i + 1, g)), t2)); x.stroke(); } }
    for (let i = 0; i < 260; i++) { const r = size * .16 * H(i, hi + 80) ** 1.6, c = P(r, H(i, hi + 90) * 2 * PI); x.fillStyle = col(.5 + .5 * H(i, 91), r); x.beginPath(); x.arc(c[0], c[1], .6 + 1.6 * H(i, 92), 0, 7); x.fill(); } });
  x.restore(); const crk = new THREE.CanvasTexture(cv); crk.flipY = false; crk.generateMipmaps = true; crk.minFilter = THREE.LinearMipmapLinearFilter; crk.anisotropy = 4; return { dnt, crk, hood, glass, roof, qd };
}
const glowTex = () => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 2, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.12, 'rgba(255,255,255,.75)'); g.addColorStop(.35, 'rgba(255,255,255,.18)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); };
const lampAt = (E, C, p, col, sz) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: col, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, depthTest: false })); m.position.copy(C.pt(...p)).multiplyScalar(.98); m.scale.setScalar(sz); m.renderOrder = 4; C.G.add(m); return m; };
async function slideBuild(E, o) {
  const st = {}, bo = await E.model('namaqualand_boulder_03'), tr = []; for (let i = 0; i < o.tr; i++) { const m = await mesh(E, i % 3 == 2 ? 'tree_stump_02' : i % 3 ? 'dead_tree_trunk' : 'dead_tree_trunk_02', i % 3 == 1 ? 1.9 : .95); m.visible = false; tr.push(m); } let T0 = 99, KK = 1;
  if (!o.noRock) E.inst(bo.g, E.std({ map: bo.m.map, color: new THREE.Color(.80, .78, .74) }), 120, (i, t, q) => { const early = i < 10, t0 = early ? 15 + i * 1.3 : T0 + H(i, 1) * 5; if (t < t0 || (!early && i > 50 + KK * 35)) return false; const u = o.u + (H(i, 2) - .5) * o.w * (.6 + .5 * KK), r = lerp(o.r0, o.r1, H(i, 3) ** (early ? .4 : 1)), f = S(0, 1, (t - t0) / (early ? 2.2 : 3.4)), s = early ? .035 + .04 * H(i, 4) : (.07 + .32 * H(i, 4) ** 3) * (.8 + .3 * KK), a = surf(E, u, .47), b = at(u, r, G + s * .5 + (early ? 0 : .35)); q.position.copy(a.multiplyScalar(.96).lerp(b, f)); q.position.y += Math.abs(Math.sin(f * 13 + i)) * (1 - f) * .4; q.scale.setScalar(s); q.rotation.set(i + f * 11, i * 2, f * 8); });
  st.upd = (t, k, t0) => { T0 = t0; KK = k; tr.forEach((m, i) => { const ti = t0 + .5 + H(i, 1) * 3.5, f = S(0, 3.2, t - ti); m.visible = f > 0; const u = o.u + (H(i, 2) - .5) * o.w * (.7 + .25 * k), r = lerp(o.r0 + 1.5, o.r1, H(i, 3)), a = surf(E, u, .472).multiplyScalar(.95), b = at(u, r, G + .55 + H(i, 5) * .4); m.position.copy(a.lerp(b, f)); m.position.y += Math.sin(f * PI) * .8; m.rotation.set(H(i, 6) * .5 * f, H(i, 7) * 6 + f, (H(i, 8) - .5) * .7 + (1 - f) * .5); }); }; return st;
}
function exitSign(E) { const c = document.createElement('canvas'); c.width = 256; c.height = 96; const x = c.getContext('2d'); x.fillStyle = '#0b8f4d'; x.fillRect(0, 0, 256, 96); x.fillStyle = '#eafff2'; x.fillRect(8, 8, 80, 80); x.font = '700 50px sans-serif'; x.textBaseline = 'middle'; x.fillText('非常口', 98, 50); x.fillStyle = '#0b8f4d'; x.fillRect(50, 18, 28, 62); x.fillStyle = '#eafff2'; x.fillRect(55, 23, 18, 57); x.strokeStyle = '#0b8f4d'; x.lineWidth = 7; x.lineCap = 'round'; x.beginPath(); x.moveTo(40, 38); x.lineTo(32, 55); x.lineTo(46, 64); x.lineTo(42, 78); x.moveTo(32, 55); x.lineTo(24, 68); x.lineTo(14, 68); x.moveTo(39, 40); x.lineTo(52, 48); x.moveTo(39, 40); x.lineTo(24, 44); x.stroke(); x.beginPath(); x.arc(45, 26, 6, 0, 7); x.fillStyle = '#0b8f4d'; x.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(.8, .3), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide })); E.sc.add(m); return m; }
function smoothN(g) { const p = g.attributes.position, n = g.attributes.normal, v = new V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); n.setXYZ(i, v.x, v.y, v.z); } }
function blockTex() { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#8d8b86'; x.fillRect(0, 0, 128, 64); for (let i = 0; i < 2600; i++) { const v = 90 + Math.random() * 90 | 0; x.fillStyle = `rgba(${v},${v},${v - 6},.35)`; x.fillRect(Math.random() * 128, Math.random() * 64, 2, 2); } x.strokeStyle = '#5c5a56'; x.lineWidth = 4; x.strokeRect(0, 0, 128, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
