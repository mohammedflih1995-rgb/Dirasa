import React, { useState, useEffect } from 'react';
import {
  Volume2,
  Play,
  Square,
  Sparkles,
  Check,
  RefreshCw,
  Zap,
  Radio,
  Sliders,
  ChevronDown,
  ChevronUp,
  Headphones,
  X,
} from 'lucide-react';
import {
  algerianTeacherVoice,
  TEACHER_VOICE_PERSONAS,
  TeacherVoicePersona,
  VoicePlaybackState,
} from '../utils/teacherVoice';

interface TeacherVoiceControllerProps {
  autoSpeak: boolean;
  onToggleAutoSpeak: (val: boolean) => void;
  onHide?: () => void;
}

export const TeacherVoiceController: React.FC<TeacherVoiceControllerProps> = ({
  autoSpeak,
  onToggleAutoSpeak,
  onHide,
}) => {
  const [voiceState, setVoiceState] = useState<VoicePlaybackState>(algerianTeacherVoice.getState());
  const [isExpanded, setIsExpanded] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1.0);

  useEffect(() => {
    const unsubscribe = algerianTeacherVoice.subscribe((st) => {
      setVoiceState(st);
    });
    return unsubscribe;
  }, []);

  const activePersona = algerianTeacherVoice.getPersona();

  const handlePlaySample = (persona?: TeacherVoicePersona) => {
    algerianTeacherVoice.unlockAudio();
    const targetPersona = persona || activePersona;
    if (voiceState.isSpeaking || voiceState.isLoading) {
      algerianTeacherVoice.stop();
    } else {
      algerianTeacherVoice.speak(targetPersona.samplePhrase, {
        personaId: targetPersona.id,
        instant: voiceState.engineMode === 'instant',
      });
    }
  };

  const handleSelectPersona = (persona: TeacherVoicePersona) => {
    algerianTeacherVoice.unlockAudio();
    algerianTeacherVoice.setPersona(persona.id);
    algerianTeacherVoice.speak(persona.samplePhrase, {
      personaId: persona.id,
      instant: voiceState.engineMode === 'instant',
    });
  };

  const handleRateChange = (rate: number) => {
    setPlaybackRate(rate);
    algerianTeacherVoice.setRate(rate);
  };

  return (
    <div className="relative bg-gradient-to-r from-emerald-950/50 via-stone-900/80 to-emerald-950/50 border border-emerald-500/30 rounded-3xl p-4 sm:p-5 shadow-lg backdrop-blur-md transition-all mb-6">
      {/* Top Bar: Active Voice Header & Quick Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Active Persona Banner */}
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="relative shrink-0">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center text-2xl sm:text-3xl shadow-lg shadow-emerald-500/20 text-white">
              {activePersona.avatar}
            </div>
            {voiceState.isSpeaking && (
              <span className="absolute -top-1 -right-1 flex h-4 w-4">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-4 w-4 bg-emerald-500 border-2 border-stone-900"></span>
              </span>
            )}
          </div>

          <div className="text-right">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm sm:text-base font-extrabold text-stone-100 flex items-center gap-1.5">
                {activePersona.name}
              </span>
              <span className="text-[10px] sm:text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                <Sparkles className="w-2.5 h-2.5" />
                {activePersona.badge}
              </span>
            </div>
            <p className="text-xs text-stone-400 break-words whitespace-normal mt-1 font-medium">
              {voiceState.isLoading
                ? '⏳ جاري تجهيز وتوليد الصوت بالذكاء الاصطناعي...'
                : voiceState.isSpeaking
                ? voiceState.progressText || 'يتحدث الآن بصوت المعلم...'
                : activePersona.description}
            </p>
          </div>
        </div>

        {/* Quick Controls Bar */}
        <div className="flex items-center gap-2 flex-wrap self-end lg:self-center">
          {/* Audio Visualizer Waves (when speaking) */}
          {voiceState.isSpeaking && (
            <div className="flex items-center gap-1 px-3 py-1.5 bg-emerald-500/15 border border-emerald-500/40 rounded-xl">
              <div className="w-1 bg-emerald-400 rounded-full animate-bounce h-4"></div>
              <div className="w-1 bg-emerald-400 rounded-full animate-bounce h-2 delay-75"></div>
              <div className="w-1 bg-emerald-400 rounded-full animate-bounce h-5 delay-150"></div>
              <div className="w-1 bg-emerald-400 rounded-full animate-bounce h-3 delay-100"></div>
              <span className="text-xs text-emerald-300 font-bold mr-1.5">صوت نشط</span>
            </div>
          )}

          {/* Play/Stop Sample Button */}
          <button
            type="button"
            onClick={() => handlePlaySample()}
            disabled={voiceState.isLoading}
            className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl transition-all shadow-md cursor-pointer ${
              voiceState.isSpeaking
                ? 'bg-amber-600 hover:bg-amber-500 text-white'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white'
            }`}
            title="تجربة صوت المعلم"
          >
            {voiceState.isLoading ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : voiceState.isSpeaking ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>إيقاف الصوت</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>تجربة الصوت</span>
              </>
            )}
          </button>

          {/* Voice Engine Mode Switcher: Instant (<30ms) vs AI HD */}
          <div className="flex items-center gap-1 p-1 bg-stone-900/90 border border-emerald-500/30 rounded-xl">
            <button
              type="button"
              onClick={() => {
                algerianTeacherVoice.unlockAudio();
                algerianTeacherVoice.setEngineMode('instant');
                algerianTeacherVoice.speak('تم تفعيل النطق الفوري فائق السرعة! أنا أستاذك الجزائري جاهز لمساعدتك.', { instant: true });
              }}
              className={`flex items-center gap-1 px-2.5 py-1 text-xs font-bold rounded-lg transition cursor-pointer ${
                voiceState.engineMode === 'instant'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-stone-400 hover:text-stone-200'
              }`}
              title="نطق فوري فائق السرعة يبدأ في أجزاء من الثانية دون أي انتظار للشبكة"
            >
              <Zap className="w-3.5 h-3.5 text-amber-300" />
              <span>نطق فوري (&lt;<bdi>30ms</bdi>) ⚡</span>
            </button>
            <button
              type="button"
              onClick={() => {
                algerianTeacherVoice.unlockAudio();
                algerianTeacherVoice.setEngineMode('ai');
                algerianTeacherVoice.speak('تم تفعيل صوت الأستاذ بالذكاء الاصطناعي عالي النقاء! استمع واستوعب الفكرة.');
              }}
              className={`flex items-center gap-1 px-2.5 py-1 text-xs font-bold rounded-lg transition cursor-pointer ${
                voiceState.engineMode === 'ai'
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'text-stone-400 hover:text-stone-200'
              }`}
              title="توليد صوت المعلم الجزائري بالذكاء الاصطناعي عالي النقاء"
            >
              <Sparkles className="w-3.5 h-3.5 text-teal-300" />
              <span>ذكاء اصطناعي (<bdi>Gemini</bdi>) 🤖</span>
            </button>
          </div>

          {/* Toggle Voice List Button (Inline Accordion - Never obscured by header) */}
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl bg-stone-800/90 hover:bg-stone-700 text-stone-200 border border-stone-700 transition cursor-pointer"
          >
            <Sliders className="w-3.5 h-3.5 text-emerald-400" />
            <span>تغيير الصوت ({TEACHER_VOICE_PERSONAS.length})</span>
            {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {/* Auto Speak Toggle */}
          <button
            type="button"
            onClick={() => onToggleAutoSpeak(!autoSpeak)}
            className={`flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
              autoSpeak
                ? 'bg-emerald-950/80 border-emerald-500/60 text-emerald-300'
                : 'bg-stone-800/80 border-stone-700 text-stone-400 hover:text-stone-300'
            }`}
            title="تفعيل قراءة إجابات الذكاء الاصطناعي صوتياً تلقائياً"
          >
            <Radio className={`w-3.5 h-3.5 ${autoSpeak ? 'text-emerald-400 animate-pulse' : 'text-stone-500'}`} />
            <span>نطق تلقائي: {autoSpeak ? 'مفعّل' : 'معطّل'}</span>
          </button>

          {/* Hide Teacher Voice Controller Button */}
          {onHide && (
            <button
              type="button"
              onClick={onHide}
              className="flex items-center gap-1 p-2 text-xs font-bold rounded-xl bg-stone-800/80 hover:bg-rose-950/40 text-stone-400 hover:text-rose-300 border border-stone-700/80 transition cursor-pointer"
              title="إخفاء واجهة تغيير صوت الأستاذ لتوفير مساحة المحادثة"
            >
              <X className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">إخفاء</span>
            </button>
          )}
        </div>
      </div>

      {/* Quick Voice Selector Chips (Always visible right on the card!) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4 pt-3 border-t border-emerald-500/20">
        {TEACHER_VOICE_PERSONAS.map((persona) => {
          const isSelected = persona.id === activePersona.id;
          return (
            <button
              key={persona.id}
              type="button"
              onClick={() => handleSelectPersona(persona)}
              className={`p-2.5 rounded-2xl border text-right transition-all flex items-center justify-between gap-2 cursor-pointer ${
                isSelected
                  ? 'bg-emerald-600/30 border-emerald-400 text-white shadow-md ring-1 ring-emerald-400'
                  : 'bg-stone-800/40 border-stone-800 hover:bg-stone-800/80 text-stone-300'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xl shrink-0">{persona.avatar}</span>
                <div className="min-w-0">
                  <span className="text-xs font-bold block break-words whitespace-normal">{persona.name.split(' (')[0]}</span>
                  <span className="text-[10px] text-emerald-400 block break-words whitespace-normal">{persona.badge}</span>
                </div>
              </div>
              {isSelected && <Check className="w-4 h-4 text-emerald-400 shrink-0" />}
            </button>
          );
        })}
      </div>

      {/* Expandable Advanced Voice Settings (Inline - 0% chance of header overlap!) */}
      {isExpanded && (
        <div className="mt-4 pt-4 border-t border-stone-800 space-y-4 animate-in fade-in duration-200">
          <div className="flex items-center justify-between">
            <h4 className="text-xs sm:text-sm font-bold text-stone-200 flex items-center gap-2">
              <Headphones className="w-4 h-4 text-emerald-400" />
              <span>اختر نبرة المعلم الجزائري المفضلة لديك:</span>
            </h4>
            {/* Speed Controller */}
            <div className="flex items-center gap-2 text-xs text-stone-300">
              <span className="flex items-center gap-1 font-medium text-stone-400">
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                سرعة النطق:
              </span>
              <div className="flex items-center gap-1">
                {[0.85, 1.0, 1.15].map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => handleRateChange(rate)}
                    className={`px-2 py-0.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      playbackRate === rate
                        ? 'bg-emerald-600 text-white'
                        : 'bg-stone-800 hover:bg-stone-700 text-stone-300'
                    }`}
                  >
                    {rate}x
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Detailed Cards for Each Persona */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {TEACHER_VOICE_PERSONAS.map((persona) => {
              const isSelected = persona.id === activePersona.id;
              return (
                <div
                  key={persona.id}
                  onClick={() => handleSelectPersona(persona)}
                  className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                    isSelected
                      ? 'bg-emerald-950/60 border-emerald-500 text-white shadow-md'
                      : 'bg-stone-850/60 border-stone-800 hover:bg-stone-800 text-stone-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-stone-800 flex items-center justify-center text-xl border border-stone-700 shadow-sm shrink-0">
                        {persona.avatar}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h5 className="font-extrabold text-xs sm:text-sm text-stone-100">{persona.name}</h5>
                          <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full font-bold">
                            {persona.badge}
                          </span>
                        </div>
                        <p className="text-[11px] text-stone-400 mt-0.5 line-clamp-2">{persona.description}</p>
                      </div>
                    </div>
                    {isSelected ? (
                      <div className="w-5 h-5 rounded-full bg-emerald-500 text-stone-950 flex items-center justify-center shrink-0">
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </div>
                    ) : (
                      <div className="w-5 h-5 rounded-full border border-stone-600 shrink-0"></div>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-stone-800/80 text-[11px]">
                    <span className="text-emerald-400/90 font-mono italic break-words whitespace-normal max-w-[260px]">
                      "{persona.samplePhrase}"
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePlaySample(persona);
                      }}
                      className="px-2 py-1 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 font-bold shrink-0 flex items-center gap-1 cursor-pointer"
                    >
                      <Play className="w-3 h-3 fill-current text-emerald-400" />
                      <span>تجربة</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
