import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Heart,
  GraduationCap,
  Code2,
  BookOpen,
  CheckCircle2,
  ArrowLeft,
  Shield,
  Play,
} from 'lucide-react';
import { appLogo } from '../assets/images';

interface DedicationCardProps {
  variant?: 'modal' | 'page';
  onEnterApp?: () => void;
  onOpenDedicationTab?: () => void;
  onReplayIntro?: () => void;
  onOpenGuide?: () => void;
  unlockCountdownSec?: number;
  unlockProgressPct?: number;
}

export const DedicationCard: React.FC<DedicationCardProps> = ({
  variant = 'page',
  onEnterApp,
  onOpenDedicationTab,
  onReplayIntro,
  onOpenGuide,
  unlockCountdownSec = 0,
  unlockProgressPct = 100,
}) => {
  const [aminClicked, setAminClicked] = useState(false);
  const isModal = variant === 'modal';
  const isUnlocked = !isModal || unlockCountdownSec <= 0;

  const formatRemainingArabic = (sec: number) => {
    if (sec === 1) return 'ثانية واحدة';
    if (sec === 2) return 'ثانيتين';
    return `${sec} ثوانٍ`;
  };

  return (
    <div
      className={`relative overflow-hidden rounded-3xl border border-amber-500/30 bg-gradient-to-br from-stone-950 via-stone-900 to-emerald-950/95 text-stone-100 shadow-2xl ${
        isModal
          ? 'flex flex-col max-h-[90vh] w-full'
          : 'p-6 sm:p-10 max-w-4xl mx-auto my-2'
      }`}
    >
      {/* Ambient radial lighting */}
      <div
        className="pointer-events-none absolute -top-24 -left-24 w-64 h-64 rounded-full bg-emerald-500/10 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-24 -right-24 w-64 h-64 rounded-full bg-amber-500/10 blur-3xl"
        aria-hidden="true"
      />

      <div
        className={`relative z-10 space-y-5 sm:space-y-6 ${
          isModal ? 'flex-1 overflow-y-auto p-5 sm:p-8' : ''
        }`}
      >
        {/* Top Emblem & Bismillah / App Identity */}
        <div className="text-center space-y-2.5">
          <p className="text-amber-300/95 text-xs sm:text-sm font-bold tracking-wide">
            بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
          </p>

          <div className="flex flex-col items-center gap-3 pt-1">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border-2 border-amber-400/50 shadow-lg shadow-amber-500/15 bg-emerald-950 flex items-center justify-center">
              <img
                src={appLogo || '/logo.jpg'}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = '/logo.jpg';
                }}
                alt="شعار طالب متفوق"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="space-y-1">
              <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight text-balance">
                منصّة <span className="text-emerald-400">طالب متفوّق</span>
              </h2>
              <p className="text-xs sm:text-sm text-stone-400 font-medium">
                رسالة المطور · الهدف · الدعاء · والإهداء الخاص
              </p>
            </div>
          </div>
        </div>

        {/* Stylized Developer Name Plaque */}
        <div className="rounded-2xl p-4 sm:p-5 bg-stone-900/90 border border-amber-400/35 shadow-inner text-center space-y-2 relative">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300/90">
            <Code2 className="w-3.5 h-3.5 text-amber-400" />
            <span>تطوير وتصميم المبرمج</span>
          </div>

          <div className="py-1 flex items-center justify-center">
            <p
              dir="ltr"
              className="text-center text-2xl sm:text-3xl font-black tracking-wide bg-gradient-to-r from-amber-200 via-yellow-300 to-emerald-300 bg-clip-text text-transparent font-serif italic select-all drop-shadow-sm"
            >
              <bdi>MOHAMED AMIN</bdi>
            </p>
          </div>

          <div className="flex items-center justify-center gap-2 text-xs text-stone-400">
            <span className="w-8 h-px bg-gradient-to-r from-transparent to-amber-400/50" />
            <span>صُمِّم بإتقان وبمحبة صادقة لطلبة الجزائر</span>
            <span className="w-8 h-px bg-gradient-to-l from-transparent to-amber-400/50" />
          </div>
        </div>

        {/* Cards Grid: Goal + Prayer + Special Dedication */}
        <div className="grid grid-cols-1 gap-4 text-right">
          {/* 1. Goal of the App */}
          <div className="rounded-2xl p-4 sm:p-5 bg-emerald-950/50 border border-emerald-500/30 space-y-2">
            <div className="flex items-center gap-2 text-emerald-300 font-black text-sm sm:text-base">
              <GraduationCap className="w-5 h-5 text-emerald-400 shrink-0" />
              <h3>الهدف من هذا التطبيق</h3>
            </div>
            <p className="text-sm sm:text-base leading-relaxed text-stone-100 font-bold">
              هدفنا أن ننجح كلنا معاً، ونشدّ أزر بعضنا البعض في العلم والاجتهاد، ونرتقي جميعاً في مراتب العُلا علماً وعملاً وأخلاقاً؛ فلا يضيع جهد مجتهد ولا يُترك طالب وحده في طريقه نحو التفوق.
            </p>
          </div>

          {/* 2. Prayer (الدعاء) */}
          <div className="rounded-2xl p-4 sm:p-5 bg-amber-950/35 border border-amber-500/30 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 text-amber-300 font-black text-sm sm:text-base">
                <BookOpen className="w-5 h-5 text-amber-400 shrink-0" />
                <h3>دعاءٌ خالص من القلب</h3>
              </div>

              <button
                type="button"
                onClick={() => setAminClicked(true)}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-black transition cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                  aminClicked
                    ? 'bg-emerald-500 text-stone-950 shadow-md shadow-emerald-500/20'
                    : 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-400/40'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{aminClicked ? 'آمين يا رب العالمين 🤲' : 'قل آمين 🤲'}</span>
              </button>
            </div>

            <p className="text-sm sm:text-base leading-loose text-amber-50/95 font-medium">
              «اللهم يا مُقلّب القلوب ثبّت قلبي على دينك، اللهم ارزقني الثبات في صلاتي والمحافظة عليها في أوقاتها بخشوعٍ وطمأنينة، وبارك لي في وقتي وجهدي، وارزقني وإخوتي الطلبة التوفيق والنجاح والتفوّق في امتحان الدنيا وفي امتحان الآخرة، واجعل هذا العمل خالصاً لوجهك الكريم.»
            </p>
          </div>

          {/* 3. Heartfelt Dedication (الإهداء) */}
          <div className="rounded-2xl p-4 sm:p-5 bg-rose-950/30 border border-rose-400/30 space-y-2">
            <div className="flex items-center gap-2 text-rose-300 font-black text-sm sm:text-base">
              <Heart className="w-5 h-5 text-rose-400 fill-rose-400/30 shrink-0" />
              <h3>إهداء خاص إلى أشخاص أطمئن لهم</h3>
            </div>
            <p className="text-sm sm:text-base leading-loose text-stone-100 font-medium">
              هذا التطبيق مُهدى بكل محبة ووفاء إلى أشخاصٍ أطمئنّ لهم وتسكن النفس لوجودهم وطيبة قلوبهم؛ أتمنّى من الله عزّ وجلّ أن يحفظهم لي بحفظه الذي لا يُرام، ويديم عليهم الصحة والعافية والسكينة، ويبارك لي فيهم ولا يُريني فيهم أي مكروه.
            </p>
            <div className="flex items-center gap-1.5 text-xs text-rose-200/85 pt-1">
              <Shield className="w-3.5 h-3.5 text-rose-400 shrink-0" />
              <span>اللهم احفظهم بحفظك وأسعد قلوبهم في الدارين.</span>
            </div>
          </div>
        </div>

        {/* Inline Page Footer Actions */}
        {!isModal && (
          <div className="flex flex-col items-center justify-center gap-3 pt-4 border-t border-stone-800 text-xs text-stone-400 text-center">
            <span className="text-center">
              طُوّر بإخلاص بواسطة <strong className="text-amber-300" dir="ltr"><bdi>MOHAMED AMIN</bdi></strong>
            </span>
            <div className="flex items-center justify-center gap-2.5 flex-wrap">
              {onOpenGuide && (
                <button
                  type="button"
                  onClick={onOpenGuide}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-100 border border-stone-600/80 font-bold transition cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
                  <span>دليل استخدام المنصّة</span>
                </button>
              )}
              {onReplayIntro && (
                <button
                  type="button"
                  onClick={onReplayIntro}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 border border-amber-400/35 font-bold transition cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>إعادة عرض المقدمة</span>
                </button>
              )}
              {onEnterApp && (
                <button
                  type="button"
                  onClick={onEnterApp}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold transition cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <span>العودة إلى المرشد الذكي</span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Fixed Thumb-Zone Bottom Bar inside Modal: 10s Countdown -> Prominent Enter Button */}
      {isModal && onEnterApp && (
        <div className="relative z-20 shrink-0 px-5 py-4 sm:px-8 border-t border-stone-800/90 bg-stone-950/95 backdrop-blur-md">
          {!isUnlocked ? (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs sm:text-sm font-bold text-amber-200/90">
                <span>سيظهر زر الانتقال إلى الواجهة والشات بعد {formatRemainingArabic(unlockCountdownSec)}</span>
                <span className="tabular-nums text-emerald-300">{unlockCountdownSec}s</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-stone-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 via-emerald-400 to-teal-400 transition-[width] duration-150 ease-linear"
                  style={{ width: `${Math.min(100, Math.max(0, unlockProgressPct))}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 animate-cinematic-rise">
              <button
                type="button"
                onClick={onEnterApp}
                className="w-full sm:flex-1 min-h-[48px] px-6 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-stone-950 font-black text-sm sm:text-base shadow-lg shadow-emerald-500/25 transition cursor-pointer flex items-center justify-center gap-2 active:scale-[0.98] whitespace-nowrap"
              >
                <span>الانتقال إلى الواجهة والشات الذكي</span>
                <ArrowLeft className="w-4 h-4 shrink-0" />
              </button>
              {onOpenDedicationTab && (
                <button
                  type="button"
                  onClick={onOpenDedicationTab}
                  className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-2xl bg-stone-800/90 hover:bg-stone-700 text-stone-200 font-bold text-xs sm:text-sm border border-stone-700 transition cursor-pointer whitespace-nowrap shrink-0"
                >
                  عرض الصفحة كاملة
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

interface IntroStoryBeat {
  kicker: string;
  headline: string;
  subline: string;
}

const INTRO_BEATS: IntroStoryBeat[] = [
  {
    kicker: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
    headline: 'منصّة طالب متفوّق',
    subline: 'مساعدك الدراسي الشامل في الجزائر · من السنة الرابعة متوسط إلى البكالوريا',
  },
  {
    kicker: '4AM · 1AS · 2AS · 3AS',
    headline: 'منهاج منظّم ومراجعة ذكية',
    subline: 'ملخصات حسب الوحدات الرسمية · بنك أسئلة وبطاقات حفظ · جدول وتنبيهات ذكية',
  },
  {
    kicker: 'رسالةُ قلبٍ وإهداءٌ خاص',
    headline: 'معاً نرتقي في مراتب العُلا',
    subline: 'تطوير وتصميم المبرمج MOHAMED AMIN',
  },
];

interface CinematicIntroBackdropProps {
  isExiting: boolean;
  onAdvanceToDedication: () => void;
  onSkipAll?: () => void;
}

const CinematicIntroBackdrop: React.FC<CinematicIntroBackdropProps> = ({
  isExiting,
  onAdvanceToDedication,
  onSkipAll,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onAdvanceRef = useRef(onAdvanceToDedication);
  const [beatIndex, setBeatIndex] = useState(0);
  const [progressPct, setProgressPct] = useState(0);

  useEffect(() => {
    onAdvanceRef.current = onAdvanceToDedication;
  }, [onAdvanceToDedication]);

  // Orchestrate 5.2s multi-chapter cinematic reveal -> smooth transition into Developer Page
  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const totalDuration = prefersReducedMotion ? 2200 : 5200;
    const startedAt = performance.now();
    let rafId = 0;
    let completed = false;

    const tick = (now: number) => {
      const elapsed = now - startedAt;
      const pct = Math.min(100, (elapsed / totalDuration) * 100);
      setProgressPct(pct);

      if (elapsed < totalDuration * 0.34) {
        setBeatIndex(0);
      } else if (elapsed < totalDuration * 0.68) {
        setBeatIndex(1);
      } else {
        setBeatIndex(2);
      }

      if (elapsed >= totalDuration && !completed) {
        completed = true;
        onAdvanceRef.current();
        return;
      }

      if (!completed) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // 60fps Luminous Constellation & Emerald-Gold Particle Field
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const particleCount = width < 640 ? 34 : 58;
    const particles = Array.from({ length: particleCount }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.32,
      vy: -(0.18 + Math.random() * 0.45),
      radius: 1.1 + Math.random() * 2.1,
      isGold: i % 3 === 0,
      alpha: 0.25 + Math.random() * 0.55,
      twinkleSpeed: 0.015 + Math.random() * 0.025,
      phase: Math.random() * Math.PI * 2,
    }));

    let animId = 0;

    const renderFrame = (time: number) => {
      ctx.clearRect(0, 0, width, height);

      // Deep radial cosmic emerald-gold ambient field
      const cx = width * 0.5;
      const cy = height * 0.44;
      const bgGrad = ctx.createRadialGradient(
        cx,
        cy,
        10,
        cx,
        cy,
        Math.max(width, height) * 0.72
      );
      bgGrad.addColorStop(0, 'rgba(16, 185, 129, 0.16)');
      bgGrad.addColorStop(0.42, 'rgba(245, 158, 11, 0.06)');
      bgGrad.addColorStop(1, 'rgba(3, 10, 8, 0)');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Update & draw constellation links
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!prefersReducedMotion) {
          p.x += p.vx;
          p.y += p.vy;
          p.phase += p.twinkleSpeed;
          if (p.y < -20) {
            p.y = height + 20;
            p.x = Math.random() * width;
          }
          if (p.x < -20) p.x = width + 20;
          if (p.x > width + 20) p.x = -20;
        }

        // Subtle geometric lines to nearby stars
        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const dx = p.x - q.x;
          const dy = p.y - q.y;
          const distSq = dx * dx + dy * dy;
          const maxDist = 115;
          if (distSq < maxDist * maxDist) {
            const lineAlpha = (1 - Math.sqrt(distSq) / maxDist) * 0.14;
            ctx.strokeStyle =
              p.isGold || q.isGold
                ? `rgba(251, 191, 36, ${lineAlpha})`
                : `rgba(52, 211, 153, ${lineAlpha})`;
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
          }
        }

        const twinkle = 0.65 + 0.35 * Math.sin(p.phase + time * 0.001);
        const a = Math.min(0.95, p.alpha * twinkle);
        ctx.fillStyle = p.isGold
          ? `rgba(253, 224, 71, ${a})`
          : `rgba(110, 231, 183, ${a})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReducedMotion) {
        animId = requestAnimationFrame(renderFrame);
      }
    };

    animId = requestAnimationFrame(renderFrame);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const currentBeat = INTRO_BEATS[beatIndex] || INTRO_BEATS[0];

  return (
    <div
      className={`fixed inset-0 z-[120] flex flex-col items-center justify-between px-5 py-8 sm:py-12 bg-[#040c0a] text-stone-100 overflow-hidden select-none ${
        isExiting ? 'animate-intro-bloom-exit pointer-events-none' : ''
      }`}
      role="region"
      aria-label="المقدمة التعريفية لمنصة طالب متفوق"
    >
      {/* 60fps Luminous Canvas */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 w-full h-full"
        aria-hidden="true"
      />

      {/* Top Subtle Brand Wordmark */}
      <div className="relative z-10 text-center">
        <p className="text-xs font-bold text-emerald-300/80 tracking-wide">
          طالب متفوّق · التعليم المتوسط والثانوي في الجزائر
        </p>
      </div>

      {/* Central Focal Emblem & Poetic Reveal */}
      <div className="relative z-10 flex flex-col items-center text-center max-w-xl w-full space-y-8 my-auto">
        {/* Dual Rotating Geometric Star Halo + App Emblem */}
        <div className="relative w-36 h-36 sm:w-44 sm:h-44 flex items-center justify-center">
          <div
            className="pointer-events-none absolute inset-0 rounded-full bg-gradient-to-tr from-emerald-500/20 via-amber-400/15 to-teal-400/20 blur-2xl"
            aria-hidden="true"
          />

          {/* Outer Orbital SVG Ring */}
          <svg
            viewBox="0 0 200 200"
            className="pointer-events-none absolute inset-0 w-full h-full animate-cinematic-orbit"
            aria-hidden="true"
          >
            <circle
              cx="100"
              cy="100"
              r="94"
              fill="none"
              stroke="rgba(251, 191, 36, 0.35)"
              strokeWidth="1.2"
              strokeDasharray="10 8 2 8"
            />
            <polygon
              points="100,10 124,36 164,36 164,76 190,100 164,124 164,164 124,164 100,190 76,164 36,164 36,124 10,100 36,76 36,36 76,36"
              fill="none"
              stroke="rgba(52, 211, 153, 0.22)"
              strokeWidth="0.9"
            />
          </svg>

          {/* Inner Counter-Rotating Halo */}
          <svg
            viewBox="0 0 200 200"
            className="pointer-events-none absolute inset-3 w-[calc(100%-1.5rem)] h-[calc(100%-1.5rem)] animate-cinematic-orbit-reverse"
            aria-hidden="true"
          >
            <circle
              cx="100"
              cy="100"
              r="90"
              fill="none"
              stroke="rgba(16, 185, 129, 0.55)"
              strokeWidth="1.5"
              strokeDasharray="60 28 18 28"
            />
          </svg>

          {/* Glowing App Crest */}
          <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-3xl overflow-hidden border-2 border-amber-300/70 shadow-2xl shadow-emerald-500/30 bg-emerald-950 flex items-center justify-center">
            <img
              src={appLogo || '/logo.jpg'}
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = '/logo.jpg';
              }}
              alt="شعار طالب متفوق"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* Animated Narrative Copy (Keyed by beatIndex so each beat rises smoothly) */}
        <div
          key={beatIndex}
          className="space-y-3 min-h-[126px] flex flex-col items-center justify-center animate-cinematic-rise px-2"
        >
          <p className="text-xs sm:text-sm font-bold text-amber-300 tracking-wide">
            {currentBeat.kicker}
          </p>
          <h1 className="text-3xl sm:text-5xl font-black text-white leading-tight text-balance">
            {currentBeat.headline}
          </h1>
          <p className="text-sm sm:text-base text-stone-300 font-medium max-w-md leading-relaxed">
            {currentBeat.subline}
          </p>
        </div>
      </div>

      {/* Bottom Progress Track & Tactile Continue Button */}
      <div className="relative z-10 w-full max-w-sm flex flex-col items-center gap-4">
        {/* Clean Progress Track */}
        <div className="w-full space-y-2">
          <div className="w-full h-1.5 rounded-full bg-stone-800/90 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-teal-300 to-amber-300 transition-[width] duration-100 ease-linear"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-stone-400 font-medium">
            <span>الانتقال التلقائي إلى صفحة المطور</span>
            <span className="tabular-nums">{Math.min(100, Math.round(progressPct))}%</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={onAdvanceToDedication}
            className="min-h-[44px] px-5 py-2.5 rounded-2xl bg-stone-900/90 hover:bg-stone-800 text-amber-200 border border-amber-400/35 text-xs sm:text-sm font-bold transition cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0 active:scale-95"
          >
            <span>الانتقال إلى صفحة المطور</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
          {onSkipAll && (
            <button
              type="button"
              onClick={onSkipAll}
              className="min-h-[44px] px-4 py-2.5 rounded-2xl bg-emerald-600/90 hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold transition cursor-pointer whitespace-nowrap shrink-0 active:scale-95"
            >
              الدخول المباشر
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

interface WelcomeDedicationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenFullPage?: () => void;
  initialStage?: 'intro' | 'dedication';
}

const DEDICATION_DISPLAY_DURATION_MS = 10000;
const DEDICATION_SEEN_EVER_KEY = 'taleb_dedication_seen_ever';

const hasSeenDedicationEver = (): boolean => {
  try {
    return localStorage.getItem(DEDICATION_SEEN_EVER_KEY) === 'true';
  } catch {
    return false;
  }
};

export const WelcomeDedicationModal: React.FC<WelcomeDedicationModalProps> = ({
  isOpen,
  onClose,
  onOpenFullPage,
  initialStage = 'intro',
}) => {
  const [stage, setStage] = useState<'intro' | 'transitioning' | 'dedication'>(initialStage);
  const [unlockCountdownSec, setUnlockCountdownSec] = useState(() =>
    hasSeenDedicationEver() ? 0 : 10
  );
  const [unlockProgressPct, setUnlockProgressPct] = useState(() =>
    hasSeenDedicationEver() ? 100 : 0
  );
  const transitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const advancedRef = useRef<boolean>(false);

  // Lock background page scroll while intro/dedication overlay is open
  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      advancedRef.current = false;
      setStage(initialStage);
      const alreadySeen = hasSeenDedicationEver();
      setUnlockCountdownSec(alreadySeen ? 0 : 10);
      setUnlockProgressPct(alreadySeen ? 100 : 0);
    }
    return () => {
      if (transitionTimerRef.current) {
        clearTimeout(transitionTimerRef.current);
        transitionTimerRef.current = null;
      }
    };
  }, [isOpen, initialStage]);

  // Keep Developer Dedication Page open for 10s on first ever view; unlock immediately for returning users
  useEffect(() => {
    if (!isOpen || stage !== 'dedication') return;

    if (hasSeenDedicationEver()) {
      setUnlockCountdownSec(0);
      setUnlockProgressPct(100);
      return;
    }

    const startedAt = Date.now();
    setUnlockCountdownSec(10);
    setUnlockProgressPct(0);

    const intervalId = setInterval(() => {
      const elapsed = Date.now() - startedAt;
      const remainingMs = Math.max(0, DEDICATION_DISPLAY_DURATION_MS - elapsed);
      const nextSec = Math.ceil(remainingMs / 1000);
      const nextPct = Math.min(100, (elapsed / DEDICATION_DISPLAY_DURATION_MS) * 100);

      setUnlockCountdownSec(nextSec);
      setUnlockProgressPct(nextPct);

      if (remainingMs <= 0) {
        clearInterval(intervalId);
      }
    }, 100);

    return () => clearInterval(intervalId);
  }, [isOpen, stage]);

  const handleAdvanceToDedication = useCallback(() => {
    if (advancedRef.current) return;
    advancedRef.current = true;
    setStage('transitioning');
    if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current);
    transitionTimerRef.current = setTimeout(() => {
      setStage('dedication');
      transitionTimerRef.current = null;
    }, 620);
  }, []);

  const handleCloseAndRecord = useCallback(() => {
    try {
      localStorage.setItem(DEDICATION_SEEN_EVER_KEY, 'true');
    } catch {}
    onClose();
  }, [onClose]);

  if (!isOpen) return null;

  return (
    <>
      {(stage === 'intro' || stage === 'transitioning') && (
        <CinematicIntroBackdrop
          isExiting={stage === 'transitioning'}
          onAdvanceToDedication={handleAdvanceToDedication}
          onSkipAll={hasSeenDedicationEver() ? handleCloseAndRecord : undefined}
        />
      )}

      {(stage === 'dedication' || stage === 'transitioning') && (
        <div
          className={`fixed inset-0 z-[110] flex items-center justify-center p-3 sm:p-6 bg-stone-950/90 backdrop-blur-md transition-opacity duration-500 ${
            stage === 'dedication' ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
          role="dialog"
          aria-modal="true"
          aria-label="صفحة المطور والإهداء والدعاء"
        >
          <div
            className={`w-full max-w-2xl rounded-3xl ${
              stage === 'dedication' ? 'animate-dedication-enter' : ''
            }`}
          >
            <DedicationCard
              variant="modal"
              unlockCountdownSec={unlockCountdownSec}
              unlockProgressPct={unlockProgressPct}
              onEnterApp={handleCloseAndRecord}
              onOpenDedicationTab={() => {
                handleCloseAndRecord();
                onOpenFullPage?.();
              }}
            />
          </div>
        </div>
      )}
    </>
  );
};
