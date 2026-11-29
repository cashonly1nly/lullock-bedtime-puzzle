// Sound, synthesized with the Web Audio API — no files, no network. A soft pad (two low
// sine voices and a slow swell) plays under the session, a single bell chimes when a ring
// settles, and the whole of it quiets as the room darkens. Nothing starts until the player
// begins: browsers only allow sound after a gesture.
export function createAudio() {
  let context = null;
  let master = null;
  let padGain = null;
  let muted = false;
  let targetLevel = 0.5;

  function ensure() {
    if (context) return true;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0;
      master.connect(context.destination);
      padGain = context.createGain();
      padGain.gain.value = 0;
      padGain.connect(master);
      // Two low voices a fifth apart, and a slow swell that breathes once a minute.
      const voices = [
        { freq: 174.61, gain: 0.5 }, // F3
        { freq: 261.63, gain: 0.32 }, // C4
        { freq: 87.31, gain: 0.4 }, // F2
      ];
      for (const voice of voices) {
        const osc = context.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = voice.freq;
        const gain = context.createGain();
        gain.gain.value = voice.gain;
        osc.connect(gain);
        gain.connect(padGain);
        osc.start();
      }
      const lfo = context.createOscillator();
      lfo.frequency.value = 1 / 60;
      const lfoGain = context.createGain();
      lfoGain.gain.value = 0.25;
      lfo.connect(lfoGain);
      lfoGain.connect(padGain.gain);
      lfo.start();
      return true;
    } catch {
      context = null;
      return false;
    }
  }

  function applyLevel() {
    if (!context || !master) return;
    const level = muted ? 0 : targetLevel;
    master.gain.setTargetAtTime(level, context.currentTime, 1.2);
  }

  return {
    /** Start the pad after the player's first gesture. Safe to call more than once. */
    begin() {
      if (!ensure()) return;
      if (context.state === 'suspended') void context.resume();
      padGain.gain.setTargetAtTime(0.6, context.currentTime, 2.5);
      applyLevel();
    },
    /** Follow the world's quiet level: the pad fades as the room darkens. */
    setQuiet(level) {
      targetLevel = level;
      applyLevel();
    },
    /** One soft bell, rung when a ring settles. */
    chime() {
      if (!ensure() || muted) return;
      if (context.state === 'suspended') void context.resume();
      const now = context.currentTime;
      for (const [offset, freq] of [[0, 659.25], [0.35, 987.77]]) {
        const osc = context.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const gain = context.createGain();
        gain.gain.setValueAtTime(0, now + offset);
        gain.gain.linearRampToValueAtTime(0.22, now + offset + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 3.5);
        osc.connect(gain);
        gain.connect(master);
        osc.start(now + offset);
        osc.stop(now + offset + 3.6);
      }
    },
    toggleMute() {
      muted = !muted;
      applyLevel();
      return muted;
    },
    isMuted() {
      return muted;
    },
  };
}
