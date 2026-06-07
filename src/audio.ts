/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

class SoundSynthesisEngine {
  private ctx: AudioContext | null = null;
  private musicInterval: number | null = null;
  private currentBpm: number = 90;
  private isMusicPlaying: boolean = false;
  private lowpassFilter: BiquadFilterNode | null = null;
  private masterVolume: GainNode | null = null;
  private bgmOsc: OscillatorNode[] = [];
  private isMuted: boolean = false;

  constructor() {
    // Initialized lazily on first user interaction due to browser autoplay policies
  }

  private init() {
    if (this.ctx) return;
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioContextClass();
      
      this.masterVolume = this.ctx.createGain();
      this.masterVolume.gain.setValueAtTime(this.isMuted ? 0 : 0.15, this.ctx.currentTime);
      
      this.lowpassFilter = this.ctx.createBiquadFilter();
      this.lowpassFilter.type = 'lowpass';
      this.lowpassFilter.frequency.setValueAtTime(800, this.ctx.currentTime);
      this.lowpassFilter.Q.setValueAtTime(1, this.ctx.currentTime);

      this.masterVolume.connect(this.lowpassFilter);
      this.lowpassFilter.connect(this.ctx.destination);
    } catch (e) {
      console.warn("Web Audio API not supported fully in this environment", e);
    }
  }

  setMute(muted: boolean) {
    this.isMuted = muted;
    if (this.masterVolume && this.ctx) {
      this.masterVolume.gain.setValueAtTime(muted ? 0 : 0.15, this.ctx.currentTime);
    }
  }

  getIsMuted() {
    return this.isMuted;
  }

  playClick() {
    this.init();
    if (!this.ctx || this.isMuted) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1200, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(300, this.ctx.currentTime + 0.08);
    
    gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.08);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.08);
  }

  playDash() {
    this.init();
    if (!this.ctx || this.isMuted) return;
    const bufferSize = this.ctx.sampleRate * 0.15;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2000, this.ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(100, this.ctx.currentTime + 0.15);
    
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.08, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.15);
    
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    
    noise.start();
    noise.stop(this.ctx.currentTime + 0.15);
  }

  playTeleport() {
    this.init();
    if (!this.ctx || this.isMuted) return;
    const now = this.ctx.currentTime;
    
    // Portal ring / frequency sweep upward
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(1200, now + 0.3);
    
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(185, now);
    osc2.frequency.exponentialRampToValueAtTime(1220, now + 0.3);
    
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.setValueAtTime(0.12, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    
    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start();
    osc2.start();
    osc.stop(now + 0.3);
    osc2.stop(now + 0.3);
  }

  playNearMiss() {
    this.init();
    if (!this.ctx || this.isMuted) return;
    const now = this.ctx.currentTime;
    
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.linearRampToValueAtTime(110, now + 0.45);
    
    // Add LFO to create structural friction / buzz wobble
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.setValueAtTime(18, now);
    lfoGain.gain.setValueAtTime(60, now);
    
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    lfo.start();
    osc.start();
    lfo.stop(now + 0.45);
    osc.stop(now + 0.45);
  }

  playVictory() {
    this.init();
    if (!this.ctx || this.isMuted) return;
    const now = this.ctx.currentTime;
    const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50]; // C major arpeggio
    
    notes.forEach((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.06);
      
      gain.gain.setValueAtTime(0.0, now);
      gain.gain.setValueAtTime(0.08, now + idx * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.6);
      
      osc.connect(gain);
      gain.connect(this.ctx!.destination);
      
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.6);
    });
  }

  playTriggerCharge() {
    this.init();
    if (!this.ctx || this.isMuted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(200, now);
    osc.frequency.exponentialRampToValueAtTime(900, now + 0.4);
    
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start();
    osc.stop(now + 0.4);
  }

  playFailure() {
    this.init();
    if (!this.ctx || this.isMuted) return;
    const now = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(150, now);
    osc1.frequency.linearRampToValueAtTime(80, now + 0.6);
    
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(148, now);
    osc2.frequency.linearRampToValueAtTime(78, now + 0.6);
    
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    
    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc1.start();
    osc2.start();
    osc1.stop(now + 0.6);
    osc2.stop(now + 0.6);
  }

  updateTension(proximityRatio: number) {
    // proximityRatio is 0 (far) to 1 (extremely close)
    this.init();
    if (!this.ctx || !this.lowpassFilter || this.isMuted) return;
    
    // Increase the filter frequency of custom backing elements when close
    // to build subconscious suspense
    const minFreq = 400;
    const maxFreq = 2000;
    const targetFreq = minFreq + (maxFreq - minFreq) * proximityRatio;
    
    this.lowpassFilter.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.1);
    
    // Accelerate heartbeat BPM index
    this.currentBpm = 80 + Math.round(90 * proximityRatio);
  }

  startAmbientTensionMusic() {
    this.init();
    if (this.isMusicPlaying || !this.ctx) return;
    this.isMusicPlaying = true;
    
    let step = 0;
    const beatLength = () => 60 / this.currentBpm;
    
    const playSequencerBeat = () => {
      if (!this.isMusicPlaying || !this.ctx || this.isMuted) return;
      
      const now = this.ctx.currentTime;
      const beatDur = beatLength();
      
      // Heartbeat pulse osc (sub-bass kick)
      if (step % 2 === 0) {
        const kick = this.ctx.createOscillator();
        const kickGain = this.ctx.createGain();
        kick.type = 'sine';
        kick.frequency.setValueAtTime(65, now);
        kick.frequency.exponentialRampToValueAtTime(30, now + 0.15);
        
        kickGain.gain.setValueAtTime(0.15, now);
        kickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        
        kick.connect(kickGain);
        kickGain.connect(this.lowpassFilter!);
        kick.start();
        kick.stop(now + 0.15);
      }
      
      // Synth pulse grid (minimal ambient tone)
      const synthOsc = this.ctx.createOscillator();
      const synthGain = this.ctx.createGain();
      
      synthOsc.type = 'triangle';
      
      // Chords changing depending on steps
      const notes = [130.81, 146.83, 164.81, 196.00]; // C2, D2, E2, G2
      const activeChordIdx = Math.floor(step / 8) % notes.length;
      let noteFreq = notes[activeChordIdx];
      
      if (step % 4 === 1) noteFreq *= 1.5; // harmony fifth
      if (step % 8 === 7) noteFreq *= 1.25; // third variation
      
      synthOsc.frequency.setValueAtTime(noteFreq, now);
      
      synthGain.gain.setValueAtTime(0.03, now);
      synthGain.gain.exponentialRampToValueAtTime(0.001, now + beatDur * 0.8);
      
      synthOsc.connect(synthGain);
      synthGain.connect(this.lowpassFilter!);
      synthOsc.start();
      synthOsc.stop(now + beatDur * 0.8);
      
      step = (step + 1) % 32;
      
      // Recursive schedule using AudioContext timer alignment
      this.musicInterval = window.setTimeout(playSequencerBeat, beatDur * 1000);
    };
    
    playSequencerBeat();
  }

  stopAmbientMusic() {
    this.isMusicPlaying = false;
    if (this.musicInterval) {
      clearTimeout(this.musicInterval);
      this.musicInterval = null;
    }
  }
}

export const SoundEngine = new SoundSynthesisEngine();
