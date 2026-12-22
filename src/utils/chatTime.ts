/**
 * Formats a Firestore `createdAt` timestamp (Timestamp, `{ seconds }`, Date, epoch ms, or ISO string)
 * in the reader's local device clock/timezone so Direct Chat and Study Groups show identical local times
 * without modifying stored `createdAt` values.
 */
export function formatChatMessageTime(createdAt: unknown, fallbackTimestamp?: string): string {
  let date: Date | null = null;

  if (createdAt && typeof (createdAt as { toDate?: () => Date }).toDate === 'function') {
    date = (createdAt as { toDate: () => Date }).toDate();
  } else if (createdAt && typeof (createdAt as { seconds?: number }).seconds === 'number') {
    date = new Date((createdAt as { seconds: number }).seconds * 1000);
  } else if (createdAt instanceof Date) {
    date = createdAt;
  } else if (typeof createdAt === 'number' && Number.isFinite(createdAt)) {
    date = new Date(createdAt);
  } else if (typeof createdAt === 'string' && createdAt.trim()) {
    const parsed = new Date(createdAt);
    if (!Number.isNaN(parsed.getTime())) {
      date = parsed;
    }
  }

  if (date && !Number.isNaN(date.getTime())) {
    return date.toLocaleTimeString('ar-DZ', {
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  return fallbackTimestamp || '';
}
