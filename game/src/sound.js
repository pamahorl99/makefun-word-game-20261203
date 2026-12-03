// Tiny synthesized sound effects with the Web Audio API: no audio files, no
// network. Every call is guarded, so a browser without audio just stays quiet.

export function createSound() {
  let context = null;
  let enabled = true;

  function audio() {
    if (!enabled) return null;
    try {
      if (!context) context = new (window.AudioContext || window.webkitAudioContext)();
      if (context.state === 'suspended') void context.resume();
      return context;
    } catch {
      return null;
    }
  }

  function tone(freq, at, dur, type, gain) {
    const ac = audio();
    if (!ac) return;
    try {
      const osc = ac.createOscillator();
      const amp = ac.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      amp.gain.setValueAtTime(0.0001, ac.currentTime + at);
      amp.gain.exponentialRampToValueAtTime(gain, ac.currentTime + at + 0.02);
      amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + at + dur);
      osc.connect(amp).connect(ac.destination);
      osc.start(ac.currentTime + at);
      osc.stop(ac.currentTime + at + dur + 0.05);
    } catch {
      // A blip that cannot play is not worth interrupting the game over.
    }
  }

  return {
    get enabled() { return enabled; },
    toggle() { enabled = !enabled; return enabled; },
    /** A short two-note rise: a rung landed. */
    good() { tone(523.25, 0, 0.12, 'sine', 0.12); tone(783.99, 0.07, 0.16, 'sine', 0.12); },
    /** A low buzz: the guess was rejected. */
    bad() { tone(160, 0, 0.18, 'square', 0.06); tone(120, 0.05, 0.2, 'square', 0.05); },
    /** A rising arpeggio: the round is cleared. */
    clear() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.09, 0.18, 'triangle', 0.12)); },
    /** One soft tick when the clock is nearly out. */
    tick() { tone(880, 0, 0.05, 'sine', 0.05); },
    /** A click for keyboard and button presses. */
    click() { tone(660, 0, 0.05, 'sine', 0.05); },
  };
}
