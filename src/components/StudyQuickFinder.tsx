import React, { useMemo } from 'react';
import { Search, X, BookOpen, Layers, FileText, ArrowLeft } from 'lucide-react';
import type { Cheatsheet } from '../data/cheatsheets';
import type { FlashcardItem } from '../data/flashcardsData';
import type { StreamCurriculum } from '../types';

export interface UnifiedLessonMatch {
  id: string;
  title: string;
  unitTitle: string;
  subjectName: string;
  keyConcepts: string[];
}

interface StudyQuickFinderProps {
  query: string;
  onQueryChange: (next: string) => void;
  cheatsheets: Cheatsheet[];
  flashcards: Array<FlashcardItem & { isCustom?: boolean }>;
  curriculum: StreamCurriculum | null;
  onOpenCheatsheet: (sheet: Cheatsheet) => void;
  onOpenFlashcard: (card: FlashcardItem) => void;
  onOpenLesson: (lesson: UnifiedLessonMatch) => void;
  placeholder?: string;
}

export const StudyQuickFinder: React.FC<StudyQuickFinderProps> = React.memo(({
  query,
  onQueryChange,
  cheatsheets,
  flashcards,
  curriculum,
  onOpenCheatsheet,
  onOpenFlashcard,
  onOpenLesson,
  placeholder = 'ابحث عن أي درس، ملخص، قانون، أو تاريخ...',
}) => {
  const normalized = query.trim().toLowerCase();

  const matches = useMemo(() => {
    if (!normalized) {
      return {
        sheets: [] as Cheatsheet[],
        lessons: [] as UnifiedLessonMatch[],
        cards: [] as Array<FlashcardItem & { isCustom?: boolean }>,
      };
    }

    const sheets = cheatsheets
      .filter(
        (c) =>
          c.title.toLowerCase().includes(normalized) ||
          c.subject.toLowerCase().includes(normalized) ||
          (c.unit && c.unit.toLowerCase().includes(normalized)) ||
          c.tags.some((t) => t.toLowerCase().includes(normalized)) ||
          c.content.toLowerCase().includes(normalized)
      )
      .slice(0, 5);

    const lessons: UnifiedLessonMatch[] = [];
    if (curriculum) {
      for (const sub of curriculum.subjects) {
        for (const unit of sub.units) {
          const unitMatches =
            unit.title.toLowerCase().includes(normalized) ||
            sub.name.toLowerCase().includes(normalized);
          for (const lesson of unit.lessons) {
            if (
              unitMatches ||
              lesson.title.toLowerCase().includes(normalized) ||
              lesson.keyConcepts.some((k) => k.toLowerCase().includes(normalized))
            ) {
              lessons.push({
                id: lesson.id,
                title: lesson.title,
                unitTitle: unit.title,
                subjectName: sub.name,
                keyConcepts: lesson.keyConcepts,
              });
              if (lessons.length >= 5) break;
            }
          }
          if (lessons.length >= 5) break;
        }
        if (lessons.length >= 5) break;
      }
    }

    const cards = flashcards
      .filter(
        (c) =>
          c.front.toLowerCase().includes(normalized) ||
          c.back.toLowerCase().includes(normalized) ||
          c.subject.toLowerCase().includes(normalized)
      )
      .slice(0, 5);

    return { sheets, lessons, cards };
  }, [normalized, cheatsheets, flashcards, curriculum]);

  const totalMatches = matches.sheets.length + matches.lessons.length + matches.cards.length;

  return (
    <div className="relative" dir="rtl">
      <div className="relative flex items-center">
        <Search className="w-4 h-4 text-slate-400 dark:text-stone-400 absolute right-3.5 pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder={placeholder}
          aria-label="بحث سريع في الدروس والملخصات والبطاقات"
          className="w-full min-h-[46px] text-sm font-medium rounded-2xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-900 pr-10 pl-10 py-2.5 text-slate-900 dark:text-stone-100 placeholder:text-slate-400 dark:placeholder:text-stone-500 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 transition-colors"
        />
        {query && (
          <button
            type="button"
            onClick={() => onQueryChange('')}
            aria-label="مسح البحث"
            className="absolute left-2 w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-stone-200 hover:bg-slate-100 dark:hover:bg-stone-800 cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {normalized.length > 0 && (
        <div className="mt-2 rounded-2xl border border-slate-200 dark:border-stone-800 bg-white dark:bg-stone-900 divide-y divide-slate-100 dark:divide-stone-800 overflow-hidden shadow-lg">
          {totalMatches === 0 ? (
            <div className="px-4 py-6 text-center space-y-1">
              <p className="text-sm font-bold text-slate-700 dark:text-stone-200">
                لا توجد نتائج مطابقة لـ «{query.trim()}»
              </p>
              <p className="text-xs text-slate-500 dark:text-stone-400">
                جرّب كلمة أقصر مثل اسم المادة أو عنوان الوحدة أو تاريخاً.
              </p>
            </div>
          ) : (
            <>
              {matches.sheets.length > 0 && (
                <div className="p-2">
                  <div className="px-2.5 py-1.5 text-[11px] font-bold text-slate-500 dark:text-stone-400 flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                    <span>ملخصات ({matches.sheets.length})</span>
                  </div>
                  <div className="space-y-0.5">
                    {matches.sheets.map((sheet) => (
                      <button
                        key={sheet.id}
                        type="button"
                        onClick={() => onOpenCheatsheet(sheet)}
                        className="w-full min-h-[44px] flex items-center justify-between gap-3 px-2.5 py-2 rounded-xl hover:bg-slate-50 dark:hover:bg-stone-800 text-right transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-slate-900 dark:text-stone-100 truncate">
                            {sheet.title}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-stone-400 truncate">
                            {sheet.subject}
                            {sheet.unit ? ` · ${sheet.unit}` : ''}
                          </div>
                        </div>
                        <ArrowLeft className="w-4 h-4 text-slate-400 shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {matches.lessons.length > 0 && (
                <div className="p-2">
                  <div className="px-2.5 py-1.5 text-[11px] font-bold text-slate-500 dark:text-stone-400 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                    <span>دروس المنهاج ({matches.lessons.length})</span>
                  </div>
                  <div className="space-y-0.5">
                    {matches.lessons.map((lesson) => (
                      <button
                        key={lesson.id}
                        type="button"
                        onClick={() => onOpenLesson(lesson)}
                        className="w-full min-h-[44px] flex items-center justify-between gap-3 px-2.5 py-2 rounded-xl hover:bg-slate-50 dark:hover:bg-stone-800 text-right transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-slate-900 dark:text-stone-100 truncate">
                            {lesson.title}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-stone-400 truncate">
                            {lesson.subjectName} · {lesson.unitTitle}
                          </div>
                        </div>
                        <ArrowLeft className="w-4 h-4 text-slate-400 shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {matches.cards.length > 0 && (
                <div className="p-2">
                  <div className="px-2.5 py-1.5 text-[11px] font-bold text-slate-500 dark:text-stone-400 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                    <span>بطاقات الحفظ ({matches.cards.length})</span>
                  </div>
                  <div className="space-y-0.5">
                    {matches.cards.map((card) => (
                      <button
                        key={card.id}
                        type="button"
                        onClick={() => onOpenFlashcard(card)}
                        className="w-full min-h-[44px] flex items-center justify-between gap-3 px-2.5 py-2 rounded-xl hover:bg-slate-50 dark:hover:bg-stone-800 text-right transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-slate-900 dark:text-stone-100 truncate">
                            {card.front}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-stone-400 truncate">
                            {card.subject} · {card.back}
                          </div>
                        </div>
                        <ArrowLeft className="w-4 h-4 text-slate-400 shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
});
