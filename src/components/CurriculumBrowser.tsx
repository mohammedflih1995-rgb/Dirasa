import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  CheckCircle,
  Circle,
  Sparkles,
  Bot,
  ChevronDown,
  ChevronUp,
  Search,
  Award,
  Layers,
  HelpCircle,
  CheckCircle2,
  FileCheck,
  Calendar,
  ArrowRight,
  Share2,
  Copy,
  Check,
  Users,
  Brain,
} from 'lucide-react';
import { StreamType, StreamCurriculum, CurriculumSubject, CurriculumUnit, TechEngineeringBranch, AcademicYearType } from '../types';
import { getCurriculumForStream, loadCurriculumForStream } from '../data/curriculumData';
import { soundEngine } from '../utils/audio';
import { spacedRepetitionService } from '../utils/spacedRepetitionService';
import { loadUserAppData, saveUserAppData } from '../services/firestoreService';
import { setActivityMetric } from '../utils/activityTracker';

interface CurriculumBrowserProps {
  currentStream: StreamType;
  currentAcademicYear?: AcademicYearType;
  techBranch?: TechEngineeringBranch;
  onAskAIAboutUnit?: (unitTitle: string, subjectName: string) => void;
  onGoToTrimesters?: () => void;
  onShareToChat?: (shareText: string) => void;
  onOpenCheatsheetForSubject?: (subjectName: string) => void;
  onOpenFlashcardsForSubject?: (subjectName: string) => void;
}

export const CurriculumBrowser: React.FC<CurriculumBrowserProps> = ({
  currentStream,
  currentAcademicYear = '3as_bac',
  techBranch = 'methods',
  onAskAIAboutUnit,
  onGoToTrimesters,
  onShareToChat,
  onOpenCheatsheetForSubject,
  onOpenFlashcardsForSubject,
}) => {
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedUnitIds, setExpandedUnitIds] = useState<string[]>([]);
  const [copiedNotification, setCopiedNotification] = useState<string | null>(null);
  const [addedSpacedTopic, setAddedSpacedTopic] = useState<string | null>(null);

  const activeBranch = techBranch;

  useEffect(() => {
    setSelectedSubjectId('all');
    setExpandedUnitIds([]);
    setSearchQuery('');
  }, [currentStream, currentAcademicYear, techBranch]);

  const handleCopyLessonLink = (lessonTitle: string, subjectName: string, unitTitle: string) => {
    const textToCopy = `📚 درس: ${lessonTitle} (${subjectName} - ${unitTitle})\nمنصة طالب متفوق: ${window.location.origin}`;
    navigator.clipboard.writeText(textToCopy).then(() => {
      soundEngine.playSuccessPing();
      setCopiedNotification(`تم نسخ رابط درس "${lessonTitle}"!`);
      setTimeout(() => setCopiedNotification(null), 3000);
    }).catch(() => {
      setCopiedNotification(`تم نسخ معلومات الدرس!`);
      setTimeout(() => setCopiedNotification(null), 3000);
    });
  };

  const handleShareToStudentChat = (lessonTitle: string, subjectName: string, unitTitle: string) => {
    const shareMessage = `سلام عليكم زملاء! هيا نراجعوا مع بعض درس: *${lessonTitle}* من وحدة *${unitTitle}* في مادة *${subjectName}* 📚🇩🇿`;
    soundEngine.playSuccessPing();
    if (onShareToChat) {
      onShareToChat(shareMessage);
    } else {
      handleCopyLessonLink(lessonTitle, subjectName, unitTitle);
    }
  };

  // Local storage + Firestore sync for completed units checklist
  const [completedUnitIds, setCompletedUnitIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('taleb_completed_units');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    loadUserAppData<{ completedUnitIds?: string[]; lessonStatuses?: Record<string, string> }>('progress')
      .then((remote) => {
        if (remote && Array.isArray(remote.completedUnitIds)) {
          setCompletedUnitIds((prev) => {
            const merged = Array.from(new Set([...prev, ...remote.completedUnitIds!]));
            try {
              localStorage.setItem('taleb_completed_units', JSON.stringify(merged));
            } catch {}
            setActivityMetric('completedUnits', merged.length, 'max');
            return merged;
          });
        }
      })
      .catch(() => {});
  }, []);

  const toggleUnitCompleted = (unitId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = completedUnitIds.includes(unitId)
      ? completedUnitIds.filter((id) => id !== unitId)
      : [...completedUnitIds, unitId];
    setCompletedUnitIds(updated);
    try {
      localStorage.setItem('taleb_completed_units', JSON.stringify(updated));
    } catch {}
    setActivityMetric('completedUnits', updated.length, 'set');
    loadUserAppData<{ completedUnitIds?: string[]; lessonStatuses?: Record<string, string> }>('progress')
      .then((existing) =>
        saveUserAppData('progress', {
          ...(existing || {}),
          completedUnitIds: updated,
        })
      )
      .catch(() => {});
    soundEngine.playSuccessPing();
  };

  const toggleExpandUnit = (unitId: string) => {
    setExpandedUnitIds((prev) =>
      prev.includes(unitId) ? prev.filter((id) => id !== unitId) : [...prev, unitId]
    );
  };

  // Get current stream curriculum data dynamically (lazy-loaded on demand for 2AS sci/math/tech)
  const [streamData, setStreamData] = useState<StreamCurriculum>(() =>
    getCurriculumForStream(currentStream, activeBranch, currentAcademicYear)
  );

  useEffect(() => {
    let active = true;
    const syncData = getCurriculumForStream(currentStream, activeBranch, currentAcademicYear);
    setStreamData(syncData);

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

  const isBacYear = currentAcademicYear === '3as_bac';

  const filteredSubjects = streamData.subjects.filter((sub) => {
    if (selectedSubjectId !== 'all' && sub.id !== selectedSubjectId) return false;
    return true;
  });

  // Calculate overall stream progress
  const allUnitsInStream: CurriculumUnit[] = streamData.subjects.flatMap((s) => s.units);
  const totalUnitsCount = allUnitsInStream.length;
  const completedInStreamCount = allUnitsInStream.filter((u) =>
    completedUnitIds.includes(u.id)
  ).length;
  const progressPercent = totalUnitsCount > 0 ? Math.round((completedInStreamCount / totalUnitsCount) * 100) : 0;

  return (
    <div className="space-y-6 relative">
      {/* Toast notification on copy / share */}
      {copiedNotification && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-50 bg-teal-800 text-white px-5 py-2.5 rounded-2xl shadow-xl flex items-center gap-2 text-xs font-bold border border-teal-500 animate-in fade-in slide-in-from-top-4">
          <Check className="w-4 h-4 text-emerald-300" />
          <span>{copiedNotification}</span>
        </div>
      )}

      {/* Top Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-900 via-slate-900 to-teal-950 border border-indigo-500/30 p-6 sm:p-8 text-white shadow-xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/20 text-teal-300 border border-teal-500/30 text-xs font-bold">
              <Layers className="w-3.5 h-3.5" />
              <span>المنهاج الوزاري الرسمي للجمهورية الجزائرية 🇩🇿</span>
            </div>
            <h1 className="text-xl sm:text-3xl font-extrabold tracking-tight">
              فهرس المحاور، الوحدات والدروس المصنفة لكل شعبة
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {isBacYear
                ? 'كل مادة مصنفة بدقة بوحداتها، مفاهيمها الأساسية، ومعاملاتها الرسمية في البكالوريا مع نظام تتبع إنجاز شخصي، وربط مباشر بالذكاء الاصطناعي والمراجعة الذكية.'
                : 'كل مادة مصنفة بدقة بوحداتها ومفاهيمها الأساسية ومعاملاتها الرسمية وفق المنهاج الوزاري مع نظام تتبع إنجاز شخصي.'}
            </p>
          </div>

          {/* Progress Card */}
          <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-4 sm:p-5 min-w-[220px] text-right space-y-2 shrink-0">
            <div className="flex items-center justify-between text-xs font-bold text-slate-300">
              <span>نسبة إنجاز المنهاج:</span>
              <span className="text-teal-300 text-sm font-mono">{progressPercent}%</span>
            </div>
            <div className="w-full bg-slate-800/80 rounded-full h-2.5 overflow-hidden">
              <div
                className="bg-gradient-to-r from-teal-400 to-emerald-500 h-full transition-all duration-500 rounded-full"
                style={{ width: `${progressPercent}%` }}
              ></div>
            </div>
            <p className="text-[11px] text-slate-300 font-medium">
              أكملت <span className="font-bold text-white">{completedInStreamCount}</span> من أصل{' '}
              <span className="font-bold text-white">{totalUnitsCount}</span> وحدة ومحور
            </p>
          </div>
        </div>
      </div>

      {/* Trimester Navigation Action Banner */}
      {onGoToTrimesters && (
        <button
          onClick={onGoToTrimesters}
          className="flex items-center justify-between p-3.5 sm:p-4 rounded-3xl bg-gradient-to-r from-teal-600 to-emerald-600 text-white shadow-md hover:shadow-lg transition cursor-pointer w-full group text-right"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-white/20 shrink-0">
              <Calendar className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="font-extrabold text-xs sm:text-sm flex items-center gap-2">
                <span>
                  {isBacYear
                    ? 'عرض منهاج البكالوريا مرتباً بالفصول الثلاثة (الفصل 1، 2، 3) 🇩🇿'
                    : 'عرض المنهاج مرتباً بالفصول الثلاثة (الفصل 1، 2، 3) 🇩🇿'}
                </span>
                <span className="text-[10px] bg-white/25 px-2 py-0.5 rounded-full font-bold">جديد</span>
              </div>
              <p className="text-[11px] text-teal-100/90 mt-0.5">
                تصفح الدروس مرتبة تسلسلياً (درس 01، درس 02...) مع متابعة إنجاز كل فصل وشرح أي درس مع المرشد الذكي.
              </p>
            </div>
          </div>
          <ArrowRight className="w-5 h-5 group-hover:-translate-x-1 transition shrink-0 mr-2" />
        </button>
      )}

      {/* Subject Filter Tabs */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
          <button
            onClick={() => setSelectedSubjectId('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer shrink-0 ${
              selectedSubjectId === 'all'
                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                : 'bg-slate-100 dark:bg-stone-800 text-slate-600 dark:text-stone-300 hover:bg-slate-200'
            }`}
          >
            جميع مواد الشعبة ({streamData.subjects.length})
          </button>
          {streamData.subjects.map((sub) => (
            <button
              key={sub.id}
              onClick={() => setSelectedSubjectId(sub.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer shrink-0 flex items-center gap-1.5 ${
                selectedSubjectId === sub.id
                  ? 'bg-teal-600 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-stone-800 text-slate-600 dark:text-stone-300 hover:bg-slate-200'
              }`}
            >
              <span>{sub.name}</span>
              <span className="text-[10px] opacity-80">(معامل {sub.coefficient})</span>
            </button>
          ))}
        </div>

        {/* Search inside units */}
        <div className="relative min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث في الوحدات والدروس..."
            className="w-full text-xs rounded-xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-850 pr-9 pl-3 py-2 text-slate-800 dark:text-white outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>
      </div>

      {/* Subjects & Units List */}
      <div className="space-y-6">
        {filteredSubjects.map((sub) => {
          // Filter units by search query if any
          const units = sub.units.filter((u) => {
            if (!searchQuery.trim()) return true;
            const query = searchQuery.toLowerCase();
            return (
              u.title.toLowerCase().includes(query) ||
              u.description.toLowerCase().includes(query) ||
              u.lessons.some((l) => l.title.toLowerCase().includes(query))
            );
          });

          if (units.length === 0) return null;

          return (
            <div
              key={sub.id}
              className="rounded-3xl border border-slate-200 dark:border-stone-800 bg-white dark:bg-stone-900 shadow-sm overflow-hidden"
            >
              {/* Subject Header */}
              <div className="p-4 sm:p-5 bg-slate-50 dark:bg-stone-850/80 border-b border-slate-200/80 dark:border-stone-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center font-bold text-base border border-teal-200 dark:border-teal-800 shrink-0">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-extrabold text-sm sm:text-base text-slate-800 dark:text-white">
                        {sub.name}
                      </h3>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-teal-100 dark:bg-teal-900/60 text-teal-800 dark:text-teal-300">
                        معامل {sub.coefficient}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-stone-400 mt-0.5">
                      {units.length === 1
                        ? 'وحدة تعليمية معتمدة'
                        : units.length === 2
                        ? 'وحدتان تعليميتان معتمدتان'
                        : `${units.length} ${units.length <= 10 ? 'وحدات ومحاور تعليمية معتمدة' : 'وحدة ومحور تعليمي معتمد'}`}
                    </p>
                  </div>
                </div>
              </div>

              {/* Units Grid */}
              <div className="p-3 sm:p-4 space-y-3">
                {units.map((unit) => {
                  const isCompleted = completedUnitIds.includes(unit.id);
                  const isExpanded = expandedUnitIds.includes(unit.id);

                  return (
                    <div
                      key={unit.id}
                      className={`rounded-2xl border transition-all shadow-xs ${
                        isCompleted
                          ? 'border-emerald-500/50 bg-emerald-50/30 dark:bg-emerald-950/40'
                          : 'border-slate-200 dark:border-stone-800 bg-white dark:bg-stone-900'
                      }`}
                    >
                      {/* Unit Card Header */}
                      <div
                        onClick={() => toggleExpandUnit(unit.id)}
                        className="p-3.5 sm:p-4 flex items-start sm:items-center justify-between gap-3 cursor-pointer select-none"
                      >
                        <div className="flex items-start sm:items-center gap-3 flex-1 min-w-0">
                          {/* Completion Toggle Button */}
                          <button
                            type="button"
                            onClick={(e) => toggleUnitCompleted(unit.id, e)}
                            className="mt-0.5 sm:mt-0 p-1 text-slate-400 hover:text-emerald-600 transition cursor-pointer shrink-0"
                            title={isCompleted ? 'إلغاء التحديد' : 'تحديد كوحدة منتهية ومكتملة'}
                          >
                            {isCompleted ? (
                              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 fill-emerald-100 dark:fill-emerald-950" />
                            ) : (
                              <Circle className="w-5 h-5 text-slate-300 dark:text-stone-600" />
                            )}
                          </button>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap mb-1">
                              <span className="text-xs font-mono font-black text-teal-800 dark:text-teal-300 bg-teal-100/90 dark:bg-teal-950/90 border border-teal-200 dark:border-teal-800 px-2.5 py-0.5 rounded-md shrink-0">
                                الوحدة {unit.unitNumber}
                              </span>
                              <h4
                                className={`font-black text-sm sm:text-base leading-snug ${
                                  isCompleted
                                    ? 'line-through text-slate-400 dark:text-stone-500'
                                    : 'text-slate-900 dark:text-white'
                                }`}
                              >
                                {unit.title}
                              </h4>
                              {unit.isImportantInBac && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-extrabold bg-amber-100 text-amber-900 dark:bg-amber-950/80 dark:text-amber-200 border border-amber-300 dark:border-amber-700 px-2.5 py-0.5 rounded-full shrink-0 shadow-xs">
                                  <Award className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                                  {isBacYear
                                    ? 'أساسية في البكالوريا 🏆'
                                    : currentAcademicYear === '2as'
                                    ? 'وحدة أساسية في التخصص 📐'
                                    : currentAcademicYear === '1as'
                                    ? 'محور أساسي في الفروض والاختبارات 📘'
                                    : 'وحدة أساسية في المقرر 🏅'}
                                </span>
                              )}
                            </div>
                            {unit.description && (
                              <p className="text-xs text-slate-600 dark:text-stone-300 line-clamp-2 leading-relaxed">
                                {unit.description}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {/* Ask AI Button */}
                          {onAskAIAboutUnit && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onAskAIAboutUnit(unit.title, sub.name);
                              }}
                              className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-bold transition shadow-sm cursor-pointer"
                              title="اسأل رفيقك الذكي لشرح هذه الوحدة بالتفصيل"
                            >
                              <Bot className="w-3.5 h-3.5" />
                              <span>اشرح بالذكاء الاصطناعي</span>
                            </button>
                          )}

                          <button
                            type="button"
                            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                          >
                            {isExpanded ? (
                              <ChevronUp className="w-4 h-4" />
                            ) : (
                              <ChevronDown className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Expanded Lessons & Key Concepts */}
                      {isExpanded && (
                        <div className="p-3.5 sm:p-4 pt-3 border-t border-slate-100 dark:border-stone-800/80 space-y-3 bg-slate-50/50 dark:bg-stone-900/50">
                          {unit.description && (
                            <p className="text-xs text-slate-600 dark:text-stone-300 leading-relaxed font-medium">
                              📌 <span className="font-bold text-slate-800 dark:text-white">نظرة شاملة:</span>{' '}
                              {unit.description}
                            </p>
                          )}

                          <div className="space-y-2.5">
                            <span className="text-[11px] font-bold text-slate-500 dark:text-stone-400 block">
                              عناصر ودروس الوحدة ({unit.lessons.length}):
                            </span>
                            <ul className="space-y-2.5">
                              {unit.lessons.map((lesson) => {
                                // Split long comma/em-dash separated lesson titles outside parentheses safely across all browsers
                                const splitLessonIntoPoints = (text: string): string[] => {
                                  if (text.length <= 75 || (!text.includes('، ') && !text.includes(' — '))) {
                                    return [text];
                                  }
                                  const parts: string[] = [];
                                  let current = '';
                                  let depth = 0;
                                  for (let i = 0; i < text.length; i++) {
                                    const ch = text[i];
                                    if (ch === '(') depth++;
                                    else if (ch === ')' && depth > 0) depth--;

                                    if (depth === 0 && text.slice(i, i + 3) === ' — ') {
                                      if (current.trim()) parts.push(current.trim());
                                      current = '';
                                      i += 2;
                                      continue;
                                    }
                                    if (depth === 0 && ch === '،' && text[i + 1] === ' ') {
                                      if (current.trim()) parts.push(current.trim());
                                      current = '';
                                      i += 1;
                                      continue;
                                    }
                                    current += ch;
                                  }
                                  if (current.trim()) parts.push(current.trim());
                                  return parts.length > 1 ? parts : [text];
                                };
                                const displayPoints = splitLessonIntoPoints(lesson.title);

                                return (
                                  <li
                                    key={lesson.id}
                                    className="p-3 sm:p-3.5 rounded-xl bg-white dark:bg-stone-800 border border-slate-200/80 dark:border-stone-700/90 text-xs sm:text-[13px] shadow-xs"
                                  >
                                    {/* Full-width Lesson Content */}
                                    <div className="w-full space-y-1.5">
                                      {displayPoints.length > 1 ? (
                                        <ul className="space-y-1.5">
                                          {displayPoints.map((point, pIdx) => (
                                            <li
                                              key={pIdx}
                                              className="flex items-start gap-2.5 font-bold text-slate-800 dark:text-stone-100 leading-relaxed"
                                            >
                                              <span className="w-1.5 h-1.5 rounded-full bg-teal-500 shrink-0 mt-2" />
                                              <span className="flex-1 min-w-0 break-words whitespace-normal">
                                                {point}
                                              </span>
                                            </li>
                                          ))}
                                        </ul>
                                      ) : (
                                        <div className="flex items-start gap-2.5 font-bold text-slate-800 dark:text-stone-100 leading-relaxed">
                                          <span className="w-1.5 h-1.5 rounded-full bg-teal-500 shrink-0 mt-2" />
                                          <span className="flex-1 min-w-0 break-words whitespace-normal">
                                            {lesson.title}
                                          </span>
                                        </div>
                                      )}

                                      {lesson.keyConcepts.length > 0 && (
                                        <div className="flex items-center gap-1.5 flex-wrap pt-1 pr-4">
                                          {lesson.keyConcepts.map((kc, idx) => (
                                            <span
                                              key={idx}
                                              className="text-[10px] bg-slate-100 dark:bg-stone-700 text-slate-600 dark:text-stone-300 px-2 py-0.5 rounded-md font-mono"
                                            >
                                              #{kc}
                                            </span>
                                          ))}
                                        </div>
                                      )}
                                    </div>

                                    {/* Dedicated Bottom Action Row — Zero horizontal squeezing on mobile */}
                                    <div className="flex items-center justify-end flex-wrap gap-2 mt-2.5 pt-2 border-t border-slate-100 dark:border-stone-700/70">
                                      <button
                                        type="button"
                                        onClick={() => handleCopyLessonLink(lesson.title, sub.name, unit.title)}
                                        className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-stone-700 dark:hover:bg-stone-600 text-[11px] font-bold text-slate-700 dark:text-stone-200 flex items-center gap-1.5 transition cursor-pointer"
                                        title="نسخ رابط ومعلومات الدرس"
                                      >
                                        <Copy className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                                        <span>نسخ</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleShareToStudentChat(lesson.title, sub.name, unit.title)}
                                        className="px-2.5 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/60 dark:hover:bg-teal-900 border border-teal-200 dark:border-teal-800 text-[11px] font-bold text-teal-700 dark:text-teal-300 flex items-center gap-1.5 transition cursor-pointer"
                                        title="مشاركة في شات الطلبة"
                                      >
                                        <Share2 className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                                        <span>مشاركة في الشات</span>
                                      </button>
                                    </div>
                                  </li>
                                );
                              })}
                            </ul>
                          </div>

                          {/* Quick Action Buttons inside Expanded Unit */}
                          <div className="flex items-center justify-end flex-wrap gap-2 pt-2">
                            {onOpenCheatsheetForSubject && (
                              <button
                                type="button"
                                onClick={() => onOpenCheatsheetForSubject(sub.name)}
                                className="min-h-[38px] flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/60 dark:hover:bg-teal-900 text-teal-800 dark:text-teal-200 border border-teal-200 dark:border-teal-800 text-xs font-bold transition cursor-pointer"
                              >
                                <BookOpen className="w-3.5 h-3.5" />
                                <span>ملخصات المادة</span>
                              </button>
                            )}

                            {onOpenFlashcardsForSubject && (
                              <button
                                type="button"
                                onClick={() => onOpenFlashcardsForSubject(sub.name)}
                                className="min-h-[38px] flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/50 dark:hover:bg-amber-900/60 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-800 text-xs font-bold transition cursor-pointer"
                              >
                                <Layers className="w-3.5 h-3.5" />
                                <span>بطاقات الحفظ</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => {
                                spacedRepetitionService.addItem(sub.name, unit.title, unit.description, 'curriculum');
                                setAddedSpacedTopic(unit.title);
                                setTimeout(() => setAddedSpacedTopic(null), 3000);
                              }}
                              className={`min-h-[38px] flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                                addedSpacedTopic === unit.title
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-purple-50 hover:bg-purple-100 dark:bg-purple-950/60 dark:hover:bg-purple-900 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800'
                              }`}
                              title="جدولة هذه الوحدة في نظام التكرار المتباعد لتلقي إشعارات ذكية في 5 محطات زمنية"
                            >
                              <Brain className="w-3.5 h-3.5" />
                              <span>{addedSpacedTopic === unit.title ? 'تمت الجدولة' : 'تكرار متباعد'}</span>
                            </button>

                            {onAskAIAboutUnit && (
                              <button
                                type="button"
                                onClick={() => onAskAIAboutUnit(unit.title, sub.name)}
                                className="min-h-[38px] flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold transition cursor-pointer"
                              >
                                <Bot className="w-3.5 h-3.5" />
                                <span>اشرح لي</span>
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}

        {searchQuery.trim() &&
          filteredSubjects.every(
            (sub) =>
              !sub.units.some((u) => {
                const query = searchQuery.toLowerCase();
                return (
                  u.title.toLowerCase().includes(query) ||
                  u.description.toLowerCase().includes(query) ||
                  u.lessons.some((l) => l.title.toLowerCase().includes(query))
                );
              })
          ) && (
            <div className="rounded-3xl border border-slate-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-8 text-center space-y-3">
              <Search className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-sm font-bold text-slate-700 dark:text-stone-200">
                لم يتم العثور على وحدات أو دروس تطابق «{searchQuery}»
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition cursor-pointer"
              >
                مسح البحث وعرض كل المواد
              </button>
            </div>
          )}
      </div>
    </div>
  );
};
