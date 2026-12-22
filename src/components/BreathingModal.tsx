import React, { useState, useEffect } from 'react';
import { X, Wind, Heart, Sparkles, CheckCircle2 } from 'lucide-react';

interface BreathingModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type Phase = 'inhale' | 'hold' | 'exhale';

export const BreathingModal: React.FC<BreathingModalProps> = ({ isOpen, onClose }) => {
  const [phase, setPhase] = useState<Phase>('inhale');
  const [secondsLeft, setSecondsLeft] = useState(4);
  const [cyclesCompleted, setCyclesCompleted] = useState(0);

  useEffect(() => {
    if (!isOpen) return;

    let timer: NodeJS.Timeout;

    if (phase === 'inhale') {
      if (secondsLeft > 0) {
        timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
      } else {
        setPhase('hold');
        setSecondsLeft(7);
      }
    } else if (phase === 'hold') {
      if (secondsLeft > 0) {
        timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
      } else {
        setPhase('exhale');
        setSecondsLeft(8);
      }
    } else if (phase === 'exhale') {
      if (secondsLeft > 0) {
        timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
      } else {
        setCyclesCompleted((c) => c + 1);
        setPhase('inhale');
        setSecondsLeft(4);
      }
    }

    return () => clearTimeout(timer);
  }, [isOpen, phase, secondsLeft]);

  if (!isOpen) return null;

  const phaseDetails = {
    inhale: {
      title: 'شهيق عميق بهدوء',
      desc: 'املأ رئتيك بهواء نقي وطاقة إيجابية متجددة...',
      color: 'from-emerald-400 to-teal-500',
      ringColor: 'border-teal-400',
      scale: 'scale-110',
    },
    hold: {
      title: 'احبس نفسك بسكينة',
      desc: 'اشعر بالسلام الداخلي والاستقرار يعم كامل جسدك...',
      color: 'from-indigo-400 to-cyan-500',
      ringColor: 'border-indigo-400',
      scale: 'scale-110',
    },
    exhale: {
      title: 'زفير بطيء ومريح',
      desc: 'أخرج كل توتر، قلق، وضغط تفكير وتخفف تماماً...',
      color: 'from-rose-400 to-amber-500',
      ringColor: 'border-rose-400',
      scale: 'scale-90',
    },
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-md animate-fade-in overflow-y-auto">
      <div className="relative w-full max-w-lg rounded-3xl bg-white dark:bg-stone-900 border border-teal-100 dark:border-stone-800 shadow-2xl p-6 sm:p-8 text-center my-auto max-h-[92vh] overflow-y-auto">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 left-5 p-2 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-stone-800 transition"
          aria-label="إغلاق"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center justify-center gap-2 mb-2 text-teal-600 dark:text-teal-400">
          <Wind className="w-5 h-5 animate-pulse" />
          <span className="text-xs font-bold tracking-wider uppercase">جلسة سكينة وراحة نفسية</span>
        </div>
        <h3 className="text-xl sm:text-2xl font-bold text-slate-800 dark:text-white mb-2">
          تمرين التنفس الاسترخائي (4 - 7 - 8)
        </h3>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-stone-400 mb-8 max-w-sm mx-auto">
          يساعد هذا التمرين على خفض نبضات القلب وإفراز هرمونات الاسترخاء لصفاء ذهني فوري قبل الدراسة.
        </p>

        {/* Breathing Circle Visual */}
        <div className="relative flex items-center justify-center my-6">
          {/* Animated Glow Aura */}
          <div
            className={`absolute w-56 h-56 rounded-full bg-gradient-to-tr ${phaseDetails[phase].color} opacity-25 blur-2xl transition-all duration-1000 ${phaseDetails[phase].scale}`}
          />

          {/* Outer Ring */}
          <div
            className={`relative w-48 h-48 sm:w-52 sm:h-52 rounded-full border-4 ${phaseDetails[phase].ringColor} flex flex-col items-center justify-center p-6 shadow-inner transition-all duration-1000 ${phaseDetails[phase].scale} bg-gradient-to-b from-slate-50 to-teal-50/50 dark:from-stone-900 dark:to-stone-800/80`}
          >
            <span className="text-4xl sm:text-5xl font-black text-slate-800 dark:text-white mb-1 tabular-nums">
              {secondsLeft}
            </span>
            <span className="text-sm font-semibold text-teal-700 dark:text-teal-300">
              {phaseDetails[phase].title}
            </span>
          </div>
        </div>

        {/* Instruction Note */}
        <div className="min-h-12 flex items-center justify-center mb-6 px-4">
          <p className="text-sm font-medium text-slate-600 dark:text-stone-300 transition-opacity duration-300">
            {phaseDetails[phase].desc}
          </p>
        </div>

        {/* Footer info & affirmation */}
        <div className="pt-4 border-t border-slate-100 dark:border-stone-800 flex items-center justify-between text-xs text-slate-500 dark:text-stone-400">
          <div className="flex items-center gap-1.5 text-teal-600 dark:text-teal-400 font-medium">
            <CheckCircle2 className="w-4 h-4" />
            <span>الدورات المكتملة: {cyclesCompleted}</span>
          </div>

          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-medium text-xs transition shadow-sm"
          >
            أشعر بالهدوء الآن (تم)
          </button>
        </div>
      </div>
    </div>
  );
};
