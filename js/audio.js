export function createAudioEngine() {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted || typeof window === "undefined") return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) {
      ctx = new AudioCtx();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone({
    freq = 440,
    endFreq = freq,
    duration = 0.12,
    type = "sine",
    gain = 0.08,
    delay = 0,
  }) {
    const ac = ensureContext();
    if (!ac) return;

    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + duration);
    }

    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(gain, now + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(amp);
    amp.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  return {
    unlock() {
      ensureContext();
    },
    isMuted() {
      return muted;
    },
    setMuted(nextMuted) {
      muted = Boolean(nextMuted);
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    playWaterClean(optimal = false) {
      playTone({ freq: 580, endFreq: 760, duration: 0.11, type: "triangle", gain: 0.07 });
      if (optimal) {
        playTone({ freq: 880, endFreq: 1120, duration: 0.13, type: "sine", gain: 0.07, delay: 0.07 });
      }
    },
    playSludge() {
      playTone({ freq: 180, endFreq: 95, duration: 0.22, type: "sawtooth", gain: 0.07 });
    },
    playPickup(kind) {
      const base = kind === "chemical" ? 520 : 620;
      playTone({ freq: base, endFreq: base * 1.45, duration: 0.14, type: "sine", gain: 0.08 });
    },
    playStation(kind) {
      if (kind === "intake") {
        playTone({ freq: 260, endFreq: 340, duration: 0.09, type: "square", gain: 0.045 });
      } else if (kind === "chemical") {
        playTone({ freq: 420, endFreq: 540, duration: 0.1, type: "triangle", gain: 0.06 });
      } else if (kind === "energy") {
        playTone({ freq: 310, endFreq: 480, duration: 0.11, type: "sawtooth", gain: 0.045 });
      } else {
        playTone({ freq: 440, endFreq: 680, duration: 0.16, type: "sine", gain: 0.07 });
      }
    },
    playHazard() {
      playTone({ freq: 210, endFreq: 75, duration: 0.22, type: "sawtooth", gain: 0.09 });
    },
    playWarning() {
      playTone({ freq: 640, endFreq: 520, duration: 0.12, type: "square", gain: 0.045 });
    },
    playLevelClear() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => {
        playTone({ freq: n, duration: 0.16, type: "triangle", gain: 0.08, delay: idx * 0.09 });
      });
    },
    playGameOver() {
      const notes = [392, 349.23, 293.66, 220];
      notes.forEach((n, idx) => {
        playTone({ freq: n, duration: 0.2, type: "sawtooth", gain: 0.06, delay: idx * 0.12 });
      });
    },
    playForEvents(events) {
      for (let i = 0; i < events.length; i++) {
        const ev = events[i];
        if (ev.type === "parcel_clean") this.playWaterClean(ev.optimal);
        else if (ev.type === "parcel_sludge") this.playSludge();
        else if (ev.type === "pickup_collect") this.playPickup(ev.kind);
        else if (ev.type === "hazard_hit") this.playHazard();
        else if (ev.type === "station_chem") this.playStation("chemical");
        else if (ev.type === "station_energy") this.playStation("energy");
        else if (ev.type === "station_intake") this.playStation("intake");
        else if (ev.type === "station_purge") this.playStation("purge");
        else if (
          ev.type === "brownout_start" ||
          ev.type === "chem_low_start" ||
          ev.type === "overdose_start"
        ) {
          this.playWarning();
        }
      }
    },
  };
}
