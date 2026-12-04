// Tiny synthesized sound for Starlight Salvage.
// No audio files: every blip is an oscillator through WebAudio, so the
// game stays a handful of static files and plays fully offline.

export function createAudio() {
  const audio = {
    ctx: null,
    muted: false,
    enabled: false,
  };

  audio.unlock = () => {
    if (audio.ctx) {
      if (audio.ctx.state === 'suspended') audio.ctx.resume();
      return;
    }
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      audio.ctx = new Ctx();
      audio.enabled = true;
    } catch {
      audio.enabled = false;
    }
  };

  audio.toggleMute = () => {
    audio.muted = !audio.muted;
    return audio.muted;
  };

  function tone(freq, dur, type, vol, slideTo) {
    if (!audio.enabled || audio.muted || !audio.ctx) return;
    const now = audio.ctx.currentTime;
    const osc = audio.ctx.createOscillator();
    const gain = audio.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(audio.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  audio.blip = () => tone(660, 0.09, 'sine', 0.12, 880);
  audio.collect = () => {
    tone(523, 0.1, 'triangle', 0.16);
    setTimeout(() => tone(784, 0.14, 'triangle', 0.16), 70);
  };
  audio.scan = () => tone(440, 0.35, 'sine', 0.1, 1320);
  audio.discovered = () => {
    tone(392, 0.12, 'triangle', 0.16);
    setTimeout(() => tone(523, 0.12, 'triangle', 0.16), 110);
    setTimeout(() => tone(659, 0.22, 'triangle', 0.16), 220);
  };
  audio.thud = () => tone(140, 0.18, 'square', 0.14, 60);
  audio.dock = () => {
    tone(330, 0.12, 'sine', 0.14);
    setTimeout(() => tone(440, 0.18, 'sine', 0.14), 120);
  };
  audio.buy = () => {
    tone(880, 0.08, 'square', 0.08);
    setTimeout(() => tone(1174, 0.16, 'square', 0.08), 80);
  };
  audio.alarm = () => tone(220, 0.25, 'sawtooth', 0.08, 180);
  audio.win = () => {
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.25, 'triangle', 0.16), i * 140));
  };

  return audio;
}
