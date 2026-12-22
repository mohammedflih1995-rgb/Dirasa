import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  RotateCcw,
  Trophy,
  Sparkles,
  Brain,
  BookOpen,
  ArrowLeft,
  Filter,
  ChevronDown,
  ChevronUp,
  WifiOff,
  Award,
  Timer,
  Layers,
  AlertTriangle,
  TrendingDown,
  Trash2,
  ClipboardCheck,
  Eye,
  EyeOff,
  Clock,
} from 'lucide-react';
import { MathRenderer } from './MathRenderer';
import { QCM_BANK, QCM_DIFFICULTY_LABELS, QcmDifficulty, QcmQuestion } from '../data/qcmBank';
import { SOLVED_EXERCISES, type SolvedExercise } from '../data/solvedExercises';
import { AcademicYearType, StreamType } from '../types';
import { ACADEMIC_YEARS_LIST, getStreamLabel } from '../data/streamsData';
import { spacedRepetitionService } from '../utils/spacedRepetitionService';
import { loadUserAppData, saveUserAppData } from '../services/firestoreService';
import { soundEngine } from '../utils/audio';
import {
  SavedMistakeRecord,
  UnitStatRecord,
  readSavedMistakes,
  writeSavedMistakes,
  readUnitStats,
  recordQcmSessionOutcome,
} from '../utils/studyProgressStore';
import { computeRevisionPriority, getSubjectCoefficient } from '../utils/subjectCoefficients';

function getOfficialMention(scoreOutOf20: number): { label: string; colorClass: string } {
  if (scoreOutOf20 >= 18) return { label: 'ممتاز', colorClass: 'text-emerald-700 dark:text-emerald-300' };
  if (scoreOutOf20 >= 16) return { label: 'جيد جداً', colorClass: 'text-teal-700 dark:text-teal-300' };
  if (scoreOutOf20 >= 14) return { label: 'جيد', colorClass: 'text-indigo-700 dark:text-indigo-300' };
  if (scoreOutOf20 >= 12) return { label: 'قريب من الجيد', colorClass: 'text-sky-700 dark:text-sky-300' };
  if (scoreOutOf20 >= 10) return { label: 'متوسط (ناجح)', colorClass: 'text-amber-700 dark:text-amber-300' };
  return { label: 'يحتاج تعزيزاً', colorClass: 'text-rose-700 dark:text-rose-300' };
}

interface OfflineQuizBankProps {
  currentStream: StreamType;
  currentAcademicYear: AcademicYearType;
  onOpenCheatsheet?: (subject: string, unit: string) => void;
  onOpenFlashcards?: (subject: string) => void;
}

interface QcmStats {
  totalAnswered: number;
  totalCorrect: number;
  bestPercent: number;
  completedSessions: number;
}

const QCM_STATS_KEY = 'taleb_qcm_stats';

const DEFAULT_STATS: QcmStats = {
  totalAnswered: 0,
  totalCorrect: 0,
  bestPercent: 0,
  completedSessions: 0,
};

function readLocalStats(): QcmStats {
  try {
    const raw = localStorage.getItem(QCM_STATS_KEY);
    if (!raw) return DEFAULT_STATS;
    const parsed = JSON.parse(raw);
    return {
      totalAnswered: Number(parsed?.totalAnswered) || 0,
      totalCorrect: Number(parsed?.totalCorrect) || 0,
      bestPercent: Number(parsed?.bestPercent) || 0,
      completedSessions: Number(parsed?.completedSessions) || 0,
    };
  } catch {
    return DEFAULT_STATS;
  }
}

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const OfflineQuizBank: React.FC<OfflineQuizBankProps> = React.memo(({
  currentStream,
  currentAcademicYear,
  onOpenCheatsheet,
  onOpenFlashcards,
}) => {
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [selectedUnit, setSelectedUnit] = useState<string>('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState<'all' | QcmDifficulty>('all');
  const [overrideLevel, setOverrideLevel] = useState<AcademicYearType | null>(null);
  const [showLevelSwitcher, setShowLevelSwitcher] = useState(false);

  // Timed Mock Exam configuration
  const [isTimedMode, setIsTimedMode] = useState(false);
  const [timerMinutes, setTimerMinutes] = useState<number>(10); // 0 = auto (1 min/question)

  const [sessionQuestions, setSessionQuestions] = useState<QcmQuestion[] | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Array<{ question: QcmQuestion; picked: number; correct: boolean }>>([]);
  const [showResult, setShowResult] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [timeLeftSec, setTimeLeftSec] = useState<number | null>(null);
  const [sessionDurationSec, setSessionDurationSec] = useState<number>(0);
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [addedToSr, setAddedToSr] = useState(false);
  const [lobbyMode, setLobbyMode] = useState<'quiz' | 'mistakes' | 'weak_units' | 'solved'>('quiz');
  const [examSizeLimit, setExamSizeLimit] = useState<number>(0); // 0 = all filtered questions
  const [revealedExerciseIds, setRevealedExerciseIds] = useState<string[]>([]);
  const [solvedFilterKind, setSolvedFilterKind] = useState<'all' | 'exercise' | 'situation'>('all');
  const [solvedFilterSubject, setSolvedFilterSubject] = useState<string>('all');
  const [savedMistakes, setSavedMistakes] = useState<SavedMistakeRecord[]>(() => readSavedMistakes());
  const [unitStatsMap, setUnitStatsMap] = useState<Record<string, UnitStatRecord>>(() => readUnitStats());
  const [weakSortMode, setWeakSortMode] = useState<'priority' | 'accuracy'>('priority');
  const [confirmClearMistakes, setConfirmClearMistakes] = useState(false);
  const [stats, setStats] = useState<QcmStats>(() => readLocalStats());
  const answersRef = useRef(answers);
  answersRef.current = answers;

  const effectiveYear = overrideLevel || currentAcademicYear;

  useEffect(() => {
    setOverrideLevel(null);
    setSelectedSubject('all');
    setSelectedUnit('all');
    setSessionQuestions(null);
    setShowResult(false);
    setTimeLeftSec(null);
  }, [currentAcademicYear, currentStream]);

  useEffect(() => {
    loadUserAppData<Record<string, any>>('progress')
      .then((remote) => {
        if (remote?.qcmStats && typeof remote.qcmStats === 'object') {
          const local = readLocalStats();
          const merged: QcmStats = {
            totalAnswered: Math.max(local.totalAnswered, Number(remote.qcmStats.totalAnswered) || 0),
            totalCorrect: Math.max(local.totalCorrect, Number(remote.qcmStats.totalCorrect) || 0),
            bestPercent: Math.max(local.bestPercent, Number(remote.qcmStats.bestPercent) || 0),
            completedSessions: Math.max(local.completedSessions, Number(remote.qcmStats.completedSessions) || 0),
          };
          setStats(merged);
          try {
            localStorage.setItem(QCM_STATS_KEY, JSON.stringify(merged));
          } catch {}
        }
      })
      .catch(() => {});
  }, []);

  const persistStats = (next: QcmStats) => {
    setStats(next);
    try {
      localStorage.setItem(QCM_STATS_KEY, JSON.stringify(next));
    } catch {}
    loadUserAppData<Record<string, any>>('progress')
      .then((existing) => saveUserAppData('progress', { ...(existing || {}), qcmStats: next }))
      .catch(() => {});
  };

  // Countdown timer for Mock Exam Mode
  useEffect(() => {
    if (!sessionQuestions || showResult || timeLeftSec === null) return;
    if (timeLeftSec <= 0) {
      const answeredIds = new Set(answersRef.current.map((a) => a.question.id));
      const finalAnswers = [
        ...answersRef.current,
        ...sessionQuestions
          .filter((q) => !answeredIds.has(q.id))
          .map((q) => ({ question: q, picked: -1, correct: false })),
      ];
      setAnswers(finalAnswers);
      recordQcmSessionOutcome(
        finalAnswers.map((a) => ({
          questionId: a.question.id,
          subject: a.question.subject,
          unit: a.question.unit,
          picked: a.picked,
          correct: a.correct,
        }))
      );
      setSavedMistakes(readSavedMistakes());
      setUnitStatsMap(readUnitStats());
      const correctCount = finalAnswers.filter((a) => a.correct).length;
      const pct = Math.round((correctCount / sessionQuestions.length) * 100);
      persistStats({
        totalAnswered: stats.totalAnswered + sessionQuestions.length,
        totalCorrect: stats.totalCorrect + correctCount,
        bestPercent: Math.max(stats.bestPercent, pct),
        completedSessions: stats.completedSessions + 1,
      });
      setElapsedSec(sessionDurationSec);
      setTimedOut(true);
      setShowResult(true);
      soundEngine.playSoftClick();
      return;
    }

    const id = setTimeout(() => {
      setTimeLeftSec((prev) => (prev === null ? null : Math.max(0, prev - 1)));
    }, 1000);
    return () => clearTimeout(id);
  }, [sessionQuestions, showResult, timeLeftSec, sessionDurationSec]);

  const levelQuestions = useMemo(() => {
    return QCM_BANK.filter((q) => {
      if (!q.academicYears.includes(effectiveYear)) return false;
      if (overrideLevel) return true;
      return q.stream.includes(currentStream);
    });
  }, [effectiveYear, currentStream, overrideLevel]);

  const subjectCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const q of levelQuestions) {
      map.set(q.subject, (map.get(q.subject) || 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [levelQuestions]);

  const availableUnits = useMemo(() => {
    const map = new Map<string, number>();
    const source = selectedSubject === 'all'
      ? levelQuestions
      : levelQuestions.filter((q) => q.subject === selectedSubject);
    for (const q of source) {
      map.set(q.unit, (map.get(q.unit) || 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [levelQuestions, selectedSubject]);

  const filteredQuestions = useMemo(() => {
    return levelQuestions.filter((q) => {
      if (selectedSubject !== 'all' && q.subject !== selectedSubject) return false;
      if (selectedUnit !== 'all' && q.unit !== selectedUnit) return false;
      if (selectedDifficulty !== 'all' && q.difficulty !== selectedDifficulty) return false;
      return true;
    });
  }, [levelQuestions, selectedSubject, selectedUnit, selectedDifficulty]);

  const startQuiz = (list: QcmQuestion[], maxQuestions?: number) => {
    if (list.length === 0) return;
    const baseShuffled = [...list].sort(() => Math.random() - 0.5);
    const limit = typeof maxQuestions === 'number' && maxQuestions > 0 ? maxQuestions : 0;
    const shuffled = limit > 0 ? baseShuffled.slice(0, Math.min(limit, baseShuffled.length)) : baseShuffled;
    const totalSec = isTimedMode
      ? (timerMinutes === 0 ? shuffled.length * 60 : timerMinutes * 60)
      : 0;
    setSessionQuestions(shuffled);
    setCurrentIndex(0);
    setSelectedOption(null);
    setAnswers([]);
    setShowResult(false);
    setTimedOut(false);
    setAddedToSr(false);
    setSessionDurationSec(totalSec);
    setTimeLeftSec(isTimedMode ? totalSec : null);
    setElapsedSec(0);
  };

  const levelSolvedExercises = useMemo(() => {
    return SOLVED_EXERCISES.filter((ex) => {
      if (!ex.academicYears.includes(effectiveYear)) return false;
      if (overrideLevel) return true;
      return ex.stream.includes(currentStream);
    });
  }, [effectiveYear, currentStream, overrideLevel]);

  const solvedSubjects = useMemo(() => {
    return Array.from(new Set(levelSolvedExercises.map((e) => e.subject)));
  }, [levelSolvedExercises]);

  const filteredSolvedExercises = useMemo(() => {
    return levelSolvedExercises.filter((ex) => {
      if (solvedFilterKind !== 'all' && ex.kind !== solvedFilterKind) return false;
      if (solvedFilterSubject !== 'all' && ex.subject !== solvedFilterSubject) return false;
      return true;
    });
  }, [levelSolvedExercises, solvedFilterKind, solvedFilterSubject]);

  const toggleRevealExercise = (id: string) => {
    setRevealedExerciseIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSelectOption = (optIndex: number) => {
    if (!sessionQuestions || selectedOption !== null) return;
    const q = sessionQuestions[currentIndex];
    const isCorrect = optIndex === q.correctIndex;
    setSelectedOption(optIndex);
    setAnswers((prev) => [...prev, { question: q, picked: optIndex, correct: isCorrect }]);
    if (isCorrect) {
      soundEngine.playSuccessPing();
    } else {
      soundEngine.playSoftClick();
    }
  };

  const handleNext = () => {
    if (!sessionQuestions) return;
    if (currentIndex + 1 < sessionQuestions.length) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOption(null);
    } else {
      recordQcmSessionOutcome(
        answers.map((a) => ({
          questionId: a.question.id,
          subject: a.question.subject,
          unit: a.question.unit,
          picked: a.picked,
          correct: a.correct,
        }))
      );
      setSavedMistakes(readSavedMistakes());
      setUnitStatsMap(readUnitStats());
      const correctCount = answers.filter((a) => a.correct).length;
      const pct = Math.round((correctCount / sessionQuestions.length) * 100);
      persistStats({
        totalAnswered: stats.totalAnswered + sessionQuestions.length,
        totalCorrect: stats.totalCorrect + correctCount,
        bestPercent: Math.max(stats.bestPercent, pct),
        completedSessions: stats.completedSessions + 1,
      });
      if (timeLeftSec !== null) {
        setElapsedSec(Math.max(0, sessionDurationSec - timeLeftSec));
      }
      setTimeLeftSec(null);
      setShowResult(true);
    }
  };

  const wrongQuestions = answers.filter((a) => !a.correct).map((a) => a.question);

  const handleAddWrongToSpacedRepetition = () => {
    if (wrongQuestions.length === 0 || addedToSr) return;
    for (const q of wrongQuestions) {
      const cleanQuestion = q.question.replace(/\$/g, '').slice(0, 90);
      spacedRepetitionService.addItem(
        q.subject,
        `سؤال QCM (${q.unit}): ${cleanQuestion}`,
        `الإجابة الصحيحة: ${q.options[q.correctIndex].replace(/\$/g, '')} — ${q.explanation.replace(/\$/g, '')}`,
        'revision'
      );
    }
    setAddedToSr(true);
  };

  const yearLabel = ACADEMIC_YEARS_LIST.find((y) => y.id === effectiveYear)?.name || effectiveYear;

  const questionById = useMemo(() => {
    const map = new Map<string, QcmQuestion>();
    for (const q of QCM_BANK) map.set(q.id, q);
    return map;
  }, []);

  const enrichedMistakes = useMemo(() => {
    return savedMistakes
      .map((rec) => {
        const q = questionById.get(rec.questionId);
        return q ? { record: rec, question: q } : null;
      })
      .filter((x): x is { record: SavedMistakeRecord; question: QcmQuestion } => Boolean(x));
  }, [savedMistakes, questionById]);

  const rankedUnits = useMemo(() => {
    return Object.values(unitStatsMap)
      .filter((u) => u.attempts > 0)
      .map((u) => {
        const accuracy = Math.round((u.correct / u.attempts) * 100);
        const priority = computeRevisionPriority(u.subject, accuracy, effectiveYear, currentStream);
        return {
          ...u,
          accuracy,
          priority,
        };
      })
      .sort((a, b) => {
        if (weakSortMode === 'priority') {
          return (
            b.priority.priorityScore - a.priority.priorityScore ||
            a.accuracy - b.accuracy ||
            b.attempts - a.attempts
          );
        }
        return a.accuracy - b.accuracy || b.attempts - a.attempts;
      });
  }, [unitStatsMap, effectiveYear, currentStream, weakSortMode]);

  const handleRemoveMistake = (questionId: string) => {
    const next = savedMistakes.filter((m) => m.questionId !== questionId);
    writeSavedMistakes(next);
    setSavedMistakes(next);
    soundEngine.playSoftClick();
  };

  const handleClearAllMistakes = () => {
    writeSavedMistakes([]);
    setSavedMistakes([]);
    setConfirmClearMistakes(false);
    soundEngine.playSoftClick();
  };

  // RESULT VIEW
  if (sessionQuestions && showResult) {
    const correctCount = answers.filter((a) => a.correct).length;
    const total = sessionQuestions.length;
    const percent = Math.round((correctCount / total) * 100);

    return (
      <div className="space-y-5 animate-fade-in" dir="rtl">
        <div className="rounded-3xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-900 p-6 sm:p-8 text-center shadow-sm space-y-5">
          <div className={`w-16 h-16 mx-auto rounded-2xl flex items-center justify-center shadow-md ${percent >= 70 ? 'bg-emerald-500 text-white' : percent >= 40 ? 'bg-amber-500 text-white' : 'bg-rose-500 text-white'}`}>
            <Trophy className="w-8 h-8" />
          </div>

          <div>
            {timedOut && (
              <span className="inline-flex items-center gap-1 px-3 py-1 mb-2 rounded-full bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-xs font-bold">
                <Timer className="w-3.5 h-3.5" />
                <span>انتهى وقت الامتحان التجريبي وتم التسليم تلقائياً</span>
              </span>
            )}
            <h3 className="text-2xl font-black text-slate-900 dark:text-white tabular-nums">
              نتيجتك: {correctCount} / {total} ({percent}%)
            </h3>
            {(() => {
              const score20 = Math.round(((correctCount / total) * 20) * 100) / 100;
              const mention = getOfficialMention(score20);
              const uniqueSubjects = Array.from(new Set(sessionQuestions.map((q) => q.subject)));
              const isSingleSubject = uniqueSubjects.length === 1;
              const coef = isSingleSubject
                ? getSubjectCoefficient(uniqueSubjects[0], effectiveYear, currentStream)
                : null;
              const weightedScore = coef ? Math.round(score20 * coef * 100) / 100 : null;
              const maxWeighted = coef ? coef * 20 : null;
              return (
                <div className="mt-4 pt-4 border-t border-slate-200 dark:border-stone-800 grid grid-cols-2 sm:grid-cols-3 gap-4 max-w-xl mx-auto text-center">
                  <div>
                    <div className="text-[11px] font-bold text-slate-500 dark:text-stone-400">التنقيط الرسمي</div>
                    <div className="text-xl font-black text-slate-900 dark:text-white tabular-nums mt-0.5">
                      {score20} / 20
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-slate-500 dark:text-stone-400">التقدير</div>
                    <div className={`text-base font-black mt-1 ${mention.colorClass}`}>
                      {mention.label}
                    </div>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <div className="text-[11px] font-bold text-slate-500 dark:text-stone-400">
                      {coef ? `بالضرب في المعامل (${coef})` : 'متعدد المواد'}
                    </div>
                    <div className="text-xl font-black text-teal-700 dark:text-teal-300 tabular-nums mt-0.5">
                      {weightedScore !== null && maxWeighted !== null
                        ? `${weightedScore} / ${maxWeighted}`
                        : `${percent}%`}
                    </div>
                  </div>
                </div>
              );
            })()}
            {sessionDurationSec > 0 && (
              <p className="text-xs font-bold text-indigo-600 dark:text-indigo-300 mt-3 tabular-nums">
                الوقت المستغرق: {formatClock(elapsedSec)} من أصل {formatClock(sessionDurationSec)}
              </p>
            )}
            <p className="text-sm text-slate-600 dark:text-stone-300 mt-2">
              {percent >= 80
                ? 'أداء رائع ومتمكّن! حافظ على هذا المستوى للامتحان الرسمي.'
                : percent >= 50
                ? 'بداية ممتازة! راجع الأسئلة الخاطئة أدناه لتثبيت المفاهيم.'
                : 'لا بأس أبداً — الأخطاء هي أفضل طريقة للتعلّم. أعد المحاولة على الأخطاء الآن.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            {wrongQuestions.length > 0 && (
              <button
                type="button"
                onClick={() => startQuiz(wrongQuestions)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold cursor-pointer transition"
              >
                <RotateCcw className="w-4 h-4" />
                <span>إعادة الأخطاء فقط ({wrongQuestions.length})</span>
              </button>
            )}

            {wrongQuestions.length > 0 && (
              <button
                type="button"
                disabled={addedToSr}
                onClick={handleAddWrongToSpacedRepetition}
                className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer ${
                  addedToSr
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 cursor-default'
                    : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                }`}
              >
                <Brain className="w-4 h-4" />
                <span>{addedToSr ? 'تمت الإضافة للمراجعة المتباعدة ✓' : 'أضف الأخطاء للمراجعة المتباعدة'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setSessionQuestions(null)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-800 text-slate-800 dark:text-stone-100 text-sm font-bold hover:bg-slate-100 dark:hover:bg-stone-700 cursor-pointer transition"
            >
              <BookOpen className="w-4 h-4" />
              <span>العودة لبنك الأسئلة</span>
            </button>
          </div>
        </div>

        {/* Review list */}
        <div className="space-y-3">
          {answers.map((item, idx) => (
            <div
              key={item.question.id + '-' + idx}
              className={`rounded-2xl border p-4 space-y-2 ${
                item.correct
                  ? 'border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/40 dark:bg-emerald-950/20'
                  : 'border-rose-200 dark:border-rose-800/60 bg-rose-50/40 dark:bg-rose-950/20'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="text-sm font-bold text-slate-900 dark:text-white leading-relaxed">
                  <span className="text-xs text-slate-500 ml-1">س{idx + 1}:</span>
                  <MathRenderer content={item.question.question} />
                </div>
                {item.correct ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                ) : (
                  <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                )}
              </div>
              {!item.correct && (
                <div className="text-xs text-rose-700 dark:text-rose-300">
                  {item.picked >= 0 ? (
                    <>
                      إجابتك: <MathRenderer content={item.question.options[item.picked]} />
                    </>
                  ) : (
                    <span>لم تتم الإجابة قبل انتهاء الوقت</span>
                  )}
                </div>
              )}
              <div className="text-xs text-emerald-800 dark:text-emerald-300 font-semibold">
                الصحيح: <MathRenderer content={item.question.options[item.question.correctIndex]} />
              </div>
              <div className="text-xs text-slate-600 dark:text-stone-300 leading-relaxed pt-1 border-t border-slate-200/60 dark:border-stone-700/60">
                <MathRenderer content={item.question.explanation} />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ACTIVE QUIZ VIEW
  if (sessionQuestions) {
    const q = sessionQuestions[currentIndex];
    const diffMeta = QCM_DIFFICULTY_LABELS[q.difficulty];
    const progressPct = Math.round(((currentIndex + (selectedOption !== null ? 1 : 0)) / sessionQuestions.length) * 100);
    const isUrgent = timeLeftSec !== null && timeLeftSec <= 60;

    return (
      <div className="space-y-4 animate-fade-in" dir="rtl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setSessionQuestions(null);
              setTimeLeftSec(null);
            }}
            className="text-xs font-bold text-slate-600 dark:text-stone-300 hover:text-teal-600 flex items-center gap-1 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>خروج من الجلسة</span>
          </button>

          <div className="flex items-center gap-3">
            {timeLeftSec !== null && (
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl font-mono text-xs font-black border ${
                  isUrgent
                    ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-300 animate-pulse'
                    : 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
                }`}
              >
                <Timer className="w-3.5 h-3.5" />
                <span>{formatClock(timeLeftSec)}</span>
              </span>
            )}
            <span className="text-xs font-extrabold text-slate-700 dark:text-stone-200">
              السؤال {currentIndex + 1} من {sessionQuestions.length}
            </span>
          </div>
        </div>

        <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-stone-800 overflow-hidden">
          <div
            className="h-full bg-gradient-to-l from-teal-500 to-indigo-500 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="rounded-3xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-900 p-5 sm:p-7 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
            <span className="px-2.5 py-1 rounded-lg bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
              {q.subject}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-stone-800 text-slate-700 dark:text-stone-300">
              {q.unit}
            </span>
            <span className={`px-2.5 py-1 rounded-lg ${diffMeta.color}`}>
              {diffMeta.label}
            </span>
          </div>

          <div className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white leading-relaxed">
            <MathRenderer content={q.question} />
          </div>

          <div className="grid grid-cols-1 gap-2.5">
            {q.options.map((opt, idx) => {
              const isPicked = selectedOption === idx;
              const isRight = idx === q.correctIndex;
              let classes =
                'border-slate-200 dark:border-stone-700 bg-slate-50/70 dark:bg-stone-800/60 hover:border-teal-400 hover:bg-teal-50/40 dark:hover:bg-teal-950/30 text-slate-800 dark:text-stone-100';

              if (selectedOption !== null) {
                if (isRight) {
                  classes = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200';
                } else if (isPicked && !isRight) {
                  classes = 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200';
                } else {
                  classes = 'border-slate-200/60 dark:border-stone-800 bg-slate-50/40 dark:bg-stone-900/40 text-slate-400 dark:text-stone-500';
                }
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={selectedOption !== null}
                  onClick={() => handleSelectOption(idx)}
                  className={`w-full text-right p-3.5 sm:p-4 rounded-2xl border-2 transition-all flex items-center justify-between gap-3 ${classes} ${selectedOption === null ? 'cursor-pointer' : 'cursor-default'}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-white/80 dark:bg-stone-900/70 border border-current/20 flex items-center justify-center text-xs font-black shrink-0">
                      {['أ', 'ب', 'ج', 'د'][idx]}
                    </span>
                    <div className="text-sm font-bold leading-relaxed min-w-0">
                      <MathRenderer content={opt} />
                    </div>
                  </div>
                  {selectedOption !== null && isRight && <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />}
                  {selectedOption !== null && isPicked && !isRight && <XCircle className="w-5 h-5 text-rose-600 shrink-0" />}
                </button>
              );
            })}
          </div>

          {selectedOption !== null && (
            <div className={`rounded-2xl p-4 border space-y-1.5 ${selectedOption === q.correctIndex ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800' : 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800'}`}>
              <div className="text-xs font-black flex items-center gap-1.5 text-slate-800 dark:text-white">
                <Sparkles className="w-4 h-4 text-teal-600" />
                <span>{selectedOption === q.correctIndex ? 'إجابة صحيحة! أحسنت' : 'شرح الإجابة الصحيحة'}</span>
              </div>
              <div className="text-xs sm:text-sm text-slate-700 dark:text-stone-200 leading-relaxed">
                <MathRenderer content={q.explanation} />
              </div>
            </div>
          )}

          {selectedOption !== null && (
            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-bold shadow-sm cursor-pointer transition"
              >
                <span>{currentIndex + 1 < sessionQuestions.length ? 'السؤال التالي' : 'عرض النتيجة النهائية'}</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // LOBBY VIEW
  return (
    <div className="space-y-5 animate-fade-in" dir="rtl">
      {/* Header Banner */}
      <div className="rounded-3xl border border-teal-200 dark:border-teal-800/60 bg-gradient-to-l from-teal-50 via-white to-indigo-50/70 dark:from-teal-950/40 dark:via-stone-900 dark:to-indigo-950/30 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
                بنك الأسئلة السريعة والامتحان التجريبي (QCM)
              </h3>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-[11px] font-bold">
                <WifiOff className="w-3 h-3" />
                <span>يعمل دون إنترنت</span>
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-stone-300">
              مضبوط تلقائياً لمستواك: <strong>{yearLabel}</strong>
              {!overrideLevel && (
                <>
                  {' · '}
                  <strong>{getStreamLabel(currentStream)}</strong>
                </>
              )}
              {' '}({levelQuestions.length} سؤالاً جاهزاً موزعة على الوحدات).
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowLevelSwitcher((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-xs font-bold text-slate-700 dark:text-stone-200 cursor-pointer shrink-0 self-start sm:self-center"
          >
            <Filter className="w-3.5 h-3.5 text-teal-600" />
            <span>تصفح مستوى آخر</span>
            {showLevelSwitcher ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {showLevelSwitcher && (
          <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-200/70 dark:border-stone-700/60">
            {ACADEMIC_YEARS_LIST.map((yr) => {
              const active = effectiveYear === yr.id;
              return (
                <button
                  key={yr.id}
                  type="button"
                  onClick={() => {
                    setOverrideLevel(yr.id === currentAcademicYear ? null : yr.id);
                    setSelectedSubject('all');
                    setSelectedUnit('all');
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition ${
                    active
                      ? 'bg-teal-600 text-white'
                      : 'bg-white dark:bg-stone-800 border border-slate-200 dark:border-stone-700 text-slate-700 dark:text-stone-200'
                  }`}
                >
                  {yr.shortName}
                </button>
              );
            })}
          </div>
        )}

        {/* Quick stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
          <div className="rounded-2xl bg-white/80 dark:bg-stone-800/70 border border-slate-200/70 dark:border-stone-700/60 p-3 text-center">
            <div className="text-lg font-black text-teal-700 dark:text-teal-300">{stats.totalAnswered}</div>
            <div className="text-[11px] font-bold text-slate-500 dark:text-stone-400">سؤال أجبت عنه</div>
          </div>
          <div className="rounded-2xl bg-white/80 dark:bg-stone-800/70 border border-slate-200/70 dark:border-stone-700/60 p-3 text-center">
            <div className="text-lg font-black text-emerald-700 dark:text-emerald-300">
              {stats.totalAnswered > 0 ? Math.round((stats.totalCorrect / stats.totalAnswered) * 100) : 0}%
            </div>
            <div className="text-[11px] font-bold text-slate-500 dark:text-stone-400">نسبة الدقة</div>
          </div>
          <div className="rounded-2xl bg-white/80 dark:bg-stone-800/70 border border-slate-200/70 dark:border-stone-700/60 p-3 text-center">
            <div className="text-lg font-black text-indigo-700 dark:text-indigo-300 flex items-center justify-center gap-1">
              <Award className="w-4 h-4" />
              <span>{stats.bestPercent}%</span>
            </div>
            <div className="text-[11px] font-bold text-slate-500 dark:text-stone-400">أفضل نتيجة</div>
          </div>
          <button
            type="button"
            onClick={() => setLobbyMode('mistakes')}
            className="rounded-2xl bg-rose-50/90 dark:bg-rose-950/30 border border-rose-200/70 dark:border-rose-800/60 p-3 text-center cursor-pointer hover:border-rose-400 transition"
          >
            <div className="text-lg font-black text-rose-700 dark:text-rose-300">{enrichedMistakes.length}</div>
            <div className="text-[11px] font-bold text-rose-600/80 dark:text-rose-300/80">أخطاء محفوظة</div>
          </button>
        </div>
      </div>

      {/* Lobby Mode Switcher */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setLobbyMode('quiz')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
            lobbyMode === 'quiz'
              ? 'bg-teal-600 text-white shadow-sm'
              : 'bg-white dark:bg-stone-800 border border-slate-200 dark:border-stone-700 text-slate-700 dark:text-stone-200'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>بدء اختبار أو امتحان</span>
        </button>
        <button
          type="button"
          onClick={() => setLobbyMode('mistakes')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
            lobbyMode === 'mistakes'
              ? 'bg-rose-600 text-white shadow-sm'
              : 'bg-white dark:bg-stone-800 border border-slate-200 dark:border-stone-700 text-slate-700 dark:text-stone-200'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>دفتر الأخطاء الدائم ({enrichedMistakes.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setLobbyMode('weak_units')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-xl text-xs font-bold transition cursor-pointer ${
            lobbyMode === 'weak_units'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'bg-white dark:bg-stone-800 border border-slate-200 dark:border-stone-700 text-slate-700 dark:text-stone-200'
          }`}
        >
          <TrendingDown className="w-3.5 h-3.5" />
          <span>أضعف الوحدات ({rankedUnits.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setLobbyMode('solved')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-xl text-xs font-bold transition cursor-pointer ${
            lobbyMode === 'solved'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-white dark:bg-stone-800 border border-slate-200 dark:border-stone-700 text-slate-700 dark:text-stone-200'
          }`}
        >
          <ClipboardCheck className="w-3.5 h-3.5" />
          <span>تمارين ووضعيات محلولة ({levelSolvedExercises.length})</span>
        </button>
      </div>

      {/* MODE: SOLVED EXERCISES & INTEGRATION SITUATIONS */}
      {lobbyMode === 'solved' && (
        <div className="space-y-4 animate-fade-in">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-stone-800">
            <div className="flex flex-wrap items-center gap-2">
              {([
                { id: 'all', label: 'الكل' },
                { id: 'exercise', label: 'تمارين نموذجية' },
                { id: 'situation', label: 'وضعيات إدماجية' },
              ] as const).map((k) => (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => setSolvedFilterKind(k.id)}
                  className={`px-3 py-1.5 min-h-[40px] rounded-xl text-xs font-bold cursor-pointer transition ${
                    solvedFilterKind === k.id
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white dark:bg-stone-800 border border-slate-200 dark:border-stone-700 text-slate-700 dark:text-stone-200'
                  }`}
                >
                  {k.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSolvedFilterSubject('all')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  solvedFilterSubject === 'all'
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-stone-900'
                    : 'text-slate-600 dark:text-stone-300 hover:bg-slate-100 dark:hover:bg-stone-800'
                }`}
              >
                كل المواد
              </button>
              {solvedSubjects.map((subj) => (
                <button
                  key={subj}
                  type="button"
                  onClick={() => setSolvedFilterSubject(subj)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    solvedFilterSubject === subj
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-stone-900'
                      : 'text-slate-600 dark:text-stone-300 hover:bg-slate-100 dark:hover:bg-stone-800'
                  }`}
                >
                  {subj}
                </button>
              ))}
            </div>
          </div>

          {filteredSolvedExercises.length === 0 ? (
            <div className="rounded-3xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-900 p-8 text-center text-sm text-slate-500 dark:text-stone-400">
              لا توجد تمارين مطابقة للفلتر الحالي — اختر «كل المواد» أو «تصفح مستوى آخر».
            </div>
          ) : (
            <div className="space-y-4">
              {filteredSolvedExercises.map((ex: SolvedExercise) => {
                const isRevealed = revealedExerciseIds.includes(ex.id);
                const coef = getSubjectCoefficient(ex.subject, effectiveYear, currentStream);
                return (
                  <article
                    key={ex.id}
                    className="rounded-2xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-900 p-5 space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-1">
                        <p className="text-[11px] font-bold text-slate-500 dark:text-stone-400">
                          {ex.subject} · {ex.unit} · {ex.kind === 'situation' ? 'وضعية إدماجية' : 'تمرين نموذجي'} · معامل {coef}
                        </p>
                        <h4 className="text-base font-black text-slate-900 dark:text-white">
                          {ex.title}
                        </h4>
                      </div>
                      <div className="flex items-center gap-3 text-xs font-bold text-slate-600 dark:text-stone-300 shrink-0 tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                          {ex.durationMin} د
                        </span>
                        <span className="text-teal-700 dark:text-teal-300 font-black">
                          {ex.points} ن
                        </span>
                      </div>
                    </div>

                    <div className="text-sm text-slate-800 dark:text-stone-200 leading-relaxed whitespace-pre-line">
                      <MathRenderer content={ex.prompt} />
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => toggleRevealExercise(ex.id)}
                        className={`inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-xl text-xs font-bold cursor-pointer transition ${
                          isRevealed
                            ? 'bg-slate-100 dark:bg-stone-800 text-slate-700 dark:text-stone-200'
                            : 'bg-teal-600 hover:bg-teal-700 text-white'
                        }`}
                      >
                        {isRevealed ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        <span>{isRevealed ? 'إخفاء الحل النموذجي' : 'إظهار الحل النموذجي وسلّم التنقيط'}</span>
                      </button>
                      {onOpenCheatsheet && (
                        <button
                          type="button"
                          onClick={() => onOpenCheatsheet(ex.subject, ex.unit)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-xl border border-slate-200 dark:border-stone-700 text-xs font-bold text-slate-700 dark:text-stone-200 hover:bg-slate-50 dark:hover:bg-stone-800 cursor-pointer transition"
                        >
                          <BookOpen className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                          <span>راجع ملخص الوحدة</span>
                        </button>
                      )}
                    </div>

                    {isRevealed && (
                      <div className="pt-3 mt-2 border-t border-slate-200 dark:border-stone-800 space-y-3 animate-fade-in">
                        <div className="space-y-2.5">
                          {ex.steps.map((step, idx) => (
                            <div
                              key={idx}
                              className="rounded-xl bg-slate-50 dark:bg-stone-800/70 p-3.5 space-y-1"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-black text-teal-700 dark:text-teal-300">
                                  {step.label}
                                </span>
                                <span className="text-[11px] font-black text-slate-600 dark:text-stone-300 tabular-nums">
                                  {step.score}
                                </span>
                              </div>
                              <div className="text-xs sm:text-sm text-slate-700 dark:text-stone-200 leading-relaxed">
                                <MathRenderer content={step.content} />
                              </div>
                            </div>
                          ))}
                        </div>
                        <p className="text-xs font-bold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 rounded-xl px-3.5 py-2.5">
                          نصيحة المصحح: <MathRenderer content={ex.tip} />
                        </p>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* MODE: PERSISTENT MISTAKE NOTEBOOK */}
      {lobbyMode === 'mistakes' && (
        <div className="space-y-4 animate-fade-in">
          {enrichedMistakes.length === 0 ? (
            <div className="rounded-3xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-900 p-8 text-center space-y-2">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
              <h4 className="text-base font-black text-slate-800 dark:text-white">دفتر أخطائك نظيف تماماً!</h4>
              <p className="text-xs text-slate-500 dark:text-stone-400">
                أي سؤال تخطئ فيه في الاختبارات يُحفظ هنا تلقائياً لمراجعته لاحقاً، ويُحذف تلقائياً فور إجابتك عليه بشكل صحيح.
              </p>
            </div>
          ) : (
            <>
              <div className="rounded-2xl border border-rose-200 dark:border-rose-800/60 bg-rose-50/70 dark:bg-rose-950/30 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <h4 className="text-sm font-black text-rose-900 dark:text-rose-200">
                    لديك {enrichedMistakes.length} سؤالاً محفوظاً للمراجعة
                  </h4>
                  <p className="text-xs text-rose-700/80 dark:text-rose-300/80">
                    أعد الاختبار عليها الآن؛ كل سؤال تجيب عنه بشكل صحيح يُحذف من الدفتر تلقائياً.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => startQuiz(enrichedMistakes.map((x) => x.question))}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer transition"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>تدرب على الأخطاء ({enrichedMistakes.length})</span>
                  </button>
                  {confirmClearMistakes ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={handleClearAllMistakes}
                        className="px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
                      >
                        تأكيد المسح
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClearMistakes(false)}
                        className="px-2.5 py-2 rounded-xl bg-white dark:bg-stone-800 text-slate-700 dark:text-stone-200 text-xs font-bold cursor-pointer"
                      >
                        إلغاء
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmClearMistakes(true)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white dark:bg-stone-800 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-bold cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>مسح الدفتر</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-3">
                {enrichedMistakes.map(({ record, question }) => (
                  <div
                    key={record.questionId}
                    className="rounded-2xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-900 p-4 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-lg bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300">
                          {question.subject}
                        </span>
                        <span className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-stone-800 text-slate-600 dark:text-stone-300">
                          {question.unit}
                        </span>
                        <span className="px-2 py-0.5 rounded-lg bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300">
                          أخطأت {record.wrongCount} {record.wrongCount === 1 ? 'مرة' : 'مرات'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveMistake(record.questionId)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>فهمته — إزالة</span>
                      </button>
                    </div>
                    <div className="text-sm font-extrabold text-slate-900 dark:text-white leading-relaxed">
                      <MathRenderer content={question.question} />
                    </div>
                    <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                      الإجابة الصحيحة: <MathRenderer content={question.options[question.correctIndex]} />
                    </div>
                    <div className="text-xs text-slate-600 dark:text-stone-300 leading-relaxed pt-1 border-t border-slate-100 dark:border-stone-800">
                      <MathRenderer content={question.explanation} />
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* MODE: WEAKEST UNITS DASHBOARD */}
      {lobbyMode === 'weak_units' && (
        <div className="space-y-4 animate-fade-in">
          {rankedUnits.length === 0 ? (
            <div className="rounded-3xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-900 p-8 text-center space-y-2">
              <TrendingDown className="w-10 h-10 text-amber-500 mx-auto" />
              <h4 className="text-base font-black text-slate-800 dark:text-white">لا توجد إحصاءات وحدات بعد</h4>
              <p className="text-xs text-slate-500 dark:text-stone-400">
                أنهِ أول اختبار في بنك الأسئلة لتظهر لك تلقائياً الوحدات التي تحتاج إلى مزيد من التدريب مرتبة من الأضعف إلى الأقوى.
              </p>
            </div>
          ) : (
            <>
              <div className="rounded-2xl border border-amber-200/80 dark:border-amber-800/50 bg-amber-50/70 dark:bg-amber-950/25 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs font-bold text-amber-900 dark:text-amber-200">
                  تُرتَّب الوحدات حسب <strong>معامل المادة × نسبة الخطأ</strong> لتقترح عليك الأهم لرفع معدلك في {yearLabel}.
                </p>
                <div className="inline-flex rounded-xl bg-white dark:bg-stone-900 border border-amber-200/80 dark:border-amber-800/60 p-1 shrink-0 self-start sm:self-center">
                  <button
                    type="button"
                    onClick={() => setWeakSortMode('priority')}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                      weakSortMode === 'priority'
                        ? 'bg-amber-600 text-white shadow-sm'
                        : 'text-slate-600 dark:text-stone-300 hover:text-amber-700'
                    }`}
                  >
                    الأولوية (المعامل × الخطأ)
                  </button>
                  <button
                    type="button"
                    onClick={() => setWeakSortMode('accuracy')}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                      weakSortMode === 'accuracy'
                        ? 'bg-amber-600 text-white shadow-sm'
                        : 'text-slate-600 dark:text-stone-300 hover:text-amber-700'
                    }`}
                  >
                    الأقل دقة فقط
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {rankedUnits.map((unit) => {
                  const barCls =
                    unit.accuracy < 50
                      ? 'bg-rose-500'
                      : unit.accuracy < 75
                      ? 'bg-amber-500'
                      : 'bg-emerald-500';
                  const badgeCls =
                    unit.accuracy < 50
                      ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/50 dark:text-rose-300'
                      : unit.accuracy < 75
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                      : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300';
                  const unitQuestions = QCM_BANK.filter(
                    (q) => q.subject === unit.subject && q.unit === unit.unit
                  );
                  return (
                    <div
                      key={`${unit.subject}::${unit.unit}`}
                      className={`rounded-2xl border bg-white dark:bg-stone-900 p-4 space-y-2.5 ${
                        unit.priority.level === 'high'
                          ? 'border-rose-200 dark:border-rose-800/70'
                          : 'border-slate-200 dark:border-stone-700'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                            <span className="text-[11px] font-bold text-teal-600 dark:text-teal-400">
                              {unit.subject}
                            </span>
                            <span className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-stone-800 text-slate-700 dark:text-stone-300 text-[10px] font-extrabold">
                              معامل {unit.priority.coefficient}
                            </span>
                            <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold ${unit.priority.badgeClass}`}>
                              {unit.priority.label}
                            </span>
                          </div>
                          <h5 className="text-sm font-black text-slate-900 dark:text-white truncate">
                            {unit.unit}
                          </h5>
                        </div>
                        <span className={`px-2.5 py-0.5 rounded-lg text-xs font-black shrink-0 ${badgeCls}`}>
                          {unit.accuracy}%
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-stone-800 overflow-hidden">
                        <div className={`h-full transition-all ${barCls}`} style={{ width: `${unit.accuracy}%` }} />
                      </div>
                      {unit.priority.level === 'high' && (
                        <p className="text-[11px] font-bold text-rose-700 dark:text-rose-300">
                          تأثير كبير على المعدل — يُنصح بالبدء بها أولاً.
                        </p>
                      )}
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-slate-500 dark:text-stone-400">
                        <span>{unit.correct} صحيح من {unit.attempts} محاولة</span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {unitQuestions.length > 0 && (
                            <button
                              type="button"
                              onClick={() => startQuiz(unitQuestions)}
                              className="px-2 py-1 rounded-lg bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 hover:bg-teal-100 cursor-pointer transition"
                            >
                              تدرب ({unitQuestions.length})
                            </button>
                          )}
                          {onOpenCheatsheet && (
                            <button
                              type="button"
                              onClick={() => onOpenCheatsheet(unit.subject, unit.unit)}
                              className="px-2 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 cursor-pointer transition"
                            >
                              ملخص الدرس
                            </button>
                          )}
                          {onOpenFlashcards && (
                            <button
                              type="button"
                              onClick={() => onOpenFlashcards(unit.subject)}
                              className="px-2 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 hover:bg-amber-100 cursor-pointer transition"
                            >
                              بطاقات الحفظ
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      {/* MODE: QUIZ SETUP */}
      {lobbyMode === 'quiz' && (
        <>
          {/* Filters */}
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedSubject('all');
                  setSelectedUnit('all');
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition ${
                  selectedSubject === 'all'
                    ? 'bg-teal-600 text-white shadow-sm'
                    : 'bg-white dark:bg-stone-800 border border-slate-200 dark:border-stone-700 text-slate-700 dark:text-stone-200'
                }`}
              >
                كل المواد ({levelQuestions.length})
              </button>
              {subjectCounts.map(([subj, count]) => (
                <button
                  key={subj}
                  type="button"
                  onClick={() => {
                    setSelectedSubject(subj);
                    setSelectedUnit('all');
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition ${
                    selectedSubject === subj
                      ? 'bg-teal-600 text-white shadow-sm'
                      : 'bg-white dark:bg-stone-800 border border-slate-200 dark:border-stone-700 text-slate-700 dark:text-stone-200'
                  }`}
                >
                  {subj} ({count})
                </button>
              ))}
            </div>

            {/* Unit Filter Chips */}
            {availableUnits.length > 1 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 dark:text-stone-400 ml-1">
                  <Layers className="w-3.5 h-3.5 text-teal-600" />
                  <span>الوحدة:</span>
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedUnit('all')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition ${
                    selectedUnit === 'all'
                      ? 'bg-teal-700 text-white'
                      : 'bg-slate-100 dark:bg-stone-800 text-slate-600 dark:text-stone-300'
                  }`}
                >
                  كل الوحدات
                </button>
                {availableUnits.map(([unitName, uCount]) => (
                  <button
                    key={unitName}
                    type="button"
                    onClick={() => setSelectedUnit(unitName)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition ${
                      selectedUnit === unitName
                        ? 'bg-teal-700 text-white'
                        : 'bg-slate-100 dark:bg-stone-800 text-slate-600 dark:text-stone-300 hover:bg-slate-200 dark:hover:bg-stone-700'
                    }`}
                  >
                    {unitName} ({uCount})
                  </button>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-slate-500 dark:text-stone-400 ml-1">الصعوبة:</span>
                {(['all', 'easy', 'medium', 'bac'] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setSelectedDifficulty(d)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${
                      selectedDifficulty === d
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 dark:bg-stone-800 text-slate-600 dark:text-stone-300'
                    }`}
                  >
                    {d === 'all' ? 'الكل' : QCM_DIFFICULTY_LABELS[d].label}
                  </button>
                ))}
              </div>

              {/* Timed Mock Exam Toggle */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsTimedMode((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    isTimedMode
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                      : 'bg-white dark:bg-stone-800 text-slate-700 dark:text-stone-200 border-slate-200 dark:border-stone-700'
                  }`}
                >
                  <Timer className="w-3.5 h-3.5" />
                  <span>{isTimedMode ? 'وضع الامتحان التجريبي مفعّل' : 'تفعيل مؤقت الامتحان التجريبي'}</span>
                </button>

                {isTimedMode && (
                  <div className="flex items-center gap-1">
                    {[0, 5, 10, 15, 20].map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setTimerMinutes(m)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition ${
                          timerMinutes === m
                            ? 'bg-amber-500 text-white'
                            : 'bg-slate-100 dark:bg-stone-800 text-slate-600 dark:text-stone-300'
                        }`}
                      >
                        {m === 0 ? 'تلقائي' : `${m} د`}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
            {/* Official Exam Length & Coefficient Preview */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200/70 dark:border-stone-800">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-bold text-slate-500 dark:text-stone-400 ml-1">حجم الجلسة:</span>
                {[
                  { n: 0, label: `الكل (${filteredQuestions.length})` },
                  { n: 10, label: '10 أسئلة' },
                  { n: 15, label: '15 سؤالاً' },
                  { n: 20, label: '20 سؤالاً (رسمي)' },
                ].map((opt) => (
                  <button
                    key={opt.n}
                    type="button"
                    onClick={() => setExamSizeLimit(opt.n)}
                    className={`px-3 py-1.5 min-h-[38px] rounded-lg text-xs font-bold cursor-pointer transition tabular-nums ${
                      examSizeLimit === opt.n
                        ? 'bg-teal-700 text-white'
                        : 'bg-slate-100 dark:bg-stone-800 text-slate-600 dark:text-stone-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {selectedSubject !== 'all' && (
                <p className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                  معامل {selectedSubject}: <span className="tabular-nums font-black">{getSubjectCoefficient(selectedSubject, effectiveYear, currentStream)}</span> · يُحسب التنقيط تلقائياً من /20 وبالضرب في المعامل
                </p>
              )}
            </div>
          </div>

          {/* Start CTA */}
          {(() => {
            const effectiveCount = examSizeLimit > 0 ? Math.min(examSizeLimit, filteredQuestions.length) : filteredQuestions.length;
            return (
              <div className="rounded-3xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-900 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
                <div className="space-y-1">
                  <h4 className="text-base font-black text-slate-900 dark:text-white">
                    {isTimedMode ? 'امتحان رسمي محاكى بمؤقت وتنقيط /20' : selectedSubject === 'all' ? 'اختبار شامل في كل المواد المتاحة' : `اختبار سريع في ${selectedSubject}`}
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-stone-300 tabular-nums">
                    عدد الأسئلة: <strong>{effectiveCount}</strong> سؤال
                    {selectedUnit !== 'all' ? ` · وحدة: ${selectedUnit}` : ''}
                    {isTimedMode ? ` · المدة: ${timerMinutes === 0 ? `${effectiveCount} دقيقة (تلقائي)` : `${timerMinutes} دقيقة`}` : ' · تصحيح فوري وشرح مبسّط'}.
                  </p>
                </div>

                <button
                  type="button"
                  disabled={effectiveCount === 0}
                  onClick={() => startQuiz(filteredQuestions, examSizeLimit)}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[44px] rounded-2xl bg-gradient-to-l from-teal-600 to-indigo-600 hover:from-teal-700 hover:to-indigo-700 disabled:opacity-50 text-white font-black text-sm shadow-md cursor-pointer transition shrink-0"
                >
                  {isTimedMode ? <Timer className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
                  <span>{isTimedMode ? `ابدأ الامتحان الرسمي (${effectiveCount})` : `ابدأ الاختبار الآن (${effectiveCount})`}</span>
                </button>
              </div>
            );
          })()}
        </>
      )}
    </div>
  );
});
