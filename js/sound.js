/* © 2026 yoonhojiji · 코드: MIT (LICENSE-CODE.txt) */
/* 짧은 효과음 — 파일 없이 WebAudio로 만든다. */
(function () {
  'use strict';
  let ctx = null;
  let on = true;
  try { on = localStorage.getItem('pcRescue.sound') !== 'off'; } catch (e) { /* 저장소 없음 */ }

  function ac() {
    if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (A) ctx = new A(); }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, vol, when, slideTo) {
    const c = ac(); if (!c) return;
    const t = c.currentTime + (when || 0);
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.15, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  const FX = {
    click: () => { tone(1900, 0.035, 'square', 0.05); tone(900, 0.04, 'triangle', 0.06, 0.012); },
    dud: () => tone(140, 0.12, 'triangle', 0.12),
    plug: () => { tone(320, 0.06, 'triangle', 0.18); tone(1400, 0.03, 'square', 0.04, 0.05); },
    unplug: () => tone(500, 0.08, 'triangle', 0.1, 0, 260),
    boot: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, 'sine', 0.1, i * 0.09)),
    off: () => tone(600, 0.35, 'sine', 0.1, 0, 160),
    wrong: () => { tone(330, 0.12, 'square', 0.06); tone(247, 0.18, 'square', 0.06, 0.1); },
    success: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.22, 'triangle', 0.1, i * 0.08)),
    star: () => tone(1320, 0.12, 'sine', 0.1),
    look: () => tone(2400, 0.02, 'sine', 0.025)
  };
  window.SND = {
    play(name) { if (on && FX[name]) try { FX[name](); } catch (e) { /* 소리 실패는 무시 */ } },
    toggle() { on = !on; try { localStorage.setItem('pcRescue.sound', on ? 'on' : 'off'); } catch (e) { } return on; },
    get on() { return on; }
  };
})();
