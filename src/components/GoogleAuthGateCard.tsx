import React, { useState } from 'react';
import { ShieldCheck, Loader2, LogIn, Sparkles } from 'lucide-react';
import { signInWithGoogleUpgrade } from '../firebase';
import { soundEngine } from '../utils/audio';

interface GoogleAuthGateCardProps {
  title: string;
  description: string;
  compact?: boolean;
  onSuccess?: () => void;
}

export const GoogleAuthGateCard: React.FC<GoogleAuthGateCardProps> = ({
  title,
  description,
  compact = false,
  onSuccess,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      await signInWithGoogleUpgrade();
      soundEngine.playSuccessPing();
      onSuccess?.();
    } catch (err: any) {
      const code = err?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setError('تم إلغاء نافذة تسجيل الدخول. يمكنك المحاولة مرة أخرى متى شئت.');
      } else if (code === 'auth/popup-blocked') {
        setError('قام المتصفح بحظر نافذة تسجيل الدخول. اسمح بالنوافذ المنبثقة ثم أعد المحاولة.');
      } else if (code === 'auth/network-request-failed') {
        setError('تحقق من اتصالك بالإنترنت ثم أعد المحاولة.');
      } else {
        setError('تعذّر إتمام تسجيل الدخول بحساب Google حالياً. حاول مرة أخرى بعد لحظة.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (compact) {
    return (
      <div
        className="rounded-2xl border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/80 dark:bg-indigo-950/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        dir="rtl"
      >
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-indigo-900 dark:text-indigo-200 font-bold text-sm">
            <ShieldCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span>{title}</span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{description}</p>
          {error && <p className="text-xs text-rose-600 dark:text-rose-400 font-medium pt-0.5">{error}</p>}
        </div>
        <button
          type="button"
          onClick={handleSignIn}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-bold shadow-sm transition-all shrink-0 cursor-pointer"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
          <span>الدخول بحساب Google</span>
        </button>
      </div>
    );
  }

  return (
    <div
      className="max-w-xl mx-auto my-8 rounded-3xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-900 shadow-lg p-7 sm:p-9 text-center space-y-5"
      dir="rtl"
    >
      <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center shadow-md shadow-indigo-500/20">
        <ShieldCheck className="w-8 h-8" />
      </div>

      <div className="space-y-2">
        <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">{title}</h2>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{description}</p>
      </div>

      <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-700/40 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
        <Sparkles className="w-3.5 h-3.5 shrink-0" />
        <span>جميع أدوات الدراسة والملخصات وبنك الأسئلة مفتوحة مجاناً للجميع دون تسجيل</span>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-700/50 text-rose-700 dark:text-rose-300 text-xs font-medium px-4 py-2.5">
          {error}
        </div>
      )}

      <div className="pt-1">
        <button
          type="button"
          onClick={handleSignIn}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-bold text-sm shadow-md shadow-indigo-600/20 transition-all cursor-pointer w-full sm:w-auto"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
          <span>المتابعة بحساب Google</span>
        </button>
      </div>

      <p className="text-[11px] text-slate-500 dark:text-slate-400">
        ربط حسابك بـ Google يحافظ على تقدمك الدراسي ومحفوظاتك نفسها، ويحمي المجتمع من الحسابات الوهمية.
      </p>
    </div>
  );
};
