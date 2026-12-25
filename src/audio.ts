import type { SfxName, TrackName } from './types';

type WaveKind = OscillatorType | 'pulse25' | 'pulse12';

interface TrackData {
  ms: number;
  lead: number[];
  harm: number[];
  bass: number[];
  drums: number[];
}

export class NesAudio {
  ctx: AudioContext | null = null;
  muted = false;
  bgmTimer: ReturnType<typeof setInterval> | null = null;
  currentTrack: TrackName | null = null;
  step = 0;
  masterGain: GainNode | null = null;
  noiseBuffer: AudioBuffer | null = null;
  pulse25: PeriodicWave | null = null;
  pulse12: PeriodicWave | null = null;
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.bgmTimer = null;
    this.currentTrack = null;
    this.step = 0;
    this.masterGain = null;
    this.noiseBuffer = null;
    this.pulse25 = null;
    this.pulse12 = null;
  }

  buildPulseWave(duty: number): PeriodicWave | null {
    if (!this.ctx) return null;
    // Exact Fourier series of a rectangular pulse wave with duty cycle d:
    // a_n = 0, b_n = (2 / (n * pi)) * sin(n * pi * d)
    const N = 24;
    const real = new Float32Array(N);
    const imag = new Float32Array(N);
    for (let n = 1; n < N; n++) {
      imag[n] = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * duty);
    }
    return this.ctx.createPeriodicWave(real, imag, { disableNormalization: false });
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.28;
    this.masterGain.connect(this.ctx.destination);

    this.pulse25 = this.buildPulseWave(0.25);
    this.pulse12 = this.buildPulseWave(0.125);

    const len = this.ctx.sampleRate;
    this.noiseBuffer = this.ctx.createBuffer(1, len, len);
    const data = this.noiseBuffer.getChannelData(0);
    // 15-bit LFSR-like crunchy retro noise
    for (let i = 0; i < len; i++) data[i] = (i % 2 === 0) ? (Math.random() > 0.5 ? 1 : -1) : data[i - 1];
  }

  setMuted(m: boolean): void {
    this.muted = m;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(m ? 0 : 0.28, this.ctx.currentTime);
    }
  }

  m2f(n: number): number { return 440 * Math.pow(2, (n - 69) / 12); }

  tone(type: WaveKind, freq: number, dur: number, vol = 0.16, slideTo: number | null = null, delay = 0, vibrato = false): void {
    if (!this.ctx || !this.masterGain || this.muted || !freq) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    if (type === 'pulse25' && this.pulse25) osc.setPeriodicWave(this.pulse25);
    else if (type === 'pulse12' && this.pulse12) osc.setPeriodicWave(this.pulse12);
    else osc.type = (type === 'pulse25' || type === 'pulse12') ? 'square' : type;

    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(28, slideTo), t + dur);
    } else if (vibrato && dur >= 0.08) {
      // Subtle authentic NES pitch vibrato
      osc.frequency.setValueAtTime(freq, t + 0.02);
      osc.frequency.linearRampToValueAtTime(freq * 1.012, t + dur * 0.5);
      osc.frequency.linearRampToValueAtTime(freq * 0.992, t + dur);
    }

    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + dur + 0.015);
  }

  noise(dur: number, vol = 0.16, freq = 1600, delay = 0): void {
    if (!this.ctx || !this.masterGain || this.muted || !this.noiseBuffer) return;
    const t = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(freq, t);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filt);
    filt.connect(g);
    g.connect(this.masterGain);
    src.start(t);
    src.stop(t + dur + 0.015);
  }

  sfx(name: SfxName): void {
    this.init();
    if (!this.ctx || this.muted) return;
    switch (name) {
      case 'swing': this.noise(0.05, 0.14, 3000); break;
      case 'hit':
        this.noise(0.07, 0.30, 1000);
        this.tone('pulse25', 250, 0.065, 0.25, 68);
        break;
      case 'heavy':
        this.noise(0.16, 0.40, 500);
        this.tone('pulse12', 200, 0.14, 0.32, 46);
        this.tone('pulse25', 380, 0.09, 0.20, 82);
        break;
      case 'stomp':
        this.noise(0.11, 0.34, 600);
        this.tone('triangle', 150, 0.11, 0.34, 40);
        break;
      case 'bounce':
        this.noise(0.06, 0.22, 420);
        this.tone('triangle', 110, 0.08, 0.26, 38);
        break;
      case 'spin':
        this.noise(0.13, 0.20, 3400);
        this.tone('pulse25', 580, 0.11, 0.17, 210);
        break;
      case 'knee':
        this.tone('pulse25', 240, 0.18, 0.27, 760);
        this.noise(0.14, 0.26, 1600);
        break;
      case 'upper':
        this.tone('pulse12', 220, 0.22, 0.28, 960);
        this.noise(0.14, 0.22, 2400);
        break;
      case 'jump': this.tone('pulse25', 195, 0.11, 0.15, 510); break;
      case 'crate':
        this.noise(0.18, 0.32, 650);
        this.tone('triangle', 165, 0.12, 0.28, 42);
        break;
      case 'explode':
        this.noise(0.45, 0.50, 300);
        this.tone('pulse12', 140, 0.38, 0.32, 30);
        break;
      case 'bossWarn':
        [330, 440, 330, 440].forEach((f, i) => this.tone('pulse12', f, 0.12, 0.22, null, i * 0.14));
        break;
      case 'burnovPoof':
        [660, 520, 400, 300, 200].forEach((f, i) => this.tone('pulse12', f, 0.07, 0.22, null, i * 0.055));
        this.noise(0.28, 0.26, 2200);
        break;
      case 'heal':
        [523, 659, 784, 1046].forEach((f, i) => this.tone('pulse25', f, 0.07, 0.20, null, i * 0.055));
        break;
      case 'block':
        this.tone('pulse12', 880, 0.045, 0.22, 420);
        this.noise(0.035, 0.16, 4200);
        break;
      case 'doorOpen':
        [392, 523, 659].forEach((f, i) => this.tone('pulse25', f, 0.08, 0.19, null, i * 0.07));
        break;
      case 'ceilingSlam':
        this.noise(0.24, 0.42, 260);
        this.tone('triangle', 120, 0.20, 0.34, 34);
        break;
      case 'pickup':
        this.tone('pulse25', 587, 0.06, 0.18);
        this.tone('pulse25', 880, 0.09, 0.18, null, 0.06);
        break;
      case 'ko':
        this.noise(0.24, 0.28, 650);
        this.tone('pulse25', 400, 0.24, 0.22, 70);
        break;
      case 'playerHit':
        this.tone('pulse12', 155, 0.15, 0.28, 62);
        this.noise(0.11, 0.24, 580);
        break;
      case 'go':
        this.tone('pulse25', 660, 0.08, 0.18);
        this.tone('pulse25', 880, 0.12, 0.20, null, 0.085);
        break;
      case 'select': this.tone('pulse25', 640, 0.05, 0.16); break;
      case 'start':
        [440, 554, 659, 880].forEach((f, i) => this.tone('pulse25', f, 0.09, 0.22, null, i * 0.06));
        break;
      case 'alarm': this.tone('pulse12', 920, 0.11, 0.18, 640); break;
      case 'orb': this.tone('triangle', 680, 0.18, 0.22, 220); break;
      case 'stageClear':
        [523, 659, 784, 659, 784, 1046, 1046].forEach((f, i) =>
          this.tone('pulse25', f, i >= 5 ? 0.28 : 0.10, 0.21, null, i * 0.105));
        break;
      case 'gameOver':
        [392, 370, 349, 311, 261].forEach((f, i) =>
          this.tone('pulse25', f, 0.20, 0.19, null, i * 0.18));
        break;
    }
  }

  stopBgm() {
    if (this.bgmTimer) { clearInterval(this.bgmTimer); this.bgmTimer = null; }
    this.currentTrack = null;
  }

  playBgm(trackName: TrackName): void {
    if (this.currentTrack === trackName) return;
    this.stopBgm();
    this.currentTrack = trackName;
    this.step = 0;

    // Full 128-step multi-section (A + B + Chorus + Drum Fills!) authentic 1989 FC 2A03 compositions
    const tracks: Record<TrackName, TrackData> = {
      title: {
        ms: 126,
        lead: [
          64,0,64,67, 69,0,67,64, 62,0,64,62, 59,0,0,0,
          60,0,60,62, 64,0,67,64, 62,60,59,57, 59,0,62,64,
          69,0,69,71, 72,0,71,69, 67,0,69,67, 64,0,67,0,
          69,0,71,72, 74,0,72,71, 69,67,64,62, 64,0,0,0,
          // Chorus (high heroic register)
          76,0,76,74, 72,0,71,69, 71,0,72,74, 71,0,67,0,
          69,0,72,76, 74,0,72,71, 69,67,64,67, 69,0,0,0,
          72,0,74,76, 79,0,76,74, 72,0,71,69, 71,0,74,0,
          76,74,72,71, 69,67,64,62, 64,0,64,0, 0,0,0,0
        ],
        harm: [
          57,60,64,60, 57,60,64,60, 55,59,62,59, 52,55,59,55,
          53,57,60,57, 55,59,62,59, 57,60,64,60, 52,55,59,0
        ],
        bass: [
          45,45,57,45, 45,45,57,45, 43,43,55,43, 40,40,52,40,
          41,41,53,41, 43,43,55,43, 45,45,43,43, 40,40,43,44
        ],
        drums: [1,2,3,2, 1,2,3,2, 1,2,3,2, 1,4,5,6]
      },
      stage1: {
        ms: 108,
        lead: [
          // A-Section: Driving urban martial-arts rock
          69,69,0,72, 74,0,72,69, 67,0,69,67, 64,0,62,64,
          69,0,72,74, 76,0,74,72, 71,72,71,67, 69,0,0,0,
          65,65,0,69, 72,0,69,65, 67,0,71,74, 72,0,71,67,
          69,0,76,74, 72,71,69,67, 64,67,69,71, 69,0,0,0,
          // B-Section Chorus: High soaring lead with 12.5% duty switch!
          76,0,76,79, 81,0,79,76, 74,0,76,74, 71,0,67,71,
          72,0,76,79, 76,0,74,72, 74,72,71,69, 71,0,0,0,
          76,74,72,69, 74,0,72,71, 72,0,74,76, 79,0,76,74,
          72,71,69,67, 64,67,69,72, 69,0,0,0, 0,0,0,0
        ],
        harm: [
          60,64,69,64, 60,64,69,64, 59,62,67,62, 57,60,64,60,
          57,60,65,60, 59,62,67,62, 60,64,69,64, 59,62,64,0
        ],
        bass: [
          45,45,57,45, 45,57,45,48, 43,43,55,43, 40,40,52,43,
          41,41,53,41, 43,43,55,43, 45,45,43,43, 40,43,45,47
        ],
        drums: [1,2,3,2, 1,1,3,2, 1,2,3,2, 1,4,5,6]
      },
      stage2: {
        ms: 102,
        lead: [
          62,0,65,69, 72,0,70,69, 67,0,69,67, 65,0,62,0,
          62,65,69,74, 72,0,70,69, 67,65,64,62, 64,0,0,0,
          74,0,74,72, 70,0,69,67, 69,0,70,69, 67,0,65,64,
          62,65,69,70, 72,0,70,69, 67,65,64,60, 62,0,0,0,
          // B-Section: Urgent rooftop & chopper aerial rush!
          77,0,77,74, 72,0,74,77, 79,0,77,74, 72,0,69,0,
          70,0,74,77, 76,0,74,72, 74,72,70,69, 69,0,0,0,
          74,0,77,81, 79,0,77,74, 72,0,74,76, 77,0,74,0,
          72,70,69,67, 65,64,62,60, 62,0,0,0, 0,0,0,0
        ],
        harm: [
          57,62,65,62, 58,62,65,62, 55,60,64,60, 57,61,64,61
        ],
        bass: [
          38,38,50,38, 38,50,38,41, 43,43,55,43, 45,45,57,45,
          46,46,58,46, 43,43,55,43, 45,45,43,41, 38,38,41,40
        ],
        drums: [1,2,3,2, 1,2,3,3, 1,2,3,1, 4,5,6,3]
      },
      stage3: {
        ms: 98,
        lead: [
          64,67,71,67, 64,67,72,71, 64,67,71,67, 66,63,59,0,
          60,64,67,64, 62,66,69,66, 64,62,60,59, 57,59,64,0,
          71,71,0,74, 76,0,74,71, 72,0,71,69, 67,0,64,0,
          66,0,69,71, 72,0,71,69, 67,66,64,63, 64,0,0,0,
          // B-Section: Ominous fortress tension
          76,71,76,79, 78,74,78,81, 79,76,74,71, 72,0,69,0,
          71,67,71,74, 72,69,72,76, 74,72,71,69, 66,0,59,0,
          64,67,71,76, 74,71,69,67, 66,69,72,76, 75,0,71,0,
          76,0,74,72, 71,69,67,66, 64,0,0,0, 0,0,0,0
        ],
        harm: [55,59,64,59, 55,59,64,62, 57,60,64,60, 59,57,55,0],
        bass: [
          40,40,52,40, 40,52,40,43, 45,45,57,45, 42,42,54,47,
          36,36,48,36, 38,38,50,38, 40,40,43,45, 47,45,43,42
        ],
        drums: [1,2,3,1, 1,2,3,2, 1,1,3,2, 4,5,6,3]
      },
      boss: {
        ms: 92,
        lead: [
          69,0,68,69, 72,0,71,69, 68,69,68,64, 65,0,64,0,
          69,0,72,74, 76,0,74,72, 71,72,71,68, 69,0,64,0,
          76,76,0,75, 76,0,79,76, 74,0,72,71, 72,0,69,0,
          68,0,71,74, 72,0,71,69, 68,69,68,64, 69,0,0,0,
          // Relentless double-time shredding climax!
          81,79,76,79, 81,0,79,76, 77,76,74,72, 74,0,71,0,
          76,74,72,71, 72,0,76,79, 80,0,76,74, 76,0,0,0,
          81,0,80,81, 84,0,83,81, 80,81,80,76, 77,0,76,0,
          74,72,71,69, 68,69,71,74, 76,0,69,0, 0,0,0,0
        ],
        harm: [60,64,69,64, 59,64,68,64, 57,60,65,60, 56,59,64,59],
        bass: [
          45,45,45,57, 48,48,47,47, 44,44,44,56, 45,45,40,40
        ],
        drums: [1,2,3,1, 1,2,3,3, 1,1,3,1, 4,5,6,3]
      },
      ending: {
        ms: 145,
        lead: [
          60,0,64,67, 72,0,71,69, 67,0,64,0, 62,0,0,0,
          65,0,69,72, 74,0,72,71, 69,0,67,0, 64,0,0,0,
          69,0,72,76, 74,0,72,69, 67,0,72,71, 72,0,0,0,
          74,0,72,71, 69,0,67,64, 62,0,64,67, 60,0,0,0
        ],
        harm: [55,0,60,64, 64,0,64,60, 59,0,59,0, 55,0,0,0],
        bass: [48,0,55,48, 45,0,52,45, 41,0,48,41, 43,0,50,43],
        drums: [1,0,2,0, 3,0,2,0]
      }
    };

    const t = tracks[trackName];
    if (!t) return;
    this.bgmTimer = setInterval(() => {
      if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
      const s = this.step++;
      const ln = t.lead[s % t.lead.length];
      const hn = t.harm[s % t.harm.length];
      const bn = t.bass[s % t.bass.length];
      const dn = t.drums[s % t.drums.length];

      // Dynamic FC duty switching: A-section 25% pulse, Chorus B-section (steps 64..127) crisp 12.5% pulse!
      const inChorus = (s % 128) >= 64 && t.lead.length > 64;
      if (ln > 0) this.tone(inChorus ? 'pulse12' : 'pulse25', this.m2f(ln), t.ms * 0.00090, inChorus ? 0.115 : 0.125, null, 0, true);
      if (hn > 0) this.tone(inChorus ? 'pulse25' : 'pulse12', this.m2f(hn), t.ms * 0.00068, 0.055);
      if (bn > 0) this.tone('triangle', this.m2f(bn), t.ms * 0.00092, 0.22);

      if (dn === 1) {
        this.tone('triangle', 135, 0.055, 0.27, 38);
        this.noise(0.018, 0.08, 380);
      } else if (dn === 2) {
        this.noise(0.020, 0.055, 6000);
      } else if (dn === 3) {
        this.noise(0.068, 0.135, 2000);
        this.tone('triangle', 190, 0.035, 0.10, 75);
      } else if (dn === 4) {
        // Tom-tom Fill High
        this.tone('triangle', 260, 0.065, 0.24, 140);
      } else if (dn === 5) {
        // Tom-tom Fill Mid
        this.tone('triangle', 195, 0.065, 0.24, 105);
      } else if (dn === 6) {
        // Tom-tom Fill Low
        this.tone('triangle', 145, 0.075, 0.26, 68);
      }
    }, t.ms);
  }
}
export const audio = new NesAudio();
