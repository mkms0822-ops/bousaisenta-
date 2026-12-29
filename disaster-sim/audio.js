// 効果音はすべて合成音。実際の警報音(緊急地震速報など)は使っていない
import { clamp } from './engine.js';
export class Sound {
  constructor() { this.on = true; this.n = {}; }
  start() {
    if (this.c) { this.c.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const c = this.c = new A(); const m = this.m = c.createGain(); m.gain.value = 0; const cp = c.createDynamicsCompressor(); m.connect(cp); cp.connect(c.destination);
    const len = c.sampleRate * 4, w = c.createBuffer(1, len, c.sampleRate), b = c.createBuffer(1, len, c.sampleRate), wd = w.getChannelData(0), bd = b.getChannelData(0); let l = 0; for (let i = 0; i < len; i++) { wd[i] = Math.random() * 2 - 1; l = (l + .02 * wd[i]) / 1.02; bd[i] = l * 3.5; } for (let i = 0; i < 4000; i++) { const f = i / 4000; bd[i] = bd[i] * f + bd[len - 4000 + i] * (1 - f); }
    const lay = (k, buf, type, f, q, g, rate = 1) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const G = c.createGain(); G.gain.value = 0; s.connect(fl); fl.connect(G); G.connect(m); s.start(0, Math.random() * 3); this.n[k] = { G, fl, g }; };
    lay('rumble', b, 'lowpass', 90, .7, 2.6, .7); lay('rumble2', b, 'bandpass', 170, .8, 1.6); lay('wind', b, 'bandpass', 420, 1.1, 2.4); lay('howl', w, 'bandpass', 620, 9, .5); lay('rain', w, 'highpass', 2400, .3, .13); lay('rain2', w, 'bandpass', 900, .4, .10); lay('water', b, 'lowpass', 900, .3, 1.5, 1.3); lay('water2', w, 'bandpass', 1500, .5, .13); lay('fire', b, 'bandpass', 260, .5, 1.1); lay('creak', b, 'bandpass', 210, 14, 5.5, 1.1); lay('creak2', w, 'bandpass', 780, 26, .55);
    this.wb = w; this.last = 0;
  }
  hit(f, g, d, type = 'lowpass') { const c = this.c, s = c.createBufferSource(); s.buffer = this.wb; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; const G = c.createGain(), t = c.currentTime; G.gain.setValueAtTime(g, t); G.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(fl); fl.connect(G); G.connect(this.m); s.start(t, Math.random() * 3, d + .1); }
  set(a, t, playing, wall, under) {
    if (!this.c) return; const T = this.c.currentTime, s = (k, v) => { const n = this.n[k]; n.G.gain.setTargetAtTime(clamp(v || 0, 0, 1.3) * n.g, T, .12); }; const gust = .75 + .25 * Math.sin(wall * .9) * Math.sin(wall * .37 + 1);
    this.m.gain.setTargetAtTime(this.on && playing ? .75 : 0, T, .1); s('rumble', a.rumble); s('rumble2', (a.rumble || 0) ** 2); s('wind', (a.wind || 0) * gust); s('howl', Math.max(0, (a.wind || 0) - .45) * gust * 1.5); s('rain', under ? 0 : a.rain); s('rain2', a.rain); s('water', a.water); s('water2', under ? 0 : (a.water || 0) ** 1.4); s('fire', a.fire); { const c = a.creak || 0, q = Math.max(0, Math.sin((a.sw || 0) * 2 + .6)) ** 3, g = .55 + .45 * Math.sin(wall * 31) * Math.sin(wall * 47); s('creak', c * (.15 + q) * g); s('creak2', c * q * g * .8); this.n.creak.fl.frequency.setTargetAtTime(170 + 90 * q + 25 * Math.sin(wall * 13), T, .05); this.n.creak2.fl.frequency.setTargetAtTime(620 + 420 * q, T, .06); }
    this.n.wind.fl.frequency.setTargetAtTime(300 + 500 * (a.wind || 0) * gust, T, .3); this.n.howl.fl.frequency.setTargetAtTime(480 + 420 * gust * (a.wind || 0), T, .4); this.n.water.fl.frequency.setTargetAtTime(under ? 260 : 900, T, .1);
    if (!playing) { this.last = t; return; } const dt = t - this.last; if (dt > 0 && dt < 1) { if (a.crack && Math.random() < dt * 5 * a.crack) this.hit(300 + Math.random() * 1500, .25 + .5 * a.crack * Math.random(), .08 + Math.random() * .35); if (a.fire && Math.random() < dt * 9) this.hit(2500, .12 * a.fire, .04, 'bandpass'); if (a.hail) for (let i = 0; i < 4; i++) if (Math.random() < dt * 14 * a.hail) this.hit(1200 + Math.random() * 3500, .22 * Math.random() * a.hail, .03 + .05 * Math.random(), 'bandpass'); if (a.thunder) for (const x of a.thunder) if (this.last < x + .7 && t >= x + .7) { this.hit(160, 1.1, 3.2); this.hit(700, .4, .8); } } this.last = t;
  }
  stop() { if (this.c) this.m.gain.setTargetAtTime(0, this.c.currentTime, .05); }
}
