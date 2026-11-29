// All sound is synthesised in code with WebAudio — no audio files, no network.
// A punch is a filtered noise burst under a low sine thump; a bell is two detuned
// sines; the title music is a small step sequencer on a pentatonic scale.
export function createAudio() {
  let ctx = null;
  let master = null;
  let musicGain = null;
  let muted = false;
  let musicTimer = null;
  let step = 0;

  // A minor pentatonic walk over a slow bass, one bar of eight eighth-notes.
  const BASS = [110, 0, 110, 0, 130.81, 0, 98, 0];
  const LEAD = [440, 523.25, 0, 659.25, 587.33, 0, 523.25, 392];
  const STEP_MS = 210;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      musicGain = ctx.createGain();
      musicGain.gain.value = 0.16;
      musicGain.connect(master);
    } catch {
      return false;
    }
    return true;
  }

  /** Call from a user gesture; browsers keep audio locked until one happens. */
  function unlock() {
    if (ensure() && ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = 0) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol, freq, when = 0) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + when;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = 0.8;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  function playMusicStep() {
    if (!ctx || muted) return;
    const bass = BASS[step % BASS.length];
    const lead = LEAD[step % LEAD.length];
    if (bass) tone(bass, 0.24, 'triangle', 0.5);
    if (lead) tone(lead, 0.18, 'square', 0.12);
    step += 1;
  }

  return {
    unlock,
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    startMusic() {
      if (!ensure() || musicTimer) return;
      musicTimer = window.setInterval(playMusicStep, STEP_MS);
    },
    stopMusic() {
      if (musicTimer) window.clearInterval(musicTimer);
      musicTimer = null;
    },
    click() {
      if (!ensure()) return;
      tone(660, 0.07, 'square', 0.18);
    },
    bell() {
      if (!ensure()) return;
      tone(1046.5, 0.5, 'sine', 0.4);
      tone(1568, 0.7, 'sine', 0.22, 0.02);
    },
    jump() {
      if (!ensure()) return;
      noise(0.14, 0.2, 900);
      tone(280, 0.16, 'sine', 0.14, 0, 560);
    },
    land() {
      if (!ensure()) return;
      noise(0.08, 0.22, 300);
    },
    light() {
      if (!ensure()) return;
      noise(0.07, 0.5, 2400);
      tone(190, 0.09, 'sine', 0.5, 0, 90);
    },
    heavy() {
      if (!ensure()) return;
      noise(0.12, 0.6, 1400);
      tone(120, 0.16, 'sine', 0.7, 0, 55);
    },
    block() {
      if (!ensure()) return;
      tone(1244, 0.06, 'square', 0.2);
      tone(1864, 0.05, 'square', 0.12, 0.01);
    },
    special() {
      if (!ensure()) return;
      tone(300, 0.3, 'sawtooth', 0.28, 0, 1400);
      noise(0.25, 0.3, 3200);
    },
    ko() {
      if (!ensure()) return;
      tone(65, 0.7, 'sine', 0.8, 0, 32);
      noise(0.5, 0.7, 500);
      tone(523.25, 0.4, 'sine', 0.25, 0.08);
      tone(392, 0.6, 'sine', 0.25, 0.16);
    },
    roundWin() {
      if (!ensure()) return;
      [523.25, 659.25, 783.99].forEach((f, i) => tone(f, 0.22, 'triangle', 0.3, i * 0.09));
    },
  };
}
