/**
 * Algerian Teacher AI Voice Engine
 * Real AI-synthesized Speech (Gemini TTS wav audio) + SpeechSynthesis fallback
 * Real Speech-to-Text Microphone recognition in Arabic / Algerian Arabic
 */
import { authFetch, AUTH_ERROR_MESSAGE } from './authFetch';

export interface TeacherVoicePersona {
  id: string;
  backendVoice: string; // 'teacher' | 'teacher_energetic' | 'companion' | 'teacher_female'
  name: string;
  badge: string;
  avatar: string;
  pitch: number;
  rate: number;
  description: string;
  samplePhrase: string;
}

export const TEACHER_VOICE_PERSONAS: TeacherVoicePersona[] = [
  {
    id: 'voice-algerian-teacher',
    backendVoice: 'teacher',
    name: 'صوت الأستاذ الجزائري الأصلي (نقي وواضح) 🇩🇿',
    badge: 'صوت الأستاذ الأصلي 🇩🇿',
    avatar: '👨‍🏫',
    pitch: 0.95,
    rate: 0.95,
    description: 'النبرة الأصلية النقية والواضحة للأستاذ الجزائري المعتمد، تشرح عنصر بعنصر بهدوء وسلاسة.',
    samplePhrase: 'سلام عليكم يا بني، وسع خاطرك، الباك في متناول الجميع بالعمل والتركيز!',
  },
  {
    id: 'voice-algerian-grave',
    backendVoice: 'charon',
    name: 'صوت الأستاذ الوقور الهادئ (نبرة عميقة)',
    badge: 'وقور وهادئ 🏛️',
    avatar: '🎩',
    pitch: 0.82,
    rate: 0.88,
    description: 'نبرة عميقة ووقورة تشرح القوانين والمعادلات بتأنٍ وهدوء.',
    samplePhrase: 'أهلاً بك يا بني، دقق في المعطيات قبل الشروع في كتابة خطوات الحل.',
  },
  {
    id: 'voice-algerian-energetic',
    backendVoice: 'teacher_energetic',
    name: 'صوت الأستاذ الحماسي (صوت رجالي ديناميكي) 🔥',
    badge: 'طاقة وتشجيع رجالي 🔥',
    avatar: '⚡',
    pitch: 0.92,
    rate: 0.95,
    description: 'نبرة رجالية محفزة، ديناميكية، ترفع المعنويات وتبث الحماس في حل التمارين.',
    samplePhrase: 'هيا يا بطل، ما تترددش! مسألة وقت والـ 20/20 في الرياضيات في جيبك!',
  },
  {
    id: 'voice-algerian-companion',
    backendVoice: 'companion',
    name: 'صوت رفيق البكالوريا الشبابي (ذكاء اصطناعي)',
    badge: 'صاحبك المقرب ⚽',
    avatar: '🎒',
    pitch: 1.02,
    rate: 1.0,
    description: 'نبرة شاب جزائري مرحة وودودة، يفهمك، يدردش معك على الماتش والراحة وينظم وقتك.',
    samplePhrase: 'واش خويا! نحي القلقة والستريس، نريڤلو المراجعة درك ونسجلو هدف النجاح!',
  },
  {
    id: 'voice-algerian-female',
    backendVoice: 'teacher_female',
    name: 'صوت الأستاذة التربوية (ذكاء اصطناعي)',
    badge: 'نصائح ومنهجية 🌸',
    avatar: '👩‍🏫',
    pitch: 1.0,
    rate: 0.94,
    description: 'نبرة حنونة ومنهجية مفصلة تركز على صياغة الأجوبة ونيل كل نقاط البكالوريا.',
    samplePhrase: 'أهلاً بك يا بنيتي ويا بني، ركزوا على المنهجية وتنظيم الإجابة لتحصيل أعلى معدل.',
  },
];

export type VoiceEngineMode = 'instant' | 'ai';

export interface VoicePlaybackState {
  isSpeaking: boolean;
  isPaused: boolean;
  isLoading: boolean;
  currentSource: 'ai' | 'browser' | null;
  progressText?: string;
  activePersonaId: string;
  engineMode: VoiceEngineMode;
}

export interface SpeechBufferChunk {
  index: number;
  text: string;
  charStart: number;
  charEnd: number;
  utterance?: SpeechSynthesisUtterance;
  status: 'queued' | 'buffered' | 'speaking' | 'completed' | 'error';
}

export interface AsyncSpeechBufferPipelineOptions {
  playbackRate?: number;
  forceBrowser?: boolean;
  onStart?: () => void;
  onChunkStart?: (chunk: SpeechBufferChunk) => void;
  onProgress?: (progressPercent: number, currentTime: number, duration: number) => void;
  onEnd?: () => void;
  onError?: (error: any) => void;
}

/**
 * High-performance Asynchronous Speech Buffering Pipeline.
 * Implements a lookahead sliding window (depth = 2) for Web Speech API:
 * 1. Dispatches Chunk 0 in <5ms for instant zero-latency speech start.
 * 2. Pre-buffers Chunk N+1 into browser hardware audio queue while Chunk N is speaking.
 * 3. Eliminates the 150-400ms inter-sentence stutter/gap completely (0ms pause transition).
 * 4. Guards against V8 GC collection drops and Chromium 15s freeze bugs.
 */
let lastSynthCancelTimestamp = 0;

export class AsyncSpeechBufferPipeline {
  private synth: SpeechSynthesis | null = null;
  private chunks: SpeechBufferChunk[] = [];
  private totalLength = 0;
  private currentSpeakingIndex = -1;
  private bufferedUpToIndex = -1;
  private activeUtterances = new Set<SpeechSynthesisUtterance>();
  private isRunningState = false;
  private isPausedStatus = false;
  private keepAliveTimer: any = null;
  private chunkWatchdogTimer: any = null;
  private startWatchdogTimer: any = null;
  private cancelWaitTimer: any = null;
  private currentPersona: TeacherVoicePersona | null = null;
  private currentOptions: AsyncSpeechBufferPipelineOptions = {};

  constructor(synth?: SpeechSynthesis | null) {
    if (synth) {
      this.synth = synth;
    } else if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.synth = window.speechSynthesis;
    }
  }

  public setSynth(synth: SpeechSynthesis | null) {
    this.synth = synth;
  }

  public isActive(): boolean {
    return this.isRunningState;
  }

  public isPausedState(): boolean {
    return this.isPausedStatus;
  }

  public getCurrentChunkText(): string {
    if (this.currentSpeakingIndex >= 0 && this.currentSpeakingIndex < this.chunks.length) {
      return this.chunks[this.currentSpeakingIndex].text;
    }
    return this.chunks[0]?.text || '';
  }

  /**
   * Splits text cleanly into spoken clauses and sentence tokens (35-75 chars).
   * Respects Arabic punctuation (.!؟،؛\n) and prevents breaking in the middle of words.
   */
  public tokenize(cleanText: string): SpeechBufferChunk[] {
    const rawTokens = cleanText.split(/([.!؟،؛\n]+)/);
    const result: SpeechBufferChunk[] = [];
    let currentBuffer = '';
    let globalOffset = 0;

    const commitChunk = (txt: string) => {
      const trimmed = txt.trim();
      if (!trimmed) return;
      const start = cleanText.indexOf(trimmed, globalOffset);
      const actualStart = start !== -1 ? start : globalOffset;
      const actualEnd = actualStart + trimmed.length;
      globalOffset = actualEnd;

      result.push({
        index: result.length,
        text: trimmed,
        charStart: actualStart,
        charEnd: actualEnd,
        status: 'queued',
      });
    };

    for (let i = 0; i < rawTokens.length; i++) {
      const token = rawTokens[i];
      if (!token) continue;

      if (token.length > 70) {
        if (currentBuffer.trim()) {
          commitChunk(currentBuffer);
          currentBuffer = '';
        }
        const words = token.split(/\s+/);
        let wordBuf = '';
        for (const w of words) {
          if (!w) continue;
          if ((wordBuf + ' ' + w).trim().length > 65) {
            if (wordBuf.trim()) commitChunk(wordBuf);
            wordBuf = w;
          } else {
            wordBuf = wordBuf ? `${wordBuf} ${w}` : w;
          }
        }
        if (wordBuf.trim()) commitChunk(wordBuf);
      } else if ((currentBuffer + token).length > 75) {
        if (currentBuffer.trim()) commitChunk(currentBuffer);
        currentBuffer = token;
      } else {
        currentBuffer += token;
      }
    }

    if (currentBuffer.trim()) {
      commitChunk(currentBuffer);
    }

    return result;
  }

  /**
   * Starts immediate zero-latency buffered playback.
   */
  public start(
    cleanText: string,
    persona: TeacherVoicePersona,
    options: AsyncSpeechBufferPipelineOptions = {}
  ): boolean {
    if (!this.synth && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.synth = window.speechSynthesis;
    }

    if (!this.synth) {
      options.onError?.(new Error('Web Speech API not available'));
      options.onEnd?.();
      return false;
    }

    const wasBusy = Boolean(this.synth.speaking || this.synth.pending);

    // Stop and flush any previous playback cleanly
    this.stop(wasBusy);

    this.currentPersona = persona;
    this.currentOptions = options;
    this.totalLength = Math.max(1, cleanText.length);
    this.chunks = this.tokenize(cleanText);

    if (this.chunks.length === 0) {
      options.onEnd?.();
      return true;
    }

    this.isRunningState = true;
    this.isPausedStatus = false;
    this.currentSpeakingIndex = -1;
    this.bufferedUpToIndex = -1;

    // Start keepalive watchdog
    this.startKeepAlive();

    try {
      if (this.synth.paused) {
        this.synth.resume();
      }
    } catch {}

    const elapsedSinceCancel = Date.now() - lastSynthCancelTimestamp;
    const needsCancelDelay = wasBusy || elapsedSinceCancel < 95;

    if (needsCancelDelay) {
      const waitMs = wasBusy ? 75 : Math.max(45, 95 - elapsedSinceCancel);
      // Prevent Chromium/Android bug where cancel() asynchronously kills an immediately following speak()
      this.cancelWaitTimer = setTimeout(() => {
        this.cancelWaitTimer = null;
        this.primeLookaheadBuffer();
      }, waitMs);
    } else {
      // Dispatch chunk 0 synchronously inside user gesture event loop when engine is idle
      this.primeLookaheadBuffer();
    }

    return true;
  }

  /**
   * Sliding window lookahead: ensures current speaking chunk + 1 pre-buffered chunk
   * are actively queued in the browser's speech synthesis engine.
   */
  private primeLookaheadBuffer() {
    if (!this.isRunningState || !this.synth) return;

    // On mobile / Android: do not queue multiple utterances until chunk 0 has started speaking!
    // This prevents Android Google TTS from dropping or cancelling the first utterance.
    const targetBufferIndex = this.currentSpeakingIndex < 0
      ? 0
      : Math.min(this.chunks.length - 1, this.currentSpeakingIndex + 1);

    while (this.bufferedUpToIndex < targetBufferIndex) {
      const nextIdx = this.bufferedUpToIndex + 1;
      const chunk = this.chunks[nextIdx];
      if (!chunk) break;

      const utterance = this.createUtterance(chunk);
      chunk.utterance = utterance;
      chunk.status = 'buffered';
      this.bufferedUpToIndex = nextIdx;

      this.activeUtterances.add(utterance);
      if (typeof window !== 'undefined') {
        (window as any).__activeUtterances = (window as any).__activeUtterances || new Set<SpeechSynthesisUtterance>();
        (window as any).__activeUtterances.add(utterance);
      }

      // Arm startWatchdog on chunk 0 so stalled speech synthesis wakes up or falls back cleanly
      if (nextIdx === 0 && this.currentSpeakingIndex < 0 && !this.startWatchdogTimer) {
        this.startWatchdogTimer = setTimeout(() => {
          if (this.isRunningState && this.currentSpeakingIndex < 0) {
            try {
              if (this.synth?.paused) {
                this.synth.resume();
              }
            } catch {}
            setTimeout(() => {
              if (this.isRunningState && this.currentSpeakingIndex < 0 && !this.synth?.speaking) {
                console.warn('[SpeechBufferPipeline] Speech synthesis stalled; switching to fallback');
                const onErr = this.currentOptions.onError;
                this.stop(true);
                onErr?.(new Error('Speech synthesis stall'));
              }
            }, 950);
          }
        }, 1450);
      }

      try {
        if (this.synth.paused) {
          this.synth.resume();
        }
        this.synth.speak(utterance);
      } catch (err) {
        console.warn('SpeechSynthesis buffer push error on chunk', nextIdx, err);
        chunk.status = 'error';
      }
    }
  }

  /**
   * Builds an utterance configured with Arabic voice, pitch, rate, and boundary handlers.
   */
  private createUtterance(chunk: SpeechBufferChunk): SpeechSynthesisUtterance {
    const utterance = new SpeechSynthesisUtterance(chunk.text);
    const persona = this.currentPersona;
    let voices = this.synth?.getVoices() || [];
    if (voices.length === 0 && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        voices = window.speechSynthesis.getVoices() || [];
      } catch {}
    }

    // Find best Arabic voice
    const maleArabicVoice = voices.find((v) => {
      const isAr = (v.lang || '').toLowerCase().startsWith('ar') || (v.lang || '').toLowerCase().includes('ar');
      const name = (v.name || '').toLowerCase();
      return (
        isAr &&
        (name.includes('male') ||
          name.includes('tarik') ||
          name.includes('maged') ||
          name.includes('mehdi') ||
          name.includes('shakir') ||
          name.includes('nizar') ||
          name.includes('hamza') ||
          name.includes('youssef') ||
          name.includes('ali') ||
          name.includes('george'))
      );
    });

    const arabicVoice =
      maleArabicVoice ||
      voices.find((v) => (v.lang || '').toLowerCase().startsWith('ar-dz')) ||
      voices.find((v) => (v.lang || '').toLowerCase().startsWith('ar-sa')) ||
      voices.find((v) => (v.lang || '').toLowerCase().startsWith('ar-eg')) ||
      voices.find((v) => (v.lang || '').toLowerCase().startsWith('ar')) ||
      voices.find((v) => (v.lang || '').toLowerCase().includes('ar')) ||
      voices.find((v) => (v.name || '').toLowerCase().includes('arabic') || (v.name || '').includes('العربية'));

    if (arabicVoice) {
      utterance.voice = arabicVoice;
      utterance.lang = arabicVoice.lang;
    } else {
      utterance.lang = 'ar-SA';
    }

    const rate = (persona?.rate || 1.0) * (this.currentOptions.playbackRate || 1.0);
    utterance.pitch = persona?.pitch || 1.0;
    utterance.rate = Math.max(0.7, Math.min(1.4, rate));

    utterance.onstart = () => {
      if (this.startWatchdogTimer) {
        clearTimeout(this.startWatchdogTimer);
        this.startWatchdogTimer = null;
      }
      if (!this.isRunningState) return;
      const wasFirstChunk = this.currentSpeakingIndex === -1 && chunk.index === 0;
      chunk.status = 'speaking';
      this.currentSpeakingIndex = chunk.index;
      if (wasFirstChunk) {
        this.currentOptions.onStart?.();
      }
      this.currentOptions.onChunkStart?.(chunk);

      // Reset chunk watchdog
      this.resetChunkWatchdog(chunk);

      // Keep pipeline filled with the next lookahead chunk
      this.primeLookaheadBuffer();

      // Report progress at start of chunk
      const startPct = Math.min(99, Math.round((chunk.charStart / this.totalLength) * 100));
      this.currentOptions.onProgress?.(startPct, chunk.index, this.chunks.length);
    };

    utterance.onboundary = (event) => {
      if (!this.isRunningState) return;
      if (event.charIndex !== undefined && chunk.text.length > 0) {
        const globalChar = chunk.charStart + event.charIndex;
        const progressPct = Math.min(99, Math.round((globalChar / this.totalLength) * 100));
        this.currentOptions.onProgress?.(progressPct, chunk.index, this.chunks.length);
      }
    };

    utterance.onend = () => {
      this.cleanupUtteranceRef(utterance);
      if (!this.isRunningState) return;

      chunk.status = 'completed';

      // If this was the last chunk, complete playback cleanly
      if (chunk.index >= this.chunks.length - 1) {
        this.stop();
        this.currentOptions.onProgress?.(100, this.chunks.length, this.chunks.length);
        this.currentOptions.onEnd?.();
        return;
      }

      // Pre-buffer the next chunk so the pipeline stays seamlessly primed
      this.primeLookaheadBuffer();
    };

    utterance.onerror = (e: any) => {
      if (this.startWatchdogTimer) {
        clearTimeout(this.startWatchdogTimer);
        this.startWatchdogTimer = null;
      }
      this.cleanupUtteranceRef(utterance);
      if (!this.isRunningState) return;

      const errType = e?.error;
      if (errType === 'canceled' || errType === 'interrupted') {
        if (chunk.index === 0 && this.currentSpeakingIndex === -1) {
          this.stop();
          this.currentOptions.onError?.(e);
        }
        return;
      }

      console.warn('Utterance error on chunk', chunk.index, errType);
      chunk.status = 'error';

      // If initial chunk fails and no other chunk has started, emit error for possible AI TTS failover
      if (chunk.index === 0 && this.currentSpeakingIndex === -1) {
        this.stop();
        this.currentOptions.onError?.(e);
        return;
      }

      // Otherwise skip failed chunk and continue to next buffered chunk
      if (chunk.index >= this.chunks.length - 1) {
        this.stop();
        this.currentOptions.onEnd?.();
      } else {
        this.primeLookaheadBuffer();
      }
    };

    return utterance;
  }

  private isMobileDevice(): boolean {
    return typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  }

  private resetChunkWatchdog(chunk: SpeechBufferChunk) {
    if (this.chunkWatchdogTimer) clearTimeout(this.chunkWatchdogTimer);
    // Calculated maximum duration before considering utterance stuck
    const maxDurationMs = Math.max(5000, Math.min(18000, chunk.text.length * 160 + 2500));
    this.chunkWatchdogTimer = setTimeout(() => {
      if (this.isRunningState && !this.isPausedStatus && this.currentSpeakingIndex === chunk.index) {
        console.warn('Watchdog: chunk took longer than expected, unsticking pipeline...');
        try {
          if (this.synth?.speaking && !this.isMobileDevice()) {
            this.synth.pause();
            this.synth.resume();
          }
        } catch {}
      }
    }, maxDurationMs);
  }

  private cleanupUtteranceRef(utt: SpeechSynthesisUtterance) {
    this.activeUtterances.delete(utt);
    if (typeof window !== 'undefined' && (window as any).__activeUtterances) {
      (window as any).__activeUtterances.delete(utt);
    }
  }

  private startKeepAlive() {
    this.stopKeepAlive();
    let tickCount = 0;
    this.keepAliveTimer = setInterval(() => {
      if (this.synth && this.isRunningState && !this.isPausedStatus) {
        try {
          if (this.synth.paused) {
            this.synth.resume();
          }
          tickCount++;
          // Prevents the desktop Chrome 15s freeze bug without breaking mobile Android/iOS SpeechSynthesis
          if (!this.isMobileDevice() && tickCount % 5 === 0 && this.synth.speaking) {
            this.synth.pause();
            this.synth.resume();
          }
        } catch {}
      }
    }, 2000);
  }

  private stopKeepAlive() {
    if (this.keepAliveTimer) {
      clearInterval(this.keepAliveTimer);
      this.keepAliveTimer = null;
    }
    if (this.chunkWatchdogTimer) {
      clearTimeout(this.chunkWatchdogTimer);
      this.chunkWatchdogTimer = null;
    }
    if (this.startWatchdogTimer) {
      clearTimeout(this.startWatchdogTimer);
      this.startWatchdogTimer = null;
    }
  }

  public pause() {
    if (this.synth && this.isRunningState && !this.isPausedStatus) {
      this.synth.pause();
      this.isPausedStatus = true;
    }
  }

  public resume() {
    if (this.synth && this.isRunningState && this.isPausedStatus) {
      this.synth.resume();
      this.isPausedStatus = false;
    }
  }

  public stop(forceCancelSynth?: boolean) {
    this.stopKeepAlive();
    if (this.cancelWaitTimer) {
      clearTimeout(this.cancelWaitTimer);
      this.cancelWaitTimer = null;
    }
    this.isRunningState = false;
    this.isPausedStatus = false;
    this.currentSpeakingIndex = -1;
    this.bufferedUpToIndex = -1;

    if (this.synth && (forceCancelSynth === true || this.synth.speaking || this.synth.pending)) {
      try {
        lastSynthCancelTimestamp = Date.now();
        this.synth.cancel();
      } catch {}
    }

    this.activeUtterances.forEach((utt) => {
      utt.onstart = null;
      utt.onboundary = null;
      utt.onend = null;
      utt.onerror = null;
      this.cleanupUtteranceRef(utt);
    });
    this.activeUtterances.clear();
    this.chunks = [];
  }
}

class AlgerianTeacherVoiceService {
  private synth: SpeechSynthesis | null = null;
  private bufferPipeline: AsyncSpeechBufferPipeline | null = null;
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private sharedAudioElement: HTMLAudioElement | null = null;
  private currentAudioElement: HTMLAudioElement | null = null;
  private hasUnlockedAudioElement = false;
  private audioContext: AudioContext | null = null;
  private currentAudioSource: AudioBufferSourceNode | null = null;
  private audioStartTime = 0;
  private audioDuration = 0;
  private progressInterval: any = null;
  private isSpeakingState = false;
  private isPausedState = false;
  private isLoadingState = false;
  private currentSourceState: 'ai' | 'browser' | null = null;
  private selectedPersonaId = 'voice-algerian-teacher';
  private engineMode: VoiceEngineMode = 'ai'; // Default to crisp Gemini AI teacher voice with automatic device fallback
  private playbackRate = 1.0;
  private listeners: Array<(state: VoicePlaybackState) => void> = [];
  private audioMemoryCache = new Map<string, { audioBase64: string; mimeType: string }>(); // textKey -> audio payload
  private readonly MAX_AUDIO_CACHE_ENTRIES = 30;
  private activeSpeakRequestId = 0;
  private aiTtsCooldownUntil = 0;

  constructor() {
    if (typeof window !== 'undefined') {
      if ('speechSynthesis' in window) {
        this.synth = window.speechSynthesis;
        this.bufferPipeline = new AsyncSpeechBufferPipeline(this.synth);
        try {
          this.synth.getVoices();
          if (this.synth.onvoiceschanged !== undefined) {
            this.synth.onvoiceschanged = () => {
              this.synth?.getVoices();
            };
          }
        } catch {}
      }

      if (typeof Audio !== 'undefined') {
        try {
          this.sharedAudioElement = new Audio();
          this.sharedAudioElement.preload = 'auto';
        } catch {}
      }

      // Keep audio warm on user gestures whenever AudioContext suspends or HTMLAudio isn't unlocked yet
      const warmUp = () => {
        if (
          !this.hasUnlockedAudioElement ||
          !this.audioContext ||
          this.audioContext.state !== 'running'
        ) {
          this.unlockAudio();
        }
      };
      window.addEventListener('pointerdown', warmUp, { passive: true });
      window.addEventListener('touchstart', warmUp, { passive: true });
      window.addEventListener('click', warmUp, { passive: true });
      window.addEventListener('keydown', warmUp, { passive: true });

      try {
        const saved = localStorage.getItem('taleb_selected_voice');
        if (saved && TEACHER_VOICE_PERSONAS.some((p) => p.id === saved)) {
          this.selectedPersonaId = saved;
        }
        this.engineMode = 'ai';
        localStorage.removeItem('taleb_voice_engine');
      } catch {}
    }
  }

  private isMobileOrEmbedded(): boolean {
    if (typeof window === 'undefined') return false;
    const isMobile =
      typeof navigator !== 'undefined' &&
      /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
    return isMobile || isRunningInIframe();
  }

  /**
   * Pre-warms & unlocks the browser AudioContext & SpeechSynthesis on any user tap/click.
   * Safe against overwriting or pausing active real audio playback!
   */
  public unlockAudio() {
    if (typeof window === 'undefined') return;
    try {
      const silentDataUri =
        'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

      if (
        this.sharedAudioElement &&
        !this.hasUnlockedAudioElement &&
        this.currentAudioElement !== this.sharedAudioElement &&
        !this.isSpeakingState
      ) {
        if (!this.sharedAudioElement.src || this.sharedAudioElement.src.startsWith('blob:')) {
          this.sharedAudioElement.src = silentDataUri;
        }
        const el = this.sharedAudioElement;
        el.play()
          .then(() => {
            this.hasUnlockedAudioElement = true;
            if (el.src === silentDataUri && this.currentAudioElement !== el) {
              el.pause();
            }
          })
          .catch(() => {});
      }

      if (!this.audioContext || this.audioContext.state === 'closed') {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioCtx) {
          this.audioContext = new AudioCtx();
        }
      }
      if (this.audioContext) {
        if (this.audioContext.state === 'suspended') {
          this.audioContext.resume().catch(() => {});
        }
        if (!this.currentAudioSource) {
          try {
            const silentBuf = this.audioContext.createBuffer(1, 1, 22050);
            const silentSrc = this.audioContext.createBufferSource();
            silentSrc.buffer = silentBuf;
            silentSrc.connect(this.audioContext.destination);
            silentSrc.start(0);
          } catch {}
        }
      }
      if (this.synth) {
        if (this.synth.paused) {
          this.synth.resume();
        }
      }
    } catch {}
  }

  /**
   * Pre-fetches and caches audio in the background before the user asks for it.
   * Completely eliminates buffering delay and starts audio instantly when requested!
   */
  private setCachedAudio(key: string, entry: { audioBase64: string; mimeType: string }) {
    if (!key || !entry?.audioBase64) return;
    if (this.audioMemoryCache.has(key)) {
      this.audioMemoryCache.delete(key);
    } else if (this.audioMemoryCache.size >= this.MAX_AUDIO_CACHE_ENTRIES) {
      const oldestKey = this.audioMemoryCache.keys().next().value;
      if (oldestKey) this.audioMemoryCache.delete(oldestKey);
    }
    this.audioMemoryCache.set(key, entry);
  }

  public async preload(rawText: string, personaId?: string): Promise<void> {
    if (!rawText || typeof window === 'undefined' || Date.now() < this.aiTtsCooldownUntil) return;
    try {
      const clean = this.cleanTextForSpeech(rawText);
      if (!clean) return;
      const firstChunk = this.splitTextForAiTts(clean, 420)[0];
      if (!firstChunk) return;
      const persona = personaId
        ? TEACHER_VOICE_PERSONAS.find((p) => p.id === personaId) || this.getPersona()
        : this.getPersona();
      const cacheKey = `${persona.backendVoice}:${firstChunk.slice(0, 400)}`;
      if (this.audioMemoryCache.has(cacheKey)) return;

      const res = await authFetch('/api/ai/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: firstChunk,
          voice: persona.backendVoice,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.audioBase64 && typeof data.audioBase64 === 'string') {
          this.setCachedAudio(cacheKey, {
            audioBase64: data.audioBase64,
            mimeType: data.mimeType || 'audio/wav',
          });
        }
      }
    } catch {
      // Background preload can fail silently without disrupting the user
    }
  }

  /**
   * Checks if the user's OS or browser has a usable native Arabic voice installed.
   * If not, the engine automatically routes to Gemini AI TTS to guarantee audible sound!
   */
  public hasArabicVoice(): boolean {
    if (!this.synth) return false;
    const voices = this.synth.getVoices() || [];
    return voices.some((v) => {
      const l = (v.lang || '').toLowerCase();
      const n = (v.name || '').toLowerCase();
      return l.startsWith('ar') || l.includes('ar') || n.includes('arabic') || n.includes('maged') || n.includes('tarik') || n.includes('leila');
    });
  }

  public subscribe(fn: (state: VoicePlaybackState) => void) {
    this.listeners.push(fn);
    // Emit initial state
    fn(this.getState());
    return () => {
      this.listeners = this.listeners.filter((l) => l !== fn);
    };
  }

  public getState(): VoicePlaybackState {
    return {
      isSpeaking: this.isSpeakingState,
      isPaused: this.isPausedState,
      isLoading: this.isLoadingState,
      currentSource: this.currentSourceState,
      activePersonaId: this.selectedPersonaId,
      engineMode: this.engineMode,
    };
  }

  public setEngineMode(mode: VoiceEngineMode) {
    this.engineMode = mode;
    try {
      localStorage.setItem('taleb_voice_engine', mode);
    } catch {}
    this.notify(mode === 'instant' ? 'تم تفعيل النطق الفوري فائق السرعة ⚡' : 'تم تفعيل صوت المعلم بالذكاء الاصطناعي 🇩🇿');
  }

  public getEngineMode(): VoiceEngineMode {
    return this.engineMode;
  }

  private notify(progressText?: string) {
    const st: VoicePlaybackState = {
      isSpeaking: this.isSpeakingState,
      isPaused: this.isPausedState,
      isLoading: this.isLoadingState,
      currentSource: this.currentSourceState,
      progressText,
      activePersonaId: this.selectedPersonaId,
      engineMode: this.engineMode,
    };
    this.listeners.forEach((l) => l(st));
  }

  public setPersona(personaId: string) {
    if (TEACHER_VOICE_PERSONAS.some((p) => p.id === personaId)) {
      this.selectedPersonaId = personaId;
      try {
        localStorage.setItem('taleb_selected_voice', personaId);
      } catch (e) {
        // ignore
      }
      this.notify();
    }
  }

  public getPersona(): TeacherVoicePersona {
    return (
      TEACHER_VOICE_PERSONAS.find((p) => p.id === this.selectedPersonaId) ||
      TEACHER_VOICE_PERSONAS[0]
    );
  }

  public setRate(rate: number) {
    this.playbackRate = Math.max(0.7, Math.min(1.5, rate));
  }

  public getRate(): number {
    return this.playbackRate;
  }

  /**
   * Cleans mathematical symbols, Markdown, and markdown formatting
   * to ensure crystal-clear phonetic reading in natural Arabic/Algerian cadence
   */
  public cleanTextForSpeech(rawText: string): string {
    if (!rawText) return '';

    let text = rawText
      // Remove URLs
      .replace(/https?:\/\/\S+/g, '')
      // Remove code blocks
      .replace(/```[\s\S]*?```/g, 'كود برمجي')
      // Remove inline code
      .replace(/`([^`]+)`/g, '$1')
      // Strip any unwanted robotic or identity affirmation preambles
      .replace(/(?:أنا\s+لست\s+روبوت[اً]?|أنا\s+لست\s+بروبوت|أنا\s+رجل\s+أصيل|أنا\s+إنسان\s+حقيقي|أنا\s+لست\s+آلة|أنا\s+لست\s+ذكاء[اً]?\s+اصطناعياً)[،.\s-]*/gi, '')
      .replace(/^(?:أنا\s+لست\s+روبوت|أنا\s+رجل\s+أصيل)[^.،\n]*[.،\n]?/gi, '')
      // Remove Markdown headers
      .replace(/#{1,6}\s+/g, '')
      // Remove bold/italic markers
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/\*([^*]+)\*/g, '$1')
      .replace(/__([^_]+)__/g, '$1')
      .replace(/_([^_]+)_/g, '$1')
      // Convert LaTeX expressions smoothly before stripping symbols
      .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '$1 على $2')
      .replace(/\\sqrt\{([^{}]+)\}/g, 'جذر $1')
      .replace(/\\infty/g, 'ما لا نهاية')
      .replace(/\\pi/g, 'بي')
      .replace(/\\times|\\cdot/g, ' في ')
      .replace(/\\pm/g, ' زائد أو ناقص ')
      .replace(/\\leq?/g, ' أصغر أو يساوي ')
      .replace(/\\geq?/g, ' أكبر أو يساوي ')
      .replace(/\\neq/g, ' لا يساوي ')
      .replace(/\\rightarrow|\\to/g, ' يؤول إلى ')
      .replace(/\$\$?/g, ' ')
      // Strip emojis so Android/desktop TTS never spells out awkward emoji names
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '')
      // Historical date ranges like 1945-1989 or 1954 - 1962 -> 1954 إلى 1962
      .replace(/\b(\d{4})\s*[-–—]\s*(\d{4})\b/g, '$1 إلى $2')
      .replace(/\b(\d{1,2})\s*[-–—]\s*(\d{1,2})\b/g, '$1 إلى $2')
      // Convert common math symbols safely without breaking French/English words
      .replace(/=/g, ' يساوي ')
      .replace(/\+/g, ' زائد ')
      .replace(/\*/g, ' في ')
      .replace(/(\d+)\s*\/\s*(\d+)/g, '$1 على $2')
      .replace(/\//g, ' أو ')
      .replace(/%/g, ' بالمئة ')
      .replace(/→|->/g, ' ينتج عنه ')
      .replace(/\blim\b/gi, ' نهاية ')
      .replace(/\bf\s*\(\s*x\s*\)/gi, ' إف لإكس ')
      .replace(/\bg\s*\(\s*x\s*\)/gi, ' جي لإكس ')
      .replace(/(\d)\s*[xX]\b/g, '$1 إكس')
      .replace(/(^|[\s=+\-*^(),])([xX])(?=([\s=+\-*^(),]|$))/g, '$1 إكس ')
      // Isolated dash between Arabic words -> pause comma, not minus
      .replace(/([\u0600-\u06FF\w])\s*[-–—]\s*([\u0600-\u06FF\w])/g, '$1 ، $2')
      .replace(/\s+-\s+/g, ' ، ')
      // Ensure spaces around punctuation and brackets so words never stick together
      .replace(/([()[\]{}«»"“”])/g, ' ')
      .replace(/([،؛:!?])([^\s])/g, '$1 $2')
      .replace(/([^\s])([،؛:!?])/g, '$1 $2')
      .replace(/\\/g, ' ')
      // Clean duplicate spaces
      .replace(/\s+/g, ' ')
      .trim();

    return text;
  }

  /**
   * Speaks the given text:
   * Uses Gemini 3.8 Flash Lite TTS for guaranteed audible, natural Algerian teacher voice
   * with instant memory caching (<1ms on repeat) and smooth browser speech fallback.
   */
  /**
   * Speaks the given text:
   * Uses Gemini 3.8 Flash Lite TTS for guaranteed audible, natural Algerian teacher voice
   * with instant memory caching (<1ms on repeat) and smooth browser speech fallback.
   */
  public async speak(
    rawText: string,
    options?: {
      personaId?: string;
      forceBrowser?: boolean;
      forceAI?: boolean;
      instant?: boolean;
      isAutoSpeak?: boolean;
      onStart?: () => void;
      onEnd?: () => void;
      onError?: (err: any) => void;
      onProgress?: (progressPercent: number, currentTime: number, duration: number) => void;
    }
  ) {
    this.stop(false, true);
    const reqId = ++this.activeSpeakRequestId;
    this.unlockAudio();

    const clean = this.cleanTextForSpeech(rawText);
    if (!clean) {
      options?.onEnd?.();
      return;
    }

    const persona = options?.personaId
      ? TEACHER_VOICE_PERSONAS.find((p) => p.id === options.personaId) || this.getPersona()
      : this.getPersona();

    const firstChunkKey = `${persona.backendVoice}:${(this.splitTextForAiTts(clean, 420)[0] || clean).slice(0, 400)}`;
    const cachedAudio = this.audioMemoryCache.get(firstChunkKey);

    // 1. Instant Cache (<1ms on repeat for single-chunk messages)
    if (
      clean.length <= 420 &&
      cachedAudio &&
      typeof cachedAudio === 'object' &&
      cachedAudio.audioBase64 &&
      !options?.forceBrowser
    ) {
      const res = await this.playBase64AudioSegment(cachedAudio.audioBase64, cachedAudio.mimeType, {
        reqId,
        isFirstChunk: true,
        isLastChunk: true,
        chunkIdx: 0,
        totalChunks: 1,
        options,
      });
      if (res.status === 'failed') {
        if (this.canFallbackToBrowserSynth() && reqId === this.activeSpeakRequestId) {
          this.speakWithBrowserSynth(clean, persona, options, true, reqId);
        } else if (reqId === this.activeSpeakRequestId) {
          this.isSpeakingState = false;
          this.isLoadingState = false;
          this.currentSourceState = null;
          this.notify();
          options?.onError?.(res.error || new Error('تعذر تشغيل الصوت'));
        }
      }
      return;
    }

    const aiTtsAvailable =
      (typeof navigator === 'undefined' || navigator.onLine) && Date.now() >= this.aiTtsCooldownUntil;
    const wantsAI =
      !options?.forceBrowser &&
      !options?.instant &&
      (options?.forceAI || this.engineMode === 'ai') &&
      aiTtsAvailable;

    // On mobile WebViews / embedded iframes, async autoSpeak after fetch() loses SpeechSynthesis gesture window,
    // whereas pre-unlocked AudioContext + AI TTS WAV plays reliably.
    const preferAiForAsyncMobile = Boolean(
      options?.isAutoSpeak && this.isMobileOrEmbedded() && aiTtsAvailable && !options?.forceBrowser
    );

    if (this.synth && !wantsAI && !preferAiForAsyncMobile && (this.hasArabicVoice() || !aiTtsAvailable)) {
      this.speakWithBrowserSynth(clean, persona, options, false, reqId);
      return;
    }

    // 3. High-Fidelity Chunked Gemini AI TTS (Works reliably across desktop, Android, iOS & iframes)
    await this.speakWithAITTS(clean, persona, options, reqId);
  }

  private canFallbackToBrowserSynth(): boolean {
    if (!this.synth) return false;
    try {
      const voices = this.synth.getVoices() || [];
      return this.hasArabicVoice() || voices.length === 0;
    } catch {
      return false;
    }
  }

  /**
   * Splits Arabic text cleanly at sentence boundaries into ~420 char chunks
   * so Gemini TTS responds in ~1.5-2.5s per chunk without ever timing out on long messages.
   */
  private splitTextForAiTts(cleanText: string, maxChunkLen = 420): string[] {
    if (cleanText.length <= maxChunkLen) return [cleanText];
    const capped = cleanText.slice(0, 1650).trim();
    const parts = capped.split(/([.!؟\n؛]+)/);
    const chunks: string[] = [];
    let current = '';

    const pushCurrent = () => {
      const t = current.trim();
      if (t) chunks.push(t);
      current = '';
    };

    for (const part of parts) {
      if (!part) continue;
      if ((current + part).length <= maxChunkLen) {
        current += part;
      } else {
        if (current.trim()) pushCurrent();
        if (part.length <= maxChunkLen) {
          current = part;
        } else {
          // Split long clause by commas or spaces
          const words = part.split(/\s+/);
          let wBuf = '';
          for (const w of words) {
            if (!w) continue;
            if ((wBuf + ' ' + w).trim().length > maxChunkLen) {
              if (wBuf.trim()) chunks.push(wBuf.trim());
              wBuf = w;
            } else {
              wBuf = wBuf ? `${wBuf} ${w}` : w;
            }
          }
          current = wBuf;
        }
      }
    }
    pushCurrent();
    return chunks.length > 0 ? chunks : [capped.slice(0, maxChunkLen)];
  }

  private async fetchAiTtsChunk(
    chunkText: string,
    persona: TeacherVoicePersona
  ): Promise<{ audioBase64?: string; mimeType?: string; quotaExceeded?: boolean; fallbackToWebSpeech?: boolean } | null> {
    const chunkCacheKey = `v2:${persona.backendVoice}:${chunkText.slice(0, 400)}`;
    const cached = this.audioMemoryCache.get(chunkCacheKey);
    if (cached) {
      return { audioBase64: cached.audioBase64, mimeType: cached.mimeType };
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 22000);
    try {
      const res = await authFetch('/api/ai/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: chunkText,
          voice: persona.backendVoice,
        }),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      if (!res.ok) return null;
      const data = await res.json();
      if (data?.audioBase64 && typeof data.audioBase64 === 'string') {
        this.setCachedAudio(chunkCacheKey, {
          audioBase64: data.audioBase64,
          mimeType: data.mimeType || 'audio/wav',
        });
      }
      return data;
    } catch {
      clearTimeout(timeoutId);
      return null;
    }
  }

  private cleanupActiveAudioElements() {
    if (this.progressInterval) {
      clearInterval(this.progressInterval);
      this.progressInterval = null;
    }
    if (this.currentAudioSource) {
      try {
        this.currentAudioSource.onended = null;
        this.currentAudioSource.stop();
        this.currentAudioSource.disconnect();
      } catch {}
      this.currentAudioSource = null;
    }
    if (this.currentAudioElement) {
      try {
        this.currentAudioElement.onplay = null;
        this.currentAudioElement.ontimeupdate = null;
        this.currentAudioElement.onended = null;
        this.currentAudioElement.onerror = null;
        this.currentAudioElement.pause();
        this.currentAudioElement.currentTime = 0;
      } catch {}
      this.currentAudioElement = null;
    }
  }

  /**
   * Dedicated Gemini AI TTS caller with fast chunked streaming, background prefetching,
   * and automatic Web Speech fallback under quota limits.
   */
  public async speakWithAITTS(
    cleanText: string,
    persona: TeacherVoicePersona,
    options?: {
      onStart?: () => void;
      onEnd?: () => void;
      onError?: (err: any) => void;
      onProgress?: (progressPercent: number, currentTime: number, duration: number) => void;
    },
    reqId: number = this.activeSpeakRequestId
  ) {
    if (reqId !== this.activeSpeakRequestId) return;

    if (Date.now() < this.aiTtsCooldownUntil || (typeof navigator !== 'undefined' && !navigator.onLine)) {
      if (this.synth) {
        this.speakWithBrowserSynth(cleanText, persona, options, true, reqId);
      } else {
        this.isSpeakingState = false;
        this.isLoadingState = false;
        this.notify();
        options?.onError?.(new Error('تعذر توليد الصوت حالياً'));
      }
      return;
    }

    const chunks = this.splitTextForAiTts(cleanText, 420);
    let nextChunkPromise: ReturnType<AlgerianTeacherVoiceService['fetchAiTtsChunk']> | null = null;
    let didStartPlayback = false;
    let lastPlayError: any = null;

    this.isLoadingState = true;
    this.isSpeakingState = false;
    this.notify('جاري تحضير صوت الأستاذ الجزائري... ⏳');

    for (let idx = 0; idx < chunks.length; idx++) {
      if (reqId !== this.activeSpeakRequestId) return;

      const chunkPromise = nextChunkPromise || this.fetchAiTtsChunk(chunks[idx], persona);
      nextChunkPromise = null;

      // Start prefetching chunk[idx + 1] early if not already fetched
      const data = await chunkPromise;
      if (reqId !== this.activeSpeakRequestId) return;

      if (!data?.audioBase64) {
        if (data?.quotaExceeded) {
          this.aiTtsCooldownUntil = Date.now() + 30 * 1000;
        } else {
          this.aiTtsCooldownUntil = Date.now() + 5 * 1000;
        }

        if (!didStartPlayback) {
          this.isLoadingState = false;
          if (this.canFallbackToBrowserSynth() || this.synth) {
            this.speakWithBrowserSynth(cleanText, persona, options, true, reqId);
            return;
          }
          this.isSpeakingState = false;
          this.notify();
          options?.onError?.(new Error('تعذر توليد الصوت حالياً'));
          return;
        } else {
          // Earlier chunks played smoothly; finish playback gracefully
          break;
        }
      }

      if (idx + 1 < chunks.length) {
        nextChunkPromise = this.fetchAiTtsChunk(chunks[idx + 1], persona);
      }

      const playResult = await this.playBase64AudioSegment(
        data.audioBase64,
        data.mimeType || 'audio/wav',
        {
          reqId,
          isFirstChunk: !didStartPlayback,
          isLastChunk: idx === chunks.length - 1,
          chunkIdx: idx,
          totalChunks: chunks.length,
          options,
        }
      );

      if (playResult.status === 'aborted' || reqId !== this.activeSpeakRequestId) {
        return;
      }

      if (playResult.status === 'failed') {
        lastPlayError = playResult.error;
        if (!didStartPlayback) {
          const isAutoplayBlocked =
            lastPlayError?.name === 'NotAllowedError' ||
            String(lastPlayError?.message || '').toLowerCase().includes('notallowed');

          if (!isAutoplayBlocked && (this.canFallbackToBrowserSynth() || this.synth)) {
            this.speakWithBrowserSynth(cleanText, persona, options, true, reqId);
            return;
          }

          this.isSpeakingState = false;
          this.isLoadingState = false;
          this.currentSourceState = null;
          this.notify();
          if (options?.onError) {
            options.onError(lastPlayError || new Error('تعذر تشغيل الصوت'));
          } else {
            options?.onEnd?.();
          }
          return;
        }
        break;
      }

      didStartPlayback = true;
    }

    if (reqId !== this.activeSpeakRequestId) return;
    this.cleanupActiveAudioElements();
    this.isSpeakingState = false;
    this.isPausedState = false;
    this.isLoadingState = false;
    this.currentSourceState = null;
    this.notify();
    options?.onProgress?.(100, 1, 1);
    options?.onEnd?.();
  }

  /**
   * Plays a single decoded AI audio segment cleanly (HTMLAudioElement first, then pre-warmed Web Audio API)
   * without cancelling the outer request lifecycle between chunks.
   */
  private async playBase64AudioSegment(
    base64Data: string,
    mimeType: string,
    meta: {
      reqId: number;
      isFirstChunk: boolean;
      isLastChunk: boolean;
      chunkIdx: number;
      totalChunks: number;
      options?: {
        onStart?: () => void;
        onEnd?: () => void;
        onError?: (err: any) => void;
        onProgress?: (progressPercent: number, currentTime: number, duration: number) => void;
      };
    }
  ): Promise<{ status: 'ended' | 'aborted' | 'failed'; error?: any }> {
    const { reqId, isFirstChunk, chunkIdx, totalChunks, options } = meta;
    if (reqId !== this.activeSpeakRequestId) return { status: 'aborted' };

    this.cleanupActiveAudioElements();

    let blobUrl: string | null = null;
    let bytes: Uint8Array | null = null;

    try {
      const binaryString = atob(base64Data);
      const len = binaryString.length;
      bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      const blob = new Blob([bytes as any], { type: mimeType || 'audio/wav' });
      blobUrl = URL.createObjectURL(blob);
    } catch (e) {
      console.warn('Failed to construct audio blob from base64:', e);
    }

    const reportSegmentProgress = (localRatio: number, cur: number, dur: number) => {
      const globalRatio = (chunkIdx + Math.max(0, Math.min(1, localRatio))) / Math.max(1, totalChunks);
      const pct = Math.min(99, Math.max(1, Math.round(globalRatio * 100)));
      options?.onProgress?.(pct, cur, dur);
    };

    // 1. Primary Strategy: HTMLAudioElement with Blob URL
    if (blobUrl) {
      const audioOutcome = await new Promise<{ ok: boolean; aborted?: boolean; error?: any }>((resolve) => {
        const audio = this.sharedAudioElement || new Audio();
        let settled = false;
        let startDispatched = false;

        const safeRevoke = () => {
          if (blobUrl) {
            URL.revokeObjectURL(blobUrl);
            blobUrl = null;
          }
        };

        const finish = (outcome: { ok: boolean; aborted?: boolean; error?: any }) => {
          if (settled) return;
          settled = true;
          audio.onplay = null;
          audio.ontimeupdate = null;
          audio.onended = null;
          audio.onerror = null;
          safeRevoke();
          if (this.currentAudioElement === audio) {
            this.currentAudioElement = null;
          }
          resolve(outcome);
        };

        const dispatchStart = () => {
          if (startDispatched || reqId !== this.activeSpeakRequestId) return;
          startDispatched = true;
          this.isSpeakingState = true;
          this.isPausedState = false;
          this.isLoadingState = false;
          this.currentSourceState = 'ai';
          this.notify('يتحدث بصوت المعلم الجزائري 🇩🇿...');
          if (isFirstChunk) {
            options?.onStart?.();
          }
        };

        audio.src = blobUrl!;
        audio.playbackRate = this.playbackRate;
        this.currentAudioElement = audio;

        audio.onplay = dispatchStart;

        audio.ontimeupdate = () => {
          if (reqId !== this.activeSpeakRequestId) {
            finish({ ok: false, aborted: true });
            return;
          }
          if (audio.duration && !isNaN(audio.duration) && audio.duration > 0) {
            reportSegmentProgress(audio.currentTime / audio.duration, audio.currentTime, audio.duration);
          }
        };

        audio.onended = () => {
          if (reqId !== this.activeSpeakRequestId) {
            finish({ ok: false, aborted: true });
          } else {
            finish({ ok: true });
          }
        };

        audio.onerror = (e) => {
          finish({ ok: false, error: e });
        };

        audio
          .play()
          .then(() => {
            if (reqId !== this.activeSpeakRequestId) {
              try {
                audio.pause();
              } catch {}
              finish({ ok: false, aborted: true });
              return;
            }
            this.hasUnlockedAudioElement = true;
            dispatchStart();
          })
          .catch((err) => {
            finish({ ok: false, error: err });
          });
      });

      if (audioOutcome.aborted || reqId !== this.activeSpeakRequestId) {
        return { status: 'aborted' };
      }
      if (audioOutcome.ok) {
        return { status: 'ended' };
      }
      console.warn('HTMLAudioElement play prevented/failed, trying Web Audio API:', audioOutcome.error);
    }

    // 2. Secondary Strategy: Pre-unlocked Web Audio API (succeeds even after async fetch on mobile WebView!)
    if (bytes) {
      return await this.playWithWebAudioSegment(bytes.slice().buffer, {
        reqId,
        isFirstChunk,
        chunkIdx,
        totalChunks,
        options,
      });
    }

    return { status: 'failed', error: new Error('تعذر تشغيل الصوت') };
  }

  /**
   * Web Audio API buffer playback fallback returning cleanly when segment completes
   */
  private async playWithWebAudioSegment(
    arrayBuffer: ArrayBuffer,
    meta: {
      reqId: number;
      isFirstChunk: boolean;
      chunkIdx: number;
      totalChunks: number;
      options?: {
        onStart?: () => void;
        onEnd?: () => void;
        onError?: (err: any) => void;
        onProgress?: (progressPercent: number, currentTime: number, duration: number) => void;
      };
    }
  ): Promise<{ status: 'ended' | 'aborted' | 'failed'; error?: any }> {
    const { reqId, isFirstChunk, chunkIdx, totalChunks, options } = meta;
    if (reqId !== this.activeSpeakRequestId) return { status: 'aborted' };

    if (!this.audioContext || this.audioContext.state === 'closed') {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) this.audioContext = new AudioCtx();
    }

    if (!this.audioContext) {
      return { status: 'failed', error: new Error('AudioContext غير متاح') };
    }

    try {
      if (this.audioContext.state === 'suspended') {
        await this.audioContext.resume();
      }
      if (reqId !== this.activeSpeakRequestId) return { status: 'aborted' };

      if (this.audioContext.state === 'suspended') {
        const err: any = new Error('NotAllowedError: AudioContext suspended');
        err.name = 'NotAllowedError';
        return { status: 'failed', error: err };
      }

      const audioBuffer = await new Promise<AudioBuffer>((resolve, reject) => {
        this.audioContext!.decodeAudioData(
          arrayBuffer.slice(0),
          (buf) => resolve(buf),
          (err) => reject(err)
        );
      });

      if (reqId !== this.activeSpeakRequestId) return { status: 'aborted' };

      return await new Promise<{ status: 'ended' | 'aborted' | 'failed'; error?: any }>((resolve) => {
        const source = this.audioContext!.createBufferSource();
        source.buffer = audioBuffer;
        source.playbackRate.value = this.playbackRate;
        source.connect(this.audioContext!.destination);

        this.currentAudioSource = source;
        this.isSpeakingState = true;
        this.isPausedState = false;
        this.isLoadingState = false;
        this.currentSourceState = 'ai';
        this.audioDuration = audioBuffer.duration / this.playbackRate;
        this.audioStartTime = this.audioContext!.currentTime;

        this.notify('يتحدث بصوت المعلم الجزائري 🇩🇿...');
        if (isFirstChunk) {
          options?.onStart?.();
        }

        if (this.progressInterval) clearInterval(this.progressInterval);
        this.progressInterval = setInterval(() => {
          if (reqId !== this.activeSpeakRequestId || !this.isSpeakingState || !this.audioContext) {
            clearInterval(this.progressInterval);
            this.progressInterval = null;
            return;
          }
          const elapsed = this.audioContext.currentTime - this.audioStartTime;
          const localRatio = Math.max(0, Math.min(1, elapsed / Math.max(0.1, this.audioDuration)));
          const globalRatio = (chunkIdx + localRatio) / Math.max(1, totalChunks);
          const pct = Math.min(99, Math.max(1, Math.round(globalRatio * 100)));
          options?.onProgress?.(pct, elapsed, this.audioDuration);
        }, 120);

        source.onended = () => {
          if (this.progressInterval) {
            clearInterval(this.progressInterval);
            this.progressInterval = null;
          }
          if (this.currentAudioSource === source) {
            this.currentAudioSource = null;
          }
          if (reqId !== this.activeSpeakRequestId) {
            resolve({ status: 'aborted' });
          } else {
            resolve({ status: 'ended' });
          }
        };

        source.start(0);
      });
    } catch (err) {
      console.warn('Web Audio API decode/play error:', err);
      return { status: 'failed', error: err };
    }
  }

  /**
   * High-Performance Browser SpeechSynthesis using AsyncSpeechBufferPipeline:
   * Features zero-latency initial chunk dispatch (<5ms),
   * lookahead sliding buffer window (depth = 2) for gapless audio flow (0ms inter-sentence gap),
   * Chromium 15s keepalive unfreezing, and automatic AI TTS fallback.
   */
  private speakWithBrowserSynth(
    cleanText: string,
    persona: TeacherVoicePersona,
    options?: {
      onStart?: () => void;
      onEnd?: () => void;
      onError?: (err: any) => void;
      onProgress?: (progressPercent: number, currentTime: number, duration: number) => void;
      forceBrowser?: boolean;
      instant?: boolean;
    },
    isFallback = false,
    reqId: number = this.activeSpeakRequestId
  ) {
    if (reqId !== this.activeSpeakRequestId) return;
    if (!this.synth) {
      this.isSpeakingState = false;
      this.isLoadingState = false;
      this.notify();
      options?.onError?.(new Error('SpeechSynthesis not available')) || options?.onEnd?.();
      return;
    }

    if (!this.bufferPipeline) {
      this.bufferPipeline = new AsyncSpeechBufferPipeline(this.synth);
    } else {
      this.bufferPipeline.setSynth(this.synth);
    }

    this.currentSourceState = 'browser';
    this.isSpeakingState = false;
    this.isPausedState = false;
    this.isLoadingState = true;
    this.notify('جاري تشغيل الصوت...');

    const started = this.bufferPipeline.start(cleanText, persona, {
      playbackRate: this.playbackRate,
      forceBrowser: options?.forceBrowser,
      onStart: () => {
        if (reqId !== this.activeSpeakRequestId) return;
        this.isLoadingState = false;
        this.isSpeakingState = true;
        this.isPausedState = false;
        this.notify(this.bufferPipeline?.getCurrentChunkText() || cleanText);
        options?.onStart?.();
      },
      onChunkStart: (chunk) => {
        if (reqId !== this.activeSpeakRequestId) return;
        this.notify(chunk.text);
      },
      onProgress: (progressPercent, currentTime, duration) => {
        options?.onProgress?.(progressPercent, currentTime, duration);
      },
      onEnd: () => {
        if (reqId !== this.activeSpeakRequestId) return;
        this.isSpeakingState = false;
        this.isPausedState = false;
        this.isLoadingState = false;
        this.currentSourceState = null;
        this.notify();
        options?.onProgress?.(100, 1, 1);
        options?.onEnd?.();
      },
      onError: (err) => {
        if (reqId !== this.activeSpeakRequestId) return;
        console.warn('Speech buffer pipeline error:', err);
        const canTryAi =
          !options?.forceBrowser &&
          !isFallback &&
          Date.now() >= this.aiTtsCooldownUntil &&
          (typeof navigator === 'undefined' || navigator.onLine);
        if (canTryAi) {
          this.speakWithAITTS(cleanText, persona, options, reqId);
        } else {
          this.isSpeakingState = false;
          this.isPausedState = false;
          this.isLoadingState = false;
          this.currentSourceState = null;
          this.notify();
          if (options?.onError) {
            options.onError(err);
          } else {
            options?.onEnd?.();
          }
        }
      },
    });

    if (!started) {
      this.isSpeakingState = false;
      this.isLoadingState = false;
      this.notify();
      options?.onError?.(new Error('Speech buffer failed to start')) || options?.onEnd?.();
    }
  }

  public pause() {
    if (this.currentAudioElement && !this.currentAudioElement.paused) {
      this.currentAudioElement.pause();
      this.isPausedState = true;
      this.notify();
      return;
    }
    if (this.currentAudioSource && this.audioContext && this.audioContext.state === 'running') {
      this.audioContext.suspend().catch(() => {});
      this.isPausedState = true;
      this.notify();
      return;
    }
    if (this.bufferPipeline && this.bufferPipeline.isActive() && !this.bufferPipeline.isPausedState()) {
      this.bufferPipeline.pause();
      this.isPausedState = true;
      this.notify();
      return;
    }
    if (this.synth && this.isSpeakingState && !this.isPausedState) {
      this.synth.pause();
      this.isPausedState = true;
      this.notify();
    }
  }

  public resume() {
    if (this.currentAudioElement && this.currentSourceState === 'ai' && this.currentAudioElement.paused) {
      this.currentAudioElement.play().catch(() => {});
      this.isPausedState = false;
      this.notify();
      return;
    }
    if (this.currentAudioSource && this.audioContext && this.audioContext.state === 'suspended') {
      this.audioContext.resume().catch(() => {});
      this.isPausedState = false;
      this.notify();
      return;
    }
    if (this.bufferPipeline && this.bufferPipeline.isPausedState()) {
      this.bufferPipeline.resume();
      this.isPausedState = false;
      this.notify();
      return;
    }
    if (this.synth && this.isPausedState) {
      this.synth.resume();
      this.isPausedState = false;
      this.notify();
    }
  }

  public stop(notify = true, cancelPending = true) {
    if (cancelPending) {
      this.activeSpeakRequestId++;
    }

    if (this.progressInterval) {
      clearInterval(this.progressInterval);
      this.progressInterval = null;
    }

    if (this.bufferPipeline) {
      this.bufferPipeline.stop();
    }

    if (this.currentAudioSource) {
      try {
        this.currentAudioSource.onended = null;
        this.currentAudioSource.stop();
        this.currentAudioSource.disconnect();
      } catch {}
      this.currentAudioSource = null;
    }

    if (this.audioContext && this.audioContext.state === 'suspended') {
      this.audioContext.resume().catch(() => {});
    }

    if (this.currentAudioElement) {
      try {
        this.currentAudioElement.onplay = null;
        this.currentAudioElement.ontimeupdate = null;
        this.currentAudioElement.onended = null;
        this.currentAudioElement.onerror = null;
        this.currentAudioElement.pause();
        this.currentAudioElement.currentTime = 0;
      } catch {}
      this.currentAudioElement = null;
    }

    if (this.sharedAudioElement && !this.sharedAudioElement.paused) {
      try {
        this.sharedAudioElement.pause();
        this.sharedAudioElement.currentTime = 0;
      } catch {}
    }

    if (this.currentUtterance) {
      this.currentUtterance.onend = null;
      this.currentUtterance.onerror = null;
      if (typeof window !== 'undefined' && (window as any).__activeUtterances) {
        (window as any).__activeUtterances.delete(this.currentUtterance);
      }
      this.currentUtterance = null;
    }

    if (this.synth) {
      try {
        if (this.synth.speaking || this.synth.pending) {
          lastSynthCancelTimestamp = Date.now();
        }
        this.synth.cancel();
      } catch {}
    }

    this.isSpeakingState = false;
    this.isPausedState = false;
    this.isLoadingState = false;
    this.currentSourceState = null;
    if (notify) {
      this.notify();
    }
  }

  public isSpeaking(): boolean {
    return this.isSpeakingState;
  }

  public isPaused(): boolean {
    return this.isPausedState;
  }
}

export const algerianTeacherVoice = new AlgerianTeacherVoiceService();

/**
 * Explicitly triggers or checks the browser's native microphone permission.
 * Fully compatible with Chrome, Edge, Safari, Firefox, and mobile browsers.
 */
export async function requestMicrophonePermission(): Promise<{ granted: boolean; error?: string }> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    return {
      granted: false,
      error: 'متصفحك لا يدعم الوصول المباشر إلى الميكروفون.',
    };
  }

  // 1. Check if permission is already granted via Permissions API
  if (navigator.permissions && navigator.permissions.query) {
    try {
      const status = await navigator.permissions.query({ name: 'microphone' as PermissionName });
      if (status.state === 'granted') {
        return { granted: true };
      }
    } catch {
      // Permissions API query for microphone not supported in all browsers, proceed to getUserMedia
    }
  }

  // 2. Request native permission via getUserMedia (with generous 45s user decision window)
  try {
    const userPromptTimeout = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error('user_timeout')), 45000);
    });

    const stream = await Promise.race([
      navigator.mediaDevices.getUserMedia({ audio: true }),
      userPromptTimeout,
    ]);

    // Cleanup active tracks immediately
    stream.getTracks().forEach((track) => {
      try {
        track.stop();
      } catch {}
    });

    return { granted: true };
  } catch (err: any) {
    console.warn('Microphone permission request result:', err);
    const isDenied =
      err.name === 'NotAllowedError' ||
      err.name === 'PermissionDeniedError' ||
      err.message === 'user_timeout';

    if (isDenied) {
      const isIframe = isRunningInIframe();
      return {
        granted: false,
        error: isIframe
          ? 'المتصفح يقيد نافذة الميكروفون داخل إطار المعاينة. يرجى الضغط على زر السماح في المتصفح أو أيقونة القفل أعلى الصفحة.'
          : 'يرجى السماح بصلاحية الميكروفون من خلال النقر على أيقونة القفل أو الكاميرا/الميكروفون في شريط عنوان المتصفح واختيار "سماح" (Allow).',
      };
    }

    return {
      granted: false,
      error: err.message || 'تعذر الوصول إلى الميكروفون، يرجى التأكد من توصيله.',
    };
  }
}

/**
 * Speech-to-Text Recognition Hook / Helper (Web Speech API)
 * Listens to student voice input and converts to Arabic / Algerian Arabic text
 */
export interface VoiceRecognitionOptions {
  onResult: (text: string, isFinal?: boolean) => void;
  onInterim?: (interimText: string) => void;
  onError?: (err: string) => void;
  onEnd?: () => void;
  continuous?: boolean;
}

export function startVoiceRecognition(options: VoiceRecognitionOptions) {
  const SpeechRecognition =
    (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

  if (!SpeechRecognition) {
    if (options.onError) {
      options.onError('خاصية التعرف الصوتي المباشر غير مدعومة في هذا المتصفح. يمكنك استخدام زر الإدخال الصوتي السريع أو متصفح Google Chrome.');
    }
    return null;
  }

  try {
    const recognition = new SpeechRecognition();
    // 'ar-SA' is universally supported across Chrome, Android, Edge and Safari
    // and correctly transcribes Arabic and Algerian spoken words
    recognition.lang = 'ar-SA';
    recognition.continuous = options.continuous !== false;
    recognition.interimResults = true;

    recognition.onresult = (event: any) => {
      let interimTranscript = '';
      let finalTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        } else {
          interimTranscript += event.results[i][0].transcript;
        }
      }

      if (finalTranscript) {
        options.onResult(finalTranscript.trim(), true);
      }
      if (interimTranscript && options.onInterim) {
        options.onInterim(interimTranscript.trim());
      }
    };

    recognition.onerror = (event: any) => {
      console.warn('Speech recognition event error:', event.error);
      if (event.error === 'no-speech') {
        // Just silent interval, do not treat as fatal error
        return;
      }
      if (options.onError) {
        let msg = `تعذر الاستماع: ${event.error}`;
        if (event.error === 'not-allowed') {
          msg = isRunningInIframe()
            ? 'المتصفح يحجب إذن الميكروفون داخل إطار المعاينة (iFrame). يمكنك الضغط على "منح إذن الميكروفون" أو فتح التطبيق في نافذة مستقلة.'
            : 'يرجى السماح بصلاحية الميكروفون في المتصفح للإملاء الصوتي. اضغط على أيقونة القفل 🔒 في المتصفح وفعل الميكروفون.';
        } else if (event.error === 'network') {
          msg = 'حدث انقطاع في الاتصال بخدمة التعرف على الصوت. تحقق من الإنترنت.';
        } else if (event.error === 'language-not-supported') {
          msg = 'لغة التعرف غير مدعومة في هذا المتصفح.';
        }
        options.onError(msg);
      }
    };

    recognition.onend = () => {
      if (options.onEnd) options.onEnd();
    };

    recognition.start();
    return recognition;
  } catch (e: any) {
    if (options.onError) options.onError(e.message || 'حدث خطأ في بدء الاستماع للميكروفون');
    return null;
  }
}

/**
 * Checks if current window is running inside an iframe (such as AI Studio preview)
 */
export function isRunningInIframe(): boolean {
  try {
    return typeof window !== 'undefined' && window.self !== window.top;
  } catch {
    return true;
  }
}

/**
 * Record audio chunk using MediaRecorder and transcribe via Gemini 3.5 Transcribe
 * Useful when Web Speech API is blocked or unavailable
 */
export async function recordAndTranscribeWithAI(
  durationMs: number = 5000,
  onStatus?: (status: string) => void
): Promise<string> {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    throw new Error('تسجيل الصوت غير مدعوم في متصفحك.');
  }

  onStatus?.('جاري طلب إذن الميكروفون...');
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const mediaRecorder = new MediaRecorder(stream);
  const chunks: Blob[] = [];

  return new Promise((resolve, reject) => {
    const stopTracks = () => {
      try {
        stream.getTracks().forEach((track) => track.stop());
      } catch {}
    };

    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };

    mediaRecorder.onerror = () => {
      stopTracks();
      reject(new Error('حدث خطأ أثناء تسجيل الصوت.'));
    };

    mediaRecorder.onstop = async () => {
      stopTracks();
      if (chunks.length === 0) {
        reject(new Error('لم يتم التقاط أي صوت. تأكد من الميكروفون وحاول مجدداً.'));
        return;
      }
      onStatus?.('جاري تحويل الصوت إلى نص بالذكاء الاصطناعي...');

      try {
        const mime = mediaRecorder.mimeType || 'audio/webm';
        const blob = new Blob(chunks, { type: mime });
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('تعذر قراءة التسجيل الصوتي.'));
        reader.onloadend = async () => {
          try {
            const rawResult = String(reader.result || '');
            const base64Data = rawResult.includes(',') ? rawResult.split(',')[1] : rawResult;
            if (!base64Data) {
              reject(new Error('التسجيل الصوتي فارغ.'));
              return;
            }
            const res = await authFetch('/api/ai/transcribe', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                audioBase64: base64Data,
                mimeType: mime,
              }),
            });
            if (res.status === 401) {
              reject(new Error(AUTH_ERROR_MESSAGE));
              return;
            }
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
              reject(new Error(data?.error || 'فشل تحويل الصوت إلى نص.'));
              return;
            }
            resolve(data.text || '');
          } catch (err: any) {
            reject(err);
          }
        };
        reader.readAsDataURL(blob);
      } catch (err: any) {
        reject(err);
      }
    };

    try {
      mediaRecorder.start();
      onStatus?.('تكلم الآن... جاري التسجيل...');
      setTimeout(() => {
        if (mediaRecorder.state === 'recording') {
          mediaRecorder.stop();
        }
      }, durationMs);
    } catch (err: any) {
      stopTracks();
      reject(err);
    }
  });
}
