import React, { useState } from 'react';
import { Ban, X, CheckCircle2, Loader2 } from 'lucide-react';
import { blockUser } from '../services/firestoreService';

export interface BlockTarget {
  uid?: string | null;
  studentId?: string | null;
  name?: string | null;
}

interface BlockUserModalProps {
  target: BlockTarget | null;
  onClose: () => void;
  onBlocked?: (blockedUid: string) => void;
}

export const BlockUserModal: React.FC<BlockUserModalProps> = ({
  target,
  onClose,
  onBlocked,
}) => {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  if (!target || !target.uid) return null;

  const canBlock = Boolean(target.uid);

  const handleClose = () => {
    setError('');
    setSuccessMsg('');
    onClose();
  };

  const handleConfirmBlock = async () => {
    if (!canBlock || !target.uid) return;
    setError('');
    setSubmitting(true);
    try {
      await blockUser({
        uid: target.uid,
        studentId: target.studentId || undefined,
        name: target.name || undefined,
      });
      setSuccessMsg('تم حظر المستخدم بنجاح وإخفاء محتواه من عندك.');
      onBlocked?.(target.uid);
      setTimeout(handleClose, 1200);
    } catch (err: any) {
      setError(err?.message || 'تعذّر حظر المستخدم، حاول مجدداً.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
      dir="rtl"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-sm rounded-3xl bg-white dark:bg-stone-900 border border-slate-200 dark:border-stone-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-stone-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <Ban className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                حظر المستخدم
              </h3>
              {target.name && (
                <p className="text-[11px] font-medium text-slate-500 dark:text-stone-400 truncate max-w-[200px]">
                  {target.name}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-stone-800 cursor-pointer"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {successMsg ? (
            <div className="py-5 text-center space-y-2">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
              <p className="text-sm font-bold text-slate-800 dark:text-stone-100">{successMsg}</p>
            </div>
          ) : (
            <>
              <div className="p-3.5 rounded-2xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 text-xs text-rose-800 dark:text-rose-200 leading-relaxed">
                عند الحظر، لن تظهر لك رسائل أو تقييمات «{target.name || 'هذا المستخدم'}» بعد الآن. يمكنك إلغاء الحظر في أي وقت من إعدادات الخصوصية في حسابك.
              </div>

              {error && (
                <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs font-bold text-rose-600 dark:text-rose-400">
                  {error}
                </div>
              )}

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleConfirmBlock}
                  className="flex-1 py-2.5 rounded-2xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-black flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Ban className="w-4 h-4" />}
                  <span>تأكيد الحظر</span>
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleClose}
                  className="px-4 py-2.5 rounded-2xl bg-slate-100 dark:bg-stone-800 text-slate-700 dark:text-stone-300 text-xs font-bold cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
