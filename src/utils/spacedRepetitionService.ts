/**
 * Spaced Repetition (التكرار المتباعد) Engine for Algerian Secondary Students (BAC & BEM)
 * Based on the Ebbinghaus Forgetting Curve intervals:
 * Stage 1: 1 day (24 hours)
 * Stage 2: 3 days (72 hours)
 * Stage 3: 7 days (1 week)
 * Stage 4: 14 days (2 weeks)
 * Stage 5: 30 days (1 month - permanent consolidation)
 */

import { browserNotification } from './browserNotification';
import { soundEngine } from './audio';
import { loadUserAppData, saveUserAppData } from '../services/firestoreService';

export interface SpacedRepetitionItem {
  id: string;
  subject: string;
  topic: string;
  firstStudiedAt: number; // timestamp
  lastReviewedAt: number; // timestamp
  nextReviewAt: number; // timestamp
  stage: number; // 1 to 5
  retentionPercent: number; // e.g. 100%, 85%, 70%
  isCompletedForStage: boolean;
  notes?: string;
  source?: 'curriculum' | 'custom' | 'planner' | 'revision';
}

const STORAGE_KEY = 'taleb_spaced_repetition_items';
const LAST_SCAN_KEY = 'taleb_sr_last_scan_date';

// Interval in milliseconds for each stage
export const INTERVALS_MS = {
  1: 1 * 24 * 60 * 60 * 1000, // 1 day
  2: 3 * 24 * 60 * 60 * 1000, // 3 days
  3: 7 * 24 * 60 * 60 * 1000, // 7 days
  4: 14 * 24 * 60 * 60 * 1000, // 14 days
  5: 30 * 24 * 60 * 60 * 1000, // 30 days
};

export const STAGE_DESCRIPTIONS = {
  1: { label: 'المرحلة 1: بعد 24 ساعة', goal: 'تثبيت الذاكرة الأولية ومنع النسيان السريع' },
  2: { label: 'المرحلة 2: بعد 3 أيام', goal: 'تفعيل الاسترجاع النشط للقوانين والمفاهيم' },
  3: { label: 'المرحلة 3: بعد أسبوع', goal: 'الربط بين الأفكار وحل التمارين التركيبية' },
  4: { label: 'المرحلة 4: بعد أسبوعين', goal: 'ترسيخ المنهجية الرسمية في الذاكرة طويلة المدى' },
  5: { label: 'المرحلة 5: بعد شهر', goal: 'تثبيت نهائي دائم حتى يوم امتحان البكالوريا 🎓' },
};

export const DEFAULT_SPACED_ITEMS: SpacedRepetitionItem[] = [];

class SpacedRepetitionService {
  private items: SpacedRepetitionItem[] = [];
  private listeners: Set<(items: SpacedRepetitionItem[]) => void> = new Set();
  private checkInterval: any = null;

  private syncTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.loadItems();
    this.startScanner();
    this.hydrateFromCloud();
  }

  private hydrateFromCloud() {
    if (typeof window === 'undefined') return;
    loadUserAppData<SpacedRepetitionItem[]>('spacedRepetition')
      .then((remote) => {
        if (Array.isArray(remote) && remote.length > 0) {
          const map = new Map<string, SpacedRepetitionItem>();
          for (const item of remote) {
            if (item?.id) map.set(item.id, item);
          }
          for (const item of this.items) {
            if (item?.id) {
              const prev = map.get(item.id);
              if (!prev || (item.lastReviewedAt || 0) >= (prev.lastReviewedAt || 0)) {
                map.set(item.id, item);
              }
            }
          }
          this.items = Array.from(map.values());
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(this.items));
          } catch {}
          this.notify();
        }
      })
      .catch(() => {});
  }

  private loadItems() {
    if (typeof window === 'undefined') return;
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          // Filter out legacy pre-seeded demo items that the student never actively reviewed
          const filtered = parsed.filter(
            (item: SpacedRepetitionItem) =>
              !(
                typeof item?.id === 'string' &&
                item.id.startsWith('sr-init-') &&
                item.source === 'curriculum' &&
                item.lastReviewedAt === item.firstStudiedAt
              )
          );
          this.items = filtered;
          if (filtered.length !== parsed.length) {
            this.save();
          }
          return;
        }
      }
      this.items = [];
    } catch {
      this.items = [];
    }
  }

  public getItems(): SpacedRepetitionItem[] {
    return [...this.items];
  }

  public subscribe(fn: (items: SpacedRepetitionItem[]) => void): () => void {
    this.listeners.add(fn);
    fn(this.getItems());
    return () => this.listeners.delete(fn);
  }

  private notify() {
    const copy = this.getItems();
    this.listeners.forEach((fn) => {
      try {
        fn(copy);
      } catch (err) {
        console.error('SpacedRepetition subscriber error:', err);
      }
    });
  }

  private save() {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.items));
    } catch {}
    if (this.syncTimer) clearTimeout(this.syncTimer);
    this.syncTimer = setTimeout(() => {
      saveUserAppData('spacedRepetition', this.items).catch(() => {});
    }, 1200);
    this.notify();
  }

  /**
   * Add a new lesson or topic into the spaced repetition cycle
   */
  public addItem(subject: string, topic: string, notes?: string, source?: SpacedRepetitionItem['source']): SpacedRepetitionItem {
    const now = Date.now();
    const newItem: SpacedRepetitionItem = {
      id: `sr-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      subject: subject.trim(),
      topic: topic.trim(),
      firstStudiedAt: now,
      lastReviewedAt: now,
      nextReviewAt: now + INTERVALS_MS[1], // First review due in 24 hours
      stage: 1,
      retentionPercent: 100,
      isCompletedForStage: false,
      notes: notes?.trim() || undefined,
      source: source || 'custom',
    };

    // Prevent duplicates of identical subject & topic
    this.items = [newItem, ...this.items.filter((i) => !(i.subject === newItem.subject && i.topic === newItem.topic))];
    this.save();
    soundEngine.playSuccessPing();
    return newItem;
  }

  /**
   * Complete review with cognitive difficulty rating (SM-2 / Ebbinghaus algorithm)
   */
  public completeReview(
    id: string,
    quality: 'easy' | 'good' | 'hard' = 'good'
  ): { success: boolean; nextStage: number; nextReviewDate: string; message: string } {
    const item = this.items.find((i) => i.id === id);
    if (!item) return { success: false, nextStage: 1, nextReviewDate: '', message: 'لم يتم العثور على الدرس' };

    const now = Date.now();
    let nextStage = item.stage;
    let nextInterval = INTERVALS_MS[1];
    let retentionChange = 0;
    let message = '';

    if (quality === 'hard') {
      // Forgotten or difficult: Reset back to Stage 1 (review again in 24 hours)
      nextStage = 1;
      nextInterval = INTERVALS_MS[1];
      item.retentionPercent = Math.max(50, item.retentionPercent - 20);
      message = 'لا بأس! سنعيد تكرار هذا الدرس غداً لتثبيت مفاهيمه في الذاكرة 💪';
    } else if (quality === 'good') {
      // Good recall: advance to next stage normally
      nextStage = Math.min(5, item.stage + 1);
      nextInterval = (INTERVALS_MS as any)[nextStage] || INTERVALS_MS[5];
      item.retentionPercent = Math.min(100, item.retentionPercent + 10);
      message = nextStage === 5 ? 'أحسنت! وصل الدرس للمرحلة الخامسة والتثبيت النهائي للبكالوريا 🎓' : 'ممتاز! تم الانتقال للمرحلة التالية بنجاح 🚀';
    } else if (quality === 'easy') {
      // Mastered easily: advance and boost retention to max
      nextStage = Math.min(5, item.stage + 1);
      nextInterval = (INTERVALS_MS as any)[nextStage] || INTERVALS_MS[5];
      item.retentionPercent = Math.min(100, item.retentionPercent + 20);
      message = nextStage === 5 ? 'عبقري! تم ترسيخ الدرس في الذاكرة الدائمة بنسبة 100% 🌟' : 'رائع جداً! تثبيت متقدم ومعدل استرجاع ممتاز 🌟';
    }

    item.stage = nextStage;
    item.lastReviewedAt = now;
    item.nextReviewAt = now + nextInterval;
    item.isCompletedForStage = true;

    this.save();
    soundEngine.playSuccessPing();

    const dateStr = new Date(item.nextReviewAt).toLocaleDateString('ar-DZ', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    });

    return {
      success: true,
      nextStage,
      nextReviewDate: dateStr,
      message,
    };
  }

  /**
   * Reset item back to Stage 1 (24 hours)
   */
  public resetToStageOne(id: string): boolean {
    const item = this.items.find((i) => i.id === id);
    if (!item) return false;

    const now = Date.now();
    item.stage = 1;
    item.nextReviewAt = now + INTERVALS_MS[1];
    item.retentionPercent = 60;
    item.isCompletedForStage = false;
    this.save();
    soundEngine.playSoftClick();
    return true;
  }

  /**
   * Remove an item from the cycle
   */
  public removeItem(id: string) {
    this.items = this.items.filter((i) => i.id !== id);
    this.save();
  }

  /**
   * Get items currently due for review
   */
  public getDueItems(): SpacedRepetitionItem[] {
    const now = Date.now();
    return this.items.filter((i) => now >= i.nextReviewAt);
  }

  /**
   * Get stats for dashboard
   */
  public getStats() {
    const total = this.items.length;
    const now = Date.now();
    const due = this.items.filter((i) => now >= i.nextReviewAt).length;
    const mastered = this.items.filter((i) => i.stage === 5).length;
    const inProgress = total - mastered;
    const avgRetention =
      total > 0
        ? Math.round(this.items.reduce((acc, i) => acc + (i.retentionPercent || 0), 0) / total)
        : 100;

    return {
      total,
      due,
      mastered,
      inProgress,
      avgRetention,
    };
  }

  /**
   * Convert a due spaced repetition item to a CompanionNotification
   */
  public makeCompanionNotification(item: SpacedRepetitionItem) {
    const stageInfo = (STAGE_DESCRIPTIONS as any)[item.stage] || STAGE_DESCRIPTIONS[1];
    return {
      id: `sr-${item.id}-${Math.floor(item.nextReviewAt / 1000)}`,
      title: `🧠 تكرار متباعد: مراجعة "${item.topic}"`,
      message: `حان موعد مراجعة مادة ${item.subject} (${stageInfo.label}) لترسيخ المعلومات ومنع نسيانها في الامتحان! 🚀 هدف المرحلة: ${stageInfo.goal}`,
      time: 'الآن',
      createdAt: Date.now(),
      isRead: false,
      type: 'spaced_repetition' as const,
      actionLabel: 'مراجعة الدرس الآن 🧠',
      actionTab: 'revisions',
      badgeText: `المرحلة ${item.stage}/5`,
    };
  }

  /**
   * Trigger a test notification for an item to demo the spaced repetition alerts
   */
  public triggerManualTestNotification(id?: string) {
    const target = id ? this.items.find((i) => i.id === id) : this.getDueItems()[0] || this.items[0];
    if (!target) return null;

    const notif = {
      ...this.makeCompanionNotification(target),
      isTest: true,
    };

    // Send native browser notification
    browserNotification.sendNativeNotification(notif.title, {
      body: notif.message,
      tag: `spaced-test-${target.id}`,
      actionTab: 'revisions',
    });

    // Dispatch custom event for in-app listeners
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('taleb-spaced-repetition-alert', {
          detail: notif,
        })
      );
    }

    soundEngine.playSuccessPing();
    return notif;
  }

  /**
   * Periodic background scanner to alert student about due reviews
   */
  private startScanner() {
    if (typeof window === 'undefined') return;

    const checkAndAlert = () => {
      const dueItems = this.getDueItems();
      if (dueItems.length === 0) return;

      const todayStr = new Date().toDateString();
      const lastScan = localStorage.getItem(LAST_SCAN_KEY);

      // Only notify once per calendar day or if a high-priority item is overdue
      if (lastScan !== todayStr) {
        localStorage.setItem(LAST_SCAN_KEY, todayStr);
        const first = dueItems[0];
        const count = dueItems.length;

        const notif = this.makeCompanionNotification(first);

        browserNotification.sendNativeNotification(
          `🧠 تذكير التكرار المتباعد (${count} ${count === 1 ? 'درس مستحق' : 'دروس مستحقة'})`,
          {
            body: `حان وقت مراجعة "${first.topic}" في مادة ${first.subject} لترسيخها في الذاكرة الدائمة! 🚀`,
            tag: 'spaced-repetition-alert',
            actionTab: 'revisions',
          }
        );

        window.dispatchEvent(
          new CustomEvent('taleb-spaced-repetition-alert', {
            detail: notif,
          })
        );
      }
    };

    // Initial check
    setTimeout(checkAndAlert, 3000);

    // Periodic check every 15 minutes
    this.checkInterval = setInterval(checkAndAlert, 15 * 60 * 1000);
  }
}

export const spacedRepetitionService = new SpacedRepetitionService();
