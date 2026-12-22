import React, { useState, useEffect, useMemo } from 'react';
import {
  Trophy,
  Star,
  Sparkles,
  CheckCircle2,
  Lock,
  BookOpen,
  Timer,
  Users,
  Mic,
  Calendar,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { soundEngine } from '../utils/audio';
import { getActivityStats, syncActivityFromCloud, ActivityStats } from '../utils/activityTracker';
import { loadUserAppData, saveUserAppData } from '../services/firestoreService';

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  category: 'study' | 'focus' | 'ai' | 'community';
  xp: number;
  unlocked: boolean;
  unlockedAt?: string;
  progressPercent: number;
  progressLabel: string;
}

const BADGE_ICONS: Record<string, any> = {
  'ach-1': Star,
  'ach-2': Timer,
  'ach-3': Sparkles,
  'ach-4': Mic,
  'ach-5': Users,
  'ach-6': Calendar,
  'ach-7': BookOpen,
  'ach-8': Trophy,
};

function readInitialSnapshot(stats: ActivityStats): ActivityStats {
  let pomo = stats.pomoCompleted;
  let notes = stats.notesCount;
  let units = stats.completedUnits;
  let groups = stats.groupsJoined;
  try {
    const savedPomo = parseInt(localStorage.getItem('taleb_pomo_count') || '0', 10) || 0;
    pomo = Math.max(pomo, savedPomo);
    const savedNotes = JSON.parse(localStorage.getItem('taleb_personal_notes') || '[]');
    if (Array.isArray(savedNotes)) notes = Math.max(notes, savedNotes.length);
    const savedUnits = JSON.parse(localStorage.getItem('taleb_completed_units') || '[]');
    if (Array.isArray(savedUnits)) units = Math.max(units, savedUnits.length);
    const savedGroups = JSON.parse(localStorage.getItem('taleb_study_groups') || '[]');
    if (Array.isArray(savedGroups)) groups = Math.max(groups, savedGroups.length);
  } catch {}
  return { ...stats, pomoCompleted: pomo, notesCount: notes, completedUnits: units, groupsJoined: groups };
}

function computeBadges(
  rawStats: ActivityStats,
  unlockedDates: Record<string, string>
): AchievementBadge[] {
  const s = readInitialSnapshot(rawStats);
  const days = Math.max(1, s.activeDays?.length || 1);

  const mk = (
    id: string,
    title: string,
    description: string,
    category: AchievementBadge['category'],
    xp: number,
    current: number,
    target: number,
    unitLabel: string
  ): AchievementBadge => {
    const clamped = Math.min(target, Math.max(0, current));
    const unlocked = current >= target;
    return {
      id,
      title,
      description,
      category,
      xp,
      unlocked,
      unlockedAt: unlocked ? unlockedDates[id] || new Date().toLocaleDateString('ar-DZ') : undefined,
      progressPercent: Math.round((clamped / target) * 100),
      progressLabel: `${clamped} / ${target} ${unitLabel}`,
    };
  };

  return [
    mk(
      'ach-1',
      'الإنطلاقة الذهبية 🌟',
      'الالتزام بفتح المنصة والدراسة في يومين مختلفين على الأقل.',
      'study',
      50,
      days,
      2,
      'يوم'
    ),
    mk(
      'ach-2',
      'فارس البومودورو ⏱️',
      'إتمام 5 جلسات تركيز (25 أو 50 دقيقة) فعلياً باستخدام المؤقت.',
      'focus',
      150,
      s.pomoCompleted,
      5,
      'جلسات'
    ),
    mk(
      'ach-3',
      'صائد التمارين المستعصية 🎯',
      'طرح 5 أسئلة أو حل 5 مسائل مع الرفيق الذكي.',
      'ai',
      200,
      s.aiQuestions,
      5,
      'أسئلة'
    ),
    mk(
      'ach-4',
      'الحوار الصوتي المباشر 🎙️',
      'تشغيل جلسة شرح أو حوار صوتي واحد مع المعلم الذكي.',
      'ai',
      100,
      s.voiceSessions,
      1,
      'جلسة'
    ),
    mk(
      'ach-5',
      'كتيبة النخبة 👥',
      'إنشاء أو الانضمام إلى فوج دراسي حقيقي مع زملائك.',
      'community',
      120,
      s.groupsJoined,
      1,
      'فوج'
    ),
    mk(
      'ach-6',
      'مُهندس استعمال الزمن 📅',
      'إعداد جدول مراجعة منزلي واحد على الأقل داخل التطبيق.',
      'study',
      180,
      s.schedulesCreated,
      1,
      'جدول'
    ),
    mk(
      'ach-7',
      'خبير المنهاج الوزاري 📚',
      'إتمام 5 وحدات دراسية فعلياً وتدوينها في متتبع المنهاج.',
      'study',
      250,
      s.completedUnits,
      5,
      'وحدات'
    ),
    mk(
      'ach-8',
      'أسطورة الامتياز 🏆',
      'محاكاة معدل 18/20 أو أكثر في حاسبة المعدل وتدوين 3 ملاحظات شخصية.',
      'study',
      500,
      (s.maxSimulatedAvg >= 18 ? 1 : 0) + (s.notesCount >= 3 ? 1 : 0),
      2,
      'شروط'
    ),
  ];
}

export const AchievementsTracker: React.FC = React.memo(() => {
  const [stats, setStats] = useState<ActivityStats>(() => getActivityStats());
  const [unlockedDates, setUnlockedDates] = useState<Record<string, string>>(() => {
    try {
      const saved = localStorage.getItem('taleb_achievements_dates');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    syncActivityFromCloud().then((merged) => setStats(merged)).catch(() => {});
    loadUserAppData<Record<string, string>>('achievements').then((remote) => {
      if (remote && typeof remote === 'object') {
        setUnlockedDates((prev) => {
          const merged = { ...prev, ...remote };
          try {
            localStorage.setItem('taleb_achievements_dates', JSON.stringify(merged));
          } catch {}
          return merged;
        });
      }
    }).catch(() => {});

    const onUpdate = (e: Event) => {
      const detail = (e as CustomEvent<ActivityStats>).detail;
      if (detail) setStats(detail);
      else setStats(getActivityStats());
    };
    window.addEventListener('taleb_activity_updated', onUpdate);
    return () => window.removeEventListener('taleb_activity_updated', onUpdate);
  }, []);

  const achievements = useMemo(
    () => computeBadges(stats, unlockedDates),
    [stats, unlockedDates]
  );

  // Persist newly unlocked dates only (never fake pre-unlocked badges)
  useEffect(() => {
    let changed = false;
    const nextDates = { ...unlockedDates };
    const today = new Date().toLocaleDateString('ar-DZ');
    for (const badge of achievements) {
      if (badge.unlocked && !nextDates[badge.id]) {
        nextDates[badge.id] = today;
        changed = true;
      }
    }
    if (changed) {
      setUnlockedDates(nextDates);
      try {
        localStorage.setItem('taleb_achievements_dates', JSON.stringify(nextDates));
      } catch {}
      saveUserAppData('achievements', nextDates).catch(() => {});
    }
  }, [achievements, unlockedDates]);

  const totalXP = useMemo(() => {
    return achievements.filter((a) => a.unlocked).reduce((sum, a) => sum + a.xp, 0);
  }, [achievements]);

  const unlockedCount = useMemo(
    () => achievements.filter((a) => a.unlocked).length,
    [achievements]
  );

  const currentLevel = useMemo(() => {
    let title = 'باحث عن الامتياز 🥉';
    let level = 1;
    let levelStart = 0;
    let nextXp = 300;

    if (totalXP >= 1000) {
      title = 'أسطورة البكالوريا 🏆';
      level = 4;
      levelStart = 1000;
      nextXp = 1550;
    } else if (totalXP >= 600) {
      title = 'طالب متفوق ومتميز 🥇';
      level = 3;
      levelStart = 600;
      nextXp = 1000;
    } else if (totalXP >= 300) {
      title = 'طالب مثابر ومجتهد 🥈';
      level = 2;
      levelStart = 300;
      nextXp = 600;
    }

    const percent = Math.min(
      100,
      Math.max(0, Math.round(((totalXP - levelStart) / (nextXp - levelStart)) * 100))
    );

    return { title, level, levelStart, nextXp, percent };
  }, [totalXP]);

  const handleCelebrateBadge = (badge: AchievementBadge) => {
    if (badge.unlocked) {
      soundEngine.playSuccessPing();
      confetti({
        particleCount: 40,
        spread: 60,
        origin: { y: 0.7 },
      });
    }
  };

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {/* Top Banner: Student Level & Total XP */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-amber-900 via-slate-900 to-teal-950 border border-amber-500/30 text-white p-6 sm:p-8 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-2 max-w-xl">
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-amber-400" />
                لوحة الأوسمة الحقيقية ({unlockedCount} / {achievements.length}) 🎖️
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black">
              رتبتك الحالية: {currentLevel.title}
            </h2>
            <p className="text-xs sm:text-sm text-amber-100/80 leading-relaxed">
              تُحسب جميع الأوسمة ونقاط الخبرة (<bdi>XP</bdi>) من نشاطك الفعلي فقط وتُحفظ سحابياً في حسابك — بلا أي أرقام وهمية!
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 text-center min-w-[140px] flex flex-col justify-center shrink-0">
            <span className="text-[10px] text-amber-300 font-bold block">إجمالي نقاط الخبرة</span>
            <div className="flex items-baseline justify-center gap-1 mt-1" dir="ltr">
              <span className="text-2xl sm:text-3xl font-mono font-black text-amber-400">
                {totalXP}
              </span>
              <span className="text-xs text-slate-300 font-bold">XP</span>
            </div>
            <span className="text-[10px] text-teal-300 mt-1 font-semibold">المستوى {currentLevel.level}</span>
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-white/10 space-y-2">
          <div className="flex items-center justify-between text-xs text-amber-200/90 font-bold">
            <span>التقدم نحو الرتبة القادمة:</span>
            <span dir="ltr">{totalXP} / {currentLevel.nextXp} XP ({currentLevel.percent}%)</span>
          </div>
          <div className="w-full h-3 rounded-full bg-slate-800/80 overflow-hidden border border-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 via-teal-400 to-emerald-400 transition-all duration-1000 shadow-md"
              style={{ width: `${currentLevel.percent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Badges Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {achievements.map((badge) => {
          const Icon = BADGE_ICONS[badge.id] || Star;
          return (
            <div
              key={badge.id}
              onClick={() => handleCelebrateBadge(badge)}
              className={`p-5 rounded-3xl border transition-all cursor-pointer relative overflow-hidden group ${
                badge.unlocked
                  ? 'bg-white dark:bg-stone-900 border-amber-500/40 shadow-sm hover:shadow-md hover:border-amber-500'
                  : 'bg-slate-50/70 dark:bg-stone-900/40 border-slate-200 dark:border-stone-800 opacity-80'
              }`}
            >
              {badge.unlocked && (
                <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />
              )}

              <div className="flex items-start justify-between mb-3">
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-md transition-transform group-hover:scale-105 ${
                    badge.unlocked
                      ? 'bg-gradient-to-tr from-amber-500 to-amber-400 text-slate-950 shadow-amber-500/20'
                      : 'bg-slate-200 dark:bg-stone-800 text-slate-400 dark:text-stone-600'
                  }`}
                >
                  <Icon className="w-6 h-6" />
                </div>

                <div className="flex items-center gap-1.5">
                  <span dir="ltr" className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800">
                    +{badge.xp} XP
                  </span>

                  {badge.unlocked ? (
                    <span className="p-1 rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400" title="مفتوح">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    </span>
                  ) : (
                    <span className="p-1 rounded-full bg-slate-100 text-slate-400 dark:bg-stone-800" title="مغلق">
                      <Lock className="w-3.5 h-3.5" />
                    </span>
                  )}
                </div>
              </div>

              <h3 className="font-extrabold text-sm sm:text-base text-slate-800 dark:text-white leading-snug">
                {badge.title}
              </h3>

              <p className="text-xs text-slate-500 dark:text-stone-400 leading-relaxed mt-1.5">
                {badge.description}
              </p>

              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-stone-800/80 flex items-center justify-between text-[11px]">
                {badge.unlocked ? (
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    تم الإنجاز ({badge.unlockedAt})
                  </span>
                ) : (
                  <div className="w-full space-y-1">
                    <div className="flex items-center justify-between text-[10px] text-slate-500 font-bold">
                      <span>{badge.progressLabel}</span>
                      <span>{badge.progressPercent}%</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-stone-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-teal-500 transition-all"
                        style={{ width: `${badge.progressPercent}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
});

AchievementsTracker.displayName = 'AchievementsTracker';
