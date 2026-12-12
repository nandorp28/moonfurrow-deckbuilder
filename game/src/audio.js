// audio.js — tiny WebAudio chimes, synthesized live. No audio files, no
// network. Sounds only start after the player's first click or key press,
// and the M key mutes everything.
'use strict';

const SoundGarden = {
  ctx: null,
  muted: false,

  wake() {
    if (!this.ctx && typeof window !== 'undefined' && window.AudioContext) {
      this.ctx = new window.AudioContext();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },

  tone(freq, seconds, type, gain) {
    if (this.muted || !this.ctx) return;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain || 0.08, this.ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + seconds);
    osc.connect(amp).connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + seconds);
  },

  playCard() { this.tone(520, 0.12, 'triangle', 0.07); this.tone(780, 0.16, 'sine', 0.05); },
  hit() { this.tone(140, 0.18, 'sawtooth', 0.06); },
  block() { this.tone(300, 0.14, 'square', 0.04); },
  harvest() { [660, 880, 1100].forEach((f, i) => setTimeout(() => this.tone(f, 0.22, 'sine', 0.07), i * 70)); },
  hurt() { this.tone(110, 0.25, 'sawtooth', 0.08); },
  coin() { this.tone(1320, 0.1, 'square', 0.04); },
  victory() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.35, 'triangle', 0.08), i * 130)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => this.tone(f, 0.4, 'triangle', 0.08), i * 160)); },
};
