import React, { useState, useEffect } from 'react';
import {
  GraduationCap,
  FileSpreadsheet,
  Calendar as CalendarIcon,
  CheckSquare,
  FileText,
  ExternalLink,
  Plus,
  RefreshCw,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  Info,
  X,
  FolderOpen,
  LogIn,
  LogOut,
  Clock,
  BookOpen,
  Bookmark,
  Database,
  Copy,
  Check,
  Search,
  Filter,
} from 'lucide-react';
import {
  initAuth,
  signInWithGoogleWorkspace,
  logoutGoogle,
  getCachedAccessToken,
} from '../lib/firebase';
import {
  fetchClassroomCourses,
  fetchClassroomWork,
  fetchClassroomAnnouncements,
  createStudyGoogleSheet,
  fetchGoogleCalendarEvents,
  createGoogleCalendarEvent,
  fetchGoogleTasks,
  createGoogleTask,
  completeGoogleTask,
  searchGoogleDriveStudyFiles,
  ClassroomCourse,
  ClassroomWork,
  ClassroomAnnouncement,
  GoogleCalendarEvent,
  GoogleTask,
  openGoogleKeepWithNote,
  saveNoteToCloudSQL,
  fetchNotesFromCloudSQL,
  syncUserToCloudSQL,
} from '../services/googleWorkspace';
import { StreamType, AcademicYearType, TechEngineeringBranch } from '../types';
import { soundEngine } from '../utils/audio';
import { authFetch, AUTH_ERROR_MESSAGE } from '../utils/authFetch';

interface GoogleWorkspaceHubProps {
  currentStream: StreamType;
  currentAcademicYear: AcademicYearType;
  techBranch?: TechEngineeringBranch;
}

export const GoogleWorkspaceHub: React.FC<GoogleWorkspaceHubProps> = ({
  currentStream,
  currentAcademicYear,
  techBranch = 'methods',
}) => {
  const [user, setUser] = useState<any>(null);
  const [token, setToken] = useState<string | null>(getCachedAccessToken());
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'classroom' | 'sheets' | 'calendar' | 'tasks' | 'keep' | 'picker' | 'cloudsql'>('classroom');

  // Classroom State
  const [courses, setCourses] = useState<ClassroomCourse[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<ClassroomCourse | null>(null);
  const [courseWork, setCourseWork] = useState<ClassroomWork[]>([]);
  const [announcements, setAnnouncements] = useState<ClassroomAnnouncement[]>([]);
  const [isLoadingClassroom, setIsLoadingClassroom] = useState(false);

  // Sheets State
  const [exportedSheets, setExportedSheets] = useState<{ title: string; url: string; date: string }[]>(() => {
    try {
      const saved = localStorage.getItem('taleb_exported_sheets');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [isExportingSheet, setIsExportingSheet] = useState(false);
  const [sheetSuccessMessage, setSheetSuccessMessage] = useState('');

  // Calendar State
  const [calendarEvents, setCalendarEvents] = useState<GoogleCalendarEvent[]>([]);
  const [isLoadingCalendar, setIsLoadingCalendar] = useState(false);
  const [newEventTitle, setNewEventTitle] = useState('');
  const [newEventDate, setNewEventDate] = useState('');
  const [newEventTime, setNewEventTime] = useState('17:00');

  // Tasks State
  const [tasks, setTasks] = useState<GoogleTask[]>([]);
  const [isLoadingTasks, setIsLoadingTasks] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');

  // Drive Search / Picker State
  const [driveFiles, setDriveFiles] = useState<any[]>([]);
  const [driveSearchQuery, setDriveSearchQuery] = useState('');
  const [isLoadingDrive, setIsLoadingDrive] = useState(false);
  const [pickerFilter, setPickerFilter] = useState<'all' | 'pdf' | 'spreadsheet' | 'document'>('all');
  const [selectedPickedFile, setSelectedPickedFile] = useState<any | null>(null);

  // Google Keep State
  const [keepNotes, setKeepNotes] = useState<Array<{ id: string; title: string; content: string; subject: string; tags: string[]; createdAt: string }>>(() => {
    try {
      const saved = localStorage.getItem('taleb_keep_notes');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      {
        id: 'kn-1',
        title: 'قوانين مقاومة المواد RDM وتوازن الجمل',
        content: 'قوانين التوازن الأساسية: مجموع القوى الأفقية والعمودية ومجموع العزوم = 0. لا تنسى شرط المقومة: الإجهاد المطبق sigma <= الإجهاد المسموح به [sigma].',
        subject: 'الهندسة والتكنولوجيا',
        tags: ['هندسة_مدنية', 'مقاومة_المواد', 'ملخص'],
        createdAt: new Date().toLocaleDateString('ar-DZ'),
      },
      {
        id: 'kn-2',
        title: 'أهم نهايات وحالات عدم التعيين في الدوال',
        content: 'الحالات الأربع لعدم التعيين: 0/0 ، مالانهاية/مالانهاية ، 0 × مالانهاية ، +مالانهاية - مالانهاية. طرق الإزالة: المرافق، العامل المشترك، أو العدد المشتق.',
        subject: 'الرياضيات',
        tags: ['رياضيات', 'دوال', 'نهايات'],
        createdAt: new Date().toLocaleDateString('ar-DZ'),
      },
    ];
  });
  const [newKeepTitle, setNewKeepTitle] = useState('');
  const [newKeepContent, setNewKeepContent] = useState('');
  const [newKeepSubject, setNewKeepSubject] = useState(currentStream === 'tech_math' ? 'التكنولوجيا والهندسة' : 'الرياضيات');
  const [copiedNoteId, setCopiedNoteId] = useState<string | null>(null);
  const [keepSuccessMsg, setKeepSuccessMsg] = useState('');

  // Cloud SQL Database Status State
  const [dbStatus, setDbStatus] = useState<{ status: string; project: string; region: string; database?: string; timestamp?: string } | null>(null);
  const [isLoadingDb, setIsLoadingDb] = useState(false);

  const checkDbStatus = async () => {
    setIsLoadingDb(true);
    try {
      const res = await authFetch('/api/db/health');
      if (res.status === 401) {
        setDbStatus({ status: 'unauthorized', project: 'directed-clover-jwh4c', region: 'europe-west2' });
        console.warn(AUTH_ERROR_MESSAGE);
      } else if (res.ok) {
        const data = await res.json();
        setDbStatus(data);
      } else {
        setDbStatus({ status: 'error', project: 'directed-clover-jwh4c', region: 'europe-west2' });
      }
    } catch {
      setDbStatus({ status: 'offline', project: 'directed-clover-jwh4c', region: 'europe-west2' });
    } finally {
      setIsLoadingDb(false);
    }
  };

  // Initialize Auth & check Cloud SQL availability first (avoid noisy 503 calls in standby)
  useEffect(() => {
    checkDbStatus();
    const unsubscribe = initAuth(
      (authUser, authToken) => {
        setUser(authUser);
        if (authToken) {
          setToken(authToken);
        }
      },
      () => {
        setUser(null);
        setToken(null);
      }
    );
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (user && dbStatus?.status === 'connected') {
      syncUserToCloudSQL({
        uid: user.uid,
        email: user.email || '',
        displayName: user.displayName || 'طالب',
        academicYear: currentAcademicYear,
        stream: currentStream,
        techBranch,
      });
    }
  }, [user, dbStatus?.status, currentAcademicYear, currentStream, techBranch]);


  const handleSignIn = async () => {
    setIsLoggingIn(true);
    setAuthNotice(null);
    setAuthError(null);
    try {
      const res = await signInWithGoogleWorkspace();
      if (res) {
        setUser(res.user);
        setToken(res.accessToken);
        if (res.notice) {
          setAuthNotice(res.notice);
        }
        soundEngine.playSuccessPing();
      }
    } catch (err: any) {
      if (
        err?.code !== 'auth/popup-closed-by-user' &&
        err?.code !== 'auth/cancelled-popup-request'
      ) {
        console.warn('Google Workspace sign-in notice:', err?.message || err);
        const msg =
          typeof err?.message === 'string' && /[\u0600-\u06FF]/.test(err.message)
            ? err.message
            : 'تعذر إتمام تسجيل الدخول بحساب Google حالياً، يرجى المحاولة مرة أخرى.';
        setAuthError(msg);
        soundEngine.playNotice();
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleSignOut = async () => {
    await logoutGoogle();
    setUser(null);
    setToken(null);
    setAuthNotice(null);
    setAuthError(null);
    setCourses([]);
    setCalendarEvents([]);
    setTasks([]);
  };

  // Load Classroom Courses
  const loadClassroom = async () => {
    if (!token) return;
    setIsLoadingClassroom(true);
    try {
      const fetchedCourses = await fetchClassroomCourses(token);
      setCourses(fetchedCourses);
      if (fetchedCourses.length > 0 && !selectedCourse) {
        handleSelectCourse(fetchedCourses[0]);
      }
    } catch (err: any) {
      console.warn('Classroom fetch warning:', err);
    } finally {
      setIsLoadingClassroom(false);
    }
  };

  const handleSelectCourse = async (course: ClassroomCourse) => {
    setSelectedCourse(course);
    if (!token) return;
    try {
      const [work, ann] = await Promise.all([
        fetchClassroomWork(token, course.id),
        fetchClassroomAnnouncements(token, course.id),
      ]);
      setCourseWork(work);
      setAnnouncements(ann);
    } catch (err) {
      console.error(err);
    }
  };

  // Load Calendar
  const loadCalendar = async () => {
    if (!token) return;
    setIsLoadingCalendar(true);
    try {
      const events = await fetchGoogleCalendarEvents(token);
      setCalendarEvents(events);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingCalendar(false);
    }
  };

  // Create Calendar Event
  const handleAddCalendarEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !newEventTitle.trim() || !newEventDate) return;
    try {
      const startIso = `${newEventDate}T${newEventTime}:00`;
      const endHours = String(parseInt(newEventTime.split(':')[0]) + 1).padStart(2, '0');
      const endIso = `${newEventDate}T${endHours}:${newEventTime.split(':')[1]}:00`;

      await createGoogleCalendarEvent(token, {
        summary: newEventTitle,
        description: `جلسة دراسية ومراجعة مسجلة عبر تطبيق طالب (${currentAcademicYear === '3as_bac' ? 'بكالوريا' : 'ثانوي'})`,
        startTime: new Date(startIso).toISOString(),
        endTime: new Date(endIso).toISOString(),
      });
      soundEngine.playSuccessPing();
      setNewEventTitle('');
      loadCalendar();
    } catch (err) {
      console.error(err);
    }
  };

  // Load Tasks
  const loadTasks = async () => {
    if (!token) return;
    setIsLoadingTasks(true);
    try {
      const t = await fetchGoogleTasks(token);
      setTasks(t);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingTasks(false);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !newTaskTitle.trim()) return;
    try {
      await createGoogleTask(token, newTaskTitle);
      setNewTaskTitle('');
      soundEngine.playSuccessPing();
      loadTasks();
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleTask = async (task: GoogleTask) => {
    if (!token) return;
    const isNowDone = task.status !== 'completed';
    // Optimistic UI
    setTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, status: isNowDone ? 'completed' : 'needsAction' } : t))
    );
    try {
      await completeGoogleTask(token, task.id, isNowDone);
      if (isNowDone) soundEngine.playSuccessPing();
    } catch {
      loadTasks();
    }
  };

  // Export to Sheets
  const handleExportStudySheet = async (type: 'progress' | 'grades') => {
    if (!token) return;
    setIsExportingSheet(true);
    try {
      const levelLabel =
        currentAcademicYear === '3as_bac'
          ? 'البكالوريا BAC'
          : currentAcademicYear === '2as'
          ? 'السنة الثانية ثانوي 2AS'
          : currentAcademicYear === '1as'
          ? 'السنة الأولى ثانوي 1AS'
          : 'شهادة BEM';

      let title = '';
      let rows: string[][] = [];

      if (type === 'progress') {
        title = `مخطط مراجعة طالب - ${levelLabel} (${new Date().toLocaleDateString('ar-DZ')})`;
        rows = [
          ['مخطط متابعة الدروس والمراجعة - منصة طالب التعليمية'],
          ['المستوى الدراسي:', levelLabel, 'الشعبة:', currentStream],
          [''],
          ['الفصل', 'المادة', 'الوحدة', 'عنوان الدرس', 'المفاهيم الأساسية', 'حالة التحكم'],
          ['الفصل الأول', 'الرياضيات', 'الدوال العددية', 'النهايات وحالات عدم التعيين', 'المرافق، التحليل', 'متحكم فيه 100%'],
          ['الفصل الأول', 'الفيزياء', 'المتابعة الزمنية', 'المعايرة اللونية والناقلية', 'نقطة التكافؤ، جدول التقدم', 'متحكم فيه 100%'],
          ['الفصل الأول', 'الهندسة / التخصص', 'الوحدة الأولى', 'مبادئ التحليل والمقاومة', 'الشروط الابتدائية', 'قيد المراجعة 70%'],
          ['الفصل الثاني', 'الرياضيات', 'المتتاليات العددية', 'الحسابية والهندسية والمجاميع', 'الأساس، عبارة الحد العام', 'قيد المراجعة'],
        ];
      } else {
        title = `كشف تقدير المعدل والدرجات - ${levelLabel}`;
        rows = [
          ['محاكاة المعدل الفصلي والسنوي الرسمي - تطبيق طالب'],
          ['المستوى:', levelLabel, 'تاريخ المحاكاة:', new Date().toLocaleDateString('ar-DZ')],
          [''],
          ['المادة', 'المعامل', 'النقطة المقدرة (/20)', 'الجداء (النقطة × المعامل)', 'التقدير والتقييم'],
          ['الرياضيات', '6', '16.50', '99.00', 'جيد جداً'],
          ['العلوم الفيزيائية', '6', '15.50', '93.00', 'جيد جداً'],
          ['التكنولوجيا (الهندسة)', '7', '17.00', '119.00', 'ممتاز'],
          ['اللغة العربية', '3', '14.50', '43.50', 'جيد'],
          ['اللغات الأجنبية', '4', '15.00', '60.00', 'جيد جداً'],
          ['التاريخ والجغرافيا', '2', '16.00', '32.00', 'جيد جداً'],
          ['العلوم الإسلامية', '2', '17.50', '35.00', 'ممتاز'],
          ['الفلسفة', '2', '13.50', '27.00', 'مستحسن'],
          [''],
          ['المعدل العام التقديري المحسوب:', '16.03 / 20', 'التقدير:', 'جيد جداً (تهانينا!)'],
        ];
      }

      const res = await createStudyGoogleSheet(token, title, rows);
      const updated = [{ title, url: res.spreadsheetUrl, date: new Date().toLocaleDateString('ar-DZ') }, ...exportedSheets];
      setExportedSheets(updated);
      try {
        localStorage.setItem('taleb_exported_sheets', JSON.stringify(updated));
      } catch {}

      setSheetSuccessMessage(`تم إنشاء الجدول بنجاح في Google Drive الخاص بك!`);
      soundEngine.playSuccessPing();
      setTimeout(() => setSheetSuccessMessage(''), 8000);
    } catch (err: any) {
      console.error(err);
      soundEngine.playNotice();
    } finally {
      setIsExportingSheet(false);
    }
  };

  // Search Drive
  const handleSearchDrive = async () => {
    if (!token) return;
    setIsLoadingDrive(true);
    try {
      const files = await searchGoogleDriveStudyFiles(token, driveSearchQuery);
      setDriveFiles(files);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingDrive(false);
    }
  };

  // Trigger loading when tab changes
  useEffect(() => {
    if (token) {
      if (activeTab === 'classroom' && courses.length === 0) loadClassroom();
      if (activeTab === 'calendar' && calendarEvents.length === 0) loadCalendar();
      if (activeTab === 'tasks' && tasks.length === 0) loadTasks();
      if (activeTab === 'picker' && driveFiles.length === 0) handleSearchDrive();
    }
  }, [activeTab, token]);

  return (
    <div className="space-y-6 pb-28 md:pb-8">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-900 via-indigo-950 to-slate-900 border border-blue-500/30 p-6 sm:p-8 text-white shadow-xl">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 border border-blue-400/30 text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>مركز خدمات <bdi>Google Workspace</bdi> للطلاب 📚</span>
            </div>
            <h1 className="text-xl sm:text-3xl font-extrabold tracking-tight">
              ربط مباشر مع <bdi>Google Classroom</bdi>، <bdi>Sheets</bdi>، <bdi>Calendar</bdi> و <bdi>Tasks</bdi>
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              تصفح واجبات صفوفك الدراسية، زامن برنامج المراجعة مع تقويم <bdi>Google</bdi>، صدّر معدلاتك وجداولك إلى <bdi>Google Sheets</bdi>، وتابع مهامك اليومية بكل احترافية وبإذنك الكامل.
            </p>
          </div>

          {/* User Sign-In Action */}
          <div className="shrink-0">
            {!user ? (
              <button
                onClick={handleSignIn}
                disabled={isLoggingIn}
                className="gsi-material-button inline-flex items-center gap-3 px-5 py-3 rounded-2xl bg-white hover:bg-slate-100 text-slate-800 font-bold text-xs shadow-lg transition cursor-pointer disabled:opacity-50"
              >
                <div className="w-5 h-5 shrink-0">
                  <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" style={{ display: 'block' }}>
                    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                  </svg>
                </div>
                <span>{isLoggingIn ? 'جاري الاتصال...' : <>تسجيل الدخول بحساب <bdi>Google</bdi></>}</span>
              </button>
            ) : (
              <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-3 flex items-center gap-3">
                {user.photoURL ? (
                  <img src={user.photoURL} alt="User" className="w-10 h-10 rounded-full border border-white/30" />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center font-bold">
                    {user.email?.[0]?.toUpperCase()}
                  </div>
                )}
                <div className="text-right">
                  <p className="text-xs font-bold text-white leading-tight">{user.displayName || 'طالب متصل'}</p>
                  <p className="text-[11px] text-blue-200 break-words whitespace-normal max-w-[160px]">{user.email}</p>
                </div>
                <button
                  onClick={handleSignOut}
                  className="p-2 rounded-xl bg-white/10 hover:bg-rose-500/20 text-rose-300 transition cursor-pointer"
                  title="تسجيل الخروج"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {authNotice && (
        <div
          role="status"
          className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/80 flex items-center justify-between gap-3 text-xs font-bold text-amber-800 dark:text-amber-200"
        >
          <div className="flex items-center gap-2.5">
            <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>{authNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setAuthNotice(null)}
            className="p-1 rounded-lg hover:bg-amber-200/50 dark:hover:bg-amber-900/60 transition cursor-pointer shrink-0"
            aria-label="إغلاق التنبيه"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {authError && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/80 flex items-center justify-between gap-3 text-xs font-bold text-rose-800 dark:text-rose-200"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            <span>{authError}</span>
          </div>
          <button
            type="button"
            onClick={() => setAuthError(null)}
            className="p-1 rounded-lg hover:bg-rose-200/50 dark:hover:bg-rose-900/60 transition cursor-pointer shrink-0"
            aria-label="إغلاق الخطأ"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Workspace Tabs Navigation */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        <button
          onClick={() => setActiveTab('classroom')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition cursor-pointer shrink-0 ${
            activeTab === 'classroom'
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-white dark:bg-stone-900 text-slate-700 dark:text-stone-300 border border-slate-200 dark:border-stone-800 hover:bg-slate-50'
          }`}
        >
          <GraduationCap className="w-4 h-4 text-emerald-400" />
          <span><bdi>Google Classroom</bdi> (الصفوف)</span>
          {courses.length > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-white/20 text-[10px]">{courses.length}</span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('sheets')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition cursor-pointer shrink-0 ${
            activeTab === 'sheets'
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-white dark:bg-stone-900 text-slate-700 dark:text-stone-300 border border-slate-200 dark:border-stone-800 hover:bg-slate-50'
          }`}
        >
          <FileSpreadsheet className="w-4 h-4 text-emerald-500" />
          <span><bdi>Google Sheets</bdi> (الجداول)</span>
        </button>

        <button
          onClick={() => setActiveTab('calendar')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition cursor-pointer shrink-0 ${
            activeTab === 'calendar'
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-white dark:bg-stone-900 text-slate-700 dark:text-stone-300 border border-slate-200 dark:border-stone-800 hover:bg-slate-50'
          }`}
        >
          <CalendarIcon className="w-4 h-4 text-blue-400" />
          <span><bdi>Google Calendar</bdi> (المواعيد)</span>
        </button>

        <button
          onClick={() => setActiveTab('tasks')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition cursor-pointer shrink-0 ${
            activeTab === 'tasks'
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-white dark:bg-stone-900 text-slate-700 dark:text-stone-300 border border-slate-200 dark:border-stone-800 hover:bg-slate-50'
          }`}
        >
          <CheckSquare className="w-4 h-4 text-indigo-400" />
          <span><bdi>Google Tasks</bdi> (المهام)</span>
        </button>

        <button
          onClick={() => setActiveTab('keep')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition cursor-pointer shrink-0 ${
            activeTab === 'keep'
              ? 'bg-amber-600 text-white shadow-md'
              : 'bg-white dark:bg-stone-900 text-slate-700 dark:text-stone-300 border border-slate-200 dark:border-stone-800 hover:bg-slate-50'
          }`}
        >
          <Bookmark className="w-4 h-4 text-amber-500" />
          <span><bdi>Google Keep</bdi> (الملاحظات والبطاقات)</span>
        </button>

        <button
          onClick={() => setActiveTab('picker')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition cursor-pointer shrink-0 ${
            activeTab === 'picker'
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-white dark:bg-stone-900 text-slate-700 dark:text-stone-300 border border-slate-200 dark:border-stone-800 hover:bg-slate-50'
          }`}
        >
          <FolderOpen className="w-4 h-4 text-sky-400" />
          <span><bdi>Google Picker</bdi> (مستندات <bdi>Drive</bdi>)</span>
        </button>

        <button
          onClick={() => setActiveTab('cloudsql')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition cursor-pointer shrink-0 ${
            activeTab === 'cloudsql'
              ? 'bg-emerald-700 text-white shadow-md'
              : 'bg-white dark:bg-stone-900 text-slate-700 dark:text-stone-300 border border-slate-200 dark:border-stone-800 hover:bg-slate-50'
          }`}
        >
          <Database className="w-4 h-4 text-emerald-400" />
          <span>قاعدة بيانات <bdi>Cloud SQL</bdi> (سحابية)</span>
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
        </button>
      </div>

      {/* Content Section */}
      {!user ? (
        <div className="bg-white dark:bg-stone-900 rounded-3xl p-8 border border-slate-200 dark:border-stone-800 text-center space-y-4 max-w-xl mx-auto shadow-sm">
          <div className="w-16 h-16 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto">
            <LogIn className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base sm:text-lg font-bold text-slate-800 dark:text-white">
              قم بتسجيل الدخول للوصول إلى خدمات <bdi>Google</bdi> الخاصة بك
            </h3>
            <p className="text-xs text-slate-500 dark:text-stone-400 leading-relaxed">
              سجّل الدخول بحساب <bdi>Google</bdi> لعرض صفوف <bdi>Google Classroom</bdi> وواجباتك المدرسية، ومزامنة جداول المراجعة والمعدلات، والاطلاع على المواعيد والمهام بإذنك الكامل.
            </p>
          </div>
          <button
            onClick={handleSignIn}
            disabled={isLoggingIn}
            className="px-6 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md transition cursor-pointer inline-flex items-center gap-2"
          >
            <LogIn className="w-4 h-4" />
            <span>{isLoggingIn ? 'جاري الفتح...' : <>تسجيل الدخول الآن بحساب <bdi>Google</bdi></>}</span>
          </button>
        </div>
      ) : (
        <>
          {/* TAB 1: GOOGLE CLASSROOM */}
          {activeTab === 'classroom' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-blue-600" />
                  <span>صفوف <bdi>Google Classroom</bdi> المشترك بها</span>
                </h3>
                <button
                  onClick={loadClassroom}
                  disabled={isLoadingClassroom}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-stone-700 text-xs text-slate-600 dark:text-stone-300 hover:bg-slate-50 transition cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoadingClassroom ? 'animate-spin' : ''}`} />
                  <span>تحديث</span>
                </button>
              </div>

              {courses.length === 0 ? (
                <div className="bg-white dark:bg-stone-900 rounded-3xl p-8 border border-slate-200 dark:border-stone-800 text-center space-y-2">
                  <p className="text-sm font-bold text-slate-700 dark:text-stone-300">
                    لم نجد صفوفاً نشطة في حسابك حالياً
                  </p>
                  <p className="text-xs text-slate-400">
                    تأكد من تسجيل الدخول بنفس الحساب المسجل به في <bdi>Google Classroom</bdi>، أو انضم لصفوف مؤسستك التعليمية.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Courses List */}
                  <div className="space-y-2">
                    {courses.map((course) => (
                      <div
                        key={course.id}
                        onClick={() => handleSelectCourse(course)}
                        className={`p-4 rounded-2xl border transition cursor-pointer ${
                          selectedCourse?.id === course.id
                            ? 'bg-blue-50/80 dark:bg-blue-950/40 border-blue-400 dark:border-blue-700'
                            : 'bg-white dark:bg-stone-900 border-slate-200 dark:border-stone-800 hover:border-blue-200'
                        }`}
                      >
                        <h4 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-white leading-snug">
                          {course.name}
                        </h4>
                        {course.section && (
                          <p className="text-[11px] text-slate-500 dark:text-stone-400 mt-1">{course.section}</p>
                        )}
                        {course.alternateLink && (
                          <a
                            href={course.alternateLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 text-[10px] text-blue-600 dark:text-blue-400 font-bold mt-2 hover:underline"
                          >
                            <span>فتح الصف في <bdi>Classroom</bdi></span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Course Details (Assignments & Announcements) */}
                  <div className="md:col-span-2 space-y-4">
                    {selectedCourse ? (
                      <div className="bg-white dark:bg-stone-900 rounded-3xl p-5 border border-slate-200 dark:border-stone-800 shadow-sm space-y-4">
                        <div className="border-b border-slate-100 dark:border-stone-800 pb-3">
                          <h4 className="text-base font-extrabold text-slate-800 dark:text-white">
                            {selectedCourse.name}
                          </h4>
                          <p className="text-xs text-slate-500">
                            {selectedCourse.descriptionHeading || 'تفاصيل الواجبات والإعلانات الصادرة من الأستاذ'}
                          </p>
                        </div>

                        {/* Assignments */}
                        <div className="space-y-2">
                          <h5 className="text-xs font-bold text-slate-700 dark:text-stone-300 flex items-center gap-1.5">
                            <BookOpen className="w-3.5 h-3.5 text-blue-600" />
                            <span>الواجبات والتمارين المدرسية (<bdi>CourseWork</bdi>):</span>
                          </h5>
                          {courseWork.length === 0 ? (
                            <p className="text-xs text-slate-400 py-3 text-center bg-slate-50 dark:bg-stone-800 rounded-2xl">
                              لا توجد واجبات معلنة حالياً في هذا الصف.
                            </p>
                          ) : (
                            courseWork.map((cw) => (
                              <div
                                key={cw.id}
                                className="p-3.5 rounded-2xl bg-slate-50 dark:bg-stone-800/60 border border-slate-200 dark:border-stone-700/60 flex items-center justify-between gap-3"
                              >
                                <div className="space-y-1">
                                  <h6 className="text-xs font-bold text-slate-800 dark:text-white">{cw.title}</h6>
                                  {cw.dueDate && (
                                    <p className="text-[10px] text-amber-600 dark:text-amber-400 font-bold flex items-center gap-1">
                                      <Clock className="w-3 h-3" />
                                      <span>
                                        آخر أجل للتسليم: {cw.dueDate.day}/{cw.dueDate.month}/{cw.dueDate.year}
                                      </span>
                                    </p>
                                  )}
                                </div>
                                {cw.alternateLink && (
                                  <a
                                    href={cw.alternateLink}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="px-3 py-1.5 rounded-xl bg-blue-600 text-white text-[11px] font-bold hover:bg-blue-700 transition flex items-center gap-1"
                                  >
                                    <span>حل في Classroom</span>
                                    <ExternalLink className="w-3 h-3" />
                                  </a>
                                )}
                              </div>
                            ))
                          )}
                        </div>

                        {/* Announcements */}
                        <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-stone-800">
                          <h5 className="text-xs font-bold text-slate-700 dark:text-stone-300">
                            إعلانات وملاحظات الأستاذ:
                          </h5>
                          {announcements.length === 0 ? (
                            <p className="text-xs text-slate-400 py-2 text-center">لا توجد إعلانات جديدة.</p>
                          ) : (
                            announcements.map((ann) => (
                              <div
                                key={ann.id}
                                className="p-3 rounded-2xl bg-blue-50/40 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900 text-xs text-slate-700 dark:text-stone-300 leading-relaxed"
                              >
                                {ann.text}
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400 text-center py-8">اختر صفاً لعرض محتوياته.</p>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: GOOGLE SHEETS */}
          {activeTab === 'sheets' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-stone-900 rounded-3xl p-6 border border-slate-200 dark:border-stone-800 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-stone-800 pb-4">
                  <div>
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-800 dark:text-white flex items-center gap-2">
                      <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
                      <span>تصدير وحفظ الجداول في <bdi>Google Sheets</bdi></span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      أنشئ جداول منظمة واحترافية في <bdi>Google Drive</bdi> الخاص بك بضغطة زر واحدة لحفظ وتتبع إنجازك.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      onClick={() => handleExportStudySheet('progress')}
                      disabled={isExportingSheet}
                      className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer flex items-center gap-1.5 shadow-sm disabled:opacity-50"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{isExportingSheet ? 'جاري التصدير...' : <>تصدير خطة الفصول إلى <bdi>Sheets</bdi></>}</span>
                    </button>
                    <button
                      onClick={() => handleExportStudySheet('grades')}
                      disabled={isExportingSheet}
                      className="px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition cursor-pointer flex items-center gap-1.5 shadow-sm disabled:opacity-50"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>تصدير كشف الدرجات والمعدل</span>
                    </button>
                  </div>
                </div>

                {sheetSuccessMessage && (
                  <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>{sheetSuccessMessage}</span>
                  </div>
                )}

                {/* Exported Sheets History */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-slate-700 dark:text-stone-300">
                    جداول <bdi>Google Sheets</bdi> التي قمت بإنشائها مؤخراً:
                  </h4>
                  {exportedSheets.length === 0 ? (
                    <p className="text-xs text-slate-400 py-6 text-center bg-slate-50 dark:bg-stone-800/40 rounded-2xl">
                      لم تقم بتصدير أي جدول بعد. اضغط على أزرار التصدير بالأعلى لإنشاء جدول مخصص في <bdi>Drive</bdi>!
                    </p>
                  ) : (
                    exportedSheets.map((sheet, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-2xl border border-slate-200 dark:border-stone-800 flex items-center justify-between gap-3 bg-slate-50/50 dark:bg-stone-850"
                      >
                        <div className="flex items-center gap-2.5">
                          <FileSpreadsheet className="w-4 h-4 text-emerald-600 shrink-0" />
                          <div>
                            <p className="text-xs font-bold text-slate-800 dark:text-white">{sheet.title}</p>
                            <p className="text-[10px] text-slate-400">{sheet.date}</p>
                          </div>
                        </div>
                        <a
                          href={sheet.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1 rounded-xl bg-white dark:bg-stone-800 border border-slate-200 dark:border-stone-700 text-slate-700 dark:text-stone-300 text-xs font-bold hover:text-emerald-600 flex items-center gap-1 transition"
                        >
                          <span>فتح في <bdi>Google Sheets</bdi></span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: GOOGLE CALENDAR */}
          {activeTab === 'calendar' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-stone-900 rounded-3xl p-6 border border-slate-200 dark:border-stone-800 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-stone-800 pb-3">
                  <div>
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-800 dark:text-white flex items-center gap-2">
                      <CalendarIcon className="w-5 h-5 text-blue-600" />
                      <span>مواعيد وأحداث تقويم <bdi>Google Calendar</bdi></span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      جدولة أوقات المذاكرة والفروض والاختبارات مباشرة في تقويم هاتفك وحساب <bdi>Google</bdi> الخاص بك.
                    </p>
                  </div>
                  <button
                    onClick={loadCalendar}
                    disabled={isLoadingCalendar}
                    className="p-2 rounded-xl border border-slate-200 dark:border-stone-700 text-xs font-bold hover:bg-slate-50 transition cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isLoadingCalendar ? 'animate-spin' : ''}`} />
                  </button>
                </div>

                {/* Add Event Form */}
                <form onSubmit={handleAddCalendarEvent} className="p-4 rounded-2xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900 space-y-3">
                  <h4 className="text-xs font-bold text-blue-900 dark:text-blue-300">
                    إضافة موعد أو اختبار في تقويم <bdi>Google</bdi>:
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={newEventTitle}
                      onChange={(e) => setNewEventTitle(e.target.value)}
                      placeholder="عنوان الجلسة (مثال: مراجعة الدوال العددية)..."
                      className="text-xs rounded-xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-800 p-2.5 text-slate-800 dark:text-white outline-none sm:col-span-1"
                      required
                    />
                    <input
                      type="date"
                      value={newEventDate}
                      onChange={(e) => setNewEventDate(e.target.value)}
                      className="text-xs rounded-xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-800 p-2.5 text-slate-800 dark:text-white outline-none"
                      required
                    />
                    <div className="flex gap-2">
                      <input
                        type="time"
                        value={newEventTime}
                        onChange={(e) => setNewEventTime(e.target.value)}
                        className="w-full text-xs rounded-xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-800 p-2.5 text-slate-800 dark:text-white outline-none"
                        required
                      />
                      <button
                        type="submit"
                        className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition shrink-0 cursor-pointer"
                      >
                        إضافة
                      </button>
                    </div>
                  </div>
                </form>

                {/* Events List */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-slate-700 dark:text-stone-300">الأحداث القادمة:</h4>
                  {calendarEvents.length === 0 ? (
                    <p className="text-xs text-slate-400 py-6 text-center">لا توجد مواعيد مسجلة قادمة في التقويم.</p>
                  ) : (
                    calendarEvents.map((evt) => (
                      <div
                        key={evt.id}
                        className="p-3.5 rounded-2xl border border-slate-200 dark:border-stone-800 flex items-center justify-between gap-3 bg-white dark:bg-stone-850"
                      >
                        <div className="space-y-0.5">
                          <p className="text-xs font-bold text-slate-800 dark:text-white">{evt.summary}</p>
                          <p className="text-[11px] text-blue-600 dark:text-blue-400">
                            {evt.start.dateTime
                              ? new Date(evt.start.dateTime).toLocaleString('ar-DZ')
                              : evt.start.date}
                          </p>
                        </div>
                        {evt.htmlLink && (
                          <a
                            href={evt.htmlLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 text-slate-400 hover:text-blue-600 transition"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: GOOGLE TASKS */}
          {activeTab === 'tasks' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-stone-900 rounded-3xl p-6 border border-slate-200 dark:border-stone-800 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-stone-800 pb-3">
                  <div>
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-800 dark:text-white flex items-center gap-2">
                      <CheckSquare className="w-5 h-5 text-indigo-600" />
                      <span>قائمة مهام <bdi>Google Tasks</bdi></span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      مزامنة مباشرة مع تطبيق <bdi>Google Tasks</bdi> على هاتفك الذكي لإنجاز خطتك اليومية.
                    </p>
                  </div>
                  <button
                    onClick={loadTasks}
                    disabled={isLoadingTasks}
                    className="p-2 rounded-xl border border-slate-200 dark:border-stone-700 text-xs font-bold hover:bg-slate-50 transition cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isLoadingTasks ? 'animate-spin' : ''}`} />
                  </button>
                </div>

                {/* Add Task Form */}
                <form onSubmit={handleCreateTask} className="flex gap-2">
                  <input
                    type="text"
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    placeholder="أضف مهمة جديدة (مثال: حل 3 تمارين في المتتاليات)..."
                    className="flex-1 text-xs rounded-xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-800 p-2.5 text-slate-800 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
                    required
                  />
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition shrink-0 cursor-pointer"
                  >
                    إضافة إلى <bdi>Google Tasks</bdi>
                  </button>
                </form>

                {/* Tasks List */}
                <div className="space-y-2">
                  {tasks.length === 0 ? (
                    <p className="text-xs text-slate-400 py-6 text-center">لا توجد مهام حالياً في قائمتك.</p>
                  ) : (
                    tasks.map((task) => (
                      <div
                        key={task.id}
                        onClick={() => handleToggleTask(task)}
                        className={`p-3.5 rounded-2xl border transition cursor-pointer flex items-center justify-between gap-3 ${
                          task.status === 'completed'
                            ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-800/60'
                            : 'bg-white dark:bg-stone-850 border-slate-200 dark:border-stone-800'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-5 h-5 rounded-lg border flex items-center justify-center ${
                              task.status === 'completed'
                                ? 'bg-emerald-600 border-emerald-600 text-white'
                                : 'border-slate-300 dark:border-stone-600'
                            }`}
                          >
                            {task.status === 'completed' && <CheckSquare className="w-3.5 h-3.5" />}
                          </div>
                          <span
                            className={`text-xs font-bold ${
                              task.status === 'completed'
                                ? 'line-through text-slate-400 dark:text-stone-500'
                                : 'text-slate-800 dark:text-white'
                            }`}
                          >
                            {task.title}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: GOOGLE KEEP */}
          {activeTab === 'keep' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-stone-900 rounded-3xl p-6 border border-slate-200 dark:border-stone-800 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-stone-800 pb-3">
                  <div>
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-800 dark:text-white flex items-center gap-2">
                      <Bookmark className="w-5 h-5 text-amber-500" />
                      <span>بطاقات وملاحظات <bdi>Google Keep</bdi></span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      تدوين القوانين، الشفرات، والفخاخ الامتحانية ومزامنتها وتصديرها مباشرة إلى حسابك في <bdi>Google Keep</bdi>.
                    </p>
                  </div>
                  <a
                    href="https://keep.google.com/u/0/#home"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-xs font-bold hover:bg-amber-100 transition"
                  >
                    <span>فتح <bdi>Google Keep</bdi> الرئيسي</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>

                {keepSuccessMsg && (
                  <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-xs font-bold text-amber-900 dark:text-amber-200 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-amber-600" />
                    <span>{keepSuccessMsg}</span>
                  </div>
                )}

                {/* Add Note Form */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newKeepTitle.trim() || !newKeepContent.trim()) return;
                    const newNote = {
                      id: `kn-${Date.now()}`,
                      title: newKeepTitle.trim(),
                      content: newKeepContent.trim(),
                      subject: newKeepSubject,
                      tags: [currentStream, techBranch, currentAcademicYear],
                      createdAt: new Date().toLocaleDateString('ar-DZ'),
                    };
                    const updated = [newNote, ...keepNotes];
                    setKeepNotes(updated);
                    try {
                      localStorage.setItem('taleb_keep_notes', JSON.stringify(updated));
                    } catch {}
                    if (user) {
                      saveNoteToCloudSQL({
                        uid: user.uid,
                        title: newNote.title,
                        content: newNote.content,
                        subject: newNote.subject,
                        academicYear: currentAcademicYear,
                        tags: newNote.tags.join(','),
                      });
                    }
                    setNewKeepTitle('');
                    setNewKeepContent('');
                    setKeepSuccessMsg('تم حفظ الملاحظة في قاعدة البيانات وتجهيزها لـ Google Keep!');
                    soundEngine.playSuccessPing();
                    setTimeout(() => setKeepSuccessMsg(''), 4000);
                  }}
                  className="p-4 rounded-2xl bg-amber-50/40 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/60 space-y-3"
                >
                  <h4 className="text-xs font-bold text-amber-900 dark:text-amber-300">
                    تدوين بطاقة استذكار وملاحظة جديدة:
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={newKeepTitle}
                      onChange={(e) => setNewKeepTitle(e.target.value)}
                      placeholder="عنوان البطاقة (مثال: قانون عزم العطالة، علاقة الناقلية)..."
                      className="text-xs rounded-xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-800 p-2.5 text-slate-800 dark:text-white outline-none sm:col-span-2"
                      required
                    />
                    <input
                      type="text"
                      value={newKeepSubject}
                      onChange={(e) => setNewKeepSubject(e.target.value)}
                      placeholder="المادة الدراسية..."
                      className="text-xs rounded-xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-800 p-2.5 text-slate-800 dark:text-white outline-none"
                    />
                  </div>
                  <textarea
                    value={newKeepContent}
                    onChange={(e) => setNewKeepContent(e.target.value)}
                    placeholder="نص الملاحظة أو القانون أو القاعدة الذهبية..."
                    rows={3}
                    className="w-full text-xs rounded-xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-800 p-2.5 text-slate-800 dark:text-white outline-none resize-none"
                    required
                  />
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition cursor-pointer flex items-center gap-1.5 shadow-sm"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>حفظ البطاقة وسحابياً في <bdi>Cloud SQL</bdi></span>
                    </button>
                  </div>
                </form>

                {/* Notes List */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-700 dark:text-stone-300">
                    البطاقات المسجلة ({keepNotes.length}):
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {keepNotes.map((note) => (
                      <div
                        key={note.id}
                        className="p-4 rounded-2xl border border-amber-200/80 dark:border-stone-800 bg-amber-50/20 dark:bg-stone-850 flex flex-col justify-between gap-3 shadow-xs"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-800 dark:text-white leading-snug">
                              {note.title}
                            </span>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 shrink-0">
                              {note.subject}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-stone-300 leading-relaxed whitespace-pre-wrap">
                            {note.content}
                          </p>
                          <div className="flex items-center gap-1.5 pt-1">
                            {note.tags?.map((tag, tIdx) => (
                              <span key={tIdx} className="text-[10px] text-amber-700 dark:text-amber-400">
                                #{tag}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 flex-wrap pt-2 border-t border-amber-100 dark:border-stone-800 text-[10px]">
                          <span className="text-slate-400">{note.createdAt}</span>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <button
                              type="button"
                              onClick={() => {
                                const text = `📌 ${note.title}\n\n${note.content}\n\nالمادة: ${note.subject}\n(تطبيق طالب متفوق - المنهاج الجزائري)`;
                                navigator.clipboard.writeText(text);
                                setCopiedNoteId(note.id);
                                setTimeout(() => setCopiedNoteId(null), 5000);
                              }}
                              className="px-3 py-1 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold flex items-center gap-1 transition cursor-pointer"
                            >
                              {copiedNoteId === note.id ? (
                                <>
                                  <Check className="w-3 h-3" />
                                  <span>تم النسخ للحافظة!</span>
                                </>
                              ) : (
                                <>
                                  <Bookmark className="w-3 h-3" />
                                  <span>نسخ وتصدير لـ <bdi>Google Keep</bdi></span>
                                </>
                              )}
                            </button>
                            {copiedNoteId === note.id && (
                              <a
                                href="https://keep.google.com/u/0/#home"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-2.5 py-1 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-800 font-bold inline-flex items-center gap-1 hover:bg-amber-200 transition"
                              >
                                <span>فتح <bdi>Keep</bdi></span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: GOOGLE PICKER & DRIVE ATTACHMENTS */}
          {activeTab === 'picker' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-stone-900 rounded-3xl p-6 border border-slate-200 dark:border-stone-800 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-stone-800 pb-3">
                  <div>
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-800 dark:text-white flex items-center gap-2">
                      <FolderOpen className="w-5 h-5 text-sky-500" />
                      <span>منتقي ملفات <bdi>Google Picker</bdi> ومستندات <bdi>Google Drive</bdi></span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      اختر ملفات المراجعة، مواضيع البكالوريا السابقة، ملخصات الأساتذة، وجداول الدرجات مباشرة من حسابك في <bdi>Google Drive</bdi>.
                    </p>
                  </div>
                  <button
                    onClick={handleSearchDrive}
                    disabled={isLoadingDrive}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-stone-700 text-xs text-slate-600 dark:text-stone-300 hover:bg-slate-50 transition cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isLoadingDrive ? 'animate-spin' : ''}`} />
                    <span>تحديث <bdi>Drive</bdi></span>
                  </button>
                </div>

                {/* Filter Pills */}
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  <span className="text-xs text-slate-400 font-bold flex items-center gap-1 shrink-0">
                    <Filter className="w-3 h-3" />
                    <span>تصفية:</span>
                  </span>
                  {(['all', 'pdf', 'spreadsheet', 'document'] as const).map((filt) => (
                    <button
                      key={filt}
                      onClick={() => setPickerFilter(filt)}
                      className={`px-3 py-1 rounded-xl text-xs font-bold transition cursor-pointer shrink-0 ${
                        pickerFilter === filt
                          ? 'bg-sky-600 text-white shadow-xs'
                          : 'bg-slate-100 dark:bg-stone-800 text-slate-600 dark:text-stone-300'
                      }`}
                    >
                      {filt === 'all' ? (
                        'الكل'
                      ) : filt === 'pdf' ? (
                        <>مستندات <bdi>PDF</bdi></>
                      ) : filt === 'spreadsheet' ? (
                        <>جداول <bdi>Sheets</bdi></>
                      ) : (
                        <>ملفات <bdi>Docs</bdi></>
                      )}
                    </button>
                  ))}
                </div>

                {/* Search Bar */}
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
                    <input
                      type="text"
                      value={driveSearchQuery}
                      onChange={(e) => setDriveSearchQuery(e.target.value)}
                      placeholder="ابحث بالاسم عن ملف في Google Drive (مثال: رياضيات، فيزياء، بكالوريا)..."
                      className="w-full text-xs rounded-xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-800 p-2.5 pr-9 text-slate-800 dark:text-white outline-none"
                    />
                  </div>
                  <button
                    onClick={handleSearchDrive}
                    disabled={isLoadingDrive}
                    className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold transition shrink-0 cursor-pointer shadow-sm"
                  >
                    {isLoadingDrive ? 'جاري البحث...' : <>بحث في <bdi>Drive</bdi></>}
                  </button>
                </div>

                {/* Files Grid */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-slate-700 dark:text-stone-300">
                    الملفات المتاحة في <bdi>Drive</bdi>:
                  </h4>
                  {driveFiles.length === 0 ? (
                    <div className="p-8 text-center bg-slate-50 dark:bg-stone-800/40 rounded-3xl border border-dashed border-slate-200 dark:border-stone-700 space-y-2">
                      <FolderOpen className="w-10 h-10 text-sky-400 mx-auto" />
                      <p className="text-xs font-bold text-slate-700 dark:text-stone-300">
                        لم يتم العثور على ملفات أو لم تقم برفع ملفات في <bdi>Drive</bdi> بعد
                      </p>
                      <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
                        يمكنك إنشاء جداولك وتصديرها من تبويب <bdi>Google Sheets</bdi> بالأعلى، وستظهر هنا فوراً في منتقي الملفات.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {driveFiles
                        .filter((f) => {
                          if (pickerFilter === 'pdf') return f.mimeType?.includes('pdf');
                          if (pickerFilter === 'spreadsheet') return f.mimeType?.includes('spreadsheet') || f.mimeType?.includes('excel');
                          if (pickerFilter === 'document') return f.mimeType?.includes('document') || f.mimeType?.includes('word');
                          return true;
                        })
                        .map((file) => (
                          <div
                            key={file.id}
                            className={`p-3.5 rounded-2xl border transition flex items-center justify-between gap-3 ${
                              selectedPickedFile?.id === file.id
                                ? 'bg-sky-50 dark:bg-sky-950/40 border-sky-400 dark:border-sky-700'
                                : 'bg-white dark:bg-stone-850 border-slate-200 dark:border-stone-800'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <FileText className="w-4 h-4 text-sky-500 shrink-0" />
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-slate-800 dark:text-white break-words whitespace-normal">
                                  {file.name}
                                </p>
                                <p className="text-[10px] text-slate-400">
                                  {file.mimeType?.split('.').pop() || 'مستند'}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {file.webViewLink && (
                                <a
                                  href={file.webViewLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-stone-800 hover:text-sky-600 text-xs font-bold transition flex items-center gap-1"
                                >
                                  <span>معاينة</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                              <button
                                onClick={() => {
                                  setSelectedPickedFile(file);
                                  soundEngine.playSuccessPing();
                                }}
                                className="px-2.5 py-1 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold transition cursor-pointer"
                              >
                                اختيار
                              </button>
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </div>

                {selectedPickedFile && (
                  <div className="p-3.5 rounded-2xl bg-sky-50 dark:bg-sky-950/40 border border-sky-300 dark:border-sky-800 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-sky-600" />
                      <span className="text-xs font-bold text-sky-900 dark:text-sky-200">
                        الملف المحدد حالياً: {selectedPickedFile.name}
                      </span>
                    </div>
                    {selectedPickedFile.webViewLink && (
                      <a
                        href={selectedPickedFile.webViewLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-bold text-sky-600 dark:text-sky-300 hover:underline inline-flex items-center gap-1"
                      >
                        <span>فتح في <bdi>Drive</bdi></span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 7: CLOUD SQL & FIREBASE BACKEND */}
          {activeTab === 'cloudsql' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-stone-900 rounded-3xl p-6 border border-slate-200 dark:border-stone-800 shadow-sm space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-stone-800 pb-3">
                  <div>
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-800 dark:text-white flex items-center gap-2">
                      <Database className="w-5 h-5 text-emerald-600" />
                      <span>قاعدة بيانات <bdi>Cloud SQL</bdi> (<bdi>PostgreSQL</bdi>) و <bdi>Firebase</bdi></span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      حفظ سحابي دائم للملف الشخصي، خطط المذاكرة، ودفاتر الملاحظات عبر سيرفر سحابي مخصص في <bdi>Google Cloud</bdi>.
                    </p>
                  </div>
                  <button
                    onClick={checkDbStatus}
                    disabled={isLoadingDb}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-xs font-bold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 transition cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isLoadingDb ? 'animate-spin' : ''}`} />
                    <span>اختبار الاتصال المباشر</span>
                  </button>
                </div>

                {/* Cloud SQL Instance Metrics */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-4 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/60 space-y-1">
                    <p className="text-[11px] text-emerald-800 dark:text-emerald-300 font-bold">
                      حالة قاعدة البيانات (<bdi>Status</bdi>)
                    </p>
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-2.5 h-2.5 rounded-full ${
                          dbStatus?.status === 'connected' ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
                        }`}
                      ></span>
                      <p className="text-sm font-extrabold text-slate-800 dark:text-white">
                        {dbStatus?.status === 'connected' ? (
                          <>متصل ونشط (<bdi>Active</bdi>)</>
                        ) : (
                          'وضع الاستعداد (اختياري)'
                        )}
                      </p>
                    </div>
                    <p className="text-[10px] text-slate-500 dark:text-stone-400">
                      {dbStatus?.status === 'connected'
                        ? 'PostgreSQL Cloud SQL'
                        : 'بياناتك محفوظة تلقائياً في Firebase Firestore'}
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-stone-850 border border-slate-200 dark:border-stone-800 space-y-1">
                    <p className="text-[11px] text-slate-500 font-bold">منطقة الخادم (<bdi>Region</bdi>)</p>
                    <p className="text-sm font-extrabold text-slate-800 dark:text-white"><bdi>europe-west2</bdi> (لندن)</p>
                    <p className="text-[10px] text-slate-400">Google Cloud Platform</p>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-stone-850 border border-slate-200 dark:border-stone-800 space-y-1">
                    <p className="text-[11px] text-slate-500 font-bold">معرف المشروع (<bdi>Project ID</bdi>)</p>
                    <p className="text-sm font-extrabold text-slate-800 dark:text-white break-words whitespace-normal"><bdi>directed-clover-jwh4c</bdi></p>
                    <p className="text-[10px] text-slate-400">قاعدة البيانات: applet</p>
                  </div>
                </div>

                {/* Active Tables in Cloud SQL */}
                <div className="space-y-2 pt-2">
                  <h4 className="text-xs font-bold text-slate-700 dark:text-stone-300">
                    جداول قاعدة البيانات المزامنة تلقائياً (<bdi>Drizzle ORM Tables</bdi>):
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="p-3 rounded-2xl border border-slate-200 dark:border-stone-800 bg-white dark:bg-stone-850 space-y-1">
                      <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">1. جدول <bdi>users</bdi></p>
                      <p className="text-[11px] text-slate-500">حفظ حساب الطالب، الشعبة، التخصص التقني، والولاية وسنة البكالوريا.</p>
                    </div>
                    <div className="p-3 rounded-2xl border border-slate-200 dark:border-stone-800 bg-white dark:bg-stone-850 space-y-1">
                      <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">2. جدول <bdi>student_notes</bdi></p>
                      <p className="text-[11px] text-slate-500">حفظ بطاقات وقوانين <bdi>Google Keep</bdi> وسجل الملاحظات الأكاديمية.</p>
                    </div>
                    <div className="p-3 rounded-2xl border border-slate-200 dark:border-stone-800 bg-white dark:bg-stone-850 space-y-1">
                      <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">3. جدول <bdi>study_tasks</bdi></p>
                      <p className="text-[11px] text-slate-500">مزامنة مهام المذاكرة اليومية مع تطبيق <bdi>Google Tasks</bdi> السحابي.</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

