export interface SavedMistakeRecord {
  questionId: string;
  subject: string;
  unit: string;
  wrongCount: number;
  lastWrongAt: number;
  lastPicked: number;
}

export interface UnitStatRecord {
  subject: string;
  unit: string;
  attempts: number;
  correct: number;
  lastAt: number;
}

export interface SubjectWeeklyBucket {
  qcmAnswered: number;
  qcmCorrect: number;
  cheatsheetsCompleted: number;
  flashcardsMastered: number;
}

export type WeeklyLogMap = Record<string, Record<string, SubjectWeeklyBucket>>;

export const QCM_MISTAKES_KEY = 'taleb_qcm_mistakes';
export const QCM_UNIT_STATS_KEY = 'taleb_qcm_unit_stats';
export const WEEKLY_LOG_KEY = 'taleb_weekly_log';

function getTodayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function safeNotify() {
  try {
    window.dispatchEvent(new Event('storage'));
  } catch {}
}

export function readSavedMistakes(): SavedMistakeRecord[] {
  try {
    const raw = localStorage.getItem(QCM_MISTAKES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeSavedMistakes(list: SavedMistakeRecord[]): void {
  try {
    localStorage.setItem(QCM_MISTAKES_KEY, JSON.stringify(list));
    safeNotify();
  } catch {}
}

export function readUnitStats(): Record<string, UnitStatRecord> {
  try {
    const raw = localStorage.getItem(QCM_UNIT_STATS_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function writeUnitStats(map: Record<string, UnitStatRecord>): void {
  try {
    localStorage.setItem(QCM_UNIT_STATS_KEY, JSON.stringify(map));
    safeNotify();
  } catch {}
}

export function readWeeklyLog(): WeeklyLogMap {
  try {
    const raw = localStorage.getItem(WEEKLY_LOG_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function ensureBucket(log: WeeklyLogMap, dayKey: string, subject: string): SubjectWeeklyBucket {
  if (!log[dayKey]) log[dayKey] = {};
  if (!log[dayKey][subject]) {
    log[dayKey][subject] = {
      qcmAnswered: 0,
      qcmCorrect: 0,
      cheatsheetsCompleted: 0,
      flashcardsMastered: 0,
    };
  }
  return log[dayKey][subject];
}

function pruneOldDays(log: WeeklyLogMap, keepDays = 21): WeeklyLogMap {
  const keys = Object.keys(log).sort();
  if (keys.length <= keepDays) return log;
  const trimmed: WeeklyLogMap = {};
  for (const k of keys.slice(-keepDays)) {
    trimmed[k] = log[k];
  }
  return trimmed;
}

export function recordQcmSessionOutcome(
  answers: Array<{ questionId: string; subject: string; unit: string; picked: number; correct: boolean }>
): void {
  const now = Date.now();
  const mistakes = readSavedMistakes();
  const mistakeMap = new Map<string, SavedMistakeRecord>(mistakes.map((m) => [m.questionId, m]));
  const unitStats = readUnitStats();
  const weeklyLog = readWeeklyLog();
  const dayKey = getTodayKey();

  for (const item of answers) {
    // 1. Update persistent mistake notebook
    if (item.correct) {
      mistakeMap.delete(item.questionId);
    } else {
      const prev = mistakeMap.get(item.questionId);
      mistakeMap.set(item.questionId, {
        questionId: item.questionId,
        subject: item.subject,
        unit: item.unit,
        wrongCount: (prev?.wrongCount || 0) + 1,
        lastWrongAt: now,
        lastPicked: item.picked,
      });
    }

    // 2. Update per-unit accuracy stats
    const unitKey = `${item.subject}::${item.unit}`;
    const prevUnit = unitStats[unitKey];
    unitStats[unitKey] = {
      subject: item.subject,
      unit: item.unit,
      attempts: (prevUnit?.attempts || 0) + 1,
      correct: (prevUnit?.correct || 0) + (item.correct ? 1 : 0),
      lastAt: now,
    };

    // 3. Update rolling weekly log
    const bucket = ensureBucket(weeklyLog, dayKey, item.subject);
    bucket.qcmAnswered += 1;
    if (item.correct) bucket.qcmCorrect += 1;
  }

  writeSavedMistakes(
    Array.from(mistakeMap.values()).sort((a, b) => b.lastWrongAt - a.lastWrongAt)
  );
  writeUnitStats(unitStats);
  try {
    localStorage.setItem(WEEKLY_LOG_KEY, JSON.stringify(pruneOldDays(weeklyLog)));
    safeNotify();
  } catch {}
}

export function recordCheatsheetActivity(subject: string, delta: 1 | -1): void {
  const weeklyLog = readWeeklyLog();
  const dayKey = getTodayKey();
  const bucket = ensureBucket(weeklyLog, dayKey, subject);
  bucket.cheatsheetsCompleted = Math.max(0, bucket.cheatsheetsCompleted + delta);
  try {
    localStorage.setItem(WEEKLY_LOG_KEY, JSON.stringify(pruneOldDays(weeklyLog)));
    safeNotify();
  } catch {}
}

export function recordFlashcardActivity(subject: string, delta: 1 | -1): void {
  const weeklyLog = readWeeklyLog();
  const dayKey = getTodayKey();
  const bucket = ensureBucket(weeklyLog, dayKey, subject);
  bucket.flashcardsMastered = Math.max(0, bucket.flashcardsMastered + delta);
  try {
    localStorage.setItem(WEEKLY_LOG_KEY, JSON.stringify(pruneOldDays(weeklyLog)));
    safeNotify();
  } catch {}
}

export function getLast7DayKeys(): string[] {
  const keys: string[] = [];
  const today = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    keys.push(getTodayKey(d));
  }
  return keys;
}
