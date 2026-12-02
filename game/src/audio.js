// Zero-dependency Web Audio synthesizer for arcade parry clangs, grazes, and wave cues.

export function createAudioEngine() {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted) return null;
    if (!ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone({ type = 'triangle', freq = 440, endFreq = null, duration = 0.12, gain = 0.14, delay = 0 }) {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const env = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + duration);
    }
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(gain, now + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(env);
    env.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  return {
    isMuted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    playSlash() {
      tone({ type: 'sawtooth', freq: 310, endFreq: 130, duration: 0.09, gain: 0.07 });
    },
    playParry(chain, perfect) {
      const pitch = Math.min(1320, 420 + chain * 58);
      tone({ type: 'triangle', freq: pitch, endFreq: pitch * 1.45, duration: 0.14, gain: 0.16 });
      if (perfect) {
        tone({ type: 'sine', freq: pitch * 1.5, endFreq: pitch * 2.0, duration: 0.19, gain: 0.14, delay: 0.02 });
      }
    },
    playGraze() {
      tone({ type: 'sine', freq: 880, endFreq: 1240, duration: 0.06, gain: 0.055 });
    },
    playKill(isBoss) {
      tone({ type: 'square', freq: isBoss ? 140 : 210, endFreq: 52, duration: isBoss ? 0.36 : 0.16, gain: 0.14 });
      tone({ type: 'triangle', freq: isBoss ? 520 : 440, endFreq: 880, duration: 0.14, gain: 0.09, delay: 0.04 });
    },
    playDash() {
      tone({ type: 'sine', freq: 260, endFreq: 680, duration: 0.1, gain: 0.08 });
    },
    playOverdrive() {
      tone({ type: 'sawtooth', freq: 180, endFreq: 720, duration: 0.28, gain: 0.14 });
      tone({ type: 'triangle', freq: 540, endFreq: 1080, duration: 0.26, gain: 0.12, delay: 0.05 });
    },
    playHit() {
      tone({ type: 'sawtooth', freq: 150, endFreq: 42, duration: 0.26, gain: 0.2 });
    },
    playWaveStart(isBossWave) {
      const notes = isBossWave ? [220, 277, 330, 440] : [330, 440, 554];
      notes.forEach((n, idx) => {
        tone({ type: 'triangle', freq: n, endFreq: n * 1.02, duration: 0.12, gain: 0.09, delay: idx * 0.065 });
      });
    },
  };
}
