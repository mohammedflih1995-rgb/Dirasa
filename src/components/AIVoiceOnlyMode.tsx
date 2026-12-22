import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Sparkles,
  RotateCcw,
  Zap,
  HelpCircle,
  X,
  Radio,
  Activity,
} from 'lucide-react';
import { algerianTeacherVoice, startVoiceRecognition } from '../utils/teacherVoice';
import { soundEngine } from '../utils/audio';
import { StreamType, AcademicYearType, TechEngineeringBranch } from '../types';
import { MathRenderer } from './MathRenderer';
import { authFetch, AUTH_ERROR_MESSAGE } from '../utils/authFetch';
import { incrementActivity } from '../utils/activityTracker';

interface AIVoiceOnlyModeProps {
  currentStream: StreamType;
  currentAcademicYear: AcademicYearType;
  techBranch?: TechEngineeringBranch;
  studentName?: string;
  onClose?: () => void;
}

type VoiceState = 'idle' | 'listening' | 'thinking' | 'speaking';

export const AIVoiceOnlyMode: React.FC<AIVoiceOnlyModeProps> = ({
  currentStream,
  currentAcademicYear,
  techBranch,
  studentName = 'يا بطل',
  onClose,
}) => {
  const [voiceState, setVoiceState] = useState<VoiceState>('idle');
  const [transcript, setTranscript] = useState('');
  const [isMuted, setIsMuted] = useState(false);
  const [lastSpokenText, setLastSpokenText] = useState('');
  const [conversationCount, setConversationCount] = useState(0);
  const [voiceErrorNotice, setVoiceErrorNotice] = useState<string | null>(null);

  const recognitionRef = useRef<any>(null);
  const simTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Suggested audio voice prompts
  const audioSuggestions = [
    'واش تنصحني نراجع درك يا أستاذ؟',
    'اختبرني بسؤال سريع في مادة تخصصي',
    'فهمني فكرة أساسية في دقيقة وحدة برك',
    'حفزني بكلمتين زينات راني حسيت بالعياء',
  ];

  const transcriptRef = useRef('');
  const voiceStateRef = useRef<VoiceState>('idle');
  voiceStateRef.current = voiceState;

  // Sync voice state with algerianTeacherVoice (subscribe once on mount, clean up only on unmount)
  useEffect(() => {
    const unsub = algerianTeacherVoice.subscribe((st) => {
      if (st.isSpeaking) {
        setVoiceState('speaking');
      } else if (st.isLoading) {
        setVoiceState('thinking');
      } else if (voiceStateRef.current === 'speaking' || voiceStateRef.current === 'thinking') {
        setVoiceState('idle');
      }
    });
    return () => {
      unsub();
      if (simTimerRef.current) {
        clearTimeout(simTimerRef.current);
        simTimerRef.current = null;
      }
      algerianTeacherVoice.stop();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
      }
    };
  }, []);

  // Toggle listening
  const handleToggleListening = () => {
    algerianTeacherVoice.unlockAudio();
    setVoiceErrorNotice(null);

    if (voiceState === 'listening') {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
      }
      setVoiceState('idle');
      if (transcriptRef.current.trim()) {
        handleSendVoiceMessage(transcriptRef.current);
      }
    } else if (voiceState === 'speaking' || voiceState === 'thinking') {
      if (simTimerRef.current) {
        clearTimeout(simTimerRef.current);
        simTimerRef.current = null;
      }
      algerianTeacherVoice.stop();
      setVoiceState('idle');
    } else {
      setTranscript('');
      transcriptRef.current = '';

      const rec = startVoiceRecognition({
        continuous: false,
        onResult: (text: string) => {
          transcriptRef.current = text;
          setTranscript(text);
        },
        onEnd: () => {
          if (transcriptRef.current.trim()) {
            handleSendVoiceMessage(transcriptRef.current);
          } else {
            setVoiceState('idle');
          }
        },
        onError: (err: any) => {
          console.warn('VoiceOnlyMode mic error:', err);
          simulateVoiceInput('سلام عليكم يا أستاذ، راجعلي فكرة سريعة في المنهاج');
        },
      });

      if (rec) {
        recognitionRef.current = rec;
        setVoiceState('listening');
        soundEngine.playSuccessPing();
      } else {
        simulateVoiceInput('سلام عليكم يا أستاذ، راجعلي فكرة سريعة في المنهاج');
      }
    }
  };

  // Simulated voice query fallback
  const simulateVoiceInput = (sampleQuery: string) => {
    algerianTeacherVoice.unlockAudio();
    setVoiceErrorNotice(null);
    if (simTimerRef.current) {
      clearTimeout(simTimerRef.current);
    }
    setVoiceState('listening');
    setTranscript(sampleQuery);
    transcriptRef.current = sampleQuery;
    simTimerRef.current = setTimeout(() => {
      simTimerRef.current = null;
      setVoiceState('thinking');
      handleSendVoiceMessage(sampleQuery);
    }, 600);
  };

  // Send voice query to AI backend
  const handleSendVoiceMessage = async (queryText: string) => {
    if (!queryText.trim()) return;

    setVoiceState('thinking');
    setVoiceErrorNotice(null);

    try {
      const response = await authFetch('/api/ai/voice-dialogue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userTranscript: queryText,
          stream: currentStream,
          academicYear: currentAcademicYear,
          techBranch,
          studentName,
          lastTopic: lastSpokenText,
        }),
      });

      if (response.status === 401) {
        setVoiceErrorNotice(AUTH_ERROR_MESSAGE);
        setVoiceState('idle');
        return;
      }

      const data = await response.json();
      const reply = data.reply || 'يعطيك الصحة يا بطل! ركز معايا مليح: الباك يحتاج استمرار وهدوء، وأنا هنا نسمعلك في أي وقت.';

      setLastSpokenText(reply);
      setConversationCount((prev) => prev + 1);
      incrementActivity('voiceSessions', 1);

      if (!isMuted) {
        algerianTeacherVoice.speak(reply, {
          forceAI: algerianTeacherVoice.getEngineMode() === 'ai',
          onStart: () => setVoiceState('speaking'),
          onEnd: () => setVoiceState('idle'),
          onError: () => {
            setVoiceState('idle');
            setVoiceErrorNotice('تعذر تشغيل الصوت، اضغط على زر الاستماع لإعادة المحاولة.');
          },
        });
      } else {
        setVoiceState('idle');
      }
    } catch (err) {
      const fallbackReply = 'أهلاً بك يا بطل! راني نسمع فيك، خذ نفس عميق وثق بروحك، البكالوريا في الجيب بالعمل المستمر.';
      setLastSpokenText(fallbackReply);
      if (!isMuted) {
        algerianTeacherVoice.speak(fallbackReply, {
          forceAI: algerianTeacherVoice.getEngineMode() === 'ai',
          onStart: () => setVoiceState('speaking'),
          onEnd: () => setVoiceState('idle'),
          onError: () => {
            setVoiceState('idle');
            setVoiceErrorNotice('تعذر تشغيل الصوت، اضغط على زر الاستماع لإعادة المحاولة.');
          },
        });
      } else {
        setVoiceState('idle');
      }
    }
  };

  const handleStopSpeaking = () => {
    if (simTimerRef.current) {
      clearTimeout(simTimerRef.current);
      simTimerRef.current = null;
    }
    algerianTeacherVoice.stop();
    setVoiceState('idle');
  };

  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-b from-slate-900 via-teal-950 to-slate-950 text-white p-6 sm:p-10 border border-teal-500/30 shadow-2xl flex flex-col items-center justify-between min-h-[480px]">
      {/* Background Ambient Glows */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-teal-500/15 rounded-full blur-3xl pointer-events-none animate-pulse" />
      <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Top Controls Bar */}
      <div className="w-full flex items-center justify-between z-10">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
          <span className="text-xs font-bold tracking-wide text-teal-300">
            تجربة صوتية مباشرة • صوت المعلم الجزائري 🇩🇿
          </span>
        </div>

        <div className="flex items-center gap-2">
          {voiceState === 'speaking' && (
            <button
              onClick={handleStopSpeaking}
              className="px-3 py-1 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-bold hover:bg-rose-500/30 transition cursor-pointer flex items-center gap-1.5"
            >
              <VolumeX className="w-3.5 h-3.5" />
              <span>إيقاف الصوت</span>
            </button>
          )}

          {onClose && (
            <button
              onClick={onClose}
              className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition cursor-pointer"
              title="إغلاق"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Center: Alive Audio Visualizer Orb */}
      <div className="my-auto flex flex-col items-center justify-center text-center space-y-6 z-10 py-6">
        <div className="relative flex items-center justify-center">
          {/* Outer Pulsing Aura */}
          <div
            className={`absolute rounded-full transition-all duration-700 pointer-events-none ${
              voiceState === 'listening'
                ? 'w-48 h-48 sm:w-56 sm:h-56 bg-emerald-500/30 animate-ping'
                : voiceState === 'thinking'
                ? 'w-44 h-44 sm:w-52 sm:h-52 bg-indigo-500/30 animate-pulse'
                : voiceState === 'speaking'
                ? 'w-52 h-52 sm:w-60 sm:h-60 bg-teal-400/35 animate-breathe'
                : 'w-40 h-40 bg-teal-500/10'
            }`}
          />

          {/* Central Interactive Voice Orb Button */}
          <button
            onClick={handleToggleListening}
            className={`relative w-28 h-28 sm:w-32 sm:h-32 rounded-full flex flex-col items-center justify-center shadow-2xl transition-all duration-300 transform active:scale-95 cursor-pointer ${
              voiceState === 'listening'
                ? 'bg-gradient-to-tr from-emerald-500 to-teal-400 text-slate-950 shadow-emerald-500/40 ring-4 ring-emerald-400/50'
                : voiceState === 'thinking'
                ? 'bg-gradient-to-tr from-indigo-600 to-purple-500 text-white shadow-indigo-500/40 animate-pulse'
                : voiceState === 'speaking'
                ? 'bg-gradient-to-tr from-teal-400 to-emerald-500 text-slate-950 shadow-teal-500/40 ring-4 ring-teal-400/40'
                : 'bg-gradient-to-tr from-teal-600 to-emerald-700 text-white hover:scale-105 shadow-teal-500/30'
            }`}
          >
            {voiceState === 'listening' ? (
              <>
                <Mic className="w-10 h-10 animate-bounce" />
                <span className="text-[10px] font-black mt-1">أستمع إليك...</span>
              </>
            ) : voiceState === 'thinking' ? (
              <>
                <Sparkles className="w-10 h-10 animate-spin" />
                <span className="text-[10px] font-black mt-1">أفكر...</span>
              </>
            ) : voiceState === 'speaking' ? (
              <>
                <Volume2 className="w-10 h-10 animate-pulse" />
                <span className="text-[10px] font-black mt-1">يشرح صوتياً...</span>
              </>
            ) : (
              <>
                <Mic className="w-10 h-10" />
                <span className="text-[10px] font-black mt-1">اضغط للتحدث</span>
              </>
            )}
          </button>
        </div>

        {/* Dynamic Sound Wave Bars */}
        <div className="flex items-center justify-center gap-1.5 h-8">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((bar) => {
            const isAlive = voiceState === 'speaking' || voiceState === 'listening';
            return (
              <span
                key={bar}
                className={`w-1 rounded-full transition-all duration-200 ${
                  isAlive
                    ? 'bg-teal-400 animate-pulse'
                    : 'bg-slate-700 h-2'
                }`}
                style={{
                  height: isAlive ? `${Math.max(6, (bar % 4 + 1) * 7)}px` : '6px',
                  animationDelay: `${bar * 120}ms`,
                }}
              />
            );
          })}
        </div>

        {/* Current State Label & Spoken Indicator */}
        <div className="space-y-1.5 max-w-md">
          <p className="text-sm sm:text-base font-bold text-white tracking-wide">
            {voiceState === 'listening' && 'تحدث الآن، أنا أستمع إليك بوضوح...'}
            {voiceState === 'thinking' && 'جاري تحضير الفكرة والشرح بأفضل أسلوب...'}
            {voiceState === 'speaking' && 'المعلم يشرح لك الآن، استمع واستوعب الفكرة...'}
            {voiceState === 'idle' && 'اضغط على الدائرة وتكلم مباشرة دون كتابة نصوص!'}
          </p>

          <p className="text-xs text-teal-200/70">
            تجربة صوتية نقية وسلسة تتيح لك المراجعة أثناء الاستلقاء أو دون لمس الشاشة
          </p>

          {voiceErrorNotice && (
            <div className="p-2.5 rounded-2xl bg-amber-500/20 border border-amber-400/40 text-amber-200 text-xs font-semibold">
              {voiceErrorNotice}
            </div>
          )}

          {lastSpokenText && (
            <div className="dark max-h-40 overflow-y-auto p-3.5 rounded-2xl bg-slate-950/80 backdrop-blur-md border border-teal-500/30 text-xs text-right text-stone-100 shadow-md space-y-2">
              <MathRenderer content={lastSpokenText} isBubble={false} className="text-xs leading-relaxed" />
              <div className="flex justify-end pt-1 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    algerianTeacherVoice.unlockAudio();
                    setVoiceErrorNotice(null);
                    if (voiceState === 'speaking') {
                      handleStopSpeaking();
                    } else {
                      setIsMuted(false);
                      algerianTeacherVoice.speak(lastSpokenText, {
                        forceAI: algerianTeacherVoice.getEngineMode() === 'ai',
                        onStart: () => setVoiceState('speaking'),
                        onEnd: () => setVoiceState('idle'),
                        onError: () => {
                          setVoiceState('idle');
                          setVoiceErrorNotice('تعذر تشغيل الصوت، حاول مجدداً.');
                        },
                      });
                    }
                  }}
                  className="px-2.5 py-1 rounded-xl bg-teal-500/20 hover:bg-teal-500/30 text-teal-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer transition"
                >
                  {voiceState === 'speaking' ? (
                    <>
                      <VolumeX className="w-3.5 h-3.5" />
                      <span>إيقاف</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>استمع مجدداً</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom: Quick Audio Suggestion Chips */}
      <div className="w-full z-10 space-y-2">
        <div className="text-[11px] text-slate-400 font-bold text-center">
          أو اضغط لسؤال المعلم صوتياً فوراً:
        </div>

        <div className="flex items-center justify-center gap-2 flex-wrap">
          {audioSuggestions.map((sug, idx) => (
            <button
              key={idx}
              onClick={() => simulateVoiceInput(sug)}
              disabled={voiceState === 'thinking' || voiceState === 'speaking'}
              className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-50 text-xs font-semibold text-teal-100 border border-white/10 transition cursor-pointer flex items-center gap-1.5"
            >
              <Zap className="w-3 h-3 text-teal-400" />
              <span>{sug}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
