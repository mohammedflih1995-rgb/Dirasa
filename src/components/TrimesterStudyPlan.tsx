import React, { useState, useEffect } from 'react';
import {
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  Sparkles,
  Bot,
  Timer,
  BookOpen,
  Filter,
  CheckCircle,
  HelpCircle,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Award,
  Layers,
  GraduationCap,
  Flame,
  FileText,
  Brain,
  Target,
  Compass,
  TrendingUp,
  Atom,
  Briefcase,
  Building2,
  Calculator,
  Cog,
  Cpu,
  Dna,
  FlaskConical,
  Globe,
  Globe2,
  Languages,
  Scale,
  Wrench,
  Zap,
  RotateCcw,
} from 'lucide-react';

const SUBJECT_ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Atom,
  BookOpen,
  Brain,
  Briefcase,
  Building2,
  Calculator,
  Cog,
  Compass,
  Cpu,
  Dna,
  FlaskConical,
  Globe,
  Globe2,
  GraduationCap,
  Languages,
  Scale,
  TrendingUp,
  Wrench,
  Zap,
};

function renderSubjectIcon(iconName?: string) {
  if (!iconName) return <BookOpen className="w-5 h-5" />;
  const IconComp = SUBJECT_ICON_MAP[iconName];
  if (IconComp) return <IconComp className="w-5 h-5" />;
  // If it's a real emoji (non-ASCII short string), render it safely; otherwise default icon
  if (/^[\p{Emoji}\s]+$/u.test(iconName) && iconName.length <= 4) {
    return <span className="text-lg leading-none">{iconName}</span>;
  }
  return <BookOpen className="w-5 h-5" />;
}
import { StreamType, StreamCurriculum, AcademicYearType, TechEngineeringBranch } from '../types';
import { getCurriculumForStream, loadCurriculumForStream } from '../data/curriculumData';
import { getStreamInfoForYear } from '../data/streamsData';
import { soundEngine } from '../utils/audio';
import { spacedRepetitionService } from '../utils/spacedRepetitionService';
import { loadUserAppData, saveUserAppData } from '../services/firestoreService';

export interface TrimesterLessonItem {
  id: string;
  orderNumber: number;
  title: string;
  subjectName: string;
  subjectId: string;
  unitTitle: string;
  trimester: 1 | 2 | 3;
  keyConcepts: string[];
  isImportantInBac?: boolean;
}

interface TrimesterStudyPlanProps {
  currentStream: StreamType;
  currentAcademicYear?: AcademicYearType;
  techBranch?: TechEngineeringBranch;
  onAskAIAboutLesson: (lessonTitle: string, subjectName: string, unitTitle: string) => void;
  onStartPomodoroForLesson: (lessonTitle: string, subjectName: string) => void;
}

export const TrimesterStudyPlan: React.FC<TrimesterStudyPlanProps> = ({
  currentStream,
  currentAcademicYear = '3as_bac',
  techBranch = 'methods',
  onAskAIAboutLesson,
  onStartPomodoroForLesson,
}) => {
  const [selectedTrimester, setSelectedTrimester] = useState<1 | 2 | 3>(1);
  const [activePlanTab, setActivePlanTab] = useState<'trimester' | 'roadmap'>('trimester');
  const [roadmapSubjectFilter, setRoadmapSubjectFilter] = useState<string>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'mastered' | 'in_progress' | 'not_started'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [addedSpacedLessonId, setAddedSpacedLessonId] = useState<string | null>(null);

  const activeBranch = techBranch;

  // Lesson status stored in localStorage + Firestore: 'not_started' | 'in_progress' | 'mastered'
  const [lessonStatuses, setLessonStatuses] = useState<Record<string, 'not_started' | 'in_progress' | 'mastered'>>(() => {
    try {
      const saved = localStorage.getItem('taleb_ordered_lesson_statuses');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    loadUserAppData<{ completedUnitIds?: string[]; lessonStatuses?: Record<string, 'not_started' | 'in_progress' | 'mastered'> }>('progress')
      .then((remote) => {
        if (remote && remote.lessonStatuses && typeof remote.lessonStatuses === 'object') {
          setLessonStatuses((prev) => {
            const merged = { ...remote.lessonStatuses, ...prev };
            try {
              localStorage.setItem('taleb_ordered_lesson_statuses', JSON.stringify(merged));
            } catch {}
            return merged;
          });
        }
      })
      .catch(() => {});
  }, []);

  const handleUpdateStatus = (lessonId: string, newStatus: 'not_started' | 'in_progress' | 'mastered') => {
    const updated = { ...lessonStatuses, [lessonId]: newStatus };
    setLessonStatuses(updated);
    try {
      localStorage.setItem('taleb_ordered_lesson_statuses', JSON.stringify(updated));
    } catch {}
    loadUserAppData<{ completedUnitIds?: string[]; lessonStatuses?: Record<string, string> }>('progress')
      .then((existing) =>
        saveUserAppData('progress', {
          ...(existing || {}),
          lessonStatuses: updated,
        })
      )
      .catch(() => {});

    if (newStatus === 'mastered') {
      soundEngine.playSuccessPing();
    } else {
      soundEngine.playFocusStart();
    }
  };

  // Get stream data dynamically (lazy-loaded on demand for 2AS sci/math/tech)
  const [streamData, setStreamData] = useState<StreamCurriculum>(() =>
    getCurriculumForStream(currentStream, activeBranch, currentAcademicYear)
  );

  useEffect(() => {
    setSubjectFilter('all');
    setRoadmapSubjectFilter('all');
    setSearchQuery('');
  }, [currentStream, activeBranch, currentAcademicYear]);

  useEffect(() => {
    let active = true;
    setStreamData(getCurriculumForStream(currentStream, activeBranch, currentAcademicYear));

    if (currentAcademicYear === '2as' || currentAcademicYear === '3as_bac') {
      loadCurriculumForStream(currentStream, activeBranch, currentAcademicYear)
        .then((loaded) => {
          if (active) setStreamData(loaded);
        })
        .catch(() => {});
    }

    return () => {
      active = false;
    };
  }, [currentStream, activeBranch, currentAcademicYear]);

  const streamMeta = getStreamInfoForYear(currentStream, currentAcademicYear);

  // Helper to map units into trimesters based on Algerian official distribution
  const getTrimesterForUnit = (subjectId: string, unitNumber: number): 1 | 2 | 3 => {
    // Technical Math engineering subjects
    if (subjectId.startsWith('tech_') || subjectId === 'tech') {
      if (unitNumber <= 2) return 1;
      if (unitNumber <= 4) return 2;
      return 3;
    }
    // Sciences
    if (subjectId === 'science') {
      if (unitNumber <= 3) return 1;
      if (unitNumber <= 5) return 2;
      return 3;
    }
    // Physics
    if (subjectId === 'physics') {
      if (unitNumber === 1 || unitNumber === 3) return 1;
      if (unitNumber === 2 || unitNumber === 4 || unitNumber === 5) return 2;
      return 3;
    }
    // Math
    if (subjectId === 'math') {
      if (unitNumber <= 2) return 1;
      if (unitNumber <= 4) return 2;
      return 3;
    }
    // Philosophy & Humanities
    if (unitNumber <= 2) return 1;
    if (unitNumber <= 4) return 2;
    return 3;
  };

  const isBacYear = currentAcademicYear === '3as_bac';

  // Flatten all lessons into structured ordered items
  const allOrderedLessons: TrimesterLessonItem[] = [];
  let globalOrder = 1;

  streamData.subjects.forEach((subject) => {
    subject.units.forEach((unit) => {
      const trimester = getTrimesterForUnit(subject.id, unit.unitNumber);
      unit.lessons.forEach((lesson) => {
        allOrderedLessons.push({
          id: `${subject.id}-${unit.id}-${lesson.id}`,
          orderNumber: globalOrder++,
          title: lesson.title,
          subjectName: subject.name,
          subjectId: subject.id,
          unitTitle: unit.title,
          trimester,
          keyConcepts: lesson.keyConcepts,
          isImportantInBac: unit.isImportantInBac,
        });
      });
    });
  });

  // Filter lessons for currently selected trimester
  const trimesterLessons = allOrderedLessons.filter((item) => item.trimester === selectedTrimester);

  // Apply filters
  const filteredLessons = trimesterLessons.filter((item) => {
    if (subjectFilter !== 'all' && item.subjectId !== subjectFilter) return false;
    const currentStatus = lessonStatuses[item.id] || 'not_started';
    if (statusFilter !== 'all' && currentStatus !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = item.title.toLowerCase().includes(q);
      const matchSubject = item.subjectName.toLowerCase().includes(q);
      const matchConcepts = item.keyConcepts.some((c) => c.toLowerCase().includes(q));
      if (!matchTitle && !matchSubject && !matchConcepts) return false;
    }
    return true;
  });

  // Calculate statistics for the active trimester
  const totalInTrimester = trimesterLessons.length;
  const masteredInTrimester = trimesterLessons.filter(
    (l) => lessonStatuses[l.id] === 'mastered'
  ).length;
  const inProgressInTrimester = trimesterLessons.filter(
    (l) => lessonStatuses[l.id] === 'in_progress'
  ).length;
  const trimesterProgress = totalInTrimester > 0 ? Math.round((masteredInTrimester / totalInTrimester) * 100) : 0;

  // Trimester Metadata Details
  const trimesterDetails = {
    1: {
      title: 'الفصل الأول (الانطلاقة وبناء الأساس)',
      period: 'سبتمبر — ديسمبر',
      weightInBac: isBacYear ? '45% من نقاط ومواضيع البكالوريا' : 'الفصل الأول (الأساس وبناء المفاهيم)',
      themeColor: 'from-emerald-500 to-teal-600',
      textColor: 'text-emerald-700 dark:text-emerald-300',
      bgColor: 'bg-emerald-50 dark:bg-emerald-950/40',
      borderColor: 'border-emerald-200 dark:border-emerald-800',
      badge: 'الأساس الأهم 🏆',
      advice: isBacYear
        ? 'الفصل الأول هو أثقل فصول البكالوريا؛ من يتقن الدوال وتركيب البروتين والمتابعة الزمنية يضمن نصف نقطة البكالوريا في جيبه مبكراً.'
        : 'فصل البداية القوية وبناء القاعدة المعرفية والتأسيس المتين لكل مادة لتحصيل أعلى معدل فصلي.',
    },
    2: {
      title: 'الفصل الثاني (التعمق والوحدات الكبرى)',
      period: 'جانفي — مارس',
      weightInBac: isBacYear ? '40% من نقاط ومواضيع البكالوريا' : 'الفصل الثاني (المرحلة الحاسمة)',
      themeColor: 'from-blue-500 to-indigo-600',
      textColor: 'text-blue-700 dark:text-blue-300',
      bgColor: 'bg-blue-50 dark:bg-blue-950/40',
      borderColor: 'border-blue-200 dark:border-blue-800',
      badge: 'المرحلة الحاسمة ⚡',
      advice: isBacYear
        ? 'فصل الميكانيك والمناعة والمتتاليات؛ يحتاج ممارسة مكثفة لسلاسل التمارين الرسمية وتثبيت منهجية الاستدلال العلمي بدقة.'
        : 'مرحلة تعميق الفهم وحل أكبر قدر من التمارين والفروض والتحضير المركز لاختبارات الفصل الثاني.',
    },
    3: {
      title: 'الفصل الثالث (الختام والحصاد)',
      period: 'أفريل — ماي',
      weightInBac: isBacYear ? '15% من نقاط ومواضيع البكالوريا' : 'الفصل الثالث (الحصاد والتقويم النهائي)',
      themeColor: 'from-amber-500 to-rose-600',
      textColor: 'text-amber-700 dark:text-amber-300',
      bgColor: 'bg-amber-50 dark:bg-amber-950/40',
      borderColor: 'border-amber-200 dark:border-amber-800',
      badge: 'اللمسات الذهبية 🌟',
      advice: isBacYear
        ? 'وحدات ختامية مركزة مع الشروع في حل مواضيع البكالوريات التجريبية الوطنية الشاملة ومراجعة ملخصات الحفظ والمقالات الفلسفية.'
        : 'مراجعة ختامية شاملة لكل ما تم دراسته وتثبيت النقاط لضمان الانتقال بأعلى معدل ممكن.',
    },
  };

  const currentTrimesterInfo = trimesterDetails[selectedTrimester];

  const headerBadge = {
    '3as_bac': 'منهاج البكالوريا مرتب بالفصول الثلاثة 🇩🇿',
    '2as': "منهاج السنة الثانية ثانوي \u200E(2AS)\u200E مرتب بالفصول 📐",
    '1as': "منهاج السنة الأولى ثانوي \u200E(1AS)\u200E مرتب بالفصول 📘",
    '4am_bem': "منهاج شهادة التعليم المتوسط \u200E(BEM)\u200E مرتب بالفصول 🏅",
  }[currentAcademicYear] || 'منهاج الدراسة مرتب بالفصول الثلاثة 🇩🇿';

  return (
    <div className="space-y-6 pb-28 md:pb-8">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-teal-900 via-slate-900 to-emerald-950 border border-teal-500/30 p-5 sm:p-7 text-white shadow-xl">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/20 border border-teal-400/30 text-teal-300 text-xs font-bold">
              <Calendar className="w-3.5 h-3.5" />
              <span>{headerBadge}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white">
              خطة الدراسة المنهجية بالترتيب الرسمي
            </h2>
            <p className="text-xs sm:text-sm text-teal-100/80 max-w-2xl leading-relaxed">
              تصفح دروس كل فصل دراسي بالترتيب المنطقي للبرنامج الوزاري الجزائري، تابع نسبة تمكنك من كل درس، واطلب من مرشدك الذكي شرح أي درس أو بدء جلسة بومودورو بضغطة زر واحدة.
            </p>
          </div>

          <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-4 text-center shrink-0 self-stretch sm:self-auto">
            <div className="text-2xl sm:text-3xl font-black text-emerald-400">
              {trimesterProgress}%
            </div>
            <div className="text-[11px] font-semibold text-slate-200">
              إنجاز {currentTrimesterInfo.title.split(' ').slice(0, 2).join(' ')}
            </div>
            <div className="text-[10px] text-teal-200/70 mt-0.5">
              ({masteredInTrimester} من {totalInTrimester} درساً متقناً)
            </div>
          </div>
        </div>

        {/* Trimester Progress Bar */}
        <div className="relative z-10 mt-5 pt-4 border-t border-white/10">
          <div className="flex items-center justify-between text-xs text-teal-200 mb-1.5 font-bold">
            <span>معدل التقدم في دروس الفصل المحدد</span>
            <span>{masteredInTrimester} / {totalInTrimester} درس</span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-white/20 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-teal-400 to-emerald-400 transition-all duration-500"
              style={{ width: `${trimesterProgress}%` }}
            />
          </div>
        </div>
      </div>

      {/* View Switcher: Lessons by Trimester vs Success Roadmap */}
      <div className="flex items-center justify-center pt-1 pb-1">
        <div className="p-1 rounded-2xl bg-slate-100 dark:bg-stone-850 border border-slate-200 dark:border-stone-750 inline-flex shadow-inner">
          <button
            type="button"
            onClick={() => {
              setActivePlanTab('trimester');
              soundEngine.playSoftClick();
            }}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-black transition cursor-pointer flex items-center gap-2 ${
              activePlanTab === 'trimester'
                ? 'bg-white dark:bg-stone-900 text-teal-700 dark:text-teal-300 shadow-sm'
                : 'text-slate-600 dark:text-stone-400 hover:text-slate-900'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>البرنامج الفصلي الرسمي 🍂</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActivePlanTab('roadmap');
              soundEngine.playSuccessPing();
            }}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-black transition cursor-pointer flex items-center gap-2 ${
              activePlanTab === 'roadmap'
                ? 'bg-gradient-to-r from-teal-600 to-emerald-600 text-white shadow-md'
                : 'text-slate-600 dark:text-stone-400 hover:text-slate-900'
            }`}
          >
            <Award className="w-4 h-4" />
            <span>خطة النجاح (<bdi>Success Roadmap</bdi>) 🗺️</span>
          </button>
        </div>
      </div>

      {activePlanTab === 'trimester' ? (
        <>
          {/* Trimester Selector Tabs (1, 2, 3) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {([1, 2, 3] as const).map((trimNum) => {
          const info = trimesterDetails[trimNum];
          const isSelected = selectedTrimester === trimNum;
          const trimLessons = allOrderedLessons.filter((l) => l.trimester === trimNum);
          const masteredCount = trimLessons.filter((l) => lessonStatuses[l.id] === 'mastered').length;
          const trimPct = trimLessons.length > 0 ? Math.round((masteredCount / trimLessons.length) * 100) : 0;

          return (
            <button
              key={trimNum}
              onClick={() => {
                setSelectedTrimester(trimNum);
                soundEngine.playFocusStart();
              }}
              className={`p-4 rounded-3xl border text-right transition-all cursor-pointer relative overflow-hidden ${
                isSelected
                  ? 'bg-white dark:bg-stone-900 border-teal-500 dark:border-teal-500 shadow-lg ring-2 ring-teal-500/20'
                  : 'bg-white/70 dark:bg-stone-900/70 border-slate-200/80 dark:border-stone-800 hover:border-teal-300'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className={`text-xs font-black px-2.5 py-1 rounded-full ${isSelected ? 'bg-teal-600 text-white' : 'bg-slate-100 dark:bg-stone-800 text-slate-600 dark:text-stone-300'}`}>
                  الفصل {trimNum === 1 ? 'الأول 🍂' : trimNum === 2 ? 'الثاني ❄️' : 'الثالث 🌸'}
                </span>
                <span className="text-[11px] font-bold text-teal-600 dark:text-teal-400">
                  {trimPct}% مكتمل
                </span>
              </div>
              <h4 className="font-extrabold text-sm sm:text-base text-slate-800 dark:text-white">
                {info.title}
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-stone-400 mt-1">
                وزنه في الباك: <span className="font-bold text-emerald-600 dark:text-emerald-400">{info.weightInBac}</span>
              </p>
            </button>
          );
        })}
      </div>

      {/* Trimester Pedagogical Advice Box */}
      <div className={`p-4 rounded-3xl border ${currentTrimesterInfo.borderColor} ${currentTrimesterInfo.bgColor} flex items-start gap-3`}>
        <div className="p-2 rounded-2xl bg-white dark:bg-stone-900 text-teal-600 shadow-sm shrink-0">
          <GraduationCap className="w-5 h-5" />
        </div>
        <div className="space-y-1">
          <div className="text-xs font-black text-slate-800 dark:text-white flex items-center gap-1.5">
            <span>نصيحة الأساتذة المفتشين لـ {currentTrimesterInfo.title}:</span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-teal-500 text-white font-bold">
              {currentTrimesterInfo.badge}
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-stone-300 leading-relaxed">
            {currentTrimesterInfo.advice}
          </p>
        </div>
      </div>

      {/* Filters Bar: Subject & Status Filter */}
      <div className="bg-white dark:bg-stone-900 rounded-3xl p-3 sm:p-4 border border-slate-200/80 dark:border-stone-800 shadow-sm flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Subject Pills Filter */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0 scrollbar-none">
          <button
            onClick={() => setSubjectFilter('all')}
            className={`px-3 py-1.5 rounded-2xl text-xs font-bold shrink-0 transition cursor-pointer ${
              subjectFilter === 'all'
                ? 'bg-teal-600 text-white shadow-sm'
                : 'bg-slate-100 dark:bg-stone-800 text-slate-600 dark:text-stone-300 hover:bg-slate-200'
            }`}
          >
            جميع المواد ({trimesterLessons.length})
          </button>
          {streamData.subjects.map((sub) => {
            const countInTrim = trimesterLessons.filter((l) => l.subjectId === sub.id).length;
            if (countInTrim === 0) return null;
            return (
              <button
                key={sub.id}
                onClick={() => setSubjectFilter(sub.id)}
                className={`px-3 py-1.5 rounded-2xl text-xs font-bold shrink-0 transition cursor-pointer ${
                  subjectFilter === sub.id
                    ? 'bg-teal-600 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-stone-800 text-slate-600 dark:text-stone-300 hover:bg-slate-200'
                }`}
              >
                {sub.name} ({countInTrim})
              </button>
            );
          })}
        </div>

        {/* Status Dropdown / Pills */}
        <div className="flex items-center gap-1.5 w-full md:w-auto justify-end">
          <button
            onClick={() => setStatusFilter('all')}
            className={`px-2.5 py-1 rounded-xl text-xs font-bold transition cursor-pointer ${
              statusFilter === 'all'
                ? 'bg-slate-800 dark:bg-stone-700 text-white'
                : 'text-slate-500 hover:text-slate-800 dark:text-stone-400'
            }`}
          >
            الكل
          </button>
          <button
            onClick={() => setStatusFilter('mastered')}
            className={`px-2.5 py-1 rounded-xl text-xs font-bold transition cursor-pointer ${
              statusFilter === 'mastered'
                ? 'bg-emerald-600 text-white'
                : 'text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400'
            }`}
          >
            متحكم فيه 🟢
          </button>
          <button
            onClick={() => setStatusFilter('in_progress')}
            className={`px-2.5 py-1 rounded-xl text-xs font-bold transition cursor-pointer ${
              statusFilter === 'in_progress'
                ? 'bg-amber-600 text-white'
                : 'text-amber-700 hover:bg-amber-50 dark:text-amber-400'
            }`}
          >
            قيد المراجعة 🟡
          </button>
          <button
            onClick={() => setStatusFilter('not_started')}
            className={`px-2.5 py-1 rounded-xl text-xs font-bold transition cursor-pointer ${
              statusFilter === 'not_started'
                ? 'bg-slate-600 text-white'
                : 'text-slate-600 hover:bg-slate-100 dark:text-stone-400'
            }`}
          >
            لم أبدأ ⚪
          </button>
        </div>
      </div>

      {/* Ordered Lessons List */}
      <div className="space-y-3">
        {filteredLessons.length > 0 ? (
          filteredLessons.map((item, idx) => {
            const currentStatus = lessonStatuses[item.id] || 'not_started';
            const isMastered = currentStatus === 'mastered';
            const isInProgress = currentStatus === 'in_progress';

            return (
              <div
                key={item.id}
                className={`p-4 sm:p-5 rounded-3xl border transition-all ${
                  isMastered
                    ? 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-800/60'
                    : isInProgress
                    ? 'bg-amber-50/60 dark:bg-amber-950/20 border-amber-300 dark:border-amber-800/60'
                    : 'bg-white dark:bg-stone-900 border-slate-200/80 dark:border-stone-800'
                } shadow-sm hover:shadow-md`}
              >
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    {/* Lesson Sequence Badge */}
                    <div className="w-10 h-10 rounded-2xl bg-teal-50 dark:bg-stone-800 border border-teal-200 dark:border-stone-700 flex flex-col items-center justify-center shrink-0">
                      <span className="text-[9px] font-bold text-teal-600 dark:text-teal-400">درس</span>
                      <span className="text-xs font-black text-slate-800 dark:text-white">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                    </div>

                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold px-2 py-0.5 rounded-lg bg-teal-100/80 dark:bg-teal-950 text-teal-800 dark:text-teal-300">
                          {item.subjectName}
                        </span>
                        <span className="text-xs text-slate-400 dark:text-stone-500 font-medium">
                          • {item.unitTitle}
                        </span>
                        {item.isImportantInBac && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                            {isBacYear ? 'مهم جداً في الباك ⭐' : 'محور أساسي في الاختبارات ⭐'}
                          </span>
                        )}
                      </div>

                      <h3 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white mt-1">
                        {item.title}
                      </h3>

                      {/* Key Concepts Pills */}
                      <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                        <span className="text-[11px] font-semibold text-slate-400 dark:text-stone-500">
                          المفاهيم الأساسية:
                        </span>
                        {item.keyConcepts.map((concept, cIdx) => (
                          <span
                            key={cIdx}
                            className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-slate-100 dark:bg-stone-800 text-slate-700 dark:text-stone-300 border border-slate-200/50 dark:border-stone-700/50"
                          >
                            {concept}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Actions & Status Controls */}
                  <div className="flex items-center gap-2 self-end sm:self-center flex-wrap pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-stone-800 w-full sm:w-auto justify-between sm:justify-end">
                    {/* Status Toggle Button */}
                    <div className="flex items-center bg-slate-100 dark:bg-stone-800 rounded-2xl p-1 gap-1">
                      <button
                        onClick={() => handleUpdateStatus(item.id, 'not_started')}
                        className={`px-2 py-1 rounded-xl text-[10px] font-bold transition cursor-pointer ${
                          currentStatus === 'not_started'
                            ? 'bg-slate-300 dark:bg-stone-700 text-slate-800 dark:text-white shadow-xs'
                            : 'text-slate-400 hover:text-slate-600'
                        }`}
                        title="لم أبدأ بعد"
                      >
                        لم أبدأ
                      </button>
                      <button
                        onClick={() => handleUpdateStatus(item.id, 'in_progress')}
                        className={`px-2 py-1 rounded-xl text-[10px] font-bold transition cursor-pointer ${
                          currentStatus === 'in_progress'
                            ? 'bg-amber-500 text-white shadow-xs'
                            : 'text-amber-600 dark:text-amber-400 hover:bg-amber-100/50'
                        }`}
                        title="قيد المراجعة والحل"
                      >
                        أراجعه 🟡
                      </button>
                      <button
                        onClick={() => handleUpdateStatus(item.id, 'mastered')}
                        className={`px-2 py-1 rounded-xl text-[10px] font-bold transition cursor-pointer ${
                          currentStatus === 'mastered'
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100/50'
                        }`}
                        title="تم التحكم فيه 100%"
                      >
                        متقن 🟢
                      </button>
                    </div>

                    {/* Spaced Repetition Scheduling Button */}
                    <button
                      type="button"
                      onClick={() => {
                        spacedRepetitionService.addItem(item.subjectName, item.title, `الوحدة: ${item.unitTitle}`, 'curriculum');
                        setAddedSpacedLessonId(item.id);
                        setTimeout(() => setAddedSpacedLessonId(null), 3000);
                      }}
                      className={`flex items-center gap-1.5 px-3 py-2 rounded-2xl text-xs font-bold transition cursor-pointer active:scale-95 ${
                        addedSpacedLessonId === item.id
                          ? 'bg-emerald-600 text-white'
                          : 'bg-purple-50 hover:bg-purple-100 dark:bg-purple-950/60 dark:hover:bg-purple-900 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800'
                      }`}
                      title="جدولة هذا الدرس في نظام التكرار المتباعد لتلقي إشعارات ذكية في 5 محطات زمنية"
                    >
                      <Brain className="w-3.5 h-3.5" />
                      <span>{addedSpacedLessonId === item.id ? 'تمت جدولته 🧠' : 'تكرار متباعد'}</span>
                    </button>

                    {/* Ask AI Mentor Button */}
                    <button
                      onClick={() => onAskAIAboutLesson(item.title, item.subjectName, item.unitTitle)}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-sm shadow-teal-500/20 transition cursor-pointer active:scale-95"
                      title="فتح شات المرشد الذكي لشرح هذا الدرس وسلالم التنقيط"
                    >
                      <Bot className="w-3.5 h-3.5" />
                      <span>شرح مع المرشد</span>
                    </button>

                    {/* Start Pomodoro Focus Button */}
                    <button
                      onClick={() => onStartPomodoroForLesson(item.title, item.subjectName)}
                      className="p-2 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-slate-600 dark:text-stone-300 transition cursor-pointer"
                      title="بدء جلسة بومودورو للتركيز في هذا الدرس"
                    >
                      <Timer className="w-4 h-4 text-rose-500" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="py-12 bg-white dark:bg-stone-900 rounded-3xl border border-slate-200/80 dark:border-stone-800 text-center space-y-3">
            <BookOpen className="w-10 h-10 text-slate-300 dark:text-stone-700 mx-auto" />
            <h4 className="font-bold text-slate-700 dark:text-stone-300 text-sm">
              لا توجد دروس تطابق هذا التصنيف
            </h4>
            <p className="text-xs text-slate-500 dark:text-stone-400">
              جرب تغيير تصنيف المواد أو حالة الدرس لعرض البرنامج الكامل.
            </p>
          </div>
        )}
      </div>
    </>
  ) : (
    /* SUCCESS ROADMAP VIEW (خطة النجاح لكل مادة) */
    <div className="space-y-6 animate-in fade-in">
      {/* Roadmap Header & Subject Filter */}
      <div className="bg-white dark:bg-stone-900 rounded-3xl p-4 sm:p-5 border border-slate-200/80 dark:border-stone-800 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-stone-800 pb-3">
          <div>
            <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Compass className="w-5 h-5 text-teal-600" />
              <span>خارطة طريق النجاح لكل مادة (<bdi>Success Roadmap</bdi>)</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-stone-400">
              حدد نقاط قوتك المكتسبة، الدروس المتبقية، والمحاور ذات الأولوية القصوى التي تحتاج لتركيز إضافي، مع ربط مباشر بالمرشد لشرحها.
            </p>
          </div>
          <div className="text-xs font-bold text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-stone-800 px-3 py-1.5 rounded-xl border border-teal-200/60 dark:border-stone-700 shrink-0">
            الشعبة: {streamMeta.name}
          </div>
        </div>

        {/* Subject Filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          <button
            type="button"
            onClick={() => setRoadmapSubjectFilter('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition cursor-pointer ${
              roadmapSubjectFilter === 'all'
                ? 'bg-teal-600 text-white shadow-sm'
                : 'bg-slate-100 dark:bg-stone-800 text-slate-600 dark:text-stone-300 hover:bg-slate-200'
            }`}
          >
            جميع المواد ({streamData.subjects.length})
          </button>
          {streamData.subjects.map((sub) => (
            <button
              key={sub.id}
              type="button"
              onClick={() => setRoadmapSubjectFilter(sub.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition cursor-pointer ${
                roadmapSubjectFilter === sub.id
                  ? 'bg-teal-600 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-stone-800 text-slate-600 dark:text-stone-300 hover:bg-slate-200'
              }`}
            >
              {sub.name} (معامل {sub.coefficient})
            </button>
          ))}
        </div>
      </div>

      {/* Subject Roadmap Cards */}
      <div className="space-y-6">
        {streamData.subjects
          .filter((sub) => roadmapSubjectFilter === 'all' || roadmapSubjectFilter === sub.id)
          .map((sub) => {
            const subLessons = allOrderedLessons.filter((l) => l.subjectId === sub.id);
            if (subLessons.length === 0) return null;
            const mastered = subLessons.filter((l) => lessonStatuses[l.id] === 'mastered');
            const remaining = subLessons.filter((l) => lessonStatuses[l.id] !== 'mastered');
            const focusAxes = subLessons.filter(
              (l) => (l.isImportantInBac || lessonStatuses[l.id] === 'in_progress') && lessonStatuses[l.id] !== 'mastered'
            );
            const finalFocus = focusAxes.length > 0 ? focusAxes : remaining.slice(0, 3);
            const pct = subLessons.length > 0 ? Math.round((mastered.length / subLessons.length) * 100) : 0;

            return (
              <div
                key={sub.id}
                className="bg-white dark:bg-stone-900 rounded-3xl border border-slate-200/80 dark:border-stone-800 p-5 sm:p-6 shadow-sm space-y-5"
              >
                {/* Subject Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-stone-800 pb-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 shrink-0 rounded-2xl bg-teal-50 dark:bg-stone-800 border border-teal-200 dark:border-stone-700 flex items-center justify-center text-teal-600 dark:text-teal-400 shadow-xs overflow-hidden">
                      {renderSubjectIcon(sub.icon)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center flex-wrap gap-2">
                        <h4 className="text-base sm:text-lg font-black text-slate-900 dark:text-white break-words">
                          {sub.name}
                        </h4>
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-stone-800 text-slate-700 dark:text-stone-300 shrink-0">
                          معامل {sub.coefficient}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-stone-400">
                        إجمالي الدروس: {subLessons.length} • متقن: {mastered.length} • متبقٍ: {remaining.length}
                      </p>
                    </div>
                  </div>

                  {/* Progress Stat */}
                  <div className="flex items-center gap-3 min-w-[200px]">
                    <div className="flex-1">
                      <div className="flex justify-between text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                        <span>نسبة التمكن</span>
                        <span className="text-teal-600 dark:text-teal-400">{pct}%</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-stone-800 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-teal-500 to-emerald-500 transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* 3 Pillars Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                  {/* Pillar 1: نقاط القوة (Strengths) */}
                  <div className="p-4 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/70 dark:border-emerald-900/40 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-emerald-800 dark:text-emerald-300 font-black text-xs">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>نقاط القوة المتقنة ({mastered.length})</span>
                      </div>
                      {mastered.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const updated = { ...lessonStatuses };
                            mastered.forEach((m) => {
                              updated[m.id] = 'not_started';
                            });
                            setLessonStatuses(updated);
                            try {
                              localStorage.setItem('taleb_ordered_lesson_statuses', JSON.stringify(updated));
                            } catch {}
                            loadUserAppData<{ completedUnitIds?: string[]; lessonStatuses?: Record<string, string> }>('progress')
                              .then((existing) =>
                                saveUserAppData('progress', {
                                  ...(existing || {}),
                                  lessonStatuses: updated,
                                })
                              )
                              .catch(() => {});
                            soundEngine.playSoftClick();
                          }}
                          className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-white/80 dark:bg-stone-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-600 hover:text-rose-600 dark:text-stone-300 border border-emerald-200/80 dark:border-stone-700 flex items-center gap-1 cursor-pointer transition shrink-0"
                          title="إلغاء إتقان جميع دروس هذه المادة"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>إعادة تعيين</span>
                        </button>
                      )}
                    </div>
                    {mastered.length > 0 ? (
                      <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                        {mastered.map((l) => (
                          <div
                            key={l.id}
                            className="p-2 rounded-xl bg-white dark:bg-stone-850 border border-emerald-200/50 dark:border-emerald-900/30 text-xs font-bold text-slate-800 dark:text-stone-200 flex items-center justify-between gap-2"
                          >
                            <span className="break-words flex-1 leading-snug">{l.title}</span>
                            <button
                              type="button"
                              onClick={() => handleUpdateStatus(l.id, 'not_started')}
                              className="text-[10px] px-2 py-0.5 rounded-lg bg-slate-100 hover:bg-rose-100 dark:bg-stone-800 dark:hover:bg-rose-950/50 text-slate-600 hover:text-rose-600 dark:text-stone-300 dark:hover:text-rose-300 shrink-0 font-bold flex items-center gap-1 cursor-pointer transition"
                              title="إلغاء تعليم هذا الدرس كمتقن"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>إلغاء</span>
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-3 text-center text-xs text-emerald-700/80 dark:text-emerald-400">
                        لم تتقن أي درس بعد في هذه المادة. ابدأ الآن بتحويل الدروس إلى نقاط قوة!
                      </div>
                    )}
                  </div>

                  {/* Pillar 2: محاور تحتاج تركيزاً إضافياً (Focus Axes linked to AI) */}
                  <div className="p-4 rounded-2xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-900/40 space-y-2.5">
                    <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-black text-xs">
                      <Target className="w-4 h-4 text-amber-600" />
                      <span>محاور تحتاج تركيزاً إضافياً ({finalFocus.length})</span>
                    </div>
                    {finalFocus.length > 0 ? (
                      <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                        {finalFocus.map((l) => (
                          <div
                            key={l.id}
                            className="p-2.5 rounded-xl bg-white dark:bg-stone-850 border border-amber-200/60 dark:border-amber-900/40 space-y-1.5 shadow-2xs"
                          >
                            <div className="flex items-start justify-between gap-1">
                              <span className="text-xs font-extrabold text-slate-900 dark:text-white leading-tight break-words">
                                {l.title}
                              </span>
                              {l.isImportantInBac && (
                                <span className="text-[9px] font-black px-1.5 py-0.5 rounded-md bg-rose-500 text-white shrink-0">
                                  هام بالبكالوريا 🔥
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-slate-500 dark:text-stone-400 break-words">
                              الوحدة: {l.unitTitle}
                            </div>
                            <button
                              type="button"
                              onClick={() => onAskAIAboutLesson(l.title, sub.name, l.unitTitle)}
                              className="w-full flex items-center justify-center gap-1.5 py-1 px-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-bold transition cursor-pointer shadow-xs active:scale-95"
                            >
                              <Bot className="w-3.5 h-3.5" />
                              <span>اشرح لي مع المرشد الذكي</span>
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-3 text-center text-xs text-amber-700/80 dark:text-amber-400">
                        ممتاز! لا توجد محاور متعثرة حالياً في هذه المادة.
                      </div>
                    )}
                  </div>

                  {/* Pillar 3: الدروس المتبقية (Remaining Roadmap) */}
                  <div className="p-4 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/20 border border-indigo-200/70 dark:border-indigo-900/40 space-y-2.5">
                    <div className="flex items-center gap-2 text-indigo-800 dark:text-indigo-300 font-black text-xs">
                      <TrendingUp className="w-4 h-4 text-indigo-600" />
                      <span>الدروس المتبقية ({remaining.length})</span>
                    </div>
                    {remaining.length > 0 ? (
                      <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                        {remaining.map((l) => (
                          <div
                            key={l.id}
                            className="p-2 rounded-xl bg-white dark:bg-stone-850 border border-indigo-200/50 dark:border-indigo-900/30 flex items-center justify-between gap-2"
                          >
                            <span className="text-xs font-bold text-slate-800 dark:text-stone-200 break-words flex-1 leading-snug">
                              {l.title}
                            </span>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleUpdateStatus(l.id, 'mastered')}
                                className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-emerald-100 dark:bg-stone-800 dark:hover:bg-emerald-950/60 text-slate-700 hover:text-emerald-700 dark:text-stone-300 dark:hover:text-emerald-300 border border-slate-200 dark:border-stone-700 text-[10px] font-bold cursor-pointer flex items-center gap-1 transition whitespace-nowrap"
                                title="اضغط فقط بعد إتقان هذا الدرس"
                              >
                                <Circle className="w-3 h-3 shrink-0" />
                                <span>تحديد كمتقن</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onAskAIAboutLesson(l.title, sub.name, l.unitTitle)}
                                className="p-1 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300 cursor-pointer"
                                title="شرح مع المرشد الذكي"
                              >
                                <Bot className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-3 text-center text-xs text-emerald-700 font-bold">
                        🎉 تهانينا! أتممت بنجاح جميع دروس هذه المادة.
                      </div>
                    )}
                  </div>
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
