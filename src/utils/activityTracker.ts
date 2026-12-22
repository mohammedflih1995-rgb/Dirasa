import { loadUserAppData, saveUserAppData } from '../services/firestoreService';

export interface ActivityStats {
  firstVisitDate: string;
  activeDays: string[];
  pomoCompleted: number;
  aiQuestions: number;
  voiceSessions: number;
  notesCount: number;
  completedUnits: number;
  groupsJoined: number;
  schedulesCreated: number;
  maxSimulatedAvg: number;
  updatedAtMs: number;
}

const STORAGE_KEY = 'taleb_real_activity_stats';

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function getDefaultStats(): ActivityStats {
  const today = getTodayIso();
  return {
    firstVisitDate: today,
    activeDays: [today],
    pomoCompleted: 0,
    aiQuestions: 0,
    voiceSessions: 0,
    notesCount: 0,
    completedUnits: 0,
    groupsJoined: 0,
    schedulesCreated: 0,
    maxSimulatedAvg: 0,
    updatedAtMs: Date.now(),
  };
}

export function getActivityStats(): ActivityStats {
  if (typeof window === 'undefined') return getDefaultStats();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const today = getTodayIso();
      const activeDays = Array.isArray(parsed.activeDays)
        ? Array.from(new Set([...parsed.activeDays, today])).slice(-365)
        : [today];
      return {
        firstVisitDate: parsed.firstVisitDate || today,
        activeDays,
        pomoCompleted: Number(parsed.pomoCompleted) || 0,
        aiQuestions: Number(parsed.aiQuestions) || 0,
        voiceSessions: Number(parsed.voiceSessions) || 0,
        notesCount: Number(parsed.notesCount) || 0,
        completedUnits: Number(parsed.completedUnits) || 0,
        groupsJoined: Number(parsed.groupsJoined) || 0,
        schedulesCreated: Number(parsed.schedulesCreated) || 0,
        maxSimulatedAvg: Number(parsed.maxSimulatedAvg) || 0,
        updatedAtMs: Number(parsed.updatedAtMs) || Date.now(),
      };
    }
  } catch {}
  return getDefaultStats();
}

let syncTimer: ReturnType<typeof setTimeout> | null = null;

function persistStats(stats: ActivityStats) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
    window.dispatchEvent(new CustomEvent('taleb_activity_updated', { detail: stats }));
  } catch {}

  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    saveUserAppData('activity', stats).catch(() => {});
  }, 1500);
}

export function incrementActivity(
  field: 'pomoCompleted' | 'aiQuestions' | 'voiceSessions' | 'schedulesCreated',
  amount = 1
): ActivityStats {
  const stats = getActivityStats();
  stats[field] = Math.max(0, (stats[field] || 0) + amount);
  stats.updatedAtMs = Date.now();
  persistStats(stats);
  return stats;
}

export function setActivityMetric(
  field: 'pomoCompleted' | 'notesCount' | 'completedUnits' | 'groupsJoined' | 'maxSimulatedAvg',
  value: number,
  mode: 'set' | 'max' = 'set'
): ActivityStats {
  const stats = getActivityStats();
  const safeVal = Math.max(0, Number.isFinite(value) ? value : 0);
  const nextVal = mode === 'max' ? Math.max(stats[field] || 0, safeVal) : safeVal;
  if (stats[field] === nextVal) return stats;
  stats[field] = nextVal;
  stats.updatedAtMs = Date.now();
  persistStats(stats);
  return stats;
}

export async function syncActivityFromCloud(): Promise<ActivityStats> {
  const local = getActivityStats();
  try {
    const remote = await loadUserAppData<Partial<ActivityStats>>('activity');
    if (remote && typeof remote === 'object') {
      const mergedDays = Array.from(
        new Set([...(Array.isArray(remote.activeDays) ? remote.activeDays : []), ...local.activeDays])
      )
        .sort()
        .slice(-365);
      const merged: ActivityStats = {
        firstVisitDate:
          remote.firstVisitDate && remote.firstVisitDate < local.firstVisitDate
            ? remote.firstVisitDate
            : local.firstVisitDate,
        activeDays: mergedDays,
        pomoCompleted: Math.max(local.pomoCompleted, Number(remote.pomoCompleted) || 0),
        aiQuestions: Math.max(local.aiQuestions, Number(remote.aiQuestions) || 0),
        voiceSessions: Math.max(local.voiceSessions, Number(remote.voiceSessions) || 0),
        notesCount: Math.max(local.notesCount, Number(remote.notesCount) || 0),
        completedUnits: Math.max(local.completedUnits, Number(remote.completedUnits) || 0),
        groupsJoined: Math.max(local.groupsJoined, Number(remote.groupsJoined) || 0),
        schedulesCreated: Math.max(local.schedulesCreated, Number(remote.schedulesCreated) || 0),
        maxSimulatedAvg: Math.max(local.maxSimulatedAvg, Number(remote.maxSimulatedAvg) || 0),
        updatedAtMs: Date.now(),
      };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
        window.dispatchEvent(new CustomEvent('taleb_activity_updated', { detail: merged }));
      } catch {}
      return merged;
    }
  } catch {}
  return local;
}
