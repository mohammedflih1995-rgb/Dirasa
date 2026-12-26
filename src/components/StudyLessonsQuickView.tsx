import React, { useMemo, useState, useEffect } from 'react';
import { BookOpen, Layers, Bot, ChevronDown, ChevronUp } from 'lucide-react';
import type { StreamCurriculum, CurriculumSubject, CurriculumUnit } from '../types';
import type { Cheatsheet } from '../data/cheatsheets';

interface StudyLessonsQuickViewProps {
  curriculum: StreamCurriculum | null;
  cheatsheets: Cheatsheet[];
  searchQuery?: string;
  initialSubjectName?: string;
  onOpenCheatsheet: (sheet: Cheatsheet) => void;
  onOpenFlashcards: (subjectName: string) => void;
  onAskAI: (topic: string, subjectName: string, unitTitle?: string) => void;
}

function findMatchingCheatsheet(
  cheatsheets: Cheatsheet[],
  subjectName: string,
  unitTitle: string,
  lessonTitle?: string
): Cheatsheet | undefined {
  const norm = (s: string) => s.toLowerCase().trim();
  const sNorm = norm(subjectName);
  const uNorm = norm(unitTitle);
  const lNorm = lessonTitle ? norm(lessonTitle) : '';

  const subjectSheets = cheatsheets.filter(
    (c) =>
      norm(c.subject).includes(sNorm) ||
      sNorm.includes(norm(c.subject)) ||
      c.subject.split(' ')[0] === subjectName.split(' ')[0]
  );

  if (lNorm) {
    const lessonMatch = subjectSheets.find(
      (c) =>
        norm(c.title).includes(lNorm) ||
        lNorm.includes(norm(c.title)) ||
        c.tags.some((t) => lNorm.includes(norm(t)) || norm(t).includes(lNorm))
    );
    if (lessonMatch) return lessonMatch;
  }

  const unitMatch = subjectSheets.find(
    (c) =>
      (c.unit && (norm(c.unit).includes(uNorm) || uNorm.includes(norm(c.unit)))) ||
      norm(c.title).includes(uNorm) ||
      uNorm.includes(norm(c.title))
  );
  if (unitMatch) return unitMatch;

  return subjectSheets[0];
}

export const StudyLessonsQuickView: React.FC<StudyLessonsQuickViewProps> = React.memo(({
  curriculum,
  cheatsheets,
  searchQuery = '',
  initialSubjectName,
  onOpenCheatsheet,
  onOpenFlashcards,
  onAskAI,
}) => {
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('all');
  const [expandedUnitIds, setExpandedUnitIds] = useState<string[]>([]);

  useEffect(() => {
    if (!curriculum) return;
    if (initialSubjectName) {
      const found = curriculum.subjects.find(
        (s) => s.name === initialSubjectName || s.name.includes(initialSubjectName)
      );
      if (found) {
        setSelectedSubjectId(found.id);
        setExpandedUnitIds(found.units.slice(0, 2).map((u) => u.id));
        return;
      }
    }
    setSelectedSubjectId('all');
    const firstUnit = curriculum.subjects[0]?.units[0];
    setExpandedUnitIds(firstUnit ? [firstUnit.id] : []);
  }, [curriculum?.stream, initialSubjectName]);

  const q = searchQuery.trim().toLowerCase();

  const subjectsToShow = useMemo<Array<{ subject: CurriculumSubject; units: CurriculumUnit[] }>>(() => {
    if (!curriculum) return [];
    const list: Array<{ subject: CurriculumSubject; units: CurriculumUnit[] }> = [];
    for (const sub of curriculum.subjects) {
      if (selectedSubjectId !== 'all' && sub.id !== selectedSubjectId) continue;
      const units = sub.units.filter((u) => {
        if (!q) return true;
        return (
          sub.name.toLowerCase().includes(q) ||
          u.title.toLowerCase().includes(q) ||
          u.lessons.some(
            (l) =>
              l.title.toLowerCase().includes(q) ||
              l.keyConcepts.some((k) => k.toLowerCase().includes(q))
          )
        );
      });
      if (units.length > 0) {
        list.push({ subject: sub, units });
      }
    }
    return list;
  }, [curriculum, selectedSubjectId, q]);

  const toggleUnit = (unitId: string) => {
    setExpandedUnitIds((prev) =>
      prev.includes(unitId) ? prev.filter((id) => id !== unitId) : [...prev, unitId]
    );
  };

  if (!curriculum || curriculum.subjects.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-8 text-center">
        <p className="text-sm font-bold text-slate-600 dark:text-stone-300">
          جارٍ تحميل دروس منهاجك...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4" dir="rtl">
      {/* Single-line Horizontal Subject Strip */}
      <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1">
        <button
          type="button"
          onClick={() => setSelectedSubjectId('all')}
          className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
            selectedSubjectId === 'all'
              ? 'bg-teal-600 text-white'
              : 'bg-white dark:bg-stone-900 border border-slate-200 dark:border-stone-800 text-slate-700 dark:text-stone-200 hover:border-teal-400'
          }`}
        >
          كل المواد
        </button>
        {curriculum.subjects.map((sub) => {
          const isActive = selectedSubjectId === sub.id;
          return (
            <button
              key={sub.id}
              type="button"
              onClick={() => {
                setSelectedSubjectId(sub.id);
                if (sub.units[0] && !expandedUnitIds.includes(sub.units[0].id)) {
                  setExpandedUnitIds((prev) => [...prev, sub.units[0].id]);
                }
              }}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isActive
                  ? 'bg-teal-600 text-white'
                  : 'bg-white dark:bg-stone-900 border border-slate-200 dark:border-stone-800 text-slate-700 dark:text-stone-200 hover:border-teal-400'
              }`}
            >
              {sub.name}
            </button>
          );
        })}
      </div>

      {/* Subjects & Clean Collapsible Units */}
      {subjectsToShow.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-8 text-center">
          <p className="text-sm font-bold text-slate-700 dark:text-stone-200">
            لا توجد دروس مطابقة للبحث الحالي
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {subjectsToShow.map(({ subject, units }) => (
            <section key={subject.id} className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2 min-w-0">
                  <h3 className="text-base font-black text-slate-900 dark:text-white truncate">
                    {subject.name}
                  </h3>
                  <span className="text-xs text-slate-400 dark:text-stone-500" aria-hidden="true">·</span>
                  <span className="text-xs font-medium text-slate-500 dark:text-stone-400 tabular-nums shrink-0">
                    معامل {subject.coefficient}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenFlashcards(subject.name)}
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors cursor-pointer shrink-0"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>بطاقات {subject.name}</span>
                </button>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-stone-800 bg-white dark:bg-stone-900 divide-y divide-slate-100 dark:divide-stone-800 overflow-hidden">
                {units.map((unit) => {
                  const isExpanded = Boolean(q) || expandedUnitIds.includes(unit.id);
                  const unitSheet = findMatchingCheatsheet(cheatsheets, subject.name, unit.title);
                  return (
                    <div key={unit.id}>
                      <button
                        type="button"
                        onClick={() => toggleUnit(unit.id)}
                        className="w-full min-h-[56px] px-4 py-3 flex items-center justify-between gap-3 text-right hover:bg-slate-50 dark:hover:bg-stone-800/60 transition-colors cursor-pointer"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="text-sm font-bold text-slate-900 dark:text-stone-100 leading-snug">
                            <span className="text-teal-700 dark:text-teal-400 font-black tabular-nums ml-1.5">
                              {String(unit.unitNumber).padStart(2, '0')}.
                            </span>
                            {unit.title}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-stone-400 tabular-nums">
                            {unit.lessons.length} {unit.lessons.length === 1 ? 'درس' : 'دروس'}
                            {unit.isImportantInBac ? ' · هام بالامتحان' : ''}
                          </div>
                        </div>

                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                        )}
                      </button>

                      {isExpanded && (
                        <div className="px-4 pb-3 pt-1 bg-slate-50/70 dark:bg-stone-950/40 divide-y divide-slate-200/70 dark:divide-stone-800/80">
                          {unit.lessons.map((lesson) => {
                            const lessonSheet =
                              findMatchingCheatsheet(cheatsheets, subject.name, unit.title, lesson.title) ||
                              unitSheet;
                            return (
                              <div
                                key={lesson.id}
                                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                              >
                                <div className="text-sm font-semibold text-slate-800 dark:text-stone-200 leading-relaxed min-w-0">
                                  {lesson.title}
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                                  {lessonSheet && (
                                    <button
                                      type="button"
                                      onClick={() => onOpenCheatsheet(lessonSheet)}
                                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-teal-200 dark:border-teal-800 bg-white dark:bg-stone-900 text-teal-700 dark:text-teal-300 text-xs font-bold hover:bg-teal-50 dark:hover:bg-teal-950/50 transition-colors cursor-pointer whitespace-nowrap"
                                    >
                                      <BookOpen className="w-3.5 h-3.5" />
                                      <span>ملخص</span>
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => onOpenFlashcards(subject.name)}
                                    className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-900 text-slate-700 dark:text-stone-200 text-xs font-bold hover:bg-slate-100 dark:hover:bg-stone-800 transition-colors cursor-pointer whitespace-nowrap"
                                  >
                                    <Layers className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                                    <span>بطاقات</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onAskAI(lesson.title, subject.name, unit.title)}
                                    className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                                  >
                                    <Bot className="w-3.5 h-3.5" />
                                    <span>اشرح لي</span>
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
});
