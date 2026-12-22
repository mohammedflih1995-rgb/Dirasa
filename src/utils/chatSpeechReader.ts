/**
 * Chat Message Voice Reader with Long Message Handling & Visual Progress
 * مصمم خصيصاً لمكون شات الطلبة RealStudentChat
 * يضمن قراءة الرسائل الطويلة كاملة دون أي انقطاع مع توفير تتبع دقيق لنسبة التقدم
 */

import { algerianTeacherVoice } from './teacherVoice';

export interface MessageSpeechState {
  activeMessageId: string | null;
  status: 'idle' | 'reading' | 'paused' | 'completed';
  progressPercent: number; // 0 to 100
  currentChunk: number;
  totalChunks: number;
  currentChunkText: string;
}

export type MessageSpeechListener = (state: MessageSpeechState) => void;

export class ChatMessageSpeechReader {
  private synth: SpeechSynthesis | null = null;
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private keepAliveTimer: any = null;
  private watchdogTimer: any = null;
  private listeners: Set<MessageSpeechListener> = new Set();

  private state: MessageSpeechState = {
    activeMessageId: null,
    status: 'idle',
    progressPercent: 0,
    currentChunk: 0,
    totalChunks: 0,
    currentChunkText: '',
  };

  private currentChunks: string[] = [];
  private currentChunkIndex: number = 0;
  private selectedVoice: SpeechSynthesisVoice | null = null;
  private lastSpokenCharIndex: number = 0;
  private lastSpokenChunkIndex: number = 0;
  private isManualStop: boolean = false;
  private isUsingAIFallback: boolean = false;
  private chunkRetryCount: number = 0;
  private lastSpokenTime: number = 0;

  private isMobileDevice(): boolean {
    return typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  }

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.synth = window.speechSynthesis;
      this.loadVoices();
      if (this.synth.onvoiceschanged !== undefined) {
        this.synth.onvoiceschanged = () => this.loadVoices();
      }
    }
  }

  private loadVoices() {
    if (!this.synth) return;
    try {
      const voices = this.synth.getVoices();
      // Look for preferred Arabic voices
      const arabicVoice =
        voices.find((v) => {
          const lang = (v.lang || '').toLowerCase();
          const name = (v.name || '').toLowerCase();
          const isAr = lang.startsWith('ar') || lang.includes('ar');
          return (
            isAr &&
            (name.includes('tarik') ||
              name.includes('maged') ||
              name.includes('mehdi') ||
              name.includes('shakir') ||
              name.includes('nizar') ||
              name.includes('male') ||
              name.includes('youssef') ||
              name.includes('ali'))
          );
        }) ||
        voices.find((v) => (v.lang || '').toLowerCase().startsWith('ar-dz')) ||
        voices.find((v) => (v.lang || '').toLowerCase().startsWith('ar')) ||
        voices.find((v) => (v.lang || '').toLowerCase().includes('ar'));

      if (arabicVoice) {
        this.selectedVoice = arabicVoice;
      }
    } catch {}
  }

  public subscribe(listener: MessageSpeechListener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify() {
    this.listeners.forEach((fn) => {
      try {
        fn({ ...this.state });
      } catch (e) {
        console.error('Error notifying speech listener:', e);
      }
    });
  }

  public getState(): MessageSpeechState {
    return { ...this.state };
  }

  /**
   * خوارزمية ذكية لتقطيع الرسائل الطويلة:
   * 1. تنظيف الروابط والرموز غير المقروءة.
   * 2. التقسيم أولاً حسب الفواصل وعلامات الترقيم والجمل (. ! ؟ ، ؛ \n).
   * 3. إذا كان المقطع طويلاً (> 90 حرف)، يتم تقطيعه بدقة عند حدود الكلمات والمسافات.
   * 4. الحفاظ على المقاطع في نطاق 30-80 حرف لتجنب توقف متصفحات الويب نهائياً.
   */
  public static splitMessageIntoSpeechChunks(text: string, maxChunkLen = 85): string[] {
    if (!text || !text.trim()) return [];

    // تنظيف الروابط من القراءة لتفادي قراءة عناوين url الطويلة المزعجة
    let clean = text
      .replace(/https?:\/\/[^\s]+/g, 'رابط مرفق')
      .replace(/[`*_~#<>]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (!clean) return [];

    // التقطيع بالعلامات النحوية
    const punctuationTokens = clean.split(/([.!؟?،,؛;\n]+)/);
    const chunks: string[] = [];
    let sentenceBuffer = '';

    for (let i = 0; i < punctuationTokens.length; i++) {
      const part = punctuationTokens[i];
      if (!part) continue;

      if ((sentenceBuffer + part).length > maxChunkLen) {
        if (sentenceBuffer.trim()) {
          // إذا كانت الجملة الحالية وحدها أطول من الحد الأقصى، جزئها حسب الكلمات
          chunks.push(...ChatMessageSpeechReader.splitLongSegmentByWords(sentenceBuffer.trim(), maxChunkLen));
        }
        sentenceBuffer = part;
      } else {
        sentenceBuffer += part;
      }
    }

    if (sentenceBuffer.trim()) {
      chunks.push(...ChatMessageSpeechReader.splitLongSegmentByWords(sentenceBuffer.trim(), maxChunkLen));
    }

    return chunks.map((c) => c.trim()).filter((c) => c.length > 0);
  }

  private static splitLongSegmentByWords(segment: string, maxLen: number): string[] {
    if (segment.length <= maxLen) return [segment];
    const words = segment.split(/\s+/);
    const result: string[] = [];
    let current = '';

    for (const w of words) {
      if (!w) continue;
      if ((current + ' ' + w).trim().length > maxLen) {
        if (current.trim()) result.push(current.trim());
        current = w;
      } else {
        current = current ? `${current} ${w}` : w;
      }
    }
    if (current.trim()) result.push(current.trim());
    return result;
  }

  /**
   * قراءة رسالة معينة بالصوت
   */
  public readMessage(messageId: string, text: string) {
    if (this.synth && !this.selectedVoice) {
      this.loadVoices();
    }

    // إذا كانت نفس الرسالة تقرأ حالياً وهي متوقفة مؤقتاً، استأنف القراءة
    if (this.state.activeMessageId === messageId && this.state.status === 'paused') {
      this.resume();
      return;
    }

    if (!this.synth || !this.selectedVoice) {
      this.stopInternal(false);
      this.isUsingAIFallback = true;
      this.state = {
        activeMessageId: messageId,
        status: 'reading',
        progressPercent: 5,
        currentChunk: 1,
        totalChunks: 1,
        currentChunkText: text.slice(0, 100),
      };
      this.notify();
      algerianTeacherVoice.speak(text, {
        forceAI: true,
        onStart: () => {
          this.state.status = 'reading';
          this.notify();
        },
        onProgress: (pct) => {
          this.state.progressPercent = Math.max(5, Math.min(99, Math.round(pct)));
          this.notify();
        },
        onEnd: () => {
          this.isUsingAIFallback = false;
          this.finishReading();
        },
        onError: () => {
          this.isUsingAIFallback = false;
          this.stopInternal(true);
        },
      });
      return;
    }

    // إيقاف أي قراءة سابقة
    this.stopInternal(false);
    this.isUsingAIFallback = false;

    // تجهيز المقاطع
    const chunks = ChatMessageSpeechReader.splitMessageIntoSpeechChunks(text);
    if (chunks.length === 0) {
      return;
    }

    this.isManualStop = false;
    this.currentChunks = chunks;
    this.currentChunkIndex = 0;
    this.lastSpokenCharIndex = 0;
    this.lastSpokenChunkIndex = 0;
    this.chunkRetryCount = 0;

    this.state = {
      activeMessageId: messageId,
      status: 'reading',
      progressPercent: 1,
      currentChunk: 1,
      totalChunks: chunks.length,
      currentChunkText: chunks[0],
    };
    this.notify();

    // تشغيل Keep-Alive لمنع محرك المتصفح من إيقاف القراءة في الرسائل الطويلة
    this.startKeepAlive();

    // بدء تشغيل المقطع الأول
    this.speakCurrentChunk();
  }

  private startKeepAlive() {
    this.stopKeepAlive();
    this.keepAliveTimer = setInterval(() => {
      if (this.synth && this.state.status === 'reading' && !this.isUsingAIFallback) {
        try {
          if (this.synth.paused) {
            this.synth.resume();
          }
          // Desktop Chrome 15s freeze fix only (pause/resume breaks Android/iOS Web Speech)
          if (!this.isMobileDevice() && this.synth.speaking) {
            this.synth.pause();
            this.synth.resume();
          }
        } catch {}
      }
    }, 4000);
  }

  private stopKeepAlive() {
    if (this.keepAliveTimer) {
      clearInterval(this.keepAliveTimer);
      this.keepAliveTimer = null;
    }
  }

  private clearWatchdog() {
    if (this.watchdogTimer) {
      clearTimeout(this.watchdogTimer);
      this.watchdogTimer = null;
    }
  }

  private speakCurrentChunk() {
    if (!this.synth) return;

    if (this.currentChunkIndex >= this.currentChunks.length) {
      // انتهت قراءة الرسالة كاملة بنجاح
      this.finishReading();
      return;
    }

    const chunk = this.currentChunks[this.currentChunkIndex];
    if (!chunk || !chunk.trim()) {
      this.currentChunkIndex++;
      this.speakCurrentChunk();
      return;
    }

    try {
      if (this.synth.paused) {
        this.synth.resume();
      }
    } catch {}

    const utterance = new SpeechSynthesisUtterance(chunk);
    this.currentUtterance = utterance; // Prevent garbage collection drop in Chrome

    if (typeof window !== 'undefined') {
      (window as any).__activeUtterances = (window as any).__activeUtterances || new Set<SpeechSynthesisUtterance>();
      (window as any).__activeUtterances.add(utterance);
    }

    if (!this.selectedVoice) {
      this.loadVoices();
    }

    if (this.selectedVoice) {
      utterance.voice = this.selectedVoice;
      utterance.lang = this.selectedVoice.lang || 'ar-SA';
    } else {
      utterance.lang = 'ar-SA';
    }

    utterance.rate = 0.95; // سرعة واضحة وسلسة
    utterance.pitch = 1.0;

    const chunkIdx = this.currentChunkIndex;
    const total = this.currentChunks.length;

    // حساب نسبة التقدم الابتدائية لهذا المقطع
    const baseProgress = Math.round((chunkIdx / total) * 100);
    this.state.progressPercent = Math.max(2, baseProgress);
    this.state.currentChunk = chunkIdx + 1;
    this.state.currentChunkText = chunk;
    this.notify();

    // مراقب أمان Watchdog بسخاء زمني: يمنع الانقطاع المفاجئ مع حماية التطبيق من الجمود
    this.clearWatchdog();
    const expectedDurationMs = Math.max(12000, chunk.length * 400);
    this.watchdogTimer = setTimeout(() => {
      if (this.state.status === 'reading' && this.currentChunkIndex === chunkIdx) {
        console.warn('Speech chunk watchdog fired, proceeding to next chunk...');
        this.currentChunkIndex++;
        this.speakCurrentChunk();
      }
    }, expectedDurationMs);

    // تتبع التقدم الدقيق للكلمات داخل المقطع
    utterance.onboundary = (event) => {
      this.lastSpokenTime = Date.now();
      if (event.charIndex !== undefined && chunk.length > 0) {
        this.lastSpokenCharIndex = event.charIndex;
        this.lastSpokenChunkIndex = chunkIdx;
        const charFraction = Math.min(1, event.charIndex / chunk.length);
        const detailedProgress = Math.min(
          99,
          Math.round(((chunkIdx + charFraction) / total) * 100)
        );
        if (detailedProgress > this.state.progressPercent) {
          this.state.progressPercent = detailedProgress;
          this.notify();
        }
      }
    };

    utterance.onstart = () => {
      this.state.status = 'reading';
      this.notify();
    };

    // ضبط خاصية onend لضمان الانتقال السلس أو الإنهاء التام عند اكتمال النص
    utterance.onend = () => {
      if (typeof window !== 'undefined' && (window as any).__activeUtterances) {
        (window as any).__activeUtterances.delete(utterance);
      }
      this.clearWatchdog();

      // إذا قام المستخدم بالإيقاف اليدوي أو المؤقت، لا تستمر
      if (this.isManualStop || this.state.status !== 'reading') {
        return;
      }

      // إذا اكتملت جميع المقاطع بنجاح تام
      if (chunkIdx >= total - 1) {
        this.finishReading();
        return;
      }

      // الانتقال السلس للمقطع التالي
      this.chunkRetryCount = 0;
      this.lastSpokenCharIndex = 0;
      setTimeout(() => {
        if (this.state.status === 'reading' && !this.isManualStop) {
          this.currentChunkIndex = chunkIdx + 1;
          this.speakCurrentChunk();
        }
      }, 35);
    };

    // ضبط خاصية onerror لإعادة تشغيل الصوت تلقائياً من النقطة الأخيرة في حالة التوقف المفاجئ
    utterance.onerror = (e) => {
      if (typeof window !== 'undefined' && (window as any).__activeUtterances) {
        (window as any).__activeUtterances.delete(utterance);
      }
      this.clearWatchdog();

      // تجاهل الخطأ إذا تم إيقاف الصوت عمداً بواسطة المستخدم
      if (this.isManualStop || this.state.status !== 'reading') {
        return;
      }

      const err = (e as any)?.error;
      console.warn(`[Web Speech API] حدث توقف أو خطأ مفاجئ (${err}) أثناء القراءة، إعادة التشغيل التلقائي من النقطة الأخيرة...`);

      // إعادة التشغيل التلقائي من آخر موضع تم الوقوف عنده
      setTimeout(() => {
        if (this.state.status === 'reading' && !this.isManualStop) {
          this.recoverFromLastPoint();
        }
      }, 70);
    };

    this.currentUtterance = utterance;
    try {
      if (this.synth.paused) {
        this.synth.resume();
      }
      setTimeout(() => {
        try {
          if (this.state.status === 'reading' && this.synth) {
            this.synth.resume();
            this.synth.speak(utterance);
          }
        } catch (err) {
          console.warn('synth.speak threw in tick:', err);
          this.clearWatchdog();
          setTimeout(() => {
            if (this.state.status === 'reading' && !this.isManualStop) {
              this.recoverFromLastPoint();
            }
          }, 60);
        }
      }, 30);
    } catch (err) {
      console.warn('synth.speak threw:', err);
      this.clearWatchdog();
      setTimeout(() => {
        if (this.state.status === 'reading' && !this.isManualStop) {
          this.recoverFromLastPoint();
        }
      }, 60);
    }
  }

  /**
   * إعادة تشغيل الصوت تلقائياً من النقطة الأخيرة في حالة التوقف المفاجئ
   */
  public recoverFromLastPoint() {
    if (!this.synth || this.isManualStop || this.state.status !== 'reading') return;
    if (this.currentChunks.length === 0) return;

    this.clearWatchdog();

    // فحص ما إذا كانت المقاطع مكتملة
    if (this.currentChunkIndex >= this.currentChunks.length) {
      this.finishReading();
      return;
    }

    const currentChunkText = this.currentChunks[this.currentChunkIndex] || '';

    // إذا توقف في منتصف المقطع، استئناف القراءة من موضع الحرف الأخير
    if (this.lastSpokenCharIndex > 8 && this.lastSpokenCharIndex < currentChunkText.length - 12) {
      const remainingChunkText = currentChunkText.slice(this.lastSpokenCharIndex).trim();
      if (remainingChunkText.length > 3) {
        this.currentChunks[this.currentChunkIndex] = remainingChunkText;
        this.lastSpokenCharIndex = 0;
      }
    }

    this.chunkRetryCount++;
    if (this.chunkRetryCount > 3) {
      // تفادي التكرار اللانهائي في مقطع تالف
      this.chunkRetryCount = 0;
      this.currentChunkIndex++;
    }

    try {
      if (this.synth.paused) {
        this.synth.resume();
      }
    } catch {}

    this.speakCurrentChunk();
  }

  private finishReading() {
    this.clearWatchdog();
    this.stopKeepAlive();
    this.state.status = 'completed';
    this.state.progressPercent = 100;
    this.notify();

    // بعد ثانية ونصف، يعود للوضع العادي
    setTimeout(() => {
      if (this.state.status === 'completed') {
        this.state = {
          activeMessageId: null,
          status: 'idle',
          progressPercent: 0,
          currentChunk: 0,
          totalChunks: 0,
          currentChunkText: '',
        };
        this.notify();
      }
    }, 1800);
  }

  public pause() {
    if (this.isUsingAIFallback) {
      algerianTeacherVoice.pause();
      this.state.status = 'paused';
      this.notify();
      return;
    }
    if (!this.synth) return;
    this.isManualStop = true;
    this.clearWatchdog();
    try {
      this.synth.pause();
    } catch {}
    this.state.status = 'paused';
    this.notify();
  }

  public resume() {
    if (this.isUsingAIFallback) {
      algerianTeacherVoice.resume();
      this.state.status = 'reading';
      this.notify();
      return;
    }
    if (!this.synth) return;
    this.isManualStop = false;
    this.state.status = 'reading';
    this.notify();
    try {
      if (this.synth.paused) {
        this.synth.resume();
      } else {
        this.speakCurrentChunk();
      }
    } catch {
      this.speakCurrentChunk();
    }
    this.startKeepAlive();
  }

  public stop() {
    this.stopInternal(true);
  }

  private stopInternal(notifyIdle = true) {
    this.isManualStop = true;
    this.isUsingAIFallback = false;
    this.clearWatchdog();
    this.stopKeepAlive();
    algerianTeacherVoice.stop();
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
        this.synth.cancel();
      } catch {}
    }
    this.currentChunks = [];
    this.currentChunkIndex = 0;
    this.lastSpokenCharIndex = 0;
    this.lastSpokenChunkIndex = 0;
    this.chunkRetryCount = 0;

    if (notifyIdle) {
      this.state = {
        activeMessageId: null,
        status: 'idle',
        progressPercent: 0,
        currentChunk: 0,
        totalChunks: 0,
        currentChunkText: '',
      };
      this.notify();
    }
  }

  public toggleMessage(messageId: string, text: string) {
    if (this.state.activeMessageId === messageId) {
      if (this.state.status === 'reading') {
        this.pause();
      } else if (this.state.status === 'paused') {
        this.resume();
      } else {
        this.readMessage(messageId, text);
      }
    } else {
      this.readMessage(messageId, text);
    }
  }
}

// Singleton Instance
export const chatSpeechReader = new ChatMessageSpeechReader();
