import React, { useState, useEffect, useRef } from 'react';
import {
  Heart,
  Sparkles,
  Wind,
  Coffee,
  Sun,
  ShieldCheck,
  Send,
  Loader2,
  RefreshCw,
  Flame,
  Award,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  AlertCircle,
  Check,
} from 'lucide-react';
import {
  algerianTeacherVoice,
  startVoiceRecognition,
  requestMicrophonePermission,
  recordAndTranscribeWithAI,
  VoicePlaybackState,
} from '../utils/teacherVoice';
import { MathRenderer } from './MathRenderer';
import { AmbientPlayer } from './AmbientPlayer';
import { authFetch, AUTH_ERROR_MESSAGE } from '../utils/authFetch';

interface MotivationalCornerProps {
  onOpenBreathing: () => void;
}

export const MotivationalCorner: React.FC<MotivationalCornerProps> = React.memo(({ onOpenBreathing }) => {
  const [selectedFeeling, setSelectedFeeling] = useState<string>('أشعر بالخوف وتأنيب الضمير لتراكم بعض الدروس');
  const [customSituation, setCustomSituation] = useState('');
  const [loading, setLoading] = useState(false);
  const [motivationResult, setMotivationResult] = useState<string | null>(null);

  // Voice playback state
  const [voiceState, setVoiceState] = useState<VoicePlaybackState>(() => algerianTeacherVoice.getState());
  const [isSpeakingThisMessage, setIsSpeakingThisMessage] = useState(false);
  const [speakingTarget, setSpeakingTarget] = useState<'affirmation' | 'motivation' | null>(null);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);

  // Voice input state
  const [isListening, setIsListening] = useState(false);
  const [interimVoiceText, setInterimVoiceText] = useState('');
  const [micNotice, setMicNotice] = useState<string | null>(null);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const unsub = algerianTeacherVoice.subscribe((st) => {
      setVoiceState(st);
      if (!st.isSpeaking && !st.isLoading) {
        setIsSpeakingThisMessage(false);
        setSpeakingTarget(null);
      }
    });
    return () => {
      unsub();
      algerianTeacherVoice.stop();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
      }
    };
  }, []);

  const feelingOptions = [
    'أشعر بالخوف وتأنيب الضمير لتراكم بعض الدروس',
    'أعاني من التسويف والمماطلة ولا أستطيع البدء في المذاكرة',
    "أشعر بالإرهاق الذهني والاحتراق النفسي \u200E(Burnout)\u200E",
    'خائف من الامتحانات الرسمية ومصير العلامات',
    'أشعر أن الوقت قد فات ولن أستطيع تعويض ما فاتني',
    'فقدت الشغف والحماس الذي بدأت به السنة',
  ];

  const quickVoiceChips = [
    'أشعر بضغط وتراكم الدروس',
    'خائف من مادة صعبة في الامتحان',
    'أريد استعادة تركيزي وشغفي بالدراسة',
    'أحس بالإرهاق والتعب وأحتاج جرعة أمل',
  ];

  const dailyAffirmations = [
    '«قلقك على المستقبل لا يغير شيئاً، لكن سعيك الهادئ في هذه اللحظة يصنع كل شيء.»',
    '«أنت أذكى مما تظن، وأقوى مما تشعر، وما تراه مستحيلاً اليوم سيكون قصة فخرك غداً.»',
    '«لا تقارن بدايتك بمواسم حصاد الآخرين؛ ركز في ورقتك وفي دقيقتك الحالية فقط.»',
    '«النجاح لا يتطلب أن تدرس 14 ساعة بدون توقف، بل يتطلب أن تدرس بسكينة وتركيز ووعي.»',
  ];

  const [currentAffirmationIndex] = useState(() => Math.floor(Math.random() * dailyAffirmations.length));

  const [autoSpeak, setAutoSpeak] = useState(() => {
    const saved = localStorage.getItem('taleb_auto_speak');
    return saved === null ? true : saved === 'true';
  });

  const handleGetMotivation = async (feelingToUse?: string) => {
    // Pre-unlock speech synthesis synchronously on user click to bypass autoplay restrictions
    algerianTeacherVoice.unlockAudio();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        if (window.speechSynthesis.paused) window.speechSynthesis.resume();
      } catch {}
    }

    setLoading(true);
    setMotivationResult(null);
    algerianTeacherVoice.stop();
    setIsSpeakingThisMessage(false);

    const feeling = feelingToUse || selectedFeeling;

    try {
      const res = await authFetch('/api/ai/motivate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          feeling,
          situation: customSituation.trim() || undefined,
        }),
      });

      if (res.status === 401) {
        setMotivationResult(`⚠️ ${AUTH_ERROR_MESSAGE}`);
        return;
      }

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'تعذر جلب الدعم النفسي');
      const text = data.result;
      setMotivationResult(text);

      // Auto-speak the psychological support message immediately if autoSpeak is enabled
      if (autoSpeak && text) {
        handleToggleSpeakMotivation(text, 'motivation', true);
      }
    } catch (err: any) {
      let fallbackText =
        'يا رفيقي العزيز، تذكر دائماً: ليست العبرة بمن بدأ أولاً، بل العبرة بمن ثبت واستمر بهدوء. تعبك لن يضيع سدى، وكل خطوة تبذلها الآن تبني مستقبلك وفرحتك. تنفس بعمق، وابدأ بخطوة صغيرة واحدة الآن!';

      if (feeling.includes('شغف') || feeling.includes('حماس')) {
        fallbackText =
          'يا رفيقي العزيز، اعلم أن فقدان الشغف والحماس أمر طبيعي جداً يمر به كل إنسان وكل طالب متفوق. الشغف عاطفة متقلبة، لكن النجاح الحقيقي يُبنى على الانضباط الهادئ وبناء عادات يومية صغيرة حتى عندما يغيب الحماس. لا تلم نفسك ولا تقلق، خذ قسطاً من الراحة، تذكر حلمك وفرحة والديك بك يوم إعلان النتائج، ثم افتح كراسك وابدأ بحل مسألة واحدة بسيطة فقط لتنشيط عقلك بهدوء وسكينة.';
      } else if (feeling.includes('تسويف') || feeling.includes('مماطلة')) {
        fallbackText =
          'يا صديقي، أصعب لحظة في المذاكرة هي الدقائق الخمس الأولى فقط! العقل البشري يضخم المهام عندما ينظر إليها دفعة واحدة. طبق معي الآن "قاعدة الـ 5 دقائق": افتح كراساً واحداً واقرأ صفحة واحدة أو حل سطرين فقط، وستلاحظ كيف يتدفق التركيز بسلاسة وتتلاشى المماطلة تلقائياً.';
      } else if (feeling.includes('إرهاق') || feeling.includes('احتراق')) {
        fallbackText =
          'يا رفيقي، جسدك وعقلك ليسا آلة تعمل بلا توقف. الإرهاق علامة على أنك بذلت مجهوداً ويحتاج عقلك لإعادة شحن طاقته لتثبيت المعلومات. خذ راحة تامة لساعات أو نم نوماً عميقاً دون أي تأنيب ضمير، فالاستراحة الذكية جزء لا يتجزأ من برنامج التفوق الدراسي.';
      }

      setMotivationResult(fallbackText);
      if (autoSpeak) {
        handleToggleSpeakMotivation(fallbackText, 'motivation', true);
      }
    } finally {
      setLoading(false);
    }
  };

  // Toggle Voice Playback - Starts cleanly on click for affirmation or motivation message
  const handleToggleSpeakMotivation = (
    textToSpeak?: string,
    targetKey: 'affirmation' | 'motivation' = 'motivation',
    forceStart = false
  ) => {
    algerianTeacherVoice.unlockAudio();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        if (window.speechSynthesis.paused) window.speechSynthesis.resume();
      } catch {}
    }
    const text = textToSpeak || motivationResult;
    if (!text) return;

    const isSameTargetActive =
      !forceStart &&
      isSpeakingThisMessage &&
      speakingTarget === targetKey &&
      (voiceState.isSpeaking || voiceState.isLoading);

    if (isSameTargetActive) {
      algerianTeacherVoice.stop();
      setIsSpeakingThisMessage(false);
      setSpeakingTarget(null);
      return;
    }

    setSpeechNotice(null);
    setSpeakingTarget(targetKey);
    setIsSpeakingThisMessage(true);
    algerianTeacherVoice.speak(text, {
      instant: true,
      onStart: () => {
        setIsSpeakingThisMessage(true);
        setSpeakingTarget(targetKey);
      },
      onEnd: () => {
        setIsSpeakingThisMessage(false);
        setSpeakingTarget(null);
      },
      onError: (err) => {
        console.warn('Motivation speech error:', err);
        setIsSpeakingThisMessage(false);
        setSpeakingTarget(null);
        setSpeechNotice('تعذر تشغيل الصوت حالياً، يرجى التأكد من مستوى الصوت وإعادة الضغط على استمع.');
        setTimeout(() => setSpeechNotice(null), 5000);
      },
    });
  };

  // Stop voice input
  const stopVoiceInput = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
      recognitionRef.current = null;
    }
    setIsListening(false);
    setInterimVoiceText('');
  };

  // Toggle voice input
  const handleToggleVoiceInput = () => {
    if (isListening) {
      stopVoiceInput();
      return;
    }

    setMicNotice(null);
    setInterimVoiceText('');

    const rec = startVoiceRecognition({
      continuous: true,
      onResult: (text, isFinal) => {
        setCustomSituation((prev) => (prev ? `${prev} ${text}` : text));
        if (isFinal) {
          setInterimVoiceText('');
        }
      },
      onInterim: (text) => {
        setInterimVoiceText(text);
      },
      onError: (err) => {
        console.warn('Speech recognition error in MotivationalCorner:', err);
        stopVoiceInput();
        // If web speech recognition is blocked or unsupported, try fallback AI recording
        tryMediaRecorderFallback();
      },
      onEnd: () => {
        setIsListening(false);
        setInterimVoiceText('');
      },
    });

    if (rec) {
      recognitionRef.current = rec;
      setIsListening(true);
    } else {
      tryMediaRecorderFallback();
    }
  };

  // Fallback recorder using MediaRecorder and Gemini Transcribe
  const tryMediaRecorderFallback = async () => {
    try {
      setIsTranscribing(true);
      setMicNotice('جاري الاستماع لصوتك عبر مسجل الصوت المباشر (تكلم الآن)...');
      const text = await recordAndTranscribeWithAI(5000, (status) => setMicNotice(status));
      if (text) {
        setCustomSituation((prev) => (prev ? `${prev} ${text}` : text));
        setMicNotice('تم تحويل صوتك إلى نص بنجاح! ✨');
        setTimeout(() => setMicNotice(null), 4000);
      }
    } catch (err: any) {
      setMicNotice(
        err?.message === AUTH_ERROR_MESSAGE
          ? AUTH_ERROR_MESSAGE
          : 'المتصفح يمنع إذن الميكروفون حالياً. يمكنك استخدام الخيارات السريعة أدناه أو الكتابة مباشرة.'
      );
      setTimeout(() => setMicNotice(null), 6000);
    } finally {
      setIsTranscribing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Hero Zen Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-teal-600 via-emerald-600 to-teal-700 p-8 text-white shadow-xl shadow-teal-600/20">
        <div className="relative z-10 max-w-2xl">
          <div className="flex items-center gap-2 mb-2 text-teal-100">
            <Heart className="w-5 h-5 fill-current text-rose-300" />
            <span className="text-xs font-bold uppercase tracking-wider">واحة الراحة والسكينة النفسية والصوتية</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black mb-3 leading-snug">
            أنت لست وحدك، والنجاح كُتب لمن سعى وتوكل.
          </h2>
          <p className="text-xs sm:text-sm text-teal-50 leading-relaxed mb-6">
            نعلم أن ضغط الامتحانات والشهادة قد يثقل كاهلك في بعض الأيام. هذه المساحة صُممت لتمنحك سكينة الأعصاب، صفاء الذهن، والدعم النفسي الصوتي والمكتوب الذي تحتاجه للانطلاق مجدداً بقوة.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={onOpenBreathing}
              className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white text-teal-800 hover:bg-teal-50 text-xs font-bold transition shadow-md cursor-pointer"
            >
              <Wind className="w-4 h-4 animate-breathe" />
              <span>بدء جلسة تنفس استرخائي (4-7-8)</span>
            </button>

            {/* Quick listen affirmation button */}
            <button
              onClick={() => handleToggleSpeakMotivation(dailyAffirmations[currentAffirmationIndex], 'affirmation')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition border cursor-pointer ${
                (voiceState.isSpeaking || voiceState.isLoading) && isSpeakingThisMessage && speakingTarget === 'affirmation'
                  ? 'bg-rose-600 text-white border-rose-400 animate-pulse'
                  : 'bg-teal-800/60 hover:bg-teal-800 text-teal-100 border-teal-400/30'
              }`}
            >
              {voiceState.isLoading && isSpeakingThisMessage && speakingTarget === 'affirmation' ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>⏳ جاري تجهيز الصوت...</span>
                </>
              ) : voiceState.isSpeaking && isSpeakingThisMessage && speakingTarget === 'affirmation' ? (
                <>
                  <VolumeX className="w-4 h-4" />
                  <span>⏹️ إيقاف الحكمة الصوتية</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4" />
                  <span>🔊 استمع لحكمة اليوم بصوت المعلم</span>
                </>
              )}
            </button>
          </div>
          {speechNotice && (
            <div className="mt-3 p-2.5 rounded-2xl bg-amber-500/20 border border-amber-300/40 text-amber-100 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{speechNotice}</span>
            </div>
          )}
        </div>
      </div>

      {/* Ambient Relaxation Sounds Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-white dark:bg-stone-900 border border-slate-200/80 dark:border-stone-800 shadow-xs">
        <div className="space-y-0.5">
          <h3 className="text-sm font-bold text-slate-800 dark:text-white">
            أصوات التركيز والراحة النفسية
          </h3>
          <p className="text-xs text-slate-500 dark:text-stone-400">
            شغّل صوت المطر، موجات ألفا، المدفأة أو العزل الصوتي أثناء المراجعة.
          </p>
        </div>
        <AmbientPlayer />
      </div>

      {/* Main Psychological Support Coach */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Feelings selector & Voice Input */}
        <div className="lg:col-span-5 bg-white dark:bg-stone-900 rounded-3xl p-6 border border-slate-200/80 dark:border-stone-800 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-rose-500">
            <Heart className="w-5 h-5 fill-current" />
            <h3 className="font-bold text-base text-slate-800 dark:text-white">
              بماذا تشعر في هذه اللحظة؟
            </h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-stone-400">
            اختر حالتك النفسية الحالية، أو تحدث بالصوت عما يثقل تفكيرك ليحتويك مرشدك بكلمات صادقة تريح صدرك.
          </p>

          <div className="space-y-2">
            {feelingOptions.map((f, idx) => {
              const isSelected = selectedFeeling === f;
              return (
                <button
                  key={idx}
                  onClick={() => setSelectedFeeling(f)}
                  className={`w-full p-3 rounded-2xl border text-right text-xs font-semibold transition-all cursor-pointer ${
                    isSelected
                      ? 'border-teal-500 bg-teal-50/70 dark:bg-teal-950/40 text-teal-800 dark:text-teal-200 ring-2 ring-teal-500/20'
                      : 'border-slate-100 dark:border-stone-800 hover:border-slate-300 text-slate-700 dark:text-stone-300 bg-slate-50/50 dark:bg-stone-800/40'
                  }`}
                >
                  {f.includes('(') ? (
                    <span>
                      {f.split('(')[0]}(<bdi>{f.split('(')[1].split(')')[0]}</bdi>){f.split(')')[1] || ''}
                    </span>
                  ) : (
                    f
                  )}
                </button>
              );
            })}
          </div>

          {/* Voice Input Section for Personal Feeling */}
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-stone-800">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700 dark:text-stone-300">
                تحدث أو اكتب عما يثقلك (صوتياً أو كتابياً):
              </label>
              <button
                type="button"
                onClick={handleToggleVoiceInput}
                disabled={isTranscribing}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1.5 transition cursor-pointer shadow-xs ${
                  isListening || isTranscribing
                    ? 'bg-rose-500 text-white animate-pulse'
                    : 'bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 hover:bg-teal-100'
                }`}
                title="تحدث بصوتك بالدارجة أو العربية"
              >
                {isListening || isTranscribing ? (
                  <>
                    <MicOff className="w-3.5 h-3.5" />
                    <span>إيقاف الميكروفون</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                    <span>تحدث بصوتك 🎤</span>
                  </>
                )}
              </button>
            </div>

            {/* Live speech feedback banner */}
            {(isListening || isTranscribing) && (
              <div className="p-2.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2 animate-pulse">
                <span className="w-2 h-2 rounded-full bg-rose-500" />
                <span className="font-bold">
                  {isTranscribing ? 'جاري تحويل صوتك إلى نص...' : 'تكلم الآن... مرشدك يستمع لصوتك بدقة'}
                </span>
                {interimVoiceText && (
                  <span className="text-[11px] font-medium bg-white/70 dark:bg-stone-800 px-2 py-0.5 rounded-md">
                    "{interimVoiceText}"
                  </span>
                )}
              </div>
            )}

            {/* Mic Notice (fallback or permission notice) */}
            {micNotice && (
              <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-200 text-xs flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span>{micNotice}</span>
                </div>
                <button
                  onClick={() => setMicNotice(null)}
                  className="text-[10px] font-bold text-amber-600 dark:text-amber-400 underline cursor-pointer"
                >
                  إغلاق
                </button>
              </div>
            )}

            <div className="relative">
              <input
                type="text"
                value={customSituation}
                onChange={(e) => setCustomSituation(e.target.value)}
                placeholder="مثال: حصلت على علامة ضعيفة في فرض الفيزياء وأشعر بالإحباط..."
                className="w-full text-xs font-medium rounded-2xl border border-slate-200 dark:border-stone-800 bg-slate-50 dark:bg-stone-800 p-2.5 pl-8 text-slate-800 dark:text-stone-100 outline-none focus:ring-2 focus:ring-teal-500"
              />
              {customSituation && (
                <button
                  type="button"
                  onClick={() => setCustomSituation('')}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs cursor-pointer"
                  title="مسح"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Quick Voice Prompt Chips (accessible 1-click alternative) */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              <span className="text-[10px] text-slate-400 font-semibold block w-full">
                أو اختر عبارة سريعة بنقرة واحدة:
              </span>
              {quickVoiceChips.map((chip, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setCustomSituation(chip)}
                  className="px-2 py-1 rounded-xl bg-slate-100 dark:bg-stone-800 hover:bg-teal-50 hover:text-teal-700 dark:hover:bg-teal-950/60 text-[10px] font-medium text-slate-600 dark:text-stone-300 border border-slate-200/60 dark:border-stone-700 transition cursor-pointer"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={() => handleGetMotivation()}
            disabled={loading}
            className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-teal-500 to-emerald-600 hover:from-teal-600 hover:to-emerald-700 disabled:opacity-50 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-teal-500/20 transition-all cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>جاري إعداد كلمات الطمأنينة والسكينة...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>أريد رسالة دعم وطاقة نفسية إيجابية</span>
              </>
            )}
          </button>
        </div>

        {/* Right: Motivation Card with Voice Player & Markdown Support */}
        <div className="lg:col-span-7 bg-white dark:bg-stone-900 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-stone-800 shadow-sm flex flex-col justify-between min-h-[440px]">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-stone-800 mb-4 flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-teal-600 dark:text-teal-400" />
                <h3 className="font-extrabold text-base text-slate-800 dark:text-white">
                  رسالة من القلب إليك
                </h3>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {/* Auto Speak Toggle */}
                <button
                  type="button"
                  onClick={() => {
                    const next = !autoSpeak;
                    setAutoSpeak(next);
                    localStorage.setItem('taleb_auto_speak', String(next));
                  }}
                  className={`px-2.5 py-1.5 rounded-2xl text-[11px] font-bold flex items-center gap-1.5 transition cursor-pointer border ${
                    autoSpeak
                      ? 'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800'
                      : 'bg-slate-100 dark:bg-stone-800 text-slate-500 dark:text-stone-400 border-slate-200 dark:border-stone-700'
                  }`}
                  title="نطق رسائل السكينة تلقائياً فور ظهورها"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>نطق تلقائي: {autoSpeak ? 'مفعّل 🔊' : 'معطّل'}</span>
                </button>

                {/* Voice speech playback button */}
                {motivationResult && (
                  <button
                    onClick={() => handleToggleSpeakMotivation(undefined, 'motivation')}
                    className={`px-3 py-1.5 rounded-2xl text-xs font-bold flex items-center gap-2 transition cursor-pointer shadow-xs ${
                      isSpeakingThisMessage && speakingTarget === 'motivation' && (voiceState.isSpeaking || voiceState.isLoading)
                        ? 'bg-rose-500 text-white animate-pulse'
                        : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100'
                    }`}
                    title="الاستماع للرسالة بصوت المعلم الجزائري"
                  >
                    {isSpeakingThisMessage && speakingTarget === 'motivation' && voiceState.isLoading ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>⏳ جاري تجهيز الصوت...</span>
                      </>
                    ) : isSpeakingThisMessage && speakingTarget === 'motivation' && voiceState.isSpeaking ? (
                      <>
                        <VolumeX className="w-3.5 h-3.5" />
                        <span>⏹️ إيقاف الصوت</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>🔊 استمع للرسالة بالصوت 🇩🇿</span>
                      </>
                    )}
                  </button>
                )}

                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-3 py-1 rounded-full">
                  راحة وطمأنينة 🌿
                </span>
              </div>
            </div>

            {loading ? (
              <div className="py-20 flex flex-col items-center justify-center text-center space-y-3">
                <Loader2 className="w-10 h-10 text-teal-500 animate-spin" />
                <p className="text-xs text-slate-500 dark:text-stone-400">
                  نصوغ لك رسالة من القلب ترفع معنوياتك وتغير نظرتك للأمور...
                </p>
              </div>
            ) : motivationResult ? (
              <div className="overflow-y-auto pr-1 space-y-4">
                {/* Audio visualizer bar when speaking */}
                {(voiceState.isSpeaking || voiceState.isLoading) && isSpeakingThisMessage && speakingTarget === 'motivation' && (
                  <div className="flex items-center justify-between p-3 rounded-2xl bg-gradient-to-r from-emerald-500/10 via-teal-500/15 to-emerald-500/10 border border-emerald-500/30">
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1">
                        <div className="w-1 bg-emerald-500 rounded-full animate-bounce h-4" />
                        <div className="w-1 bg-emerald-500 rounded-full animate-bounce h-2 delay-75" />
                        <div className="w-1 bg-emerald-500 rounded-full animate-bounce h-5 delay-150" />
                        <div className="w-1 bg-emerald-500 rounded-full animate-bounce h-3 delay-100" />
                      </div>
                      <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                        {voiceState.progressText || 'المعلم يقرأ لك الرسالة بصوت دافئ ومريح...'}
                      </span>
                    </div>
                    <button
                      onClick={() => handleToggleSpeakMotivation(undefined, 'motivation')}
                      className="text-xs text-rose-500 font-bold hover:underline cursor-pointer"
                    >
                      إيقاف
                    </button>
                  </div>
                )}

                {/* Rich Markdown & LaTeX Rendered Output */}
                <div className="text-xs sm:text-sm leading-relaxed font-sans text-slate-800 dark:text-stone-200">
                  <MathRenderer content={motivationResult} isBubble={false} />
                </div>
              </div>
            ) : (
              <div className="py-12 text-center text-slate-400 dark:text-stone-500 space-y-3">
                <Coffee className="w-12 h-12 stroke-[1.5] text-slate-300 dark:text-stone-700 mx-auto" />
                <h4 className="text-sm font-bold text-slate-700 dark:text-stone-300">
                  كيف يمكننا مساعدتك لتشعر براحة أفضل الآن؟
                </h4>
                <p className="text-xs max-w-md mx-auto">
                  اختر ما يثقل تفكيرك من القائمة على اليمين أو تحدث عبر الميكروفون واضغط على "أريد رسالة دعم وطاقة نفسية إيجابية".
                </p>
              </div>
            )}
          </div>

          {/* Daily Affirmations Carousel Banner with Voice Playback */}
          <div className="mt-6 pt-4 border-t border-slate-100 dark:border-stone-800 flex items-center justify-between gap-2 flex-wrap">
            <div className="flex-1 min-w-[200px]">
              <span className="text-[11px] font-bold text-slate-400 block mb-1">
                ✨ حكمة اليوم للمتفوقين:
              </span>
              <p className="text-xs font-semibold text-slate-700 dark:text-stone-300 italic">
                {dailyAffirmations[currentAffirmationIndex]}
              </p>
            </div>
            <button
              onClick={() => handleToggleSpeakMotivation(dailyAffirmations[currentAffirmationIndex], 'affirmation')}
              className="p-2 rounded-xl bg-slate-100 dark:bg-stone-800 text-slate-600 dark:text-stone-300 hover:bg-teal-50 hover:text-teal-700 dark:hover:bg-teal-950/60 transition cursor-pointer shrink-0"
              title="نطق الحكمة بالصوت"
            >
              <Volume2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});

MotivationalCorner.displayName = 'MotivationalCorner';
