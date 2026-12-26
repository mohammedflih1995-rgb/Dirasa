import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Calendar,
  Plus,
  Trash2,
  CheckCircle2,
  Clock,
  Sparkles,
  Printer,
  RotateCcw,
  BookOpen,
  X,
  Bot,
  Bell,
  BellRing,
  BellOff,
  Flame,
  Award,
  AlertTriangle,
  Lightbulb,
  Save,
  Check,
  ChevronRight,
  Filter,
  Play,
  Timer,
  Share2,
  Info,
  Brain,
  Edit3,
  Download,
  Palette,
  FileText,
  Camera,
  Upload,
  Image as ImageIcon,
  Cloud,
  ArrowDown,
  RefreshCw,
  Loader2,
  FileCheck,
} from 'lucide-react';
import { ScheduleSlot, StreamType } from '../types';
import { soundEngine } from '../utils/audio';
import { browserNotification } from '../utils/browserNotification';
import { spacedRepetitionService } from '../utils/spacedRepetitionService';
import { saveScheduleSlotsToDb } from '../services/firestoreService';
import { authFetch, AUTH_ERROR_MESSAGE } from '../utils/authFetch';
import { getActivityStats, incrementActivity } from '../utils/activityTracker';

interface StudyPlannerProps {
  slots: ScheduleSlot[];
  setSlots: React.Dispatch<React.SetStateAction<ScheduleSlot[]>>;
  studentId?: string;
  onGoToAISchedule: () => void;
  onStartFocusForSlot?: (slot: ScheduleSlot) => void;
  currentStream?: StreamType;
  currentAcademicYear?: string;
}

const DAYS_OF_WEEK = [
  'السبت',
  'الأحد',
  'الإثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
] as const;

// Time periods definition for Algerian BAC students
interface TimePeriod {
  id: string;
  label: string;
  timeRange: string;
  badge: string;
  recommendedCategory: string;
}

const padClockTime = (raw: string): string => {
  const parts = raw.split(':');
  if (parts.length !== 2) return raw;
  return `${parts[0].padStart(2, '0')}:${parts[1].padStart(2, '0')}`;
};

const extractStartTime = (timeStr: string): string => {
  if (!timeStr) return '';
  const match = timeStr.match(/(\d{1,2}:\d{2})/);
  return match ? padClockTime(match[1]) : '';
};

export const formatTimeDisplay = (time: string): string => {
  if (!time) return '';
  if (time.includes('من') && time.includes('إلى')) {
    return time.replace(/\b(\d{1,2}:\d{2})\b/g, (m) => padClockTime(m));
  }
  const match = time.match(/(\d{1,2}:\d{2})\s*[-–—]\s*(\d{1,2}:\d{2})/);
  if (match) {
    return `من ${padClockTime(match[1])} إلى ${padClockTime(match[2])}`;
  }
  return time;
};

const STANDARD_PERIODS: TimePeriod[] = [
  { id: 'fajr', label: 'فترة الفجر والصباح الباكر', timeRange: 'من 06:00 إلى 08:00', badge: 'بركة البكور 🌅', recommendedCategory: 'مواد الحفظ ومصطلحات' },
  { id: 'morning_core', label: 'الفترة الصباحية الرئيسية', timeRange: 'من 08:30 إلى 11:30', badge: 'أعلى تركيز ☀️', recommendedCategory: 'المواد الأساسية العلمية والمسائل' },
  { id: 'afternoon', label: 'فترة ما بعد الظهيرة', timeRange: 'من 14:30 إلى 17:00', badge: 'تطبيقات وتمارين 🌤️', recommendedCategory: 'حل مواضيع بكالوريا سابقة' },
  { id: 'late_afternoon', label: 'فترة ما بعد العصر', timeRange: 'من 17:30 إلى 19:30', badge: 'لغات ومراجعة 🌆', recommendedCategory: 'لغات أجنبية ومطالعة' },
  { id: 'night_focus', label: 'فترة الليل والتركيز العميق', timeRange: 'من 20:30 إلى 22:30', badge: 'هدوء الليل 🌙', recommendedCategory: 'مراجعة خفيفة وتثبيت القوانين' },
];

export const StudyPlanner: React.FC<StudyPlannerProps> = ({
  slots,
  setSlots,
  studentId,
  onGoToAISchedule,
  onStartFocusForSlot,
  currentStream = 'scientific',
  currentAcademicYear = '3as_bac',
}) => {
  const [activeDay, setActiveDay] = useState<string>('السبت');
  const [viewMode, setViewMode] = useState<'grid_table' | 'daily' | 'weekly_matrix'>('grid_table');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingSlot, setEditingSlot] = useState<ScheduleSlot | null>(null);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportStyle, setExportStyle] = useState<'classic' | 'colorful' | 'minimal'>('colorful');
  const [includeNotesInExport, setIncludeNotesInExport] = useState(true);
  const [saveSuccessMessage, setSaveSuccessMessage] = useState<string | null>(null);
  const [alarmTestMessage, setAlarmTestMessage] = useState<string | null>(null);
  const [testCountdown, setTestCountdown] = useState<number | null>(null);
  const [isCloudSynced, setIsCloudSynced] = useState(false);
  const [masterAlarmsEnabled, setMasterAlarmsEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem('taleb_master_alarms') !== 'false';
    } catch {
      return true;
    }
  });
  const [showPresetConfirm, setShowPresetConfirm] = useState(false);

  // Timetable OCR & Photo Upload States ("استعمال الزمن المدرسي الورقي")
  const [isTimetableModalOpen, setIsTimetableModalOpen] = useState(false);
  const [timetableImage, setTimetableImage] = useState<string | null>(null);
  const [timetableNotes, setTimetableNotes] = useState('');
  const [isProcessingTimetable, setIsProcessingTimetable] = useState(false);
  const [generatedScheduleText, setGeneratedScheduleText] = useState<string | null>(null);
  const [timetableError, setTimetableError] = useState<string | null>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Active Session Alert Modal State (when a session starts)
  const [activeTriggeredSlot, setActiveTriggeredSlot] = useState<ScheduleSlot | null>(null);
  const triggeredSlotKeysRef = useRef<Set<string>>(new Set());
  const scheduledAlarmIdsRef = useRef<Set<string>>(new Set());
  const testCountdownIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (testCountdownIntervalRef.current) {
        clearInterval(testCountdownIntervalRef.current);
        testCountdownIntervalRef.current = null;
      }
    };
  }, []);

  // Note: real-time Firestore schedule sync is managed centrally in App.tsx to avoid duplicate listeners.
  useEffect(() => {
    if (slots.length > 0) setIsCloudSynced(true);
  }, [slots.length]);

  // Form states for adding custom session
  const [newDay, setNewDay] = useState<ScheduleSlot['day']>('السبت');
  const [newTime, setNewTime] = useState('من 08:30 إلى 10:30');
  const [newSubject, setNewSubject] = useState('الرياضيات');
  const [newTopic, setNewTopic] = useState('');
  const [newColor, setNewColor] = useState('bg-teal-500');
  const [newSessionType, setNewSessionType] = useState<'exercise' | 'memorization' | 'revision' | 'exam'>('exercise');
  const [newAlarmEnabled, setNewAlarmEnabled] = useState(true);
  const [newNotes, setNewNotes] = useState('');

  const colorOptions = [
    { name: 'تركواز', class: 'bg-teal-500' },
    { name: 'أزرق', class: 'bg-blue-500' },
    { name: 'بنفسجي', class: 'bg-indigo-500' },
    { name: 'أخضر', class: 'bg-emerald-500' },
    { name: 'عنبري', class: 'bg-amber-500' },
    { name: 'وردي', class: 'bg-rose-500' },
    { name: 'سماوي', class: 'bg-cyan-500' },
  ];

  // Save changes to localStorage, state, and Firestore cloud
  const persistSlots = (newSlots: ScheduleSlot[], showMessage: boolean = true) => {
    setSlots(newSlots);
    try {
      const serialized = JSON.stringify(newSlots);
      localStorage.setItem('taleb_schedule_slots', serialized);
      localStorage.setItem('taleb_schedule_slots_backup', serialized);
      // Dispatch custom event so App.tsx and other tabs synchronize instantly
      window.dispatchEvent(new CustomEvent('taleb-schedule-updated', { detail: newSlots }));

      if (newSlots.length > 0 && getActivityStats().schedulesCreated === 0) {
        incrementActivity('schedulesCreated', 1);
      }

      saveScheduleSlotsToDb(newSlots)
        .then(() => setIsCloudSynced(true))
        .catch((err) => console.warn('Cloud sync error:', err));

      if (showMessage) {
        soundEngine.playSoftClick();
        const now = new Date();
        const timeStr = now.toLocaleTimeString('ar-DZ', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        setSaveSuccessMessage(`✅ تم حفظ وتثبيت جدولك محلياً وسحابياً (${timeStr})! متاح دائماً بدون فقدان 💾`);
        setTimeout(() => setSaveSuccessMessage(null), 4000);
      }
    } catch (e) {
      console.warn('Failed to save schedule slots:', e);
    }
  };

  // Open edit modal for an existing slot
  const handleOpenEditSlot = (slot: ScheduleSlot) => {
    setEditingSlot({ ...slot });
  };

  // Save edited slot
  const handleSaveEditedSlot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSlot || !editingSlot.topic.trim()) return;

    const updated = slots.map((s) => (s.id === editingSlot.id ? editingSlot : s));
    persistSlots(updated, true);
    setEditingSlot(null);
  };

  // Toggle session completion
  const handleToggleComplete = (id: string) => {
    const slot = slots.find((s) => s.id === id);
    const willBeCompleted = !slot?.isCompleted;
    const updated = slots.map((s) => (s.id === id ? { ...s, isCompleted: willBeCompleted } : s));
    persistSlots(updated, false);
    if (willBeCompleted && slot) {
      soundEngine.playNotice();
      // Schedule into Spaced Repetition cycle for review after 24h
      spacedRepetitionService.addItem(
        slot.subject,
        slot.topic || `مذاكرة مادة ${slot.subject}`,
        slot.notes || undefined,
        'planner'
      );
    }
  };

  // Toggle alarm for specific slot
  const handleToggleSlotAlarm = (id: string) => {
    let nextVal = true;
    const updated = slots.map((s) => {
      if (s.id === id) {
        nextVal = s.alarmEnabled === false ? true : false;
        return { ...s, alarmEnabled: nextVal };
      }
      return s;
    });
    persistSlots(updated, false);
    soundEngine.playSoftClick();
    if (nextVal && browserNotification.getPermission() === 'default') {
      browserNotification.requestPermission().catch(() => {});
    }
    setAlarmTestMessage(nextVal ? '🔔 تم تفعيل منبه هذه الحصة بنجاح.' : '🔕 تم إيقاف منبه هذه الحصة.');
    setTimeout(() => setAlarmTestMessage(null), 3000);
  };

  // Delete slot
  const handleDeleteSlot = (id: string) => {
    const updated = slots.filter((s) => s.id !== id);
    persistSlots(updated, true);
  };

  // Add custom slot
  const handleAddSlot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTopic.trim()) return;

    const newSlot: ScheduleSlot = {
      id: `slot-${Date.now()}`,
      day: newDay,
      time: formatTimeDisplay(newTime.trim()),
      subject: newSubject,
      topic: newTopic.trim(),
      color: newColor,
      isCompleted: false,
      alarmEnabled: newAlarmEnabled,
      sessionType: newSessionType,
      notes: newNotes.trim() || undefined,
    };

    const updated = [...slots, newSlot];
    persistSlots(updated, true);

    setIsAddModalOpen(false);
    setNewTopic('');
    setNewNotes('');
  };

  // Toggle master alarm switch
  const handleToggleMasterAlarms = () => {
    const newVal = !masterAlarmsEnabled;
    setMasterAlarmsEnabled(newVal);
    try {
      localStorage.setItem('taleb_master_alarms', newVal ? 'true' : 'false');
    } catch {}
    soundEngine.playSoftClick();
    if (newVal && browserNotification.getPermission() === 'default') {
      browserNotification.requestPermission().catch(() => {});
    }
    setAlarmTestMessage(
      newVal
        ? '🔔 تم تفعيل جميع منبهات الجدول الدراسي.'
        : '🔕 تم كتم جميع منبهات الجدول مؤقتاً.'
    );
    setTimeout(() => setAlarmTestMessage(null), 3000);
  };

  // Immediate Test Alarm trigger
  const handleTestAlarm = async () => {
    soundEngine.playAlarm();
    setAlarmTestMessage('🔔 رنّ المنبه بنجاح! صوت التنبيه المدرسي المزدوج والإشعار يعملان بدقة.');
    browserNotification.sendNativeNotification('🔔 تجربة منبه بداية الحصة الدراسية!', {
      body: 'حان موعد بدء جلسة: الرياضيات - حل مسائل الدوال! استعد وجهز كراسك وابدأ بالبسملة 🚀',
      tag: 'test-schedule-alarm',
    });
    setActiveTriggeredSlot({
      id: 'test-demo-slot',
      day: 'السبت',
      time: 'الآن',
      subject: 'الرياضيات',
      topic: 'حل مسائل الدوال الأسية واللوغاريتمية بالمنهجية الرسمية للبكالوريا',
      color: 'bg-teal-500',
      isCompleted: false,
      alarmEnabled: true,
      sessionType: 'exercise',
      notes: 'تطبيق تجريبي لمنبه بداية الحصة الدراسية',
    });
    setTimeout(() => setAlarmTestMessage(null), 5000);
  };

  // Live 5-Second Test Alarm Countdown (side effects kept strictly outside setState updater!)
  const handleStartTestCountdown = () => {
    if (testCountdownIntervalRef.current) {
      clearInterval(testCountdownIntervalRef.current);
      testCountdownIntervalRef.current = null;
    }
    soundEngine.playSoftClick();
    let remaining = 5;
    setTestCountdown(remaining);
    testCountdownIntervalRef.current = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        if (testCountdownIntervalRef.current) {
          clearInterval(testCountdownIntervalRef.current);
          testCountdownIntervalRef.current = null;
        }
        setTestCountdown(null);
        soundEngine.playAlarm();
        browserNotification.sendNativeNotification('🔔 رنين منبه الحصة الدراسية الآن!', {
          body: 'حان موعد بدء جلسة: الرياضيات - حل مسائل الدوال! استعد وجهز كراسك وابدأ بالبسملة 🚀',
          tag: 'test-schedule-alarm',
        });
        setActiveTriggeredSlot({
          id: 'test-countdown-slot',
          day: 'السبت',
          time: 'الآن',
          subject: 'الرياضيات',
          topic: 'حل مسائل الدوال الشاملة وتطبيقات البكالوريا',
          color: 'bg-teal-500',
          isCompleted: false,
          alarmEnabled: true,
          sessionType: 'exercise',
          notes: 'تجربة حية لمنبه الحصة الدراسية بعد انتهاء العد التنازلي',
        });
        setAlarmTestMessage('🔔 انطلق المنبه بنجاح بعد العد التنازلي! صوت التنبيه المدرسي يعمل بنقاء تام.');
        setTimeout(() => setAlarmTestMessage(null), 6000);
        return;
      }
      setTestCountdown(remaining);
    }, 1000);
  };

  // Timetable photo upload & OCR handling
  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setTimetableImage(reader.result);
        setTimetableError(null);
        soundEngine.playSuccessPing();
      }
    };
    reader.readAsDataURL(file);
  };

  // Send timetable image / notes to AI backend to analyze and create home study schedule
  const handleAnalyzeTimetable = async () => {
    if (!timetableImage && !timetableNotes.trim()) {
      setTimetableError('يرجى التقاط صورة بالكاميرا أو اختيار ملف أو كتابة أوقات دوامك بالثانوية.');
      return;
    }
    setIsProcessingTimetable(true);
    setTimetableError(null);
    setGeneratedScheduleText(null);
    try {
      const res = await authFetch('/api/ai/schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          timetableImageBase64: timetableImage || undefined,
          textPrompt: timetableNotes.trim()
            ? `استعمال زمن التلميذ وأوقات دوامه بالثانوية: ${timetableNotes}. حلل أوقات الفراغ والمساء وعطلة الأسبوع، وصمم جدول مراجعة أسبوعي متكامل ومخصص لبكالوريا الجزائر.`
            : 'حلل صورة استعمال الزمن المدرسي المرفقة واستخرج أوقات الفراغ وأوقات المساء وعطلة الأسبوع، وصمم جدول مراجعة أسبوعي متوازن لبكالوريا الجزائر.',
          stream: currentStream,
          academicYear: currentAcademicYear || '3as_bac',
        }),
      });
      if (res.status === 401) throw new Error(AUTH_ERROR_MESSAGE);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'تعذر تحليل استعمال الزمن المدرسي');
      setGeneratedScheduleText(data.result);
      soundEngine.playZenChime();
    } catch (err: any) {
      setTimetableError(err.message || 'حدث خطأ أثناء تحليل الصورة. يمكنك كتابة ساعات الفراغ يدوياً.');
    } finally {
      setIsProcessingTimetable(false);
    }
  };

  // Parse real schedule slots from AI-generated markdown text
  const parseScheduleTextToSlots = (rawText: string, timestamp: number): ScheduleSlot[] => {
    if (!rawText) return [];
    const lines = rawText.split(/\r?\n/);
    const dayAliases: Array<{ key: ScheduleSlot['day']; patterns: RegExp[] }> = [
      { key: 'السبت', patterns: [/السبت/] },
      { key: 'الأحد', patterns: [/الأحد|الاحد/] },
      { key: 'الإثنين', patterns: [/الإثنين|الاثنين|إثنين|اثنين/] },
      { key: 'الثلاثاء', patterns: [/الثلاثاء/] },
      { key: 'الأربعاء', patterns: [/الأربعاء|الاربعاء/] },
      { key: 'الخميس', patterns: [/الخميس/] },
      { key: 'الجمعة', patterns: [/الجمعة/] },
    ];
    const palette = [
      { match: /رياضيات/i, color: 'bg-teal-500' },
      { match: /فيزياء|فيزيائية/i, color: 'bg-blue-500' },
      { match: /علوم\s*طبيع|طبيعة|حياة/i, color: 'bg-cyan-500' },
      { match: /إسلامي|اسلامي|شريع/i, color: 'bg-emerald-500' },
      { match: /تاريخ|جغرافيا|اجتماعيات/i, color: 'bg-amber-500' },
      { match: /فلسف/i, color: 'bg-rose-500' },
      { match: /فرنسي|إنجليزي|انجليزي|إسباني|ألماني|إيطالي|لغات|french|english/i, color: 'bg-indigo-500' },
      { match: /عربي|أدب/i, color: 'bg-emerald-500' },
      { match: /تسيير|محاسب|اقتصاد|قانون/i, color: 'bg-amber-500' },
      { match: /هندس|تكنولوج|ميكانيك|كهربائ|مدني|طرائق/i, color: 'bg-blue-500' },
      { match: /اختبار|امتحان|تجريبي/i, color: 'bg-rose-600' },
    ];

    const inferColor = (text: string) => palette.find((p) => p.match.test(text))?.color || 'bg-teal-500';
    const inferSessionType = (text: string): ScheduleSlot['sessionType'] => {
      if (/اختبار|امتحان|تجريبي|تقييمي/.test(text)) return 'exam';
      if (/حفظ|مصطلحات|تواريخ|مقالة|إسلامي/.test(text)) return 'memorization';
      if (/تمرين|تمارين|مسائل|حل|تطبيق/.test(text)) return 'exercise';
      return 'revision';
    };

    const parsed: ScheduleSlot[] = [];
    let currentDay: ScheduleSlot['day'] | null = null;

    for (const rawLine of lines) {
      const line = rawLine.replace(/[*#_`>|]/g, ' ').replace(/\s+/g, ' ').trim();
      if (!line) continue;

      const matchedDay = dayAliases.find((d) => d.patterns.some((re) => re.test(line)));
      const timeMatch = line.match(/(\d{1,2}:\d{2})\s*(?:[-–—]|إلى|الى|to)\s*(\d{1,2}:\d{2})/i);

      if (matchedDay && !timeMatch && line.length <= 75) {
        currentDay = matchedDay.key;
        continue;
      }

      if (timeMatch) {
        const day = matchedDay?.key || currentDay;
        if (!day) continue;
        const formattedTime = `من ${padClockTime(timeMatch[1])} إلى ${padClockTime(timeMatch[2])}`;

        // Strip time range, day prefix, and list bullets/emojis to isolate subject + topic
        let rest = line
          .replace(timeMatch[0], '')
          .replace(matchedDay ? matchedDay.patterns[0] : /$^/, '')
          .replace(/^(من|إلى|الى)\s+/g, '')
          .replace(/^[-•·:،\s]+/, '')
          .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
          .trim();

        if (!rest || rest.length < 2) continue;

        const sepSplit = rest.split(/\s*[:\-–—]\s*/);
        const rawSubject = (sepSplit[0] || rest).trim().slice(0, 48);
        const rawTopic = (sepSplit.slice(1).join(' - ') || rawSubject).trim().slice(0, 140);
        if (!rawSubject) continue;

        parsed.push({
          id: `ai-${timestamp}-${parsed.length + 1}`,
          day,
          time: formattedTime,
          subject: rawSubject,
          topic: rawTopic,
          color: inferColor(`${rawSubject} ${rawTopic}`),
          isCompleted: false,
          alarmEnabled: !/راحة|استراحة/.test(`${rawSubject} ${rawTopic}`),
          sessionType: inferSessionType(`${rawSubject} ${rawTopic}`),
        });
      }
    }

    return parsed.slice(0, 42);
  };

  // Apply the analyzed school schedule to the student's weekly study planner
  const handleApplyAnalyzedSchedule = () => {
    const timestamp = Date.now();
    const parsedFromAi = generatedScheduleText
      ? parseScheduleTextToSlots(generatedScheduleText, timestamp)
      : [];

    let generatedSlots: ScheduleSlot[] = parsedFromAi;

    if (generatedSlots.length === 0) {
      if (currentStream === 'scientific') {
        generatedSlots = [
          { id: `auto-${timestamp}-1`, day: 'السبت', time: 'من 08:30 إلى 11:30', subject: 'الرياضيات', topic: 'حل مسائل الدوال والمتتاليات الشاملة', color: 'bg-teal-500', isCompleted: false, alarmEnabled: true, sessionType: 'exercise' },
          { id: `auto-${timestamp}-2`, day: 'السبت', time: 'من 14:30 إلى 17:00', subject: 'العلوم الفيزيائية', topic: 'المتابعة الزمنية والتحولات النووية', color: 'bg-blue-500', isCompleted: false, alarmEnabled: true, sessionType: 'exercise' },
          { id: `auto-${timestamp}-3`, day: 'السبت', time: 'من 17:30 إلى 19:30', subject: 'اللغة الفرنسية', topic: 'Le texte d’histoire: visée communicative', color: 'bg-indigo-500', isCompleted: false, alarmEnabled: true, sessionType: 'revision' },
          { id: `auto-${timestamp}-4`, day: 'السبت', time: 'من 20:30 إلى 22:30', subject: 'علوم الطبيعة والحياة', topic: 'تركيب البروتين وتطبيقات الاستدلال العلمي', color: 'bg-cyan-500', isCompleted: false, alarmEnabled: true, sessionType: 'exercise' },
          { id: `auto-${timestamp}-5`, day: 'الأحد', time: 'من 17:30 إلى 19:30', subject: 'التاريخ والجغرافيا', topic: 'حفظ وتثبيت معايير تشكل العالم والمصطلحات', color: 'bg-amber-500', isCompleted: false, alarmEnabled: true, sessionType: 'memorization' },
          { id: `auto-${timestamp}-6`, day: 'الأحد', time: 'من 20:30 إلى 22:30', subject: 'الرياضيات', topic: 'تطبيقات وتمارين مدمجة بعد الدوام المدرسي', color: 'bg-teal-500', isCompleted: false, alarmEnabled: true, sessionType: 'exercise' },
          { id: `auto-${timestamp}-7`, day: 'الإثنين', time: 'من 17:30 إلى 19:30', subject: 'العلوم الإسلامية', topic: 'حفظ مقاصد الشريعة والعقيدة وأحكام المعاملات', color: 'bg-emerald-500', isCompleted: false, alarmEnabled: true, sessionType: 'memorization' },
          { id: `auto-${timestamp}-8`, day: 'الإثنين', time: 'من 20:30 إلى 22:30', subject: 'العلوم الفيزيائية', topic: 'تمارين ثنائي القطب RC و RL', color: 'bg-blue-500', isCompleted: false, alarmEnabled: true, sessionType: 'exercise' },
          { id: `auto-${timestamp}-9`, day: 'الثلاثاء', time: 'من 14:30 إلى 17:00', subject: 'علوم الطبيعة والحياة', topic: 'حل موضوع نموذجي في المناعة والإنزيمات', color: 'bg-cyan-500', isCompleted: false, alarmEnabled: true, sessionType: 'exercise' },
          { id: `auto-${timestamp}-10`, day: 'الثلاثاء', time: 'من 20:30 إلى 22:30', subject: 'الفلسفة', topic: 'منهجية المقال الفلسفي والمشكلة والإشكالية', color: 'bg-rose-500', isCompleted: false, alarmEnabled: true, sessionType: 'memorization' },
          { id: `auto-${timestamp}-11`, day: 'الأربعاء', time: 'من 17:30 إلى 19:30', subject: 'اللغة الإنجليزية', topic: 'Ethics in Business / Astronomy grammar', color: 'bg-indigo-500', isCompleted: false, alarmEnabled: true, sessionType: 'revision' },
          { id: `auto-${timestamp}-12`, day: 'الأربعاء', time: 'من 20:30 إلى 22:30', subject: 'الرياضيات', topic: 'مسائل البكالوريا السابقة تحت الوقت المحدد', color: 'bg-teal-500', isCompleted: false, alarmEnabled: true, sessionType: 'exam' },
          { id: `auto-${timestamp}-13`, day: 'الخميس', time: 'من 17:30 إلى 19:30', subject: 'اللغة العربية', topic: 'تحليل نص أدبي والتقويم النقدي والبلاغة', color: 'bg-emerald-500', isCompleted: false, alarmEnabled: true, sessionType: 'revision' },
          { id: `auto-${timestamp}-14`, day: 'الخميس', time: 'من 20:30 إلى 22:30', subject: 'العلوم الفيزيائية', topic: 'ميكانيك نيوتن وحركة الكواكب والأقمار', color: 'bg-blue-500', isCompleted: false, alarmEnabled: true, sessionType: 'exercise' },
          { id: `auto-${timestamp}-15`, day: 'الجمعة', time: 'من 08:30 إلى 11:30', subject: 'امتحان تجريبي', topic: 'حل موضوع بكالوريا دورة سابقة كامل', color: 'bg-rose-600', isCompleted: false, alarmEnabled: true, sessionType: 'exam' },
          { id: `auto-${timestamp}-16`, day: 'الجمعة', time: 'من 16:00 إلى 18:00', subject: 'مراجعة الأخطاء', topic: 'كراس الأخطاء وتثبيت القوانين للأسبوع الجديد', color: 'bg-slate-500', isCompleted: false, alarmEnabled: false, sessionType: 'revision' },
        ];
      } else {
        generatedSlots = [
          { id: `auto-${timestamp}-1`, day: 'السبت', time: 'من 08:30 إلى 11:30', subject: 'المادة الأساسية', topic: 'حل مسائل وتمارين معتمدة في البكالوريا', color: 'bg-teal-500', isCompleted: false, alarmEnabled: true, sessionType: 'exercise' },
          { id: `auto-${timestamp}-2`, day: 'السبت', time: 'من 14:30 إلى 17:00', subject: 'المادة التخصصية', topic: 'تطبيقات وتمارين المحور الأول والثاني', color: 'bg-blue-500', isCompleted: false, alarmEnabled: true, sessionType: 'exercise' },
          { id: `auto-${timestamp}-3`, day: 'الأحد', time: 'من 17:30 إلى 19:30', subject: 'العلوم الإسلامية', topic: 'حفظ وتثبيت المصادر والمقاصد', color: 'bg-emerald-500', isCompleted: false, alarmEnabled: true, sessionType: 'memorization' },
          { id: `auto-${timestamp}-4`, day: 'الإثنين', time: 'من 17:30 إلى 19:30', subject: 'التاريخ والجغرافيا', topic: 'حفظ التواريخ والمصطلحات والخرائط', color: 'bg-amber-500', isCompleted: false, alarmEnabled: true, sessionType: 'memorization' },
          { id: `auto-${timestamp}-5`, day: 'الثلاثاء', time: 'من 14:30 إلى 17:00', subject: 'الفلسفة', topic: 'تحليل وتفكيك المقالات بالمنهجية الرسمية', color: 'bg-rose-500', isCompleted: false, alarmEnabled: true, sessionType: 'memorization' },
          { id: `auto-${timestamp}-6`, day: 'الأربعاء', time: 'من 17:30 إلى 19:30', subject: 'اللغات الأجنبية', topic: 'قواعد اللغة ومنهجية التلخيص', color: 'bg-indigo-500', isCompleted: false, alarmEnabled: true, sessionType: 'revision' },
          { id: `auto-${timestamp}-7`, day: 'الخميس', time: 'من 17:30 إلى 19:30', subject: 'اللغة العربية', topic: 'النصوص والبلاغة والقواعد', color: 'bg-emerald-500', isCompleted: false, alarmEnabled: true, sessionType: 'revision' },
          { id: `auto-${timestamp}-8`, day: 'الجمعة', time: 'من 09:00 إلى 11:30', subject: 'امتحان تجريبي', topic: 'حل موضوع شامل في مادة أساسية', color: 'bg-rose-600', isCompleted: false, alarmEnabled: true, sessionType: 'exam' },
        ];
      }
    }

    persistSlots(generatedSlots, true);
    setIsTimetableModalOpen(false);
    setTimetableImage(null);
    setGeneratedScheduleText(null);

    // Smooth scroll down to table view
    setTimeout(() => {
      const el = document.getElementById('schedule-table-view');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }, 150);
  };

  // Check current time against schedule slots periodically and schedule/cancel background alarms
  useEffect(() => {
    const dayMap: { [key: number]: ScheduleSlot['day'] } = {
      6: 'السبت',
      0: 'الأحد',
      1: 'الإثنين',
      2: 'الثلاثاء',
      3: 'الأربعاء',
      4: 'الخميس',
      5: 'الجمعة',
    };

    const nextAlarmIds = new Set<string>();

    if (masterAlarmsEnabled && slots.length > 0) {
      const now = new Date();
      const currentDayName = dayMap[now.getDay()];

      // Schedule background alarms for upcoming slots of today
      slots.forEach((s) => {
        if (s.day === currentDayName && !s.isCompleted && s.alarmEnabled !== false) {
          const startTime = extractStartTime(s.time);
          if (startTime) {
            const [h, m] = startTime.split(':').map(Number);
            if (!Number.isNaN(h) && !Number.isNaN(m) && h >= 0 && h <= 23 && m >= 0 && m <= 59) {
              const targetDate = new Date();
              targetDate.setHours(h, m, 0, 0);
              const diffMs = targetDate.getTime() - Date.now();
              if (diffMs > 0 && diffMs <= 24 * 60 * 60 * 1000) {
                const alarmId = `slot-${s.id}`;
                nextAlarmIds.add(alarmId);
                browserNotification.scheduleBackgroundAlarm(
                  alarmId,
                  diffMs,
                  `⏰ حان موعد بدء حصة ${s.subject}!`,
                  `الهدف: ${s.topic} • استعد وجهز كراسك وابدأ بالبسملة 🚀`,
                  'planner'
                );
              }
            }
          }
        }
      });
    }

    // Cancel any previously scheduled alarms that were disabled, completed, deleted, or muted globally
    scheduledAlarmIdsRef.current.forEach((oldId) => {
      if (!nextAlarmIds.has(oldId)) {
        browserNotification.cancelBackgroundAlarm(oldId);
      }
    });
    scheduledAlarmIdsRef.current = nextAlarmIds;

    if (!masterAlarmsEnabled || slots.length === 0) return;

    const checkAlarmsNow = () => {
      const curNow = new Date();
      const currentDayName = dayMap[curNow.getDay()];
      const currentDateStr = `${curNow.getFullYear()}-${String(curNow.getMonth() + 1).padStart(2, '0')}-${String(curNow.getDate()).padStart(2, '0')}`;
      const currentHours = curNow.getHours().toString().padStart(2, '0');
      const currentMinutes = curNow.getMinutes().toString().padStart(2, '0');
      const currentTimeStr = `${currentHours}:${currentMinutes}`;

      // Find all slots for today starting right now (normalized HH:MM)
      const startingSlot = slots.find((s) => {
        if (s.day !== currentDayName || s.isCompleted || s.alarmEnabled === false) return false;
        const startTime = extractStartTime(s.time);
        if (startTime !== currentTimeStr) return false;
        const triggerKey = `${s.id}_${currentDateStr}_${startTime}`;
        return !triggeredSlotKeysRef.current.has(triggerKey);
      });

      if (startingSlot) {
        const startTime = extractStartTime(startingSlot.time);
        triggeredSlotKeysRef.current.add(`${startingSlot.id}_${currentDateStr}_${startTime}`);
        soundEngine.playAlertTone();
        browserNotification.sendNativeNotification(
          `⏰ حان موعد بدء حصة ${startingSlot.subject}!`,
          {
            body: `الهدف: ${startingSlot.topic} • استعد وجهز كراسك وابدأ بالبسملة 🚀`,
            tag: `start-${startingSlot.id}`,
            actionTab: 'planner',
          }
        );
        setActiveTriggeredSlot(startingSlot);
      }
    };

    checkAlarmsNow();
    const checkInterval = setInterval(checkAlarmsNow, 15000);

    return () => clearInterval(checkInterval);
  }, [slots, masterAlarmsEnabled]);

  // Load Preset Algerian BAC Schedule for student stream
  const handleLoadOfficialPresetSchedule = () => {
    setShowPresetConfirm(true);
  };

  const executeLoadOfficialPresetSchedule = () => {
    setShowPresetConfirm(false);
    let preset: ScheduleSlot[] = [];

    if (currentStream === 'scientific') {
      preset = [
        // السبت
        { id: 'sc-1', day: 'السبت', time: 'من 06:00 إلى 08:00', subject: 'العلوم الإسلامية', topic: 'حفظ مقاصد الشريعة ومصادر التشريع الإسلامي', color: 'bg-emerald-500', isCompleted: false, alarmEnabled: true, sessionType: 'memorization' },
        { id: 'sc-2', day: 'السبت', time: 'من 08:30 إلى 11:30', subject: 'الرياضيات', topic: 'دراسة الدوال الأسية واللوغاريتمية وحل مسائل شاملة', color: 'bg-teal-500', isCompleted: false, alarmEnabled: true, sessionType: 'exercise' },
        { id: 'sc-3', day: 'السبت', time: 'من 14:30 إلى 17:00', subject: 'العلوم الفيزيائية', topic: 'المتابعة الزمنية لتحول كيميائي وسرعات التفاعل', color: 'bg-blue-500', isCompleted: false, alarmEnabled: true, sessionType: 'exercise' },
        { id: 'sc-4', day: 'السبت', time: 'من 17:30 إلى 19:30', subject: 'اللغة الفرنسية', topic: 'Le texte d’histoire: visée communicative et lexique', color: 'bg-indigo-500', isCompleted: false, alarmEnabled: true, sessionType: 'revision' },
        { id: 'sc-5', day: 'السبت', time: 'من 20:30 إلى 22:30', subject: 'علوم الطبيعة والحياة', topic: 'آليات تركيب البروتين (الاستنساخ والترجمة)', color: 'bg-cyan-500', isCompleted: false, alarmEnabled: true, sessionType: 'exercise' },
        // الأحد
        { id: 'sc-6', day: 'الأحد', time: 'من 06:00 إلى 08:00', subject: 'التاريخ والجغرافيا', topic: 'معايير تشكل العالم وحفظ تواريخ وأحداث الحرب الباردة', color: 'bg-amber-500', isCompleted: false, alarmEnabled: true, sessionType: 'memorization' },
        { id: 'sc-7', day: 'الأحد', time: 'من 08:30 إلى 11:30', subject: 'العلوم الفيزيائية', topic: 'التحولات النووية: قوانين التناقص وقانون أينشتاين', color: 'bg-blue-500', isCompleted: false, alarmEnabled: true, sessionType: 'exercise' },
        { id: 'sc-8', day: 'الأحد', time: 'من 14:30 إلى 17:00', subject: 'علوم الطبيعة والحياة', topic: 'النشاط الإنزيمي للبروتينات وتأثير درجة الحرارة والـ pH', color: 'bg-cyan-500', isCompleted: false, alarmEnabled: true, sessionType: 'exercise' },
        { id: 'sc-9', day: 'الأحد', time: 'من 17:30 إلى 19:30', subject: 'اللغة الإنجليزية', topic: 'Ethics in Business / Ancient Civilizations', color: 'bg-indigo-500', isCompleted: false, alarmEnabled: true, sessionType: 'revision' },
        { id: 'sc-10', day: 'الأحد', time: 'من 20:30 إلى 22:30', subject: 'الرياضيات', topic: 'المتتاليات العددية والبرهان بالتراجع وتطبيقاتها', color: 'bg-teal-500', isCompleted: false, alarmEnabled: true, sessionType: 'exercise' },
        // الإثنين
        { id: 'sc-11', day: 'الإثنين', time: 'من 06:00 إلى 08:00', subject: 'الفلسفة', topic: 'حفظ وتفكيك مقالة المشكلة والإشكالية والسؤال العلمي', color: 'bg-rose-500', isCompleted: false, alarmEnabled: true, sessionType: 'memorization' },
        { id: 'sc-12', day: 'الإثنين', time: 'من 08:30 إلى 11:30', subject: 'علوم الطبيعة والحياة', topic: 'المناعة: التمييز بين الذات واللاذات ومحددات الزمر', color: 'bg-cyan-500', isCompleted: false, alarmEnabled: true, sessionType: 'exercise' },
        { id: 'sc-13', day: 'الإثنين', time: 'من 14:30 إلى 17:00', subject: 'الرياضيات', topic: 'الأعداد المركبة والتحويلات النقطية في المستوي', color: 'bg-teal-500', isCompleted: false, alarmEnabled: true, sessionType: 'exercise' },
        { id: 'sc-14', day: 'الإثنين', time: 'من 17:30 إلى 19:30', subject: 'اللغة العربية', topic: 'الشعر التعليمي أو القضية الفلسطينية وقواعد الإعراب', color: 'bg-emerald-500', isCompleted: false, alarmEnabled: true, sessionType: 'revision' },
        { id: 'sc-15', day: 'الإثنين', time: 'من 20:30 إلى 22:30', subject: 'العلوم الفيزيائية', topic: 'الظواهر الكهربائية ثنائي القطب RC وشحن المكثفة', color: 'bg-blue-500', isCompleted: false, alarmEnabled: true, sessionType: 'exercise' },
        // الثلاثاء
        { id: 'sc-16', day: 'الثلاثاء', time: 'من 06:00 إلى 08:00', subject: 'التاريخ والجغرافيا', topic: 'إشكالية التقدم والتخلف والمبادلات والتنقلات العالمية', color: 'bg-amber-500', isCompleted: false, alarmEnabled: true, sessionType: 'memorization' },
        { id: 'sc-17', day: 'الثلاثاء', time: 'من 08:30 إلى 11:30', subject: 'العلوم الفيزيائية', topic: 'تطور جملة ميكانيكية: قوانين نيوتن وحركة الكواكب والأقمار', color: 'bg-blue-500', isCompleted: false, alarmEnabled: true, sessionType: 'exercise' },
        { id: 'sc-18', day: 'الثلاثاء', time: 'من 14:30 إلى 17:00', subject: 'علوم الطبيعة والحياة', topic: 'المناعة الخلطية والخلوية وطريقة حل تمرين الاستدلال', color: 'bg-cyan-500', isCompleted: false, alarmEnabled: true, sessionType: 'exercise' },
        { id: 'sc-19', day: 'الثلاثاء', time: 'من 17:30 إلى 19:30', subject: 'العلوم الإسلامية', topic: 'الربا وأنواعه وأحكام المعاملات المالية الجائزة', color: 'bg-emerald-500', isCompleted: false, alarmEnabled: true, sessionType: 'memorization' },
        { id: 'sc-20', day: 'الثلاثاء', time: 'من 20:30 إلى 22:30', subject: 'الرياضيات', topic: 'الاحتمالات الشرطية والمتغيرات العشوائية', color: 'bg-teal-500', isCompleted: false, alarmEnabled: true, sessionType: 'exercise' },
        // الأربعاء
        { id: 'sc-21', day: 'الأربعاء', time: 'من 06:00 إلى 08:00', subject: 'الفلسفة', topic: 'مقالة الرياضيات والمطلقية والمذهب العقلي والتجريبي', color: 'bg-rose-500', isCompleted: false, alarmEnabled: true, sessionType: 'memorization' },
        { id: 'sc-22', day: 'الأربعاء', time: 'من 08:30 إلى 11:30', subject: 'الرياضيات', topic: 'حل موضوع بكالوريا دورة سابقة كامل تحت التوقيت', color: 'bg-teal-500', isCompleted: false, alarmEnabled: true, sessionType: 'exam' },
        { id: 'sc-23', day: 'الأربعاء', time: 'من 14:30 إلى 17:00', subject: 'العلوم الفيزيائية', topic: 'الأحماض والأسس وتطور جملة نحو حالة التوازن pH', color: 'bg-blue-500', isCompleted: false, alarmEnabled: true, sessionType: 'exercise' },
        { id: 'sc-24', day: 'الأربعاء', time: 'من 17:30 إلى 19:30', subject: 'اللغة الفرنسية', topic: 'كتابة Le compte rendu critique للامتحان الرسمي', color: 'bg-indigo-500', isCompleted: false, alarmEnabled: true, sessionType: 'exercise' },
        { id: 'sc-25', day: 'الأربعاء', time: 'من 20:30 إلى 22:30', subject: 'علوم الطبيعة والحياة', topic: 'التحولات الطاقوية: التركيب الضوئي ومراحله الكيميوضوئية', color: 'bg-cyan-500', isCompleted: false, alarmEnabled: true, sessionType: 'exercise' },
        // الخميس
        { id: 'sc-26', day: 'الخميس', time: 'من 06:00 إلى 08:00', subject: 'التاريخ والجغرافيا', topic: 'التوقيع على الخرائط الصماء (الدول والمضايق والبترول)', color: 'bg-amber-500', isCompleted: false, alarmEnabled: true, sessionType: 'memorization' },
        { id: 'sc-27', day: 'الخميس', time: 'من 08:30 إلى 11:30', subject: 'علوم الطبيعة والحياة', topic: 'حل موضوع بكالوريا تجريبي نموذجي في العلوم الطبيعية', color: 'bg-cyan-500', isCompleted: false, alarmEnabled: true, sessionType: 'exam' },
        { id: 'sc-28', day: 'الخميس', time: 'من 14:30 إلى 17:00', subject: 'العلوم الفيزيائية', topic: 'مراجعة ثنائي القطب RL والتفريغ وشحن الوشيعة', color: 'bg-blue-500', isCompleted: false, alarmEnabled: true, sessionType: 'exercise' },
        { id: 'sc-29', day: 'الخميس', time: 'من 17:30 إلى 19:30', subject: 'اللغة الإنجليزية', topic: 'Grammar review: Passive voice & Conditionals', color: 'bg-indigo-500', isCompleted: false, alarmEnabled: true, sessionType: 'revision' },
        { id: 'sc-30', day: 'الخميس', time: 'من 20:30 إلى 22:30', subject: 'الرياضيات', topic: 'مراجعة القوانين والتمارين الخاصة بالهندسة الفضائية', color: 'bg-teal-500', isCompleted: false, alarmEnabled: true, sessionType: 'revision' },
        // الجمعة
        { id: 'sc-31', day: 'الجمعة', time: 'من 08:00 إلى 11:00', subject: 'امتحان تجريبي', topic: 'اختبار تجريبي شامل في مادة أساسية (3 ساعات متواصلة)', color: 'bg-rose-600', isCompleted: false, alarmEnabled: true, sessionType: 'exam' },
        { id: 'sc-32', day: 'الجمعة', time: 'من 15:00 إلى 17:30', subject: 'مراجعة خفيفة', topic: 'تصحيح الأخطاء الذاتية وتدوين بطاقات الملاحظات', color: 'bg-emerald-500', isCompleted: false, alarmEnabled: true, sessionType: 'revision' },
        { id: 'sc-33', day: 'الجمعة', time: 'من 20:30 إلى 22:00', subject: 'استراحة نفسية', topic: 'راحة وتجهيز الأدوات والبرنامج للأسبوع الجديد', color: 'bg-slate-500', isCompleted: false, alarmEnabled: false, sessionType: 'revision' },
      ];
    } else {
      // General balanced preset for other streams
      preset = [
        { id: 'gen-1', day: 'السبت', time: 'من 06:00 إلى 08:00', subject: 'العلوم الإسلامية', topic: 'حفظ وتثبيت الوحدات المقررة', color: 'bg-emerald-500', isCompleted: false, alarmEnabled: true, sessionType: 'memorization' },
        { id: 'gen-2', day: 'السبت', time: 'من 08:30 إلى 11:30', subject: 'الرياضيات', topic: 'حل مسائل وتمارين معتمدة في البكالوريا', color: 'bg-teal-500', isCompleted: false, alarmEnabled: true, sessionType: 'exercise' },
        { id: 'gen-3', day: 'السبت', time: 'من 14:30 إلى 17:00', subject: 'المادة التخصصية', topic: 'تمارين وتطبيقات المحور الأول والثاني', color: 'bg-blue-500', isCompleted: false, alarmEnabled: true, sessionType: 'exercise' },
        { id: 'gen-4', day: 'السبت', time: 'من 17:30 إلى 19:30', subject: 'اللغات الأجنبية', topic: 'قواعد اللغة ومنهجية التلخيص', color: 'bg-indigo-500', isCompleted: false, alarmEnabled: true, sessionType: 'revision' },
        { id: 'gen-5', day: 'السبت', time: 'من 20:30 إلى 22:30', subject: 'التاريخ والجغرافيا', topic: 'حفظ المصطلحات والتواريخ الاستراتيجية', color: 'bg-amber-500', isCompleted: false, alarmEnabled: true, sessionType: 'memorization' },
        // الأحد
        { id: 'gen-6', day: 'الأحد', time: 'من 06:00 إلى 08:00', subject: 'الفلسفة', topic: 'كتابة وتفكيك المقالات الفلسفية بالطريقة الجدلية', color: 'bg-rose-500', isCompleted: false, alarmEnabled: true, sessionType: 'memorization' },
        { id: 'gen-7', day: 'الأحد', time: 'من 08:30 إلى 11:30', subject: 'المادة الأساسية', topic: 'حل مواضيع بكالوريا سابقة مع التصحيح النموذجي', color: 'bg-blue-500', isCompleted: false, alarmEnabled: true, sessionType: 'exam' },
        { id: 'gen-8', day: 'الأحد', time: 'من 14:30 إلى 17:00', subject: 'الرياضيات', topic: 'المتتاليات وحساب النهايات ودراسة الدوال', color: 'bg-teal-500', isCompleted: false, alarmEnabled: true, sessionType: 'exercise' },
        { id: 'gen-9', day: 'الأحد', time: 'من 17:30 إلى 19:30', subject: 'اللغة العربية', topic: 'تحليل النصوص الأدبية والأساليب البلاغية', color: 'bg-emerald-500', isCompleted: false, alarmEnabled: true, sessionType: 'revision' },
        { id: 'gen-10', day: 'الأحد', time: 'من 20:30 إلى 22:30', subject: 'التاريخ والجغرافيا', topic: 'التوقيع على الخرائط الصماء ودراسة الجداول الإحصائية', color: 'bg-amber-500', isCompleted: false, alarmEnabled: true, sessionType: 'memorization' },
      ];
    }

    persistSlots(preset, true);
  };

  // Day slots filter
  const daySlots = slots.filter((s) => s.day === activeDay);

  // Overall Statistics
  const totalSlotsCount = slots.length;
  const completedSlotsCount = slots.filter((s) => s.isCompleted).length;
  const completionPercentage = totalSlotsCount > 0 ? Math.round((completedSlotsCount / totalSlotsCount) * 100) : 0;

  // Print schedule handler
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* SUCCESS / SAVE TOAST NOTIFICATION */}
      {saveSuccessMessage && (
        <div className="fixed top-20 right-4 left-4 sm:left-auto sm:w-96 z-50 p-4 rounded-2xl bg-emerald-600 text-white shadow-2xl flex items-center justify-between gap-3 animate-slide-down border border-emerald-400">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-200 shrink-0" />
            <span className="text-xs sm:text-sm font-bold">{saveSuccessMessage}</span>
          </div>
          <button
            onClick={() => setSaveSuccessMessage(null)}
            className="p-1 rounded-lg text-emerald-200 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ALARM TEST TOAST */}
      {alarmTestMessage && (
        <div className="p-3.5 rounded-2xl bg-amber-500/15 border border-amber-500/40 text-amber-900 dark:text-amber-200 flex items-center justify-between gap-3 text-xs font-bold animate-fade-in">
          <div className="flex items-center gap-2">
            <BellRing className="w-4 h-4 text-amber-600 animate-bounce" />
            <span>{alarmTestMessage}</span>
          </div>
          <button
            onClick={() => setAlarmTestMessage(null)}
            className="text-amber-700 dark:text-amber-300 hover:underline"
          >
            إغلاق
          </button>
        </div>
      )}

      {/* INLINE PRESET SCHEDULE CONFIRMATION BANNER (No window.confirm) */}
      {showPresetConfirm && (
        <div className="p-4 rounded-2xl bg-teal-50 dark:bg-teal-950/70 border border-teal-300 dark:border-teal-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-in">
          <div className="flex items-start gap-2.5 text-teal-900 dark:text-teal-100 text-xs font-bold leading-relaxed">
            <Sparkles className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
            <span>
              هل تريد تحميل البرنامج الأسبوعي النموذجي المعتمد لطلاب البكالوريا (
              {currentStream === 'scientific'
                ? 'شعبة علوم تجريبية'
                : currentStream === 'math'
                ? 'شعبة رياضيات'
                : currentStream === 'tech_math'
                ? 'شعبة تقني رياضي'
                : currentStream === 'management'
                ? 'شعبة تسيير واقتصاد'
                : currentStream === 'literature'
                ? 'شعبة آداب وفلسفة'
                : 'شعبة لغات أجنبية'}
              )؟ سيتم تحديث حصص الأسبوع ببرنامج متوازن ودقيق.
            </span>
          </div>
          <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
            <button
              type="button"
              onClick={() => setShowPresetConfirm(false)}
              className="px-3 py-1.5 rounded-xl text-xs font-bold text-slate-600 dark:text-stone-300 hover:bg-slate-200/70 dark:hover:bg-stone-800 cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="button"
              onClick={executeLoadOfficialPresetSchedule}
              className="px-4 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-black transition shadow-sm cursor-pointer"
            >
              نعم، تحميل البرنامج النموذجي ✓
            </button>
          </div>
        </div>
      )}

      {/* TOP HEADER: TITLE & CONTROLS */}
      <div className="bg-white dark:bg-stone-900 rounded-3xl p-6 sm:p-7 border border-slate-200/80 dark:border-stone-800 shadow-sm space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="w-10 h-10 rounded-2xl bg-teal-600/15 border border-teal-500/30 flex items-center justify-center text-teal-600 dark:text-teal-400">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-xl sm:text-2xl font-black text-slate-800 dark:text-white">
                    الجدول الدراسي المنظم والدقيق للبكالوريا 🇩🇿
                  </h2>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border flex items-center gap-1 ${
                    isCloudSynced
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800'
                      : 'bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 border-teal-300 dark:border-teal-800'
                  }`}>
                    <Cloud className="w-3 h-3" />
                    <span>{isCloudSynced ? 'مزامنة سحابية نشطة ☁️' : 'حفظ سحابي ومحلي 💾'}</span>
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-stone-400 mt-0.5">
                  <span>تنظيم محكم بالساعات والفترات</span>
                  <span>•</span>
                  <span>منبه بداية الحصص الذكي</span>
                  <span>•</span>
                  <span>تصوير واستيراد استعمال الزمن المدرسي</span>
                </div>
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap items-center gap-2">
            {/* 1. Camera / Timetable Upload Button */}
            <button
              onClick={() => setIsTimetableModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-gradient-to-r from-teal-600 to-indigo-600 hover:from-teal-700 hover:to-indigo-700 text-white text-xs font-black transition shadow-md shadow-teal-600/20 cursor-pointer active:scale-95"
              title="تصوير أو رفع صورة استعمال الزمن المدرسي لصناعة جدول مخصص"
            >
              <Camera className="w-4 h-4 text-amber-300" />
              <span>📷 تصوير / رفع استعمال الزمن المدرسي</span>
            </button>

            {/* 2. Load Official Algerian Preset */}
            <button
              onClick={handleLoadOfficialPresetSchedule}
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/50 dark:hover:bg-teal-900/60 text-teal-800 dark:text-teal-200 border border-teal-300 dark:border-teal-800 text-xs font-bold transition cursor-pointer"
              title="تحميل جدول بكالوريا جاهز ومدروس بيداغوجياً"
            >
              <Sparkles className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              <span>تحميل جدول أسبوعي نموذجي 🇩🇿</span>
            </button>

            {/* 3. 5-Second Test Alarm Button */}
            <button
              onClick={testCountdown !== null ? undefined : handleStartTestCountdown}
              disabled={testCountdown !== null}
              className={`flex items-center gap-1.5 px-3 py-2.5 rounded-2xl border text-xs font-bold transition cursor-pointer ${
                testCountdown !== null
                  ? 'bg-amber-500 text-white border-amber-600 animate-pulse font-black'
                  : 'bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/50 dark:hover:bg-amber-900/60 text-amber-800 dark:text-amber-200 border-amber-300 dark:border-amber-800'
              }`}
              title="تجربة صوت منبه بداية الحصة بعد 5 ثوانٍ"
            >
              <BellRing className={`w-4 h-4 ${testCountdown !== null ? 'animate-bounce text-white' : 'text-amber-600 dark:text-amber-400'}`} />
              <span>
                {testCountdown !== null ? `جرس المنبه يرن بعد ${testCountdown}... ⏱️` : 'جرّب رنين المنبه (5ث) 🔔'}
              </span>
            </button>

            {/* 4. Master Alarm Switch */}
            <button
              onClick={handleToggleMasterAlarms}
              className={`flex items-center gap-1.5 px-3 py-2.5 rounded-2xl border text-xs font-bold transition cursor-pointer ${
                masterAlarmsEnabled
                  ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-300 dark:border-teal-800 text-teal-800 dark:text-teal-200'
                  : 'bg-slate-100 dark:bg-stone-800 border-slate-300 dark:border-stone-700 text-slate-500'
              }`}
              title={masterAlarmsEnabled ? 'منبهات الحصص مفعلة' : 'المنبهات معطلة'}
            >
              {masterAlarmsEnabled ? (
                <>
                  <Bell className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  <span>المنبه نشط 🔔</span>
                </>
              ) : (
                <>
                  <BellOff className="w-4 h-4 text-slate-400" />
                  <span>المنبه مكتوم 🔕</span>
                </>
              )}
            </button>

            {/* 5. Save Button */}
            <button
              onClick={() => persistSlots(slots, true)}
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-slate-900 hover:bg-black dark:bg-stone-800 dark:hover:bg-stone-700 text-white text-xs font-bold transition shadow-sm cursor-pointer border border-slate-700"
              title="حفظ وتثبيت الجدول محلياً وسحابياً"
            >
              <Save className="w-4 h-4 text-emerald-400" />
              <span>حفظ وتثبيت الجدول 💾</span>
            </button>

            {/* 6. Scroll Down to Table */}
            <button
              onClick={() => {
                const el = document.getElementById('schedule-table-view');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
              className="flex items-center gap-1 px-3 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-slate-700 dark:text-stone-300 text-xs font-bold transition cursor-pointer"
              title="الانتقال المباشر للجدول بالأسفل"
            >
              <ArrowDown className="w-4 h-4 text-slate-500" />
              <span>انزل للجدول ⬇️</span>
            </button>

            {/* 7. Add Session */}
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة حصة</span>
            </button>

            {/* 8. Export Schedule */}
            <button
              onClick={() => setIsExportModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/50 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-xs font-bold transition cursor-pointer shadow-xs active:scale-95"
              title="تصدير وتنسيق الجدول (كلاسيكي، ملون، بسيط) مع الملاحظات"
            >
              <Download className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>تصدير الجدول 📥</span>
            </button>

            {/* Print */}
            <button
              onClick={handlePrint}
              className="p-2.5 rounded-2xl border border-slate-200 dark:border-stone-800 bg-white dark:bg-stone-800 text-slate-600 dark:text-stone-300 hover:bg-slate-50 dark:hover:bg-stone-700 transition"
              title="طباعة الجدول"
            >
              <Printer className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* PROGRESS & STATS BANNER */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100 dark:border-stone-800">
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-stone-800/60 border border-slate-200/80 dark:border-stone-800 flex items-center justify-between">
            <div>
              <span className="text-[11px] text-slate-400 font-bold block">مجموع الحصص الأسبوعية:</span>
              <span className="text-base font-black text-slate-800 dark:text-white">
                {totalSlotsCount} حصة دراسية
              </span>
            </div>
            <div className="w-8 h-8 rounded-xl bg-teal-500/15 text-teal-600 dark:text-teal-400 flex items-center justify-center font-black text-xs">
              📚
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-stone-800/60 border border-slate-200/80 dark:border-stone-800 flex items-center justify-between">
            <div>
              <span className="text-[11px] text-slate-400 font-bold block">الحصص المنجزة:</span>
              <span className="text-base font-black text-emerald-600 dark:text-emerald-400">
                {completedSlotsCount} من {totalSlotsCount} مكتملة
              </span>
            </div>
            <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-600 flex items-center justify-center font-black text-xs">
              ✅
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-stone-800/60 border border-slate-200/80 dark:border-stone-800 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-bold">
              <span className="text-slate-400">نسبة الإنجاز الأسبوعية:</span>
              <span className="text-teal-600 dark:text-teal-400 font-black">{completionPercentage}%</span>
            </div>
            <div className="w-full bg-slate-200 dark:bg-stone-700 h-2 rounded-full overflow-hidden">
              <div
                className="bg-gradient-to-r from-teal-500 to-emerald-500 h-full transition-all duration-300 rounded-full"
                style={{ width: `${completionPercentage}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* ZERO SLOTS EMPTY-STATE QUICK START BANNER */}
      {slots.length === 0 && (
        <div className="p-6 rounded-3xl bg-gradient-to-r from-teal-500/10 via-emerald-500/10 to-indigo-500/10 dark:from-teal-950/40 dark:via-emerald-950/30 dark:to-indigo-950/40 border-2 border-dashed border-teal-500/40 text-center space-y-4 animate-in fade-in">
          <div className="w-16 h-16 rounded-3xl bg-teal-600 text-white flex items-center justify-center mx-auto shadow-xl shadow-teal-600/30">
            <Calendar className="w-8 h-8 animate-bounce" />
          </div>
          <div className="max-w-xl mx-auto space-y-1">
            <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
              ابدأ الآن بملء جدولك الدراسي للبكالوريا 🇩🇿
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-stone-300">
              جدولك فارغ حالياً! يمكنك تحميل برنامج نموذجي معتمد بنقرة واحدة، أو تصوير استعمال الزمن المدرسي الورقي، أو إضافة الحصص يدوياً.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              onClick={handleLoadOfficialPresetSchedule}
              className="px-5 py-3 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-black text-xs sm:text-sm shadow-lg shadow-teal-600/25 transition cursor-pointer flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>تحميل جدول أسبوعي نموذجي معتمد 🇩🇿</span>
            </button>
            <button
              onClick={() => setIsTimetableModalOpen(true)}
              className="px-5 py-3 rounded-2xl bg-gradient-to-r from-indigo-600 to-teal-600 text-white font-black text-xs sm:text-sm shadow-lg shadow-indigo-600/25 transition cursor-pointer flex items-center gap-2"
            >
              <Camera className="w-4 h-4 text-amber-300" />
              <span>📷 تصوير / رفع استعمال الزمن المدرسي</span>
            </button>
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="px-4 py-3 rounded-2xl bg-slate-900 hover:bg-black dark:bg-stone-800 text-white font-bold text-xs sm:text-sm transition cursor-pointer flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة حصة يدوياً</span>
            </button>
          </div>
        </div>
      )}

      {/* VIEW SELECTOR: INTERACTIVE GRID/TABLE VS DAILY VS WEEKLY MATRIX */}
      <div className="bg-white dark:bg-stone-900 rounded-3xl p-3.5 sm:p-4 border border-slate-200/80 dark:border-stone-800 shadow-sm flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-stone-800/80 rounded-2xl w-full md:w-auto">
          <button
            type="button"
            onClick={() => setViewMode('grid_table')}
            className={`flex-1 md:flex-initial px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-2 ${
              viewMode === 'grid_table'
                ? 'bg-teal-600 text-white shadow-md shadow-teal-600/25'
                : 'text-slate-600 dark:text-stone-300 hover:text-slate-900'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>جدول الحصص التفاعلي 📅 (<bdi>Table / Grid</bdi>)</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('daily')}
            className={`flex-1 md:flex-initial px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-2 ${
              viewMode === 'daily'
                ? 'bg-teal-600 text-white shadow-md shadow-teal-600/25'
                : 'text-slate-600 dark:text-stone-300 hover:text-slate-900'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>البرنامج اليومي ☀️</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('weekly_matrix')}
            className={`flex-1 md:flex-initial px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-2 ${
              viewMode === 'weekly_matrix'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25'
                : 'text-slate-600 dark:text-stone-300 hover:text-slate-900'
            }`}
          >
            <Filter className="w-4 h-4" />
            <span>الشبكة الأسبوعية 📊</span>
          </button>
        </div>

        {/* Primary Manual Save Button directly accessible */}
        <div className="flex items-center gap-2 w-full md:w-auto justify-end">
          <button
            type="button"
            onClick={() => persistSlots(slots, true)}
            className="w-full md:w-auto px-5 py-2.5 rounded-2xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white text-xs font-black transition shadow-lg shadow-teal-600/20 active:scale-95 cursor-pointer flex items-center justify-center gap-2"
            title="حفظ كافة التعديلات على جدولك الآن"
          >
            <Save className="w-4 h-4 text-amber-300 animate-pulse" />
            <span>حفظ التعديلات يدوياً 💾</span>
          </button>

          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="px-3.5 py-2.5 rounded-2xl bg-slate-900 hover:bg-black dark:bg-stone-800 text-white text-xs font-bold transition cursor-pointer flex items-center gap-1.5 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">إضافة حصة</span>
          </button>
        </div>
      </div>

      {/* 1. INTERACTIVE GRID / TABLE VIEW (Requested: جدول أو Table تفاعلي) */}
      {viewMode === 'grid_table' && (
        <div id="schedule-table-view" className="bg-white dark:bg-stone-900 rounded-3xl p-4 sm:p-6 border border-slate-200/80 dark:border-stone-800 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-stone-800">
            <div>
              <h3 className="font-black text-base sm:text-lg text-slate-800 dark:text-white flex items-center gap-2">
                <span>🗓️</span>
                <span>جدول المذاكرة الأسبوعي التفاعلي (<bdi>Table Grid</bdi>) للبكالوريا</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                انقر على أي حصة لتعديلها، أو علّمها كمكتملة (✅)، أو فعّل منبهها الصوتي (🔔) مباشرة داخل الجدول.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="px-3 py-1 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 text-xs font-extrabold border border-teal-200 dark:border-teal-800">
                {completedSlotsCount} من {totalSlotsCount} حصة مكتملة ({completionPercentage}%)
              </span>
            </div>
          </div>

          {/* Interactive Responsive Table */}
          <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-stone-800 scrollbar-thin">
            <table className="w-full border-collapse text-right text-xs min-w-[950px]">
              <thead>
                <tr className="bg-slate-100/90 dark:bg-stone-850 border-b border-slate-200 dark:border-stone-700">
                  <th className="p-3.5 font-black text-slate-700 dark:text-stone-300 w-44 sticky right-0 z-10 bg-slate-100 dark:bg-stone-850 shadow-xs">
                    الفترة والتوقيت ⏰
                  </th>
                  {DAYS_OF_WEEK.map((day) => {
                    const daySlotsCount = slots.filter((s) => s.day === day).length;
                    const dayDoneCount = slots.filter((s) => s.day === day && s.isCompleted).length;
                    return (
                      <th
                        key={day}
                        className="p-3.5 font-black text-slate-800 dark:text-white text-center border-r border-slate-200 dark:border-stone-700"
                      >
                        <div className="text-sm font-black">{day}</div>
                        <div className="text-[10px] font-bold text-slate-400 dark:text-stone-400 mt-0.5">
                          {dayDoneCount}/{daySlotsCount} حصة
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-stone-800">
                {STANDARD_PERIODS.map((period) => (
                  <tr
                    key={period.id}
                    className="hover:bg-slate-50/60 dark:hover:bg-stone-850/40 transition-colors"
                  >
                    {/* Period Header Column */}
                    <td className="p-3.5 sticky right-0 z-10 bg-white dark:bg-stone-900 border-r border-slate-200 dark:border-stone-800 align-top shadow-xs">
                      <div className="font-black text-xs text-slate-900 dark:text-white">
                        {period.label}
                      </div>
                      <div className="font-mono text-[11px] font-bold text-teal-600 dark:text-teal-400 mt-1">
                        {period.timeRange}
                      </div>
                      <div className="mt-1 text-[10px] px-2 py-0.5 rounded-md bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 font-bold inline-block border border-teal-200/60 dark:border-teal-800/60">
                        {period.badge}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-1.5 leading-tight hidden lg:block">
                        {period.recommendedCategory}
                      </div>
                    </td>

                    {/* Day Cells */}
                    {DAYS_OF_WEEK.map((day) => {
                      // Filter slots for this day and this period
                      const cellSlots = slots.filter((s) => {
                        if (s.day !== day) return false;
                        const startHMatch = s.time.match(/(\d{1,2}):\d{2}/);
                        const startH = startHMatch ? parseInt(startHMatch[1], 10) : 0;
                        if (period.id === 'fajr') return startH >= 5 && startH < 8;
                        if (period.id === 'morning_core') return startH >= 8 && startH < 13;
                        if (period.id === 'afternoon') return startH >= 13 && startH < 17;
                        if (period.id === 'late_afternoon') return startH >= 17 && startH < 20;
                        if (period.id === 'night_focus') return startH >= 20 || startH < 5;
                        return false;
                      });

                      return (
                        <td
                          key={day}
                          className="p-2 border-r border-slate-200/70 dark:border-stone-800 align-top h-28"
                        >
                          <div className="space-y-2 h-full flex flex-col justify-between">
                            {cellSlots.length > 0 ? (
                              <div className="space-y-1.5">
                                {cellSlots.map((slot) => {
                                  const isAlarmOn = slot.alarmEnabled !== false && masterAlarmsEnabled;
                                  return (
                                    <div
                                      key={slot.id}
                                      className={`p-2.5 rounded-xl border text-[11px] transition-all relative group ${
                                        slot.isCompleted
                                          ? 'bg-slate-50 dark:bg-stone-800/30 border-slate-200 dark:border-stone-800 opacity-60'
                                          : 'bg-white dark:bg-stone-800 border-slate-200 dark:border-stone-700 hover:border-teal-400 shadow-xs'
                                      }`}
                                    >
                                      {/* Subject badge + time */}
                                      <div className="flex items-center justify-between gap-1">
                                        <div className="flex items-center gap-1.5 min-w-0">
                                          <span className={`w-2 h-2 rounded-full ${slot.color || 'bg-teal-500'} shrink-0`} />
                                          <span className="font-black text-xs text-slate-900 dark:text-white break-words leading-tight line-clamp-2">
                                            {slot.subject}
                                          </span>
                                        </div>
                                        <span className="font-mono text-[9px] font-bold text-slate-400 shrink-0">
                                          {formatTimeDisplay(slot.time)}
                                        </span>
                                      </div>

                                      {/* Topic title */}
                                      <div
                                        className={`mt-1 font-medium leading-snug line-clamp-2 ${
                                          slot.isCompleted
                                            ? 'line-through text-slate-400'
                                            : 'text-slate-700 dark:text-stone-300'
                                        }`}
                                      >
                                        {slot.topic}
                                      </div>

                                      {/* Interactive Cell Action Dock */}
                                      <div className="mt-2 pt-1.5 border-t border-slate-100 dark:border-stone-700/80 flex items-center justify-between gap-1">
                                        {/* Toggle Complete */}
                                        <button
                                          type="button"
                                          onClick={() => handleToggleComplete(slot.id)}
                                          className={`px-1.5 py-0.5 rounded-md font-bold text-[10px] transition cursor-pointer flex items-center gap-1 ${
                                            slot.isCompleted
                                              ? 'bg-emerald-500 text-white'
                                              : 'bg-slate-100 dark:bg-stone-700 text-slate-600 dark:text-stone-300 hover:bg-emerald-100 hover:text-emerald-700'
                                          }`}
                                          title={slot.isCompleted ? 'إلغاء الإتمام' : 'تعليم كمكتمل ✅'}
                                        >
                                          <Check className="w-3 h-3" />
                                          <span>{slot.isCompleted ? 'منجز' : 'إنجاز'}</span>
                                        </button>

                                        {/* Local Browser Alarm Toggle */}
                                        <button
                                          type="button"
                                          onClick={() => handleToggleSlotAlarm(slot.id)}
                                          className={`p-1 rounded-md text-[10px] transition cursor-pointer ${
                                            isAlarmOn
                                              ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/80 dark:text-amber-300'
                                              : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-stone-700'
                                          }`}
                                          title={isAlarmOn ? 'المنبه المحلي مفعل لهذه الحصة 🔔' : 'تفعيل المنبه 🔕'}
                                        >
                                          {isAlarmOn ? (
                                            <Bell className="w-3 h-3 fill-current text-amber-600" />
                                          ) : (
                                            <BellOff className="w-3 h-3" />
                                          )}
                                        </button>

                                        {/* Focus Pomodoro */}
                                        {onStartFocusForSlot && (
                                          <button
                                            type="button"
                                            onClick={() => onStartFocusForSlot(slot)}
                                            className="p-1 rounded-md text-teal-600 hover:bg-teal-50 dark:hover:bg-teal-950/50 transition cursor-pointer"
                                            title="بدء مؤقت التركيز"
                                          >
                                            <Timer className="w-3 h-3" />
                                          </button>
                                        )}

                                        {/* Edit */}
                                        <button
                                          type="button"
                                          onClick={() => handleOpenEditSlot(slot)}
                                          className="p-1 rounded-md text-slate-400 hover:text-teal-600 hover:bg-teal-50 dark:hover:bg-stone-700 transition cursor-pointer"
                                          title="تعديل الحصة ✏️"
                                        >
                                          <Edit3 className="w-3 h-3" />
                                        </button>

                                        {/* Delete */}
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteSlot(slot.id)}
                                          className="p-1 rounded-md text-slate-300 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
                                          title="حذف"
                                        >
                                          <Trash2 className="w-3 h-3" />
                                        </button>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            ) : null}

                            {/* Quick Add Button inside Empty Cell */}
                            <button
                              type="button"
                              onClick={() => {
                                setNewDay(day);
                                setNewTime(period.timeRange);
                                setIsAddModalOpen(true);
                              }}
                              className="w-full py-1.5 px-1 rounded-xl border border-dashed border-slate-200 dark:border-stone-800 hover:border-teal-400 text-slate-400 hover:text-teal-600 dark:hover:text-teal-300 text-[10px] font-bold transition flex items-center justify-center gap-1 cursor-pointer hover:bg-teal-50/50 dark:hover:bg-stone-800/40"
                              title={`إضافة حصة في يوم ${day}`}
                            >
                              <Plus className="w-3 h-3" />
                              <span>حصة جديدة</span>
                            </button>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Under Table: Prominent Manual Save Bar */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-900 via-teal-950 to-slate-900 text-white flex flex-col sm:flex-row items-center justify-between gap-3 shadow-lg border border-teal-500/30">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-teal-500/20 text-teal-300 flex items-center justify-center font-black">
                💾
              </div>
              <div className="text-right">
                <span className="font-black text-xs sm:text-sm text-white block">
                  هل قمت بتعديل أو تنظيم حصصك؟
                </span>
                <span className="text-[11px] text-teal-200">
                  اضغط على زر الحفظ اليدوي لتثبيت جدولك محلياً في ذاكرة المتصفح للوصول إليه في أي وقت دون اتصال!
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={() => persistSlots(slots, true)}
                className="px-5 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-black text-xs flex items-center gap-1.5 transition shadow-md active:scale-95 cursor-pointer"
              >
                <Save className="w-4 h-4 text-slate-950" />
                <span>حفظ التعديلات يدوياً 💾</span>
              </button>

              <button
                type="button"
                onClick={handleLoadOfficialPresetSchedule}
                className="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs transition border border-white/15 cursor-pointer"
              >
                تحميل الجدول الوزاري 🇩🇿
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Days Tabs (only displayed when in daily mode) */}
      {viewMode === 'daily' && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {DAYS_OF_WEEK.map((day) => {
            const isSelected = activeDay === day;
            const count = slots.filter((s) => s.day === day).length;
            const completedCount = slots.filter((s) => s.day === day && s.isCompleted).length;

            return (
              <button
                key={day}
                onClick={() => setActiveDay(day)}
                className={`min-w-[105px] p-3 rounded-2xl text-center transition-all border cursor-pointer ${
                  isSelected
                    ? 'bg-teal-600 text-white border-teal-600 shadow-md shadow-teal-500/20 font-bold'
                    : 'bg-white dark:bg-stone-900 text-slate-700 dark:text-stone-300 border-slate-200 dark:border-stone-800 hover:bg-slate-50 dark:hover:bg-stone-800'
                }`}
              >
                <div className="text-xs sm:text-sm font-extrabold">{day}</div>
                <div
                  className={`text-[10px] mt-0.5 ${
                    isSelected ? 'text-teal-100' : 'text-slate-400 dark:text-stone-500'
                  }`}
                >
                  {completedCount}/{count} حصص
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* DAILY DETAILED SESSIONS LIST (when viewMode === 'daily') */}
      {viewMode === 'daily' && (
        <div className="bg-white dark:bg-stone-900 rounded-3xl p-6 sm:p-7 border border-slate-200/80 dark:border-stone-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-stone-800">
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-teal-600 dark:text-teal-400" />
              <h3 className="font-black text-base sm:text-lg text-slate-800 dark:text-white">
                برنامج يوم {activeDay} بالتفصيل
              </h3>
            </div>
            <span className="text-xs font-bold text-slate-400">
              {daySlots.filter((s) => s.isCompleted).length} من {daySlots.length} مكتمل
            </span>
          </div>

          {daySlots.length > 0 ? (
            <div className="space-y-3">
              {daySlots.map((slot) => {
                const isAlarmActive = slot.alarmEnabled !== false && masterAlarmsEnabled;

                return (
                  <div
                    key={slot.id}
                    className={`p-4 sm:p-5 rounded-2xl border transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                      slot.isCompleted
                        ? 'bg-slate-50 dark:bg-stone-800/30 border-slate-200 dark:border-stone-800 opacity-65'
                        : 'bg-white dark:bg-stone-800/80 border-slate-200 dark:border-stone-700 hover:border-teal-400 shadow-xs'
                    }`}
                  >
                    <div className="flex items-start sm:items-center gap-3.5 flex-1 min-w-0">
                      {/* Status Checkbox */}
                      <button
                        onClick={() => handleToggleComplete(slot.id)}
                        className={`w-7 h-7 rounded-full border-2 flex items-center justify-center transition shrink-0 mt-0.5 sm:mt-0 cursor-pointer ${
                          slot.isCompleted
                            ? 'bg-emerald-500 border-emerald-500 text-white'
                            : 'border-slate-300 dark:border-stone-600 hover:border-teal-500 hover:scale-105'
                        }`}
                        title={slot.isCompleted ? 'إلغاء الإتمام' : 'تعليم كمكتمل'}
                      >
                        {slot.isCompleted && <CheckCircle2 className="w-5 h-5 text-white" />}
                      </button>

                      {/* Time Badge with Alarm indicator */}
                      <div className="flex flex-col items-start gap-1 shrink-0">
                        <div className="px-3 py-1 rounded-xl bg-slate-100 dark:bg-stone-800 text-slate-800 dark:text-stone-200 text-xs font-mono font-bold flex items-center gap-1.5 border border-slate-200/60 dark:border-stone-700">
                          <Clock className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                          <span>{formatTimeDisplay(slot.time)}</span>
                        </div>
                        {slot.sessionType && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-teal-500/10 text-teal-700 dark:text-teal-300">
                            {slot.sessionType === 'exercise'
                              ? '✍️ تمارين وتطبيقات'
                              : slot.sessionType === 'memorization'
                              ? '📖 حفظ واسترجاع'
                              : slot.sessionType === 'exam'
                              ? '⏱️ اختبار تجريبي'
                              : '🧠 مراجعة وتلخيص'}
                          </span>
                        )}
                      </div>

                      {/* Subject, Topic & Notes */}
                      <div className="flex-1 min-w-0 pr-1">
                        <div className="flex items-center gap-2">
                          <span className={`w-2.5 h-2.5 rounded-full ${slot.color || 'bg-teal-500'} shrink-0`} />
                          <h4 className="text-sm sm:text-base font-black text-slate-800 dark:text-white break-words leading-snug">
                            {slot.subject}
                          </h4>
                        </div>
                        <p
                          className={`text-xs sm:text-sm mt-0.5 font-medium leading-snug ${
                            slot.isCompleted
                              ? 'line-through text-slate-400 dark:text-stone-500'
                              : 'text-slate-600 dark:text-stone-300'
                          }`}
                        >
                          {slot.topic}
                        </p>
                        {slot.notes && (
                          <p className="text-[11px] text-slate-400 mt-1 italic">
                            ملاحظة: {slot.notes}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Actions Dock */}
                    <div className="flex items-center justify-end gap-2 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100 dark:border-stone-700">
                      {/* Alarm Toggle */}
                      <button
                        onClick={() => handleToggleSlotAlarm(slot.id)}
                        className={`p-2 rounded-xl border text-xs font-bold transition flex items-center gap-1 cursor-pointer ${
                          isAlarmActive
                            ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300'
                            : 'bg-slate-50 dark:bg-stone-800 border-slate-200 dark:border-stone-700 text-slate-400'
                        }`}
                        title={isAlarmActive ? 'منبه بداية هذه الحصة مفعل' : 'تفعيل منبه بداية هذه الحصة'}
                      >
                        {isAlarmActive ? (
                          <>
                            <Bell className="w-3.5 h-3.5 text-amber-600 fill-current" />
                            <span className="text-[10px] hidden sm:inline">المنبه رنان</span>
                          </>
                        ) : (
                          <>
                            <BellOff className="w-3.5 h-3.5" />
                            <span className="text-[10px] hidden sm:inline">صامت</span>
                          </>
                        )}
                      </button>

                      {/* Start Focus Timer */}
                      {onStartFocusForSlot && (
                        <button
                          onClick={() => onStartFocusForSlot(slot)}
                          className="px-2.5 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/60 dark:hover:bg-teal-900 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                          title="بدء مؤقت التركيز لهذه الحصة"
                        >
                          <Timer className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                          <span className="hidden sm:inline">مؤقت</span>
                        </button>
                      )}

                      {/* Edit */}
                      <button
                        onClick={() => handleOpenEditSlot(slot)}
                        className="px-2.5 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-stone-800 dark:hover:bg-stone-700 text-slate-700 dark:text-stone-300 border border-slate-200 dark:border-stone-700 text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                        title="تعديل تفاصيل الحصة ✏️"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                        <span className="hidden sm:inline">تعديل</span>
                      </button>

                      {/* Delete */}
                      <button
                        onClick={() => handleDeleteSlot(slot.id)}
                        className="p-2 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
                        title="حذف هذه الحصة"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-14 flex flex-col items-center justify-center text-center text-slate-400 dark:text-stone-500 space-y-3">
              <Calendar className="w-12 h-12 stroke-[1.2] text-slate-300 dark:text-stone-700" />
              <p className="text-xs sm:text-sm font-bold">
                لا توجد حصص مبرمجة ليوم {activeDay} حتى الآن.
              </p>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setIsAddModalOpen(true)}
                  className="px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 transition cursor-pointer"
                >
                  + إضافة حصة جديدة
                </button>
                <button
                  onClick={handleLoadOfficialPresetSchedule}
                  className="px-4 py-2 rounded-xl border border-teal-500/40 text-teal-600 dark:text-teal-400 text-xs font-bold hover:bg-teal-50 dark:hover:bg-stone-800 transition cursor-pointer"
                >
                  تحميل الجدول النموذجي 🇩🇿
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* WEEKLY MATRIX VIEW (All 7 days grid) */}
      {viewMode === 'weekly_matrix' && (
        <div className="bg-white dark:bg-stone-900 rounded-3xl p-6 border border-slate-200/80 dark:border-stone-800 shadow-sm space-y-4 overflow-x-auto">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-stone-800">
            <h3 className="font-black text-base text-slate-800 dark:text-white flex items-center gap-2">
              <span>📊</span>
              <span>الشبكة الأسبوعية الشاملة لجميع أيام الأسبوع</span>
            </h3>
            <span className="text-xs text-slate-400 font-bold">
              عرض كامل بلمحة واحدة
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-7 gap-3 min-w-[700px]">
            {DAYS_OF_WEEK.map((d) => {
              const currentSlots = slots.filter((s) => s.day === d);
              return (
                <div
                  key={d}
                  className="p-3 rounded-2xl bg-slate-50 dark:bg-stone-850 border border-slate-200/70 dark:border-stone-800 space-y-2.5 flex flex-col"
                >
                  <div className="pb-2 border-b border-slate-200 dark:border-stone-700 flex items-center justify-between">
                    <span className="font-black text-xs text-slate-800 dark:text-white">{d}</span>
                    <span className="text-[10px] text-slate-400 font-bold">
                      {currentSlots.length} حصص
                    </span>
                  </div>

                  <div className="space-y-2 flex-1">
                    {currentSlots.map((cs) => (
                      <div
                        key={cs.id}
                        className={`p-2 rounded-xl border text-[11px] transition ${
                          cs.isCompleted
                            ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-300 text-slate-400 line-through'
                            : 'bg-white dark:bg-stone-800 border-slate-200 dark:border-stone-700 text-slate-700 dark:text-stone-200'
                        }`}
                      >
                        <div className="font-mono text-[9px] font-black text-slate-400">
                          {formatTimeDisplay(cs.time)}
                        </div>
                        <div className="font-black text-xs text-slate-800 dark:text-white break-words mt-0.5">
                          {cs.subject}
                        </div>
                        <div className="break-words text-[10px] text-slate-500 dark:text-stone-400">
                          {cs.topic}
                        </div>
                      </div>
                    ))}

                    {currentSlots.length === 0 && (
                      <div className="py-6 text-center text-[10px] text-slate-400">
                        راحة / بدون حصص
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* COMPREHENSIVE BAC TIPS & WARNINGS PANEL (قسم النصائح والتحذيرات الذهبية) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Golden BAC Study Tips (النصائح الذهبية) */}
        <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-teal-950/40 via-black/40 to-stone-900 border-2 border-teal-500/40 shadow-xl space-y-3.5 backdrop-blur-md">
          <div className="flex items-center gap-2.5 border-b border-teal-500/30 pb-3">
            <div className="w-8 h-8 rounded-xl bg-teal-500/20 text-teal-300 flex items-center justify-center text-sm font-black border border-teal-500/40">
              💡
            </div>
            <div>
              <h4 className="font-black text-sm sm:text-base text-white">
                النصائح الذهبية في تنظيم الوقت والمذاكرة للبكالوريا
              </h4>
              <span className="text-[11px] text-teal-300 font-bold block">
                مستخلصة من تجارب المتفوقين الأوائل وسلالم التنقيط
              </span>
            </div>
          </div>

          <div className="space-y-2.5 text-xs text-slate-200 leading-relaxed font-medium">
            <div className="p-3 rounded-xl bg-teal-950/30 border border-teal-800/40 flex items-start gap-2">
              <span className="text-teal-400 font-black shrink-0">1.</span>
              <span>
                <strong>بركة البكور:</strong> ساعات الفجر الأولى (من 06:00 إلى 08:00) مخصصة حصراً لمواد الحفظ (العلوم الإسلامية، التاريخ والجغرافيا، الفلسفة) حيث يكون هرمون الكورتيزول والاستيعاب في ذروته.
              </span>
            </div>

            <div className="p-3 rounded-xl bg-teal-950/30 border border-teal-800/40 flex items-start gap-2">
              <span className="text-teal-400 font-black shrink-0">2.</span>
              <span>
                <strong>قاعدة 50/10 في التركيز:</strong> خصص 50 دقيقة تركيز تام مغلق على تمرين محدد، تعقبها 10 دقائق استراحة حركية (شرب ماء وتنفس) لتثبيت المعلومات في الذاكرة طويلة المدى.
              </span>
            </div>

            <div className="p-3 rounded-xl bg-teal-950/30 border border-teal-800/40 flex items-start gap-2">
              <span className="text-teal-400 font-black shrink-0">3.</span>
              <span>
                <strong>التنويع اليومي الذكي:</strong> لا تجعل يومك مقتصراً على الرياضيات فقط؛ زاوج بين مادة حل علمية ومادة لغات أو حفظ لتجنب التشبع الذهني والإرهاق.
              </span>
            </div>

            <div className="p-3 rounded-xl bg-teal-950/30 border border-teal-800/40 flex items-start gap-2">
              <span className="text-teal-400 font-black shrink-0">4.</span>
              <span>
                <strong>أولوية البكالوريات الرسمية:</strong> حل مواضيع البكالوريا الرسمية السابقة (2015 - 2024) أهم بكثير من حل تمارين تعجيزية خارجية لا تماشي نمط الاختبار الوزاري.
              </span>
            </div>

            <div className="p-3 rounded-xl bg-teal-950/30 border border-teal-800/40 flex items-start gap-2">
              <span className="text-teal-400 font-black shrink-0">5.</span>
              <span>
                <strong>المواد الثانوية هي سر الامتياز:</strong> مواد المعامل 2 و 3 (اللغات، الشريعة) هي التي تفصل بين معدل 14 ومعدل 17 في البكالوريا؛ لا تهملها إطلاقاً!
              </span>
            </div>
          </div>
        </div>

        {/* Strict Warnings & Common Traps (التحذيرات الصارمة) */}
        <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-rose-950/40 via-black/40 to-stone-900 border-2 border-rose-500/40 shadow-xl space-y-3.5 backdrop-blur-md">
          <div className="flex items-center gap-2.5 border-b border-rose-500/30 pb-3">
            <div className="w-8 h-8 rounded-xl bg-rose-500/20 text-rose-300 flex items-center justify-center text-sm font-black border border-rose-500/40">
              ⚠️
            </div>
            <div>
              <h4 className="font-black text-sm sm:text-base text-white">
                تحذيرات صارمة من أخطاء شائعة وقاتلة في البكالوريا
              </h4>
              <span className="text-[11px] text-rose-300 font-bold block">
                تجنب هذه الفخاخ لتحافظ على نقاطك وجهدك
              </span>
            </div>
          </div>

          <div className="space-y-2.5 text-xs text-slate-200 leading-relaxed font-medium">
            <div className="p-3 rounded-xl bg-rose-950/30 border border-rose-800/40 flex items-start gap-2">
              <span className="text-rose-400 font-black shrink-0">⚠️ 1.</span>
              <span>
                <strong>فخ القراءة الصامتة للحلول:</strong> قراءة حل التمرين بالعين فقط دون كتابته في ورقة بيضاء وحساب الأرقام بالآلة الحاسبة يمنح وهماً كاذباً بالفهم ويؤدي للارتباك في الامتحان!
              </span>
            </div>

            <div className="p-3 rounded-xl bg-rose-950/30 border border-rose-800/40 flex items-start gap-2">
              <span className="text-rose-400 font-black shrink-0">⚠️ 2.</span>
              <span>
                <strong>فخ تأجيل مواد الحفظ (التسويف):</strong> القول بأنك ستحفظ الفلسفة والاجتماعيات في شهر ماي هو أكبر مسببات القلق والانهيار النفسي؛ ابدأ الحفظ التراكمي الآن.
              </span>
            </div>

            <div className="p-3 rounded-xl bg-rose-950/30 border border-rose-800/40 flex items-start gap-2">
              <span className="text-rose-400 font-black shrink-0">⚠️ 3.</span>
              <span>
                <strong>فخ إهمال الوحدات والتعليلات:</strong> في تصحيح الفيزياء والكيمياء، نسيان كتابة وحدة النتيجة (s, mol, m/s, J) أو عدم تعليل النتيجة يكلفك خصم 0.25 إلى 0.50 نقطة عن كل سؤال!
              </span>
            </div>

            <div className="p-3 rounded-xl bg-rose-950/30 border border-rose-800/40 flex items-start gap-2">
              <span className="text-rose-400 font-black shrink-0">⚠️ 4.</span>
              <span>
                <strong>فخ التشتت بعشرات المراجع:</strong> الاعتماد على 10 ملخصات مختلفة يربك الدماغ؛ اختر مرجعاً واحداً معتمداً وركز على استيعابه بدقة 100%.
              </span>
            </div>

            <div className="p-3 rounded-xl bg-rose-950/30 border border-rose-800/40 flex items-start gap-2">
              <span className="text-rose-400 font-black shrink-0">⚠️ 5.</span>
              <span>
                <strong>فخ السهر المفرط قبل الامتحانات:</strong> المذاكرة ليلة الامتحان تؤدي إلى استنزاف هرمونات التركيز والنسيان المفاجئ في القاعة؛ نم 7 ساعات كاملة دائماً.
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Duplicate alarm modal removed; unified modal rendered below */}

      {/* ADD CUSTOM SLOT MODAL */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md animate-fade-in">
          <div className="relative w-full max-w-lg rounded-3xl bg-white dark:bg-stone-900 border border-slate-200 dark:border-stone-800 shadow-2xl p-6 space-y-4">
            <button
              onClick={() => setIsAddModalOpen(false)}
              className="absolute top-4 left-4 p-2 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-stone-800"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-teal-600 dark:text-teal-400">
              <Plus className="w-5 h-5" />
              <h3 className="font-black text-base text-slate-800 dark:text-white">
                إضافة حصة دراسية جديدة في جدولك
              </h3>
            </div>

            <form onSubmit={handleAddSlot} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                    اليوم
                  </label>
                  <select
                    value={newDay}
                    onChange={(e) => setNewDay(e.target.value as any)}
                    className="w-full text-xs font-bold rounded-2xl border border-slate-200 dark:border-stone-800 bg-slate-50 dark:bg-stone-800 p-2.5 text-slate-800 dark:text-stone-100"
                  >
                    {DAYS_OF_WEEK.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                    التوقيت بالساعات
                  </label>
                  <input
                    type="text"
                    value={newTime}
                    onChange={(e) => setNewTime(e.target.value)}
                    placeholder="من 08:30 إلى 10:30"
                    className="w-full text-xs font-bold rounded-2xl border border-slate-200 dark:border-stone-800 bg-slate-50 dark:bg-stone-800 p-2.5 text-slate-800 dark:text-stone-100 font-mono"
                    required
                  />
                </div>
              </div>

              {/* Standard Periods Quick Selector */}
              <div>
                <label className="block text-[11px] font-bold text-slate-500 dark:text-stone-400 mb-1">
                  اختر توقيتاً قياسياً بنقرة واحدة:
                </label>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {STANDARD_PERIODS.map((sp) => (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() => setNewTime(sp.timeRange)}
                      className="px-2 py-1 rounded-lg text-[10px] font-bold border border-slate-200 dark:border-stone-700 bg-slate-100 dark:bg-stone-800 hover:border-teal-500 text-slate-700 dark:text-stone-300 transition"
                    >
                      {sp.badge} ({sp.timeRange})
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                    المادة
                  </label>
                  <select
                    value={newSubject}
                    onChange={(e) => setNewSubject(e.target.value)}
                    className="w-full text-xs font-bold rounded-2xl border border-slate-200 dark:border-stone-800 bg-slate-50 dark:bg-stone-800 p-2.5 text-slate-800 dark:text-stone-100"
                  >
                    <option value="الرياضيات">الرياضيات</option>
                    <option value="العلوم الفيزيائية">العلوم الفيزيائية</option>
                    <option value="علوم الطبيعة والحياة">علوم الطبيعة والحياة</option>
                    <option value="الفلسفة">الفلسفة</option>
                    <option value="اللغة العربية">اللغة العربية</option>
                    <option value="التاريخ والجغرافيا">التاريخ والجغرافيا</option>
                    <option value="العلوم الإسلامية">العلوم الإسلامية</option>
                    <option value="اللغة الفرنسية">اللغة الفرنسية</option>
                    <option value="اللغة الإنجليزية">اللغة الإنجليزية</option>
                    <option value="المحاسبة والتسيير">المحاسبة والتسيير</option>
                    <option value="القانون">القانون</option>
                    <option value="الاقتصاد والمناجمنت">الاقتصاد والمناجمنت</option>
                    <option value="الهندسة">الهندسة التكنولوجية</option>
                    <option value="امتحان تجريبي">امتحان تجريبي شامل</option>
                    <option value="استراحة وترفيه">استراحة وترفيه</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                    نوع الجلسة
                  </label>
                  <select
                    value={newSessionType}
                    onChange={(e) => setNewSessionType(e.target.value as any)}
                    className="w-full text-xs font-bold rounded-2xl border border-slate-200 dark:border-stone-800 bg-slate-50 dark:bg-stone-800 p-2.5 text-slate-800 dark:text-stone-100"
                  >
                    <option value="exercise">✍️ تمارين وتطبيقات</option>
                    <option value="memorization">📖 حفظ وتثبيت</option>
                    <option value="revision">🧠 مراجعة وتلخيص</option>
                    <option value="exam">⏱️ امتحان تجريبي مؤقت</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                  الموضوع أو الهدف المحدد من الحصة
                </label>
                <input
                  type="text"
                  value={newTopic}
                  onChange={(e) => setNewTopic(e.target.value)}
                  placeholder="مثال: حل 3 تمارين في المتابعة الزمنية وناقلية المحاليل"
                  className="w-full text-xs font-medium rounded-2xl border border-slate-200 dark:border-stone-800 bg-slate-50 dark:bg-stone-800 p-2.5 text-slate-800 dark:text-stone-100 outline-none focus:ring-2 focus:ring-teal-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                  ملاحظات أو روابط إضافية (اختياري)
                </label>
                <input
                  type="text"
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  placeholder="مثال: التركيز على الخطوات وسرعة الحساب دون آلة حاسبة مسبقة"
                  className="w-full text-xs font-medium rounded-2xl border border-slate-200 dark:border-stone-800 bg-slate-50 dark:bg-stone-800 p-2.5 text-slate-800 dark:text-stone-100"
                />
              </div>

              {/* Alarm switch checkbox */}
              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30">
                <input
                  type="checkbox"
                  id="alarmCheckbox"
                  checked={newAlarmEnabled}
                  onChange={(e) => setNewAlarmEnabled(e.target.checked)}
                  className="w-4 h-4 text-teal-600 rounded cursor-pointer"
                />
                <label htmlFor="alarmCheckbox" className="text-xs font-bold text-amber-900 dark:text-amber-200 cursor-pointer">
                  🔔 تفعيل رنين منبه بداية هذه الحصة تلقائياً عند حلول موعدها
                </label>
              </div>

              {/* Color picker */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                  لون التمييز
                </label>
                <div className="flex items-center gap-2">
                  {colorOptions.map((c) => (
                    <button
                      key={c.class}
                      type="button"
                      onClick={() => setNewColor(c.class)}
                      className={`w-6 h-6 rounded-full ${c.class} transition ${
                        newColor === c.class ? 'ring-2 ring-offset-2 ring-teal-500 scale-110' : ''
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-stone-800"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-black shadow-sm"
                >
                  حفظ وتثبيت الحصة 💾
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT CUSTOM SLOT MODAL */}
      {editingSlot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md animate-fade-in">
          <div className="relative w-full max-w-lg rounded-3xl bg-white dark:bg-stone-900 border border-slate-200 dark:border-stone-800 shadow-2xl p-6 space-y-4">
            <button
              onClick={() => setEditingSlot(null)}
              className="absolute top-4 left-4 p-2 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-stone-800"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-teal-600 dark:text-teal-400">
              <Edit3 className="w-5 h-5" />
              <h3 className="font-black text-base text-slate-800 dark:text-white">
                تعديل الحصة الدراسية في جدولك ✏️
              </h3>
            </div>

            <form onSubmit={handleSaveEditedSlot} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                    اليوم
                  </label>
                  <select
                    value={editingSlot.day}
                    onChange={(e) => setEditingSlot({ ...editingSlot, day: e.target.value as any })}
                    className="w-full text-xs font-bold rounded-2xl border border-slate-200 dark:border-stone-800 bg-slate-50 dark:bg-stone-800 p-2.5 text-slate-800 dark:text-stone-100"
                  >
                    {DAYS_OF_WEEK.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                    التوقيت بالساعات
                  </label>
                  <input
                    type="text"
                    value={editingSlot.time}
                    onChange={(e) => setEditingSlot({ ...editingSlot, time: e.target.value })}
                    className="w-full text-xs font-bold rounded-2xl border border-slate-200 dark:border-stone-800 bg-slate-50 dark:bg-stone-800 p-2.5 text-slate-800 dark:text-stone-100 font-mono"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                    المادة
                  </label>
                  <select
                    value={editingSlot.subject}
                    onChange={(e) => setEditingSlot({ ...editingSlot, subject: e.target.value })}
                    className="w-full text-xs font-bold rounded-2xl border border-slate-200 dark:border-stone-800 bg-slate-50 dark:bg-stone-800 p-2.5 text-slate-800 dark:text-stone-100"
                  >
                    <option value="الرياضيات">الرياضيات</option>
                    <option value="العلوم الفيزيائية">العلوم الفيزيائية</option>
                    <option value="علوم الطبيعة والحياة">علوم الطبيعة والحياة</option>
                    <option value="الفلسفة">الفلسفة</option>
                    <option value="اللغة العربية">اللغة العربية</option>
                    <option value="التاريخ والجغرافيا">التاريخ والجغرافيا</option>
                    <option value="العلوم الإسلامية">العلوم الإسلامية</option>
                    <option value="اللغة الفرنسية">اللغة الفرنسية</option>
                    <option value="اللغة الإنجليزية">اللغة الإنجليزية</option>
                    <option value="المحاسبة والتسيير">المحاسبة والتسيير</option>
                    <option value="القانون">القانون</option>
                    <option value="الاقتصاد والمناجمنت">الاقتصاد والمناجمنت</option>
                    <option value="الهندسة">الهندسة التكنولوجية</option>
                    <option value="امتحان تجريبي">امتحان تجريبي شامل</option>
                    <option value="استراحة وترفيه">استراحة وترفيه</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                    نوع الجلسة
                  </label>
                  <select
                    value={editingSlot.sessionType || 'exercise'}
                    onChange={(e) => setEditingSlot({ ...editingSlot, sessionType: e.target.value as any })}
                    className="w-full text-xs font-bold rounded-2xl border border-slate-200 dark:border-stone-800 bg-slate-50 dark:bg-stone-800 p-2.5 text-slate-800 dark:text-stone-100"
                  >
                    <option value="exercise">✍️ حل تمارين وتطبيقات</option>
                    <option value="memorization">📖 حفظ ومصطلحات</option>
                    <option value="revision">🧠 مراجعة وتلخيص</option>
                    <option value="exam">⏱️ اختبار تجريبي موقوت</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                  عنوان الدرس أو الهدف المحدد
                </label>
                <input
                  type="text"
                  value={editingSlot.topic}
                  onChange={(e) => setEditingSlot({ ...editingSlot, topic: e.target.value })}
                  className="w-full text-xs font-medium rounded-2xl border border-slate-200 dark:border-stone-800 bg-slate-50 dark:bg-stone-800 p-2.5 text-slate-800 dark:text-stone-100 outline-none focus:ring-2 focus:ring-teal-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                  الملاحظات والتوجيهات (تظهر عند التصدير)
                </label>
                <input
                  type="text"
                  value={editingSlot.notes || ''}
                  onChange={(e) => setEditingSlot({ ...editingSlot, notes: e.target.value })}
                  placeholder="ملاحظات الحصة..."
                  className="w-full text-xs font-medium rounded-2xl border border-slate-200 dark:border-stone-800 bg-slate-50 dark:bg-stone-800 p-2.5 text-slate-800 dark:text-stone-100"
                />
              </div>

              {/* Alarm switch checkbox */}
              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30">
                <input
                  type="checkbox"
                  id="editAlarmCheckbox"
                  checked={editingSlot.alarmEnabled !== false}
                  onChange={(e) => setEditingSlot({ ...editingSlot, alarmEnabled: e.target.checked })}
                  className="w-4 h-4 text-teal-600 rounded cursor-pointer"
                />
                <label htmlFor="editAlarmCheckbox" className="text-xs font-bold text-amber-900 dark:text-amber-200 cursor-pointer">
                  🔔 رنين منبه بداية هذه الحصة
                </label>
              </div>

              <div className="pt-2 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    handleDeleteSlot(editingSlot.id);
                    setEditingSlot(null);
                  }}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>حذف الحصة</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingSlot(null)}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-stone-800 cursor-pointer"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-black shadow-md cursor-pointer"
                  >
                    حفظ التعديل وتثبيت الجدول 💾
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EXPORT SCHEDULE MODAL WITH DESIGN FORMAT SELECTOR (CLASSIC, COLORFUL, MINIMAL) */}
      {isExportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md animate-fade-in">
          <div className="relative w-full max-w-3xl max-h-[92vh] rounded-3xl bg-white dark:bg-stone-900 border border-slate-200 dark:border-stone-800 shadow-2xl p-6 sm:p-7 flex flex-col overflow-hidden">
            <button
              onClick={() => setIsExportModalOpen(false)}
              className="absolute top-5 left-5 p-2 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-stone-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 mb-1">
              <Download className="w-5 h-5" />
              <h3 className="font-black text-lg text-slate-900 dark:text-white">
                تصدير وتنسيق الجدول الدراسي 📥 (<bdi>PNG</bdi> / <bdi>PDF</bdi> / طباعة)
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-stone-400 mb-4">
              اختر أسلوب التصميم المناسب لك واضبط خيارات تضمين الملاحظات قبل توليد الملف أو طباعته بدقة فائقة.
            </p>

            <div className="flex-1 overflow-y-auto pr-1 space-y-5 scrollbar-thin">
              {/* Style Selector Grid */}
              <div>
                <label className="block text-xs font-black text-slate-800 dark:text-white mb-2">
                  1. اختر تنسيق التصميم:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Option 1: Classic */}
                  <button
                    type="button"
                    onClick={() => setExportStyle('classic')}
                    className={`p-3.5 rounded-2xl border text-right transition cursor-pointer ${
                      exportStyle === 'classic'
                        ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/60 ring-2 ring-indigo-500/30'
                        : 'border-slate-200 dark:border-stone-800 hover:bg-slate-50 dark:hover:bg-stone-800'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-black text-xs text-slate-900 dark:text-white">🏛️ كلاسيكي (<bdi>Classic</bdi>)</span>
                      {exportStyle === 'classic' && <Check className="w-4 h-4 text-indigo-600" />}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-stone-400 leading-snug">
                      تنسيق أكاديمي رصين بشبكة خطوط واضحة، مناسب للطباعة الورقية الرسمية ومطابق لتداول الثانويات.
                    </p>
                  </button>

                  {/* Option 2: Colorful */}
                  <button
                    type="button"
                    onClick={() => setExportStyle('colorful')}
                    className={`p-3.5 rounded-2xl border text-right transition cursor-pointer ${
                      exportStyle === 'colorful'
                        ? 'border-teal-600 bg-teal-50/70 dark:bg-teal-950/60 ring-2 ring-teal-500/30'
                        : 'border-slate-200 dark:border-stone-800 hover:bg-slate-50 dark:hover:bg-stone-800'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-black text-xs text-slate-900 dark:text-white">🎨 ملون وحيوي (<bdi>Vibrant</bdi>)</span>
                      {exportStyle === 'colorful' && <Check className="w-4 h-4 text-teal-600" />}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-stone-400 leading-snug">
                      ألوان جذابة وشارات مميزة لكل مادة مع تمييز الفترات، ممتاز لشاشات الهاتف وخلفية المذاكرة.
                    </p>
                  </button>

                  {/* Option 3: Minimal */}
                  <button
                    type="button"
                    onClick={() => setExportStyle('minimal')}
                    className={`p-3.5 rounded-2xl border text-right transition cursor-pointer ${
                      exportStyle === 'minimal'
                        ? 'border-slate-800 dark:border-slate-200 bg-slate-100 dark:bg-stone-800 ring-2 ring-slate-400/30'
                        : 'border-slate-200 dark:border-stone-800 hover:bg-slate-50 dark:hover:bg-stone-800'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-black text-xs text-slate-900 dark:text-white">📄 بسيط (<bdi>Minimalist</bdi>)</span>
                      {exportStyle === 'minimal' && <Check className="w-4 h-4 text-slate-900 dark:text-white" />}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-stone-400 leading-snug">
                      تصميم ناصع أحادي اللون وموفر للحبر، بدون تشتيت، يركز على أسماء المواد والمواعيد الصافية.
                    </p>
                  </button>
                </div>
              </div>

              {/* Include Notes Switch */}
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 dark:bg-stone-800/80 border border-slate-200 dark:border-stone-700">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  <div>
                    <span className="font-black text-xs text-slate-900 dark:text-white block">
                      تضمين الملاحظات الشخصية في الجدول المصدّر
                    </span>
                    <span className="text-[11px] text-slate-400">
                      إظهار التنبيهات المكتوبة كـ "التركيز على القوانين" بجانب كل حصة داخل الملف المصدّر
                    </span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={includeNotesInExport}
                  onChange={(e) => setIncludeNotesInExport(e.target.checked)}
                  className="w-5 h-5 text-teal-600 rounded cursor-pointer"
                />
              </div>

              {/* Interactive Preview of the Exported Document */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-black text-slate-800 dark:text-white">
                  <span>معاينة الجدول بالتنسيق المختار ({exportStyle === 'classic' ? 'كلاسيكي' : exportStyle === 'colorful' ? 'ملون' : 'بسيط'}):</span>
                  <span className="text-slate-400 font-normal">مجموع: {slots.length} حصة دراسية</span>
                </div>

                <div
                  className={`p-4 rounded-2xl border transition-all ${
                    exportStyle === 'classic'
                      ? 'bg-amber-50/40 dark:bg-stone-850 border-amber-900/30 text-stone-900 dark:text-stone-100 font-serif'
                      : exportStyle === 'colorful'
                      ? 'bg-gradient-to-br from-teal-50/50 via-white to-indigo-50/40 dark:from-stone-900 dark:via-stone-900 dark:to-stone-850 border-teal-500/40 shadow-sm'
                      : 'bg-white dark:bg-stone-900 border-slate-300 dark:border-stone-700 text-slate-800 dark:text-slate-200'
                  }`}
                >
                  <div className="text-center pb-3 border-b border-current/10 mb-3">
                    <h4 className="text-sm font-black">
                      البرنامج الدراسي الأسبوعي • بكالوريا 2027 🇩🇿
                    </h4>
                    <p className="text-[10px] opacity-75 mt-0.5">
                      التنسيق: {exportStyle === 'classic' ? 'كلاسيكي أكاديمي' : exportStyle === 'colorful' ? 'ملون تفاعلي' : 'بسيط وموفر للحبر'} • متاح للطباعة والحفظ الدائم
                    </p>
                  </div>

                  <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                    {DAYS_OF_WEEK.map((day) => {
                      const dayItems = slots.filter((s) => s.day === day);
                      if (dayItems.length === 0) return null;

                      return (
                        <div key={day} className="text-xs">
                          <span className="font-black text-[11px] block text-teal-700 dark:text-teal-300 border-b border-current/10 pb-0.5 mb-1">
                            {day}:
                          </span>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pl-2">
                            {dayItems.map((item) => (
                              <div
                                key={item.id}
                                className={`p-2 rounded-xl text-[11px] flex flex-col justify-between ${
                                  exportStyle === 'colorful'
                                    ? `${item.color ? 'bg-teal-500/10 border border-teal-500/20' : 'bg-slate-100'}`
                                    : exportStyle === 'classic'
                                    ? 'border border-amber-900/20 bg-amber-50/20'
                                    : 'border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-850'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-1 font-bold">
                                  <span>{item.subject}</span>
                                  <span className="font-mono text-[9px] opacity-70">{formatTimeDisplay(item.time)}</span>
                                </div>
                                <div className="text-[10px] opacity-90 break-words">{item.topic}</div>
                                {includeNotesInExport && item.notes && (
                                  <div className="text-[9px] text-teal-600 dark:text-teal-400 mt-0.5 break-words">
                                    📝 {item.notes}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-4 border-t border-slate-100 dark:border-stone-800 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setIsExportModalOpen(false)}
                className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-stone-800 cursor-pointer"
              >
                إغلاق
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    persistSlots(slots, true);
                    window.print();
                  }}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-teal-600 hover:from-indigo-700 hover:to-teal-700 text-white font-black text-xs flex items-center gap-2 shadow-lg shadow-indigo-600/25 active:scale-95 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>طباعة وتصدير PDF الآن 🖨️</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* ACTIVE SESSION ALARM RING MODAL */}
      {activeTriggeredSlot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
          <div className="relative w-full max-w-lg rounded-3xl bg-white dark:bg-stone-900 border-2 border-amber-500 shadow-2xl p-6 sm:p-7 flex flex-col items-center text-center space-y-4 animate-scale-up">
            <button
              onClick={() => setActiveTriggeredSlot(null)}
              className="absolute top-4 left-4 p-2 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-stone-800"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-16 h-16 rounded-3xl bg-amber-500 text-white flex items-center justify-center shadow-lg shadow-amber-500/30 animate-bounce">
              <BellRing className="w-8 h-8" />
            </div>

            <div className="space-y-1">
              <span className="px-3 py-1 rounded-full text-[11px] font-black bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-200 border border-amber-300 dark:border-amber-700 inline-block">
                🔔 حان موعد بدء الحصة الدراسية الآن!
              </span>
              <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-1">
                {activeTriggeredSlot.subject}
              </h3>
              <p className="text-sm font-bold text-teal-600 dark:text-teal-400">
                الهدف: {activeTriggeredSlot.topic}
              </p>
              <p className="text-xs text-slate-400 font-mono mt-0.5">
                ⏰ التوقيت المجدول: {formatTimeDisplay(activeTriggeredSlot.time)} ({activeTriggeredSlot.day})
              </p>
              {activeTriggeredSlot.notes && (
                <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-stone-800 text-xs text-slate-600 dark:text-stone-300 mt-2 text-right">
                  📝 ملاحظة: {activeTriggeredSlot.notes}
                </div>
              )}
            </div>

            <div className="w-full pt-3 flex flex-col sm:flex-row items-center gap-2.5">
              {onStartFocusForSlot ? (
                <button
                  type="button"
                  onClick={() => {
                    const slot = activeTriggeredSlot;
                    setActiveTriggeredSlot(null);
                    onStartFocusForSlot(slot);
                  }}
                  className="w-full sm:flex-1 py-3 px-4 rounded-2xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white font-black text-xs sm:text-sm shadow-lg shadow-teal-600/25 transition cursor-pointer flex items-center justify-center gap-2"
                >
                  <Play className="w-4 h-4" />
                  <span>بدء المذاكرة (بومودورو) 🚀</span>
                </button>
              ) : null}

              <button
                type="button"
                onClick={() => {
                  soundEngine.playSuccessPing();
                  handleToggleComplete(activeTriggeredSlot.id);
                  setActiveTriggeredSlot(null);
                }}
                className="w-full sm:flex-1 py-3 px-4 rounded-2xl bg-slate-900 hover:bg-black dark:bg-stone-800 text-white font-bold text-xs sm:text-sm transition cursor-pointer flex items-center justify-center gap-2"
              >
                <Check className="w-4 h-4 text-emerald-400" />
                <span>إتمام الحصة وإغلاق ✅</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TIMETABLE PHOTO / CAMERA OCR MODAL ("استعمال الزمن المدرسي") */}
      {isTimetableModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
          <div className="relative w-full max-w-2xl max-h-[90vh] rounded-3xl bg-white dark:bg-stone-900 border border-slate-200 dark:border-stone-800 shadow-2xl p-6 sm:p-7 flex flex-col overflow-hidden">
            <button
              onClick={() => {
                setIsTimetableModalOpen(false);
                setTimetableImage(null);
                setGeneratedScheduleText(null);
                setTimetableError(null);
              }}
              className="absolute top-5 left-5 p-2 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-stone-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2.5 text-teal-600 dark:text-teal-400 mb-1">
              <Camera className="w-6 h-6" />
              <h3 className="font-black text-lg sm:text-xl text-slate-900 dark:text-white">
                تصوير أو رفع استعمال الزمن المدرسي للثانوية 🇩🇿
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-stone-400 mb-4 leading-relaxed">
              صور جدول حصصك الأسبوعي في الثانوية أو ارفعه، وسيقوم الرفيق الذكي بتحليل أوقات الفراغ وخروجك من الثانوية، ثم يصنع لك برنامج مراجعة منزلي متكامل يملأ فراغك بذكاء.
            </p>

            <div className="flex-1 overflow-y-auto space-y-4 pr-1 scrollbar-thin">
              {/* Hidden file & camera inputs */}
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={handleImageFileChange}
              />
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleImageFileChange}
              />

              {/* Photo Input Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="p-4 rounded-2xl border-2 border-dashed border-teal-500/50 hover:border-teal-500 bg-teal-50/50 dark:bg-teal-950/20 text-teal-800 dark:text-teal-200 flex items-center justify-center gap-2.5 font-black text-xs sm:text-sm transition cursor-pointer hover:scale-[1.01]"
                >
                  <Camera className="w-5 h-5 text-teal-600 dark:text-teal-400" />
                  <span>📷 التقاط صورة بالكاميرا الآن</span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="p-4 rounded-2xl border-2 border-dashed border-indigo-500/50 hover:border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/20 text-indigo-800 dark:text-indigo-200 flex items-center justify-center gap-2.5 font-black text-xs sm:text-sm transition cursor-pointer hover:scale-[1.01]"
                >
                  <Upload className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                  <span>📁 اختيار صورة من المعرض / الملفات</span>
                </button>
              </div>

              {/* Image Preview if selected */}
              {timetableImage && (
                <div className="p-3 rounded-2xl bg-slate-100 dark:bg-stone-800 border border-slate-200 dark:border-stone-700 relative flex items-center gap-3">
                  <img
                    src={timetableImage}
                    alt="استعمال الزمن المدرسي"
                    className="w-20 h-20 object-cover rounded-xl border border-slate-300 dark:border-stone-600"
                  />
                  <div className="flex-1 min-w-0">
                    <span className="text-xs font-black text-slate-800 dark:text-white block">
                      ✅ تم تحميل صورة استعمال الزمن بنجاح
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-stone-400 block mt-0.5">
                      جاهز لتحليل حصص الثانوية واستخراج أوقات الفراغ.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTimetableImage(null)}
                    className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-bold"
                  >
                    إزالة
                  </button>
                </div>
              )}

              {/* Optional Text Input for school hours */}
              <div>
                <label className="block text-xs font-black text-slate-800 dark:text-white mb-1.5">
                  أو اكتب ساعات دوامك وأيام فراغك يدوياً:
                </label>
                <textarea
                  value={timetableNotes}
                  onChange={(e) => setTimetableNotes(e.target.value)}
                  placeholder="مثلاً: أدرس الأحد والإثنين والخميس من 08:00 إلى 12:00 ومن 14:00 إلى 17:00، ويوم الثلاثاء مساء حر، والأربعاء من 08:00 إلى 14:00..."
                  rows={3}
                  className="w-full text-xs font-medium rounded-2xl border border-slate-200 dark:border-stone-800 bg-slate-50 dark:bg-stone-800 p-3 text-slate-800 dark:text-stone-100 outline-none focus:ring-2 focus:ring-teal-500 leading-relaxed"
                />
              </div>

              {/* Error Alert */}
              {timetableError && (
                <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{timetableError}</span>
                </div>
              )}

              {/* AI Analysis Result */}
              {generatedScheduleText && (
                <div className="p-4 rounded-2xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-300 dark:border-teal-800 space-y-3">
                  <div className="flex items-center gap-2 text-teal-800 dark:text-teal-300 text-xs font-black">
                    <FileCheck className="w-4 h-4" />
                    <span>تم تحليل استعمال الزمن وإنشاء خطة المراجعة المنزلية بنجاح 🎯</span>
                  </div>
                  <div className="text-xs text-slate-700 dark:text-stone-300 whitespace-pre-wrap leading-relaxed max-h-48 overflow-y-auto pr-1">
                    {generatedScheduleText}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Actions */}
            <div className="pt-4 border-t border-slate-100 dark:border-stone-800 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setIsTimetableModalOpen(false)}
                className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-stone-800 cursor-pointer"
              >
                إلغاء
              </button>

              <div className="flex items-center gap-2">
                {!generatedScheduleText ? (
                  <button
                    type="button"
                    onClick={handleAnalyzeTimetable}
                    disabled={isProcessingTimetable}
                    className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-black text-xs flex items-center gap-2 shadow-md shadow-teal-600/25 active:scale-95 cursor-pointer disabled:opacity-50"
                  >
                    {isProcessingTimetable ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>جارٍ تحليل الجدول بالذكاء الاصطناعي...</span>
                      </>
                    ) : (
                      <>
                        <Brain className="w-4 h-4" />
                        <span>تحليل واستخراج جدول المراجعة 🧠</span>
                      </>
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleApplyAnalyzedSchedule}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white font-black text-xs flex items-center gap-2 shadow-lg shadow-teal-600/30 active:scale-95 cursor-pointer"
                  >
                    <Check className="w-4 h-4 text-amber-300" />
                    <span>تثبيت وتطبيق هذا الجدول في كراسي فوراً 🚀</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
