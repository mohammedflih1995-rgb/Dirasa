import React, { useState, useEffect, useRef } from 'react';
import {
  Users,
  MessageSquare,
  Send,
  UserPlus,
  Trash2,
  CheckCircle,
  Copy,
  Clock,
  Sparkles,
  BookOpen,
  ArrowRight,
  ShieldCheck,
  Search,
  Check,
  AlertCircle,
  RefreshCw,
  Mic,
  MicOff,
  Image as ImageIcon,
  Link2,
  Play,
  Pause,
  X,
  ExternalLink,
  Maximize2,
  Download,
  Volume2,
  VolumeX,
  Square,
  Radio,
  Bot,
  Loader2,
  Zap,
  Edit3,
  LogOut,
  Ban,
} from 'lucide-react';
import {
  RealFriend,
  RealStudyGroup,
  DirectChatMessage,
  BlockedUserRecord,
  subscribeToFriendsList,
  subscribeToStudyGroups,
  subscribeToDirectChat,
  subscribeToBlockedUsers,
  sendDirectMessage,
  deleteDirectChatMessage,
  updateDirectChatMessage,
  sendStudyGroupMessageInDb,
  updateStudyGroupMessageInDb,
  deleteStudyGroupMessageInDb,
  leaveStudyGroupInDb,
  searchRealStudent,
  sendRealFriendRequest,
  getDirectChatId,
  FirestoreStudentProfile,
} from '../services/firestoreService';
import { auth, isGoogleAuthUser, onAuthStateChanged } from '../firebase';
import { GoogleAuthGateCard } from './GoogleAuthGateCard';
import { UserAccount, AcademicYearType, StreamType } from '../types';
import { getStreamLabel } from '../data/streamsData';
import { normalizeStudentId } from '../utils/studentIdHelper';
import { formatChatMessageTime } from '../utils/chatTime';
import { soundEngine } from '../utils/audio';
import { chatSpeechReader, MessageSpeechState } from '../utils/chatSpeechReader';
import { startVoiceRecognition, requestMicrophonePermission } from '../utils/teacherVoice';
import { sanitizeSafeUrl, sanitizeSafeAudioUrl } from '../utils/urlSafety';
import { setActivityMetric } from '../utils/activityTracker';
import { MathRenderer } from './MathRenderer';
import { BlockUserModal, BlockTarget } from './BlockUserModal';

const MAX_IMAGE_DIMENSION = 1280;
const IMAGE_JPEG_QUALITY = 0.7;
const MAX_IMAGE_BYTES = 300 * 1024; // 300 KB

const getDataUrlByteSize = (dataUrl: string): number => {
  const commaIndex = dataUrl.indexOf(',');
  const base64 = commaIndex >= 0 ? dataUrl.slice(commaIndex + 1) : dataUrl;
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  return Math.floor((base64.length * 3) / 4) - padding;
};

// Helper: Compress selected image (max 1280px, JPEG quality 0.7, max 300KB)
const compressImage = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    if (!file.type || !file.type.startsWith('image/')) {
      reject(new Error('الملف المختار ليس صورة صالحة. يرجى اختيار صورة JPG أو PNG أو WEBP.'));
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const rawResult = e.target?.result;
      if (typeof rawResult !== 'string' || !rawResult) {
        reject(new Error('تعذّرت قراءة ملف الصورة. يرجى المحاولة مرة أخرى.'));
        return;
      }

      const img = new window.Image();
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          let width = img.naturalWidth || img.width;
          let height = img.naturalHeight || img.height;

          if (!width || !height) {
            reject(new Error('أبعاد الصورة غير صالحة أو الملف تالف.'));
            return;
          }

          if (width > MAX_IMAGE_DIMENSION || height > MAX_IMAGE_DIMENSION) {
            if (width > height) {
              height = Math.round((height * MAX_IMAGE_DIMENSION) / width);
              width = MAX_IMAGE_DIMENSION;
            } else {
              width = Math.round((width * MAX_IMAGE_DIMENSION) / height);
              height = MAX_IMAGE_DIMENSION;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('فشل ضغط الصورة في المتصفح. يرجى تجربة صورة أخرى.'));
            return;
          }

          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);

          const dataUrl = canvas.toDataURL('image/jpeg', IMAGE_JPEG_QUALITY);
          if (!dataUrl || !dataUrl.startsWith('data:image/jpeg')) {
            reject(new Error('فشل تحويل الصورة وضغطها بصيغة JPEG.'));
            return;
          }

          const byteSize = getDataUrlByteSize(dataUrl);
          if (byteSize > MAX_IMAGE_BYTES) {
            const kbSize = Math.ceil(byteSize / 1024);
            reject(
              new Error(
                `تعذّر إرسال الصورة: حجمها بعد الضغط (${kbSize} KB) يتجاوز الحد الأقصى المسموح به (300 KB). يرجى اختيار صورة أصغر.`
              )
            );
            return;
          }

          resolve(dataUrl);
        } catch {
          reject(new Error('حدث خطأ أثناء ضغط الصورة. يرجى تجربة صورة أخرى.'));
        }
      };
      img.onerror = () => reject(new Error('تعذّر تحميل الصورة المختارة، قد يكون الملف تالفاً.'));
      img.src = rawResult;
    };
    reader.onerror = () => reject(new Error('تعذّرت قراءة ملف الصورة من الجهاز.'));
    reader.readAsDataURL(file);
  });
};

// Helper: Extract URLs from message text
const extractLinks = (text: string): string[] => {
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  const matches = text.match(urlRegex);
  return matches ? Array.from(new Set(matches)) : [];
};

// Subcomponent: Custom Sleek Audio Player for Voice Messages (ميساج صوتي)
const AudioMessagePlayer: React.FC<{
  audioUrl: string;
  duration?: number;
  isMe?: boolean;
}> = ({ audioUrl, duration, isMe }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentTimeSec, setCurrentTimeSec] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch((err) => console.warn('Audio playback error:', err));
    }
  };

  const handleTimeUpdate = () => {
    if (!audioRef.current) return;
    const cur = audioRef.current.currentTime;
    const dur = audioRef.current.duration || duration || 1;
    setCurrentTimeSec(Math.floor(cur));
    setProgress((cur / dur) * 100);
  };

  const handleEnded = () => {
    setIsPlaying(false);
    setProgress(0);
    setCurrentTimeSec(0);
  };

  const formatSeconds = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div
      className={`flex items-center gap-3 p-2.5 rounded-2xl ${
        isMe
          ? 'bg-teal-700/80 text-white shadow-xs'
          : 'bg-slate-100 dark:bg-stone-800 text-slate-800 dark:text-stone-100'
      } min-w-[210px] sm:min-w-[250px] my-1`}
    >
      <button
        type="button"
        onClick={togglePlay}
        className={`w-9 h-9 rounded-full flex items-center justify-center transition cursor-pointer shrink-0 shadow-xs active:scale-95 ${
          isMe
            ? 'bg-white text-teal-700 hover:bg-teal-50'
            : 'bg-teal-600 text-white hover:bg-teal-700'
        }`}
        title={isPlaying ? 'إيقاف' : 'تشغيل الرسالة الصوتية'}
      >
        {isPlaying ? (
          <Pause className="w-4 h-4 fill-current" />
        ) : (
          <Play className="w-4 h-4 fill-current ml-0.5" />
        )}
      </button>

      <div className="flex-1 min-w-0 space-y-1">
        <div className="flex items-center justify-between text-[10px] font-bold opacity-80 font-mono">
          <span className="flex items-center gap-1">
            <Mic className="w-3 h-3" />
            <span>{isPlaying ? 'جاري الاستماع...' : 'رسالة صوتية'}</span>
          </span>
          <span>{formatSeconds(isPlaying ? currentTimeSec : duration || 0)}</span>
        </div>

        {/* Playback progress bar */}
        <div className="h-1.5 w-full bg-black/15 dark:bg-white/20 rounded-full overflow-hidden">
          <div
            className="h-full bg-current transition-all duration-100 rounded-full"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <audio
        ref={audioRef}
        src={sanitizeSafeAudioUrl(audioUrl) || undefined}
        onTimeUpdate={handleTimeUpdate}
        onEnded={handleEnded}
        preload="metadata"
        className="hidden"
      />
    </div>
  );
};

// Subcomponent: Visual Reading Progress Indicator for Text Messages (قراءة الرسائل النصية صوتياً)
const TextMessageSpeechBar: React.FC<{
  speechState: MessageSpeechState;
  isMe?: boolean;
}> = ({ speechState, isMe }) => {
  return (
    <div
      className={`mt-2.5 pt-2 border-t rounded-xl p-2 text-xs transition-all ${
        isMe
          ? 'border-teal-400/30 bg-teal-700/60 text-white'
          : 'border-slate-200/80 dark:border-stone-700 bg-slate-50 dark:bg-stone-900/80 text-slate-800 dark:text-stone-200 shadow-inner'
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          {speechState.status === 'reading' ? (
            <div className="flex items-end gap-0.5 h-3 shrink-0">
              <span className="w-0.5 bg-emerald-400 dark:bg-emerald-300 rounded-full animate-[pulse_0.6s_ease-in-out_infinite] h-3" />
              <span className="w-0.5 bg-emerald-400 dark:bg-emerald-300 rounded-full animate-[pulse_0.8s_ease-in-out_infinite_0.2s] h-2" />
              <span className="w-0.5 bg-emerald-400 dark:bg-emerald-300 rounded-full animate-[pulse_0.5s_ease-in-out_infinite_0.4s] h-3.5" />
            </div>
          ) : speechState.status === 'paused' ? (
            <Pause className="w-3 h-3 text-amber-400 shrink-0" />
          ) : (
            <Check className="w-3 h-3 text-emerald-400 shrink-0" />
          )}
          <span className="text-[10px] font-bold break-words whitespace-normal">
            {speechState.status === 'reading'
              ? 'جاري القراءة الصوتية...'
              : speechState.status === 'paused'
              ? 'القراءة متوقفة مؤقتاً'
              : 'اكتملت قراءة الرسالة كاملة ✓'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-[9px] font-mono px-1.5 py-0.5 rounded-md bg-black/15 dark:bg-white/10 font-bold">
            {speechState.progressPercent}%
          </span>
          {speechState.totalChunks > 1 && (
            <span className="text-[9px] opacity-75 font-mono">
              ({speechState.currentChunk}/{speechState.totalChunks})
            </span>
          )}
          <button
            type="button"
            onClick={() =>
              speechState.status === 'reading'
                ? chatSpeechReader.pause()
                : chatSpeechReader.resume()
            }
            className="p-1 rounded-md hover:bg-black/15 dark:hover:bg-white/10 cursor-pointer transition active:scale-95"
            title={speechState.status === 'reading' ? 'إيقاف مؤقت' : 'استئناف القراءة'}
          >
            {speechState.status === 'reading' ? (
              <Pause className="w-3 h-3 fill-current" />
            ) : (
              <Play className="w-3 h-3 fill-current" />
            )}
          </button>
          <button
            type="button"
            onClick={() => chatSpeechReader.stop()}
            className="p-1 rounded-md hover:bg-rose-500/20 text-rose-300 hover:text-rose-400 cursor-pointer transition active:scale-95"
            title="إيقاف القراءة"
          >
            <Square className="w-2.5 h-2.5 fill-current" />
          </button>
        </div>
      </div>

      {/* Real-time Visual Progress Bar */}
      <div className="w-full h-1.5 rounded-full bg-black/15 dark:bg-white/15 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-200 ease-out ${
            isMe ? 'bg-amber-300 shadow-sm' : 'bg-teal-500 dark:bg-teal-400 shadow-sm'
          }`}
          style={{ width: `${Math.max(4, speechState.progressPercent)}%` }}
        />
      </div>

      {/* Subtitle / active sentence snippet preview */}
      {speechState.currentChunkText && speechState.status === 'reading' && (
        <p className="text-[9px] mt-1.5 break-words whitespace-normal opacity-70 italic font-sans dir-rtl">
          «{speechState.currentChunkText}»
        </p>
      )}
    </div>
  );
};

export interface ChatDeepLinkTarget {
  type: 'friend' | 'group';
  uid?: string;
  groupId?: string;
  name?: string;
  nonce: number;
}

interface RealStudentChatProps {
  account: UserAccount;
  currentStream: StreamType;
  currentAcademicYear: AcademicYearType;
  onOpenAccountModal?: () => void;
  initialChatTarget?: ChatDeepLinkTarget | null;
}

const RealStudentChatInner: React.FC<RealStudentChatProps> = ({
  account,
  currentStream,
  currentAcademicYear,
  onOpenAccountModal,
  initialChatTarget,
}) => {
  // Navigation tabs within chat: 'friend' | 'group' | 'ai'
  const [activeChatType, setActiveChatType] = useState<'friend' | 'group'>('friend');
  const [selectedFriend, setSelectedFriend] = useState<RealFriend | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<RealStudyGroup | null>(null);
  const selectedGroupIdRef = useRef<string | null>(null);
  const appliedTargetNonceRef = useRef<number | null>(null);

  useEffect(() => {
    selectedGroupIdRef.current = selectedGroup?.id || null;
  }, [selectedGroup?.id]);

  // Extended Conversation Session Life (> 2 hours active session guarantee - 24 hours lifespan)
  useEffect(() => {
    const studentIdentifier = account.studentId || account.username || 'active_student';
    const sessionKey = `taleb_chat_session_ext_${studentIdentifier}`;
    const now = Date.now();
    try {
      const stored = localStorage.getItem(sessionKey);
      if (!stored) {
        localStorage.setItem(
          sessionKey,
          JSON.stringify({
            startedAt: now,
            lastActive: now,
            validUntil: now + 24 * 3600 * 1000,
            status: 'active',
          })
        );
      } else {
        const parsed = JSON.parse(stored);
        parsed.lastActive = now;
        parsed.validUntil = now + 24 * 3600 * 1000;
        localStorage.setItem(sessionKey, JSON.stringify(parsed));
      }
    } catch {}

    // 45s heartbeat to refresh activity, prevent disconnects and guarantee continuous session
    const heartbeat = setInterval(() => {
      try {
        const stored = localStorage.getItem(sessionKey);
        const data = stored ? JSON.parse(stored) : { startedAt: now };
        data.lastActive = Date.now();
        data.validUntil = Date.now() + 24 * 3600 * 1000;
        localStorage.setItem(sessionKey, JSON.stringify(data));
      } catch {}
    }, 45000);

    return () => clearInterval(heartbeat);
  }, [account.studentId, account.username]);

  // Friends & Groups lists
  const [friends, setFriends] = useState<RealFriend[]>([]);
  const [groups, setGroups] = useState<RealStudyGroup[]>([]);
  const [loadingFriends, setLoadingFriends] = useState(true);
  const [blockedUsers, setBlockedUsers] = useState<BlockedUserRecord[]>([]);
  const [blockTarget, setBlockTarget] = useState<BlockTarget | null>(null);

  useEffect(() => {
    const unsub = subscribeToBlockedUsers((list) => setBlockedUsers(list));
    return () => unsub();
  }, []);

  const blockedUidSet = new Set(blockedUsers.map((b) => b.blockedUid));
  const visibleFriends = friends.filter((f) => !(f.uid && blockedUidSet.has(f.uid)));

  // Message inputs
  const [directInput, setDirectInput] = useState('');
  const [directMessages, setDirectMessages] = useState<DirectChatMessage[]>([]);
  const [groupInput, setGroupInput] = useState('');

  // Voice recording state (تسجيل رسالة صوتية)
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [recordingTarget, setRecordingTarget] = useState<'friend' | 'group' | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<any>(null);
  const audioStreamRef = useRef<MediaStream | null>(null);

  // Image attachments (إرسال صور)
  const [directPendingImage, setDirectPendingImage] = useState<string | null>(null);
  const [groupPendingImage, setGroupPendingImage] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const directImageInputRef = useRef<HTMLInputElement | null>(null);
  const groupImageInputRef = useRef<HTMLInputElement | null>(null);
  const [lightboxImageUrl, setLightboxImageUrl] = useState<string | null>(null);

  // Link insertion modal (مشاركة روابط)
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [linkModalTarget, setLinkModalTarget] = useState<'friend' | 'group'>('friend');
  const [linkInputUrl, setLinkInputUrl] = useState('');
  const [linkInputTitle, setLinkInputTitle] = useState('');

  // Add friend popup inside chat
  const [showAddFriendModal, setShowAddFriendModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResult, setSearchResult] = useState<FirestoreStudentProfile | null>(null);
  const [searchError, setSearchError] = useState('');
  const [searchSuccess, setSearchSuccess] = useState('');

  // Copy helper
  const [copiedId, setCopiedId] = useState(false);

  // Auto-scroll anchor
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Text-to-Speech Message Reader State (قراءة الرسائل بالصوت مع معالجة الرسائل الطويلة ومؤشر التقدم)
  const [speechState, setSpeechState] = useState<MessageSpeechState>(chatSpeechReader.getState());
  const [micPermissionRequired, setMicPermissionRequired] = useState(false);
  const [isRequestingMic, setIsRequestingMic] = useState(false);
  const [pendingDictationTarget, setPendingDictationTarget] = useState<'friend' | 'group' | 'ai' | null>(null);

  // 1. Initialize Web Speech API (speechSynthesis & recognition) inside useEffect
  useEffect(() => {
    // A. Subscribe to chat speech reader
    const unsub = chatSpeechReader.subscribe((st) => {
      setSpeechState(st);
    });

    // B. Warm up SpeechSynthesis and load voices
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const warmUpVoices = () => {
        try {
          window.speechSynthesis.getVoices();
        } catch {}
      };
      warmUpVoices();
      if (window.speechSynthesis.onvoiceschanged !== undefined) {
        window.speechSynthesis.onvoiceschanged = warmUpVoices;
      }
    }

    // C. Check initial microphone permission status if supported
    if (typeof navigator !== 'undefined' && navigator.permissions?.query) {
      try {
        navigator.permissions
          .query({ name: 'microphone' as PermissionName })
          .then((status) => {
            if (status.state === 'denied') {
              setMicPermissionRequired(true);
            }
          })
          .catch(() => {});
      } catch {}
    }

    // D. Cleanup on unmount (chatSpeechReader manages its own watchdog & mobile/AI routing safely)
    return () => {
      chatSpeechReader.stop();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {}
      }
      try {
        directRecognitionRef.current?.stop();
        groupRecognitionRef.current?.stop();
      } catch {}
      unsub();
    };
  }, []);

  // Voice Dictation (ميزة الإملاء الصوتي - التحدث بالصوت لكتابة الرسالة نصياً)
  const [isDictatingDirect, setIsDictatingDirect] = useState(false);
  const [isDictatingGroup, setIsDictatingGroup] = useState(false);
  const [dictationInterim, setDictationInterim] = useState('');
  const directRecognitionRef = useRef<any>(null);
  const groupRecognitionRef = useRef<any>(null);

  // Helper to request mic permission directly from UI button
  const handleGrantMicPermission = async (target?: 'friend' | 'group') => {
    setIsRequestingMic(true);
    setMicError(null);
    try {
      const result = await requestMicrophonePermission();
      if (result.granted) {
        setMicPermissionRequired(false);
        setMicError(null);
        soundEngine.playSoftClick();
        const nextTarget = target || pendingDictationTarget;
        if (nextTarget && (nextTarget === 'friend' || nextTarget === 'group')) {
          startRecognitionForTarget(nextTarget);
        }
      } else {
        setMicPermissionRequired(true);
        setMicError(result.error || 'يرجى السماح بالوصول للميكروفون من إعدادات المتصفح.');
      }
    } catch (err: any) {
      setMicPermissionRequired(true);
      setMicError(err.message || 'تعذر تشغيل الميكروفون.');
    } finally {
      setIsRequestingMic(false);
    }
  };

  const startRecognitionForTarget = (target: 'friend' | 'group') => {
    setDictationInterim('');
    const rec = startVoiceRecognition({
      continuous: true,
      onResult: (text: string) => {
        if (target === 'friend') {
          setDirectInput((prev) => (prev ? `${prev} ${text}` : text));
        } else {
          setGroupInput((prev) => (prev ? `${prev} ${text}` : text));
        }
        setDictationInterim('');
      },
      onInterim: (interim: string) => {
        setDictationInterim(interim);
      },
      onError: (err: string) => {
        console.warn('Dictation error:', err);
        if (target === 'friend') setIsDictatingDirect(false);
        else setIsDictatingGroup(false);
        setDictationInterim('');
        if (err.includes('not-allowed') || err.includes('الميكروفون')) {
          setMicPermissionRequired(true);
          setMicError(err);
        }
      },
      onEnd: () => {
        if (target === 'friend') setIsDictatingDirect(false);
        else setIsDictatingGroup(false);
        setDictationInterim('');
      },
    });

    if (rec) {
      if (target === 'friend') {
        directRecognitionRef.current = rec;
        setIsDictatingDirect(true);
      } else {
        groupRecognitionRef.current = rec;
        setIsDictatingGroup(true);
      }
      soundEngine.playSoftClick();
    }
  };

  const toggleDictation = async (target: 'friend' | 'group') => {
    // If currently dictating this target, stop it cleanly
    if (target === 'friend' && isDictatingDirect) {
      try {
        directRecognitionRef.current?.stop();
      } catch {}
      setIsDictatingDirect(false);
      setDictationInterim('');
      return;
    }
    if (target === 'group' && isDictatingGroup) {
      try {
        groupRecognitionRef.current?.stop();
      } catch {}
      setIsDictatingGroup(false);
      setDictationInterim('');
      return;
    }

    // Stop any other active recognizer
    try {
      directRecognitionRef.current?.stop();
      groupRecognitionRef.current?.stop();
    } catch {}
    setIsDictatingDirect(false);
    setIsDictatingGroup(false);

    // Permission check & request before starting
    setPendingDictationTarget(target);
    const perm = await requestMicrophonePermission();
    if (!perm.granted) {
      setMicPermissionRequired(true);
      setMicError(perm.error || 'يرجى منح إذن الميكروفون للتحدث بالصوت.');
      return;
    }

    setMicPermissionRequired(false);
    setMicError(null);
    startRecognitionForTarget(target);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Voice Recording Functions
  const startRecording = async (target: 'friend' | 'group') => {
    try {
      setMicError(null);
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setMicError('متصفحك لا يدعم تسجيل الصوت أو يحتاج لتفعيل إذن الميكروفون.');
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = stream;
      let mediaRecorder: MediaRecorder;
      try {
        mediaRecorder = new MediaRecorder(stream, {
          audioBitsPerSecond: 24000,
        });
      } catch {
        mediaRecorder = new MediaRecorder(stream);
      }
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      mediaRecorder.start(250);
      setIsRecording(true);
      setRecordingTarget(target);
      setRecordingDuration(0);

      recordingTimerRef.current = setInterval(() => {
        setRecordingDuration((prev) => {
          if (prev + 1 >= 60) {
            clearInterval(recordingTimerRef.current);
            if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
              mediaRecorderRef.current.stop();
            }
            setMicError('الحد الأقصى للتسجيل الصوتي هو 60 ثانية لتوفير سرعة الإرسال.');
            return 60;
          }
          return prev + 1;
        });
      }, 1000);
      soundEngine.playSoftClick();
    } catch (err) {
      console.warn('Failed to access microphone:', err);
      setMicError('تعذر الوصول إلى الميكروفون. يرجى تفعيل إذن الميكروفون في المتصفح لتسجيل الصوت.');
    }
  };

  const stopAndSendRecording = async () => {
    if (!mediaRecorderRef.current || !isRecording) return;
    const target = recordingTarget;
    const duration = recordingDuration;

    clearInterval(recordingTimerRef.current);

    mediaRecorderRef.current.onstop = async () => {
      const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
      if (audioStreamRef.current) {
        audioStreamRef.current.getTracks().forEach((track) => track.stop());
      }

      if (audioBlob.size > 450 * 1024) {
        setMicError(
          `حجم التسجيل الصوتي (${Math.ceil(audioBlob.size / 1024)} KB) يتجاوز الحد الأقصى (450 KB). يرجى إرسال رسالة أقصر.`
        );
        return;
      }

      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64Audio = reader.result as string;
        if (!base64Audio) return;

        if (target === 'friend') {
          const friendUid = selectedFriend?.uid;
          if (friendUid && account.studentId) {
            await sendDirectMessage(account, friendUid, '', {
              audioUrl: base64Audio,
              audioDuration: duration,
              receiverStudentId: selectedFriend?.studentId,
            });
            setTimeout(scrollToBottom, 60);
          }
        } else if (target === 'group') {
          if (selectedGroup && account.studentId) {
            const msg = {
              id: `gmsg-${Date.now()}`,
              senderStudentId: account.studentId,
              senderUsername: account.username,
              senderName: account.name,
              text: '',
              timestamp: new Date().toLocaleTimeString('ar-DZ', { hour: '2-digit', minute: '2-digit' }),
              audioUrl: base64Audio,
              audioDuration: duration,
            };
            await sendStudyGroupMessageInDb(selectedGroup.id, msg);
            setTimeout(scrollToBottom, 60);
          }
        }
      };
      reader.readAsDataURL(audioBlob);
    };

    mediaRecorderRef.current.stop();
    setIsRecording(false);
    setRecordingTarget(null);
    setRecordingDuration(0);
    soundEngine.playNotice();
  };

  const cancelRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
    }
    if (audioStreamRef.current) {
      audioStreamRef.current.getTracks().forEach((track) => track.stop());
    }
    clearInterval(recordingTimerRef.current);
    setIsRecording(false);
    setRecordingTarget(null);
    setRecordingDuration(0);
    audioChunksRef.current = [];
  };

  // Image Selection Handler
  const handleImageSelect = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'friend' | 'group'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImageError(null);
    try {
      const base64 = await compressImage(file);
      if (target === 'friend') {
        setDirectPendingImage(base64);
      } else {
        setGroupPendingImage(base64);
      }
      soundEngine.playSoftClick();
    } catch (err: unknown) {
      console.error('Image compression failed:', err);
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'فشل ضغط الصورة المختارة. تأكد من أن الملف صورة صالحة ولا يتجاوز 300 KB بعد الضغط.';
      setImageError(message);
    } finally {
      e.target.value = '';
    }
  };

  // Link Insertion Handler
  const handleInsertLink = () => {
    if (!linkInputUrl.trim()) return;
    const formattedUrl = linkInputUrl.startsWith('http')
      ? linkInputUrl.trim()
      : `https://${linkInputUrl.trim()}`;
    const linkText = linkInputTitle.trim()
      ? `[${linkInputTitle.trim()}](${formattedUrl})`
      : formattedUrl;

    if (linkModalTarget === 'friend') {
      setDirectInput((prev) => (prev ? `${prev} ${linkText}` : linkText));
    } else {
      setGroupInput((prev) => (prev ? `${prev} ${linkText}` : linkText));
    }

    setShowLinkModal(false);
    setLinkInputUrl('');
    setLinkInputTitle('');
    soundEngine.playSoftClick();
  };

  // 1. Subscribe to Real Friends List
  useEffect(() => {
    if (!account.studentId) return;

    setLoadingFriends(true);
    const unsub = subscribeToFriendsList(account.studentId, (list) => {
      setFriends(list);
      setLoadingFriends(false);
      setSelectedFriend((prev) => {
        if (!prev && list.length > 0 && activeChatType === 'friend') {
          return list[0];
        }
        if (prev) {
          const fresh = list.find(
            (f) => (prev.uid && f.uid === prev.uid) || (prev.studentId && f.studentId === prev.studentId)
          );
          if (fresh) return fresh;
        }
        return prev;
      });
    });

    return () => unsub();
  }, [account.studentId]);

  // 2. Subscribe to Study Groups (kept alive across group switches via ref!)
  useEffect(() => {
    if (!account.studentId) return;

    const unsub = subscribeToStudyGroups(account.studentId, (list) => {
      setGroups(list);
      setActivityMetric('groupsJoined', list.length, 'max');
      const curGroupId = selectedGroupIdRef.current;
      if (curGroupId) {
        const updated = list.find((g) => g.id === curGroupId);
        if (updated) setSelectedGroup(updated);
      }
    });

    return () => unsub();
  }, [account.studentId]);

  // 2-b. Deep-link straight to the friend or group from a tapped notification
  useEffect(() => {
    if (!initialChatTarget || appliedTargetNonceRef.current === initialChatTarget.nonce) return;

    if (initialChatTarget.type === 'group' && initialChatTarget.groupId) {
      const targetGroup = groups.find((g) => g.id === initialChatTarget.groupId);
      if (targetGroup) {
        appliedTargetNonceRef.current = initialChatTarget.nonce;
        setActiveChatType('group');
        setSelectedGroup(targetGroup);
      }
    } else if (initialChatTarget.type === 'friend') {
      const targetFriend = friends.find(
        (f) =>
          (initialChatTarget.uid && f.uid === initialChatTarget.uid) ||
          (initialChatTarget.name && f.name === initialChatTarget.name)
      );
      if (targetFriend) {
        appliedTargetNonceRef.current = initialChatTarget.nonce;
        setActiveChatType('friend');
        setSelectedFriend(targetFriend);
      }
    }
  }, [initialChatTarget, friends, groups]);

  // 3. Subscribe to 1-on-1 Direct Chat Messages with the Selected Friend
  useEffect(() => {
    const friendUid = selectedFriend?.uid;
    if (!friendUid || !account.studentId || activeChatType !== 'friend') {
      if (activeChatType === 'friend') setDirectMessages([]);
      return;
    }

    const unsub = subscribeToDirectChat(
      friendUid,
      (msgs) => {
        setDirectMessages(msgs);
        setTimeout(scrollToBottom, 80);
      }
    );

    return () => unsub();
  }, [selectedFriend?.uid, account.studentId, activeChatType]);

  // Handle Send Direct Message
  const handleSendDirect = async (e: React.FormEvent) => {
    e.preventDefault();
    const friendUid = selectedFriend?.uid;
    if ((!directInput.trim() && !directPendingImage) || !friendUid || !account.studentId) return;

    const textToSend = directInput.trim();
    const imageToSend = directPendingImage;
    setDirectInput('');
    setDirectPendingImage(null);
    soundEngine.playSoftClick();

    const links = extractLinks(textToSend);

    try {
      await sendDirectMessage(account, friendUid, textToSend, {
        imageUrl: imageToSend || undefined,
        links: links.length > 0 ? links : undefined,
        receiverStudentId: selectedFriend?.studentId,
      });
      setTimeout(scrollToBottom, 60);
    } catch (err) {
      console.error('Failed to send direct message:', err);
    }
  };

  // Handle Send Study Group Message
  const handleSendGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!groupInput.trim() && !groupPendingImage) || !selectedGroup || !account.studentId) return;

    const textToSend = groupInput.trim();
    const imageToSend = groupPendingImage;
    setGroupInput('');
    setGroupPendingImage(null);
    soundEngine.playSoftClick();

    const links = extractLinks(textToSend);

    try {
      const msg: any = {
        id: `gmsg-${Date.now()}`,
        senderStudentId: account.studentId,
        senderUsername: account.username,
        senderName: account.name,
        text: textToSend,
        timestamp: new Date().toLocaleTimeString('ar-DZ', { hour: '2-digit', minute: '2-digit' }),
      };
      if (imageToSend) msg.imageUrl = imageToSend;
      if (links.length > 0) msg.links = links;

      await sendStudyGroupMessageInDb(selectedGroup.id, msg);
      setTimeout(scrollToBottom, 60);
    } catch (err) {
      console.error('Failed to send group message:', err);
    }
  };

  // Edit & Delete handlers for direct messages and group messages
  const [editingDirectMsg, setEditingDirectMsg] = useState<{ id: string; text: string } | null>(null);
  const [editingGroupMsg, setEditingGroupMsg] = useState<{ id: string; text: string } | null>(null);
  const [confirmLeaveGroupId, setConfirmLeaveGroupId] = useState<string | null>(null);

  const handleLeaveSelectedGroup = async (groupId: string) => {
    try {
      await leaveStudyGroupInDb(groupId);
      setGroups((prev) => prev.filter((g) => g.id !== groupId));
      if (selectedGroup?.id === groupId) {
        setSelectedGroup(null);
      }
      setConfirmLeaveGroupId(null);
      soundEngine.playSoftClick();
    } catch (err) {
      console.error('Failed to leave study group:', err);
    }
  };

  const handleDeleteMessage = async (msgId: string) => {
    const myUid = auth.currentUser?.uid;
    const friendUid = selectedFriend?.uid;
    if (!myUid || !friendUid) return;
    const chatId = getDirectChatId(myUid, friendUid);
    await deleteDirectChatMessage(chatId, msgId);
  };

  const handleUpdateDirectMessage = async (msgId: string, newText: string) => {
    const myUid = auth.currentUser?.uid;
    const friendUid = selectedFriend?.uid;
    if (!myUid || !friendUid || !newText.trim()) return;
    const chatId = getDirectChatId(myUid, friendUid);
    await updateDirectChatMessage(chatId, msgId, newText.trim());
    setEditingDirectMsg(null);
  };

  const handleDeleteGroupMessage = async (msgId: string) => {
    if (!selectedGroup) return;
    await deleteStudyGroupMessageInDb(selectedGroup.id, msgId);
  };

  const handleUpdateGroupMessage = async (msgId: string, newText: string) => {
    if (!selectedGroup || !newText.trim()) return;
    await updateStudyGroupMessageInDb(selectedGroup.id, msgId, newText.trim());
    setEditingGroupMsg(null);
  };

  // Handle Friend Search
  const handleSearchFriend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    setSearchError('');
    setSearchResult(null);
    setSearchSuccess('');

    try {
      const found = await searchRealStudent(searchQuery.trim());
      if (!found) {
        setSearchError('لم يتم العثور على طالب بهذا المعرف أو اسم المستخدم. تأكد من كتابته بدقة.');
      } else if (
        found.studentId.toUpperCase().trim() === account.studentId?.toUpperCase().trim() ||
        found.username.toLowerCase() === account.username?.toLowerCase()
      ) {
        setSearchError('هذا هو حسابك الشخصي!');
      } else {
        setSearchResult(found);
      }
    } catch (err: any) {
      setSearchError(err?.message || 'تعذر البحث');
    } finally {
      setIsSearching(false);
    }
  };

  // Send request to searched student
  const handleSendFriendRequest = async () => {
    if (!searchResult || !account.studentId) return;
    setIsSearching(true);
    try {
      const res = await sendRealFriendRequest(account, searchResult);
      if (res.success) {
        setSearchSuccess(res.message);
        setSearchResult(null);
        setSearchQuery('');
        soundEngine.playSuccessPing();
        setTimeout(() => setShowAddFriendModal(false), 2500);
      } else {
        setSearchError(res.message);
      }
    } catch (err: any) {
      setSearchError(err?.message || 'تعذر إرسال الطلب');
    } finally {
      setIsSearching(false);
    }
  };

  const handleCopyMyId = () => {
    const currentId = normalizeStudentId(account.studentId, currentAcademicYear);
    navigator.clipboard.writeText(currentId);
    setCopiedId(true);
    soundEngine.playSuccessPing();
    setTimeout(() => setCopiedId(false), 2000);
  };

  const normalizedStudentId = normalizeStudentId(account.studentId, currentAcademicYear);

  return (
    <div className="space-y-6 pb-28 md:pb-8">
      {/* 1. Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-teal-900 via-slate-900 to-indigo-950 border border-teal-500/30 text-white p-5 sm:p-6 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-xl">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-teal-500/20 text-teal-300 border border-teal-500/30 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-teal-400" />
                شات ومذاكرة تفاعلية
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping shrink-0" />
                <span>جلسة محادثة نشطة تفوق ساعتين (24 ساعة صلاحية)</span>
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white flex items-center gap-2">
              <MessageSquare className="w-6 h-6 text-teal-400" />
              محادثات الزملاء والرفيق الذكي
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              تواصل مباشرة مع أصدقائك وزملائك، أو حاور الرفيق الدراسي الذكي في أي مسألة؛ شروحات وافية غير مقتطعة مع قراءة وإملاء صوتي.
            </p>
          </div>

          {/* Quick ID Card & Add Friend Action */}
          <div className="flex flex-col sm:items-end gap-2 shrink-0">
            <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md px-3 py-1.5 rounded-2xl border border-white/10">
              <div
                className="text-right cursor-pointer"
                onClick={onOpenAccountModal}
                title="اضغط لفتح بطاقتك وتعديل بياناتك"
              >
                <div className="flex items-center gap-1.5 justify-end">
                  <span className="text-[10px] text-teal-300 font-bold">معرفك الطلابي الخاص:</span>
                  <span className="px-1.5 py-0.2 rounded-full text-[8px] font-black bg-teal-500/30 text-teal-200 border border-teal-400/30">
                    {currentAcademicYear === '3as_bac' ? 'بكالوريا 2027 🎓' : currentAcademicYear === '2as' ? '2AS' : currentAcademicYear === '1as' ? '1AS' : 'BEM'}
                  </span>
                </div>
                <div className="text-xs font-mono font-black text-white">{normalizedStudentId}</div>
              </div>
              <button
                onClick={handleCopyMyId}
                className="p-1.5 rounded-xl bg-teal-500/20 hover:bg-teal-500/30 text-teal-200 transition cursor-pointer"
                title="نسخ معرفك لمشاركته مع زملائك"
              >
                {copiedId ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>

            <button
              onClick={() => {
                setShowAddFriendModal(true);
                setSearchError('');
                setSearchSuccess('');
                setSearchResult(null);
              }}
              className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold transition shadow-md shadow-teal-500/25 cursor-pointer w-full sm:w-auto"
            >
              <UserPlus className="w-4 h-4" />
              <span>إضافة زميل دراسة جديد</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. Main Chat Workspace Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-[600px]">
        {/* Left / Sidebar Column: Friends & Groups Navigation */}
        <div className="lg:col-span-4 bg-white dark:bg-stone-900 rounded-3xl border border-slate-200/80 dark:border-stone-800 p-4 flex flex-col space-y-3 shadow-xs">
          {/* Top Toggle: Friends vs Groups vs AI Study Companion */}
          <div className="grid grid-cols-2 p-1 bg-slate-100 dark:bg-stone-800/80 rounded-2xl gap-1">
            <button
              onClick={() => setActiveChatType('friend')}
              className={`flex-1 py-2 px-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                activeChatType === 'friend'
                  ? 'bg-white dark:bg-stone-900 text-teal-600 dark:text-teal-400 shadow-xs'
                  : 'text-slate-600 dark:text-stone-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Users className="w-3.5 h-3.5 shrink-0" />
              <span className="break-words whitespace-normal">الأصدقاء ({visibleFriends.length})</span>
            </button>
            <button
              onClick={() => {
                setActiveChatType('group');
                if (!selectedGroup && groups.length > 0) setSelectedGroup(groups[0]);
              }}
              className={`flex-1 py-2 px-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                activeChatType === 'group'
                  ? 'bg-white dark:bg-stone-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-stone-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span className="break-words whitespace-normal">الأفواج ({groups.length})</span>
            </button>
          </div>

          {/* List Content */}
          <div className="flex-1 overflow-y-auto space-y-2 pr-0.5 max-h-[500px]">
            {activeChatType === 'friend' ? (
              /* Friends List */
              loadingFriends ? (
                <div className="text-center py-8 text-xs text-slate-400">
                  <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-teal-500" />
                  جاري تحميل قائمة الأصدقاء الحقيقيين...
                </div>
              ) : visibleFriends.length === 0 ? (
                <div className="text-center py-10 px-4 space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-teal-50 dark:bg-stone-800 text-teal-600 dark:text-teal-400 mx-auto flex items-center justify-center">
                    <UserPlus className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-700 dark:text-stone-300">
                      ليس لديك أصدقاء مضافون بعد
                    </h4>
                    <p className="text-[11px] text-slate-400 dark:text-stone-500 mt-1">
                      شارك معرفك مع زميل في صفك أو ابحث عن معرفه لإرسال طلب صداقة وبدء المحادثة الحقيقية!
                    </p>
                  </div>
                  <button
                    onClick={() => setShowAddFriendModal(true)}
                    className="px-3.5 py-1.5 rounded-xl bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 transition cursor-pointer"
                  >
                    بحث عن زميل الآن
                  </button>
                </div>
              ) : (
                visibleFriends.map((friend) => {
                  const isSelected = selectedFriend?.studentId === friend.studentId;
                  return (
                    <button
                      key={friend.studentId || friend.id}
                      onClick={() => {
                        setSelectedFriend(friend);
                        soundEngine.playSoftClick();
                      }}
                      className={`w-full text-right p-3 rounded-2xl transition flex items-center gap-3 cursor-pointer ${
                        isSelected
                          ? 'bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 shadow-xs'
                          : 'hover:bg-slate-50 dark:hover:bg-stone-850 border border-transparent'
                      }`}
                    >
                      <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white font-black text-sm flex items-center justify-center shrink-0 shadow-xs">
                        {(friend.name || 'ط').charAt(0)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <h4 className="text-xs font-bold text-slate-900 dark:text-white break-words whitespace-normal">
                            {friend.name}
                          </h4>
                          <span className="text-[10px] font-mono text-teal-600 dark:text-teal-400 font-bold shrink-0">
                            {friend.studentId}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-400 dark:text-stone-500 mt-0.5 flex-wrap">
                          <span>{friend.username}</span>
                          <span>•</span>
                          <span className="break-words whitespace-normal">
                            {friend.wilaya ? `${friend.wilaya} • ` : ''}
                            {getStreamLabel(friend.stream)}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })
              )
            ) : (
              /* Groups List */
              groups.length === 0 ? (
                <div className="text-center py-10 px-4 space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-stone-800 text-indigo-600 dark:text-indigo-400 mx-auto flex items-center justify-center">
                    <BookOpen className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-700 dark:text-stone-300">
                      لا تنتمي لأي فوج دراسي حالياً
                    </h4>
                    <p className="text-[11px] text-slate-400 dark:text-stone-500 mt-1">
                      يمكنك إنشاء فوج دراسي جديد من نافذة حسابك ودعوة أصدقائك للمذاكرة المشتركة.
                    </p>
                  </div>
                  {onOpenAccountModal && (
                    <button
                      onClick={onOpenAccountModal}
                      className="px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 transition cursor-pointer"
                    >
                      إنشاء فوج دراسي جديد
                    </button>
                  )}
                </div>
              ) : (
                groups.map((group) => {
                  const isSelected = selectedGroup?.id === group.id;
                  return (
                    <button
                      key={group.id}
                      onClick={() => {
                        setSelectedGroup(group);
                        soundEngine.playSoftClick();
                      }}
                      className={`w-full text-right p-3 rounded-2xl transition flex items-center gap-3 cursor-pointer ${
                        isSelected
                          ? 'bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 shadow-xs'
                          : 'hover:bg-slate-50 dark:hover:bg-stone-850 border border-transparent'
                      }`}
                    >
                      <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 dark:bg-indigo-950/60 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400 font-black text-lg flex items-center justify-center shrink-0">
                        {group.emoji || '📚'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <h4 className="text-xs font-bold text-slate-900 dark:text-white break-words whitespace-normal">
                            {group.name}
                          </h4>
                          <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold shrink-0">
                            {group.members?.length || 1} أعضاء
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 dark:text-stone-500 mt-0.5 break-words whitespace-normal">
                          {group.subject || 'مراجعة عامة'}
                          {group.stream ? ` • ${getStreamLabel(group.stream)}` : ''}
                        </p>
                      </div>
                    </button>
                  );
                })
              )
            )}
          </div>
        </div>

        {/* Right / Main Chat Area */}
        <div className="lg:col-span-8 bg-white dark:bg-stone-900 rounded-3xl border border-slate-200/80 dark:border-stone-800 flex flex-col shadow-xs overflow-hidden">
          {activeChatType === 'friend' ? (
            /* Direct 1-on-1 Chat View */
            selectedFriend ? (
              <>
                {/* Chat Top Bar */}
                <div className="p-4 border-b border-slate-100 dark:border-stone-800 flex items-center justify-between bg-slate-50/50 dark:bg-stone-850/50">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white font-black text-sm flex items-center justify-center shrink-0 shadow-xs">
                      {(selectedFriend.name || 'ط').charAt(0)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          {selectedFriend.name}
                        </h3>
                        <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                        <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">
                          متصل
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-slate-400 font-mono flex-wrap">
                        <span>{selectedFriend.studentId}</span>
                        <span>•</span>
                        <span>{selectedFriend.username}</span>
                        <span>•</span>
                        <span className="font-sans">
                          {selectedFriend.wilaya ? `${selectedFriend.wilaya} • ` : ''}
                          {getStreamLabel(selectedFriend.stream)}
                        </span>
                      </div>
                    </div>
                  </div>
                  {selectedFriend.uid && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setBlockTarget({
                            uid: selectedFriend.uid,
                            studentId: selectedFriend.studentId,
                            name: selectedFriend.name,
                          })
                        }
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-500/25 text-[11px] font-bold transition cursor-pointer"
                        title="حظر هذا المستخدم"
                      >
                        <Ban className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">حظر</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Messages Body */}
                <div className="flex-1 p-4 overflow-y-auto space-y-3 min-h-[420px] max-h-[500px] bg-slate-50/30 dark:bg-stone-950/20">
                  {directMessages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center p-8 space-y-3 text-slate-400">
                      <div className="w-12 h-12 rounded-2xl bg-teal-50 dark:bg-stone-800 text-teal-600 dark:text-teal-400 flex items-center justify-center">
                        <MessageSquare className="w-6 h-6" />
                      </div>
                      <p className="text-xs font-bold text-slate-700 dark:text-stone-300">
                        بداية محادثتك المباشرة مع {selectedFriend.name}
                      </p>
                      <p className="text-[11px] text-slate-400 max-w-sm">
                        اكتب أول رسالة؛ اسأله عن تمرين، شاركه ملخصاً، أو اتفقا على جدول لمراجعة مادة معينة!
                      </p>
                    </div>
                  ) : (
                    directMessages.map((msg) => {
                      const currentUid = auth.currentUser?.uid;
                      const isMe = msg.senderUid && currentUid
                        ? msg.senderUid === currentUid
                        : msg.senderId.toUpperCase().trim() === account.studentId?.toUpperCase().trim();
                      const isReadingThis = speechState.activeMessageId === msg.id;
                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col group ${isMe ? 'items-end' : 'items-start'}`}
                        >
                          <div className="flex items-center gap-1.5 mb-1 px-1">
                            <span className="text-[10px] font-bold text-slate-400 dark:text-stone-500">
                              {isMe ? 'أنت' : msg.senderName}
                            </span>
                            <span className="text-[9px] text-slate-400 dark:text-stone-600">
                              {formatChatMessageTime(msg.createdAt, msg.timestamp)}
                            </span>
                            {isMe ? (
                              <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition">
                                {msg.text && (
                                  <button
                                    type="button"
                                    onClick={() => setEditingDirectMsg({ id: msg.id, text: msg.text })}
                                    className="p-1 text-slate-400 hover:text-teal-500 cursor-pointer"
                                    title="تعديل الرسالة"
                                  >
                                    <Edit3 className="w-3 h-3" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleDeleteMessage(msg.id)}
                                  className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                                  title="حذف الرسالة"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            ) : msg.senderUid ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setBlockTarget({
                                    uid: msg.senderUid,
                                    studentId: msg.senderId,
                                    name: msg.senderName,
                                  })
                                }
                                className="p-1 text-slate-400 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition cursor-pointer"
                                title="حظر المرسل"
                              >
                                <Ban className="w-3 h-3" />
                              </button>
                            ) : null}
                          </div>
                          <div
                            className={`max-w-[85%] sm:max-w-[75%] rounded-2xl p-3 sm:p-3.5 text-xs sm:text-sm leading-relaxed shadow-xs transition-all ${
                              isMe
                                ? 'bg-teal-600 text-white rounded-bl-sm'
                                : 'bg-white dark:bg-stone-800 text-slate-800 dark:text-stone-100 border border-slate-200/80 dark:border-stone-700 rounded-br-sm'
                            } ${isReadingThis ? 'ring-2 ring-teal-400/80 shadow-md' : ''}`}
                          >
                            {/* Voice Audio Message */}
                            {msg.audioUrl && (
                              <AudioMessagePlayer
                                audioUrl={msg.audioUrl}
                                duration={msg.audioDuration}
                                isMe={isMe}
                              />
                            )}

                            {/* Image Attachment */}
                            {msg.imageUrl && (
                              <div
                                onClick={() => setLightboxImageUrl(msg.imageUrl || null)}
                                className="my-1.5 rounded-2xl overflow-hidden cursor-pointer max-w-xs relative group/img border border-black/10 dark:border-white/10 shadow-xs"
                                title="انقر لتكبير الصورة"
                              >
                                <img
                                  src={msg.imageUrl}
                                  alt="صورة مرسلة"
                                  className="rounded-2xl max-h-64 w-full object-cover group-hover/img:scale-102 transition duration-200"
                                />
                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/img:opacity-100 transition flex items-center justify-center text-white text-xs font-bold gap-1">
                                  <Maximize2 className="w-4 h-4" />
                                  <span>تكبير الصورة</span>
                                </div>
                              </div>
                            )}

                            {/* Text message or Inline Edit Mode */}
                            {editingDirectMsg?.id === msg.id ? (
                              <div className="space-y-2 mt-1">
                                <textarea
                                  value={editingDirectMsg.text || ''}
                                  onChange={(e) => setEditingDirectMsg({ id: msg.id, text: e.target.value })}
                                  className="w-full p-2 text-xs rounded-xl bg-black/20 text-white placeholder-white/70 border border-white/30 focus:outline-none resize-none"
                                  rows={2}
                                />
                                <div className="flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setEditingDirectMsg(null)}
                                    className="px-2 py-0.5 rounded-lg bg-black/30 hover:bg-black/40 text-[11px] font-bold cursor-pointer"
                                  >
                                    إلغاء
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (editingDirectMsg) {
                                        handleUpdateDirectMessage(msg.id, editingDirectMsg.text);
                                      }
                                    }}
                                    className="px-2.5 py-0.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-[11px] font-black shadow-xs cursor-pointer"
                                  >
                                    حفظ التعديل ✓
                                  </button>
                                </div>
                              </div>
                            ) : (
                              msg.text && <div className="whitespace-pre-wrap">{msg.text}</div>
                            )}

                            {/* Links */}
                            {msg.links && msg.links.length > 0 && (
                              <div className="space-y-1.5 mt-2 pt-2 border-t border-black/10 dark:border-white/10">
                                {msg.links.map((link, lIdx) => {
                                  const safeLink = sanitizeSafeUrl(link);
                                  if (!safeLink) return null;
                                  return (
                                    <a
                                      key={lIdx}
                                      href={safeLink}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className={`flex items-center gap-1.5 p-1.5 px-2.5 rounded-xl text-xs font-bold transition ${
                                        isMe
                                          ? 'bg-teal-700/70 hover:bg-teal-700 text-white'
                                          : 'bg-slate-100 hover:bg-slate-200 dark:bg-stone-700 text-teal-600 dark:text-teal-300'
                                      }`}
                                    >
                                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                                      <span className="break-all whitespace-normal flex-1">{safeLink}</span>
                                    </a>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Pending Image Preview Bar */}
                {directPendingImage && (
                  <div className="px-4 py-2 bg-slate-100 dark:bg-stone-800 border-t border-slate-200/60 dark:border-stone-700 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <img
                        src={directPendingImage}
                        alt="معاينة الصورة"
                        className="w-12 h-12 rounded-xl object-cover border-2 border-teal-500 shadow-xs"
                      />
                      <span className="text-xs text-slate-600 dark:text-stone-300 font-bold">
                        صورة جاهزة للإرسال (يمكنك كتابة رسالة معها)
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDirectPendingImage(null)}
                      className="p-1 rounded-full text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950 transition cursor-pointer"
                      title="إلغاء الصورة"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* Image Compression / Size Error Banner */}
                {imageError && (
                  <div className="px-3.5 py-2 bg-rose-500/10 border-t border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs flex items-center justify-between gap-2 animate-in fade-in">
                    <div className="flex items-center gap-1.5 flex-1">
                      <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                      <span className="font-bold leading-snug">{imageError}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setImageError(null)}
                      className="p-1 text-rose-600 hover:text-rose-800 text-[11px] font-bold shrink-0 cursor-pointer"
                      title="إغلاق"
                    >
                      ✕
                    </button>
                  </div>
                )}

                {/* Message Input Form / Audio Recording Bar */}
                {/* Mic Permission & Error Banner */}
                {micError && (
                  <div className="px-3.5 py-2 bg-amber-500/10 border-t border-amber-500/30 text-amber-800 dark:text-amber-200 text-xs flex flex-wrap items-center justify-between gap-2 animate-in fade-in">
                    <div className="flex items-center gap-1.5 flex-1 min-w-[200px]">
                      <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                      <span className="leading-snug">{micError}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleGrantMicPermission('friend')}
                        disabled={isRequestingMic}
                        className="px-2.5 py-1 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-bold text-[11px] flex items-center gap-1 transition cursor-pointer shadow-xs"
                      >
                        {isRequestingMic ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Mic className="w-3 h-3" />
                        )}
                        <span>منح إذن الميكروفون 🎙️</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setMicError(null)}
                        className="p-1 text-amber-600 hover:text-amber-800 text-[11px] font-bold shrink-0 cursor-pointer"
                        title="إغلاق"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                )}

                {isRecording && recordingTarget === 'friend' ? (
                  <div className="p-3 border-t border-slate-100 dark:border-stone-800 bg-rose-50/80 dark:bg-rose-950/40 flex items-center justify-between gap-3 animate-in fade-in">
                    <div className="flex items-center gap-2 text-rose-700 dark:text-rose-300 font-bold text-xs sm:text-sm">
                      <span className="w-3 h-3 rounded-full bg-rose-600 animate-ping"></span>
                      <span>جاري تسجيل رسالة صوتية...</span>
                      <span className="font-mono bg-rose-100 dark:bg-rose-900/60 px-2 py-0.5 rounded-lg text-xs">
                        {Math.floor(recordingDuration / 60)}:
                        {recordingDuration % 60 < 10 ? '0' : ''}
                        {recordingDuration % 60}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={cancelRecording}
                        className="px-3 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-stone-800 dark:hover:bg-stone-700 text-slate-700 dark:text-stone-300 text-xs font-bold transition cursor-pointer"
                      >
                        إلغاء
                      </button>
                      <button
                        type="button"
                        onClick={stopAndSendRecording}
                        className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>إرسال الصوت</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Voice Dictation Live Banner */}
                    {isDictatingDirect && (
                      <div className="px-4 py-2 bg-rose-50 dark:bg-rose-950/40 border-t border-rose-200 dark:border-rose-900/50 flex items-center justify-between text-xs text-rose-700 dark:text-rose-300">
                        <div className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping shrink-0" />
                          <span className="font-bold">جاري الاستماع لكلامك... تكلم بالصوت ليتحول إلى نص تلقائياً</span>
                          {dictationInterim && (
                            <span className="opacity-80 italic font-mono text-[11px] break-words whitespace-normal max-w-xs">
                              «{dictationInterim}»
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleDictation('friend')}
                          className="text-xs px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer transition shadow-xs"
                        >
                          إنهاء الإملاء
                        </button>
                      </div>
                    )}

                    <form
                      onSubmit={handleSendDirect}
                      className="p-2.5 sm:p-3 border-t border-slate-100 dark:border-stone-800 bg-white dark:bg-stone-900 flex items-center gap-1.5 sm:gap-2"
                    >
                      {/* Hidden Image Input */}
                      <input
                        type="file"
                        ref={directImageInputRef}
                        accept="image/*"
                        onChange={(e) => handleImageSelect(e, 'friend')}
                        className="hidden"
                      />

                      {/* Image Attachment Button */}
                      <button
                        type="button"
                        onClick={() => directImageInputRef.current?.click()}
                        className="p-2 sm:p-2.5 rounded-2xl text-slate-500 hover:text-teal-600 hover:bg-teal-50 dark:hover:bg-stone-800 transition cursor-pointer shrink-0"
                        title="إرسال صورة أو تمرين"
                      >
                        <ImageIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                      </button>

                      {/* Link Button */}
                      <button
                        type="button"
                        onClick={() => {
                          setLinkModalTarget('friend');
                          setShowLinkModal(true);
                        }}
                        className="p-2 sm:p-2.5 rounded-2xl text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-stone-800 transition cursor-pointer shrink-0"
                        title="إرسال رابط"
                      >
                        <Link2 className="w-4 h-4 sm:w-5 sm:h-5" />
                      </button>

                      {/* Text input */}
                      <input
                        type="text"
                        value={directInput}
                        onChange={(e) => setDirectInput(e.target.value)}
                        placeholder={`اكتب رسالة إلى ${selectedFriend.name}...`}
                        className="flex-1 px-3 sm:px-4 py-2 sm:py-2.5 rounded-2xl text-xs sm:text-sm bg-slate-100 dark:bg-stone-800 border-none outline-none text-slate-800 dark:text-stone-100 placeholder-slate-400"
                      />

                      {/* Submit Button */}
                      <button
                        type="submit"
                        disabled={!directInput.trim() && !directPendingImage}
                        className="p-2 sm:p-2.5 rounded-2xl bg-teal-600 hover:bg-teal-700 disabled:opacity-40 text-white transition cursor-pointer shrink-0 shadow-md shadow-teal-500/20"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </form>
                  </>
                )}
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-8 space-y-3 text-slate-400">
                <Users className="w-12 h-12 stroke-[1.5] text-slate-300 dark:text-stone-700" />
                <h4 className="text-sm font-bold text-slate-700 dark:text-stone-300">
                  اختر صديقاً من القائمة الجانبية لبدء المحادثة
                </h4>
                <p className="text-xs text-slate-400 max-w-sm">
                  المحادثات المباشرة بين الطلبة حقيقية 100% ومحفوظة ومشفرة، وتتيح لكما المذاكرة يداً بيد.
                </p>
              </div>
            )
          ) : activeChatType === 'group' ? (
            /* Study Group Chat View */
            selectedGroup ? (
              <>
                {/* Group Top Bar */}
                <div className="p-4 border-b border-slate-100 dark:border-stone-800 flex items-center justify-between bg-slate-50/50 dark:bg-stone-850/50">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 font-black text-xl flex items-center justify-center shrink-0">
                      {selectedGroup.emoji || '📚'}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        {selectedGroup.name}
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        {selectedGroup.subject}
                        {selectedGroup.stream ? ` • ${getStreamLabel(selectedGroup.stream)}` : ''} •{' '}
                        {selectedGroup.members?.length || 1} أعضاء
                      </p>
                    </div>
                  </div>
                  {auth.currentUser?.uid && selectedGroup.creatorUid !== auth.currentUser.uid && (
                    <div className="shrink-0">
                      {confirmLeaveGroupId === selectedGroup.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleLeaveSelectedGroup(selectedGroup.id)}
                            className="px-2.5 py-1 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs transition cursor-pointer"
                          >
                            تأكيد المغادرة
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmLeaveGroupId(null)}
                            className="px-2 py-1 rounded-xl bg-slate-200 dark:bg-stone-700 text-slate-700 dark:text-stone-300 font-bold text-xs cursor-pointer"
                          >
                            إلغاء
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmLeaveGroupId(selectedGroup.id)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-xs font-bold transition cursor-pointer"
                          title="مغادرة الفوج"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>مغادرة الفوج</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Group Messages */}
                <div className="flex-1 p-4 overflow-y-auto space-y-3 min-h-[420px] max-h-[500px] bg-slate-50/30 dark:bg-stone-950/20">
                  {(selectedGroup.messages || [])
                    .filter((msg: any) => !(msg.senderUid && blockedUidSet.has(msg.senderUid)))
                    .map((msg: any) => {
                    const currentUid = auth.currentUser?.uid;
                    const isMe = msg.senderUid && currentUid
                      ? msg.senderUid === currentUid
                      : msg.senderUsername === account.username;
                    const isReadingThis = speechState.activeMessageId === msg.id;
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col group ${isMe ? 'items-end' : 'items-start'}`}
                      >
                        <div className="flex items-center gap-1.5 mb-1 px-1">
                          <span className="text-[10px] font-bold text-slate-400 dark:text-stone-500">
                            {isMe ? 'أنت' : msg.senderName}
                          </span>
                          <span className="text-[9px] text-slate-400 dark:text-stone-600">
                            {formatChatMessageTime(msg.createdAt, msg.timestamp)}
                          </span>
                          {isMe ? (
                            <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition">
                              {msg.text && (
                                <button
                                  type="button"
                                  onClick={() => setEditingGroupMsg({ id: msg.id, text: msg.text })}
                                  className="p-1 text-slate-400 hover:text-indigo-400 cursor-pointer"
                                  title="تعديل الرسالة"
                                >
                                  <Edit3 className="w-3 h-3" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleDeleteGroupMessage(msg.id)}
                                className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                                title="حذف الرسالة"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          ) : msg.senderUid ? (
                            <button
                              type="button"
                              onClick={() =>
                                setBlockTarget({
                                  uid: msg.senderUid,
                                  studentId: msg.senderStudentId,
                                  name: msg.senderName,
                                })
                              }
                              className="p-1 text-slate-400 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition cursor-pointer"
                              title="حظر المرسل"
                            >
                              <Ban className="w-3 h-3" />
                            </button>
                          ) : null}
                        </div>
                        <div
                          className={`max-w-[85%] sm:max-w-[75%] rounded-2xl p-3 sm:p-3.5 text-xs sm:text-sm leading-relaxed shadow-xs transition-all ${
                            isMe
                              ? 'bg-indigo-600 text-white rounded-bl-sm'
                              : 'bg-white dark:bg-stone-800 text-slate-800 dark:text-stone-100 border border-slate-200/80 dark:border-stone-700 rounded-br-sm'
                          } ${isReadingThis ? 'ring-2 ring-indigo-400/80 shadow-md' : ''}`}
                        >
                          {/* Audio Message */}
                          {msg.audioUrl && (
                            <AudioMessagePlayer
                              audioUrl={msg.audioUrl}
                              duration={msg.audioDuration}
                              isMe={isMe}
                            />
                          )}

                          {/* Image Attachment */}
                          {msg.imageUrl && (
                            <div
                              onClick={() => setLightboxImageUrl(msg.imageUrl || null)}
                              className="my-1.5 rounded-2xl overflow-hidden cursor-pointer max-w-xs relative group/img border border-black/10 dark:border-white/10 shadow-xs"
                              title="انقر لتكبير الصورة"
                            >
                              <img
                                src={msg.imageUrl}
                                alt="صورة مرسلة"
                                className="rounded-2xl max-h-64 w-full object-cover group-hover/img:scale-102 transition duration-200"
                              />
                              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/img:opacity-100 transition flex items-center justify-center text-white text-xs font-bold gap-1">
                                <Maximize2 className="w-4 h-4" />
                                <span>تكبير الصورة</span>
                              </div>
                            </div>
                          )}

                          {/* Text Message or Inline Edit Mode */}
                          {editingGroupMsg?.id === msg.id ? (
                            <div className="space-y-2 mt-1">
                              <textarea
                                value={editingGroupMsg?.text || ''}
                                onChange={(e) => setEditingGroupMsg({ id: msg.id, text: e.target.value })}
                                className="w-full p-2 text-xs rounded-xl bg-black/20 text-white placeholder-white/70 border border-white/30 focus:outline-none resize-none"
                                rows={2}
                              />
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setEditingGroupMsg(null)}
                                  className="px-2 py-0.5 rounded-lg bg-black/30 hover:bg-black/40 text-[11px] font-bold cursor-pointer"
                                >
                                  إلغاء
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (editingGroupMsg) {
                                      handleUpdateGroupMessage(msg.id, editingGroupMsg.text);
                                    }
                                  }}
                                  className="px-2.5 py-0.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-[11px] font-black shadow-xs cursor-pointer"
                                >
                                  حفظ التعديل ✓
                                </button>
                              </div>
                            </div>
                          ) : (
                            msg.text && <div className="whitespace-pre-wrap">{msg.text}</div>
                          )}

                          {/* Links */}
                          {msg.links && msg.links.length > 0 && (
                            <div className="space-y-1.5 mt-2 pt-2 border-t border-black/10 dark:border-white/10">
                              {msg.links.map((link: string, lIdx: number) => {
                                const safeLink = sanitizeSafeUrl(link);
                                if (!safeLink) return null;
                                return (
                                  <a
                                    key={lIdx}
                                    href={safeLink}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={`flex items-center gap-1.5 p-1.5 px-2.5 rounded-xl text-xs font-bold transition ${
                                      isMe
                                        ? 'bg-indigo-700/70 hover:bg-indigo-700 text-white'
                                        : 'bg-slate-100 hover:bg-slate-200 dark:bg-stone-700 text-indigo-600 dark:text-indigo-300'
                                    }`}
                                  >
                                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                                    <span className="break-all whitespace-normal flex-1">{safeLink}</span>
                                  </a>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>

                {/* Pending Image Preview Bar for Group */}
                {groupPendingImage && (
                  <div className="px-4 py-2 bg-slate-100 dark:bg-stone-800 border-t border-slate-200/60 dark:border-stone-700 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <img
                        src={groupPendingImage}
                        alt="معاينة الصورة"
                        className="w-12 h-12 rounded-xl object-cover border-2 border-indigo-500 shadow-xs"
                      />
                      <span className="text-xs text-slate-600 dark:text-stone-300 font-bold">
                        صورة جاهزة للإرسال للفوج
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setGroupPendingImage(null)}
                      className="p-1 rounded-full text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950 transition cursor-pointer"
                      title="إلغاء الصورة"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* Image Compression / Size Error Banner for Group */}
                {imageError && (
                  <div className="px-3.5 py-2 bg-rose-500/10 border-t border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs flex items-center justify-between gap-2 animate-in fade-in">
                    <div className="flex items-center gap-1.5 flex-1">
                      <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                      <span className="font-bold leading-snug">{imageError}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setImageError(null)}
                      className="p-1 text-rose-600 hover:text-rose-800 text-[11px] font-bold shrink-0 cursor-pointer"
                      title="إغلاق"
                    >
                      ✕
                    </button>
                  </div>
                )}

                {/* Group Message Form / Audio Recording Bar */}
                {/* Mic Permission & Error Banner for Group */}
                {micError && (
                  <div className="px-3.5 py-2 bg-amber-500/10 border-t border-amber-500/30 text-amber-800 dark:text-amber-200 text-xs flex flex-wrap items-center justify-between gap-2 animate-in fade-in">
                    <div className="flex items-center gap-1.5 flex-1 min-w-[200px]">
                      <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                      <span className="leading-snug">{micError}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleGrantMicPermission('group')}
                        disabled={isRequestingMic}
                        className="px-2.5 py-1 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-bold text-[11px] flex items-center gap-1 transition cursor-pointer shadow-xs"
                      >
                        {isRequestingMic ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Mic className="w-3 h-3" />
                        )}
                        <span>منح إذن الميكروفون 🎙️</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setMicError(null)}
                        className="p-1 text-amber-600 hover:text-amber-800 text-[11px] font-bold shrink-0 cursor-pointer"
                        title="إغلاق"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                )}
                {isRecording && recordingTarget === 'group' ? (
                  <div className="p-3 border-t border-slate-100 dark:border-stone-800 bg-rose-50/80 dark:bg-rose-950/40 flex items-center justify-between gap-3 animate-in fade-in">
                    <div className="flex items-center gap-2 text-rose-700 dark:text-rose-300 font-bold text-xs sm:text-sm">
                      <span className="w-3 h-3 rounded-full bg-rose-600 animate-ping"></span>
                      <span>جاري تسجيل رسالة صوتية للفوج...</span>
                      <span className="font-mono bg-rose-100 dark:bg-rose-900/60 px-2 py-0.5 rounded-lg text-xs">
                        {Math.floor(recordingDuration / 60)}:
                        {recordingDuration % 60 < 10 ? '0' : ''}
                        {recordingDuration % 60}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={cancelRecording}
                        className="px-3 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-stone-800 dark:hover:bg-stone-700 text-slate-700 dark:text-stone-300 text-xs font-bold transition cursor-pointer"
                      >
                        إلغاء
                      </button>
                      <button
                        type="button"
                        onClick={stopAndSendRecording}
                        className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>إرسال الصوت</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Voice Dictation Live Banner for Group */}
                    {isDictatingGroup && (
                      <div className="px-4 py-2 bg-indigo-50 dark:bg-indigo-950/40 border-t border-indigo-200 dark:border-indigo-900/50 flex items-center justify-between text-xs text-indigo-700 dark:text-indigo-300">
                        <div className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-indigo-500 animate-ping shrink-0" />
                          <span className="font-bold">جاري الاستماع لكلامك... تكلم بالصوت ليتحول إلى نص تلقائياً للفوج</span>
                          {dictationInterim && (
                            <span className="opacity-80 italic font-mono text-[11px] break-words whitespace-normal max-w-xs">
                              «{dictationInterim}»
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleDictation('group')}
                          className="text-xs px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer transition shadow-xs"
                        >
                          إنهاء الإملاء
                        </button>
                      </div>
                    )}

                    <form
                      onSubmit={handleSendGroup}
                      className="p-2.5 sm:p-3 border-t border-slate-100 dark:border-stone-800 bg-white dark:bg-stone-900 flex items-center gap-1.5 sm:gap-2"
                    >
                      {/* Hidden Image Input */}
                      <input
                        type="file"
                        ref={groupImageInputRef}
                        accept="image/*"
                        onChange={(e) => handleImageSelect(e, 'group')}
                        className="hidden"
                      />

                      {/* Image Attachment Button */}
                      <button
                        type="button"
                        onClick={() => groupImageInputRef.current?.click()}
                        className="p-2 sm:p-2.5 rounded-2xl text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-stone-800 transition cursor-pointer shrink-0"
                        title="إرسال صورة أو تمرين للفوج"
                      >
                        <ImageIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                      </button>

                      {/* Link Button */}
                      <button
                        type="button"
                        onClick={() => {
                          setLinkModalTarget('group');
                          setShowLinkModal(true);
                        }}
                        className="p-2 sm:p-2.5 rounded-2xl text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-stone-800 transition cursor-pointer shrink-0"
                        title="إرسال رابط للفوج"
                      >
                        <Link2 className="w-4 h-4 sm:w-5 sm:h-5" />
                      </button>

                      {/* Text input */}
                      <input
                        type="text"
                        value={groupInput}
                        onChange={(e) => setGroupInput(e.target.value)}
                        placeholder={`اكتب رسالة إلى فوج ${selectedGroup.name}...`}
                        className="flex-1 px-3 sm:px-4 py-2 sm:py-2.5 rounded-2xl text-xs sm:text-sm bg-slate-100 dark:bg-stone-800 border-none outline-none text-slate-800 dark:text-stone-100 placeholder-slate-400"
                      />

                      {/* Submit button */}
                      <button
                        type="submit"
                        disabled={!groupInput.trim() && !groupPendingImage}
                        className="p-2 sm:p-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white transition cursor-pointer shrink-0 shadow-md shadow-indigo-500/20"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </form>
                  </>
                )}
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-8 space-y-3 text-slate-400">
                <BookOpen className="w-12 h-12 stroke-[1.5] text-slate-300 dark:text-stone-700" />
                <h4 className="text-sm font-bold text-slate-700 dark:text-stone-300">
                  اختر فوجاً دراسياً لبدء المذاكرة المشتركة
                </h4>
              </div>
            )
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8 space-y-3 text-slate-400">
              <BookOpen className="w-12 h-12 stroke-[1.5] text-slate-300 dark:text-stone-700" />
              <h4 className="text-sm font-bold text-slate-700 dark:text-stone-300">
                اختر صديقاً أو فوجاً دراسياً من القائمة لبدء المحادثة والمذاكرة المشتركة
              </h4>
            </div>
          )}
        </div>
      </div>

      {/* 3. Add Friend Modal Popup */}
      {showAddFriendModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white dark:bg-stone-900 rounded-3xl p-6 border border-slate-200 dark:border-stone-800 shadow-2xl max-w-md w-full space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-stone-800">
              <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-teal-600" />
                البحث عن زميل دراسة حقيقي
              </h3>
              <button
                onClick={() => setShowAddFriendModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-stone-200 text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-500 dark:text-stone-400 leading-relaxed">
              ابحث عن زميلك باستخدام <strong>معرفه الطلابي</strong> (مثل: {account.studentId}) أو <strong>اسم المستخدم</strong> (مثل: {account.username}).
            </p>

            <form onSubmit={handleSearchFriend} className="flex gap-2">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="اكتب المعرف الطلابي أو اسم المستخدم..."
                className="flex-1 px-4 py-2.5 rounded-2xl text-xs bg-slate-50 dark:bg-stone-800 border border-slate-200 dark:border-stone-700 text-slate-800 dark:text-stone-100 outline-none"
              />
              <button
                type="submit"
                disabled={isSearching || !searchQuery.trim()}
                className="px-4 py-2.5 rounded-2xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                {isSearching ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                <span>بحث</span>
              </button>
            </form>

            {/* Search Feedback */}
            {searchError && (
              <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{searchError}</span>
              </div>
            )}

            {searchSuccess && (
              <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle className="w-4 h-4 shrink-0" />
                <span>{searchSuccess}</span>
              </div>
            )}

            {/* Found Result Card */}
            {searchResult && (
              <div className="p-4 rounded-2xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-teal-600 text-white font-black flex items-center justify-center shrink-0">
                    {searchResult.name.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-xs font-black text-slate-900 dark:text-white break-words whitespace-normal">
                      {searchResult.name}
                    </h4>
                    <p className="text-[11px] font-mono text-teal-700 dark:text-teal-300">
                      {searchResult.studentId} • {searchResult.username}
                    </p>
                    <p className="text-[10px] text-slate-500 dark:text-stone-400 mt-0.5">
                      {getStreamLabel(searchResult.stream)}
                      {searchResult.wilaya ? ` • ${searchResult.wilaya}` : ''}
                      {searchResult.targetGrade ? ` • الهدف: ${searchResult.targetGrade}/20` : ''}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleSendFriendRequest}
                  disabled={isSearching}
                  className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>إرسال طلب الصداقة الآن</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. Fullscreen Image Lightbox Modal */}
      {lightboxImageUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in"
          onClick={() => setLightboxImageUrl(null)}
        >
          <div
            className="relative max-w-4xl max-h-[90vh] flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between w-full pb-3 text-white">
              <span className="text-xs font-bold">معاينة الصورة المرفقة</span>
              <div className="flex items-center gap-2">
                <a
                  href={sanitizeSafeUrl(lightboxImageUrl, { allowDataImage: true }) || '#'}
                  download="chat-image.jpg"
                  className="p-2 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 rounded-full transition cursor-pointer"
                  title="تحميل الصورة"
                >
                  <Download className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={() => setLightboxImageUrl(null)}
                  className="p-2 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 rounded-full transition cursor-pointer"
                  title="إغلاق"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <img
              src={sanitizeSafeUrl(lightboxImageUrl, { allowDataImage: true }) || ''}
              alt="معاينة كاملة"
              className="max-h-[80vh] max-w-full rounded-2xl shadow-2xl object-contain border border-white/10"
            />
          </div>
        </div>
      )}

      {/* 5. Link Insert Modal (مشاركة الروابط) */}
      {showLinkModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white dark:bg-stone-900 rounded-3xl p-6 border border-slate-200 dark:border-stone-800 shadow-2xl max-w-md w-full space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-stone-800">
              <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                <Link2 className="w-5 h-5 text-indigo-600" />
                مشاركة رابط مع الزملاء
              </h3>
              <button
                type="button"
                onClick={() => setShowLinkModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-stone-200 text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-stone-300 mb-1">
                  عنوان أو وصف الرابط (اختياري)
                </label>
                <input
                  type="text"
                  value={linkInputTitle}
                  onChange={(e) => setLinkInputTitle(e.target.value)}
                  placeholder="مثال: ملخص الفيزياء، فيديو درس الدوال، ملف Drive..."
                  className="w-full text-xs p-2.5 rounded-2xl bg-slate-100 dark:bg-stone-800 border-none outline-none text-slate-800 dark:text-stone-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-stone-300 mb-1">
                  الرابط (<bdi>URL</bdi>) *
                </label>
                <input
                  type="url"
                  value={linkInputUrl}
                  onChange={(e) => setLinkInputUrl(e.target.value)}
                  placeholder="https://..."
                  dir="ltr"
                  className="w-full text-xs p-2.5 rounded-2xl bg-slate-100 dark:bg-stone-800 border-none outline-none text-slate-800 dark:text-stone-100 font-mono"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowLinkModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-stone-800 cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  onClick={handleInsertLink}
                  disabled={!linkInputUrl.trim()}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-xs font-bold transition shadow-sm cursor-pointer"
                >
                  إدراج الرابط
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Block User Modal */}
      <BlockUserModal
        target={blockTarget}
        onClose={() => setBlockTarget(null)}
        onBlocked={(blockedUid) => {
          if (selectedFriend?.uid === blockedUid) {
            setSelectedFriend(null);
          }
        }}
      />
    </div>
  );
};

export const RealStudentChat: React.FC<RealStudentChatProps> = (props) => {
  const [authReady, setAuthReady] = useState(false);
  const [isGoogle, setIsGoogle] = useState(() => isGoogleAuthUser(auth.currentUser));

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setIsGoogle(isGoogleAuthUser(user));
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  if (!authReady) {
    return (
      <div className="flex items-center justify-center py-20 text-sm font-bold text-slate-500 dark:text-stone-400">
        جاري التحقق من الحساب...
      </div>
    );
  }

  if (!isGoogle) {
    return (
      <GoogleAuthGateCard
        title="سجّل دخولك بـ Google للدردشة مع الزملاء"
        description="تستطيع استعمال جميع أدوات الدراسة والملخصات وبنك الأسئلة دون تسجيل دخول. أما التواصل مع الزملاء، طلبات الصداقة، والأفواج الدراسية فيتطلب حساب Google لحماية الطلاب ومنع الحسابات الوهمية."
      />
    );
  }

  return <RealStudentChatInner {...props} />;
};

export default RealStudentChat;
