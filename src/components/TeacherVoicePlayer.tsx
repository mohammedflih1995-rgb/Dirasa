import React, { useState, useEffect } from 'react';
import {
  Volume2,
  VolumeX,
  Play,
  Pause,
  Square,
  Sparkles,
  Settings,
  ChevronDown,
  RotateCcw,
  Headphones,
} from 'lucide-react';
import {
  algerianTeacherVoice,
  TEACHER_VOICE_PERSONAS,
  TeacherVoicePersona,
} from '../utils/teacherVoice';
import { soundEngine } from '../utils/audio';

export const TeacherVoicePlayer: React.FC = () => {
  const [voiceState, setVoiceState] = useState<{
    isSpeaking: boolean;
    isPaused: boolean;
    isLoading?: boolean;
    progressText?: string;
  }>({
    isSpeaking: false,
    isPaused: false,
    isLoading: false,
  });

  const [selectedPersona, setSelectedPersona] = useState<TeacherVoicePersona>(
    algerianTeacherVoice.getPersona()
  );
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [currentRate, setCurrentRate] = useState(1.0);

  useEffect(() => {
    const unsub = algerianTeacherVoice.subscribe((s) => {
      setVoiceState(s);
    });
    return unsub;
  }, []);

  const handleSelectPersona = (p: TeacherVoicePersona) => {
    setSelectedPersona(p);
    algerianTeacherVoice.setPersona(p.id);
    setIsMenuOpen(false);
    soundEngine.playSuccessPing();
  };

  const handleTogglePlayPause = () => {
    algerianTeacherVoice.unlockAudio();
    if (voiceState.isSpeaking) {
      if (voiceState.isPaused) {
        algerianTeacherVoice.resume();
      } else {
        algerianTeacherVoice.pause();
      }
    } else {
      // Test audio sample
      handleTestVoice();
    }
  };

  const handleStop = () => {
    algerianTeacherVoice.stop();
  };

  const handleCycleRate = () => {
    const rates = [0.85, 1.0, 1.2];
    const nextIdx = (rates.indexOf(currentRate) + 1) % rates.length;
    const nextRate = rates[nextIdx];
    setCurrentRate(nextRate);
    algerianTeacherVoice.setRate(nextRate);
  };

  const handleTestVoice = () => {
    algerianTeacherVoice.unlockAudio();
    const sampleText =
      'بسم الله ما شاء الله يا بني ويا بطل! أنا أستاذك الجزائري هنا معك بالذكاء الاصطناعي، خطوة بخطوة حتى تفهم كل تمرين، وتضمن العلامة الكاملة في البكالوريا بإذن الله!';
    algerianTeacherVoice.speak(sampleText, {
      personaId: selectedPersona.id,
    });
  };

  // If not speaking and not menu open, keep it as an elegant pill bar in the bottom right
  return (
    <div className="fixed bottom-24 md:bottom-5 left-4 z-40 animate-fade-in">
      <div className="bg-white/95 dark:bg-stone-900/95 backdrop-blur-xl border border-teal-300 dark:border-teal-700/80 rounded-3xl shadow-2xl p-2.5 sm:p-3 flex items-center gap-2 sm:gap-3 text-xs">
        {/* Animated Visualizer Icon */}
        <div
          onClick={handleTogglePlayPause}
          className={`w-9 h-9 sm:w-10 sm:h-10 rounded-2xl flex items-center justify-center cursor-pointer transition shadow-sm ${
            voiceState.isSpeaking && !voiceState.isPaused
              ? 'bg-gradient-to-tr from-teal-500 to-emerald-600 text-white animate-pulse'
              : 'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 hover:bg-teal-100'
          }`}
          title="تشغيل / إيقاف صوت الأستاذ الجزائري"
        >
          {voiceState.isSpeaking && !voiceState.isPaused ? (
            <div className="flex items-center gap-0.5">
              <span className="w-1 h-3.5 bg-white rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="w-1 h-5 bg-white rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="w-1 h-2.5 bg-white rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          ) : (
            <Headphones className="w-5 h-5" />
          )}
        </div>

        {/* Persona Info & Dropdown Trigger */}
        <div className="relative">
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="flex items-center gap-1.5 text-right p-1 rounded-xl hover:bg-slate-100 dark:hover:bg-stone-800 transition cursor-pointer"
          >
            <div>
              <div className="flex items-center gap-1">
                <span className="font-extrabold text-slate-800 dark:text-white text-[11px] sm:text-xs">
                  {selectedPersona.name}
                </span>
                <Sparkles className="w-3 h-3 text-teal-500" />
              </div>
              <span className="text-[10px] text-slate-400 block break-words whitespace-normal max-w-[160px] sm:max-w-[200px]">
                {voiceState.isLoading
                  ? 'جاري تجهيز الصوت...'
                  : voiceState.isSpeaking
                  ? voiceState.isPaused
                    ? 'متوقف مؤقتاً...'
                    : 'يشرح بصوته الآن 🇩🇿...'
                  : 'صوت ذكاء اصطناعي جزائري'}
              </span>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          </button>

          {/* Persona Menu */}
          {isMenuOpen && (
            <div className="absolute bottom-full left-0 mb-2 w-72 p-2 rounded-2xl bg-white dark:bg-stone-900 border border-slate-200 dark:border-stone-800 shadow-2xl z-50 animate-fade-in backdrop-blur-xl">
              <div className="px-3 py-1.5 text-[10px] font-bold text-slate-400 border-b border-slate-100 dark:border-stone-800 mb-1">
                اختر نبرة صوت الأستاذ الجزائري:
              </div>
              <div className="space-y-1">
                {TEACHER_VOICE_PERSONAS.map((persona) => (
                  <button
                    key={persona.id}
                    onClick={() => handleSelectPersona(persona)}
                    className={`w-full text-right p-2 rounded-xl transition flex items-start gap-2 cursor-pointer ${
                      selectedPersona.id === persona.id
                        ? 'bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800'
                        : 'hover:bg-slate-50 dark:hover:bg-stone-800'
                    }`}
                  >
                    <span className="text-base">{persona.avatar}</span>
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-xs text-slate-800 dark:text-white">
                        {persona.name}
                      </div>
                      <p className="text-[10px] text-slate-400 leading-snug mt-0.5">
                        {persona.description}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Playback Controls */}
        <div className="flex items-center gap-1 border-r border-slate-200 dark:border-stone-700 pr-1 sm:pr-2">
          {voiceState.isSpeaking || voiceState.isLoading ? (
            <>
              {voiceState.isSpeaking && (
                <button
                  onClick={handleTogglePlayPause}
                  className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-stone-800 text-slate-700 dark:text-stone-300 transition cursor-pointer"
                  title={voiceState.isPaused ? 'استئناف' : 'إيقاف مؤقت'}
                >
                  {voiceState.isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                </button>
              )}
              <button
                onClick={handleStop}
                className="p-1.5 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 transition cursor-pointer"
                title="إيقاف نهائي"
              >
                <Square className="w-3.5 h-3.5" />
              </button>
            </>
          ) : (
            <button
              onClick={handleTestVoice}
              className="px-2.5 py-1 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-[11px] transition cursor-pointer flex items-center gap-1 shadow-sm"
              title="تجربة صوت الأستاذ الجزائري"
            >
              <Play className="w-3 h-3" />
              <span>تجربة الصوت</span>
            </button>
          )}

          {/* Speed Toggle */}
          <button
            onClick={handleCycleRate}
            className="px-2 py-1 rounded-xl bg-slate-100 dark:bg-stone-800 text-[10px] font-bold text-slate-600 dark:text-stone-300 hover:bg-slate-200 transition cursor-pointer font-mono"
            title="تغيير سرعة الصوت"
          >
            {currentRate}x
          </button>
        </div>
      </div>
    </div>
  );
};
