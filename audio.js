/* AAA Procedural Synthwave BGM & Layered SFX Engine (Web Audio API) */
window.GameAudio = (() => {
  'use strict';

  let ctx = null;
  let master = null;
  let sfxOn = true;
  let bgmOn = true;
  let bgmMood = 'normal'; // 'normal' | 'fever' | 'bear'
  let bgmTimer = null;
  let step = 0;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.72;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur = 0.1, type = 'triangle', vol = 0.1, delay = 0, slideTo = null) {
    if (!sfxOn) return;
    const c = ensure();
    if (!c) return;
    const t = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + dur);
  }

  function bgmNote(freq, dur, type, vol, cutoff = 1800) {
    if (!bgmOn) return;
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const filt = c.createBiquadFilter();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(cutoff, t);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0006, t + dur);
    osc.connect(filt);
    filt.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + dur);
  }

  function kick(vol = 0.11) {
    if (!bgmOn) return;
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, t);
    osc.frequency.exponentialRampToValueAtTime(36, t + 0.13);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + 0.16);
  }

  // Synthwave bass + arpeggio patterns
  const BASS_NORMAL = [110, 110, 130.8, 146.8, 98, 98, 130.8, 123.5];
  const ARP_NORMAL  = [440, 523.25, 659.25, 523.25, 392, 493.88, 587.33, 659.25];
  const ARP_FEVER   = [523.25, 659.25, 783.99, 1046.5, 880, 1046.5, 1174.66, 1318.5];
  const BASS_BEAR   = [82.4, 82.4, 77.78, 73.42, 65.41, 65.41, 73.42, 77.78];

  function tickBGM() {
    if (!bgmOn || !ctx || ctx.state !== 'running') return;
    const idx = step % 8;
    if (bgmMood === 'fever') {
      if (step % 2 === 0) kick(0.11);
      bgmNote(BASS_NORMAL[idx] * 1.25, 0.16, 'sawtooth', 0.036, 1100);
      bgmNote(ARP_FEVER[idx], 0.14, 'triangle', 0.042, 2600);
    } else if (bgmMood === 'bear') {
      if (step % 4 === 0) kick(0.09);
      bgmNote(BASS_BEAR[idx], 0.24, 'sawtooth', 0.038, 480);
      if (step % 2 === 1) bgmNote(BASS_BEAR[idx] * 3, 0.12, 'triangle', 0.022, 900);
    } else {
      if (step % 4 === 0) kick(0.075);
      bgmNote(BASS_NORMAL[idx], 0.22, 'sawtooth', 0.028, 720);
      if (step % 2 === 0) bgmNote(ARP_NORMAL[idx], 0.18, 'triangle', 0.028, 1800);
    }
    step += 1;
  }

  function startBGM() {
    ensure();
    if (bgmTimer) return;
    bgmTimer = setInterval(tickBGM, 210);
  }
  function stopBGM() {
    if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
  }

  const sfx = {
    buy: () => { tone(480, 0.07, 'triangle', 0.11, 0, 620); tone(760, 0.09, 'triangle', 0.1, 0.045, 880); },
    sell: () => { tone(660, 0.07, 'sine', 0.11); tone(990, 0.09, 'sine', 0.11, 0.05); tone(1320, 0.15, 'triangle', 0.1, 0.1); },
    coin: () => { tone(1174, 0.06, 'sine', 0.1); tone(1568, 0.12, 'sine', 0.1, 0.045); },
    bull: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.12, 'triangle', 0.09, i * 0.05)); },
    crash: () => { tone(180, 0.22, 'sawtooth', 0.11, 0, 75); tone(130, 0.3, 'sawtooth', 0.1, 0.12, 55); },
    cutin: (isBear) => {
      if (isBear) {
        tone(190, 0.35, 'sawtooth', 0.12, 0, 60);
        tone(440, 0.12, 'square', 0.07, 0.05, 220);
      } else {
        tone(220, 0.28, 'sawtooth', 0.1, 0, 440);
        [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.14, 'triangle', 0.09, 0.06 + i * 0.045));
      }
    },
    levelUp: () => { [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => tone(f, 0.16, 'square', 0.065, i * 0.065)); },
    feverStart: () => { [440, 554, 659, 880, 1108, 1318].forEach((f, i) => tone(f, 0.16, 'sawtooth', 0.06, i * 0.05)); },
    ach: () => { tone(784, 0.09, 'triangle', 0.1); tone(1046, 0.1, 'triangle', 0.1, 0.07); tone(1568, 0.22, 'sine', 0.11, 0.14); },
    skill: () => { tone(440, 0.08, 'sine', 0.09, 0, 660); tone(880, 0.15, 'sine', 0.09, 0.06); },
    alert: () => { tone(620, 0.09, 'square', 0.065); tone(820, 0.13, 'square', 0.065, 0.1); },
    over: () => { [330, 294, 247, 196, 146].forEach((f, i) => tone(f, 0.22, 'sawtooth', 0.08, i * 0.13)); }
  };

  return {
    sfx,
    startBGM,
    stopBGM,
    setMood(m) { bgmMood = m; },
    toggleBGM() { bgmOn = !bgmOn; if (bgmOn) startBGM(); return bgmOn; },
    toggleSFX() { sfxOn = !sfxOn; return sfxOn; },
    isBGMOn: () => bgmOn,
    isSFXOn: () => sfxOn
  };
})();
