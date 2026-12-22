import React, { useState, useEffect } from 'react';
import {
  Brain,
  History,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  Search,
  Filter,
  Sparkles,
  BookOpen,
  Timer,
  Clock,
  ArrowRight,
  TrendingUp,
  BellRing,
  RotateCcw,
  Zap,
  Award,
  Check,
  ChevronRight,
  Layers,
  HelpCircle,
  BarChart3,
  Bot,
  ExternalLink,
} from 'lucide-react';
import { StreamType, AcademicYearType } from '../types';
import { soundEngine } from '../utils/audio';
import {
  spacedRepetitionService,
  SpacedRepetitionItem,
  STAGE_DESCRIPTIONS,
} from '../utils/spacedRepetitionService';

export interface RevisionItem {
  id: string;
  subject: string;
  topic: string;
  dateStudied: string;
  masteryLevel: 'high' | 'medium' | 'needs_work';
  reviewIntervalDays: number;
  nextReviewDate: string;
  notes?: string;
  isReviewedToday?: boolean;
}

interface RevisionArchiveProps {
  currentStream: StreamType;
  currentAcademicYear: AcademicYearType;
  onAskAIAboutTopic?: (topic: string, subject: string) => void;
  onStartPomodoroForTopic?: (topic: string) => void;
}

type FilterStatus = 'all' | 'due' | 'in_progress' | 'mastered';

export const RevisionArchive: React.FC<RevisionArchiveProps> = ({
  currentStream,
  currentAcademicYear,
  onAskAIAboutTopic,
  onStartPomodoroForTopic,
}) => {
  const isBac = currentAcademicYear === '3as_bac';

  // State synchronized with spacedRepetitionService
  const [items, setItems] = useState<SpacedRepetitionItem[]>(() =>
    spacedRepetitionService.getItems()
  );

  useEffect(() => {
    const unsub = spacedRepetitionService.subscribe((newItems) => {
      setItems(newItems);
    });
    return () => unsub();
  }, []);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState<string>('all');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [activeFeedbackId, setActiveFeedbackId] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  // New item form state
  const [newSubject, setNewSubject] = useState('الرياضيات');
  const [newTopic, setNewTopic] = useState('');
  const [newNotes, setNewNotes] = useState('');

  const stats = spacedRepetitionService.getStats();
  const now = Date.now();

  const handleAddNew = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTopic.trim()) return;

    spacedRepetitionService.addItem(
      newSubject,
      newTopic.trim(),
      newNotes.trim() || undefined,
      'custom'
    );

    setNewTopic('');
    setNewNotes('');
    setIsAddModalOpen(false);
    setFeedbackMessage('تمت جدولة الدرس بنجاح! ستصلك أول مراجعة تذكيرية بعد 24 ساعة 🚀');
    setTimeout(() => setFeedbackMessage(null), 4000);
  };

  const handleReviewQuality = (id: string, quality: 'easy' | 'good' | 'hard') => {
    setActiveFeedbackId(id);
    const result = spacedRepetitionService.completeReview(id, quality);
    setFeedbackMessage(result.message);
    setTimeout(() => {
      setActiveFeedbackId(null);
      setFeedbackMessage(null);
    }, 3500);
  };

  const handleResetToStageOne = (id: string) => {
    spacedRepetitionService.resetToStageOne(id);
    setFeedbackMessage('تمت إعادة الدرس إلى المرحلة الأولى (المراجعة غداً) لضمان ثباته 💪');
    setTimeout(() => setFeedbackMessage(null), 3000);
  };

  const handleDelete = (id: string) => {
    spacedRepetitionService.removeItem(id);
    soundEngine.playSoftClick();
  };

  const handleTriggerTestAlert = (id?: string) => {
    spacedRepetitionService.triggerManualTestNotification(id);
    setFeedbackMessage('تم إرسال إشعار ذكي تجريبي لجهازك وتطبيقك الآن! 🔔');
    setTimeout(() => setFeedbackMessage(null), 3500);
  };

  // Filter items
  const filteredItems = items.filter((item) => {
    const isDue = now >= item.nextReviewAt;
    const isMastered = item.stage === 5;
    const isInProgress = !isMastered;

    if (statusFilter === 'due' && !isDue) return false;
    if (statusFilter === 'in_progress' && !isInProgress) return false;
    if (statusFilter === 'mastered' && !isMastered) return false;

    if (selectedSubjectFilter !== 'all' && item.subject !== selectedSubjectFilter) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTopic = item.topic.toLowerCase().includes(q);
      const matchSubject = item.subject.toLowerCase().includes(q);
      const matchNotes = item.notes?.toLowerCase().includes(q) || false;
      return matchTopic || matchSubject || matchNotes;
    }

    return true;
  });

  const subjectsList = Array.from(new Set(items.map((r) => r.subject)));

  return (
    <div className="space-y-6 animate-fade-in pb-16">
      {/* Toast Feedback Notification Banner */}
      {feedbackMessage && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl bg-teal-900/95 text-white border border-teal-400 shadow-2xl backdrop-blur-md flex items-center gap-3 animate-slide-down max-w-lg w-[90%]">
          <Brain className="w-5 h-5 text-teal-300 shrink-0 animate-pulse" />
          <p className="text-xs sm:text-sm font-bold flex-1">{feedbackMessage}</p>
        </div>
      )}

      {/* Main Spaced Repetition Hero Banner */}
      <div className="rounded-3xl bg-gradient-to-br from-teal-950 via-slate-900 to-indigo-950 border border-teal-500/30 text-white p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        {/* Background glow circle */}
        <div className="absolute -top-24 -left-24 w-80 h-80 bg-teal-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute -bottom-24 -right-24 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-3 py-1 rounded-full text-xs font-black bg-teal-500/20 text-teal-300 border border-teal-500/30 flex items-center gap-1.5 shadow-sm">
                <Brain className="w-4 h-4 text-teal-400" />
                نظام التكرار المتباعد الذكي (<bdi>Spaced Repetition</bdi>)
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                منحنى النسيان لإبنجهاوس 🧠
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl md:text-3xl font-black leading-tight">
              رسّخ دروسك في الذاكرة الدائمة واضمن تفوقك في البكالوريا 🎓
            </h2>

            <p className="text-xs sm:text-sm text-teal-100/80 leading-relaxed">
              وفقاً للعلم، ينسى الطالب أكثر من 70% من أي درس بعد 48 ساعة فقط إذا لم يراجعه! خوارزمية التطبيق ترسل لك إشعارات ذكية في 5 محطات زمنية محسوبة (بعد 24 ساعة، 3 أيام، أسبوع، أسبوعين، وشهر) لتحويل الحفظ المؤقت إلى استرجاع دائم يوم الامتحان.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row md:flex-col gap-2.5 shrink-0">
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-teal-500 to-emerald-600 hover:from-teal-600 hover:to-emerald-700 text-white font-black text-xs sm:text-sm shadow-lg shadow-teal-500/25 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة درس للتكرار المتباعد 🧠</span>
            </button>

            <button
              onClick={() => handleTriggerTestAlert()}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-white/10 hover:bg-white/15 text-teal-200 border border-white/10 font-bold text-xs transition cursor-pointer"
              title="إرسال إشعار تذكيري فوري لهاتفك للتأكد من وصول التنبيهات"
            >
              <BellRing className="w-3.5 h-3.5" />
              <span>تجربة إشعار ذكي فوري 🔔</span>
            </button>
          </div>
        </div>

        {/* Real-time Statistics Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-white/10 relative z-10">
          <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xs text-center">
            <span className="text-[11px] text-teal-300 font-bold block">إجمالي الدروس المجدولة</span>
            <span className="text-2xl font-black font-mono mt-1 block">{stats.total}</span>
          </div>

          <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 backdrop-blur-xs text-center">
            <div className="flex items-center justify-center gap-1 text-[11px] text-rose-300 font-bold">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping"></span>
              <span>مستحقة للمراجعة الآن</span>
            </div>
            <span className="text-2xl font-black font-mono mt-1 block text-rose-400">
              {stats.due}
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 backdrop-blur-xs text-center">
            <span className="text-[11px] text-indigo-300 font-bold block">قيد التكرار (مرحلة 1-4)</span>
            <span className="text-2xl font-black font-mono mt-1 block text-indigo-300">
              {stats.inProgress}
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 backdrop-blur-xs text-center">
            <span className="text-[11px] text-emerald-300 font-bold block">مثبتة نهائياً للبكالوريا (مرحلة 5)</span>
            <span className="text-2xl font-black font-mono mt-1 block text-emerald-400">
              {stats.mastered} 🎓
            </span>
          </div>
        </div>
      </div>

      {/* The 5 Spaced Repetition Stages Guide (خريطة محطات التكرار المتباعد) */}
      <div className="bg-white dark:bg-stone-900 rounded-3xl border border-slate-200 dark:border-stone-800 p-5 sm:p-6 shadow-sm">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-teal-600 dark:text-teal-400" />
            <h3 className="text-sm sm:text-base font-black text-slate-800 dark:text-white">
              محطات خوارزمية التكرار المتباعد المعتمدة في تطبيقك:
            </h3>
          </div>
          <span className="text-[11px] font-bold text-slate-400 hidden sm:inline">
            كل مرحلة تضاعف قوة التذكر
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
          {([1, 2, 3, 4, 5] as const).map((stageNum) => {
            const desc = STAGE_DESCRIPTIONS[stageNum];
            return (
              <div
                key={stageNum}
                className="p-3 rounded-2xl border border-slate-100 dark:border-stone-800 bg-slate-50/70 dark:bg-stone-850/50 space-y-1.5 transition hover:border-teal-500/40"
              >
                <div className="flex items-center justify-between">
                  <span className="w-6 h-6 rounded-full bg-teal-600 text-white text-xs font-black flex items-center justify-center shrink-0">
                    {stageNum}
                  </span>
                  <span className="text-[10px] font-extrabold text-teal-700 dark:text-teal-300">
                    {stageNum === 1
                      ? 'بعد 24 ساعة'
                      : stageNum === 2
                      ? 'بعد 3 أيام'
                      : stageNum === 3
                      ? 'بعد أسبوع'
                      : stageNum === 4
                      ? 'بعد أسبوعين'
                      : 'بعد شهر 🎓'}
                  </span>
                </div>
                <p className="text-[11px] font-bold text-slate-700 dark:text-stone-300 line-clamp-2">
                  {desc.goal}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Search and Filters Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        {/* Search */}
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute top-1/2 right-3 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث عن درس أو وحدة في جدول التكرار..."
            className="w-full text-xs rounded-2xl border border-slate-200 dark:border-stone-800 bg-white dark:bg-stone-900 pr-9 pl-3.5 py-2.5 text-slate-800 dark:text-white outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>

        {/* Status Filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto scrollbar-none py-1">
          <button
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition cursor-pointer shrink-0 ${
              statusFilter === 'all'
                ? 'bg-teal-600 text-white shadow-xs'
                : 'bg-white dark:bg-stone-900 text-slate-600 dark:text-stone-300 border border-slate-200 dark:border-stone-800 hover:bg-slate-50'
            }`}
          >
            الكل ({stats.total})
          </button>

          <button
            onClick={() => setStatusFilter('due')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition cursor-pointer shrink-0 flex items-center gap-1 ${
              statusFilter === 'due'
                ? 'bg-rose-500 text-white shadow-xs'
                : 'bg-white dark:bg-stone-900 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/60 hover:bg-rose-50 dark:hover:bg-rose-950/30'
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping"></span>
            <span>مستحقة اليوم ({stats.due})</span>
          </button>

          <button
            onClick={() => setStatusFilter('in_progress')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition cursor-pointer shrink-0 ${
              statusFilter === 'in_progress'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-white dark:bg-stone-900 text-slate-600 dark:text-stone-300 border border-slate-200 dark:border-stone-800 hover:bg-slate-50'
            }`}
          >
            قيد التكرار ({stats.inProgress})
          </button>

          <button
            onClick={() => setStatusFilter('mastered')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition cursor-pointer shrink-0 ${
              statusFilter === 'mastered'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-white dark:bg-stone-900 text-slate-600 dark:text-stone-300 border border-slate-200 dark:border-stone-800 hover:bg-slate-50'
            }`}
          >
            مثبتة في الذاكرة الدائمة ({stats.mastered})
          </button>
        </div>
      </div>

      {/* Subject Filter Pills */}
      {subjectsList.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5">
          <span className="text-[11px] font-bold text-slate-400 shrink-0">المادة:</span>
          <button
            onClick={() => setSelectedSubjectFilter('all')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer shrink-0 ${
              selectedSubjectFilter === 'all'
                ? 'bg-slate-800 text-white dark:bg-stone-700'
                : 'bg-slate-100 text-slate-600 dark:bg-stone-800 dark:text-stone-400'
            }`}
          >
            الكل
          </button>
          {subjectsList.map((sub) => (
            <button
              key={sub}
              onClick={() => setSelectedSubjectFilter(sub)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer shrink-0 ${
                selectedSubjectFilter === sub
                  ? 'bg-teal-600 text-white'
                  : 'bg-slate-100 text-slate-600 dark:bg-stone-800 dark:text-stone-400 hover:bg-slate-200'
              }`}
            >
              {sub}
            </button>
          ))}
        </div>
      )}

      {/* Spaced Repetition Items Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredItems.map((item) => {
          const isDue = now >= item.nextReviewAt;
          const isMastered = item.stage === 5;
          const stageDesc = (STAGE_DESCRIPTIONS as any)[item.stage] || STAGE_DESCRIPTIONS[1];

          // Format next review date/time
          const nextDate = new Date(item.nextReviewAt);
          const nextDateStr = nextDate.toLocaleDateString('ar-DZ', {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
          });

          return (
            <div
              key={item.id}
              className={`p-5 rounded-3xl border transition-all relative flex flex-col justify-between space-y-4 ${
                isDue
                  ? 'bg-white dark:bg-stone-900 border-rose-400 dark:border-rose-600 shadow-md ring-2 ring-rose-500/20'
                  : isMastered
                  ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-800/60'
                  : 'bg-white dark:bg-stone-900 border-slate-200/90 dark:border-stone-800 shadow-sm'
              }`}
            >
              {/* Card Top: Badges and Title */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
                      {item.subject}
                    </span>

                    {isDue && (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-500 text-white animate-pulse flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" />
                        مستحق للمراجعة الآن!
                      </span>
                    )}

                    {isMastered && (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-500 text-white flex items-center gap-1">
                        <Award className="w-3 h-3" />
                        مثبت نهائياً 🎓
                      </span>
                    )}

                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-stone-800 text-slate-600 dark:text-stone-300">
                      المرحلة {item.stage}/5
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleTriggerTestAlert(item.id)}
                      className="p-1.5 rounded-xl text-slate-400 hover:text-teal-600 hover:bg-slate-100 dark:hover:bg-stone-800 transition cursor-pointer"
                      title="إرسال تنبيه تجريبي لهذا الدرس الآن"
                    >
                      <BellRing className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(item.id)}
                      className="p-1.5 rounded-xl text-slate-300 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
                      title="حذف من دورة التكرار المتباعد"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <h3 className="text-sm sm:text-base font-extrabold text-slate-800 dark:text-white leading-snug">
                  {item.topic}
                </h3>

                {item.notes && (
                  <p className="text-xs text-slate-600 dark:text-stone-300 p-2.5 rounded-2xl bg-slate-50 dark:bg-stone-850/60 border border-slate-100 dark:border-stone-800 leading-relaxed">
                    💡 {item.notes}
                  </p>
                )}
              </div>

              {/* Stage Progress Bar (1 to 5) */}
              <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-stone-800">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-slate-500 dark:text-stone-400">
                    مستوى الترسيخ: <span className="text-teal-600 dark:text-teal-400 font-black">{item.retentionPercent}%</span>
                  </span>
                  <span className="text-[10px] text-slate-400 font-medium">
                    {stageDesc.label}
                  </span>
                </div>

                {/* 5-step visual segment progress */}
                <div className="grid grid-cols-5 gap-1 h-2">
                  {[1, 2, 3, 4, 5].map((seg) => (
                    <div
                      key={seg}
                      className={`h-full rounded-full transition-all ${
                        seg <= item.stage
                          ? seg === 5
                            ? 'bg-emerald-500'
                            : 'bg-teal-500'
                          : 'bg-slate-100 dark:bg-stone-800'
                      }`}
                    />
                  ))}
                </div>

                <div className="flex items-center justify-between text-[10px] text-slate-400 pt-0.5">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    المراجعة القادمة: <b className={isDue ? 'text-rose-500 font-black' : 'text-slate-600 dark:text-stone-300'}>{isDue ? 'الآن 🚨' : nextDateStr}</b>
                  </span>
                  <span>هدف: {stageDesc.goal.substring(0, 30)}...</span>
                </div>
              </div>

              {/* Assessment Buttons (SM-2 Style Evaluation) */}
              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-stone-800">
                <div className="text-[11px] font-bold text-slate-700 dark:text-stone-300 flex items-center justify-between">
                  <span>تقييم مراجعة هذه المحطة:</span>
                  {onAskAIAboutTopic && (
                    <button
                      type="button"
                      onClick={() => onAskAIAboutTopic(item.topic, item.subject)}
                      className="text-[10px] text-teal-600 dark:text-teal-400 hover:underline flex items-center gap-1 font-bold cursor-pointer"
                    >
                      <Bot className="w-3 h-3" />
                      <span>اختبرني بالذكاء الاصطناعي</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleReviewQuality(item.id, 'easy')}
                    className="p-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:hover:bg-emerald-900/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-[11px] font-black transition cursor-pointer text-center"
                    title="تذكرت كل القوانين والحلول بسهولة (+20% ثبات)"
                  >
                    🚀 متقن وسهل
                  </button>

                  <button
                    type="button"
                    onClick={() => handleReviewQuality(item.id, 'good')}
                    className="p-2 rounded-xl bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/50 dark:hover:bg-teal-900/50 border border-teal-200 dark:border-teal-800 text-teal-800 dark:text-teal-300 text-[11px] font-black transition cursor-pointer text-center"
                    title="استرجعت الأفكار بشكل جيد (+10% ثبات)"
                  >
                    👍 جيد ومقبول
                  </button>

                  <button
                    type="button"
                    onClick={() => handleReviewQuality(item.id, 'hard')}
                    className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 dark:hover:bg-rose-900/50 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-300 text-[11px] font-black transition cursor-pointer text-center"
                    title="نسيت بعض التفاصيل (إعادة غداً لترسيخها)"
                  >
                    🔄 صعب / نسيته
                  </button>
                </div>

                {/* Sub Action Bar */}
                <div className="flex items-center justify-between pt-1 text-[11px]">
                  <button
                    type="button"
                    onClick={() => handleResetToStageOne(item.id)}
                    className="text-slate-400 hover:text-slate-600 dark:hover:text-stone-300 text-[10px] flex items-center gap-1 cursor-pointer"
                    title="البدء من المرحلة الأولى مجدداً"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>إعادة من البداية</span>
                  </button>

                  {onStartPomodoroForTopic && (
                    <button
                      type="button"
                      onClick={() => onStartPomodoroForTopic(item.topic)}
                      className="text-indigo-600 dark:text-indigo-400 hover:underline text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Timer className="w-3 h-3" />
                      <span>جلسة بومودورو 25د</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Empty State */}
      {filteredItems.length === 0 && (
        <div className="text-center py-16 bg-white dark:bg-stone-900 rounded-3xl border border-slate-200 dark:border-stone-800 p-8 space-y-3">
          <BookOpen className="w-12 h-12 text-slate-300 dark:text-stone-700 mx-auto" />
          <h4 className="text-base font-bold text-slate-700 dark:text-stone-300">
            {statusFilter === 'due'
              ? '🎉 رائع جداً! لا توجد دروس مستحقة للمراجعة حالياً'
              : 'لا توجد دروس مسجلة في هذا القسم'}
          </h4>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            اضغط على "إضافة درس للتكرار المتباعد 🧠" في الأعلى، أو تصفح وحدات المنهاج لإضافتها بضغطة زر واحدة لمنع النسيان.
          </p>
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="px-5 py-2.5 rounded-2xl bg-teal-600 text-white font-bold text-xs hover:bg-teal-700 transition cursor-pointer inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>تسجيل أول درس الآن</span>
          </button>
        </div>
      )}

      {/* Add New Lesson Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-stone-900 border border-slate-200 dark:border-stone-800 shadow-2xl p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-stone-800">
              <div className="flex items-center gap-2">
                <Brain className="w-5 h-5 text-teal-600" />
                <h3 className="text-base font-black text-slate-800 dark:text-white">
                  جدولة درس جديد في التكرار المتباعد
                </h3>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-stone-200 transition"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-500 dark:text-stone-400 leading-relaxed">
              بمجرد حفظ الدرس، سيبدأ النظام بمحطة الـ 24 ساعة ثم يرسل لك إشعارات ذكية تلقائياً على هاتفك وحسابك في المواعيد المثالية للتثبيت.
            </p>

            <form onSubmit={handleAddNew} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1.5">
                  المادة
                </label>
                <select
                  value={newSubject}
                  onChange={(e) => setNewSubject(e.target.value)}
                  className="w-full text-xs rounded-2xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-800 p-3 text-slate-800 dark:text-white outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="الرياضيات">الرياضيات</option>
                  <option value="العلوم الفيزيائية">العلوم الفيزيائية</option>
                  {currentStream === 'tech_math' && (
                    <>
                      <option value="الهندسة المدنية">الهندسة المدنية</option>
                      <option value="الهندسة الميكانيكية">الهندسة الميكانيكية</option>
                      <option value="الهندسة الكهربائية">الهندسة الكهربائية</option>
                      <option value="هندسة الطرائق">هندسة الطرائق</option>
                    </>
                  )}
                  <option value="علوم الطبيعة والحياة">علوم الطبيعة والحياة</option>
                  <option value="الفلسفة">الفلسفة</option>
                  <option value="اللغة العربية">اللغة العربية وآدابها</option>
                  <option value="التاريخ والجغرافيا">التاريخ والجغرافيا</option>
                  <option value="العلوم الإسلامية">العلوم الإسلامية</option>
                  <option value="اللغة الإنجليزية">اللغة الإنجليزية</option>
                  <option value="اللغة الفرنسية">اللغة الفرنسية</option>
                  <option value="التسيير المحاسبي والمالي">التسيير المحاسبي والمالي</option>
                  <option value="الاقتصاد والمناجمنت">الاقتصاد والمناجمنت</option>
                  <option value="القانون">القانون</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1.5">
                  عنوان الدرس أو الوحدة
                </label>
                <input
                  type="text"
                  value={newTopic}
                  onChange={(e) => setNewTopic(e.target.value)}
                  placeholder="مثال: دراسة حركة الكواكب والأقمار الاصطناعية (قوانين كبلر)..."
                  className="w-full text-xs rounded-2xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-800 p-3 text-slate-800 dark:text-white outline-none focus:ring-2 focus:ring-teal-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1.5">
                  ملاحظات أو قوانين تود تذكرها عند المراجعة (اختياري)
                </label>
                <textarea
                  rows={2}
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  placeholder="مثال: التركيز على عبارة التسارع في المعلم الفلكي، وقانون الدور T² / r³ = ثابت..."
                  className="w-full text-xs rounded-2xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-800 p-3 text-slate-800 dark:text-white outline-none focus:ring-2 focus:ring-teal-500 leading-relaxed"
                />
              </div>

              <div className="p-3 rounded-2xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 text-[11px] text-teal-800 dark:text-teal-300 space-y-1">
                <p className="font-bold">⏰ جدول التكرار المبرمج لهذا الدرس:</p>
                <ul className="list-disc list-inside space-y-0.5 text-[10px]">
                  <li>المراجعة الأولى: غداً بعد 24 ساعة (تثبيت فوري)</li>
                  <li>المراجعة الثانية: بعد 3 أيام (استرجاع نشط)</li>
                  <li>المراجعة الثالثة: بعد أسبوع (حل مسائل)</li>
                  <li>المراجعة الرابعة والخامسة: بعد أسبوعين وشهر (تثبيت دائم للبكالوريا)</li>
                </ul>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 dark:text-stone-300 hover:bg-slate-100 dark:hover:bg-stone-800 cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-black transition shadow-sm cursor-pointer flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>تأكيد الإضافة والجدولة</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
