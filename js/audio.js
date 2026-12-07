(function (global) {
  'use strict';

  const AudioManager = {
    ctx: null,
    muted: false,

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      return this.ctx;
    },

    unlock() {
      const ctx = this.ensureContext();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
    },

    toggleMute() {
      this.muted = !this.muted;
      return this.muted;
    },

    tone(freq, endFreq, duration, type = 'sine', gainVal = 0.14, delay = 0) {
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq && endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainVal, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    },

    noiseBurst(duration = 0.14, gainVal = 0.18) {
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const bufferSize = Math.floor(ctx.sampleRate * duration);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
      }

      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1100;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(gainVal, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();
    },

    play(name, intensity = 0.6) {
      if (this.muted) return;
      this.unlock();

      switch (name) {
        case 'attach':
          this.tone(360, 720, 0.09, 'triangle', 0.15);
          this.tone(880, 960, 0.07, 'sine', 0.08, 0.03);
          break;
        case 'detach':
          this.tone(520, 220, 0.1, 'sine', 0.12);
          break;
        case 'snap':
          this.noiseBurst(0.18, 0.25);
          this.tone(440, 110, 0.22, 'sawtooth', 0.16);
          break;
        case 'hit':
          this.tone(130, 55, 0.11, 'triangle', Math.min(0.22, 0.08 + intensity * 0.14));
          break;
        case 'switch':
          this.tone(523.25, 659.25, 0.12, 'triangle', 0.14);
          this.tone(783.99, 783.99, 0.14, 'sine', 0.12, 0.06);
          break;
        case 'win':
          this.tone(523.25, 523.25, 0.14, 'triangle', 0.14, 0);
          this.tone(659.25, 659.25, 0.14, 'triangle', 0.14, 0.09);
          this.tone(783.99, 783.99, 0.14, 'triangle', 0.14, 0.18);
          this.tone(1046.5, 1046.5, 0.28, 'sine', 0.18, 0.27);
          break;
        case 'fail':
          this.tone(280, 140, 0.22, 'sawtooth', 0.14, 0);
          this.tone(180, 75, 0.28, 'sawtooth', 0.15, 0.12);
          break;
        case 'ui':
          this.tone(620, 740, 0.05, 'sine', 0.07);
          break;
        default:
          break;
      }
    },
  };

  global.Tether = global.Tether || {};
  global.Tether.Audio = AudioManager;
})(window);
