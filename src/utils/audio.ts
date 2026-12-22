/**
 * Synthesized Ambient Sound Generator using Web Audio API
 * Generates continuous calming sounds (Rain, Alpha Waves, White Noise, Gentle Wind, Zen Chime)
 * 100% client-side, zero network dependencies, pristine quality
 */

class SoundEngine {
  private ctx: AudioContext | null = null;
  private currentTrack: string | null = null;
  private nodes: { [key: string]: any } = {};
  private masterGain: GainNode | null = null;
  private volume: number = 0.5;

  private initContext() {
    if (typeof window === 'undefined') return;
    if (!this.ctx || this.ctx.state === 'closed') {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);
    }
  }

  public getVolume(): number {
    return this.volume;
  }

  public getCurrentTrack(): string | null {
    return this.currentTrack;
  }

  public stop() {
    if (!this.ctx) {
      this.currentTrack = null;
      return;
    }
    try {
      Object.keys(this.nodes).forEach((key) => {
        try {
          if (this.nodes[key].stop) this.nodes[key].stop();
          if (this.nodes[key].disconnect) this.nodes[key].disconnect();
        } catch {
          // ignore already stopped
        }
      });
      this.nodes = {};
      this.currentTrack = null;
    } catch (e) {
      console.warn('Error stopping sound:', e);
    }
  }

  // 1. Soothing Rain Sound (Filtered pink noise with subtle modulation)
  public playRain() {
    this.stop();
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const bufferSize = 2 * this.ctx.sampleRate;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;

    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      output[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.24));
      b6 = white * 0.115926;
    }

    const whiteNoise = this.ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;
    whiteNoise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1150, this.ctx.currentTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.85, this.ctx.currentTime);

    whiteNoise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    whiteNoise.start();
    this.nodes = { whiteNoise, filter, gain };
    this.currentTrack = 'rain';
  }

  // 2. Alpha Brainwaves 10Hz (Super-Focus & Calm Learning)
  public playAlphaWaves() {
    this.stop();
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const oscLeft = this.ctx.createOscillator();
    const oscRight = this.ctx.createOscillator();
    oscLeft.type = 'sine';
    oscRight.type = 'sine';
    oscLeft.frequency.setValueAtTime(210, this.ctx.currentTime);
    oscRight.frequency.setValueAtTime(200, this.ctx.currentTime);

    const merger = this.ctx.createChannelMerger(2);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.32, this.ctx.currentTime);

    oscLeft.connect(merger, 0, 0);
    oscRight.connect(merger, 0, 1);
    merger.connect(gain);
    gain.connect(this.masterGain);

    oscLeft.start();
    oscRight.start();

    this.nodes = { oscLeft, oscRight, gain, merger };
    this.currentTrack = 'alpha';
  }

  // 3. Cozy Fireplace / Coffee Shop Warmth
  public playFireplace() {
    this.stop();
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const bufferSize = 2 * this.ctx.sampleRate;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    let lastOut = 0.0;

    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      output[i] = (lastOut + 0.03 * white) / 1.03;
      lastOut = output[i];
      // Warm brown roar + gentle subtle embers crackle
      const crackle = Math.random() < 0.0012 ? (Math.random() * 2 - 1) * 0.45 : 0;
      output[i] = Math.max(-1, Math.min(1, output[i] * 4.5 + crackle));
    }

    const brownNoise = this.ctx.createBufferSource();
    brownNoise.buffer = noiseBuffer;
    brownNoise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(800, this.ctx.currentTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.8, this.ctx.currentTime);

    brownNoise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    brownNoise.start();
    this.nodes = { brownNoise, filter, gain };
    this.currentTrack = 'fireplace';
  }

  // 4. Pure Soft White Noise for Deep Focus
  public playWhiteNoise() {
    this.stop();
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    const bufferSize = 2 * this.ctx.sampleRate;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = (Math.random() * 2 - 1) * 0.24;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1000, this.ctx.currentTime);
    filter.Q.setValueAtTime(0.35, this.ctx.currentTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.75, this.ctx.currentTime);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    noise.start();
    this.nodes = { noise, filter, gain };
    this.currentTrack = 'whitenoise';
  }

  // Notification Chimes (For Pomodoro Timer start/finish, task check)
  public playZenChime() {
    this.initContext();
    if (!this.ctx) return;

    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6 Tibetan singing chime
    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

      const startTime = this.ctx.currentTime + idx * 0.12;
      const duration = 2.5;

      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(0.2, startTime + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + duration);
    });
  }

  // Soft Task Check Sound
  public playSuccessPing() {
    this.initContext();
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(587.33, this.ctx.currentTime); // D5
    osc.frequency.exponentialRampToValueAtTime(880, this.ctx.currentTime + 0.15); // A5

    gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.3);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.35);
  }

  // Soft Focus Start Sound
  public playFocusStart() {
    this.initContext();
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, this.ctx.currentTime); // A4
    osc.frequency.exponentialRampToValueAtTime(659.25, this.ctx.currentTime + 0.18); // E5

    gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.25);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.28);
  }

  // 7. Clear Pleasant Session Start Alarm Bell (Ding-Dong School Chime)
  public playAlarm() {
    this.initContext();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      // First chime (High tone E5 - 659.25Hz)
      const osc1 = this.ctx.createOscillator();
      const gain1 = this.ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(659.25, now);
      gain1.gain.setValueAtTime(0.35, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
      osc1.connect(gain1);
      gain1.connect(this.ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.65);

      // Second chime (Medium tone C5 - 523.25Hz)
      const osc2 = this.ctx.createOscillator();
      const gain2 = this.ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(523.25, now + 0.25);
      gain2.gain.setValueAtTime(0.4, now + 0.25);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
      osc2.connect(gain2);
      gain2.connect(this.ctx.destination);
      osc2.start(now + 0.25);
      osc2.stop(now + 0.95);

      // Third chime (Resolve tone G4 - 392Hz)
      const osc3 = this.ctx.createOscillator();
      const gain3 = this.ctx.createGain();
      osc3.type = 'sine';
      osc3.frequency.setValueAtTime(783.99, now + 0.5); // G5 bright bell
      gain3.gain.setValueAtTime(0.3, now + 0.5);
      gain3.gain.exponentialRampToValueAtTime(0.0001, now + 1.4);
      osc3.connect(gain3);
      gain3.connect(this.ctx.destination);
      osc3.start(now + 0.5);
      osc3.stop(now + 1.45);
    } catch (e) {
      console.warn('Audio alarm error:', e);
    }
  }

  // Soft Notice Sound
  public playNotice() {
    this.initContext();
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(349.23, this.ctx.currentTime); // F4
    gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.25);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.28);
  }

  // Soft Subtle Click for Chat and Tabs
  public playSoftClick() {
    this.initContext();
    if (!this.ctx) return;

    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(600, this.ctx.currentTime);
      gain.gain.setValueAtTime(0.04, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.05);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start();
      osc.stop(this.ctx.currentTime + 0.06);
    } catch {}
  }

  // Card Flip Sound Effect
  public playCardFlip() {
    this.playSoftClick();
  }

  // ========================================================
  // STUDY TIMER & NOTIFICATION ALERT TONES
  // ========================================================

  /**
   * 1. Calm Sound (صوت هادئ)
   * Meditative Tibetan singing bowl chime with warm, tranquil harmonics
   */
  public playCalmTone() {
    this.initContext();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const notes = [
        { freq: 432, gain: 0.24, decay: 2.8 },    // 432Hz harmonic root
        { freq: 540, gain: 0.18, decay: 2.6 },    // Major 3rd
        { freq: 648, gain: 0.15, decay: 2.4 },    // 5th
        { freq: 864, gain: 0.12, decay: 2.0 },    // Octave
        { freq: 1296, gain: 0.06, decay: 1.6 },   // High shimmer
      ];

      notes.forEach((item, idx) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(item.freq, now);

        const startTime = now + idx * 0.05;
        gainNode.gain.setValueAtTime(0, startTime);
        gainNode.gain.linearRampToValueAtTime(item.gain, startTime + 0.06);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, startTime + item.decay);

        osc.connect(gainNode);
        gainNode.connect(this.ctx.destination);

        osc.start(startTime);
        osc.stop(startTime + item.decay + 0.05);
      });
    } catch (e) {
      console.warn('Calm tone error:', e);
    }
  }

  /**
   * 2. Motivational Chime (جرس تحفيزي)
   * Bright, energetic ascending school chime & victory bell
   */
  public playMotivationalTone() {
    this.initContext();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      // Uplifting 4-tone ascending school chime: E5 -> G#5 -> B5 -> E6
      const bellPitches = [659.25, 830.61, 987.77, 1318.51];
      bellPitches.forEach((freq, idx) => {
        if (!this.ctx) return;
        const startTime = now + idx * 0.14;
        const duration = 1.25;

        // Primary bell oscillator
        const osc = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();
        osc.type = 'triangle'; // Brass school bell resonance
        osc.frequency.setValueAtTime(freq, startTime);

        // Overtone harmonic for shimmer
        const overtone = this.ctx.createOscillator();
        const overtoneGain = this.ctx.createGain();
        overtone.type = 'sine';
        overtone.frequency.setValueAtTime(freq * 2.75, startTime);

        gainNode.gain.setValueAtTime(0, startTime);
        gainNode.gain.linearRampToValueAtTime(0.32, startTime + 0.015);
        gainNode.gain.exponentialRampToValueAtTime(0.0005, startTime + duration);

        overtoneGain.gain.setValueAtTime(0, startTime);
        overtoneGain.gain.linearRampToValueAtTime(0.08, startTime + 0.01);
        overtoneGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration * 0.6);

        osc.connect(gainNode);
        gainNode.connect(this.ctx.destination);
        overtone.connect(overtoneGain);
        overtoneGain.connect(this.ctx.destination);

        osc.start(startTime);
        osc.stop(startTime + duration + 0.05);
        overtone.start(startTime);
        overtone.stop(startTime + duration + 0.05);
      });
    } catch (e) {
      console.warn('Motivational tone error:', e);
    }
  }

  /**
   * 3. Nature Sound (صوت طبيعي)
   * Synthesized tranquil raindrops and pure natural spring water ripples
   */
  public playNatureTone() {
    this.initContext();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      // 4 successive resonant water drops with upward acoustic scoops
      const drops = [
        { start: 0, fromFreq: 850, toFreq: 1550, dur: 0.18, vol: 0.35 },
        { start: 0.16, fromFreq: 1050, toFreq: 1850, dur: 0.17, vol: 0.38 },
        { start: 0.32, fromFreq: 1250, toFreq: 2150, dur: 0.22, vol: 0.33 },
        { start: 0.48, fromFreq: 980, toFreq: 1700, dur: 0.28, vol: 0.26 },
      ];

      drops.forEach((d) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();
        const t = now + d.start;

        osc.type = 'sine';
        osc.frequency.setValueAtTime(d.fromFreq, t);
        osc.frequency.exponentialRampToValueAtTime(d.toFreq, t + d.dur * 0.45);

        gainNode.gain.setValueAtTime(0, t);
        gainNode.gain.linearRampToValueAtTime(d.vol, t + 0.01);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, t + d.dur);

        osc.connect(gainNode);
        gainNode.connect(this.ctx.destination);

        osc.start(t);
        osc.stop(t + d.dur + 0.05);
      });

      // Harmonious gentle water bowl acoustic resonance
      const subOsc = this.ctx.createOscillator();
      const subGain = this.ctx.createGain();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(523.25, now + 0.2); // C5 nature resonance
      subGain.gain.setValueAtTime(0, now + 0.2);
      subGain.gain.linearRampToValueAtTime(0.14, now + 0.24);
      subGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.3);

      subOsc.connect(subGain);
      subGain.connect(this.ctx.destination);
      subOsc.start(now + 0.2);
      subOsc.stop(now + 1.35);
    } catch (e) {
      console.warn('Nature tone error:', e);
    }
  }

  /**
   * 4. Smart Digital Ping (نغمة رقمية ذكية)
   * Crisp, modern dual-pulse alert
   */
  public playPingTone() {
    this.initContext();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc1 = this.ctx.createOscillator();
      const gain1 = this.ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(880, now); // A5
      gain1.gain.setValueAtTime(0.24, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc1.connect(gain1);
      gain1.connect(this.ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.2);

      const osc2 = this.ctx.createOscillator();
      const gain2 = this.ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(1760, now + 0.09); // A6
      gain2.gain.setValueAtTime(0.2, now + 0.09);
      gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
      osc2.connect(gain2);
      gain2.connect(this.ctx.destination);
      osc2.start(now + 0.09);
      osc2.stop(now + 0.5);
    } catch (e) {
      console.warn('Ping tone error:', e);
    }
  }

  /**
   * Central method: Play the user's chosen alert tone (or a specific tone by ID)
   */
  public playAlertTone(toneId?: AlertToneId) {
    const tone = toneId || this.getSelectedAlertTone();
    switch (tone) {
      case 'calm':
        this.playCalmTone();
        break;
      case 'motivational':
        this.playMotivationalTone();
        break;
      case 'nature':
        this.playNatureTone();
        break;
      case 'ping':
        this.playPingTone();
        break;
      default:
        this.playCalmTone();
        break;
    }
  }

  /**
   * Get student's configured alert tone from localStorage
   */
  public getSelectedAlertTone(): AlertToneId {
    if (typeof window === 'undefined') return 'calm';
    try {
      const saved = localStorage.getItem('taleb_alert_tone');
      if (saved === 'calm' || saved === 'motivational' || saved === 'nature' || saved === 'ping') {
        return saved;
      }
    } catch {}
    return 'calm';
  }

  /**
   * Save student's alert tone choice and notify any listeners
   */
  public setSelectedAlertTone(tone: AlertToneId) {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem('taleb_alert_tone', tone);
      window.dispatchEvent(new CustomEvent('taleb_alert_tone_changed', { detail: tone }));
    } catch {}
  }
}

export type AlertToneId = 'calm' | 'motivational' | 'nature' | 'ping';

export interface AlertToneInfo {
  id: AlertToneId;
  name: string;
  tagline: string;
  description: string;
  icon: string;
  badge: string;
  accentClass: string;
  borderActiveClass: string;
  bgActiveClass: string;
}

export const ALERT_TONES_LIST: AlertToneInfo[] = [
  {
    id: 'calm',
    name: 'صوت هادئ',
    tagline: 'رنين تأملي وزين مريح للأعصاب',
    description: 'ترددات متناغمة مستوحاة من الأجراس التأملية، تمنحك هدوءاً وتزيل التوتر أثناء المذاكرة.',
    icon: '🧘',
    badge: 'مريح ومدروس',
    accentClass: 'text-teal-600 dark:text-teal-400',
    borderActiveClass: 'border-teal-500 bg-teal-50/70 dark:bg-teal-950/40',
    bgActiveClass: 'bg-teal-500 text-white',
  },
  {
    id: 'motivational',
    name: 'جرس تحفيزي',
    tagline: 'جرس المدرسة والنجاح النشط',
    description: 'نغمة تصاعدية مبهجة وحيوية توقظ حماسك وتدفعك للإنجاز فور انتهاء الوقت أو وصول إشعار.',
    icon: '🔔',
    badge: 'طاقة ونشاط',
    accentClass: 'text-amber-600 dark:text-amber-400',
    borderActiveClass: 'border-amber-500 bg-amber-50/70 dark:bg-amber-950/40',
    bgActiveClass: 'bg-amber-500 text-white',
  },
  {
    id: 'nature',
    name: 'صوت طبيعي',
    tagline: 'قطرات ماء ونسيم واحة عذبة',
    description: 'أصوات قطرات ندى متتالية رقيقة ولمسة طبيعية هادئة تريح ذهنك بين جلسات التركيز.',
    icon: '🌿',
    badge: 'طبيعي ومنعش',
    accentClass: 'text-emerald-600 dark:text-emerald-400',
    borderActiveClass: 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/40',
    bgActiveClass: 'bg-emerald-500 text-white',
  },
  {
    id: 'ping',
    name: 'نغمة رقمية ذكية',
    tagline: 'نبضة حديثة سريعة وواضحة',
    description: 'تنبيه رقمي خفيف وعالي الوضوح لا يشتت الانتباه ومناسب لأوقات المراجعة السريعة.',
    icon: '⚡',
    badge: 'خفيف وعصري',
    accentClass: 'text-indigo-600 dark:text-indigo-400',
    borderActiveClass: 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40',
    bgActiveClass: 'bg-indigo-500 text-white',
  },
];

export const soundEngine = new SoundEngine();

// ==========================================
// ADVANCED SPEECH SYNTHESIS ENGINE (TTS)
// Features:
// 1. Message Queue for smooth consecutive utterance delivery
// 2. Instant cancellation of prior speech when a new speech request arrives
// 3. onboundary events for precise visual word/pointer synchronization
// 4. onend transitions without awkward pauses
// 5. Intelligent Autoplay-Policy error detection and one-click manual activation
// ==========================================

export interface SpeechQueueItem {
  id: string;
  text: string;
  rate?: number;
  pitch?: number;
  lang?: string;
  onBoundary?: (charIndex: number, charLength?: number, word?: string) => void;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (err: any) => void;
}

export interface SpeechEngineState {
  isPlaying: boolean;
  isPaused: boolean;
  isAutoplayBlocked: boolean;
  currentText: string | null;
  currentCharIndex: number;
  currentWord: string | null;
  queueLength: number;
}

export class SpeechEngine {
  private queue: SpeechQueueItem[] = [];
  private isPlaying: boolean = false;
  private isPaused: boolean = false;
  private isAutoplayBlocked: boolean = false;
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private currentItem: SpeechQueueItem | null = null;
  private currentCharIndex: number = 0;
  private currentWord: string | null = null;
  private pendingBlockedItem: SpeechQueueItem | null = null;
  private listeners: Set<(state: SpeechEngineState) => void> = new Set();
  private voicesCache: SpeechSynthesisVoice[] = [];

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = () => {
        try {
          this.voicesCache = window.speechSynthesis.getVoices();
        } catch {}
      };
      try {
        this.voicesCache = window.speechSynthesis.getVoices();
      } catch {}
    }
  }

  public subscribe(listener: (state: SpeechEngineState) => void): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => this.listeners.delete(listener);
  }

  private notify() {
    const state = this.getState();
    this.listeners.forEach((fn) => {
      try {
        fn(state);
      } catch (e) {
        console.warn('SpeechEngine subscriber error:', e);
      }
    });
  }

  public getState(): SpeechEngineState {
    return {
      isPlaying: this.isPlaying,
      isPaused: this.isPaused,
      isAutoplayBlocked: this.isAutoplayBlocked,
      currentText: this.currentItem ? this.currentItem.text : null,
      currentCharIndex: this.currentCharIndex,
      currentWord: this.currentWord,
      queueLength: this.queue.length,
    };
  }

  /**
   * Cancel any active speech immediately and flush the queue.
   */
  public cancelCurrentSpeech() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
    } catch {}

    if (this.currentItem && this.currentItem.onEnd) {
      try {
        this.currentItem.onEnd();
      } catch {}
    }

    this.queue = [];
    this.isPlaying = false;
    this.isPaused = false;
    this.currentUtterance = null;
    this.currentItem = null;
    this.currentCharIndex = 0;
    this.currentWord = null;
    this.notify();
  }

  /**
   * Stop speech (alias for cancelCurrentSpeech)
   */
  public stop() {
    this.cancelCurrentSpeech();
  }

  /**
   * Queue and speak text.
   * By default (interrupt = true), cancels any ongoing speech immediately.
   */
  public speak(
    input: string | Omit<SpeechQueueItem, 'id'>,
    interrupt: boolean = true
  ): string {
    const id = `tts-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const item: SpeechQueueItem =
      typeof input === 'string'
        ? { id, text: input.trim() }
        : { ...input, id, text: input.text.trim() };

    if (!item.text) return id;

    if (interrupt) {
      this.cancelCurrentSpeech();
    }

    // Split overly long paragraphs into natural sentences to prevent browser synthesis timeout bugs
    const sentences = this.splitIntoSentences(item.text);
    if (sentences.length > 1) {
      sentences.forEach((sentence, idx) => {
        this.queue.push({
          ...item,
          id: `${id}-part-${idx}`,
          text: sentence,
          onStart: idx === 0 ? item.onStart : undefined,
          onEnd: idx === sentences.length - 1 ? item.onEnd : undefined,
        });
      });
    } else {
      this.queue.push(item);
    }

    if (!this.isPlaying) {
      this.processNextInQueue();
    } else {
      this.notify();
    }

    return id;
  }

  /**
   * Split Arabic/Latin text into digestible clauses for flawless continuous delivery
   */
  private splitIntoSentences(text: string): string[] {
    const delimiters = new Set(['.', '،', '؛', ':', '!', '?', '\n']);
    const parts: string[] = [];
    let current = '';

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      current += ch;
      if (delimiters.has(ch) && (i === text.length - 1 || /\s/.test(text[i + 1]))) {
        const trimmed = current.trim();
        if (trimmed.length > 0) parts.push(trimmed);
        current = '';
        while (i + 1 < text.length && /\s/.test(text[i + 1])) i++;
      }
    }

    const tail = current.trim();
    if (tail.length > 0) parts.push(tail);
    return parts.length > 0 ? parts : [text];
  }

  /**
   * Dequeue and execute next utterance via onend chaining
   */
  private processNextInQueue() {
    if (this.queue.length === 0) {
      this.isPlaying = false;
      this.isPaused = false;
      this.currentItem = null;
      this.currentUtterance = null;
      this.currentCharIndex = 0;
      this.currentWord = null;
      this.notify();
      return;
    }

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      console.warn('SpeechSynthesis is not supported on this browser.');
      return;
    }

    const nextItem = this.queue.shift()!;
    this.currentItem = nextItem;
    this.isPlaying = true;
    this.isPaused = false;
    this.currentCharIndex = 0;
    this.currentWord = null;

    try {
      const utterance = new SpeechSynthesisUtterance(nextItem.text);
      utterance.lang = nextItem.lang || 'ar-DZ';
      utterance.rate = nextItem.rate || 0.95;
      utterance.pitch = nextItem.pitch || 1.0;

      // Match Arabic voice if available
      const arabicVoice = this.voicesCache.find(
        (v) => v.lang.startsWith('ar') || v.name.toLowerCase().includes('arabic')
      );
      if (arabicVoice) {
        utterance.voice = arabicVoice;
      }

      // 1. onstart
      utterance.onstart = () => {
        this.isAutoplayBlocked = false;
        this.pendingBlockedItem = null;
        if (nextItem.onStart) nextItem.onStart();
        this.notify();
      };

      // 2. onboundary: Synchronize visual reading cursor with exact spoken word/index
      utterance.onboundary = (e: SpeechSynthesisEvent) => {
        if (e.name === 'word' || e.charIndex !== undefined) {
          this.currentCharIndex = e.charIndex || 0;
          const word = nextItem.text.slice(e.charIndex, (e.charIndex || 0) + (e.charLength || 6)).trim();
          this.currentWord = word;
          if (nextItem.onBoundary) {
            nextItem.onBoundary(e.charIndex, e.charLength, word);
          }
          this.notify();
        }
      };

      // 3. onend: Smooth transition to the next queued sentence without pausing
      utterance.onend = () => {
        if (nextItem.onEnd) {
          try {
            nextItem.onEnd();
          } catch {}
        }
        // Immediately trigger next sentence
        this.processNextInQueue();
      };

      // 4. onerror: Smart Autoplay Policy Detection
      utterance.onerror = (e: SpeechSynthesisErrorEvent) => {
        console.warn('[SpeechEngine error]:', e.error, e);
        if (e.error === 'not-allowed') {
          // Browser autoplay policy blocked speech
          this.isAutoplayBlocked = true;
          this.pendingBlockedItem = nextItem;
          this.isPlaying = false;
          this.notify();
        } else if (e.error !== 'canceled' && e.error !== 'interrupted') {
          if (nextItem.onError) nextItem.onError(e);
          this.processNextInQueue();
        }
      };

      this.currentUtterance = utterance;
      window.speechSynthesis.speak(utterance);
      this.notify();
    } catch (err) {
      console.error('Failed to speak utterance:', err);
      this.processNextInQueue();
    }
  }

  /**
   * Request manual user activation when autoplay is blocked.
   * Call from any user click to unblock audio and resume speech.
   */
  public requestUserActivation(): boolean {
    this.isAutoplayBlocked = false;
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.resume();
        if (this.pendingBlockedItem) {
          const item = this.pendingBlockedItem;
          this.pendingBlockedItem = null;
          this.speak(item, true);
          return true;
        }
      }
    } catch (err) {
      console.warn('Failed to unblock speech synthesis:', err);
    }
    this.notify();
    return false;
  }
}

export const speechEngine = new SpeechEngine();

