import React, { useState } from 'react';
import { ShieldAlert, Ban, X, CheckCircle2, Loader2, Flag } from 'lucide-react';
import { blockUser, submitReport, ReportTargetType } from '../services/firestoreService';
import { soundEngine } from '../utils/audio';

const REPORT_REASONS = [
  'إساءة أو تنمّر أو ألفاظ غير لائقة',
  'محتوى غير مناسب أو مخالف لقواعد التطبيق',
  'انتحال شخصية طالب أو أستاذ',
  'إزعاج أو رسائل متكررة أو روابط مشبوهة',
  'معلومات خاطئة أو تضليل متعمد',
  'سبب آخر',
];

export interface ReportTarget {
  type: ReportTargetType;
  id: string;
  uid?: string;
  name?: string;
  studentId?: string;
  label?: string;
  defaultBlock?: boolean;
}

interface ReportBlockModalProps {
  target: ReportTarget | null;
  reporterStudentId?: string;
  onClose: () => void;
  onBlocked?: (blockedUid: string) => void;
  onReported?: () => void;
}

export const ReportBlockModal: React.FC<ReportBlockModalProps> = ({
  target,
  reporterStudentId,
  onClose,
  onBlocked,
  onReported,
}) => {
  const [selectedReason, setSelectedReason] = useState<string>(REPORT_REASONS[0]);
  const [details, setDetails] = useState('');
  const [alsoBlock, setAlsoBlock] = useState(Boolean(target?.defaultBlock));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!target) return null;

  const targetTypeLabel: Record<ReportTargetType, string> = {
    user: 'المستخدم',
    review: 'التقييم',
    reply: 'الرد',
    message: 'الرسالة',
    group: 'الفوج الدراسي',
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    setError(null);
    try {
      await submitReport({
        reporterStudentId,
        targetType: target.type,
        targetId: target.id,
        targetUid: target.uid,
        targetName: target.name,
        reason: selectedReason,
        details: details.trim() || undefined,
      });
      onReported?.();

      if (alsoBlock && target.uid) {
        await blockUser({
          uid: target.uid,
          studentId: target.studentId,
          name: target.name,
          reason: selectedReason,
        });
        onBlocked?.(target.uid);
        setSuccessMsg('تم إرسال البلاغ وحظر المستخدم وإخفاء محتواه عنك فوراً.');
      } else {
        setSuccessMsg('تم استلام بلاغك وحفظه بنجاح للمراجعة.');
      }
      soundEngine.playSuccessPing();
      setTimeout(() => {
        setSuccessMsg(null);
        setDetails('');
        onClose();
      }, 1500);
    } catch (err: any) {
      setError(err?.message || 'تعذّر إرسال البلاغ حالياً. يرجى المحاولة لاحقاً.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBlockOnly = async () => {
    if (!target.uid || isSubmitting) return;
    setIsSubmitting(true);
    setError(null);
    try {
      await blockUser({
        uid: target.uid,
        studentId: target.studentId,
        name: target.name,
        reason: 'حظر مباشر من المستخدم',
      });
      onBlocked?.(target.uid);
      soundEngine.playSoftClick();
      setSuccessMsg('تم حظر المستخدم وإنهاء الصداقة وإخفاء رسائله وتقييماته.');
      setTimeout(() => {
        setSuccessMsg(null);
        onClose();
      }, 1200);
    } catch (err: any) {
      setError(err?.message || 'تعذّر حظر المستخدم حالياً.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100000] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        dir="rtl"
        className="w-full max-w-md rounded-3xl bg-white dark:bg-stone-900 border border-slate-200 dark:border-stone-800 shadow-2xl p-6 space-y-4 text-right"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-stone-800">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                الإبلاغ عن {targetTypeLabel[target.type]} {target.name ? `«${target.name}»` : ''}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-stone-400">
                خصوصيتك وسلامتك أولوية. لن يطّلع الطرف الآخر على هوية المُبلّغ.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-stone-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {successMsg ? (
          <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-extrabold text-slate-700 dark:text-stone-200">
                اختر سبب البلاغ:
              </label>
              <div className="space-y-1.5">
                {REPORT_REASONS.map((reason) => (
                  <label
                    key={reason}
                    className={`flex items-center gap-2.5 p-2.5 rounded-2xl border text-xs font-bold cursor-pointer transition ${
                      selectedReason === reason
                        ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-400 text-rose-800 dark:text-rose-200'
                        : 'bg-slate-50 dark:bg-stone-850 border-slate-200 dark:border-stone-700 text-slate-700 dark:text-stone-300 hover:border-rose-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="report-reason"
                      checked={selectedReason === reason}
                      onChange={() => setSelectedReason(reason)}
                      className="accent-rose-600"
                    />
                    <span>{reason}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-stone-300">
                تفاصيل إضافية (اختياري):
              </label>
              <textarea
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                rows={3}
                maxLength={1000}
                placeholder="اشرح باختصار ما حدث لمساعدتنا على المراجعة بسرعة..."
                className="w-full p-3 rounded-2xl text-xs bg-slate-50 dark:bg-stone-800 border border-slate-200 dark:border-stone-700 text-slate-800 dark:text-stone-100 outline-none focus:ring-2 focus:ring-rose-500 resize-none"
              />
            </div>

            {target.uid && (
              <label className="flex items-start gap-2.5 p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 cursor-pointer">
                <input
                  type="checkbox"
                  checked={alsoBlock}
                  onChange={(e) => setAlsoBlock(e.target.checked)}
                  className="mt-0.5 accent-amber-600"
                />
                <span className="text-xs text-amber-900 dark:text-amber-200 font-bold leading-snug">
                  حظر هذا المستخدم أيضاً وإنهاء الصداقة وإخفاء رسائله وتقييماته فوراً.
                </span>
              </label>
            )}

            {error && (
              <p className="text-xs font-bold text-rose-600 bg-rose-50 dark:bg-rose-950/40 p-2.5 rounded-xl border border-rose-200 dark:border-rose-900">
                {error}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              {target.uid ? (
                <button
                  type="button"
                  onClick={handleBlockOnly}
                  disabled={isSubmitting}
                  className="px-3.5 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-slate-700 dark:text-stone-200 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Ban className="w-3.5 h-3.5 text-rose-600" />
                  <span>حظر فقط</span>
                </button>
              ) : (
                <span />
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3.5 py-2.5 rounded-2xl text-xs font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-stone-800 cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2.5 rounded-2xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-black flex items-center gap-1.5 shadow-md shadow-rose-600/20 cursor-pointer"
                >
                  {isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Flag className="w-3.5 h-3.5" />}
                  <span>إرسال البلاغ</span>
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
