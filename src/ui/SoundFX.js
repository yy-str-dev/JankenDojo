(function () {
  window.JD = window.JD || {};

  class SoundFX {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    ensureContext() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    playTone(freq, duration, type = 'sine', volume = 0.12, delay = 0) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    }

    click() {
      this.playTone(620, 0.06, 'triangle', 0.1);
    }

    chant() {
      this.playTone(440, 0.09, 'square', 0.07);
    }

    pon() {
      this.playTone(720, 0.14, 'triangle', 0.14);
    }

    win() {
      this.playTone(523.25, 0.1, 'triangle', 0.12, 0);
      this.playTone(659.25, 0.1, 'triangle', 0.12, 0.09);
      this.playTone(783.99, 0.18, 'triangle', 0.14, 0.18);
    }

    lose() {
      this.playTone(340, 0.14, 'sawtooth', 0.08, 0);
      this.playTone(260, 0.22, 'sawtooth', 0.08, 0.12);
    }

    draw() {
      this.playTone(440, 0.1, 'sine', 0.1, 0);
      this.playTone(440, 0.12, 'sine', 0.1, 0.12);
    }

    breakGlass() {
      this.playTone(1200, 0.05, 'sawtooth', 0.12, 0);
      this.playTone(1700, 0.06, 'square', 0.1, 0.04);
      this.playTone(900, 0.1, 'sawtooth', 0.09, 0.08);
    }
  }

  window.JD.sfx = new SoundFX();
})();
