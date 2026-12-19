// WebAudio only, no files: a throttle-tracking engine hum plus chimes for
// rings, mail, warnings and the end-of-sortie fanfare. M toggles mute.
export function createAudio() {
  let ctx = null, engine = null, engineGain = null, muted = false;
  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    engine = ctx.createOscillator(); engine.type = 'sawtooth'; engine.frequency.value = 72;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engine.connect(filter).connect(engineGain).connect(ctx.destination);
    engine.start();
    return true;
  }
  function tone(freq, dur, type = 'sine', vol = 0.16, delay = 0) {
    if (muted || !ensure()) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  }
  return {
    unlock() { if (!muted) ensure(); },
    toggleMute() { muted = !muted; if (engineGain) engineGain.gain.value = 0; return muted; },
    get muted() { return muted; },
    updateEngine(throttle, flying) {
      if (!ctx || !engine) return;
      const target = muted || !flying ? 0 : 0.028 + throttle * 0.05;
      engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.12);
      engine.frequency.setTargetAtTime(58 + throttle * 88, ctx.currentTime, 0.12);
    },
    ring() { tone(880, 0.22); tone(1318, 0.3, 'sine', 0.14, 0.09); },
    mail() { tone(660, 0.18, 'triangle'); tone(990, 0.26, 'triangle', 0.14, 0.1); },
    warn() { tone(392, 0.16, 'square', 0.07); tone(392, 0.16, 'square', 0.07, 0.2); },
    scrape() { tone(120, 0.3, 'sawtooth', 0.18); },
    fanfare() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.34, 'triangle', 0.16, i * 0.13)); },
    down() { [440, 349, 262].forEach((f, i) => tone(f, 0.4, 'triangle', 0.15, i * 0.18)); },
  };
}
