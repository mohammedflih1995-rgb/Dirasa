import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home, ShieldAlert } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallbackTitle?: string;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

/**
 * Universal Error Boundary for Taleb Motafawiq
 * Catches any render or click/lifecycle exceptions, logs to console for diagnostics,
 * and displays an elegant Arabic recovery UI with a single-click retry button.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Log fatal issues or button/component failures clearly in console
    console.error('🚨 [طالب متفوق - تسجيل خطأ في الواجهة ErrorBoundary]:', {
      error,
      errorMessage: error.message,
      stack: error.stack,
      componentStack: errorInfo.componentStack,
    });
    this.setState({ errorInfo });

    // Auto-recover from stale dynamic module chunk or Vite re-optimized React dispatcher errors
    const msg = error?.message || '';
    if (
      msg.includes('dynamically imported module') ||
      msg.includes('Failed to fetch dynamically') ||
      msg.includes('Loading chunk') ||
      msg.includes('Importing a module script failed') ||
      msg.includes("reading 'useState'") ||
      msg.includes('Invalid hook call')
    ) {
      const lastReload = sessionStorage.getItem('taleb_dynamic_module_reload');
      const now = Date.now();
      if (!lastReload || now - parseInt(lastReload, 10) > 8000) {
        sessionStorage.setItem('taleb_dynamic_module_reload', now.toString());
        window.location.reload();
      }
    }
  }

  handleRetry = () => {
    if (this.props.onReset) {
      this.props.onReset();
    }
    this.setState({ hasError: false, error: null, errorInfo: null });
  };

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-stone-900 border-2 border-rose-400/40 dark:border-rose-900 shadow-xl text-right space-y-4 my-4 animate-fade-in">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-600 shrink-0">
              <AlertTriangle className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                تعذر مؤقت في تشغيل {this.props.fallbackTitle || 'هذا القسم أو الزر'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-stone-400 mt-0.5">
                تم تسجيل تفاصيل الخطأ في الـ <bdi>Console</bdi> بنجاح. يمكنك استئناف العمل فوراً بالضغط على زر إعادة المحاولة.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-rose-50/60 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 space-y-1 font-mono">
            <div className="font-bold font-sans">سبب التعذر:</div>
            <div className="break-words whitespace-normal">{this.state.error?.message || 'خطأ غير متوقع أثناء المعالجة'}</div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={this.handleRetry}
              className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs flex items-center gap-2 shadow-md shadow-teal-500/20 active:scale-95 transition cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>إعادة المحاولة فوراً 🔄</span>
            </button>

            <button
              type="button"
              onClick={this.handleReload}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-slate-700 dark:text-stone-300 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
            >
              <Home className="w-4 h-4" />
              <span>تحديث الصفحة كاملة</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
