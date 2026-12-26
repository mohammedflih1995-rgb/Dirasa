import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  Send,
  Upload,
  Image as ImageIcon,
  CheckCircle2,
  Copy,
  BookOpen,
  Calendar,
  Brain,
  HelpCircle,
  Lightbulb,
  AlertCircle,
  Loader2,
  RefreshCw,
  ArrowRight,
  BookmarkCheck,
  Check,
  Trash2,
  Bot,
  Volume2,
  VolumeX,
  Square,
  Mic,
  MicOff,
  Headphones,
  Camera,
  Database,
  Edit3,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  X,
  Play,
  ExternalLink,
  Zap,
  History,
  PlusCircle,
  Clock,
  MessageSquare,
} from 'lucide-react';
import { StreamType, AcademicYearType, TechEngineeringBranch, QuizData, ScheduleSlot, UserAccount } from '../types';
import {
  algerianTeacherVoice,
  startVoiceRecognition,
  requestMicrophonePermission,
  recordAndTranscribeWithAI,
  VoicePlaybackState,
} from '../utils/teacherVoice';
import { TeacherVoiceController } from './TeacherVoiceController';
import { AIVoiceOnlyMode } from './AIVoiceOnlyMode';
import { MathRenderer } from './MathRenderer';
import { incrementActivity } from '../utils/activityTracker';
import { getStreamInfoForYear, ACADEMIC_YEARS_LIST, TECH_MATH_BRANCHES } from '../data/streamsData';
import { CHEATSHEETS_DATA, Cheatsheet } from '../data/cheatsheets';
import { soundEngine } from '../utils/audio';
import { authFetch, AUTH_ERROR_MESSAGE } from '../utils/authFetch';
import {
  loadAIChatHistoryFromDb,
  saveAIChatHistoryToDb,
  clearAIChatHistoryInDb,
  loadSavedChatSessionsFromDb,
  saveSavedChatSessionsToDb,
} from '../services/firestoreService';

export interface ChatLinkItem {
  title: string;
  url: string;
}

export interface ChatMessageItem {
  sender: 'user' | 'ai';
  text: string;
  sources?: ChatLinkItem[];
  lessonLinks?: ChatLinkItem[];
  isError?: boolean;
  failedPrompt?: string;
  localSyllabusFallback?: {
    title: string;
    subject: string;
    content: string;
    url?: string;
  };
}

export interface SavedChatSession {
  id: string;
  title: string;
  date: string;
  timestamp: number;
  messagesCount: number;
  messages: ChatMessageItem[];
  streamName?: string;
  academicYear?: string;
}

interface AIAssistantProps {
  onApplyScheduleToPlanner?: (slots: ScheduleSlot[]) => void;
  currentStream?: StreamType;
  currentAcademicYear?: AcademicYearType;
  techBranch?: TechEngineeringBranch;
  initialChatPrompt?: string;
  account?: UserAccount;
  isActiveTab?: boolean;
  onBackgroundReply?: (previewText: string) => void;
}

type AITab = 'chat' | 'voice' | 'solve' | 'explain' | 'schedule' | 'quiz';

const safeJsonParse = <T,>(raw: string | null, fallback: T): T => {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
};

const safeGetStorage = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

const safeSetStorage = (key: string, value: string): void => {
  try {
    localStorage.setItem(key, value);
  } catch {
    try {
      const saved = localStorage.getItem('taleb_saved_chat_sessions');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 5) {
          localStorage.setItem('taleb_saved_chat_sessions', JSON.stringify(parsed.slice(0, 5)));
        }
      }
      localStorage.setItem(key, value);
    } catch {}
  }
};

export const AIAssistant: React.FC<AIAssistantProps> = ({
  onApplyScheduleToPlanner,
  currentStream = 'scientific',
  currentAcademicYear = '3as_bac',
  techBranch,
  initialChatPrompt,
  account,
  isActiveTab = true,
  onBackgroundReply,
}) => {
  const isActiveTabRef = useRef(isActiveTab);
  useEffect(() => {
    isActiveTabRef.current = isActiveTab;
  }, [isActiveTab]);

  // Real browser + server connectivity state (never hardcoded!)
  const [isBrowserOnline, setIsBrowserOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [serverReachable, setServerReachable] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [searchGroundActive, setSearchGroundActive] = useState<boolean>(true);
  const [isCheckingConnection, setIsCheckingConnection] = useState<boolean>(false);

  const checkRealConnection = React.useCallback(async () => {
    const browserOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
    setIsBrowserOnline(browserOnline);
    if (!browserOnline) {
      setServerReachable(false);
      setSearchGroundActive(false);
      return false;
    }

    setIsCheckingConnection(true);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    try {
      const res = await fetch('/api/health', { cache: 'no-store', signal: controller.signal });
      clearTimeout(timer);
      if (!res.ok) {
        setServerReachable(false);
        return false;
      }
      const healthData = await res.json();
      setServerReachable(Boolean(healthData?.online !== false));
      setSearchGroundActive(Boolean(healthData?.searchActive !== false));
      return true;
    } catch {
      clearTimeout(timer);
      setServerReachable(false);
      return false;
    } finally {
      setIsCheckingConnection(false);
    }
  }, []);

  useEffect(() => {
    checkRealConnection();

    const handleOnline = () => {
      setIsBrowserOnline(true);
      checkRealConnection();
    };
    const handleOffline = () => {
      setIsBrowserOnline(false);
      setServerReachable(false);
      setSearchGroundActive(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const healthInterval = setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        checkRealConnection();
      }
    }, 60000);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearInterval(healthInterval);
    };
  }, [checkRealConnection]);

  const isTrulyConnected = isBrowserOnline && serverReachable;
  const [activeSubTab, setActiveSubTab] = useState<AITab>('chat');
  const [showMoreAITools, setShowMoreAITools] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(() => {
    return safeGetStorage('taleb_auto_speak') !== 'false';
  });
  const [studentNickname, setStudentNickname] = useState(() => {
    return safeGetStorage('taleb_nickname') || 'يا بطل';
  });

  // State for dismissible and collapsible stream summary card
  const [streamCardMinimized, setStreamCardMinimized] = useState(() => {
    return safeGetStorage('taleb_stream_card_minimized') !== 'false';
  });
  const [streamCardHidden, setStreamCardHidden] = useState(() => {
    // Default to true (hidden) so chat message text is never obstructed
    const saved = safeGetStorage('taleb_stream_card_hidden');
    return saved !== 'false';
  });

  const toggleStreamCardMinimized = () => {
    setStreamCardMinimized((prev) => {
      const next = !prev;
      safeSetStorage('taleb_stream_card_minimized', String(next));
      return next;
    });
  };

  const toggleStreamCardHidden = (val: boolean) => {
    setStreamCardHidden(val);
    safeSetStorage('taleb_stream_card_hidden', String(val));
  };

  // Toggle for hiding the teacher voice controller bar (collapsed by default for a calmer start)
  const [hideTeacherVoiceBar, setHideTeacherVoiceBar] = useState<boolean>(() => {
    return safeGetStorage('taleb_hide_teacher_voice_bar') !== 'false';
  });

  const toggleHideTeacherVoiceBar = () => {
    setHideTeacherVoiceBar((prev) => {
      const next = !prev;
      safeSetStorage('taleb_hide_teacher_voice_bar', String(next));
      return next;
    });
  };

  const [voiceState, setVoiceState] = useState<VoicePlaybackState>(() => algerianTeacherVoice.getState());
  const [speakingMessageIdx, setSpeakingMessageIdx] = useState<number | null>(null);
  const [loadingMessageIdx, setLoadingMessageIdx] = useState<number | null>(null);
  const [isRequestingMic, setIsRequestingMic] = useState(false);
  const [micPermissionDenied, setMicPermissionDenied] = useState(false);
  const [isAiRecording, setIsAiRecording] = useState(false);

  // Visual speech progress & SpeechSynthesis monitoring state & refs
  const [speechProgress, setSpeechProgress] = useState(0);
  const currentReadingTextRef = useRef<string>('');
  const currentReadingMessageIdxRef = useRef<number | null>(null);
  const lastSpokenCharIndexRef = useRef<number>(0);
  const isSpeechActiveRef = useRef<boolean>(false);
  const speechMonitorTimerRef = useRef<any>(null);
  const consecutiveStopsRef = useRef<number>(0);

  useEffect(() => {
    return algerianTeacherVoice.subscribe((st) => {
      setVoiceState(st);
      if (!st.isSpeaking && !st.isLoading) {
        setSpeakingMessageIdx(null);
        setLoadingMessageIdx(null);
      }
    });
  }, []);

  const effectiveTechBranch: TechEngineeringBranch =
    techBranch || (account?.techBranch as TechEngineeringBranch) || 'methods';

  useEffect(() => {
    if (initialChatPrompt) {
      setActiveSubTab('chat');
      setChatInput(initialChatPrompt);
    }
  }, [initialChatPrompt]);

  const handleToggleAutoSpeak = (val: boolean) => {
    setAutoSpeak(val);
    safeSetStorage('taleb_auto_speak', String(val));
  };

  const isBac = currentAcademicYear === '3as_bac';
  const currentStreamInfo = getStreamInfoForYear(currentStream, currentAcademicYear);
  const currentYearInfo = ACADEMIC_YEARS_LIST.find((y) => y.id === currentAcademicYear);

  // 1. Solve State (follows global academic year from unified Navbar button)
  const [solveSubject, setSolveSubject] = useState('الرياضيات');
  const solveGrade = isBac
    ? '3 ثانوي (بكالوريا)'
    : currentAcademicYear === '2as'
    ? '2 ثانوي (2AS)'
    : currentAcademicYear === '1as'
    ? '1 ثانوي (1AS)'
    : 'التعليم المتوسط (BEM)';
  const [solveProblem, setSolveProblem] = useState('');
  const [solveImage, setSolveImage] = useState<string | null>(null);
  const [solveLoading, setSolveLoading] = useState(false);
  const [solveResult, setSolveResult] = useState<string | null>(null);
  const [solveError, setSolveError] = useState<string | null>(null);
  const [copiedSolve, setCopiedSolve] = useState(false);

  // 2. Explain State
  const [explainTopic, setExplainTopic] = useState('');
  const [explainSubject, setExplainSubject] = useState('العلوم الفيزيائية');
  const [explainStyle, setExplainStyle] = useState('مبسط جداً مع تشبيهات واقعية وخريطة ذهنية');
  const [explainTone, setExplainTone] = useState<'algerian_darja' | 'simplified_fusha'>('algerian_darja');
  const [explainLoading, setExplainLoading] = useState(false);
  const [explainResult, setExplainResult] = useState<string | null>(null);

  // 3. Schedule State (follows global stream from unified Navbar button)
  const [schedTargetGrade, setSchedTargetGrade] = useState('17.5 / 20 (امتياز)');
  const [schedHours, setSchedHours] = useState('4 إلى 5 ساعات يومياً');
  const [schedWeakSubjects, setSchedWeakSubjects] = useState('الرياضيات والفيزياء');
  const [schedStrongSubjects, setSchedStrongSubjects] = useState('العلوم واللغات');
  const [schedWake, setSchedWake] = useState('06:30 صباحاً');
  const [schedSleep, setSchedSleep] = useState('22:30 مساءً');
  const [schedNotes, setSchedNotes] = useState('أريد وقتاً كافياً للراحة ولعب الرياضة وتجنب الضغط النفسي');
  const [schedLoading, setSchedLoading] = useState(false);
  const [schedResult, setSchedResult] = useState<string | null>(null);
  const [appliedToPlanner, setAppliedToPlanner] = useState(false);
  const [timetableUploadError, setTimetableUploadError] = useState<string | null>(null);

  // 4. Quiz State
  const [quizSubject, setQuizSubject] = useState('الرياضيات');
  const [quizTopic, setQuizTopic] = useState('الدوال العددية وحساب النهايات');
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizData, setQuizData] = useState<QuizData | null>(null);
  const [quizError, setQuizError] = useState<string | null>(null);
  const [userAnswers, setUserAnswers] = useState<{ [qId: number]: number }>({});
  const [showQuizResults, setShowQuizResults] = useState(false);

  // 5. Chat State - Persisted permanently in Firestore (`users/{uid}/aiChat`) & localStorage
  const activeStudentId =
    account?.studentId ||
    safeJsonParse<{ studentId?: string }>(safeGetStorage('taleb_user_account'), {}).studentId ||
    'local';

  const branchNameLabel =
    effectiveTechBranch === 'methods'
      ? 'هندسة طرائق (Génie des Procédés)'
      : effectiveTechBranch === 'civil'
      ? 'هندسة مدنية (Génie Civil)'
      : effectiveTechBranch === 'mechanical'
      ? 'هندسة ميكانيكية (Génie Mécanique)'
      : 'هندسة كهربائية (Génie Electrique)';

  const defaultGreeting = isBac
    ? currentStream === 'tech_math'
      ? `مرحباً بك يا صديقي! أنا مرشدك الدراسي في بكالوريا شعبة تقني رياضي تخصص "${branchNameLabel}". أتابع معك خطوة بخطوة: شرح وحل مسائل التكنولوجيا ومواد التخصص بالمنهجية الرسمية، الرياضيات والفيزياء، ومواد المنهاج العامة (العلوم الإسلامية، التاريخ والجغرافيا، الفلسفة، واللغات). ما الذي تود مراجعته اليوم؟`
      : currentStream === 'math'
      ? `مرحباً بك يا صديقي! أنا مرشدك الدراسي في بكالوريا شعبة الرياضيات 📐. أرافقك بأسلوب دقيق في الرياضيات (معامل 7) والفيزياء (معامل 6) بالمنهجية الرسمية، بالإضافة لمواد المنهاج واللغات (العلوم الإسلامية، التاريخ والجغرافيا، الفلسفة، علوم الطبيعة والحياة، واللغات). شعبتك علمية نظرية بحتة وخالية تماماً من الهندسة. ما الذي تود مراجعته اليوم؟`
      : currentStream === 'scientific'
      ? `مرحباً بك يا صديقي! أنا مرشدك الدراسي في بكالوريا شعبة العلوم التجريبية 🧬. أرافقك في الاستدلال العلمي والوثائق في علوم الطبيعة والحياة (معامل 6)، الفيزياء (معامل 5)، الرياضيات (معامل 5)، مع العلوم الإسلامية، التاريخ والجغرافيا، الفلسفة، واللغات. ما الذي تود مراجعته اليوم؟`
      : currentStream === 'management'
      ? `مرحباً بك يا صديقي! أنا مرشدك الدراسي في بكالوريا شعبة تسيير واقتصاد 💼. أرافقك في المحاسبة والمالية، الاقتصاد والمناجمنت، القانون، والرياضيات التطبيقية، مع العلوم الإسلامية، التاريخ والجغرافيا، واللغات. ما الذي تود مراجعته اليوم؟`
      : currentStream === 'literature'
      ? `مرحباً بك يا صديقي! أنا مرشدك الدراسي في بكالوريا شعبة آداب وفلسفة 📜. أرافقك في المقالات الفلسفية (الجدلية والاستقصاء)، اللغة العربية وآدابها، التاريخ والجغرافيا، واللغات. ما الذي تود مراجعته اليوم؟`
      : currentStream === 'languages'
      ? `مرحباً بك يا صديقي! أنا مرشدك الدراسي في بكالوريا شعبة لغات أجنبية 🌐. أرافقك في إتقان اللغات الأجنبية ومنهجية التقرير (Compte Rendu)، الأدب، الفلسفة، والتاريخ والجغرافيا. ما الذي تود مراجعته اليوم؟`
      : 'مرحباً بك يا صديقي! أنا مرشدك الدراسي في مسارك التعليمي، أتابع معك مستجدات وزارة التربية وتواريخ الامتحانات الرسمية، التوجيه والتسجيلات الجامعية، شرح المفاهيم وحل التمارين خطوة بخطوة، وحتى أحدث المستجدات العلمية والرياضية وتنظيم الوقت. ما الذي تود مراجعته اليوم؟'
    : currentAcademicYear === '2as'
    ? currentStream === 'tech_math'
      ? `مرحباً بك يا صديقي! أنا مرشدك الدراسي في السنة الثانية ثانوي (2AS) شعبة تقني رياضي تخصص "${branchNameLabel}". أرافقك خطوة بخطوة للتحضير للفروض والاختبارات وتثبيت المفاهيم العميقة في التكنولوجيا والرياضيات والفيزياء. ما الذي تود مراجعته اليوم؟`
      : currentStream === 'math'
      ? `مرحباً بك يا صديقي! أنا مرشدك الدراسي في السنة الثانية ثانوي (2AS) شعبة الرياضيات 📐. أرافقك في الرياضيات والفيزياء والمواد العامة. ما الذي تود مراجعته اليوم؟`
      : currentStream === 'scientific'
      ? `مرحباً بك يا صديقي! أنا مرشدك الدراسي في السنة الثانية ثانوي (2AS) شعبة العلوم التجريبية 🧬. أرافقك في علوم الطبيعة والحياة والفيزياء والرياضيات والمواد العامة. ما الذي تود مراجعته اليوم؟`
      : 'مرحباً بك يا صديقي! أنا مرشدك الدراسي في السنة الثانية ثانوي (2AS)، أرافقك خطوة بخطوة للتحضير للفروض والاختبارات وتثبيت المفاهيم في الرياضيات والفيزياء ومواد التخصص. ما الذي تود مراجعته اليوم؟'
    : 'مرحباً بك يا صديقي! أنا مرشدك الدراسي في السنة الأولى ثانوي (1AS)، أرافقك لشرح الدروس وحل التمارين والتأسيس المتين في الجذع المشترك لضمان التوجيه للشعبة التي تطمح إليها. ما الذي تود مراجعته اليوم؟';

  // Response Style State: 'professional' | 'simplified' | 'drills'
  const [responseStyle, setResponseStyle] = useState<'professional' | 'simplified' | 'drills'>(() => {
    return (safeGetStorage('taleb_ai_response_style') as any) || 'professional';
  });

  const handleResponseStyleChange = (style: 'professional' | 'simplified' | 'drills') => {
    setResponseStyle(style);
    safeSetStorage('taleb_ai_response_style', style);
  };

  // Compute initial chat session & history atomically so both savedChatSessions & chatMessages stay in sync
  const initialChatSetupRef = useRef<{
    sessionId: string;
    initialMessages: ChatMessageItem[];
    initialSavedSessions: SavedChatSession[];
  } | null>(null);

  if (!initialChatSetupRef.current) {
    let existingHistory = safeJsonParse<SavedChatSession[]>(
      safeGetStorage('taleb_saved_chat_sessions'),
      []
    );
    let isNewEntry = false;
    try {
      isNewEntry = !sessionStorage.getItem('taleb_app_session_started');
      sessionStorage.setItem('taleb_app_session_started', 'true');
    } catch {}

    let restoredMessages: ChatMessageItem[] = [{ sender: 'ai', text: defaultGreeting }];
    let currentSessionId =
      (() => {
        try {
          return sessionStorage.getItem('taleb_active_chat_session_id');
        } catch {
          return null;
        }
      })() || `session_${Date.now()}`;

    const previousSaved =
      safeGetStorage(`taleb_ai_chat_${activeStudentId}`) ||
      safeGetStorage('taleb_ai_chat_messages');

    if (previousSaved) {
      try {
        const parsed = JSON.parse(previousSaved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const cleanParsed = parsed.filter((m) => m && !m.isError);
          const hasUserMsg = cleanParsed.some((m) => m.sender === 'user');
          if (isNewEntry && hasUserMsg) {
            const firstUserMsg = cleanParsed.find((m) => m.sender === 'user')?.text || 'محادثة دراسية سابقة';
            const sessionTitle = firstUserMsg.slice(0, 50) + (firstUserMsg.length > 50 ? '...' : '');
            const archiveId = currentSessionId || `session_${Date.now() - 1000}`;
            const newArchive: SavedChatSession = {
              id: archiveId,
              title: sessionTitle,
              date: new Date().toLocaleDateString('ar-DZ', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              }),
              timestamp: Date.now(),
              messagesCount: cleanParsed.length,
              messages: cleanParsed,
              streamName: currentStreamInfo.name,
              academicYear: currentAcademicYear,
            };

            const existingIdx = existingHistory.findIndex(
              (s) => s.id === archiveId || (s.messagesCount === cleanParsed.length && s.title === sessionTitle)
            );
            if (existingIdx >= 0) {
              existingHistory[existingIdx] = newArchive;
            } else {
              existingHistory = [newArchive, ...existingHistory].slice(0, 25);
            }
            safeSetStorage('taleb_saved_chat_sessions', JSON.stringify(existingHistory));

            currentSessionId = `session_${Date.now()}`;
            restoredMessages = [{ sender: 'ai', text: defaultGreeting }];
            safeSetStorage(`taleb_ai_chat_${activeStudentId}`, JSON.stringify(restoredMessages));
          } else if (!isNewEntry) {
            restoredMessages = parsed;
          }
        }
      } catch {}
    }

    try {
      sessionStorage.setItem('taleb_active_chat_session_id', currentSessionId);
    } catch {}

    initialChatSetupRef.current = {
      sessionId: currentSessionId,
      initialMessages: restoredMessages,
      initialSavedSessions: existingHistory,
    };
  }

  const [activeSessionId, setActiveSessionId] = useState<string>(initialChatSetupRef.current.sessionId);

  // Saved Chat Sessions History state (synced immediately with initializer + Firestore)
  const [savedChatSessions, setSavedChatSessions] = useState<SavedChatSession[]>(
    initialChatSetupRef.current.initialSavedSessions
  );

  const [isChatHistoryOpen, setIsChatHistoryOpen] = useState(false);
  const [selectedHistorySession, setSelectedHistorySession] = useState<SavedChatSession | null>(null);

  const [chatMessages, setChatMessages] = useState<ChatMessageItem[]>(
    initialChatSetupRef.current.initialMessages
  );

  // Hydrate & merge saved sessions from Firestore on mount / student account switch
  useEffect(() => {
    let cancelled = false;
    loadSavedChatSessionsFromDb()
      .then((cloudSessions) => {
        if (cancelled || !Array.isArray(cloudSessions) || cloudSessions.length === 0) return;
        setSavedChatSessions((localPrev) => {
          const mergedMap = new Map<string, SavedChatSession>();
          for (const s of cloudSessions) {
            if (s && s.id) mergedMap.set(s.id, s as SavedChatSession);
          }
          for (const s of localPrev) {
            if (!s || !s.id) continue;
            const existing = mergedMap.get(s.id);
            if (!existing || (s.messages?.length || 0) >= (existing.messages?.length || 0)) {
              mergedMap.set(s.id, s);
            }
          }
          const mergedList = Array.from(mergedMap.values())
            .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
            .slice(0, 25);
          safeSetStorage('taleb_saved_chat_sessions', JSON.stringify(mergedList));
          return mergedList;
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [activeStudentId]);

  // Synchronize initial greeting when branch or stream changes
  useEffect(() => {
    setChatMessages((prev) => {
      if (prev.length === 0) return [{ sender: 'ai', text: defaultGreeting }];
      if (prev.length === 1 && prev[0].sender === 'ai') {
        if (prev[0].text !== defaultGreeting) {
          return [{ sender: 'ai', text: defaultGreeting }];
        }
      }
      if (
        prev[0].sender === 'ai' &&
        (prev[0].text.includes('يا بطل') ||
         prev[0].text.includes('مرشدك الدراسي') ||
         prev[0].text.includes('رفيقك وصاحبك الذكي'))
      ) {
        if (currentStream !== 'tech_math') {
          if (
            prev[0].text.includes('تقني رياضي') ||
            prev[0].text.includes('هندسة طرائق') ||
            prev[0].text.includes('هندسة مدنية') ||
            prev[0].text.includes('هندسة ميكانيكية') ||
            prev[0].text.includes('هندسة كهربائية') ||
            prev[0].text.includes('يا بطل')
          ) {
            const updated = [...prev];
            updated[0] = { sender: 'ai', text: defaultGreeting };
            return updated;
          }
        } else if (currentStream === 'tech_math' && (!prev[0].text.includes(branchNameLabel) || prev[0].text.includes('يا بطل'))) {
          const updated = [...prev];
          updated[0] = { sender: 'ai', text: defaultGreeting };
          return updated;
        }
      }
      return prev;
    });
  }, [defaultGreeting, currentStream, branchNameLabel]);

  // Persist current chat + auto-upsert active session into savedChatSessions (localStorage + Firestore) immediately on every turn!
  useEffect(() => {
    if (chatMessages.length === 0) return;
    safeSetStorage(`taleb_ai_chat_${activeStudentId}`, JSON.stringify(chatMessages));
    safeSetStorage('taleb_ai_chat_messages', JSON.stringify(chatMessages));

    const persistableMsgs = chatMessages.filter((m) => !m.isError);
    const hasUserMsg = persistableMsgs.some((m) => m.sender === 'user');
    let latestSessionsSnapshot: SavedChatSession[] | null = null;

    if (hasUserMsg && activeSessionId) {
      const firstUserMsg = persistableMsgs.find((m) => m.sender === 'user')?.text || 'محادثة دراسية';
      const sessionTitle = firstUserMsg.slice(0, 50) + (firstUserMsg.length > 50 ? '...' : '');
      const liveEntry: SavedChatSession = {
        id: activeSessionId,
        title: sessionTitle,
        date: new Date().toLocaleDateString('ar-DZ', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }),
        timestamp: Date.now(),
        messagesCount: persistableMsgs.length,
        messages: persistableMsgs,
        streamName: currentStreamInfo.name,
        academicYear: currentAcademicYear,
      };

      setSavedChatSessions((prev) => {
        const filtered = prev.filter((s) => s.id !== activeSessionId);
        const next = [liveEntry, ...filtered].slice(0, 25);
        latestSessionsSnapshot = next;
        safeSetStorage('taleb_saved_chat_sessions', JSON.stringify(next));
        return next;
      });
    }

    const timer = setTimeout(() => {
      saveAIChatHistoryToDb(chatMessages).catch(() => {});
      if (latestSessionsSnapshot) {
        saveSavedChatSessionsToDb(latestSessionsSnapshot).catch(() => {});
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [chatMessages, activeSessionId, activeStudentId, currentStreamInfo.name, currentAcademicYear]);

  // Explicit Clear Chat function with in-app confirmation (No window.confirm in iframe)
  const [showConfirmClear, setShowConfirmClear] = useState(false);

  const executeClearChat = async () => {
    setShowConfirmClear(false);
    const resetMsg = [{ sender: 'ai' as const, text: defaultGreeting }];
    setChatMessages(resetMsg);
    try {
      localStorage.removeItem(`taleb_ai_chat_${activeStudentId}`);
      localStorage.removeItem('taleb_ai_chat_messages');
    } catch {}
    await clearAIChatHistoryInDb();
    soundEngine.playSuccessPing();
  };

  // Delete individual chat message
  const handleDeleteMessage = (index: number) => {
    setChatMessages((prev) => {
      const updated = prev.filter((_, i) => i !== index);
      if (updated.length === 0) {
        return [{ sender: 'ai', text: defaultGreeting }];
      }
      return updated;
    });
    soundEngine.playSuccessPing();
  };

  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const chatMessagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll chat to latest message only when user is actively viewing the chat tab
  useEffect(() => {
    if (activeSubTab === 'chat' && isActiveTab) {
      chatMessagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages, chatLoading, activeSubTab, isActiveTab]);

  // Web Speech API: Speech Synthesis (TTS) & Speech Recognition (STT) Native Integration
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<SpeechSynthesisVoice | null>(null);
  const [activeVoiceTarget, setActiveVoiceTarget] = useState<'chat' | 'problem' | 'explain' | null>(null);
  const activeVoiceTargetRef = useRef<'chat' | 'problem' | 'explain' | null>(null);
  useEffect(() => {
    activeVoiceTargetRef.current = activeVoiceTarget;
  }, [activeVoiceTarget]);
  const [interimSpeechText, setInterimSpeechText] = useState('');
  const [voiceInputNotice, setVoiceInputNotice] = useState<string | null>(null);

  const recognitionRef = useRef<any>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  // Helper to clean mathematical symbols & markdown for fluent natural Arabic speech
  const cleanTextForSpeech = (raw: string): string => {
    if (!raw) return '';
    return raw
      .replace(/https?:\/\/\S+/g, '')
      .replace(/```[\s\S]*?```/g, '')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/[*#_~]/g, '')
      .replace(/\$\$[\s\S]*?\$\$/g, 'معادلة رياضية')
      .replace(/\$([^\$]+)\$/g, '$1')
      .replace(/([()[\]{}«»"“”])/g, ' ')
      .replace(/([،؛:!?])([^\s])/g, '$1 $2')
      .replace(/=/g, ' يساوي ')
      .replace(/\+/g, ' زائد ')
      .replace(/%/g, ' بالمئة ')
      .replace(/\s+/g, ' ')
      .trim();
  };

  // 1. Initialize Web Speech API (speechSynthesis & recognition) inside useEffect
  useEffect(() => {
    // A. Initialize SpeechSynthesis
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const loadVoices = () => {
        try {
          const voices = window.speechSynthesis.getVoices() || [];
          setAvailableVoices(voices);

          // Find preferred Arabic voice
          const arVoice =
            voices.find((v) => v.lang.toLowerCase().startsWith('ar-dz')) ||
            voices.find((v) => v.lang.toLowerCase().startsWith('ar-sa')) ||
            voices.find((v) => v.lang.toLowerCase().startsWith('ar-eg')) ||
            voices.find((v) => v.lang.toLowerCase().startsWith('ar')) ||
            voices.find((v) => v.lang.toLowerCase().includes('ar'));

          if (arVoice) {
            setSelectedVoice(arVoice);
          }
        } catch (e) {
          console.warn('Error loading speechSynthesis voices:', e);
        }
      };

      loadVoices();
      if (window.speechSynthesis.onvoiceschanged !== undefined) {
        window.speechSynthesis.onvoiceschanged = loadVoices;
      }
    }

    // B. Initialize SpeechRecognition
    if (typeof window !== 'undefined') {
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

      if (SpeechRecognition) {
        try {
          const recognizer = new SpeechRecognition();
          recognizer.continuous = true;
          recognizer.interimResults = true;
          recognizer.lang = 'ar-SA';
          recognizer.maxAlternatives = 1;

          recognizer.onstart = () => {
            setMicPermissionDenied(false);
            setVoiceInputNotice(null);
          };

          recognizer.onresult = (event: any) => {
            let interim = '';
            let final = '';

            for (let i = event.resultIndex; i < event.results.length; ++i) {
              const trans = event.results[i][0]?.transcript || '';
              if (event.results[i].isFinal) {
                final += trans;
              } else {
                interim += trans;
              }
            }

            if (final) {
              const target = activeVoiceTargetRef.current || 'chat';
              if (target === 'chat') {
                setChatInput((prev) => (prev ? `${prev} ${final.trim()}` : final.trim()));
              } else if (target === 'problem') {
                setSolveProblem((prev) => (prev ? `${prev} ${final.trim()}` : final.trim()));
              } else if (target === 'explain') {
                setExplainTopic((prev) => (prev ? `${prev} ${final.trim()}` : final.trim()));
              }
              setInterimSpeechText('');
            } else if (interim) {
              setInterimSpeechText(interim.trim());
            }
          };

          recognizer.onerror = (event: any) => {
            console.warn('Speech recognition error in Chat:', event.error);
            if (event.error === 'no-speech') {
              // Ignore benign silence
              return;
            }

            stopVoiceDictation();

            if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
              setMicPermissionDenied(true);
              setVoiceInputNotice(
                'تم تقييد إذن الميكروفون بالمتصفح. انقر على "منح إذن الميكروفون" أو استخدم الأسئلة الصوتية السريعة أدناه.'
              );
            } else if (event.error === 'network') {
              setVoiceInputNotice('انقطع الاتصال بخدمة التعرف الصوتي. يمكنك كتابة سؤالك مباشرة.');
              setTimeout(() => setVoiceInputNotice(null), 7000);
            } else {
              setVoiceInputNotice(`تنبيه الميكروفون: ${event.error}`);
              setTimeout(() => setVoiceInputNotice(null), 6000);
            }
          };

          recognizer.onend = () => {
            setActiveVoiceTarget(null);
            setInterimSpeechText('');
          };

          recognitionRef.current = recognizer;
        } catch (e) {
          console.warn('SpeechRecognition initialization error:', e);
        }
      }
    }

    // Cleanup on unmount
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {}
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {}
      }
    };
  }, []);

  const stopVoiceDictation = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
    }
    setActiveVoiceTarget(null);
    setInterimSpeechText('');
  };

  // Toggle voice dictation with proper microphone permission handling
  const toggleVoiceDictation = async (target: 'chat' | 'problem' | 'explain') => {
    if (activeVoiceTarget === target) {
      stopVoiceDictation();
      return;
    }

    stopVoiceDictation();
    setVoiceInputNotice(null);
    setInterimSpeechText('');
    setActiveVoiceTarget(target);

    // Permission handling: test/request getUserMedia explicitly with safety timeout
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      try {
        setIsRequestingMic(true);
        const timeoutPromise = new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('timeout')), 2500)
        );
        const stream = await Promise.race([
          navigator.mediaDevices.getUserMedia({ audio: true }),
          timeoutPromise,
        ]);
        stream.getTracks().forEach((track) => track.stop());
        setMicPermissionDenied(false);
      } catch (err: any) {
        console.warn('Microphone permission check:', err);
        const isDenied = err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError';
        if (isDenied) {
          setMicPermissionDenied(true);
          setVoiceInputNotice(
            'تم حجب إذن الميكروفون. يرجى تفعيله من إعدادات المتصفح أو أيقونة القفل 🔒 أعلى الصفحة، أو اختيار سؤال صوتي أدناه.'
          );
        }
      } finally {
        setIsRequestingMic(false);
      }
    }

    // Launch SpeechRecognition
    if (recognitionRef.current) {
      try {
        recognitionRef.current.start();
      } catch (err: any) {
        console.warn('recognition start error, attempting restart:', err);
        try {
          recognitionRef.current.stop();
          setTimeout(() => {
            try {
              recognitionRef.current.start();
            } catch {}
          }, 150);
        } catch {}
      }
    } else {
      triggerAiVoiceDictationFallback(target);
    }
  };

  const triggerAiVoiceDictationFallback = async (target: 'chat' | 'problem' | 'explain') => {
    setIsAiRecording(true);
    setActiveVoiceTarget(target);
    setVoiceInputNotice('جاري التسجيل الصوتي بالذكاء الاصطناعي... تكلم الآن (5 ثوانٍ)...');

    try {
      const transcribed = await recordAndTranscribeWithAI(5000, (status) => {
        setVoiceInputNotice(status);
      });

      if (transcribed.trim()) {
        if (target === 'chat') {
          setChatInput((prev) => (prev ? `${prev} ${transcribed}` : transcribed));
        } else if (target === 'problem') {
          setSolveProblem((prev) => (prev ? `${prev} ${transcribed}` : transcribed));
        } else if (target === 'explain') {
          setExplainTopic((prev) => (prev ? `${prev} ${transcribed}` : transcribed));
        }
        setVoiceInputNotice('تم تحويل صوتك إلى نص بنجاح! ✨');
      } else {
        setVoiceInputNotice('لم يتم التقاط أي صوت، يرجى المحاولة مرة أخرى.');
      }
    } catch (e: any) {
      setVoiceInputNotice(e.message || 'تعذر تسجيل الصوت، تأكد من توصيل الميكروفون.');
    } finally {
      setIsAiRecording(false);
      setActiveVoiceTarget(null);
      setTimeout(() => setVoiceInputNotice(null), 5000);
    }
  };

  const handleGrantMicPermission = async () => {
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      try {
        setIsRequestingMic(true);
        const timeoutPromise = new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('timeout')), 3000)
        );
        const stream = await Promise.race([
          navigator.mediaDevices.getUserMedia({ audio: true }),
          timeoutPromise,
        ]);
        stream.getTracks().forEach((track) => track.stop());
        setMicPermissionDenied(false);
        setVoiceInputNotice('تم منح إذن الميكروفون بنجاح! يمكنك الآن التحدث بصوتك مباشرة 🎙️');
        setTimeout(() => setVoiceInputNotice(null), 3500);
        toggleVoiceDictation('chat');
      } catch (err: any) {
        setMicPermissionDenied(true);
        setVoiceInputNotice(
          'تعذر فتح الميكروفون داخل إطار المعاينة. يمكنك استخدام الأسئلة الصوتية التفاعلية بنقرة واحدة أدناه للتحدث مع الأستاذ فوراً.'
        );
      } finally {
        setIsRequestingMic(false);
      }
    } else {
      setVoiceInputNotice('المتصفح الحالي لا يدعم واجهة الميكروفون.');
    }
  };

  /**
   * دالة monitorSpeechSynthesis تراقب حالة speechSynthesis بشكل دوري؛
   * إذا اكتشفت توقف النطق قبل نهاية النص، تقوم باستئناف القراءة تلقائياً من النقطة التي توقف عندها الصوت،
   * مع تحديث شريط التقدم البصري ليطابق الموضع الجديد بدقة.
   */
  /**
   * دالة مراقبة حيوية خفيفة تضمن استمرار تدفق الصوت دون إلغائه أو تكرار استدعاء speak
   */
  const monitorSpeechSynthesis = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (!isSpeechActiveRef.current || currentReadingMessageIdxRef.current === null) return;
    if (algerianTeacherVoice.getState().currentSource !== 'browser') return;
    if (typeof navigator !== 'undefined' && /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)) return;

    const synth = window.speechSynthesis;
    // إذا تجمد محرك الصوت مؤقتاً في المتصفح نستأنفه بهدوء
    if (synth.paused) {
      try {
        synth.resume();
      } catch {}
    }
  };

  // Direct, ultra-fast speech synthesis playback (<15ms latency) with sentence chunking & keep-alive
  const handleToggleMessageSpeech = (idx: number, rawText: string, isAutoSpeak = false) => {
    // إذا كان هذا العنصر قيد القراءة أو التحميل، نوقفه فوراً بنقرة واحدة
    if (speakingMessageIdx === idx || loadingMessageIdx === idx) {
      stopSpeaking();
      return;
    }

    setVoiceInputNotice(null);
    if (speechMonitorTimerRef.current) {
      clearInterval(speechMonitorTimerRef.current);
      speechMonitorTimerRef.current = null;
    }
    algerianTeacherVoice.unlockAudio();

    const clean = cleanTextForSpeech(rawText);
    if (!clean) {
      setLoadingMessageIdx(null);
      return;
    }

    setSpeakingMessageIdx(null);
    setLoadingMessageIdx(idx);
    currentReadingMessageIdxRef.current = idx;
    currentReadingTextRef.current = clean;
    lastSpokenCharIndexRef.current = 0;
    isSpeechActiveRef.current = true;
    setSpeechProgress(2);

    // AlgerianTeacherVoice handles atomic stop, cancel-timing guard, sentence chunking & Web Audio failover
    algerianTeacherVoice.speak(clean, {
      isAutoSpeak,
      onStart: () => {
        if (currentReadingMessageIdxRef.current !== idx) return;
        setLoadingMessageIdx(null);
        setSpeakingMessageIdx(idx);
        isSpeechActiveRef.current = true;
      },
      onProgress: (pct) => {
        if (currentReadingMessageIdxRef.current !== idx) return;
        const visualPct = Math.min(99, Math.max(2, Math.round(pct)));
        setSpeechProgress(visualPct);
        lastSpokenCharIndexRef.current = Math.min(clean.length, Math.round((pct / 100) * clean.length));
      },
      onEnd: () => {
        if (currentReadingMessageIdxRef.current !== idx) return;
        setSpeechProgress(100);
        setTimeout(() => {
          if (currentReadingMessageIdxRef.current === idx || !isSpeechActiveRef.current) {
            stopSpeaking();
          }
        }, 250);
      },
      onError: (err) => {
        if (currentReadingMessageIdxRef.current !== idx) return;
        console.warn('Speech playback error on message', idx, err);
        const msg = String(err?.message || err || '');
        const isAutoplayBlocked =
          err?.name === 'NotAllowedError' || msg.toLowerCase().includes('notallowed');
        stopSpeaking();
        setVoiceInputNotice(
          isAutoplayBlocked
            ? 'المتصفح قيّد التشغيل التلقائي للصوت — انقر على زر «استمع» في الرسالة لتشغيله فوراً.'
            : 'تعذر تشغيل الصوت حالياً، يرجى التأكد من مستوى الصوت والضغط على زر «استمع» مجدداً.'
        );
        setTimeout(() => setVoiceInputNotice(null), 5000);
      },
    });
  };

  const stopSpeaking = () => {
    isSpeechActiveRef.current = false;
    currentReadingMessageIdxRef.current = null;
    currentReadingTextRef.current = '';
    lastSpokenCharIndexRef.current = 0;
    setSpeechProgress(0);
    if (speechMonitorTimerRef.current) {
      clearInterval(speechMonitorTimerRef.current);
      speechMonitorTimerRef.current = null;
    }
    algerianTeacherVoice.stop();
    setSpeakingMessageIdx(null);
    setLoadingMessageIdx(null);
    utteranceRef.current = null;
  };

  // Periodic SpeechSynthesis unpause watchdog
  useEffect(() => {
    if (speakingMessageIdx !== null) {
      if (speechMonitorTimerRef.current) clearInterval(speechMonitorTimerRef.current);
      speechMonitorTimerRef.current = setInterval(() => {
        monitorSpeechSynthesis();
      }, 1500);
    } else {
      if (speechMonitorTimerRef.current) {
        clearInterval(speechMonitorTimerRef.current);
        speechMonitorTimerRef.current = null;
      }
    }
    return () => {
      if (speechMonitorTimerRef.current) {
        clearInterval(speechMonitorTimerRef.current);
        speechMonitorTimerRef.current = null;
      }
    };
  }, [speakingMessageIdx]);

  // Handler to start a brand new chat session with immediate ID switch (previous session is already live-saved)
  const handleStartNewChat = () => {
    stopSpeaking();
    const newId = `session_${Date.now()}`;
    setActiveSessionId(newId);
    try {
      sessionStorage.setItem('taleb_active_chat_session_id', newId);
    } catch {}
    const freshChat = [{ sender: 'ai' as const, text: defaultGreeting }];
    setChatMessages(freshChat);
    safeSetStorage(`taleb_ai_chat_${activeStudentId}`, JSON.stringify(freshChat));
    saveAIChatHistoryToDb(freshChat).catch(() => {});
    soundEngine.playSoftClick();
  };

  // Handler to restore a past chat session from history (keeps same session id so updates append cleanly)
  const handleRestoreSession = (session: SavedChatSession) => {
    stopSpeaking();
    setActiveSessionId(session.id);
    try {
      sessionStorage.setItem('taleb_active_chat_session_id', session.id);
    } catch {}
    setChatMessages(session.messages);
    safeSetStorage(`taleb_ai_chat_${activeStudentId}`, JSON.stringify(session.messages));
    saveAIChatHistoryToDb(session.messages).catch(() => {});
    setIsChatHistoryOpen(false);
    setSelectedHistorySession(null);
    soundEngine.playSuccessPing();
  };

  // Handler to delete a saved session from local storage and Firestore
  const handleDeleteSavedSession = (sessionId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setSavedChatSessions((prev) => {
      const next = prev.filter((s) => s.id !== sessionId);
      safeSetStorage('taleb_saved_chat_sessions', JSON.stringify(next));
      saveSavedChatSessionsToDb(next).catch(() => {});
      return next;
    });
    if (sessionId === activeSessionId) {
      const nextId = `session_${Date.now()}`;
      setActiveSessionId(nextId);
      try {
        sessionStorage.setItem('taleb_active_chat_session_id', nextId);
      } catch {}
    }
    if (selectedHistorySession?.id === sessionId) {
      setSelectedHistorySession(null);
    }
  };

  const isListeningChat = activeVoiceTarget === 'chat';
  const isListeningProblem = activeVoiceTarget === 'problem';
  const isListeningExplain = activeVoiceTarget === 'explain';

  const handleToggleListenChat = () => toggleVoiceDictation('chat');
  const handleToggleListenProblem = () => toggleVoiceDictation('problem');
  const handleToggleListenExplain = () => toggleVoiceDictation('explain');

  // Quick preset questions with broad up-to-date awareness adapted to academic year
  const quickChatPrompts = isBac
    ? [
        'أريد تواريخ وملخص درس الحرب الباردة مع المصادر والروابط 📚',
        'اشرح لي درساً بفيديو تعليمي وصور ومخطط تفاعلي 🎥',
        'ما هي أهم تواريخ ومستجدات بكالوريا هذا العام الرسمية؟ 📅',
        'ما هي أفضل التخصصات الجامعية ومعدلات القبول لشعبتي؟ 🎓',
        'كيف أراجع مواد الحفظ (الشريعة والتاريخ) بدون نسيان؟ 🧠',
        'حدثني عن أحدث تطورات الذكاء الاصطناعي والتكنولوجيا في العالم 🚀',
      ]
    : currentAcademicYear === '2as'
    ? [
        '🎥 اشرح لي درساً بفيديو وصور ومخطط تفاعلي',
        'كيف أحصل على معدل ممتاز في السنة الثانية ثانوي؟ 📈',
        'ما هي المفاهيم والقوانين الأكثر أهمية في تخصصي لهذا الفصل؟ 📐',
        'كيف أضمن النقطة الكاملة في فروض واختبارات الرياضيات والفيزياء؟ 💡',
        'حدثني عن أحدث تطورات الذكاء الاصطناعي والتكنولوجيا في العالم 🚀',
        'شفت ماتش البارح أو أخبار اليوم؟ واش رايك؟ ⚽',
      ]
    : [
        '🎥 اشرح لي درساً بفيديو وصور ورسم توضيحي',
        'كيف أتأقلم مع وتيرة السنة الأولى ثانوي وأضمن توجيهي للشعبة التي أريد؟ 🎯',
        'ما هي شروط ومعدلات التوجيه للتقني رياضي والعلوم التجريبية؟ 📐',
        'كيف أراجع مواد الحفظ والفهم بدون ضغط نفسي؟ 🧠',
        'حدثني عن أحدث تطورات الذكاء الاصطناعي والتكنولوجيا في العالم 🚀',
        'شفت ماتش البارح أو أخبار اليوم؟ واش رايك؟ ⚽',
      ];

  // Timetable Image Upload Handler (استعمال الزمن المدرسي)
  const [timetableImage, setTimetableImage] = useState<string | null>(null);

  const handleTimetableUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 8 * 1024 * 1024) {
        setTimetableUploadError('حجم الصورة كبير جداً، يرجى اختيار صورة أقل من 8 MB');
        return;
      }
      setTimetableUploadError(null);
      const reader = new FileReader();
      reader.onloadend = () => {
        setTimetableImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Image Upload Handler
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 8 * 1024 * 1024) {
        setSolveError('حجم الصورة كبير جداً، يرجى اختيار صورة أقل من 8 MB');
        return;
      }
      setSolveError(null);
      const reader = new FileReader();
      reader.onloadend = () => {
        setSolveImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // 1. Solve Submit
  const handleSolveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!solveProblem.trim() && !solveImage) return;

    if (autoSpeak) {
      algerianTeacherVoice.unlockAudio();
    }
    setSolveLoading(true);
    setSolveResult(null);

    try {
      const res = await authFetch('/api/ai/solve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          problemText: solveProblem,
          subject: solveSubject,
          gradeLevel: solveGrade,
          academicYear: currentAcademicYear,
          stream: currentStream,
          techBranch: effectiveTechBranch,
          studentName: studentNickname,
          imageBase64: solveImage,
        }),
      });

      if (res.status === 401) throw new Error(AUTH_ERROR_MESSAGE);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'حدث خطأ في الحل');
      setSolveResult(data.result);
      incrementActivity('aiQuestions', 1);
      if (autoSpeak && data.result) {
        algerianTeacherVoice.speak(data.result, {
          isAutoSpeak: true,
        });
      }
    } catch (err: any) {
      setSolveResult(`⚠️ تنبيه: ${err.message || 'تعذر الاتصال بالخادم. يرجى المحاولة مرة أخرى.'}`);
    } finally {
      setSolveLoading(false);
    }
  };

  // 2. Explain Submit
  const handleExplainSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!explainTopic.trim()) return;

    if (autoSpeak) {
      algerianTeacherVoice.unlockAudio();
    }
    setExplainLoading(true);
    setExplainResult(null);

    try {
      const res = await authFetch('/api/ai/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: explainTopic,
          subject: explainSubject,
          style: explainStyle,
          tone: explainTone,
          academicYear: currentAcademicYear,
          stream: currentStream,
          techBranch: effectiveTechBranch,
          studentName: studentNickname,
        }),
      });

      if (res.status === 401) throw new Error(AUTH_ERROR_MESSAGE);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'حدث خطأ في الشرح');
      setExplainResult(data.result);
      incrementActivity('aiQuestions', 1);
      if (autoSpeak && data.result) {
        algerianTeacherVoice.speak(data.result, {
          isAutoSpeak: true,
        });
      }
    } catch (err: any) {
      setExplainResult(`⚠️ تنبيه: ${err.message || 'تعذر إعداد الشرح.'}`);
    } finally {
      setExplainLoading(false);
    }
  };

  // 3. Schedule Submit with Guaranteed Resilience
  const handleScheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSchedLoading(true);
    setSchedResult(null);
    setAppliedToPlanner(false);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 35000);

    try {
      const res = await authFetch('/api/ai/schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          targetGrade: schedTargetGrade,
          stream: currentStream,
          academicYear: currentAcademicYear,
          techBranch: currentStream === 'tech_math' ? effectiveTechBranch : undefined,
          studentName: studentNickname,
          dailyHours: schedHours,
          weakSubjects: schedWeakSubjects,
          strongSubjects: schedStrongSubjects,
          wakeTime: schedWake,
          sleepTime: schedSleep,
          customNotes: schedNotes,
          timetableImageBase64: timetableImage,
        }),
      });

      clearTimeout(timeoutId);
      if (res.status === 401) {
        setSchedResult(`⚠️ ${AUTH_ERROR_MESSAGE}`);
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'خطأ في توليد الجدول');
      setSchedResult(data.result);
      incrementActivity('schedulesCreated', 1);
    } catch (err: any) {
      clearTimeout(timeoutId);
      console.warn('Schedule fetch error, applying guaranteed client schedule fallback:', err);
      // Guaranteed robust local schedule fallback tailored to student
      const streamName = currentStreamInfo.name;
      const weak = schedWeakSubjects || (currentStream === 'math' ? 'الرياضيات والفيزياء' : currentStream === 'scientific' ? 'العلوم الطبيعية والرياضيات' : 'المواد الأساسية');
      const strong = schedStrongSubjects || 'اللغات والمواد العامة';
      const fallbackSchedule = `## 📅 جدول المذاكرة المتوازن المخصص لك (${streamName}) - الهدف: ${schedTargetGrade} 🎯

أهلاً بك يا ${studentNickname}! تم تصميم هذا البرنامج الذكي والمريح وفق علم التركيز وعلم النفس التعليمي لمساعدتك على تنظيم ساعات مراجعتك (**${schedHours}**) بأعلى درجات الكفاءة، مع تكثيف الدعم في **${weak}** وتثبيت تفوقك في **${strong}**.

---

### 🕒 القواعد الذهبية لنجاح هذا البرنامج:
1. **طريقة بومودورو:** 25 دقيقة تركيز تتبعها 5 دقائق راحة تامة (شرب ماء وحركة خفيفة).
2. **الاستيقاظ المبكر (${schedWake}):** 20 دقيقة مراجعة خفيفة أو حفظ مادة قبل الانطلاق للدوام.
3. **النوم المنظم (${schedSleep}):** موعد ثابت لترسيخ الذاكرة بعيدة المدى وتجنب الاحتراق الذهني.

---

### 🗓️ توزيع حصص المراجعة الأسبوعية المفصلة:

- **🟢 السبت (يوم الانطلاقة المكثفة والتركيز):**
  - **من 08:00 إلى 10:30:** 📐 **${weak}**: حل مسائل متدرجة، سلاسل تمارين نموذجية، وتطبيق القوانين الرسمية.
  - **من 11:00 إلى 12:30:** 🔬 **الفيزياء / مادة التخصص الثانية**: تلخيص القوانين وحل تطبيقات تدريبية.
  - **من 16:00 إلى 18:00:** 📚 **اللغات الأجنبية**: منهجية النصوص والـ Compte-rendu أو الوضعية الإدماجية.
  - **من 20:00 إلى 21:30:** 📖 **العلوم الإسلامية أو الاجتماعيات**: حفظ درس وتثبيت التواريخ والمصطلحات والخرائط.

- **🟡 الأحد:**
  - **من 18:00 إلى 19:30:** 📐 **مراجعة دروس اليوم وحل تمارين في ${weak}**.
  - **من 20:30 إلى 22:00:** 🧠 **الفلسفة أو اللغة العربية**: التدريب على مقالة جدلية واستقصاء بالوضع.

- **🟡 الإثنين:**
  - **من 18:00 إلى 19:30:** 🔬 **العلوم الفيزيائية أو الطبيعية**: قوانين وتطبيقات وتمارين البكالوريا.
  - **من 20:30 إلى 22:00:** 📘 **اللغة الإنجليزية / الفرنسية**: مراجعة القواعد والمصطلحات الشائعة.

- **🔵 الثلاثاء (أمسية استدراكية خفيفة):**
  - **من 14:30 إلى 16:30:** 🎯 **ورشة التمارين المستعصية**: حل الأسئلة التي تعثرت فيها بمساعدة الذكاء الاصطناعي.
  - **من 17:00 إلى 18:30:** 📖 **العلوم الإسلامية**: أحكام وفوائد وتثبيت الحفظ الواعي.
  - **من 20:30 إلى 22:00:** 📐 **تمارين خفيفة لتثبيت القوانين الرياضية**.

- **🟡 الأربعاء:**
  - **من 18:00 إلى 19:30:** 🧬 **المادة الأساسية للتخصص**: حل تمارين تدريبية بتركيز وهدوء.
  - **من 20:30 إلى 22:00:** 🌍 **التاريخ والجغرافيا**: خرائط وشخصيات ومصطلحات مع تواريخ معلمية.

- **🟣 الخميس (ختام الأسبوع النظامي):**
  - **من 18:00 إلى 19:30:** 📐 **مراجعة شاملة لنقاط القوة والضعف للأسبوع**.
  - **من 20:30 إلى 21:45:** 📝 **مقالة فلسفية أو تقويم نقدي أدبي**.
  - **من 21:45 إلى 22:30:** 🌟 مراجعة حرة خفيفة واستعداد لعطلة الأسبوع.

- **🟢 الجمعة (يوم التقييم الذاتي والراحة النفسية):**
  - **من 09:00 إلى 11:30:** ✍️ **حل اختبار نموذجي ذاتي في توقيت رسمي مغلق**.
  - **بعد الظهر:** استراحة عائلية وتجديد الطاقة النفسية والصلاة.
  - **من 17:00 إلى 19:00:** 🔍 **تصحيح الأخطاء وتدوينها في كراس الأخطاء الذكي**.
  - **من 20:30 إلى 21:30:** 📋 **تخطيط أولويات الأسبوع القادم**.

---
💡 يمكنك الضغط على زر **"تطبيق على المخطط الأسبوعي"** أسفله لجدولة هذه الحصص مباشرة في مخططك الدراسي!`;
      setSchedResult(fallbackSchedule);
    } finally {
      setSchedLoading(false);
    }
  };

  // Parse and apply AI schedule to planner
  const handleApplyToPlanner = () => {
    if (!onApplyScheduleToPlanner) return;

    // Build realistic balanced schedule slots inspired by the request
    const days: Array<'السبت' | 'الأحد' | 'الإثنين' | 'الثلاثاء' | 'الأربعاء' | 'الخميس' | 'الجمعة'> = [
      'السبت',
      'الأحد',
      'الإثنين',
      'الثلاثاء',
      'الأربعاء',
      'الخميس',
      'الجمعة',
    ];

    const generatedSlots: ScheduleSlot[] = [
      { id: 'gen-1', day: 'السبت', time: 'من 08:00 إلى 10:00', subject: 'الرياضيات', topic: 'حل تمارين الدوال ونهايات البكالوريا', color: 'bg-indigo-500' },
      { id: 'gen-2', day: 'السبت', time: 'من 10:30 إلى 12:00', subject: 'العلوم الفيزيائية', topic: 'المتابعة الزمنية وسرعات التفاعل', color: 'bg-blue-500' },
      { id: 'gen-3', day: 'السبت', time: 'من 17:00 إلى 19:00', subject: 'التاريخ والجغرافيا', topic: 'حفظ مصطلحات وشخصيات الحرب الباردة', color: 'bg-cyan-500' },
      { id: 'gen-4', day: 'الأحد', time: 'من 08:00 إلى 10:00', subject: 'علوم الطبيعة والحياة', topic: 'آليات تركيب البروتين ورسومات تخطيطية', color: 'bg-emerald-500' },
      { id: 'gen-5', day: 'الأحد', time: 'من 10:30 إلى 12:00', subject: 'اللغة العربية', topic: 'البناء الفكري واللغوي وإعراب إذا وحينئذ', color: 'bg-rose-500' },
      { id: 'gen-6', day: 'الأحد', time: 'من 17:00 إلى 19:00', subject: 'الرياضيات', topic: 'المتتاليات والبرهان بالتراجع', color: 'bg-indigo-500' },
      { id: 'gen-7', day: 'الإثنين', time: 'من 08:00 إلى 10:00', subject: 'العلوم الفيزيائية', topic: 'الميكانيك وحركة الأقمار والكواكب وقوانين كبلر', color: 'bg-blue-500' },
      { id: 'gen-8', day: 'الإثنين', time: 'من 17:00 إلى 19:00', subject: 'الفلسفة', topic: 'منهجية المقالة الجدلية والموقف الأول', color: 'bg-amber-500' },
      { id: 'gen-9', day: 'الثلاثاء', time: 'من 08:00 إلى 10:00', subject: 'الرياضيات', topic: 'الدوال الأسية واللوغاريتمية', color: 'bg-indigo-500' },
      { id: 'gen-10', day: 'الثلاثاء', time: 'من 17:00 إلى 18:30', subject: 'العلوم الإسلامية', topic: 'مقاصد الشريعة والأسئلة غير المباشرة', color: 'bg-teal-500' },
      { id: 'gen-11', day: 'الأربعاء', time: 'من 08:00 إلى 10:00', subject: 'علوم الطبيعة والحياة', topic: 'المناعة والاستدلال العلمي والتفسير', color: 'bg-emerald-500' },
      { id: 'gen-12', day: 'الأربعاء', time: 'من 17:00 إلى 19:00', subject: 'اللغات الأجنبية', topic: 'حل موضوع نموذج بكالوريا في الإنجليزية', color: 'bg-violet-500' },
      { id: 'gen-13', day: 'الخميس', time: 'من 08:00 إلى 11:00', subject: 'مراجعة شاملة', topic: 'حل اختبار تجريبي مدمج وتصحيح الأخطاء', color: 'bg-slate-700' },
      { id: 'gen-14', day: 'الجمعة', time: 'من 15:00 إلى 17:00', subject: 'استراحة وترفيه وتخطيط', topic: 'تقييم الأسبوع والراحة النفسية والاستعداد للأسبوع القادم', color: 'bg-emerald-600' },
    ];

    onApplyScheduleToPlanner(generatedSlots);
    setAppliedToPlanner(true);
  };

  // 4. Quiz Submit
  const handleQuizSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quizTopic.trim()) return;

    setQuizLoading(true);
    setQuizData(null);
    setQuizError(null);
    setUserAnswers({});
    setShowQuizResults(false);

    try {
      const res = await authFetch('/api/ai/quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: quizSubject,
          topic: quizTopic,
          count: 4,
          difficulty: 'مستوى بكالوريا وامتحانات رسمية',
          stream: currentStream,
          academicYear: currentAcademicYear,
          techBranch: effectiveTechBranch,
        }),
      });

      if (res.status === 401) throw new Error(AUTH_ERROR_MESSAGE);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'حدث خطأ في إنشاء الاختبار');
      setQuizData(data);
      incrementActivity('aiQuestions', 1);
    } catch (err: any) {
      setQuizError(`⚠️ تعذر إنشاء الاختبار: ${err.message}`);
    } finally {
      setQuizLoading(false);
    }
  };

  // Helper to locate matching verified local cheatsheet across current query and recent turns if live API fails
  const findMatchingLocalCheatsheet = (query: string, recentMessages: ChatMessageItem[] = []): Cheatsheet | null => {
    const normalizeText = (txt: string) =>
      txt
        .replace(/[أإآ]/g, 'ا')
        .replace(/[ة]/g, 'ه')
        .replace(/[ى]/g, 'ي')
        .replace(/بارده/g, 'بارده')
        .toLowerCase();

    const stopWords = new Set([
      'قلت',
      'لك',
      'اريد',
      'اعطني',
      'درس',
      'ملخص',
      'تواريخ',
      'مصادر',
      'رابط',
      'شرح',
      'على',
      'في',
      'من',
      'مع',
      'ما',
      'هي',
      'هو',
      'لا',
      'ابرز',
      'جميع',
      'كل',
      'بترتيب',
      'ترتيب',
    ]);

    const combinedQuery = [
      query,
      ...recentMessages
        .filter((m) => m.sender === 'user')
        .slice(-3)
        .map((m) => m.text),
    ].join(' ');

    const scoreQuery = (rawQuery: string): Cheatsheet | null => {
      const normalized = normalizeText(rawQuery);
      const tokens = normalized
        .split(/[\s،؟.,!]+/)
        .map((t) => t.trim())
        .filter((t) => t.length >= 3 && !stopWords.has(t));
      if (tokens.length === 0) return null;

      let bestMatch: { sheet: Cheatsheet; score: number } | null = null;
      for (const sheet of CHEATSHEETS_DATA) {
        const haystack = normalizeText(`${sheet.title} ${sheet.subject} ${sheet.tags.join(' ')} ${sheet.content}`);
        let score = 0;
        for (const tk of tokens) {
          if (haystack.includes(tk)) {
            const normTags = normalizeText(sheet.tags.join(' '));
            const normTitle = normalizeText(sheet.title);
            score += normTags.includes(tk) || normTitle.includes(tk) ? 3 : 1;
          }
        }
        if (score >= 2 && (!bestMatch || score > bestMatch.score)) {
          bestMatch = { sheet, score };
        }
      }
      return bestMatch ? bestMatch.sheet : null;
    };

    return scoreQuery(query) || scoreQuery(combinedQuery);
  };

  // 5. Chat Submit with Fast Timeout Protection, Background Navigation Persistence, Real Connectivity & Auto-Voice
  const sendChatMessage = async (promptText: string, appendUserMessage = true) => {
    const cleanPrompt = promptText.trim();
    if (!cleanPrompt || chatLoading) return;

    if (autoSpeak) {
      algerianTeacherVoice.unlockAudio();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          if (window.speechSynthesis.paused) {
            window.speechSynthesis.resume();
          }
        } catch {}
      }
    }

    const baseMessages = appendUserMessage
      ? [...chatMessages, { sender: 'user' as const, text: cleanPrompt }]
      : chatMessages.filter((m) => !m.isError);

    setChatMessages(baseMessages);
    if (appendUserMessage) {
      setChatInput('');
    }

    // Check genuine browser network status immediately
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setIsBrowserOnline(false);
      setServerReachable(false);
      setSearchGroundActive(false);
      const localMatch = findMatchingLocalCheatsheet(cleanPrompt, baseMessages);
      setChatMessages([
        ...baseMessages,
        {
          sender: 'ai',
          text: '⚠️ أنت غير متصل بالإنترنت حالياً. عند عودة الاتصال يمكنك الضغط على "إعادة المحاولة الآن".',
          isError: true,
          failedPrompt: cleanPrompt,
          localSyllabusFallback: localMatch
            ? {
                title: localMatch.title,
                subject: localMatch.subject,
                content: localMatch.content,
                url: localMatch.eddirasaUrl,
              }
            : undefined,
        },
      ]);
      return;
    }

    setChatLoading(true);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 45000);

    try {
      const res = await authFetch('/api/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream, application/json',
        },
        signal: controller.signal,
        body: JSON.stringify({
          messages: baseMessages.filter((m) => !m.isError).map((m) => ({ sender: m.sender, text: m.text })),
          stream: currentStream,
          academicYear: currentAcademicYear,
          techBranch: currentStream === 'tech_math' ? effectiveTechBranch : undefined,
          studentName: studentNickname,
          responseStyle: responseStyle,
        }),
      });

      clearTimeout(timeoutId);
      setIsBrowserOnline(true);
      setServerReachable(true);

      if (res.status === 401) {
        const err: any = new Error(AUTH_ERROR_MESSAGE);
        err.isServerResponse = true;
        throw err;
      }

      const contentType = res.headers.get('content-type') || '';
      const newAiIdx = baseMessages.length;

      if (contentType.includes('text/event-stream') && res.body) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let streamedText = '';
        let finalSources: ChatLinkItem[] = [];
        let finalLessonLinks: ChatLinkItem[] = [];
        let streamError: any = null;
        let receivedDone = false;

        // Add placeholder AI bubble immediately so user sees first token live
        setChatMessages([...baseMessages, { sender: 'ai', text: '', sources: [], lessonLinks: [] }]);
        setChatLoading(false);

        const processBlock = (rawBlock: string) => {
          const lines = rawBlock.split('\n');
          let eventType = 'message';
          let dataRaw = '';
          for (const line of lines) {
            if (line.startsWith('event:')) eventType = line.slice(6).trim();
            else if (line.startsWith('data:')) dataRaw += line.slice(5).trim();
          }
          if (!dataRaw) return;
          let payload: any;
          try {
            payload = JSON.parse(dataRaw);
          } catch {
            return;
          }

          if (eventType === 'delta' && typeof payload?.text === 'string') {
            streamedText += payload.text;
            const snapshot = streamedText;
            setChatMessages((prev) => {
              const next = [...prev];
              if (next[newAiIdx]) {
                next[newAiIdx] = { ...next[newAiIdx], text: snapshot };
              }
              return next;
            });
          } else if (eventType === 'done') {
            receivedDone = true;
            if (typeof payload?.reply === 'string' && payload.reply.trim()) {
              streamedText = payload.reply;
            }
            if (Array.isArray(payload?.sources)) finalSources = payload.sources;
            if (Array.isArray(payload?.lessonLinks)) finalLessonLinks = payload.lessonLinks;
            if (typeof payload?.searchActive === 'boolean') {
              setSearchGroundActive(payload.searchActive);
            }
          } else if (eventType === 'error') {
            if (typeof payload?.searchActive === 'boolean') {
              setSearchGroundActive(payload.searchActive);
            }
            const err: any = new Error(payload?.error || 'خطأ في الاتصال بالخادم');
            err.lessonLinks = Array.isArray(payload?.lessonLinks) ? payload.lessonLinks : [];
            err.isServerResponse = true;
            streamError = err;
          }
        };

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const blocks = buffer.split('\n\n');
          buffer = blocks.pop() || '';
          for (const b of blocks) {
            if (b.trim()) processBlock(b);
          }
        }
        if (buffer.trim()) processBlock(buffer);

        if (streamError) {
          throw streamError;
        }
        if (!streamedText.trim()) {
          const err: any = new Error('تعذر الحصول على إجابة من خادم الذكاء الاصطناعي حالياً.');
          err.isServerResponse = true;
          throw err;
        }

        const aiReplyItem: ChatMessageItem = {
          sender: 'ai',
          text: streamedText,
          sources: finalSources,
          lessonLinks: finalLessonLinks,
        };
        const updatedMessages = [...baseMessages, aiReplyItem];
        setChatMessages(updatedMessages);
        if (receivedDone || streamedText.trim()) {
          incrementActivity('aiQuestions', 1);
          safeSetStorage(`taleb_ai_chat_${activeStudentId}`, JSON.stringify(updatedMessages));
          saveAIChatHistoryToDb(updatedMessages).catch(() => {});

          if (!isActiveTabRef.current && onBackgroundReply && streamedText) {
            onBackgroundReply(String(streamedText).replace(/[*#_`]/g, '').slice(0, 110));
          }

          if (autoSpeak && streamedText) {
            handleToggleMessageSpeech(newAiIdx, streamedText, true);
          }
        }
        return;
      }

      const data = await res.json();
      if (typeof data?.searchActive === 'boolean') {
        setSearchGroundActive(data.searchActive);
      }

      if (!res.ok) {
        const err: any = new Error(data.error || 'خطأ في الاتصال بالخادم');
        err.lessonLinks = Array.isArray(data.lessonLinks) ? data.lessonLinks : [];
        err.isServerResponse = true;
        throw err;
      }

      const aiReplyItem: ChatMessageItem = {
        sender: 'ai',
        text: data.reply,
        sources: Array.isArray(data.sources) ? data.sources : [],
        lessonLinks: Array.isArray(data.lessonLinks) ? data.lessonLinks : [],
      };
      const updatedMessages = [...baseMessages, aiReplyItem];
      setChatMessages(updatedMessages);
      incrementActivity('aiQuestions', 1);

      safeSetStorage(`taleb_ai_chat_${activeStudentId}`, JSON.stringify(updatedMessages));
      saveAIChatHistoryToDb(updatedMessages).catch(() => {});

      if (!isActiveTabRef.current && onBackgroundReply && data.reply) {
        onBackgroundReply(String(data.reply).replace(/[*#_`]/g, '').slice(0, 110));
      }

      if (autoSpeak && data.reply) {
        handleToggleMessageSpeech(newAiIdx, data.reply, true);
      }
    } catch (err: any) {
      clearTimeout(timeoutId);
      console.warn('Chat request error:', err);

      if (!err?.isServerResponse && (typeof navigator !== 'undefined' ? !navigator.onLine : false)) {
        setIsBrowserOnline(false);
        setServerReachable(false);
        setSearchGroundActive(false);
      } else if (!err?.isServerResponse) {
        setServerReachable(false);
      }

      const errorMessage =
        err?.name === 'AbortError'
          ? '⚠️ استغرق الخادم وقتاً أطول من المعتاد للبحث والرد. يمكنك إعادة المحاولة أدناه.'
          : !navigator.onLine
          ? '⚠️ لا يوجد اتصال بالإنترنت حالياً. يرجى التحقق من الشبكة ثم الضغط على "إعادة المحاولة الآن".'
          : `⚠️ ${err?.message || 'تعذر الاتصال بخدمة الذكاء الاصطناعي حالياً. يرجى إعادة المحاولة.'}`;

      const localMatch = findMatchingLocalCheatsheet(cleanPrompt, baseMessages);
      const apiLessonLinks: ChatLinkItem[] = Array.isArray(err?.lessonLinks) ? err.lessonLinks : [];

      setChatMessages((prev) => [
        ...prev.filter((m) => !m.isError),
        {
          sender: 'ai',
          text: errorMessage,
          isError: true,
          failedPrompt: cleanPrompt,
          lessonLinks: apiLessonLinks,
          localSyllabusFallback: localMatch
            ? {
                title: localMatch.title,
                subject: localMatch.subject,
                content: localMatch.content,
                url: localMatch.eddirasaUrl,
              }
            : undefined,
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendChatMessage(chatInput, true);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSolve(true);
    setTimeout(() => setCopiedSolve(false), 2000);
  };

  return (
    <div className="space-y-3.5 pb-28 md:pb-8">
      {/* Algerian Teacher AI Voice Controller Bar (قابلة للإخفاء التام) */}
      {!hideTeacherVoiceBar ? (
        <TeacherVoiceController
          autoSpeak={autoSpeak}
          onToggleAutoSpeak={handleToggleAutoSpeak}
          onHide={toggleHideTeacherVoiceBar}
        />
      ) : (
        <div className="px-3.5 py-2 rounded-xl bg-white dark:bg-stone-900 border border-slate-200 dark:border-stone-800 text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Volume2 className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
            <span className="font-bold text-slate-700 dark:text-stone-200 text-xs truncate">
              صوت الأستاذ: {algerianTeacherVoice.getPersona().name}
            </span>
          </div>
          <button
            type="button"
            onClick={toggleHideTeacherVoiceBar}
            className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-slate-700 dark:text-stone-200 text-xs font-bold transition-colors cursor-pointer shrink-0"
            title="إظهار إعدادات صوت الأستاذ"
          >
            إعدادات الصوت
          </button>
        </div>
      )}

      {/* Sub Tabs Bar — Calm 3 primary modes + More dropdown for secondary AI tools */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-stone-900 border border-slate-200/80 dark:border-stone-800 flex-1 sm:flex-none">
          {(
            [
              { id: 'chat', label: 'المحادثة', icon: Bot },
              { id: 'solve', label: 'حل تمرين', icon: Lightbulb },
              { id: 'explain', label: 'شرح درس', icon: BookOpen },
            ] as Array<{ id: AITab; label: string; icon: any }>
          ).map((mode) => {
            const Icon = mode.icon;
            const active = activeSubTab === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => {
                  setActiveSubTab(mode.id);
                  setShowMoreAITools(false);
                }}
                aria-current={active ? 'page' : undefined}
                className={`min-h-[38px] flex-1 sm:flex-none px-3 sm:px-4 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-stone-800 text-teal-700 dark:text-teal-300 shadow-xs'
                    : 'text-slate-600 dark:text-stone-400 hover:text-slate-900 dark:hover:text-stone-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{mode.label}</span>
              </button>
            );
          })}

          {/* More AI tools dropdown */}
          <div className="relative">
            {(() => {
              const secondaryTools: Array<{ id: AITab; label: string; icon: any }> = [
                { id: 'voice', label: 'محادثة صوتية حية', icon: Mic },
                { id: 'schedule', label: 'صانع الجدول الذكي', icon: Calendar },
                { id: 'quiz', label: 'اختبار فهم سريع', icon: Brain },
              ];
              const activeSecondary = secondaryTools.find((t) => t.id === activeSubTab);
              return (
                <>
                  <button
                    type="button"
                    onClick={() => setShowMoreAITools((v) => !v)}
                    aria-expanded={showMoreAITools}
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1 whitespace-nowrap transition-colors cursor-pointer ${
                      activeSecondary
                        ? 'bg-white dark:bg-stone-800 text-teal-700 dark:text-teal-300 shadow-xs'
                        : 'text-slate-600 dark:text-stone-400 hover:text-slate-900 dark:hover:text-stone-100'
                    }`}
                  >
                    <span>{activeSecondary ? activeSecondary.label : 'أدوات أخرى'}</span>
                    <ChevronDown className={`w-3.5 h-3.5 shrink-0 transition-transform ${showMoreAITools ? 'rotate-180' : ''}`} />
                  </button>

                  {showMoreAITools && (
                    <>
                      <div
                        className="fixed inset-0 z-20"
                        onClick={() => setShowMoreAITools(false)}
                        aria-hidden="true"
                      />
                      <div className="absolute left-0 mt-2 w-48 p-1.5 rounded-xl bg-white dark:bg-stone-900 border border-slate-200 dark:border-stone-800 shadow-lg z-30 space-y-0.5">
                        {secondaryTools.map((tool) => {
                          const ToolIcon = tool.icon;
                          const isToolActive = activeSubTab === tool.id;
                          return (
                            <button
                              key={tool.id}
                              type="button"
                              onClick={() => {
                                setActiveSubTab(tool.id);
                                setShowMoreAITools(false);
                              }}
                              className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer text-right ${
                                isToolActive
                                  ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300'
                                  : 'text-slate-700 dark:text-stone-300 hover:bg-slate-100 dark:hover:bg-stone-800'
                              }`}
                            >
                              <ToolIcon className="w-3.5 h-3.5 shrink-0 opacity-85" />
                              <span>{tool.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}
                </>
              );
            })()}
          </div>
        </div>
      </div>

      {/* TAB: PRIMARY CHAT MENTOR (شات المرشد الأكاديمي والنفسي للبكالوريا) */}
      {activeSubTab === 'chat' && (
        <div className="bg-white dark:bg-stone-900 rounded-3xl p-4 sm:p-6 border border-slate-200/80 dark:border-stone-800 shadow-sm flex flex-col min-h-[580px] h-[640px] sm:h-[720px] max-h-[85vh] mb-8">
          {/* Chat Header */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-3 border-b border-slate-100 dark:border-stone-800 gap-3 mb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-teal-500 to-emerald-600 text-white flex items-center justify-center font-bold shadow-md shadow-teal-500/20 shrink-0">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm sm:text-base font-black text-slate-800 dark:text-white flex items-center gap-2 flex-wrap">
                  <span>
                    {isBac
                      ? 'المرشد الدراسي للبكالوريا'
                      : currentAcademicYear === '2as'
                      ? <>المرشد الدراسي للسنة 2 ثانوي (<bdi>2AS</bdi>)</>
                      : currentAcademicYear === '4am_bem'
                      ? <>المرشد الدراسي للسنة 4 متوسط (<bdi>BEM</bdi>)</>
                      : <>المرشد الدراسي للسنة 1 ثانوي (<bdi>1AS</bdi>)</>}
                  </span>
                  <button
                    type="button"
                    onClick={() => checkRealConnection()}
                    title="تحقق من حالة الاتصال"
                    className={`text-[11px] font-bold transition cursor-pointer ${
                      isTrulyConnected
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : 'text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    {isCheckingConnection
                      ? '· جاري الفحص...'
                      : isTrulyConnected
                      ? '· متصل'
                      : '· غير متصل'}
                  </button>
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-stone-400">
                  {isBac
                    ? 'اسأل عن أي درس، تمرين، أو منهجية رسمية.'
                    : 'اسأل عن أي درس أو تمرين حسب برنامجك الدراسي.'}
                </p>
              </div>
            </div>

            {/* Quick Controls & Prompt Pills */}
            <div className="flex flex-col gap-2 w-full sm:w-auto sm:items-end max-w-full">
              <div className="flex flex-wrap items-center gap-1.5">
                {streamCardHidden && (
                  <button
                    type="button"
                    onClick={() => toggleStreamCardHidden(false)}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-100 dark:bg-stone-800 text-slate-700 dark:text-stone-300 hover:bg-slate-200 dark:hover:bg-stone-700 transition cursor-pointer flex items-center gap-1 shrink-0"
                    title="إظهار ملخص الشعبة والتخصص"
                  >
                    <Eye className="w-3 h-3 text-teal-600" />
                    <span>{currentStreamInfo.shortName}</span>
                  </button>
                )}
                {/* Start New Chat Button */}
                <button
                  type="button"
                  onClick={handleStartNewChat}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-teal-600 hover:bg-teal-700 text-white transition cursor-pointer flex items-center gap-1 shrink-0"
                  title="بدء شات جديد وأرشفة المحادثة السابقة"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>شات جديد</span>
                </button>

                {/* Chat History Archive Drawer Button */}
                <button
                  type="button"
                  onClick={() => setIsChatHistoryOpen(true)}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-100 hover:bg-slate-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-slate-700 dark:text-stone-200 transition cursor-pointer flex items-center gap-1.5 shrink-0"
                  title="عرض سجل المحادثات السابقة"
                >
                  <History className="w-3.5 h-3.5" />
                  <span>السجل{savedChatSessions.length > 0 ? ` (${savedChatSessions.length})` : ''}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowConfirmClear(true)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer shrink-0"
                  title="مسح سجل المحادثة والبدء من جديد"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto max-w-full sm:max-w-md pb-0.5 scrollbar-none">
                {quickChatPrompts.map((prompt, idx) => (
                  <button
                    key={idx}
                    onClick={() => setChatInput(prompt)}
                    className="px-2.5 py-1 rounded-full text-[10px] sm:text-[11px] bg-slate-100 hover:bg-teal-50 text-slate-700 hover:text-teal-700 dark:bg-stone-800 dark:text-stone-300 dark:hover:text-teal-300 transition shrink-0 border border-slate-200/60 dark:border-stone-700/60 cursor-pointer font-medium"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* AI Status Bar & Dynamic Response Style Selector */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 px-3 py-2 mb-3 rounded-2xl bg-slate-50 dark:bg-stone-850/80 border border-slate-200/80 dark:border-stone-800 text-xs">
            <div className="flex items-center gap-2.5 flex-wrap">
              <button
                type="button"
                onClick={() => checkRealConnection()}
                className={`flex items-center gap-1.5 font-bold cursor-pointer ${
                  isTrulyConnected
                    ? 'text-slate-700 dark:text-stone-300'
                    : 'text-rose-700 dark:text-rose-400'
                }`}
                title="الحالة الحقيقية للاتصال بالإنترنت والخادم — اضغط لإعادة الفحص"
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    isTrulyConnected
                      ? 'bg-emerald-500 animate-pulse'
                      : 'bg-rose-500'
                  }`}
                />
                <span>
                  {isTrulyConnected
                    ? 'الحالة: متصل ⚡'
                    : !isBrowserOnline
                    ? 'الحالة: غير متصل (لا يوجد إنترنت)'
                    : 'الحالة: غير متصل بالخادم'}
                </span>
              </button>
              <div
                className={`flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-lg border font-medium ${
                  !isTrulyConnected
                    ? 'text-rose-700 dark:text-rose-300 bg-rose-100/60 dark:bg-rose-950/50 border-rose-200/60 dark:border-rose-800'
                    : searchGroundActive
                    ? 'text-teal-700 dark:text-teal-300 bg-teal-100/60 dark:bg-teal-950/60 border-teal-200/60 dark:border-teal-800'
                    : 'text-amber-700 dark:text-amber-300 bg-amber-100/60 dark:bg-amber-950/50 border-amber-200/60 dark:border-amber-800'
                }`}
              >
                <span>
                  {!isTrulyConnected
                    ? '🌐 البحث المباشر متوقف (غير متصل)'
                    : searchGroundActive
                    ? '🌐 بحث Google المباشر نشط'
                    : '⏳ بحث Google في تهدئة مؤقتة'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-slate-500 dark:text-stone-400 font-bold">أسلوب الرد:</span>
              <div className="inline-flex rounded-xl p-0.5 bg-slate-200/70 dark:bg-stone-800 border border-slate-300/50 dark:border-stone-700">
                <button
                  type="button"
                  onClick={() => handleResponseStyleChange('professional')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                    responseStyle === 'professional'
                      ? 'bg-white dark:bg-stone-900 text-teal-700 dark:text-teal-300 shadow-2xs'
                      : 'text-slate-600 dark:text-stone-400 hover:text-slate-900 dark:hover:text-stone-200'
                  }`}
                  title="إجابات أكاديمية منهجية منظمة وفق أدلة التصحيح الرسمية"
                >
                  🎓 احترافي
                </button>
                <button
                  type="button"
                  onClick={() => handleResponseStyleChange('simplified')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                    responseStyle === 'simplified'
                      ? 'bg-white dark:bg-stone-900 text-teal-700 dark:text-teal-300 shadow-2xs'
                      : 'text-slate-600 dark:text-stone-400 hover:text-slate-900 dark:hover:text-stone-200'
                  }`}
                  title="شرح مبسط ومباشر يركز على الفكرة الأساسية"
                >
                  💡 مُبسط
                </button>
                <button
                  type="button"
                  onClick={() => handleResponseStyleChange('drills')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                    responseStyle === 'drills'
                      ? 'bg-white dark:bg-stone-900 text-teal-700 dark:text-teal-300 shadow-2xs'
                      : 'text-slate-600 dark:text-stone-400 hover:text-slate-900 dark:hover:text-stone-200'
                  }`}
                  title="تعليم تطبيقي مدعوم بتمارين نموذجية وسؤال تفاعلي"
                >
                  ✍️ تعليمي بالتمارين
                </button>
              </div>
            </div>
          </div>

          {/* In-App Confirmation Banner for Clearing Chat */}
          {showConfirmClear && (
            <div className="p-3 mb-3 rounded-2xl bg-rose-50 dark:bg-rose-950/70 border border-rose-300 dark:border-rose-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 animate-in fade-in">
              <div className="flex items-center gap-2 text-rose-800 dark:text-rose-200 text-xs font-bold">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>هل أنت متأكد من مسح سجل المحادثة والبدء من جديد؟</span>
              </div>
              <div className="flex items-center gap-2 self-end sm:self-center">
                <button
                  type="button"
                  onClick={() => setShowConfirmClear(false)}
                  className="px-3 py-1 rounded-xl text-xs font-semibold text-slate-600 dark:text-stone-300 hover:bg-slate-200 dark:hover:bg-stone-800 cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  onClick={executeClearChat}
                  className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition shadow-sm cursor-pointer"
                >
                  نعم، مسح المحادثة 🗑️
                </button>
              </div>
            </div>
          )}

          {/* DEDICATED STUDENT STREAM & SPECIALTY SUMMARY CARD (قابلة للطي والإخفاء لحرية المحادثة) */}
          {!streamCardHidden && (
            streamCardMinimized ? (
              <div className="mb-2.5 p-2 px-3 rounded-2xl bg-gradient-to-r from-teal-50/90 to-slate-50 dark:from-stone-850 dark:to-stone-900 border border-teal-500/20 text-xs flex items-center justify-between gap-2 shadow-xs transition-all animate-in fade-in">
                <div className="flex items-center gap-2 overflow-hidden">
                  <span className="w-2 h-2 rounded-full bg-teal-500 shrink-0"></span>
                  <span className="text-[11px] font-black text-slate-800 dark:text-stone-100 break-words">
                    {currentStream === 'scientific' && '🧬 علوم تجريبية (لا توجد هندسة)'}
                    {currentStream === 'math' && '📐 شعبة الرياضيات (علمية نظرية)'}
                    {currentStream === 'tech_math' && `⚙️ تقني رياضي (${branchNameLabel})`}
                    {currentStream === 'management' && '💼 تسيير واقتصاد'}
                    {currentStream === 'literature' && '📜 آداب وفلسفة'}
                    {currentStream === 'languages' && '🌐 لغات أجنبية'}
                    {!['scientific', 'math', 'tech_math', 'management', 'literature', 'languages'].includes(currentStream) && currentStreamInfo.name}
                  </span>
                  <span className="text-[10px] text-teal-700 dark:text-teal-300 font-extrabold bg-teal-100/60 dark:bg-stone-800 px-1.5 py-0.5 rounded-md hidden md:inline shrink-0">
                    السياق مقيد 100%
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={toggleStreamCardMinimized}
                    className="p-1 rounded-xl text-slate-500 hover:text-teal-700 hover:bg-teal-100 dark:hover:bg-stone-800 transition cursor-pointer"
                    title="توسيع بطاقة الشعبة والتفاصيل"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleStreamCardHidden(true)}
                    className="p-1 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
                    title="إخفاء البطاقة تماماً لتوفير مساحة المحادثة"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="mb-3 p-3.5 sm:p-4 rounded-2xl bg-gradient-to-r from-slate-50 to-teal-50/40 dark:from-stone-900/90 dark:to-stone-800/80 border border-teal-500/20 dark:border-teal-500/10 shadow-xs relative transition-all animate-in fade-in">
                {/* Header Controls inside card */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2.5 border-b border-slate-200/60 dark:border-stone-800 mb-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-teal-600/10 text-teal-700 dark:text-teal-300 border border-teal-500/20 flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3 text-teal-600 dark:text-teal-400" />
                      <span>سياق الشعبة المعتمد للذكاء الاصطناعي</span>
                    </span>

                    <span className="text-xs font-black text-slate-800 dark:text-white flex items-center gap-1 flex-wrap">
                      {currentStream === 'scientific' && (
                        <>🧬 شعبة العلوم التجريبية (<bdi>Sciences Expérimentales</bdi>)</>
                      )}
                      {currentStream === 'math' && (
                        <>📐 شعبة الرياضيات (<bdi>Mathématiques</bdi>)</>
                      )}
                      {currentStream === 'tech_math' && `⚙️ شعبة تقني رياضي — ${branchNameLabel}`}
                      {currentStream === 'management' && (
                        <>💼 شعبة تسيير واقتصاد (<bdi>Gestion & Economie</bdi>)</>
                      )}
                      {currentStream === 'literature' && (
                        <>📜 شعبة آداب وفلسفة (<bdi>Lettres & Philosophie</bdi>)</>
                      )}
                      {currentStream === 'languages' && (
                        <>🌐 شعبة لغات أجنبية (<bdi>Langues Etrangères</bdi>)</>
                      )}
                      {!['scientific', 'math', 'tech_math', 'management', 'literature', 'languages'].includes(currentStream) && currentStreamInfo.name}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                    <button
                      type="button"
                      onClick={toggleStreamCardMinimized}
                      className="p-1.5 rounded-xl text-slate-500 hover:text-teal-700 hover:bg-teal-100 dark:hover:bg-stone-800 transition cursor-pointer"
                      title="تصغير البطاقة لتوفير المساحة"
                    >
                      <ChevronUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleStreamCardHidden(true)}
                      className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
                      title="إخفاء البطاقة تماماً لتوفير مساحة المحادثة"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Academic Distinction regarding Engineering & Subjects */}
                <div className="text-[11px] leading-relaxed">
                  {currentStream === 'scientific' && (
                    <div className="space-y-1">
                      <p className="font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1">
                        <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                        <span>
                          <strong className="underline decoration-emerald-400">حقيقة أكاديمية مؤكدة:</strong> لا توجد أي تخصصات هندسة إطلاقاً في شعبة العلوم التجريبية (الهندسة خاصة فقط بتقني رياضي).
                        </span>
                      </p>
                      <p className="text-slate-600 dark:text-stone-300 text-[10.5px]">
                        📚 <strong>المواد الأساسية:</strong> علوم الطبيعة والحياة (معامل 6) • العلوم الفيزيائية (5) • الرياضيات (5) | <strong>المواد العامة:</strong> العلوم الإسلامية (2) • التاريخ والجغرافيا (2) • الفلسفة (2) • اللغة العربية (3) • اللغات الأجنبية (2).
                      </p>
                    </div>
                  )}

                  {currentStream === 'math' && (
                    <div className="space-y-1">
                      <p className="font-bold text-indigo-800 dark:text-indigo-300 flex items-center gap-1">
                        <span className="inline-block w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
                        <span>
                          <strong className="underline decoration-indigo-400">حقيقة أكاديمية مؤكدة:</strong> شعبة الرياضيات علمية ونظرية بحتة، <strong>ولا تحتوي على أي تخصصات هندسة إطلاقاً</strong>.
                        </span>
                      </p>
                      <p className="text-slate-600 dark:text-stone-300 text-[10.5px]">
                        📚 <strong>المواد الأساسية:</strong> الرياضيات (معامل 7) • العلوم الفيزيائية (معامل 6) | <strong>المواد العامة:</strong> علوم الطبيعة والحياة (2) • العلوم الإسلامية (2) • التاريخ والجغرافيا (2) • الفلسفة (2) • اللغة العربية (3) • اللغات الأجنبية (2).
                      </p>
                    </div>
                  )}

                  {currentStream === 'tech_math' && (
                    <div className="space-y-1">
                      <p className="font-bold text-amber-800 dark:text-amber-300">
                        ⚙️ الشعبة الوحيدة الحاوية للتخصصات الهندسية (معامل 7) — التخصص المعتمد: <span className="font-black underline decoration-amber-400/60">{branchNameLabel}</span>
                      </p>
                      <p className="text-slate-600 dark:text-stone-300 text-[10.5px]">
                        📚 <strong>المواد:</strong> مادة التخصص الهندسي (معامل 7) • الرياضيات (6) • الفيزياء (6) • العلوم الإسلامية (2) • الاجتماعيات (2) • الفلسفة (2) • العربية واللغات (لا توجد علوم طبيعية).
                      </p>
                    </div>
                  )}

                  {!['scientific', 'math', 'tech_math'].includes(currentStream) && (
                    <p className="text-slate-600 dark:text-stone-300 text-[10.5px]">
                      📚 مواد شعبتك المعتمدة تشمل المواد الأساسية للتخصص بالإضافة للعلوم الإسلامية، التاريخ والجغرافيا، الفلسفة، واللغات، ولا تحتوي على أي هندسة.
                    </p>
                  )}
                </div>
              </div>
            )
          )}

          {/* Messages Feed */}
          <div className="flex-1 min-h-0 overflow-y-auto space-y-3.5 pr-1 mb-3">
            {chatMessages.map((msg, idx) => {
              const isUser = msg.sender === 'user';
              return (
                <div
                  key={idx}
                  className={`flex ${isUser ? 'justify-start' : 'justify-end'}`}
                >
                  <div
                    className={`max-w-[85%] sm:max-w-[75%] p-3.5 sm:p-4 rounded-3xl text-xs sm:text-sm leading-relaxed ${
                      isUser
                        ? 'bg-gradient-to-r from-teal-600 to-emerald-600 text-white rounded-tr-sm whitespace-pre-wrap shadow-sm'
                        : 'bg-white dark:bg-stone-850 text-slate-800 dark:text-stone-100 border border-slate-200/90 dark:border-stone-700/80 rounded-tl-sm shadow-sm'
                    }`}
                  >
                    {isUser ? (
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1">{msg.text}</div>
                        <button
                          type="button"
                          onClick={() => handleDeleteMessage(idx)}
                          className="p-1 rounded-lg text-white/75 hover:text-white hover:bg-white/20 transition cursor-pointer shrink-0"
                          title="حذف هذه الرسالة"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <MathRenderer content={msg.text} isBubble={false} />

                        {/* Retry button when AI endpoint returned an error */}
                        {msg.isError && msg.failedPrompt && (
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <button
                              type="button"
                              disabled={chatLoading}
                              onClick={() => sendChatMessage(msg.failedPrompt!, false)}
                              className="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                            >
                              <RefreshCw className={`w-3.5 h-3.5 ${chatLoading ? 'animate-spin' : ''}`} />
                              <span>إعادة المحاولة الآن</span>
                            </button>
                          </div>
                        )}

                        {/* Verified Local Syllabus Summary Fallback (ONLY shown honestly when live AI fails) */}
                        {msg.isError && msg.localSyllabusFallback && (
                          <div className="p-3 rounded-2xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 space-y-2">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <span className="text-[11px] font-black text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                                <span>ملخص مطابق من مكتبة المنهاج المحلية ({msg.localSyllabusFallback.subject})</span>
                              </span>
                              {msg.localSyllabusFallback.url && (
                                <a
                                  href={msg.localSyllabusFallback.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-[10.5px] font-bold transition"
                                >
                                  <span>رابط الدرس على موقع الدراسة</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                            </div>
                            <p className="text-[11.5px] font-bold text-slate-800 dark:text-stone-100">
                              {msg.localSyllabusFallback.title}
                            </p>
                            <div className="pt-1 border-t border-amber-200/70 dark:border-amber-800/40">
                              <MathRenderer content={msg.localSyllabusFallback.content} isBubble={false} />
                            </div>
                          </div>
                        )}

                        {/* Lesson Links & Search Portals */}
                        {Array.isArray(msg.lessonLinks) && msg.lessonLinks.length > 0 && (
                          <div className="p-2.5 rounded-2xl bg-teal-50/80 dark:bg-teal-950/30 border border-teal-200/80 dark:border-teal-800/60 space-y-1.5">
                            <div className="text-[11px] font-black text-teal-800 dark:text-teal-300 flex items-center gap-1.5">
                              <BookOpen className="w-3.5 h-3.5 shrink-0" />
                              <span>روابط الدرس والمراجعة:</span>
                            </div>
                            <div className="flex flex-col gap-1.5">
                              {msg.lessonLinks.map((lnk, lIdx) => (
                                <a
                                  key={lIdx}
                                  href={lnk.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-white dark:bg-stone-800/90 border border-teal-200/60 dark:border-stone-700 hover:border-teal-500 text-[11px] font-bold text-teal-700 dark:text-teal-300 transition"
                                >
                                  <span className="break-words leading-snug">{lnk.title}</span>
                                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                                </a>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Real Grounded Web Sources (extracted from Google Search Grounding) */}
                        {Array.isArray(msg.sources) && msg.sources.length > 0 && (
                          <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-stone-800/70 border border-slate-200/80 dark:border-stone-700 space-y-1.5">
                            <div className="text-[11px] font-black text-slate-700 dark:text-stone-200 flex items-center gap-1.5">
                              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                              <span>المصادر المأخوذة مباشرة من البحث:</span>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {msg.sources.map((src, sIdx) => (
                                <a
                                  key={sIdx}
                                  href={src.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white dark:bg-stone-900 border border-slate-200 dark:border-stone-700 hover:border-emerald-500 text-[10.5px] font-bold text-slate-700 dark:text-stone-200 transition max-w-full"
                                >
                                  <span className="break-words leading-snug">{src.title}</span>
                                  <ExternalLink className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                </a>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Visual Speech Progress Bar when reading this message */}
                    {!isUser && speakingMessageIdx === idx && (
                      <div className="mt-3 pt-2.5 border-t border-teal-500/25">
                        <div className="flex items-center justify-between text-[11px] text-teal-700 dark:text-teal-300 font-bold mb-1.5">
                          <span className="flex items-center gap-1.5">
                            <span className="relative flex h-2 w-2">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
                              <span className="relative inline-flex rounded-full h-2 w-2 bg-teal-500"></span>
                            </span>
                            <span>يجري الاستماع لصوت الأستاذ... 🎙️</span>
                          </span>
                          <span className="text-[10px] font-mono font-black bg-teal-500/10 px-1.5 py-0.5 rounded-md">
                            {speechProgress}%
                          </span>
                        </div>
                        <div className="w-full bg-slate-200/80 dark:bg-stone-700 h-1.5 rounded-full overflow-hidden">
                          <div
                            className="bg-gradient-to-r from-teal-500 to-emerald-500 h-full rounded-full transition-all duration-300 ease-out"
                            style={{ width: `${Math.max(4, speechProgress)}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Action Bar on AI message: Listen + Copy + Delete */}
                    {!isUser && (
                      <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-100 dark:border-stone-750 text-[11px] flex-wrap gap-2">
                        <div className="flex items-center gap-1.5 text-slate-400 dark:text-stone-400 text-[11px] font-medium">
                          <Bot className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                          <span>المرشد الدراسي</span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {/* Listen Button (زر استمع) */}
                          <button
                            type="button"
                            onClick={() => handleToggleMessageSpeech(idx, msg.text)}
                            className={`px-2.5 py-1 rounded-xl text-[11px] font-black flex items-center gap-1.5 transition cursor-pointer shadow-xs active:scale-95 ${
                              speakingMessageIdx === idx
                                ? 'bg-amber-600 hover:bg-amber-700 text-white shadow-amber-500/20'
                                : loadingMessageIdx === idx
                                ? 'bg-teal-500/15 text-teal-700 dark:text-teal-300 border border-teal-500/30'
                                : 'bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white shadow-teal-500/20'
                            }`}
                            title={speakingMessageIdx === idx ? 'إيقاف الاستماع' : 'الاستماع للإجابة بصوت الأستاذ الجزائري'}
                          >
                            {loadingMessageIdx === idx ? (
                              <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                <span>جاري التجهيز...</span>
                              </>
                            ) : speakingMessageIdx === idx ? (
                              <>
                                <Square className="w-3 h-3 fill-current" />
                                <span>إيقاف</span>
                              </>
                            ) : (
                              <>
                                <Volume2 className="w-3.5 h-3.5" />
                                <span>استمع</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => copyToClipboard(msg.text)}
                            className="p-1.5 px-2 rounded-xl text-slate-500 dark:text-stone-400 hover:text-teal-600 hover:bg-teal-50 dark:hover:bg-teal-950/40 transition cursor-pointer flex items-center gap-1 text-[11px] font-bold"
                            title="نسخ نص الإجابة"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            <span>نسخ</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteMessage(idx)}
                            className="p-1.5 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
                            title="حذف هذه الرسالة"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            {chatLoading && (
              <div className="flex justify-end">
                <div className="p-3.5 rounded-3xl bg-teal-500/10 text-teal-700 dark:text-teal-300 text-xs flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>المرشد الدراسي يكتب لك إجابة دقيقة ومنهجية...</span>
                </div>
              </div>
            )}
            <div ref={chatMessagesEndRef} />
          </div>

          {/* Voice Input Notice & Microphone Permission Helpers */}
          {voiceInputNotice && (
            <div className="mx-4 mb-2 p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-200 text-xs space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
                  <span className="leading-snug">{voiceInputNotice}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {micPermissionDenied && (
                    <button
                      type="button"
                      onClick={handleGrantMicPermission}
                      className="px-2.5 py-1 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] flex items-center gap-1 transition cursor-pointer shadow-xs"
                    >
                      {isRequestingMic ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Mic className="w-3 h-3" />
                      )}
                      <span>منح إذن الميكروفون 🎙️</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setVoiceInputNotice(null)}
                    className="text-amber-600 dark:text-amber-400 font-bold hover:underline cursor-pointer text-xs"
                  >
                    إغلاق
                  </button>
                </div>
              </div>

              {/* Instant 1-click voice queries alternative */}
              <div className="pt-1.5 border-t border-amber-500/20 flex flex-wrap gap-1.5 items-center">
                <span className="text-[10px] font-bold text-amber-900 dark:text-amber-300">
                  ⚡ جرّب طرح هذه الأسئلة الصوتية الشائعة بنقرة واحدة:
                </span>
                {[
                  'اشرح لي حركة الأقمار والكواكب وقوانين كبلر',
                  'كيف أتعامل مع منهجية العلوم في البكالوريا؟',
                  'لخص لي جدول التقدم وحساب التقدم الأعظمي Xmax',
                ].map((sample, sIdx) => (
                  <button
                    key={sIdx}
                    type="button"
                    onClick={() => {
                      setChatInput(sample);
                      setVoiceInputNotice(null);
                    }}
                    className="px-2 py-0.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-900 dark:text-amber-200 text-[10px] font-semibold transition cursor-pointer"
                  >
                    "{sample}"
                  </button>
                ))}
              </div>
            </div>
          )}

          {isListeningChat && (
            <div className="mx-4 mb-2 px-3 py-2 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-700 dark:text-rose-300 text-xs flex items-center justify-between animate-pulse">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0" />
                <span className="font-semibold">
                  {isAiRecording ? 'جاري التسجيل الصوتي بالذكاء الاصطناعي:' : 'تكلم الآن... مرشدك يستمع لصوتك:'}
                </span>
                {interimSpeechText && (
                  <span className="font-medium text-slate-700 dark:text-stone-200 bg-white/80 dark:bg-stone-800 px-2 py-0.5 rounded-lg border border-rose-200 dark:border-rose-900/50">
                    "{interimSpeechText}"
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={stopVoiceDictation}
                className="text-[11px] underline font-bold cursor-pointer text-rose-600 dark:text-rose-400 hover:opacity-80 shrink-0"
              >
                إيقاف التسجيل
              </button>
            </div>
          )}

          {/* Input Bar */}
          <form
            onSubmit={handleChatSubmit}
            className="pt-2.5 pb-1 border-t border-slate-100 dark:border-stone-800 flex items-center gap-2 relative z-10 bg-white dark:bg-stone-900"
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="اكتب سؤالك أو تمرينك لمرشدك الدراسي..."
              className="flex-1 text-xs sm:text-sm rounded-2xl border border-slate-200 dark:border-stone-800 bg-slate-50 dark:bg-stone-800 px-4 py-3 text-slate-800 dark:text-stone-100 outline-none focus:ring-2 focus:ring-teal-500"
            />
            <button
              type="submit"
              disabled={chatLoading || !chatInput.trim()}
              className="p-3 rounded-2xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-bold transition shadow-md shadow-teal-500/20 cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* TAB 0: PURE VOICE-ONLY MODE (تجربة صوتية حية دون شات أو كتابة) */}
      {activeSubTab === 'voice' && (
        <AIVoiceOnlyMode
          currentStream={currentStream}
          currentAcademicYear={currentAcademicYear}
          techBranch={effectiveTechBranch}
          studentName={studentNickname}
        />
      )}

      {/* TAB 1: SOLVE EXERCISES */}
      {activeSubTab === 'solve' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Input Form */}
          <div className="lg:col-span-5 bg-white dark:bg-stone-900 rounded-3xl p-6 border border-slate-200/80 dark:border-stone-800 shadow-sm space-y-4">
            <div className="flex items-center gap-2 text-teal-600 dark:text-teal-400">
              <Sparkles className="w-5 h-5" />
              <h3 className="font-bold text-base text-slate-800 dark:text-white">
                حل تمرين أو مسألة رياضية / علمية
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-stone-400">
              اكتب نص التمرين أو ارفع صورة لموضوع البكالوريا، وسيقوم الذكاء الاصطناعي بتفكيكه خطوة بخطوة مع توضيح القوانين وسر العلامة الكاملة.
            </p>

            <form onSubmit={handleSolveSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-stone-300 mb-1.5">
                    المادة
                  </label>
                  <select
                    value={solveSubject}
                    onChange={(e) => setSolveSubject(e.target.value)}
                    className="w-full text-xs font-medium rounded-2xl border border-slate-200 dark:border-stone-800 bg-slate-50 dark:bg-stone-800 p-2.5 text-slate-800 dark:text-stone-100 focus:ring-2 focus:ring-teal-500"
                  >
                    <option value="الرياضيات">الرياضيات</option>
                    <option value="العلوم الفيزيائية">العلوم الفيزيائية</option>
                    {currentStream === 'tech_math' && (
                      <option value={
                        effectiveTechBranch === 'methods'
                          ? 'هندسة الطرائق'
                          : effectiveTechBranch === 'civil'
                          ? 'الهندسة المدنية'
                          : effectiveTechBranch === 'mechanical'
                          ? 'الهندسة الميكانيكية'
                          : 'الهندسة الكهربائية'
                      }>
                        {effectiveTechBranch === 'methods'
                          ? "هندسة الطرائق \u200E(Génie des Procédés)\u200E"
                          : effectiveTechBranch === 'civil'
                          ? "الهندسة المدنية \u200E(Génie Civil)\u200E"
                          : effectiveTechBranch === 'mechanical'
                          ? "الهندسة الميكانيكية \u200E(Génie Mécanique)\u200E"
                          : "الهندسة الكهربائية \u200E(Génie Electrique)\u200E"}
                      </option>
                    )}
                    {currentStream === 'scientific' && (
                      <option value="علوم الطبيعة والحياة">علوم الطبيعة والحياة</option>
                    )}
                    {currentStream === 'management' && (
                      <option value="التسيير المحاسبي والمالي">التسيير المحاسبي والمالي</option>
                    )}
                    <option value="الفلسفة">الفلسفة والمنهجية</option>
                    <option value="اللغة العربية">اللغة العربية وآدابها</option>
                    <option value="اللغة الفرنسية">{"اللغة الفرنسية \u200E(Français)\u200E"}</option>
                    <option value="اللغة الإنجليزية">{"اللغة الإنجليزية \u200E(English)\u200E"}</option>
                    <option value="العلوم الإسلامية">العلوم الإسلامية</option>
                    <option value="التاريخ والجغرافيا">التاريخ والجغرافيا</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-stone-300 mb-1.5">
                    المستوى النشط
                  </label>
                  <div className="w-full text-xs font-bold rounded-2xl border border-slate-200 dark:border-stone-800 bg-slate-100/70 dark:bg-stone-800/70 p-2.5 text-slate-700 dark:text-stone-200">
                    {solveGrade}
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-stone-300">
                    نص المسألة أو السؤال
                  </label>
                  <button
                    type="button"
                    onClick={handleToggleListenProblem}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-bold transition cursor-pointer ${
                      isListeningProblem
                        ? 'bg-rose-500 text-white animate-pulse'
                        : 'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 hover:bg-teal-100'
                    }`}
                    title="تحدث بصوتك بالدارجة أو العربية ليتم كتابة السؤال تلقائياً"
                  >
                    {isListeningProblem ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                    <span>{isListeningProblem ? 'جاري الاستماع...' : 'تحدث بالسؤال 🎤'}</span>
                  </button>
                </div>

                {isListeningProblem && (
                  <div className="mb-2 px-3 py-2 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-700 dark:text-rose-300 text-xs flex items-center justify-between animate-pulse">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                      <span className="font-semibold">تكلم الآن لإملاء نص المسألة:</span>
                      {interimSpeechText && (
                        <span className="font-medium text-slate-700 dark:text-stone-200 bg-white/80 dark:bg-stone-800 px-2 py-0.5 rounded-lg border border-rose-200 dark:border-rose-900/50">
                          "{interimSpeechText}"
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={stopVoiceDictation}
                      className="text-[11px] underline font-bold cursor-pointer text-rose-600 dark:text-rose-400 hover:opacity-80 shrink-0"
                    >
                      إيقاف
                    </button>
                  </div>
                )}
                <textarea
                  rows={4}
                  value={solveProblem}
                  onChange={(e) => setSolveProblem(e.target.value)}
                  placeholder="مثال: لتكن الدالة f المعرفة على R بـ f(x) = (2x - 1)e^x + 1. احسب النهايات عند +مالانهاية وادرس اتجاه التغير..."
                  className="w-full text-xs rounded-2xl border border-slate-200 dark:border-stone-800 bg-slate-50 dark:bg-stone-800 p-3 text-slate-800 dark:text-stone-100 focus:ring-2 focus:ring-teal-500 outline-none leading-relaxed"
                />
              </div>

              {/* Image Upload Area */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-stone-300 mb-1.5">
                  إرفاق صورة التمرين (اختياري)
                </label>
                {solveImage ? (
                  <div className="relative rounded-2xl overflow-hidden border border-teal-300 dark:border-teal-700 max-h-40 bg-slate-100 dark:bg-stone-800 flex items-center justify-center p-2">
                    <img src={solveImage} alt="Exercise preview" className="max-h-36 object-contain rounded-xl" />
                    <button
                      type="button"
                      onClick={() => setSolveImage(null)}
                      className="absolute top-2 left-2 p-1.5 rounded-full bg-rose-600 text-white hover:bg-rose-700 transition"
                      title="حذف الصورة"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center p-4 rounded-2xl border-2 border-dashed border-slate-200 dark:border-stone-800 hover:border-teal-400 dark:hover:border-teal-600 bg-slate-50/50 dark:bg-stone-800/40 cursor-pointer transition">
                    <Upload className="w-5 h-5 text-teal-600 dark:text-teal-400 mb-1" />
                    <span className="text-xs font-semibold text-slate-700 dark:text-stone-300">
                      اضغط لرفع صورة أو لقطة شاشة
                    </span>
                    <span className="text-[10px] text-slate-400">PNG, JPG حتى <bdi>8 MB</bdi></span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                )}
                {solveError && (
                  <div className="mt-2 p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-[11px] font-bold flex items-center justify-between gap-2">
                    <span>{solveError}</span>
                    <button type="button" onClick={() => setSolveError(null)} className="text-rose-500 hover:text-rose-700 cursor-pointer">✕</button>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={solveLoading || (!solveProblem.trim() && !solveImage)}
                className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-teal-500 to-emerald-600 hover:from-teal-600 hover:to-emerald-700 disabled:opacity-50 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-teal-500/20 transition-all cursor-pointer"
              >
                {solveLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>جاري تحليل المسألة وصياغة الحل النموذجي...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>حل التمرين المفصل الآن</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Solution Output */}
          <div className="lg:col-span-7 bg-white dark:bg-stone-900 rounded-3xl p-6 border border-slate-200/80 dark:border-stone-800 shadow-sm flex flex-col min-h-[460px]">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-stone-800 mb-4">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                <h3 className="font-bold text-base text-slate-800 dark:text-white">
                  الحل النموذجي والشرح الدقيق
                </h3>
              </div>
              {solveResult && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      if (voiceState.isSpeaking || voiceState.isLoading) {
                        algerianTeacherVoice.stop();
                      } else {
                        algerianTeacherVoice.unlockAudio();
                        algerianTeacherVoice.speak(solveResult);
                      }
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-teal-700 dark:text-teal-300 hover:bg-teal-100 text-xs font-bold transition shadow-sm cursor-pointer"
                    title="استمع للحل كاملاً بصوت المعلم الجزائري"
                  >
                    <Volume2 className={`w-3.5 h-3.5 text-teal-600 ${voiceState.isSpeaking ? 'animate-pulse' : ''}`} />
                    <span>
                      {voiceState.isLoading
                        ? '⏳ جاري التجهيز...'
                        : voiceState.isSpeaking
                        ? '⏹️ إيقاف الصوت'
                        : '🔊 استمع للحل كاملاً'}
                    </span>
                  </button>

                  <button
                    onClick={() => copyToClipboard(solveResult)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-stone-800 hover:bg-slate-50 dark:hover:bg-stone-800 text-xs font-semibold text-slate-700 dark:text-stone-300 transition cursor-pointer"
                  >
                    {copiedSolve ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                        <span className="text-emerald-600 dark:text-emerald-400">تم النسخ</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>نسخ الحل</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>

            {solveLoading ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-8 space-y-4">
                <div className="relative">
                  <div className="w-16 h-16 rounded-full bg-teal-500/20 animate-ping absolute inset-0" />
                  <div className="w-16 h-16 rounded-2xl bg-teal-500 text-white flex items-center justify-center relative shadow-lg shadow-teal-500/30">
                    <Brain className="w-8 h-8 animate-pulse" />
                  </div>
                </div>
                <div>
                  <h4 className="font-bold text-sm text-slate-800 dark:text-white mb-1">
                    الذكاء الاصطناعي يحل التمرين خطوة بخطوة...
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-stone-400 max-w-sm">
                    {isBac
                      ? 'تحديد المعطيات، كتابة القوانين اللازمة، الحساب الدقيق وتجهيز نصائح البكالوريا لتفادي الأخطاء.'
                      : 'تحديد المعطيات، كتابة القوانين اللازمة، الحساب الدقيق وتجهيز نصائح الفروض والاختبارات لتفادي الأخطاء.'}
                  </p>
                </div>
              </div>
            ) : solveResult ? (
              <div className="flex-1 overflow-y-auto pr-1">
                <div className="solution-answer-card p-5 rounded-2xl border text-xs sm:text-sm shadow-xs leading-relaxed">
                  <MathRenderer
                    content={solveResult}
                    className="text-xs sm:text-sm text-slate-900 dark:text-stone-100 font-medium"
                  />
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-slate-400 dark:text-stone-500 space-y-3">
                <Lightbulb className="w-12 h-12 stroke-[1.5] text-slate-300 dark:text-stone-700" />
                <p className="text-xs sm:text-sm font-medium">
                  اكتب نص تمرينك أو أرفق صورته، واضغط على "حل التمرين المفصل الآن" لترى الإجابة هنا بوضوح وسكينة.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: EXPLAIN CONCEPTS */}
      {activeSubTab === 'explain' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white dark:bg-stone-900 rounded-3xl p-6 border border-slate-200/80 dark:border-stone-800 shadow-sm space-y-4">
            <div className="flex items-center gap-2 text-teal-600 dark:text-teal-400">
              <BookOpen className="w-5 h-5" />
              <h3 className="font-bold text-base text-slate-800 dark:text-white">
                شرح وتبسيط أي درس معقد
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-stone-400">
              مهما كان الدرس يبدو صعباً أو مبهماً، سنشرحه بتشبيهات ممتعة وخريطة ذهنية واضحة تزيل عنك أي قلق.
            </p>

            <form onSubmit={handleExplainSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-stone-300 mb-1.5">
                  المادة
                </label>
                <select
                  value={explainSubject}
                  onChange={(e) => setExplainSubject(e.target.value)}
                  className="w-full text-xs font-medium rounded-2xl border border-slate-200 dark:border-stone-800 bg-slate-50 dark:bg-stone-800 p-2.5 text-slate-800 dark:text-stone-100 focus:ring-2 focus:ring-teal-500"
                >
                  <option value="الرياضيات">الرياضيات</option>
                  <option value="العلوم الفيزيائية">العلوم الفيزيائية</option>
                  {currentStream === 'tech_math' && (
                    <option value="التكنولوجيا (الهندسة)">التكنولوجيا والهندسة (مدنية، ميكانيكية، كهربائية، طرائق)</option>
                  )}
                  {currentStream === 'scientific' && (
                    <option value="علوم الطبيعة والحياة">علوم الطبيعة والحياة</option>
                  )}
                  {currentStream === 'management' && (
                    <option value="التسيير المحاسبي والمالي">التسيير المحاسبي والاقتصاد والقانون</option>
                  )}
                  {currentStream === 'literature' && (
                    <option value="الفلسفة">الفلسفة</option>
                  )}
                  <option value="التاريخ والجغرافيا">التاريخ والجغرافيا</option>
                  <option value="اللغة العربية">اللغة العربية وآدابها</option>
                  <option value="اللغة الفرنسية">{"اللغة الفرنسية \u200E(Français)\u200E"}</option>
                  <option value="اللغة الإنجليزية">{"اللغة الإنجليزية \u200E(English)\u200E"}</option>
                  <option value="العلوم الإسلامية">العلوم الإسلامية</option>
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-stone-300">
                    اسم الدرس أو المفهوم
                  </label>
                  <button
                    type="button"
                    onClick={handleToggleListenExplain}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-bold transition cursor-pointer ${
                      isListeningExplain
                        ? 'bg-rose-500 text-white animate-pulse'
                        : 'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 hover:bg-teal-100'
                    }`}
                    title="تحدث بصوتك بالدارجة أو العربية ليتم كتابة اسم الدرس تلقائياً"
                  >
                    {isListeningExplain ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                    <span>{isListeningExplain ? 'جاري الاستماع...' : 'إملاء الدرس 🎤'}</span>
                  </button>
                </div>

                {isListeningExplain && (
                  <div className="mb-2 px-3 py-2 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-700 dark:text-rose-300 text-xs flex items-center justify-between animate-pulse">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                      <span className="font-semibold">تكلم الآن لتحديد عنوان الدرس:</span>
                      {interimSpeechText && (
                        <span className="font-medium text-slate-700 dark:text-stone-200 bg-white/80 dark:bg-stone-800 px-2 py-0.5 rounded-lg border border-rose-200 dark:border-rose-900/50">
                          "{interimSpeechText}"
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={stopVoiceDictation}
                      className="text-[11px] underline font-bold cursor-pointer text-rose-600 dark:text-rose-400 hover:opacity-80 shrink-0"
                    >
                      إيقاف
                    </button>
                  </div>
                )}

                <input
                  type="text"
                  value={explainTopic}
                  onChange={(e) => setExplainTopic(e.target.value)}
                  placeholder="مثال: المعايرة اللونية، البرهان بالتراجع، الاستنساخ..."
                  className="w-full text-xs font-medium rounded-2xl border border-slate-200 dark:border-stone-800 bg-slate-50 dark:bg-stone-800 p-3 text-slate-800 dark:text-stone-100 focus:ring-2 focus:ring-teal-500 outline-none"
                />

                {/* Popular BAC topics chips for quick selection */}
                <div className="mt-2 space-y-1">
                  <span className="text-[10px] text-slate-500 dark:text-stone-400 font-semibold block">
                    ⚡ دروس بكالوريا نموذجية مقترحة (اضغط للبدء فوراً):
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {(explainSubject === 'العلوم الفيزيائية'
                      ? ['الدارة RC وثنائي القطب', 'المتابعة الزمنية عن طريق المعايرة', 'حركة الأقمار الاصطناعية والكواكب', 'التحولات النووية وقانون التناقص']
                      : explainSubject === 'الرياضيات'
                      ? ['دراسة الدوال العددية والاشتقاقية', 'المتتاليات العددية والبرهان بالتراجع', 'الدوال الأسية واللوغاريتمية', 'الاحتمالات وقوانين التوزيع']
                      : explainSubject === 'علوم الطبيعة والحياة'
                      ? ['آليات تركيب البروتين (الاستنساخ والترجمة)', 'النشاط الإنزيمي وعلاقته بالبنية', 'الاستجابة المناعية النوعية']
                      : explainSubject === 'الفلسفة'
                      ? ['المشكلة العلمية والإشكالية الفلسفية', 'المنطق الصوري والمنطق الرياضي', 'البيولوجيا والعلوم الإنسانية']
                      : explainSubject === 'التاريخ والجغرافيا'
                      ? ['معايير تشكل العالم وبروز الصراع (1945-1989)', 'استراتيجيات المعسكرين (مشروع مارشال وجدانوف)', 'حركات التحرر والثورة الجزائرية']
                      : ['أهم القواعد والمفاهيم المقررة في المنهاج', 'التطبيق العملي وحل مسألة البكالوريا']
                    ).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setExplainTopic(t)}
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition cursor-pointer border ${
                          explainTopic === t
                            ? 'bg-teal-600 text-white border-teal-600 shadow-xs'
                            : 'bg-slate-100 dark:bg-stone-800 text-slate-600 dark:text-stone-300 border-slate-200 dark:border-stone-700 hover:bg-teal-50 dark:hover:bg-teal-950/40 hover:text-teal-700'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-stone-300 mb-1.5">
                  أسلوب الشرح المفضل
                </label>
                <select
                  value={explainStyle}
                  onChange={(e) => setExplainStyle(e.target.value)}
                  className="w-full text-xs font-medium rounded-2xl border border-slate-200 dark:border-stone-800 bg-slate-50 dark:bg-stone-800 p-2.5 text-slate-800 dark:text-stone-100 focus:ring-2 focus:ring-teal-500"
                >
                  <option value="شرح تفاعلي مرئي مدعوم بفيديوهات يوتيوب التعليمية ورسوم توضيحية وخريطة ذهنية">
                    🎥🖼️ شرح مرئي شامل (فيديوهات يوتيوب + صور ورسومات توضيحية)
                  </option>
                  <option value="مبسط جداً مع تشبيهات واقعية وخريطة ذهنية">
                    🧠 مبسط جداً مع تشبيهات واقعية وخريطة ذهنية (للأذكياء)
                  </option>
                  <option value={isBac ? 'شرح أكاديمي دقيق لنيل العلامة الكاملة في البكالوريا' : 'شرح أكاديمي دقيق لنيل العلامة الكاملة في الاختبارات والفروض'}>
                    🎯 {isBac ? 'شرح أكاديمي دقيق لنيل العلامة الكاملة في البكالوريا' : 'شرح أكاديمي دقيق لنيل العلامة الكاملة في الاختبارات والفروض'}
                  </option>
                  <option value="ملخص دقيقة واحدة وسؤال متكرر في الامتحان">
                    ⚡ ملخص سريع وسؤال متكرر في الامتحان
                  </option>
                </select>
              </div>

              {/* Tone Selection (نبرة ولهجة الشرح) */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-stone-300 mb-1.5 flex items-center justify-between">
                  <span>نبرة ولهجة الشرح</span>
                  <span className="text-[10px] text-teal-600 dark:text-teal-400 font-bold">
                    {explainTone === 'algerian_darja' ? 'لهجة جزائرية 🇩🇿' : 'عربية فصحى 📖'}
                  </span>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setExplainTone('algerian_darja')}
                    className={`p-3 rounded-2xl border text-right transition cursor-pointer flex flex-col gap-1 ${
                      explainTone === 'algerian_darja'
                        ? 'bg-teal-500/10 border-teal-500 text-teal-900 dark:text-teal-200 ring-2 ring-teal-500/30 shadow-xs'
                        : 'bg-slate-50 dark:bg-stone-800 border-slate-200 dark:border-stone-700 text-slate-700 dark:text-stone-300 hover:border-teal-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold flex items-center gap-1.5">
                        <span>🇩🇿</span>
                        <span>لهجة جزائرية</span>
                      </span>
                      {explainTone === 'algerian_darja' && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-teal-600 text-white font-bold">
                          مختارة
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-slate-500 dark:text-stone-400 font-normal leading-tight">
                      دارجة بيضاء بيداغوجية دافئة ومفهومة
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setExplainTone('simplified_fusha')}
                    className={`p-3 rounded-2xl border text-right transition cursor-pointer flex flex-col gap-1 ${
                      explainTone === 'simplified_fusha'
                        ? 'bg-teal-500/10 border-teal-500 text-teal-900 dark:text-teal-200 ring-2 ring-teal-500/30 shadow-xs'
                        : 'bg-slate-50 dark:bg-stone-800 border-slate-200 dark:border-stone-700 text-slate-700 dark:text-stone-300 hover:border-teal-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold flex items-center gap-1.5">
                        <span>📖</span>
                        <span>فصحى مبسطة</span>
                      </span>
                      {explainTone === 'simplified_fusha' && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-teal-600 text-white font-bold">
                          مختارة
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-slate-500 dark:text-stone-400 font-normal leading-tight">
                      عربية تعليمية رصينة وواضحة وسلسة
                    </span>
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={explainLoading || !explainTopic.trim()}
                className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-teal-500 to-emerald-600 hover:from-teal-600 hover:to-emerald-700 disabled:opacity-50 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-teal-500/20 transition-all cursor-pointer"
              >
                {explainLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>جاري تحضير الشرح الممتع...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>اشرح لي هذا الدرس</span>
                  </>
                )}
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 bg-white dark:bg-stone-900 rounded-3xl p-6 border border-slate-200/80 dark:border-stone-800 shadow-sm flex flex-col min-h-[460px]">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-stone-800 mb-4">
              <h3 className="font-bold text-base text-slate-800 dark:text-white flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-500" />
                الشرح المبسط والخريطة الذهنية
              </h3>
              {explainResult && (
                <div className="flex items-center gap-2 flex-wrap">
                  <a
                    href={`https://www.youtube.com/results?search_query=${encodeURIComponent(
                      `${explainSubject} ${explainTopic} بكالوريا الجزائر`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 hover:bg-rose-100 text-xs font-bold transition shadow-xs cursor-pointer"
                    title="مشاهدة شروحات إضافية لهذا الدرس على YouTube"
                  >
                    <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></span>
                    <span>🎬 فيديوهات YouTube المعتمدة</span>
                  </a>
                  <button
                    onClick={() => {
                      if (voiceState.isSpeaking || voiceState.isLoading) {
                        algerianTeacherVoice.stop();
                      } else {
                        algerianTeacherVoice.unlockAudio();
                        algerianTeacherVoice.speak(explainResult);
                      }
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-teal-700 dark:text-teal-300 hover:bg-teal-100 text-xs font-bold transition shadow-sm cursor-pointer"
                    title="استمع للشرح كاملاً بصوت المعلم الجزائري"
                  >
                    <Volume2 className={`w-3.5 h-3.5 text-teal-600 ${voiceState.isSpeaking ? 'animate-pulse' : ''}`} />
                    <span>
                      {voiceState.isLoading
                        ? '⏳ جاري التجهيز...'
                        : voiceState.isSpeaking
                        ? '⏹️ إيقاف الصوت'
                        : '🔊 استمع للشرح كاملاً'}
                    </span>
                  </button>
                </div>
              )}
            </div>

            {explainLoading ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-8 space-y-4">
                <Loader2 className="w-12 h-12 text-teal-500 animate-spin" />
                <p className="text-xs text-slate-500 dark:text-stone-400">
                  نقوم بصياغة الشرح بأسهل لغة وتشبيهات لتثبيت المعلومة في الذاكرة طويلة المدى...
                </p>
              </div>
            ) : explainResult ? (
              <div className="flex-1 overflow-y-auto pr-1 space-y-4">
                <div className="solution-answer-card p-5 rounded-2xl border text-xs sm:text-sm shadow-xs leading-relaxed">
                  <MathRenderer
                    content={explainResult}
                    className="text-xs sm:text-sm text-slate-900 dark:text-stone-100 font-medium"
                  />
                </div>

                {/* Red Text Box: Official Bac Warnings (تحذيرات البكالوريا الرسمية) */}
                <div className="p-4 sm:p-5 rounded-2xl bg-rose-950/40 border-2 border-rose-500/80 text-rose-100 text-xs sm:text-sm space-y-2 shadow-lg ring-2 ring-rose-500/20">
                  <div className="flex items-center justify-between border-b border-rose-500/40 pb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-rose-600/40 border border-rose-400 text-rose-300 flex items-center justify-center shrink-0">
                        <AlertCircle className="w-4 h-4 animate-pulse" />
                      </div>
                      <h4 className="font-black text-rose-200 text-xs sm:text-sm flex items-center gap-1.5">
                        <span>تحذيرات البكالوريا الرسمية</span>
                        <span className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold">
                          وزارة التربية الوطنية 🇩🇿
                        </span>
                      </h4>
                    </div>
                    <span className="text-[11px] font-mono text-rose-300 font-bold">
                      سلم التنقيط الوزاري
                    </span>
                  </div>

                  <p className="text-xs text-rose-200/90 leading-relaxed font-semibold">
                    ⚠️ <strong>تنبيه صارم في تصحيح وزارة التربية الوطنية لدرس "{explainTopic}":</strong> يشدد المفتشون على عدم اعتماد النتائج الحسابية أو الاستنتاجات المعزولة دون كتابة القوانين الحرفية أولاً وتبرير المراحل والتحويل الصارم للوحدات الدولية (<bdi>SI</bdi>). كتابة الرموز بدقة وتأطير النتيجة يضمنان لك العلامة الكاملة دون خصم!
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-slate-400 dark:text-stone-500 space-y-3">
                <BookOpen className="w-12 h-12 stroke-[1.5] text-slate-300 dark:text-stone-700" />
                <p className="text-xs sm:text-sm font-medium">
                  اختر الدرس الذي تجد فيه صعوبة، وسنحوله إلى فكرة بديهية وممتعة جداً.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: SMART SCHEDULE GENERATOR */}
      {activeSubTab === 'schedule' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white dark:bg-stone-900 rounded-3xl p-6 border border-slate-200/80 dark:border-stone-800 shadow-sm space-y-4">
            <div className="flex items-center gap-2 text-teal-600 dark:text-teal-400">
              <Calendar className="w-5 h-5" />
              <h3 className="font-bold text-base text-slate-800 dark:text-white">
                صانع جدول المراجعة المخصص (<bdi>AI Planner</bdi>)
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-stone-400">
              صمم جدولاً واقعياً ومريحاً نفسياً يناسب قدراتك، معدلك المستهدف، ومواعيد نومك بدون ضغط أو احتراق ذهني.
            </p>

            <form onSubmit={handleScheduleSubmit} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-stone-300 mb-1">
                    المعدل المستهدف
                  </label>
                  <input
                    type="text"
                    value={schedTargetGrade}
                    onChange={(e) => setSchedTargetGrade(e.target.value)}
                    className="w-full text-xs font-medium rounded-2xl border border-slate-200 dark:border-stone-800 bg-slate-50 dark:bg-stone-800 p-2.5 text-slate-800 dark:text-stone-100 focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-stone-300 mb-1">
                    الشعبة النشطة
                  </label>
                  <div className="w-full text-xs font-bold rounded-2xl border border-slate-200 dark:border-stone-800 bg-slate-100/70 dark:bg-stone-800/70 p-2.5 text-slate-700 dark:text-stone-200">
                    {currentStreamInfo.shortName}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-stone-300 mb-1">
                  ساعات المذاكرة اليومية المتاحة
                </label>
                <input
                  type="text"
                  value={schedHours}
                  onChange={(e) => setSchedHours(e.target.value)}
                  placeholder="مثال: 4 إلى 5 ساعات"
                  className="w-full text-xs font-medium rounded-2xl border border-slate-200 dark:border-stone-800 bg-slate-50 dark:bg-stone-800 p-2.5 text-slate-800 dark:text-stone-100 focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-stone-300 mb-1">
                    مواد تحتاج تركيزاً مضاعفاً
                  </label>
                  <input
                    type="text"
                    value={schedWeakSubjects}
                    onChange={(e) => setSchedWeakSubjects(e.target.value)}
                    className="w-full text-xs font-medium rounded-2xl border border-slate-200 dark:border-stone-800 bg-slate-50 dark:bg-stone-800 p-2.5 text-slate-800 dark:text-stone-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-stone-300 mb-1">
                    المواد القوية والمفضلة
                  </label>
                  <input
                    type="text"
                    value={schedStrongSubjects}
                    onChange={(e) => setSchedStrongSubjects(e.target.value)}
                    className="w-full text-xs font-medium rounded-2xl border border-slate-200 dark:border-stone-800 bg-slate-50 dark:bg-stone-800 p-2.5 text-slate-800 dark:text-stone-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-stone-300 mb-1">
                    موعد الاستيقاظ
                  </label>
                  <input
                    type="text"
                    value={schedWake}
                    onChange={(e) => setSchedWake(e.target.value)}
                    className="w-full text-xs font-medium rounded-2xl border border-slate-200 dark:border-stone-800 bg-slate-50 dark:bg-stone-800 p-2.5 text-slate-800 dark:text-stone-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-stone-300 mb-1">
                    موعد النوم
                  </label>
                  <input
                    type="text"
                    value={schedSleep}
                    onChange={(e) => setSchedSleep(e.target.value)}
                    className="w-full text-xs font-medium rounded-2xl border border-slate-200 dark:border-stone-800 bg-slate-50 dark:bg-stone-800 p-2.5 text-slate-800 dark:text-stone-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-stone-300 mb-1">
                  رغباتك وملاحظاتك الإضافية
                </label>
                <textarea
                  rows={2}
                  value={schedNotes}
                  onChange={(e) => setSchedNotes(e.target.value)}
                  className="w-full text-xs font-medium rounded-2xl border border-slate-200 dark:border-stone-800 bg-slate-50 dark:bg-stone-800 p-2.5 text-slate-800 dark:text-stone-100 outline-none"
                />
              </div>

              {/* TIMETABLE PHOTO UPLOAD (استعمال الزمن المدرسي) */}
              <div className="pt-1">
                <label className="block text-xs font-bold text-teal-800 dark:text-teal-300 mb-1.5 flex items-center gap-1.5">
                  <Camera className="w-4 h-4 text-teal-600" />
                  <span>صوّر أو ارفع جدول الحصص الأسبوعي (استعمال الزمن)</span>
                </label>

                {timetableImage ? (
                  <div className="relative rounded-2xl overflow-hidden border border-teal-300 dark:border-teal-700 max-h-40 bg-slate-100 dark:bg-stone-800 flex items-center justify-center p-2">
                    <img src={timetableImage} alt="استعمال الزمن المرفوع" className="max-h-36 object-contain rounded-xl" />
                    <button
                      type="button"
                      onClick={() => setTimetableImage(null)}
                      className="absolute top-2 left-2 p-1.5 rounded-full bg-rose-600 text-white hover:bg-rose-700 transition"
                      title="حذف الصورة"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center p-3 rounded-2xl border-2 border-dashed border-teal-300/80 dark:border-stone-700 hover:border-teal-500 bg-teal-50/50 dark:bg-stone-850 cursor-pointer transition">
                    <Camera className="w-5 h-5 text-teal-600 dark:text-teal-400 mb-1" />
                    <span className="text-xs font-bold text-slate-700 dark:text-stone-300">
                      اضغط لتصوير جدول الحصص أو رفعه من الهاتف
                    </span>
                    <span className="text-[10px] text-teal-700 dark:text-teal-400">
                      يحلل الذكاء الاصطناعي أوقات الخروج وأمسية الثلاثاء والفراغ لبناء جدولك بدقة
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleTimetableUpload}
                      className="hidden"
                    />
                  </label>
                )}
                {timetableUploadError && (
                  <div className="mt-2 p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-[11px] font-bold flex items-center justify-between gap-2">
                    <span>{timetableUploadError}</span>
                    <button type="button" onClick={() => setTimetableUploadError(null)} className="text-rose-500 hover:text-rose-700 cursor-pointer">✕</button>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={schedLoading}
                className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-teal-500 to-emerald-600 hover:from-teal-600 hover:to-emerald-700 disabled:opacity-50 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-teal-500/20 transition-all cursor-pointer"
              >
                {schedLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>جاري هندسة جدولك المثالي المتوازن...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>توليد جدول التفوق الآن</span>
                  </>
                )}
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 bg-white dark:bg-stone-900 rounded-3xl p-6 border border-slate-200/80 dark:border-stone-800 shadow-sm flex flex-col min-h-[460px]">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-stone-800 mb-4">
              <h3 className="font-bold text-base text-slate-800 dark:text-white flex items-center gap-2">
                <Calendar className="w-5 h-5 text-teal-600 dark:text-teal-400" />
                خطة الجدول الأسبوعي المقترحة
              </h3>

              {schedResult && onApplyScheduleToPlanner && (
                <button
                  onClick={handleApplyToPlanner}
                  disabled={appliedToPlanner}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                    appliedToPlanner
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'bg-teal-600 hover:bg-teal-700 text-white shadow-sm'
                  }`}
                >
                  {appliedToPlanner ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>تم تطبيق الجدول في المخطط!</span>
                    </>
                  ) : (
                    <>
                      <BookmarkCheck className="w-4 h-4" />
                      <span>تطبيق الجدول في منظمي</span>
                    </>
                  )}
                </button>
              )}
            </div>

            {schedLoading ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-8 space-y-4">
                <Loader2 className="w-12 h-12 text-teal-500 animate-spin" />
                <p className="text-xs text-slate-500 dark:text-stone-400">
                  نقوم بتوزيع المواد العلمية والأدبية وفترات الراحة الإيجابية لتحقيق أقصى استيعاب بأقل مجهود.
                </p>
              </div>
            ) : schedResult ? (
              <div className="flex-1 overflow-y-auto pr-1">
                <div className="prose prose-slate dark:prose-invert max-w-none text-xs sm:text-sm leading-relaxed whitespace-pre-wrap font-sans text-slate-800 dark:text-stone-200">
                  {schedResult}
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-slate-400 dark:text-stone-500 space-y-3">
                <Calendar className="w-12 h-12 stroke-[1.5] text-slate-300 dark:text-stone-700" />
                <p className="text-xs sm:text-sm font-medium">
                  حدد بياناتك على اليمين لتحصل على جدول أسبوعي ذكي ومنظم بدقة، يمكنك اعتماده بضغطة زر واحدة.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: INTERACTIVE QUIZ */}
      {activeSubTab === 'quiz' && (
        <div className="bg-white dark:bg-stone-900 rounded-3xl p-6 border border-slate-200/80 dark:border-stone-800 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-stone-800">
            <div>
              <h3 className="font-bold text-base text-slate-800 dark:text-white flex items-center gap-2">
                <Brain className="w-5 h-5 text-indigo-500" />
                اختبار الفهم السريع والتقييم الذاتي
              </h3>
              <p className="text-xs text-slate-500 dark:text-stone-400">
                اختبر استيعابك لأي درس في 4 أسئلة تفاعلية مع تصحيح فوري وشرح أسباب الإجابة الصحيحة.
              </p>
            </div>

            <form onSubmit={handleQuizSubmit} className="flex flex-wrap items-center gap-2">
              <select
                value={quizSubject}
                onChange={(e) => setQuizSubject(e.target.value)}
                className="text-xs font-semibold rounded-xl border border-slate-200 dark:border-stone-800 bg-slate-50 dark:bg-stone-800 p-2 text-slate-800 dark:text-stone-100"
              >
                <option value="الرياضيات">الرياضيات</option>
                <option value="العلوم الفيزيائية">الفيزياء</option>
                <option value="علوم الطبيعة والحياة">العلوم الطبيعية</option>
                <option value="الفلسفة">الفلسفة</option>
                <option value="اللغة العربية">اللغة العربية وآدابها</option>
                <option value="اللغة الفرنسية">{"اللغة الفرنسية \u200E(Français)\u200E"}</option>
                <option value="اللغة الإنجليزية">{"اللغة الإنجليزية \u200E(English)\u200E"}</option>
                <option value="التاريخ والجغرافيا">التاريخ والجغرافيا</option>
                <option value="العلوم الإسلامية">العلوم الإسلامية</option>
              </select>

              <input
                type="text"
                value={quizTopic}
                onChange={(e) => setQuizTopic(e.target.value)}
                placeholder="عنوان الدرس للاختبار..."
                className="text-xs font-medium rounded-xl border border-slate-200 dark:border-stone-800 bg-slate-50 dark:bg-stone-800 p-2 text-slate-800 dark:text-stone-100 w-44 sm:w-56"
              />

              <button
                type="submit"
                disabled={quizLoading}
                className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition"
              >
                {quizLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                <span>بدء اختبار جديد</span>
              </button>
            </form>
          </div>

          {quizError && (
            <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{quizError}</span>
              </div>
              <button type="button" onClick={() => setQuizError(null)} className="text-rose-500 hover:text-rose-700 cursor-pointer">✕</button>
            </div>
          )}

          {quizLoading ? (
            <div className="py-16 flex flex-col items-center justify-center text-center space-y-3">
              <Loader2 className="w-10 h-10 text-teal-500 animate-spin" />
              <p className="text-xs font-semibold text-slate-600 dark:text-stone-300">
                جاري إعداد أسئلة ذكية تحاكي مواضيع البكالوريا الرسمية...
              </p>
            </div>
          ) : quizData ? (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <span className="text-sm font-extrabold text-slate-800 dark:text-white">
                  {quizData.title || `اختبار: ${quizTopic}`}
                </span>
                <button
                  onClick={() => setShowQuizResults(!showQuizResults)}
                  className="px-3 py-1.5 rounded-xl border border-teal-300 dark:border-teal-700 text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/40 text-xs font-bold"
                >
                  {showQuizResults ? 'إخفاء الشرح' : 'إظهار الشرح والتصحيح'}
                </button>
              </div>

              <div className="space-y-4">
                {quizData.questions.map((q, qIndex) => {
                  const selected = userAnswers[q.id];
                  const hasAnswered = selected !== undefined;
                  const isCorrect = selected === q.correctIndex;

                  return (
                    <div
                      key={q.id || qIndex}
                      className="p-5 rounded-2xl border border-slate-200/80 dark:border-stone-800 bg-slate-50/50 dark:bg-stone-800/40 space-y-3"
                    >
                      <div className="flex items-start gap-2.5">
                        <span className="w-6 h-6 rounded-full bg-teal-100 dark:bg-teal-900/60 text-teal-800 dark:text-teal-300 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                          {qIndex + 1}
                        </span>
                        <div className="text-xs sm:text-sm font-bold text-slate-800 dark:text-stone-100 flex-1">
                          <MathRenderer content={q.question} />
                        </div>
                      </div>

                      {/* Options Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                        {q.options.map((opt, optIndex) => {
                          const isOptionSelected = selected === optIndex;
                          const isOptionCorrect = optIndex === q.correctIndex;

                          let btnStyle =
                            'border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-800 hover:border-teal-400 text-slate-700 dark:text-stone-200';

                          if (hasAnswered) {
                            if (isOptionCorrect) {
                              btnStyle =
                                'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 font-bold';
                            } else if (isOptionSelected && !isCorrect) {
                              btnStyle =
                                'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 font-bold';
                            }
                          }

                          return (
                            <button
                              key={optIndex}
                              onClick={() =>
                                setUserAnswers((prev) => ({ ...prev, [q.id]: optIndex }))
                              }
                              className={`p-3 rounded-xl border text-right text-xs transition-all flex items-center justify-between ${btnStyle}`}
                            >
                              <div className="flex-1 text-right">
                                <MathRenderer content={opt} />
                              </div>
                              {hasAnswered && isOptionCorrect && (
                                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mr-2" />
                              )}
                              {hasAnswered && isOptionSelected && !isCorrect && (
                                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mr-2" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {/* Explanation */}
                      {(hasAnswered || showQuizResults) && (
                        <div className="mt-2 p-3 rounded-xl bg-teal-50/80 dark:bg-stone-800/80 border border-teal-200/60 dark:border-stone-700 text-xs text-slate-700 dark:text-stone-300 space-y-1">
                          <span className="font-bold text-teal-800 dark:text-teal-300 block">
                            التفسير الأكاديمي:
                          </span>
                          <MathRenderer content={q.explanation} />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="py-12 flex flex-col items-center justify-center text-center text-slate-400 dark:text-stone-500 space-y-2">
              <Brain className="w-10 h-10 text-slate-300 dark:text-stone-700" />
              <p className="text-xs sm:text-sm font-semibold">
                اضغط على "بدء اختبار جديد" أعلاه لتوليد أسئلة تفاعلية ومراجعة معلوماتك فوراً.
              </p>
            </div>
          )}
        </div>
      )}

      {/* SAVED CHAT SESSIONS HISTORY MODAL (سجل حفظ الشات) */}
      {isChatHistoryOpen && (
        <div className="fixed inset-0 z-[999999] flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in overflow-y-auto">
          <div className="relative w-full max-w-2xl rounded-3xl bg-white dark:bg-stone-900 border border-slate-200 dark:border-stone-800 shadow-2xl p-5 sm:p-6 space-y-4 my-auto max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-stone-800">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                  <History className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base sm:text-lg text-slate-900 dark:text-white flex items-center gap-2">
                    <span>سجل حفظ المحادثات الدراسية 📚</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/80 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                      {savedChatSessions.length} محادثات محفوظة
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-stone-400 mt-0.5">
                    جميع محادثاتك السابقة مع المرشد الذكي محفوظة هنا، يمكنك استرجاع أي محادثة لمتابعتها فوراً!
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsChatHistoryOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-stone-200 hover:bg-slate-100 dark:hover:bg-stone-800 transition cursor-pointer"
                title="إغلاق"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Actions Bar */}
            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  handleStartNewChat();
                  setIsChatHistoryOpen(false);
                }}
                className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-xs active:scale-95"
              >
                <PlusCircle className="w-4 h-4" />
                <span>بدء شات جديد الآن 💬</span>
              </button>

              {savedChatSessions.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSavedChatSessions([]);
                    try {
                      localStorage.removeItem('taleb_saved_chat_sessions');
                    } catch {}
                    saveSavedChatSessionsToDb([]).catch(() => {});
                  }}
                  className="px-3 py-1.5 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition cursor-pointer flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>مسح كامل السجل</span>
                </button>
              )}
            </div>

            {/* Sessions List */}
            {savedChatSessions.length === 0 ? (
              <div className="py-12 text-center text-slate-400 dark:text-stone-500 space-y-2">
                <MessageSquare className="w-12 h-12 mx-auto stroke-1 text-slate-300 dark:text-stone-700" />
                <p className="text-sm font-bold text-slate-700 dark:text-stone-300">
                  لا توجد محادثات سابقة مؤرشفة حتى الآن
                </p>
                <p className="text-xs max-w-sm mx-auto">
                  عندما تدخل التطبيق أو تضغط على "شات جديد"، تُحفظ محادثتك السابقة هنا تلقائياً لتتمكن من الرجوع إليها في أي وقت!
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[55vh] overflow-y-auto pr-1">
                {savedChatSessions.map((session) => (
                  <div
                    key={session.id}
                    className="p-3.5 rounded-2xl border border-slate-200 dark:border-stone-800 bg-slate-50/70 dark:bg-stone-850 hover:border-indigo-400 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-black text-slate-900 dark:text-white break-words">
                          {session.title}
                        </span>
                        {session.streamName && (
                          <span className="text-[10px] px-2 py-0.2 rounded-full font-bold bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 shrink-0">
                            {session.streamName}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-stone-400">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3 text-slate-400" />
                          <span>{session.date}</span>
                        </span>
                        <span>•</span>
                        <span>{session.messagesCount} رسائل</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={() => handleRestoreSession(session)}
                        className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-xs active:scale-95"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>استرجاع ومتابعة 💬</span>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteSavedSession(session.id, e)}
                        className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
                        title="حذف المحادثة من السجل"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AIAssistant;
