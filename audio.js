// Cheerful zero-dependency Web Audio synthesizer for Boing!
// Uses a joyful C-major pentatonic scale so every tap sounds musical.

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.discoTimer = null;
    this.discoStep = 0;
    this.pentatonic = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.5];
    this.bassNotes = [130.81, 130.81, 146.83, 196.0, 164.81, 164.81, 146.83, 196.0];
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().then(() => {
        console.log("AudioContext resumed.");
      }).catch((err) => {
        console.warn("AudioContext resume failed:", err);
      });
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) {
      this.stopDisco();
    }
    return this.muted;
  }

  ready() {
    if (this.muted) return false;
    if (!this.ctx) this.unlock();
    return !!this.ctx && this.ctx.state !== "closed";
  }

  // Soft marimba/kalimba plink
  note(freq = 659.25, dur = 0.22, vol = 0.16, type = "sine") {
    if (!this.ready()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  // UI button pop
  uiPop() {
    this.note(this.pentatonic[Math.floor(Math.random() * 5)], 0.12, 0.11, "triangle");
  }

  // Bouncy cartoon boing (for trampoline cloud or tossing)
  boing(pitchMul = 1) {
    if (!this.ready()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    const start = 190 * pitchMul;
    osc.frequency.setValueAtTime(start, t);
    osc.frequency.exponentialRampToValueAtTime(start * 2.15, t + 0.11);
    osc.frequency.exponentialRampToValueAtTime(start * 1.45, t + 0.22);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.18, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.27);
  }

  // Silly happy critter giggle/chirp
  giggle(pitchMul = 1) {
    if (!this.ready()) return;
    const base = 420 * pitchMul;
    const chirps = 2 + Math.floor(Math.random() * 2);
    for (let i = 0; i < chirps; i++) {
      const delay = i * 0.075;
      const t = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(base * (1 + i * 0.14), t);
      osc.frequency.exponentialRampToValueAtTime(base * (1.42 + i * 0.15), t + 0.055);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.14, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.068);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.08);
    }
  }

  // Bubble pop with musical pitch based on bubble size
  pop(sizeNorm = 0.5) {
    if (!this.ready()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    const freq = 520 + (1 - sizeNorm) * 650;
    osc.frequency.setValueAtTime(freq * 0.72, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.65, t + 0.065);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.2, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.095);

    // Subtle sparkle overtone
    const idx = Math.floor((1 - sizeNorm) * (this.pentatonic.length - 1));
    this.note(this.pentatonic[idx], 0.16, 0.07, "sine");
  }

  // Chomp-chomp eating sound
  chomp() {
    if (!this.ready()) return;
    [0, 0.09].forEach((delay, i) => {
      const t = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(340 - i * 45, t);
      osc.frequency.exponentialRampToValueAtTime(140, t + 0.065);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.18, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.09);
    });
    this.note(this.pentatonic[4 + Math.floor(Math.random() * 3)], 0.18, 0.08, "sine");
  }

  // Egg crack
  crack(stage = 1) {
    if (!this.ready()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(480 + stage * 180, t);
    osc.frequency.exponentialRampToValueAtTime(220, t + 0.045);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.1, t + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.065);
  }

  // Sparkly rainbow brush shimmer
  shimmer(step = 0) {
    const idx = step % this.pentatonic.length;
    this.note(this.pentatonic[idx], 0.19, 0.07, "sine");
  }

  // Sky theme switch chime
  skyChime() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      setTimeout(() => this.note(f, 0.32, 0.09, "sine"), i * 65);
    });
  }

  // Celebratory confetti fanfare (hatch or party star!)
  fanfare() {
    const seq = [
      [523.25, 0],
      [659.25, 80],
      [783.99, 160],
      [1046.5, 250],
      [880.0, 350],
      [1046.5, 440],
      [1318.5, 530],
    ];
    seq.forEach(([f, ms]) => {
      setTimeout(() => this.note(f, 0.35, 0.13, "triangle"), ms);
    });
  }

  // Happy disco groove!
  startDisco() {
    if (this.discoTimer) return;
    this.discoStep = 0;
    const melody = [0, 2, 4, 2, 5, 4, 3, 2, 0, 2, 4, 5, 7, 5, 4, 2];
    const playStep = () => {
      if (this.muted || !this.ready()) return;
      const s = this.discoStep % 16;
      // Soft kick on even beats
      if (s % 4 === 0) {
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(140, t);
        osc.frequency.exponentialRampToValueAtTime(52, t + 0.11);
        gain.gain.setValueAtTime(0.18, t);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.16);
      }
      // Bouncy bass
      if (s % 2 === 0) {
        this.note(this.bassNotes[(s / 2) % this.bassNotes.length], 0.18, 0.08, "triangle");
      }
      // Cheerful marimba melody
      if (s % 2 === 0 || s % 4 === 3) {
        const f = this.pentatonic[melody[s]];
        this.note(f, 0.16, 0.085, "sine");
      }
      this.discoStep++;
    };
    playStep();
    this.discoTimer = setInterval(playStep, 195);
  }

  stopDisco() {
    if (this.discoTimer) {
      clearInterval(this.discoTimer);
      this.discoTimer = null;
    }
  }
}

window.SoundEngine = SoundEngine;
