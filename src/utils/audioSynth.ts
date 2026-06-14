/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

class AudioSynthManager {
  private ctx: AudioContext | null = null;
  private soundEnabled: boolean = false;

  constructor() {}

  public enableSound(enabled: boolean) {
    this.soundEnabled = enabled;
    if (enabled && !this.ctx) {
      this.initContext();
    }
  }

  public isEnabled(): boolean {
    return this.soundEnabled;
  }

  private initContext() {
    try {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    } catch (e) {
      console.warn('Web Audio API not supported in this browser', e);
    }
  }

  private resumeContext() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public playPinch() {
    if (!this.soundEnabled || !this.ctx) return;
    this.resumeContext();
    
    // Quick high pitch sine sweep for pinch attraction
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, this.ctx.currentTime + 0.15);
    
    gain.gain.setValueAtTime(0.08, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.15);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start();
    osc.stop(this.ctx.currentTime + 0.15);
  }

  public playExplosion() {
    if (!this.soundEnabled || !this.ctx) return;
    this.resumeContext();

    // Deep sci-fi explosion sub drop + white noise burst
    const dur = 0.6;
    const now = this.ctx.currentTime;

    // Sub-drop synth
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(25, now + dur);

    oscGain.gain.setValueAtTime(0.15, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    // Apply simple low-pass filter
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(300, now);
    filter.frequency.exponentialRampToValueAtTime(60, now + dur);

    osc.connect(oscGain);
    oscGain.connect(filter);
    filter.connect(this.ctx.destination);

    osc.start();
    osc.stop(now + dur);
  }

  public playClap() {
    if (!this.soundEnabled || !this.ctx) return;
    this.resumeContext();

    // Shockwave boom! Beautiful metal friction sweep + sub hit
    const now = this.ctx.currentTime;
    const dur = 0.8;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.linearRampToValueAtTime(45, now + 0.25);
    osc.frequency.exponentialRampToValueAtTime(10, now + dur);

    gain.gain.setValueAtTime(0.25, now);
    gain.gain.setValueAtTime(0.18, now + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start();
    osc.stop(now + dur);
  }

  public playCycle() {
    if (!this.soundEnabled || !this.ctx) return;
    this.resumeContext();

    // Futuristic slide up-down beep for menu cycle / template shifts
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(600, now);
    osc.frequency.linearRampToValueAtTime(1000, now + 0.1);
    osc.frequency.linearRampToValueAtTime(800, now + 0.2);
    
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start();
    osc.stop(now + 0.2);
  }

  public playCosmic() {
    if (!this.soundEnabled || !this.ctx) return;
    this.resumeContext();

    // Ambient ascending resonance chord
    const now = this.ctx.currentTime;
    const freqs = [220, 330, 440, 550];
    
    freqs.forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 2.0, now + 0.5 + idx * 0.1);
      
      gain.gain.setValueAtTime(0.03, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6 + idx * 0.1);
      
      osc.connect(gain);
      gain.connect(this.ctx!.destination);
      
      osc.start();
      osc.stop(now + 0.8);
    });
  }

  public playScatter() {
    if (!this.soundEnabled || !this.ctx) return;
    this.resumeContext();

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(250, now);
    osc.frequency.linearRampToValueAtTime(120, now + 0.4);
    
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start();
    osc.stop(now + 0.5);
  }

  public playReassemble() {
    if (!this.soundEnabled || !this.ctx) return;
    this.resumeContext();

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(440, now + 0.25);
    
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start();
    osc.stop(now + 0.25);
  }
}

export const audioSynth = new AudioSynthManager();
export default audioSynth;
