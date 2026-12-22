import React, { useState, useEffect, useMemo } from 'react';
import {
  Star,
  ThumbsUp,
  ThumbsDown,
  MessageSquare,
  Send,
  Sparkles,
  Plus,
  X,
  Heart,
  Award,
  CheckCircle2,
  Users,
  Filter,
  MessageCircle,
  Share2,
  Edit3,
  Trash2,
  Check,
  AlertCircle,
  Flag,
} from 'lucide-react';
import {
  AppReview,
  AppReviewReply,
  BlockedUserRecord,
  subscribeToAppReviews,
  subscribeToBlockedUsers,
  submitAppReview,
  updateAppReview,
  deleteAppReview,
  deleteReviewReply,
  toggleReviewLike,
  toggleReviewDislike,
  addReviewReply,
} from '../services/firestoreService';
import { UserAccount, StreamType, AcademicYearType } from '../types';
import { getStreamLabel } from '../data/streamsData';
import { soundEngine } from '../utils/audio';
import { auth, isGoogleAuthUser, onAuthStateChanged } from '../firebase';
import { GoogleAuthGateCard } from './GoogleAuthGateCard';
import { ReportBlockModal, ReportTarget } from './ReportBlockModal';

interface AppReviewsHubProps {
  account: UserAccount;
  currentStream?: StreamType;
  currentAcademicYear?: AcademicYearType;
}

const REVIEW_TAGS = [
  'تجربة البكالوريا 🎓',
  'شكر وتقدير 💖',
  'ميزة الذكاء الاصطناعي 🤖',
  'اقتراح تحسين 💡',
  'منبه بومودورو والجدول ⏰',
];

export const AppReviewsHub: React.FC<AppReviewsHubProps> = React.memo(({
  account,
  currentStream,
  currentAcademicYear = '3as_bac',
}) => {
  const [reviews, setReviews] = useState<AppReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [blockedUsers, setBlockedUsers] = useState<BlockedUserRecord[]>([]);
  const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null);

  const [isGoogle, setIsGoogle] = useState<boolean>(() => isGoogleAuthUser(auth.currentUser));

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      setIsGoogle(isGoogleAuthUser(user));
    });
    return () => unsubAuth();
  }, []);

  useEffect(() => {
    const unsub = subscribeToBlockedUsers((list) => setBlockedUsers(list));
    return () => unsub();
  }, []);

  const blockedUidSet = useMemo(
    () => new Set(blockedUsers.map((b) => b.blockedUid)),
    [blockedUsers]
  );

  // Form states with profile enrichment
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [selectedTag, setSelectedTag] = useState<string>(REVIEW_TAGS[0]);
  const [content, setContent] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  const effectiveAcademicYear = account.academicYear || currentAcademicYear;

  const getAcademicYearBadge = (academicYear?: string | null): string | null => {
    const raw = (academicYear || '').trim();
    if (!raw) return null;
    if (raw === '4am_bem') return 'طالب شهادة BEM 📚';
    if (raw === '1as') return 'طالب 1 ثانوي (1AS) 📘';
    if (raw === '2as') return 'طالب 2 ثانوي (2AS) 📗';
    if (raw === '3as_bac') return 'طالب بكالوريا 3AS 🎓';
    return raw;
  };

  // Computed sanitized author name based on academic level
  const getInitialAuthorName = () => {
    const raw = (account.name || '').trim();
    if (effectiveAcademicYear === '3as_bac' && (raw.includes('بيام') || raw.includes('BEM'))) {
      return 'طالب بكالوريا 2027';
    }
    if (raw) return raw;
    if (effectiveAcademicYear === '4am_bem') return 'طالب شهادة BEM';
    if (effectiveAcademicYear === '1as') return 'طالب الأولى ثانوي (1AS)';
    if (effectiveAcademicYear === '2as') return 'طالب الثانية ثانوي (2AS)';
    return 'طالب بكالوريا 2027';
  };

  const [authorNameInput, setAuthorNameInput] = useState<string>(getInitialAuthorName);
  const [showTargetGrade, setShowTargetGrade] = useState<boolean>(false);
  const [showStudentNote, setShowStudentNote] = useState<boolean>(false);
  const [targetGradeInput, setTargetGradeInput] = useState<string>(account.targetGrade || '17.50');
  const [studentNoteInput, setStudentNoteInput] = useState<string>(
    account.note || account.bio || 'طموحي نيل البكالوريا بمعدل ممتاز إن شاء الله 🎯'
  );

  // Filter & Search
  const [activeFilter, setActiveFilter] = useState<'all' | 'highest' | 'with_replies'>('all');

  // Expanded replies state
  const [expandedReplies, setExpandedReplies] = useState<{ [reviewId: string]: boolean }>({});
  const [replyInputs, setReplyInputs] = useState<{ [reviewId: string]: string }>({});
  const [submittingReply, setSubmittingReply] = useState<{ [reviewId: string]: boolean }>({});

  // Owner edit/delete states
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [editAuthorName, setEditAuthorName] = useState<string>('');
  const [editRating, setEditRating] = useState<number>(5);
  const [editTag, setEditTag] = useState<string>(REVIEW_TAGS[0]);
  const [editContent, setEditContent] = useState<string>('');
  const [editShowTargetGrade, setEditShowTargetGrade] = useState<boolean>(false);
  const [editTargetGrade, setEditTargetGrade] = useState<string>('');
  const [editShowStudentNote, setEditShowStudentNote] = useState<boolean>(false);
  const [editStudentNote, setEditStudentNote] = useState<string>('');
  const [savingEdit, setSavingEdit] = useState<boolean>(false);
  const [confirmDeleteReviewId, setConfirmDeleteReviewId] = useState<string | null>(null);
  const [deletingReviewId, setDeletingReviewId] = useState<string | null>(null);
  const [confirmDeleteReplyId, setConfirmDeleteReplyId] = useState<string | null>(null);
  const [deletingReplyId, setDeletingReplyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    const unsubscribe = subscribeToAppReviews((items) => {
      setReviews(items);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Stats calculation
  const totalReviews = reviews.length;
  const averageRating = useMemo(() => {
    return totalReviews > 0
      ? (reviews.reduce((acc, r) => acc + (r.rating || 5), 0) / totalReviews).toFixed(1)
      : '5.0';
  }, [reviews, totalReviews]);

  const ratingCounts = useMemo(() => {
    return [5, 4, 3, 2, 1].map((stars) => {
      const count = reviews.filter((r) => Math.round(r.rating) === stars).length;
      const pct = totalReviews > 0 ? (count / totalReviews) * 100 : 0;
      return { stars, count, pct };
    });
  }, [reviews, totalReviews]);

  const handleToggleReplies = (reviewId: string) => {
    setExpandedReplies((prev) => ({ ...prev, [reviewId]: !prev[reviewId] }));
  };

  const handleLike = async (reviewId: string) => {
    if (!isGoogle) {
      setActionError('سجّل دخولك بحساب Google للتصويت أو التفاعل مع التقييمات.');
      return;
    }
    soundEngine.playSuccessPing();
    await toggleReviewLike(reviewId);
  };

  const handleDislike = async (reviewId: string) => {
    if (!isGoogle) {
      setActionError('سجّل دخولك بحساب Google للتصويت أو التفاعل مع التقييمات.');
      return;
    }
    soundEngine.playCardFlip();
    await toggleReviewDislike(reviewId);
  };

  const handleSendReply = async (reviewId: string) => {
    if (!isGoogle) {
      setActionError('سجّل دخولك بحساب Google لإضافة رد على التقييمات.');
      return;
    }
    const text = (replyInputs[reviewId] || '').trim();
    if (!text || !account.studentId) return;

    setSubmittingReply((prev) => ({ ...prev, [reviewId]: true }));
    soundEngine.playSuccessPing();

    try {
      await addReviewReply(reviewId, {
        studentId: account.studentId,
        authorName: account.name || 'طالب متفوق',
        stream: account.stream || currentStream || 'scientific',
        content: text,
      });

      setReplyInputs((prev) => ({ ...prev, [reviewId]: '' }));
      // Ensure replies view is open
      setExpandedReplies((prev) => ({ ...prev, [reviewId]: true }));
    } catch (err) {
      console.error('Failed to submit reply:', err);
    } finally {
      setSubmittingReply((prev) => ({ ...prev, [reviewId]: false }));
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isGoogle) {
      setActionError('سجّل دخولك بحساب Google لنشر تقييمك.');
      return;
    }
    if (!content.trim() || submitting) return;

    setSubmitting(true);
    setActionError(null);
    soundEngine.playSuccessPing();

    try {
      const sanitizedName = authorNameInput.trim() || getInitialAuthorName();
      await submitAppReview({
        studentId: account.studentId || 'STUDENT',
        authorName: sanitizedName,
        academicYear: effectiveAcademicYear,
        stream: account.stream || currentStream || 'scientific',
        targetGrade: showTargetGrade && targetGradeInput.trim() ? targetGradeInput.trim() : undefined,
        studentNote: showStudentNote && studentNoteInput.trim() ? studentNoteInput.trim() : undefined,
        rating,
        tag: selectedTag,
        content: content.trim(),
      });

      setContent('');
      setShowTargetGrade(false);
      setShowStudentNote(false);
      setFormSuccess('تم نشر تقييمك ورأيك بنجاح بالمعلومات الأكاديمية الصحيحة! شكراً لمساهمتك في مجتمع طالب متفوق 🌟');
      setTimeout(() => {
        setFormSuccess(null);
        setIsFormOpen(false);
      }, 2000);
    } catch (err) {
      console.error('Failed to submit review:', err);
      setActionError('تعذّر نشر التقييم، يرجى المحاولة مرة أخرى.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartEditReview = (rev: AppReview) => {
    setActionError(null);
    setConfirmDeleteReviewId(null);
    setEditingReviewId(rev.id);
    setEditAuthorName(rev.authorName || '');
    setEditRating(rev.rating || 5);
    setEditTag(rev.tag || REVIEW_TAGS[0]);
    setEditContent(rev.content || '');
    setEditShowTargetGrade(Boolean(rev.targetGrade));
    setEditTargetGrade(rev.targetGrade || '');
    setEditShowStudentNote(Boolean(rev.studentNote));
    setEditStudentNote(rev.studentNote || '');
  };

  const handleSaveEditReview = async (reviewId: string) => {
    if (!editContent.trim() || savingEdit) return;
    setSavingEdit(true);
    setActionError(null);
    try {
      await updateAppReview(reviewId, {
        authorName: editAuthorName.trim() || getInitialAuthorName(),
        rating: editRating,
        tag: editTag,
        content: editContent.trim(),
        targetGrade: editShowTargetGrade ? editTargetGrade.trim() : null,
        studentNote: editShowStudentNote ? editStudentNote.trim() : null,
      });
      setEditingReviewId(null);
      soundEngine.playSuccessPing();
    } catch (err) {
      console.error('Failed to update review:', err);
      setActionError('تعذّر تعديل التقييم. تأكد من اتصالك وأعد المحاولة.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    if (deletingReviewId) return;
    setDeletingReviewId(reviewId);
    setActionError(null);
    try {
      await deleteAppReview(reviewId);
      setConfirmDeleteReviewId(null);
      soundEngine.playSoftClick();
    } catch (err) {
      console.error('Failed to delete review:', err);
      setActionError('تعذّر حذف التقييم.');
    } finally {
      setDeletingReviewId(null);
    }
  };

  const handleDeleteReply = async (reviewId: string, replyId: string) => {
    if (deletingReplyId) return;
    setDeletingReplyId(replyId);
    setActionError(null);
    try {
      await deleteReviewReply(reviewId, replyId);
      setConfirmDeleteReplyId(null);
      soundEngine.playSoftClick();
    } catch (err) {
      console.error('Failed to delete reply:', err);
      setActionError('تعذّر حذف الرد.');
    } finally {
      setDeletingReplyId(null);
    }
  };

  // Filtered list
  const filteredReviews = useMemo(() => {
    return reviews
      .filter((r) => !(r.ownerUid && blockedUidSet.has(r.ownerUid)))
      .filter((r) => {
        if (activeFilter === 'highest') return r.rating >= 4.5;
        if (activeFilter === 'with_replies') return r.replies && r.replies.length > 0;
        return true;
      })
      .sort((a, b) => {
        if (activeFilter === 'highest') return b.rating - a.rating;
        return (b.createdAt?.toMillis?.() || b.createdAt || 0) - (a.createdAt?.toMillis?.() || a.createdAt || 0);
      });
  }, [reviews, activeFilter, blockedUidSet]);

  return (
    <div className="space-y-6 animate-fade-in text-right">
      {/* HERO BANNER & STATS CARD */}
      <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-teal-600 via-teal-700 to-emerald-800 text-white shadow-xl relative overflow-hidden">
        <div className="absolute -top-12 -left-12 w-48 h-48 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -bottom-12 -right-12 w-48 h-48 bg-emerald-400/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center md:text-right">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-amber-300 font-extrabold text-xs">
              <Users className="w-3.5 h-3.5" />
              <span>مجتمع طلاب حقيقيين 100% • خالي تماماً من أي روبوتات أو حسابات وهمية 🇩🇿</span>
            </div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-black">
              آراء وتقييمات مستخدمي تطبيق «طالب متفوق»
            </h1>
            <p className="text-xs text-sm text-teal-100 max-w-xl leading-relaxed">
              شارك تجربتك الحقيقية، قيّم الميزات، وتفاعل مع آراء زملائك من كافة ولايات الوطن لتقديم الدعم والتحفيز لبعضنا البعض نحو الامتياز في البكالوريا!
            </p>
          </div>

          <div className="flex flex-col items-center gap-3 shrink-0">
            {/* Score pill */}
            <div className="px-6 py-4 rounded-2xl bg-white/15 backdrop-blur-md border border-white/20 text-center flex flex-col items-center shadow-lg">
              <div className="flex items-center gap-1.5">
                <span className="text-3xl sm:text-4xl font-black text-amber-300">{averageRating}</span>
                <span className="text-sm text-teal-200 font-bold">/ 5</span>
              </div>
              <div className="flex items-center gap-1 mt-1 text-amber-300">
                {[1, 2, 3, 4, 5].map((i) => (
                  <Star
                    key={i}
                    className={`w-4 h-4 ${
                      i <= Math.round(Number(averageRating))
                        ? 'fill-amber-300 text-amber-300'
                        : 'text-white/40'
                    }`}
                  />
                ))}
              </div>
              <span className="text-[11px] text-teal-100 mt-1 font-semibold">
                استناداً إلى {totalReviews} تقييم حقيقي
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                setIsFormOpen(true);
                soundEngine.playSuccessPing();
              }}
              className="w-full px-5 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-900 font-black text-xs sm:text-sm transition-all shadow-lg shadow-amber-400/20 active:scale-95 cursor-pointer flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>أضف تقييمك ورأيك الآن ✍️</span>
            </button>
          </div>
        </div>
      </div>

      {!isGoogle && (
        <GoogleAuthGateCard
          compact
          title="تصفح الآراء مفتوح للجميع — الكتابة تتطلب حساب Google"
          description="يمكنك قراءة جميع تقييمات الطلاب الآن. سجّل دخولك بحساب Google لإضافة تقييم أو رد أو تصويت."
        />
      )}

      {/* RATING BREAKDOWN & FILTERS BAR */}
      <div className="p-4 sm:p-6 rounded-3xl bg-white dark:bg-stone-900 border border-slate-200/80 dark:border-stone-800 shadow-sm flex flex-col lg:flex-row items-center justify-between gap-5">
        {/* Star breakdown */}
        <div className="flex items-center gap-3 sm:gap-4 overflow-x-auto w-full lg:w-auto scrollbar-none pb-1">
          {ratingCounts.map((rc) => (
            <div key={rc.stars} className="flex items-center gap-1.5 text-xs shrink-0">
              <span className="font-bold text-slate-700 dark:text-stone-300 flex items-center gap-0.5">
                <span>{rc.stars}</span>
                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
              </span>
              <div className="w-16 sm:w-20 h-2 bg-slate-100 dark:bg-stone-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-amber-400 rounded-full transition-all duration-500"
                  style={{ width: `${rc.pct}%` }}
                />
              </div>
              <span className="text-[10px] text-slate-400 font-mono">({rc.count})</span>
            </div>
          ))}
        </div>

        {/* Filter buttons */}
        <div className="flex items-center gap-1.5 self-stretch lg:self-auto justify-end text-xs">
          <span className="text-slate-400 font-bold ml-1 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" />
            <span>تصفية:</span>
          </span>
          {[
            { id: 'all', label: 'الأحدث ⏱️' },
            { id: 'highest', label: 'الأعلى تقييماً ⭐' },
            { id: 'with_replies', label: 'مع ردود 💬' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setActiveFilter(f.id as any)}
              className={`px-3 py-1.5 rounded-xl font-bold transition cursor-pointer text-xs ${
                activeFilter === f.id
                  ? 'bg-teal-600 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-stone-800 text-slate-600 dark:text-stone-300 hover:bg-slate-200'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* MODAL / FORM FOR WRITING A REVIEW */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/70 backdrop-blur-sm animate-fade-in">
          <div className="relative w-full max-w-lg bg-white dark:bg-stone-900 rounded-3xl border border-teal-500/30 shadow-2xl p-5 sm:p-7 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-150 dark:border-stone-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-teal-600 text-white flex items-center justify-center font-bold">
                  ✍️
                </div>
                <h3 className="font-extrabold text-base text-slate-800 dark:text-white">
                  أضف رأيك وتقييمك لتطبيق «طالب متفوق»
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-stone-800 flex items-center justify-center text-slate-500 hover:text-slate-800 dark:hover:text-white transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!isGoogle ? (
              <GoogleAuthGateCard
                compact
                title="سجّل دخولك بـ Google لإضافة تقييمك"
                description="ربط حسابك بـ Google يحافظ على تقدمك الدراسي ويمنع التقييمات الوهمية."
              />
            ) : formSuccess ? (
              <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-bold text-center space-y-2 animate-bounce">
                <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-600" />
                <p>{formSuccess}</p>
              </div>
            ) : (
              <form onSubmit={handleSubmitReview} className="space-y-4">
                {/* Star Rating Picker */}
                <div className="space-y-1 text-center py-2 bg-slate-50 dark:bg-stone-850 rounded-2xl border border-slate-100 dark:border-stone-800">
                  <span className="text-xs font-bold text-slate-700 dark:text-stone-300 block">
                    كم نجمة تمنح التطبيق؟ ⭐
                  </span>
                  <div className="flex items-center justify-center gap-2 pt-1">
                    {[1, 2, 3, 4, 5].map((starVal) => {
                      const isFilled = starVal <= (hoverRating || rating);
                      return (
                        <button
                          key={starVal}
                          type="button"
                          onMouseEnter={() => setHoverRating(starVal)}
                          onMouseLeave={() => setHoverRating(0)}
                          onClick={() => {
                            setRating(starVal);
                            soundEngine.playSuccessPing();
                          }}
                          className="p-1 transition-transform hover:scale-125 cursor-pointer"
                        >
                          <Star
                            className={`w-7 h-7 sm:w-8 sm:h-8 transition ${
                              isFilled
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-slate-300 dark:text-stone-700'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                  <span className="text-[11px] font-extrabold text-amber-600 dark:text-amber-400 block">
                    {rating === 5
                      ? 'ممتاز جداً 🌟 (تجربة استثنائية للبكالوريا)'
                      : rating === 4
                      ? 'جيد جداً 👍'
                      : rating === 3
                      ? 'متوسط ⚖️'
                      : 'يحتاج تحسين 🛠️'}
                  </span>
                </div>

                {/* Category Tags */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-stone-300 block">
                    اختر تصنيف رأيك:
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {REVIEW_TAGS.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setSelectedTag(tag)}
                        className={`px-3 py-1 rounded-xl text-xs font-bold transition cursor-pointer ${
                          selectedTag === tag
                            ? 'bg-teal-600 text-white shadow-sm'
                            : 'bg-slate-100 dark:bg-stone-800 text-slate-700 dark:text-stone-300 hover:bg-slate-200'
                        }`}
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Content text area */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-stone-300 block">
                    رأيك وتجربتك بالتفصيل:
                  </label>
                  <textarea
                    rows={4}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    required
                    placeholder="اكتب هنا ما أعجبك في المنصة، أو اقتراحاتك لتطويرها، وكيف ساعدتك في مشوارك نحو البكالوريا..."
                    className="w-full p-3 rounded-2xl bg-slate-50 dark:bg-stone-850 border border-slate-200 dark:border-stone-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>

                {/* Author Info & Profile Enrichment Card */}
                <div className="p-3.5 rounded-2xl bg-teal-50/70 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800/70 space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-teal-200/50 dark:border-teal-800/50 text-xs font-black text-teal-900 dark:text-teal-200">
                    <span>بيانات الطالب التي ستظهر مع رأيك للجميع 🪪</span>
                    {getAcademicYearBadge(effectiveAcademicYear) && (
                      <span className="px-2 py-0.5 rounded-full bg-teal-600 text-white text-[10px] font-bold">
                        {getAcademicYearBadge(effectiveAcademicYear)}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-[11px] font-bold text-slate-700 dark:text-stone-300 block mb-1">
                        اسم الطالب / اللقب المستعار:
                      </label>
                      <input
                        type="text"
                        value={authorNameInput}
                        onChange={(e) => setAuthorNameInput(e.target.value)}
                        placeholder="مثال: طالب بكالوريا 2027"
                        className="w-full p-2 rounded-xl bg-white dark:bg-stone-850 border border-slate-200 dark:border-stone-700 text-xs font-bold text-slate-900 dark:text-white"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-slate-700 dark:text-stone-300 block mb-1">
                        الشعبة الأكاديمية:
                      </label>
                      <div className="p-2 rounded-xl bg-slate-100 dark:bg-stone-800 text-xs font-bold text-slate-700 dark:text-stone-300 break-words whitespace-normal border border-slate-200 dark:border-stone-700">
                        {getStreamLabel(account.stream || currentStream || 'scientific')}
                      </div>
                    </div>
                  </div>

                  {/* Optional toggles (default unchecked) */}
                  <div className="space-y-2 pt-1">
                    <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-stone-300 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={showTargetGrade}
                        onChange={(e) => setShowTargetGrade(e.target.checked)}
                        className="w-4 h-4 rounded accent-teal-600 cursor-pointer"
                      />
                      <span>أظهر معدلي المستهدف</span>
                    </label>
                    {showTargetGrade && (
                      <input
                        type="text"
                        value={targetGradeInput}
                        onChange={(e) => setTargetGradeInput(e.target.value)}
                        placeholder="مثال: 17.50 أو 18.00"
                        className="w-full p-2 rounded-xl bg-white dark:bg-stone-850 border border-slate-200 dark:border-stone-700 text-xs font-bold text-slate-900 dark:text-white"
                      />
                    )}

                    <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-stone-300 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={showStudentNote}
                        onChange={(e) => setShowStudentNote(e.target.checked)}
                        className="w-4 h-4 rounded accent-teal-600 cursor-pointer"
                      />
                      <span>أظهر ملاحظتي</span>
                    </label>
                    {showStudentNote && (
                      <input
                        type="text"
                        value={studentNoteInput}
                        onChange={(e) => setStudentNoteInput(e.target.value)}
                        placeholder="مثال: العزيمة تصنع المستحيل ونيل الامتياز!"
                        className="w-full p-2 rounded-xl bg-white dark:bg-stone-850 border border-slate-200 dark:border-stone-700 text-xs text-slate-900 dark:text-white"
                      />
                    )}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsFormOpen(false)}
                    className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-stone-800 text-slate-700 dark:text-stone-300 text-xs font-bold hover:bg-slate-200 transition cursor-pointer"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || !content.trim()}
                    className="px-6 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-bold transition shadow-md shadow-teal-500/20 cursor-pointer flex items-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{submitting ? 'جاري النشر...' : 'نشر الرأي للجميع 🚀'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* INLINE ACTION ERROR BANNER */}
      {actionError && (
        <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{actionError}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="p-1 text-rose-500 hover:text-rose-700 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* REVIEWS LIST */}
      <div className="space-y-4">
        {loading ? (
          <div className="py-16 text-center space-y-3">
            <div className="w-10 h-10 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs text-slate-400 font-bold">جاري تحميل آراء وتقييمات الطلبة...</p>
          </div>
        ) : filteredReviews.length === 0 ? (
          <div className="py-12 bg-white dark:bg-stone-900 rounded-3xl border border-slate-200 dark:border-stone-800 text-center space-y-2 p-6">
            <MessageSquare className="w-12 h-12 text-slate-300 dark:text-stone-700 mx-auto" />
            <h4 className="font-bold text-sm text-slate-800 dark:text-white">لا توجد تقييمات بهذا الفلتر</h4>
            <p className="text-xs text-slate-400">كن أول من يشارك زملاءه رأيه وتقييمه لتطبيق طالب متفوق!</p>
          </div>
        ) : (
          filteredReviews.map((rev) => {
            const currentUid = auth.currentUser?.uid;
            const isOwner = Boolean(currentUid && rev.ownerUid && rev.ownerUid === currentUid);
            const hasLiked = Boolean(currentUid && rev.likes?.includes(currentUid));
            const hasDisliked = Boolean(currentUid && rev.dislikes?.includes(currentUid));
            const isRepliesOpen = expandedReplies[rev.id] || false;
            const replyText = replyInputs[rev.id] || '';
            const isReplying = submittingReply[rev.id] || false;
            const repliesCount = rev.replies?.length || 0;
            const academicYearBadge = getAcademicYearBadge(rev.academicYear);
            const isEditingThis = editingReviewId === rev.id;

            return (
              <div
                key={rev.id}
                className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-stone-900 border border-slate-200/80 dark:border-stone-800 shadow-sm space-y-3 transition-all hover:border-teal-500/40"
              >
                {/* Header: Author + Rating + Tag */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-teal-600 to-emerald-600 text-white flex items-center justify-center font-black text-sm shadow-md">
                      {rev.authorName ? rev.authorName.charAt(0) : 'ط'}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-black text-sm text-slate-900 dark:text-white">
                          {rev.authorName}
                        </span>
                        {academicYearBadge && (
                          <span className="px-2 py-0.5 rounded-full bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/80 text-[10px] font-bold text-teal-700 dark:text-teal-300">
                            {academicYearBadge}
                          </span>
                        )}
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-stone-800 text-[10px] font-bold text-slate-600 dark:text-stone-300">
                          {getStreamLabel(rev.stream)}
                        </span>
                        {rev.targetGrade && (
                          <span className="px-1.5 py-0.5 rounded-md bg-amber-500/10 text-amber-700 dark:text-amber-300 text-[10px] font-mono font-bold">
                            🎯 المعدل المستهدف: {rev.targetGrade}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <div className="flex items-center gap-0.5 text-amber-400">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`w-3.5 h-3.5 ${
                                s <= rev.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-200 dark:text-stone-700'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {rev.rating}.0
                        </span>
                      </div>
                    </div>
                  </div>

                  <span className="px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-stone-800 text-slate-600 dark:text-stone-300 text-xs font-bold">
                    {rev.tag}
                  </span>
                </div>

                {/* Review Body or Inline Edit Mode */}
                {isEditingThis ? (
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-stone-850 border border-teal-500/40 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-teal-700 dark:text-teal-300">
                        تعديل التقييم
                      </span>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((starVal) => (
                          <button
                            key={starVal}
                            type="button"
                            onClick={() => setEditRating(starVal)}
                            className="p-0.5 cursor-pointer"
                          >
                            <Star
                              className={`w-4 h-4 ${
                                starVal <= editRating
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-slate-300 dark:text-stone-700'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>

                    <input
                      type="text"
                      value={editAuthorName}
                      onChange={(e) => setEditAuthorName(e.target.value)}
                      placeholder="اسم الطالب"
                      className="w-full p-2 rounded-xl bg-white dark:bg-stone-900 border border-slate-200 dark:border-stone-700 text-xs font-bold text-slate-900 dark:text-white"
                    />

                    <div className="flex flex-wrap gap-1.5">
                      {REVIEW_TAGS.map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => setEditTag(tag)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                            editTag === tag
                              ? 'bg-teal-600 text-white'
                              : 'bg-white dark:bg-stone-900 text-slate-600 dark:text-stone-300 border border-slate-200 dark:border-stone-700'
                          }`}
                        >
                          {tag}
                        </button>
                      ))}
                    </div>

                    <textarea
                      rows={3}
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      className="w-full p-2.5 rounded-xl bg-white dark:bg-stone-900 border border-slate-200 dark:border-stone-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />

                    <div className="space-y-2">
                      <label className="flex items-center gap-2 text-[11px] font-bold text-slate-700 dark:text-stone-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editShowTargetGrade}
                          onChange={(e) => setEditShowTargetGrade(e.target.checked)}
                          className="w-3.5 h-3.5 rounded accent-teal-600"
                        />
                        <span>أظهر معدلي المستهدف</span>
                      </label>
                      {editShowTargetGrade && (
                        <input
                          type="text"
                          value={editTargetGrade}
                          onChange={(e) => setEditTargetGrade(e.target.value)}
                          placeholder="مثال: 17.50"
                          className="w-full p-2 rounded-xl bg-white dark:bg-stone-900 border border-slate-200 dark:border-stone-700 text-xs font-bold text-slate-900 dark:text-white"
                        />
                      )}

                      <label className="flex items-center gap-2 text-[11px] font-bold text-slate-700 dark:text-stone-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editShowStudentNote}
                          onChange={(e) => setEditShowStudentNote(e.target.checked)}
                          className="w-3.5 h-3.5 rounded accent-teal-600"
                        />
                        <span>أظهر ملاحظتي</span>
                      </label>
                      {editShowStudentNote && (
                        <input
                          type="text"
                          value={editStudentNote}
                          onChange={(e) => setEditStudentNote(e.target.value)}
                          placeholder="ملاحظتك..."
                          className="w-full p-2 rounded-xl bg-white dark:bg-stone-900 border border-slate-200 dark:border-stone-700 text-xs text-slate-900 dark:text-white"
                        />
                      )}
                    </div>

                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingReviewId(null)}
                        className="px-3 py-1.5 rounded-xl bg-slate-200 dark:bg-stone-800 text-slate-700 dark:text-stone-300 text-xs font-bold cursor-pointer"
                      >
                        إلغاء
                      </button>
                      <button
                        type="button"
                        disabled={savingEdit || !editContent.trim()}
                        onClick={() => handleSaveEditReview(rev.id)}
                        className="px-4 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{savingEdit ? 'جاري الحفظ...' : 'حفظ التعديلات'}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-stone-300 leading-relaxed whitespace-pre-line pt-1">
                      {rev.content}
                    </p>

                    {/* Student Motto / Note if present */}
                    {rev.studentNote && (
                      <div className="text-[11px] px-3 py-1.5 rounded-xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200/60 dark:border-teal-800/60 text-teal-800 dark:text-teal-300 font-medium flex items-center gap-2">
                        <span className="font-bold">شعار وملاحظة الطالب:</span>
                        <span>«{rev.studentNote}»</span>
                      </div>
                    )}
                  </>
                )}

                {/* Action Bar: Like, Dislike, Replies Button, and Owner Edit/Delete */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-stone-800 text-xs">
                  <div className="flex items-center gap-2">
                    {/* Like Button */}
                    <button
                      type="button"
                      onClick={() => handleLike(rev.id)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold transition cursor-pointer active:scale-95 ${
                        hasLiked
                          ? 'bg-teal-600 text-white shadow-sm'
                          : 'bg-slate-100 dark:bg-stone-800 text-slate-700 dark:text-stone-300 hover:bg-slate-200'
                      }`}
                      title="إعجاب بالرأي"
                    >
                      <ThumbsUp className={`w-3.5 h-3.5 ${hasLiked ? 'fill-current' : ''}`} />
                      <span>{rev.likes?.length || 0}</span>
                    </button>

                    {/* Dislike Button */}
                    <button
                      type="button"
                      onClick={() => handleDislike(rev.id)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold transition cursor-pointer active:scale-95 ${
                        hasDisliked
                          ? 'bg-rose-600 text-white shadow-sm'
                          : 'bg-slate-100 dark:bg-stone-800 text-slate-700 dark:text-stone-300 hover:bg-slate-200'
                      }`}
                      title="عدم إعجاب"
                    >
                      <ThumbsDown className={`w-3.5 h-3.5 ${hasDisliked ? 'fill-current' : ''}`} />
                      <span>{rev.dislikes?.length || 0}</span>
                    </button>

                    {/* Replies Toggle Button */}
                    <button
                      type="button"
                      onClick={() => handleToggleReplies(rev.id)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold transition cursor-pointer ${
                        isRepliesOpen
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'bg-slate-100 dark:bg-stone-800 text-slate-700 dark:text-stone-300 hover:bg-slate-200'
                      }`}
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>الردود ({repliesCount})</span>
                    </button>
                  </div>

                  {/* Owner-only Edit & Delete Controls OR Report/Block for other users */}
                  {isOwner ? (
                    <div className="flex items-center gap-1.5">
                      {!isEditingThis && (
                        <button
                          type="button"
                          onClick={() => handleStartEditReview(rev)}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-stone-800 hover:bg-teal-50 dark:hover:bg-teal-950/50 text-slate-700 dark:text-stone-300 hover:text-teal-700 dark:hover:text-teal-300 font-bold transition cursor-pointer"
                          title="تعديل التقييم"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>تعديل</span>
                        </button>
                      )}

                      {confirmDeleteReviewId === rev.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={deletingReviewId === rev.id}
                            onClick={() => handleDeleteReview(rev.id)}
                            className="px-2.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-bold text-[11px] transition cursor-pointer"
                          >
                            {deletingReviewId === rev.id ? 'جاري الحذف...' : 'تأكيد الحذف'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteReviewId(null)}
                            className="px-2 py-1.5 rounded-xl bg-slate-200 dark:bg-stone-700 text-slate-700 dark:text-stone-300 font-bold text-[11px] cursor-pointer"
                          >
                            إلغاء
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingReviewId(null);
                            setConfirmDeleteReviewId(rev.id);
                          }}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-950/60 text-rose-600 dark:text-rose-400 font-bold transition cursor-pointer"
                          title="حذف التقييم"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>حذف</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        setReportTarget({
                          type: 'review',
                          id: rev.id,
                          uid: rev.ownerUid,
                          studentId: rev.studentId,
                          name: rev.authorName,
                        })
                      }
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-stone-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-500 hover:text-rose-600 font-bold transition cursor-pointer"
                      title="الإبلاغ عن هذا التقييم أو حظر الكاتب"
                    >
                      <Flag className="w-3.5 h-3.5" />
                      <span>إبلاغ / حظر</span>
                    </button>
                  )}
                </div>

                {/* EXPANDABLE REPLIES THREAD */}
                {isRepliesOpen && (
                  <div className="pt-3 border-t border-slate-100 dark:border-stone-800 space-y-3 animate-fade-in">
                    {/* List of existing replies */}
                    {rev.replies && rev.replies.length > 0 ? (
                      <div className="space-y-2 pr-4 border-r-2 border-teal-500/40">
                        {rev.replies
                          .filter((reply) => !(reply.ownerUid && blockedUidSet.has(reply.ownerUid)))
                          .map((reply) => {
                          const isReplyOwner = Boolean(
                            currentUid && reply.ownerUid && reply.ownerUid === currentUid
                          );
                          return (
                            <div
                              key={reply.id}
                              className="p-3 rounded-2xl bg-slate-50 dark:bg-stone-850 border border-slate-200/60 dark:border-stone-800 space-y-1"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-extrabold text-xs text-slate-800 dark:text-white">
                                    {reply.authorName}
                                  </span>
                                  {reply.stream && (
                                    <span className="text-[10px] text-teal-600 font-medium">
                                      ({getStreamLabel(reply.stream)})
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <span className="text-[9px] text-slate-400">
                                    {reply.createdAt
                                      ? new Date(reply.createdAt).toLocaleDateString('ar-DZ')
                                      : 'مؤخراً'}
                                  </span>
                                  {isReplyOwner ? (
                                    confirmDeleteReplyId === reply.id ? (
                                      <div className="flex items-center gap-1">
                                        <button
                                          type="button"
                                          disabled={deletingReplyId === reply.id}
                                          onClick={() => handleDeleteReply(rev.id, reply.id)}
                                          className="px-2 py-0.5 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-bold text-[10px] cursor-pointer"
                                        >
                                          تأكيد
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setConfirmDeleteReplyId(null)}
                                          className="px-1.5 py-0.5 rounded-lg bg-slate-200 dark:bg-stone-700 text-slate-700 dark:text-stone-300 font-bold text-[10px] cursor-pointer"
                                        >
                                          إلغاء
                                        </button>
                                      </div>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteReplyId(reply.id)}
                                        className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-lg text-[10px] font-bold text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                                        title="حذف الرد"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                        <span>حذف</span>
                                      </button>
                                    )
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setReportTarget({
                                          type: 'reply',
                                          id: `${rev.id}/${reply.id}`,
                                          uid: reply.ownerUid,
                                          studentId: reply.studentId,
                                          name: reply.authorName,
                                        })
                                      }
                                      className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                                      title="الإبلاغ عن الرد أو حظر صاحبه"
                                    >
                                      <Flag className="w-3 h-3" />
                                    </button>
                                  )}
                                </div>
                              </div>
                              <p className="text-xs text-slate-700 dark:text-stone-300 leading-snug">
                                {reply.content}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="text-center py-2 text-xs text-slate-400">
                        لا توجد ردود بعد. كن أول من يرد على هذا الرأي!
                      </div>
                    )}

                    {/* Inline Reply Input */}
                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="text"
                        value={replyText}
                        onChange={(e) =>
                          setReplyInputs((prev) => ({ ...prev, [rev.id]: e.target.value }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleSendReply(rev.id);
                          }
                        }}
                        placeholder={`اكتب رداً على ${rev.authorName}...`}
                        className="flex-1 p-2.5 rounded-xl bg-slate-50 dark:bg-stone-850 border border-slate-200 dark:border-stone-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                      />
                      <button
                        type="button"
                        onClick={() => handleSendReply(rev.id)}
                        disabled={!replyText.trim() || isReplying}
                        className="px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-bold transition shadow-sm cursor-pointer flex items-center gap-1"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>رد</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Report / Block Modal */}
      <ReportBlockModal
        target={reportTarget}
        reporterStudentId={account.studentId}
        onClose={() => setReportTarget(null)}
      />
    </div>
  );
});

AppReviewsHub.displayName = 'AppReviewsHub';
