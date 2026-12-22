import React, { useEffect, useMemo, useState } from 'react';
import {
  ShieldAlert,
  CheckCircle2,
  Trash2,
  Clock,
  XCircle,
  Eye,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import {
  SafetyReportRecord,
  subscribeToAllReports,
  updateReportStatus,
  deleteReportById,
  adminDeleteReview,
  adminDeleteReply,
  isCurrentUserAdmin,
} from '../services/firestoreService';

const STATUS_META: Record<
  SafetyReportRecord['status'],
  { label: string; badge: string }
> = {
  open: {
    label: 'مفتوح',
    badge: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  },
  reviewed: {
    label: 'قيد المراجعة',
    badge: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
  },
  resolved: {
    label: 'تم الحل',
    badge: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  },
  dismissed: {
    label: 'مرفوض',
    badge: 'bg-slate-500/15 text-slate-600 dark:text-stone-300 border-slate-500/30',
  },
};

const TARGET_LABEL: Record<SafetyReportRecord['targetType'], string> = {
  user: 'مستخدم',
  review: 'تقييم',
  reply: 'رد على تقييم',
  message: 'رسالة محادثة',
  group: 'فوج دراسي',
};

export const AdminModerationPanel: React.FC = () => {
  const [reports, setReports] = useState<SafetyReportRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | SafetyReportRecord['status']>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const isAdmin = isCurrentUserAdmin();

  useEffect(() => {
    if (!isAdmin) return;
    setLoadError(null);
    const unsub = subscribeToAllReports(
      (list) => setReports(list),
      () => setLoadError('تعذّر تحميل البلاغات. تأكد من تسجيل الدخول بحساب Google الموثق للمشرف.')
    );
    return () => unsub();
  }, [isAdmin]);

  const counts = useMemo(() => {
    return {
      all: reports.length,
      open: reports.filter((r) => r.status === 'open').length,
      reviewed: reports.filter((r) => r.status === 'reviewed').length,
      resolved: reports.filter((r) => r.status === 'resolved').length,
      dismissed: reports.filter((r) => r.status === 'dismissed').length,
    };
  }, [reports]);

  const filtered = useMemo(() => {
    if (statusFilter === 'all') return reports;
    return reports.filter((r) => r.status === statusFilter);
  }, [reports, statusFilter]);

  if (!isAdmin) {
    return (
      <div className="p-6 rounded-2xl bg-slate-50 dark:bg-stone-900 border border-slate-200 dark:border-stone-800 text-center space-y-2">
        <ShieldAlert className="w-8 h-8 text-slate-400 mx-auto" />
        <p className="text-sm font-bold text-slate-700 dark:text-stone-200">
          هذه اللوحة متاحة لحساب المشرف الموثق فقط.
        </p>
      </div>
    );
  }

  const runAction = async (id: string, fn: () => Promise<void>, okMsg: string) => {
    setBusyId(id);
    setFeedback(null);
    try {
      await fn();
      setFeedback({ type: 'ok', text: okMsg });
    } catch (err: any) {
      setFeedback({
        type: 'err',
        text: err?.message || 'تعذّر تنفيذ الإجراء. تحقق من الصلاحيات وأعد المحاولة.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteReportedContent = async (report: SafetyReportRecord) => {
    if (report.targetType === 'review') {
      await runAction(
        report.id,
        async () => {
          await adminDeleteReview(report.targetId);
          await updateReportStatus(report.id, 'resolved');
        },
        'تم حذف التقييم المخالف ووسم البلاغ كمحلول.'
      );
    } else if (report.targetType === 'reply') {
      const parts = report.targetId.split('/');
      if (parts.length !== 2 || !parts[0] || !parts[1]) {
        setFeedback({
          type: 'err',
          text: 'هذا البلاغ أُرسل بصيغة قديمة لا تحتوي معرف التقييم الأب؛ يمكنك حذفه من قسم التقييمات مباشرة.',
        });
        return;
      }
      await runAction(
        report.id,
        async () => {
          await adminDeleteReply(parts[0], parts[1]);
          await updateReportStatus(report.id, 'resolved');
        },
        'تم حذف الرد المخالف ووسم البلاغ كمحلول.'
      );
    }
  };

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-900/50 space-y-1.5">
        <div className="flex items-center gap-2 text-indigo-800 dark:text-indigo-200 font-extrabold text-sm">
          <ShieldAlert className="w-4 h-4" />
          <span>لوحة إدارة البلاغات والمحتوى (المشرف الموثق)</span>
        </div>
        <p className="text-[11px] text-indigo-700/90 dark:text-indigo-300/90 leading-relaxed">
          يمكنك متابعة كل البلاغات، تغيير حالتها، وحذف التقييمات أو الردود المخالفة مباشرة. ملاحظة تقنية: حذف حسابات المصادقة لمستخدمين آخرين غير متاح من المتصفح ويتطلب خادماً بصلاحيات إدارية.
        </p>
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-xl text-xs font-bold border ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
              : 'bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {loadError && (
        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs font-bold text-amber-800 dark:text-amber-300 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{loadError}</span>
        </div>
      )}

      {/* Status Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            { id: 'all', label: `الكل (${counts.all})` },
            { id: 'open', label: `مفتوح (${counts.open})` },
            { id: 'reviewed', label: `قيد المراجعة (${counts.reviewed})` },
            { id: 'resolved', label: `تم الحل (${counts.resolved})` },
            { id: 'dismissed', label: `مرفوض (${counts.dismissed})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStatusFilter(tab.id)}
            className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
              statusFilter === tab.id
                ? 'bg-teal-600 text-white border-teal-600'
                : 'bg-slate-50 dark:bg-stone-900 text-slate-600 dark:text-stone-300 border-slate-200 dark:border-stone-800 hover:border-teal-400'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="p-8 rounded-2xl bg-slate-50 dark:bg-stone-900/60 border border-dashed border-slate-200 dark:border-stone-800 text-center text-xs font-bold text-slate-500">
          لا توجد بلاغات في هذا القسم حالياً.
        </div>
      ) : (
        <div className="space-y-3 max-h-[380px] overflow-y-auto pl-1">
          {filtered.map((rep) => {
            const st = STATUS_META[rep.status] || STATUS_META.open;
            const dateStr = rep.createdAt?.toMillis
              ? new Date(rep.createdAt.toMillis()).toLocaleString('ar-DZ', {
                  dateStyle: 'short',
                  timeStyle: 'short',
                })
              : 'الآن';
            const isBusy = busyId === rep.id;

            return (
              <div
                key={rep.id}
                className="p-4 rounded-2xl bg-white dark:bg-stone-900 border border-slate-200 dark:border-stone-800 space-y-2.5 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold border ${st.badge}`}>
                      {st.label}
                    </span>
                    <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-slate-100 dark:bg-stone-800 text-slate-700 dark:text-stone-300">
                      {TARGET_LABEL[rep.targetType] || rep.targetType}
                    </span>
                    {rep.targetName && (
                      <span className="text-xs font-extrabold text-slate-800 dark:text-white">
                        {rep.targetName}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-slate-400">{dateStr}</span>
                </div>

                <div className="text-xs text-slate-700 dark:text-stone-300 space-y-1">
                  <div>
                    <span className="font-bold text-slate-500">السبب: </span>
                    <span className="font-bold">{rep.reason}</span>
                  </div>
                  {rep.details && (
                    <p className="text-[11px] text-slate-600 dark:text-stone-400 bg-slate-50 dark:bg-stone-950 p-2 rounded-xl border border-slate-100 dark:border-stone-800">
                      {rep.details}
                    </p>
                  )}
                  <div className="text-[10px] text-slate-400 font-mono break-all" dir="ltr">
                    targetId: {rep.targetId} • reporter: {rep.reporterStudentId || rep.reporterUid.slice(0, 8)}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100 dark:border-stone-800">
                  {rep.status !== 'reviewed' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        runAction(rep.id, () => updateReportStatus(rep.id, 'reviewed'), 'تم تحويل البلاغ إلى قيد المراجعة.')
                      }
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-500/10 hover:bg-sky-500/20 text-sky-700 dark:text-sky-300 text-[11px] font-bold transition cursor-pointer disabled:opacity-50"
                    >
                      <Eye className="w-3 h-3" />
                      <span>مراجعة</span>
                    </button>
                  )}
                  {rep.status !== 'resolved' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        runAction(rep.id, () => updateReportStatus(rep.id, 'resolved'), 'تم إغلاق البلاغ كمحلول.')
                      }
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold transition cursor-pointer disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      <span>حل</span>
                    </button>
                  )}
                  {rep.status !== 'dismissed' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        runAction(rep.id, () => updateReportStatus(rep.id, 'dismissed'), 'تم رفض البلاغ.')
                      }
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-500/10 hover:bg-slate-500/20 text-slate-700 dark:text-stone-300 text-[11px] font-bold transition cursor-pointer disabled:opacity-50"
                    >
                      <XCircle className="w-3 h-3" />
                      <span>رفض</span>
                    </button>
                  )}
                  {(rep.targetType === 'review' || rep.targetType === 'reply') && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDeleteReportedContent(rep)}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold transition cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>حذف {rep.targetType === 'review' ? 'التقييم' : 'الرد'} المخالف</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() =>
                      runAction(rep.id, () => deleteReportById(rep.id), 'تم حذف سجل البلاغ.')
                    }
                    className="mr-auto flex items-center gap-1 px-2 py-1 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-[10px] font-bold transition cursor-pointer disabled:opacity-50"
                    title="حذف سجل البلاغ"
                  >
                    {isBusy ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Clock className="w-3 h-3" />}
                    <span>حذف السجل</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
