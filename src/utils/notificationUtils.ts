import { CompanionNotification } from '../types';

const LEGACY_FAKE_ID_PREFIXES = [
  'notif-bac-',
  'notif-ai-',
  'notif-group-',
  'notif-tip-',
  'notif-match-',
  'launch-',
  'welcome-back-',
  'test-notif-',
  'sr-init-',
  'sr-sr-init-',
];

const LEGACY_FAKE_PEERS_OR_INVITES = [
  'أميرة',
  'سيف الدين',
  'ياسين',
  'دعوة للانضمام',
  'دعوة فوج',
  'دعوة جروب',
  'دعاك إلى فوج',
  'انضمام لفوج',
  'مجموعة المراجعة',
];

export function isLegacyOrFakeNotification(item: Partial<CompanionNotification> | null | undefined): boolean {
  if (!item || !item.title || !item.message) return true;

  const id = String(item.id || '');
  const title = String(item.title || '');
  const message = String(item.message || '');
  const combined = `${title} ${message}`;

  if (LEGACY_FAKE_ID_PREFIXES.some((prefix) => id.startsWith(prefix))) {
    return true;
  }

  // Strip any official notification lacking an external http(s) verification URL
  const looksOfficial =
    item.type === 'official' ||
    title.includes('تنبيه وزاري');
  if (looksOfficial && (!item.sourceUrl || !String(item.sourceUrl).startsWith('http'))) {
    return true;
  }

  // Strip legacy mock group invites / fake peers (while preserving real Firestore requests/DMs/group replies)
  const isRealSocialId =
    id.startsWith('req-') ||
    id.startsWith('acc-') ||
    id.startsWith('chat-msg-') ||
    id.startsWith('group-msg-') ||
    id.startsWith('grouped-msg-');

  if (!isRealSocialId) {
    if (item.type === 'match') return true;
    if (item.type === 'group') return true;
    if (LEGACY_FAKE_PEERS_OR_INVITES.some((kw) => combined.includes(kw))) {
      return true;
    }
  }

  return false;
}

export function inferNotificationCreatedAt(item: Partial<CompanionNotification>): number {
  if (typeof item.createdAt === 'number' && Number.isFinite(item.createdAt) && item.createdAt > 0) {
    return item.createdAt;
  }
  const id = String(item.id || '');
  const match = id.match(/(\d{13})/);
  if (match) {
    const ts = Number(match[1]);
    if (Number.isFinite(ts) && ts > 1_600_000_000_000) {
      return ts;
    }
  }
  return Date.now();
}

export function formatNotificationTime(createdAt?: number, fallbackTime?: string): string {
  if (!createdAt || !Number.isFinite(createdAt)) {
    return fallbackTime && fallbackTime !== 'الآن' ? fallbackTime : 'مؤخراً';
  }

  const now = Date.now();
  const diffMs = Math.max(0, now - createdAt);
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHours = Math.floor(diffMin / 60);

  if (diffSec < 60) return 'الآن';
  if (diffMin === 1) return 'منذ دقيقة';
  if (diffMin === 2) return 'منذ دقيقتين';
  if (diffMin < 11) return `منذ ${diffMin} دقائق`;
  if (diffMin < 60) return `منذ ${diffMin} دقيقة`;
  if (diffHours === 1) return 'منذ ساعة';
  if (diffHours === 2) return 'منذ ساعتين';
  if (diffHours < 11) return `منذ ${diffHours} ساعات`;
  if (diffHours < 24) return `منذ ${diffHours} ساعة`;

  const date = new Date(createdAt);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  const timePart = date.toLocaleTimeString('ar-DZ', {
    hour: '2-digit',
    minute: '2-digit',
  });

  if (date.toDateString() === yesterday.toDateString()) {
    return `أمس • ${timePart}`;
  }

  const datePart = date.toLocaleDateString('ar-DZ', {
    month: 'short',
    day: 'numeric',
  });
  return `${datePart} • ${timePart}`;
}

export type NotificationGroupKind = 'official' | 'messages' | 'study' | 'other';

export function getNotificationGroupKind(n: CompanionNotification): NotificationGroupKind {
  if (n.type === 'official') return 'official';
  if (
    n.type === 'message' ||
    n.type === 'friend_request' ||
    n.type === 'group' ||
    n.actionTab === 'students_chat' ||
    n.actionTab === 'account'
  ) {
    return 'messages';
  }
  if (
    n.type === 'spaced_repetition' ||
    n.type === 'reminder' ||
    n.type === 'pomodoro' ||
    n.actionTab === 'revisions' ||
    n.actionTab === 'planner' ||
    n.actionTab === 'pomodoro'
  ) {
    return 'study';
  }
  return 'other';
}

export function getNotificationPriorityScore(n: CompanionNotification): number {
  if (n.priority !== undefined) return n.priority;
  if (n.type === 'official') return 100;
  if (n.type === 'message' || n.type === 'friend_request' || n.type === 'group') return 80;
  if (n.type === 'spaced_repetition' || n.type === 'reminder' || n.type === 'pomodoro') return 50;
  return 20;
}

/**
 * Clean, predictable ordering:
 * 1) Unread notifications first, then Read notifications
 * 2) Strictly newest-first by `createdAt` within each group
 * 3) Tie-break by priority score
 */
export function sortNotificationsCleanly(items: CompanionNotification[]): CompanionNotification[] {
  return [...items].sort((a, b) => {
    if (a.isRead !== b.isRead) {
      return a.isRead ? 1 : -1;
    }
    const timeA = inferNotificationCreatedAt(a);
    const timeB = inferNotificationCreatedAt(b);
    if (timeA !== timeB) {
      return timeB - timeA;
    }
    return getNotificationPriorityScore(b) - getNotificationPriorityScore(a);
  });
}

export function sanitizeStoredNotifications(rawItems: unknown): CompanionNotification[] {
  if (!Array.isArray(rawItems)) return [];

  const seenKeys = new Set<string>();
  const cleaned: CompanionNotification[] = [];

  for (const raw of rawItems) {
    if (!raw || typeof raw !== 'object') continue;
    const item = raw as CompanionNotification;
    if (isLegacyOrFakeNotification(item)) continue;

    const normalized: CompanionNotification = {
      ...item,
      createdAt: inferNotificationCreatedAt(item),
    };

    const dedupeKey = `${normalized.id}__${normalized.title.trim()}`;
    if (seenKeys.has(dedupeKey)) continue;
    seenKeys.add(dedupeKey);
    cleaned.push(normalized);
  }

  return sortNotificationsCleanly(cleaned).slice(0, 20);
}
