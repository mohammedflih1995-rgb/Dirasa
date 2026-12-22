import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CheckCircle2,
  HelpCircle,
  Layers,
  AlertTriangle,
  Calendar,
  TrendingUp,
} from 'lucide-react';
import { AcademicYearType, StreamType } from '../types';
import { ACADEMIC_YEARS_LIST, getStreamLabel } from '../data/streamsData';
import { CHEATSHEETS_DATA } from '../data/cheatsheets';
import { FLASHCARDS_DATA, FlashcardItem } from '../data/flashcardsData';
import {
  getLast7DayKeys,
  readSavedMistakes,
  readUnitStats,
  readWeeklyLog,
} from '../utils/studyProgressStore';

interface WeeklyProgressReportProps {
  currentStream: StreamType;
  currentAcademicYear: AcademicYearType;
  onJumpToTab: (subTab: 'cheatsheets' | 'quiz_bank' | 'flashcards') => void;
}

const ARABIC_SHORT_DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

function readStringArray(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readCustomFlashcards(): FlashcardItem[] {
  try {
    const raw = localStorage.getItem('taleb_flashcards_custom');
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const WeeklyProgressReport: React.FC<WeeklyProgressReportProps> = React.memo(({
  currentStream,
  currentAcademicYear,
  onJumpToTab,
}) => {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const refresh = () => setTick((t) => t + 1);
    window.addEventListener('storage', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      window.removeEventListener('storage', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, []);

  const report = useMemo(() => {
    void tick;
    const completedSheets = new Set(readStringArray('taleb_completed_cheatsheets'));
    const masteredCards = new Set(readStringArray('taleb_flashcards_mastered'));
    const customCards = readCustomFlashcards();
    const mistakes = readSavedMistakes();
    const unitStats = readUnitStats();
    const weeklyLog = readWeeklyLog();
    const last7Days = getLast7DayKeys();

    // 1. Cheatsheets scoped to active level/stream
    const scopedSheets = CHEATSHEETS_DATA.filter((c) => {
      const matchesYear = !c.academicYears || c.academicYears.includes(currentAcademicYear);
      if (!matchesYear) return false;
      if (currentAcademicYear === '4am_bem') return !c.stream || c.stream.includes('middle_school');
      return !c.stream || c.stream.includes(currentStream);
    });

    // 2. Flashcards scoped to active level/stream (including user custom cards)
    const allCards = [...FLASHCARDS_DATA, ...customCards];
    const scopedCards = allCards.filter((card) => {
      if (!card.academicYears.includes(currentAcademicYear)) return false;
      if (currentAcademicYear === '4am_bem') return card.stream.includes('middle_school');
      return card.stream.includes(currentStream);
    });

    // 3. Build per-subject aggregation
    interface SubjectRow {
      subject: string;
      sheetsDone: number;
      sheetsTotal: number;
      cardsDone: number;
      cardsTotal: number;
      qcmAttempts: number;
      qcmCorrect: number;
      openMistakes: number;
      weeklyPoints: number;
    }

    const rowMap = new Map<string, SubjectRow>();
    const getRow = (subject: string): SubjectRow => {
      let r = rowMap.get(subject);
      if (!r) {
        r = {
          subject,
          sheetsDone: 0,
          sheetsTotal: 0,
          cardsDone: 0,
          cardsTotal: 0,
          qcmAttempts: 0,
          qcmCorrect: 0,
          openMistakes: 0,
          weeklyPoints: 0,
        };
        rowMap.set(subject, r);
      }
      return r;
    };

    for (const s of scopedSheets) {
      const r = getRow(s.subject);
      r.sheetsTotal += 1;
      if (completedSheets.has(s.id)) r.sheetsDone += 1;
    }

    for (const c of scopedCards) {
      const r = getRow(c.subject);
      r.cardsTotal += 1;
      if (masteredCards.has(c.id)) r.cardsDone += 1;
    }

    for (const u of Object.values(unitStats)) {
      const r = getRow(u.subject);
      r.qcmAttempts += u.attempts;
      r.qcmCorrect += u.correct;
    }

    for (const m of mistakes) {
      const r = getRow(m.subject);
      r.openMistakes += 1;
    }

    // 4. Last 7 days daily totals & weekly per-subject points
    const dailyTotals = last7Days.map((dayKey) => {
      const dayBuckets = weeklyLog[dayKey] || {};
      let total = 0;
      for (const [subj, b] of Object.entries(dayBuckets)) {
        const pts = b.qcmAnswered + b.cheatsheetsCompleted * 2 + b.flashcardsMastered;
        total += pts;
        if (pts > 0) {
          getRow(subj).weeklyPoints += pts;
        }
      }
      const [y, m, d] = dayKey.split('-').map(Number);
      const dt = new Date(y, m - 1, d);
      return {
        dayKey,
        label: ARABIC_SHORT_DAYS[dt.getDay()],
        shortDate: `${d}/${m}`,
        total,
      };
    });

    const maxDaily = Math.max(1, ...dailyTotals.map((d) => d.total));
    const activeDaysCount = dailyTotals.filter((d) => d.total > 0).length;

    const totalSheetsDone = scopedSheets.filter((s) => completedSheets.has(s.id)).length;
    const totalCardsDone = scopedCards.filter((c) => masteredCards.has(c.id)).length;
    const totalQcmAttempts = Object.values(unitStats).reduce((acc, u) => acc + u.attempts, 0);
    const totalQcmCorrect = Object.values(unitStats).reduce((acc, u) => acc + u.correct, 0);
    const totalWeeklyPoints = dailyTotals.reduce((acc, d) => acc + d.total, 0);

    const rows = Array.from(rowMap.values()).sort(
      (a, b) =>
        b.weeklyPoints - a.weeklyPoints ||
        b.openMistakes - a.openMistakes ||
        b.sheetsTotal + b.cardsTotal - (a.sheetsTotal + a.cardsTotal)
    );

    return {
      rows,
      dailyTotals,
      maxDaily,
      activeDaysCount,
      totalSheetsDone,
      totalSheetsCount: scopedSheets.length,
      totalCardsDone,
      totalCardsCount: scopedCards.length,
      totalQcmAttempts,
      totalQcmCorrect,
      totalMistakes: mistakes.length,
      totalWeeklyPoints,
    };
  }, [currentStream, currentAcademicYear, tick]);

  const yearLabel = ACADEMIC_YEARS_LIST.find((y) => y.id === currentAcademicYear)?.shortName || currentAcademicYear;
  const qcmOverallAcc =
    report.totalQcmAttempts > 0
      ? Math.round((report.totalQcmCorrect / report.totalQcmAttempts) * 100)
      : 0;

  return (
    <div className="space-y-5 animate-fade-in" dir="rtl">
      {/* Header Banner */}
      <div className="rounded-3xl border border-indigo-200 dark:border-indigo-800/60 bg-gradient-to-l from-indigo-50 via-white to-teal-50/70 dark:from-indigo-950/30 dark:via-stone-900 dark:to-teal-950/30 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              <span>تقريري الأسبوعي في كل مادة</span>
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-stone-300">
              ملخص مبسط لنشاطك خلال آخر 7 أيام وتقدمك الفعلي لمستوى <strong>{yearLabel}</strong> · <strong>{getStreamLabel(currentStream)}</strong>.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-stone-800 border border-indigo-200 dark:border-indigo-800 text-xs font-extrabold text-indigo-700 dark:text-indigo-300">
            <Calendar className="w-3.5 h-3.5" />
            <span>{report.activeDaysCount} / 7 أيام نشطة</span>
          </span>
        </div>

        {/* KPI Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="rounded-2xl bg-white/90 dark:bg-stone-800/80 border border-slate-200/70 dark:border-stone-700/60 p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 dark:text-stone-400">
              <BookOpen className="w-3.5 h-3.5 text-teal-600" />
              <span>الملخصات المكتملة</span>
            </div>
            <div className="text-xl font-black text-slate-900 dark:text-white">
              {report.totalSheetsDone} <span className="text-xs font-bold text-slate-400">/ {report.totalSheetsCount}</span>
            </div>
          </div>

          <div className="rounded-2xl bg-white/90 dark:bg-stone-800/80 border border-slate-200/70 dark:border-stone-700/60 p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 dark:text-stone-400">
              <HelpCircle className="w-3.5 h-3.5 text-emerald-600" />
              <span>دقة بنك QCM</span>
            </div>
            <div className="text-xl font-black text-emerald-700 dark:text-emerald-300">
              {qcmOverallAcc}%{' '}
              <span className="text-xs font-bold text-slate-400">({report.totalQcmAttempts} سؤال)</span>
            </div>
          </div>

          <div className="rounded-2xl bg-white/90 dark:bg-stone-800/80 border border-slate-200/70 dark:border-stone-700/60 p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 dark:text-stone-400">
              <Layers className="w-3.5 h-3.5 text-amber-600" />
              <span>بطاقات الحفظ</span>
            </div>
            <div className="text-xl font-black text-amber-700 dark:text-amber-300">
              {report.totalCardsDone} <span className="text-xs font-bold text-slate-400">/ {report.totalCardsCount}</span>
            </div>
          </div>

          <div className="rounded-2xl bg-white/90 dark:bg-stone-800/80 border border-slate-200/70 dark:border-stone-700/60 p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 dark:text-stone-400">
              <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
              <span>أخطاء تحتاج مراجعة</span>
            </div>
            <div className="text-xl font-black text-rose-700 dark:text-rose-300">
              {report.totalMistakes}
            </div>
          </div>
        </div>
      </div>

      {/* 7-Day Activity Strip */}
      <div className="rounded-3xl border border-slate-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-teal-600" />
            <span>وتيرة المراجعة خلال آخر 7 أيام</span>
          </h4>
          <span className="text-[11px] font-bold text-slate-500 dark:text-stone-400">
            مجموع نقاط الأسبوع: <strong className="text-teal-600 dark:text-teal-400">{report.totalWeeklyPoints}</strong>
          </span>
        </div>

        <div className="grid grid-cols-7 gap-2 items-end h-28 pt-2">
          {report.dailyTotals.map((day) => {
            const pct = day.total > 0 ? Math.max(14, Math.round((day.total / report.maxDaily) * 100)) : 6;
            return (
              <div key={day.dayKey} className="flex flex-col items-center gap-1.5 h-full justify-end">
                <span className="text-[10px] font-black text-slate-500 dark:text-stone-400 tabular-nums">
                  {day.total > 0 ? day.total : '—'}
                </span>
                <div className="w-full max-w-[36px] h-16 rounded-xl bg-slate-100 dark:bg-stone-800 flex items-end overflow-hidden">
                  <div
                    className={`w-full rounded-xl transition-all duration-300 ${
                      day.total > 0 ? 'bg-gradient-to-t from-teal-600 to-indigo-500' : 'bg-slate-200 dark:bg-stone-700'
                    }`}
                    style={{ height: `${pct}%` }}
                  />
                </div>
                <span className="text-[10px] font-bold text-slate-700 dark:text-stone-300 truncate max-w-full">
                  {day.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Per-Subject Breakdown */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
            تقدمك حسب كل مادة ({report.rows.length})
          </h4>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => onJumpToTab('cheatsheets')}
              className="px-2.5 py-1 rounded-lg bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 text-[11px] font-bold cursor-pointer"
            >
              فتح الملخصات
            </button>
            <button
              type="button"
              onClick={() => onJumpToTab('quiz_bank')}
              className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold cursor-pointer"
            >
              بنك QCM
            </button>
            <button
              type="button"
              onClick={() => onJumpToTab('flashcards')}
              className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 text-[11px] font-bold cursor-pointer"
            >
              البطاقات
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {report.rows.map((row) => {
            const totalItems = row.sheetsTotal + row.cardsTotal;
            const doneItems = row.sheetsDone + row.cardsDone;
            const overallPct = totalItems > 0 ? Math.round((doneItems / totalItems) * 100) : 0;
            const qcmAcc = row.qcmAttempts > 0 ? Math.round((row.qcmCorrect / row.qcmAttempts) * 100) : null;

            return (
              <div
                key={row.subject}
                className="rounded-2xl border border-slate-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h5 className="text-sm font-black text-slate-900 dark:text-white truncate">
                      {row.subject}
                    </h5>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[10px] font-bold">
                      {row.weeklyPoints > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300">
                          +{row.weeklyPoints} هذا الأسبوع
                        </span>
                      )}
                      {row.openMistakes > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300">
                          {row.openMistakes} خطأ مفتوح
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="text-xs font-black px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-stone-800 text-slate-700 dark:text-stone-200 shrink-0">
                    {overallPct}%
                  </span>
                </div>

                <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-stone-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-l from-teal-500 to-emerald-500 transition-all"
                    style={{ width: `${overallPct}%` }}
                  />
                </div>

                <div className="grid grid-cols-3 gap-2 text-[11px] font-bold pt-0.5">
                  <div className="rounded-xl bg-slate-50 dark:bg-stone-800/70 p-2 text-center">
                    <div className="text-slate-900 dark:text-white font-black">
                      {row.sheetsDone}/{row.sheetsTotal}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-stone-400">ملخصات</div>
                  </div>
                  <div className="rounded-xl bg-slate-50 dark:bg-stone-800/70 p-2 text-center">
                    <div className="text-slate-900 dark:text-white font-black">
                      {qcmAcc !== null ? `${qcmAcc}%` : '—'}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-stone-400">
                      QCM ({row.qcmAttempts})
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-50 dark:bg-stone-800/70 p-2 text-center">
                    <div className="text-slate-900 dark:text-white font-black">
                      {row.cardsDone}/{row.cardsTotal}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-stone-400">بطاقات</div>
                  </div>
                </div>

                {overallPct === 100 && row.openMistakes === 0 && totalItems > 0 && (
                  <div className="flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>ممتاز! أكملت كل الملخصات والبطاقات في هذه المادة</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
});
