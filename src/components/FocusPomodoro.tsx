import React, { useState, useEffect, useRef } from 'react';
import {
  Timer,
  Play,
  Pause,
  RotateCcw,
  SkipForward,
  CheckCircle2,
  Plus,
  Trash2,
  Flame,
  Award,
  Sparkles,
  Bell,
  BellRing,
  Coffee,
  Brain,
  Sun,
  Volume2,
  Check,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { soundEngine, ALERT_TONES_LIST, AlertToneId } from '../utils/audio';
import { browserNotification } from '../utils/browserNotification';
import { screenWakeLock } from '../utils/wakeLock';
import { TaskItem } from '../types';
import { loadUserAppData, saveUserAppData } from '../services/firestoreService';
import { setActivityMetric } from '../utils/activityTracker';

type TimerMode = 'pomodoro25' | 'deep50' | 'shortBreak' | 'longBreak';

export const FocusPomodoro: React.FC = React.memo(() => {
  const [mode, setMode] = useState<TimerMode>('pomodoro25');
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [activeTaskName, setActiveTaskName] = useState('');
  const [sessionsCompleted, setSessionsCompleted] = useState(() => {
    const saved = localStorage.getItem('taleb_pomo_count');
    return saved ? parseInt(saved, 10) : 0;
  });

  const [isWakeLockOn, setIsWakeLockOn] = useState(() => screenWakeLock.isActive());
  const [selectedTone, setSelectedTone] = useState<AlertToneId>(() => soundEngine.getSelectedAlertTone());
  const [isTonePickerOpen, setIsTonePickerOpen] = useState(false);
  const [previewingToneId, setPreviewingToneId] = useState<AlertToneId | null>(null);

  useEffect(() => {
    const handleToneChange = (e: any) => {
      if (e.detail) {
        setSelectedTone(e.detail);
      }
    };
    window.addEventListener('taleb_alert_tone_changed', handleToneChange);
    return () => window.removeEventListener('taleb_alert_tone_changed', handleToneChange);
  }, []);

  const handleToggleWakeLock = async () => {
    if (isWakeLockOn) {
      await screenWakeLock.releaseLock();
      setIsWakeLockOn(false);
    } else {
      const ok = await screenWakeLock.requestLock();
      setIsWakeLockOn(ok);
      if (ok) soundEngine.playAlertTone();
    }
  };

  const handleSelectTone = (toneId: AlertToneId) => {
    setSelectedTone(toneId);
    soundEngine.setSelectedAlertTone(toneId);
    setPreviewingToneId(toneId);
    soundEngine.playAlertTone(toneId);
    setTimeout(() => {
      setPreviewingToneId(null);
    }, 2000);
  };

  // Task list
  const [tasks, setTasks] = useState<TaskItem[]>(() => {
    const saved = localStorage.getItem('taleb_tasks');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        // fallback
      }
    }
    return [
      { id: '1', title: 'حل موضوع الرياضيات دورة 2023 (الدوال)', subject: 'رياضيات', priority: 'high', estimatedPomodoros: 2, completedPomodoros: 1, isCompleted: false },
      { id: '2', title: 'مراجعة قوانين السرعات وجداول التقدم في الفيزياء', subject: 'فيزياء', priority: 'medium', estimatedPomodoros: 1, completedPomodoros: 0, isCompleted: false },
      { id: '3', title: 'كتابة مقدمة مقالة فلسفية بالطريقة الجدلية', subject: 'فلسفة', priority: 'medium', estimatedPomodoros: 1, completedPomodoros: 0, isCompleted: false },
    ];
  });
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskSubject, setNewTaskSubject] = useState('عام');

  const sessionsCompletedRef = useRef(sessionsCompleted);
  const tasksRef = useRef(tasks);
  const modeRef = useRef(mode);
  const endTimeRef = useRef<number | null>(null);
  const hasCompletedCurrentRunRef = useRef(false);

  useEffect(() => {
    sessionsCompletedRef.current = sessionsCompleted;
  }, [sessionsCompleted]);

  useEffect(() => {
    tasksRef.current = tasks;
  }, [tasks]);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  // Sync Pomodoro count & tasks from Firestore on mount using latest refs
  useEffect(() => {
    let isMounted = true;
    loadUserAppData<{ count?: number; tasks?: TaskItem[] }>('pomodoro')
      .then((remote) => {
        if (!isMounted || !remote) return;
        if (typeof remote.count === 'number' && remote.count > sessionsCompletedRef.current) {
          setSessionsCompleted(remote.count);
          sessionsCompletedRef.current = remote.count;
          localStorage.setItem('taleb_pomo_count', remote.count.toString());
          setActivityMetric('pomoCompleted', remote.count, 'max');
        }
        const hasLocalSaved = Boolean(localStorage.getItem('taleb_tasks'));
        if (Array.isArray(remote.tasks) && remote.tasks.length > 0 && !hasLocalSaved) {
          setTasks(remote.tasks);
          tasksRef.current = remote.tasks;
          localStorage.setItem('taleb_tasks', JSON.stringify(remote.tasks));
        }
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, []);

  const persistPomodoro = (nextCount: number, nextTasks: TaskItem[]) => {
    saveUserAppData('pomodoro', { count: nextCount, tasks: nextTasks }).catch(() => {});
    setActivityMetric('pomoCompleted', nextCount, 'max');
  };

  const modeDurations: { [key in TimerMode]: { label: string; duration: number; icon: any; desc: string } } = {
    pomodoro25: { label: 'بومودورو قياسي (25 د)', duration: 25 * 60, icon: Brain, desc: 'تركيز صافٍ ومريح للأعصاب' },
    deep50: { label: 'تركيز عميق (50 د)', duration: 50 * 60, icon: Flame, desc: 'للتمارين والمواضيع الطويلة' },
    shortBreak: { label: 'استراحة قصيرة (5 د)', duration: 5 * 60, icon: Coffee, desc: 'تنفس واشرب ماء' },
    longBreak: { label: 'استراحة مجزية (15 د)', duration: 15 * 60, icon: Sparkles, desc: 'تحرك واستعد للجولة القادمة' },
  };

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Handle Timer Finish (reads latest refs so no stale closures occur)
  const handleTimerComplete = () => {
    if (hasCompletedCurrentRunRef.current) return;
    hasCompletedCurrentRunRef.current = true;
    endTimeRef.current = null;
    setIsRunning(false);
    soundEngine.playAlertTone();

    const currentMode = modeRef.current;
    const isFocusSession = currentMode === 'pomodoro25' || currentMode === 'deep50';

    if (isFocusSession) {
      const updatedCount = sessionsCompletedRef.current + 1;
      sessionsCompletedRef.current = updatedCount;
      setSessionsCompleted(updatedCount);
      localStorage.setItem('taleb_pomo_count', updatedCount.toString());
      persistPomodoro(updatedCount, tasksRef.current);

      // Trigger Celebration Confetti
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
      });

      // Send Native Notification
      browserNotification.sendNativeNotification('انتهت جلسة التركيز بنجاح! 🎯🎉', {
        body: 'أحسنت يا بطل البكالوريا! خذ استراحة قصيرة واشرب ماء لتجديد نشاطك.',
        actionTab: 'pomodoro',
      });

      // Switch to short break
      setMode('shortBreak');
      modeRef.current = 'shortBreak';
      setTimeLeft(5 * 60);
    } else {
      // Break finished, back to 25m
      browserNotification.sendNativeNotification('انتهت الاستراحة! حان وقت التركيز 🚀', {
        body: 'استعد لجلسة بومودورو جديدة لتحقيق أعلى معدل.',
        actionTab: 'pomodoro',
      });
      setMode('pomodoro25');
      modeRef.current = 'pomodoro25';
      setTimeLeft(25 * 60);
    }
  };

  // Wall-clock Timer Tick Effect (accurate even when tab is backgrounded or phone locks)
  useEffect(() => {
    if (!isRunning) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    hasCompletedCurrentRunRef.current = false;
    if (!endTimeRef.current) {
      endTimeRef.current = Date.now() + timeLeft * 1000;
    }

    const tick = () => {
      if (!endTimeRef.current) return;
      const remainingMs = endTimeRef.current - Date.now();
      if (remainingMs <= 0) {
        setTimeLeft(0);
        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
        handleTimerComplete();
      } else {
        setTimeLeft(Math.ceil(remainingMs / 1000));
      }
    };

    tick();
    timerRef.current = setInterval(tick, 500);

    const onVisibility = () => {
      if (!document.hidden) tick();
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [isRunning]);

  const handleSwitchMode = (newMode: TimerMode) => {
    endTimeRef.current = null;
    hasCompletedCurrentRunRef.current = false;
    setIsRunning(false);
    browserNotification.cancelBackgroundAlarm('pomodoro-finish');
    setMode(newMode);
    modeRef.current = newMode;
    setTimeLeft(modeDurations[newMode].duration);
  };

  const handleTogglePlay = () => {
    if (!isRunning) {
      soundEngine.playSuccessPing();
      const targetRemainingMs = Math.max(1000, timeLeft * 1000);
      endTimeRef.current = Date.now() + targetRemainingMs;
      hasCompletedCurrentRunRef.current = false;
      const isBreak = mode.includes('Break');
      browserNotification.scheduleBackgroundAlarm(
        'pomodoro-finish',
        targetRemainingMs,
        isBreak ? 'انتهت الاستراحة! حان وقت التركيز 🚀' : 'انتهت جلسة التركيز بنجاح! 🎯🎉',
        isBreak
          ? 'استعد لجلسة بومودورو جديدة لتحقيق أعلى معدل في البكالوريا.'
          : 'أحسنت يا بطل! خذ استراحة قصيرة واشرب ماء لتجديد نشاطك.',
        'pomodoro'
      );
      setIsRunning(true);
    } else {
      if (endTimeRef.current) {
        const remainingSecs = Math.max(1, Math.ceil((endTimeRef.current - Date.now()) / 1000));
        setTimeLeft(remainingSecs);
      }
      endTimeRef.current = null;
      browserNotification.cancelBackgroundAlarm('pomodoro-finish');
      setIsRunning(false);
    }
  };

  const handleReset = () => {
    endTimeRef.current = null;
    hasCompletedCurrentRunRef.current = false;
    setIsRunning(false);
    browserNotification.cancelBackgroundAlarm('pomodoro-finish');
    setTimeLeft(modeDurations[mode].duration);
  };

  // Format MM:SS
  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Percentage for progress ring
  const totalDuration = modeDurations[mode].duration;
  const progressPercent = ((totalDuration - timeLeft) / totalDuration) * 100;

  // Tasks Handlers
  const handleToggleTask = (id: string) => {
    soundEngine.playSuccessPing();
    const updated = tasks.map((t) => (t.id === id ? { ...t, isCompleted: !t.isCompleted } : t));
    setTasks(updated);
    localStorage.setItem('taleb_tasks', JSON.stringify(updated));
    persistPomodoro(sessionsCompleted, updated);

    if (updated.every((t) => t.isCompleted)) {
      confetti({
        particleCount: 120,
        spread: 90,
      });
    }
  };

  const handleDeleteTask = (id: string) => {
    const updated = tasks.filter((t) => t.id !== id);
    setTasks(updated);
    localStorage.setItem('taleb_tasks', JSON.stringify(updated));
    persistPomodoro(sessionsCompleted, updated);
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;

    const newTask: TaskItem = {
      id: Date.now().toString(),
      title: newTaskTitle.trim(),
      subject: newTaskSubject,
      priority: 'high',
      estimatedPomodoros: 1,
      completedPomodoros: 0,
      isCompleted: false,
    };

    const updated = [...tasks, newTask];
    setTasks(updated);
    localStorage.setItem('taleb_tasks', JSON.stringify(updated));
    persistPomodoro(sessionsCompleted, updated);
    setNewTaskTitle('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* LEFT: TIMER & ALARM (7 cols) */}
      <div className="lg:col-span-7 bg-white dark:bg-stone-900 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-stone-800 shadow-sm flex flex-col items-center justify-between text-center">
        {/* Header */}
        <div className="w-full flex items-center justify-between pb-4 border-b border-slate-100 dark:border-stone-800 mb-6">
          <div className="flex items-center gap-2">
            <Timer className="w-5 h-5 text-teal-600 dark:text-teal-400" />
            <h3 className="font-extrabold text-base sm:text-lg text-slate-800 dark:text-white">
              منبه التركيز الذكي (جلسات بومودورو)
            </h3>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 text-xs font-bold border border-teal-200/60 dark:border-teal-800">
            <Award className="w-3.5 h-3.5" />
            <span>جلسات اليوم: {sessionsCompleted}</span>
          </div>
        </div>

        {/* Mode Selector Tabs */}
        <div className="flex flex-wrap items-center justify-center gap-1.5 p-1.5 rounded-2xl bg-slate-100 dark:bg-stone-800 mb-8 max-w-md">
          {(Object.keys(modeDurations) as TimerMode[]).map((mKey) => {
            const mData = modeDurations[mKey];
            const isCurrent = mode === mKey;
            return (
              <button
                key={mKey}
                onClick={() => handleSwitchMode(mKey)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  isCurrent
                    ? 'bg-white dark:bg-stone-900 text-teal-700 dark:text-teal-300 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-stone-200'
                }`}
              >
                {mData.label}
              </button>
            );
          })}
        </div>

        {/* Big Circular Timer Display */}
        <div className="relative flex items-center justify-center mb-8">
          {/* Progress Ring SVG */}
          <svg className="w-64 h-64 sm:w-72 sm:h-72 transform -rotate-90">
            <circle
              cx="50%"
              cy="50%"
              r="44%"
              className="stroke-slate-100 dark:stroke-stone-800"
              strokeWidth="8"
              fill="transparent"
            />
            <circle
              cx="50%"
              cy="50%"
              r="44%"
              className={`transition-all duration-1000 ${
                mode.includes('Break')
                  ? 'stroke-amber-500'
                  : 'stroke-teal-500 dark:stroke-teal-400'
              }`}
              strokeWidth="8"
              strokeDasharray={550}
              strokeDashoffset={550 - (550 * progressPercent) / 100}
              strokeLinecap="round"
              fill="transparent"
            />
          </svg>

          {/* Time & Info inside Ring */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-5xl sm:text-6xl font-black tracking-tight text-slate-800 dark:text-white font-mono tabular-nums mb-1">
              {formatTime(timeLeft)}
            </span>
            <span className="text-xs font-bold text-slate-400 dark:text-stone-400">
              {modeDurations[mode].desc}
            </span>
            {activeTaskName && (
              <span className="mt-2 text-xs font-semibold px-3 py-0.5 rounded-full bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 max-w-[200px] break-words whitespace-normal text-center">
                🎯 {activeTaskName}
              </span>
            )}
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-3">
          <button
            onClick={handleReset}
            className="p-3.5 rounded-2xl border border-slate-200 dark:border-stone-800 text-slate-600 dark:text-stone-300 hover:bg-slate-100 dark:hover:bg-stone-800 transition"
            title="إعادة ضبط الوقت"
          >
            <RotateCcw className="w-5 h-5" />
          </button>

          <button
            onClick={handleTogglePlay}
            className={`px-8 py-4 rounded-3xl font-extrabold text-sm sm:text-base flex items-center gap-2 shadow-xl transition transform active:scale-95 cursor-pointer ${
              isRunning
                ? 'bg-amber-500 hover:bg-amber-600 text-white shadow-amber-500/25'
                : 'bg-gradient-to-r from-teal-500 to-emerald-600 hover:from-teal-600 hover:to-emerald-700 text-white shadow-teal-500/25'
            }`}
          >
            {isRunning ? (
              <>
                <Pause className="w-5 h-5 fill-current" />
                <span>إيقاف مؤقت</span>
              </>
            ) : (
              <>
                <Play className="w-5 h-5 fill-current" />
                <span>ابدأ جلسة التركيز الآن</span>
              </>
            )}
          </button>

          <button
            onClick={handleTimerComplete}
            className="p-3.5 rounded-2xl border border-slate-200 dark:border-stone-800 text-slate-600 dark:text-stone-300 hover:bg-slate-100 dark:hover:bg-stone-800 transition"
            title="إنهاء الجلسة واحتساب الإنجاز"
          >
            <SkipForward className="w-5 h-5" />
          </button>
        </div>

        {/* Screen Wake Lock & Alert Tone Controls */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          {/* Wake Lock Button */}
          <button
            type="button"
            onClick={handleToggleWakeLock}
            className={`px-3.5 py-2 rounded-2xl border text-xs font-bold transition flex items-center gap-2 cursor-pointer shadow-xs ${
              isWakeLockOn
                ? 'bg-amber-100 dark:bg-amber-950/60 border-amber-400 text-amber-900 dark:text-amber-200 shadow-amber-500/20'
                : 'bg-slate-50 dark:bg-stone-800/60 border-slate-200 dark:border-stone-800 text-slate-600 dark:text-stone-300 hover:bg-slate-100'
            }`}
            title="منع انطفاء الشاشة أثناء القراءة وحل المسائل"
          >
            <Sun
              className={`w-3.5 h-3.5 ${
                isWakeLockOn ? 'text-amber-500 animate-pulse' : 'text-slate-400'
              }`}
            />
            <span>
              {isWakeLockOn
                ? 'الشاشة مضيئة 🔆'
                : 'إبقاء الشاشة 💡'}
            </span>
          </button>

          {/* Quick Alert Tone Button */}
          {(() => {
            const currentTone = ALERT_TONES_LIST.find((t) => t.id === selectedTone) || ALERT_TONES_LIST[0];
            return (
              <button
                type="button"
                onClick={() => setIsTonePickerOpen(!isTonePickerOpen)}
                className={`px-3.5 py-2 rounded-2xl border text-xs font-bold transition flex items-center gap-2 cursor-pointer shadow-xs ${
                  isTonePickerOpen
                    ? 'bg-teal-50 dark:bg-teal-950/50 border-teal-400 text-teal-800 dark:text-teal-200'
                    : 'bg-slate-50 dark:bg-stone-800/60 border-slate-200 dark:border-stone-800 text-slate-600 dark:text-stone-300 hover:bg-slate-100'
                }`}
                title="تغيير نغمة جرس المؤقت والتنبيهات"
              >
                <Volume2 className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                <span>نغمة المؤقت: {currentTone.icon} {currentTone.name}</span>
              </button>
            );
          })()}
        </div>

        {/* Expandable Alert Tone Selector in Pomodoro */}
        {isTonePickerOpen && (
          <div className="mt-4 p-4 rounded-2xl bg-slate-50 dark:bg-stone-850 border border-slate-200 dark:border-stone-750 space-y-2.5 text-right animate-in fade-in slide-in-from-top-2 duration-200">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-xs text-slate-800 dark:text-white flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5 text-teal-600" />
                <span>اختر نغمة انتهاء المؤقت:</span>
              </span>
              <button
                type="button"
                onClick={() => setIsTonePickerOpen(false)}
                className="text-[10px] text-slate-400 hover:text-slate-600 dark:hover:text-stone-200 px-2 py-0.5"
              >
                إغلاق ✕
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {ALERT_TONES_LIST.map((tone) => {
                const isSelected = selectedTone === tone.id;
                const isPreviewing = previewingToneId === tone.id;

                return (
                  <div
                    key={tone.id}
                    onClick={() => handleSelectTone(tone.id)}
                    className={`p-2.5 rounded-xl border transition cursor-pointer flex items-center justify-between gap-2 ${
                      isSelected
                        ? `${tone.borderActiveClass} ring-1 ring-teal-500/30`
                        : 'bg-white dark:bg-stone-800 hover:bg-slate-100/80 dark:hover:bg-stone-700/80 border-slate-200 dark:border-stone-700'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{tone.icon}</span>
                      <div className="text-right">
                        <div className="font-extrabold text-xs text-slate-900 dark:text-white flex items-center gap-1">
                          <span>{tone.name}</span>
                          {isSelected && <Check className="w-3 h-3 text-teal-600" />}
                        </div>
                        <div className="text-[9px] text-slate-500 dark:text-stone-400">{tone.tagline}</div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPreviewingToneId(tone.id);
                        soundEngine.playAlertTone(tone.id);
                        setTimeout(() => setPreviewingToneId(null), 2000);
                      }}
                      className={`px-2 py-1 rounded-lg text-[9px] font-black shrink-0 transition flex items-center gap-1 ${
                        isPreviewing
                          ? 'bg-amber-500 text-white animate-pulse'
                          : 'bg-slate-100 hover:bg-slate-200 dark:bg-stone-700 text-slate-700 dark:text-stone-200'
                      }`}
                      title="استماع"
                    >
                      <Volume2 className="w-2.5 h-2.5" />
                      <span>{isPreviewing ? 'تشغيل...' : 'تجربة'}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* RIGHT: DAILY TASK CHECKLIST (5 cols) */}
      <div className="lg:col-span-5 bg-white dark:bg-stone-900 rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-stone-800 shadow-sm flex flex-col justify-between space-y-4">
        <div>
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-stone-800 mb-4">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-teal-600 dark:text-teal-400" />
              <h3 className="font-bold text-base text-slate-800 dark:text-white">
                مهام اليوم ذات الأولوية
              </h3>
            </div>
            <span className="text-xs font-semibold text-slate-400">
              {tasks.filter((t) => t.isCompleted).length} من {tasks.length} منجز
            </span>
          </div>

          {/* Add Task Form */}
          <form onSubmit={handleAddTask} className="flex items-center gap-2 mb-4">
            <input
              type="text"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="أضف هدفاً دراسياً لليوم..."
              className="flex-1 text-xs rounded-2xl border border-slate-200 dark:border-stone-800 bg-slate-50 dark:bg-stone-800 px-3.5 py-2.5 text-slate-800 dark:text-stone-100 outline-none focus:ring-2 focus:ring-teal-500"
            />
            <button
              type="submit"
              className="p-2.5 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-bold transition shadow-sm shrink-0 cursor-pointer"
              title="إضافة المهمة"
            >
              <Plus className="w-4 h-4" />
            </button>
          </form>

          {/* Tasks List */}
          <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
            {tasks.map((task) => (
              <div
                key={task.id}
                onClick={() => handleToggleTask(task.id)}
                className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between cursor-pointer group ${
                  task.isCompleted
                    ? 'bg-slate-50 dark:bg-stone-800/40 border-slate-100 dark:border-stone-800 opacity-60'
                    : 'bg-white dark:bg-stone-800/80 border-slate-200 dark:border-stone-700 hover:border-teal-400'
                }`}
              >
                <div className="flex items-center gap-3 overflow-hidden">
                  <div
                    className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors shrink-0 ${
                      task.isCompleted
                        ? 'bg-emerald-500 border-emerald-500 text-white'
                        : 'border-slate-300 dark:border-stone-600'
                    }`}
                  >
                    {task.isCompleted && <CheckCircle2 className="w-3.5 h-3.5" />}
                  </div>

                  <div className="min-w-0">
                    <span
                      className={`text-xs font-bold block break-words whitespace-normal ${
                        task.isCompleted
                          ? 'line-through text-slate-400 dark:text-stone-500'
                          : 'text-slate-800 dark:text-stone-100'
                      }`}
                    >
                      {task.title}
                    </span>
                    <span className="text-[10px] text-teal-600 dark:text-teal-400 font-semibold">
                      {task.subject}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  {!task.isCompleted && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveTaskName(task.title);
                      }}
                      className="text-[10px] px-2 py-0.5 rounded-lg bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/60 dark:hover:bg-teal-900 text-teal-700 dark:text-teal-300 font-bold transition"
                      title="ربط هذه المهمة بالمنبه الحالي"
                    >
                      ركّز عليها 🎯
                    </button>
                  )}

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteTask(task.id);
                    }}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
                    title="حذف المهمة"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Motivational Footer Banner */}
        <div className="p-3.5 rounded-2xl bg-gradient-to-tr from-teal-50 to-emerald-50 dark:from-teal-950/40 dark:to-emerald-950/30 border border-teal-100 dark:border-teal-900/40 text-xs text-teal-800 dark:text-teal-200">
          <span className="font-bold block mb-0.5">💡 سر المتفوقين في بومودورو:</span>
          ركز على تمرين واحد فقط في كل 25 دقيقة، وأغلق كل الإشعارات. النتيجة ستذهلك!
        </div>
      </div>
    </div>
  );
});
