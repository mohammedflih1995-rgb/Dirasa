import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  ExternalLink,
  Plus,
  Bookmark,
  BookmarkCheck,
  Trash2,
  X,
  Bot,
  Play,
  FileText,
  Youtube,
  BookOpen,
  CheckCircle2,
  Layers,
  Copy,
  Check,
  Edit3,
  ListVideo,
  Share2,
  Download,
} from 'lucide-react';
import type { VideoLesson, StreamType, AcademicYearType, TechEngineeringBranch, StreamCurriculum } from '../types';
import {
  SUBJECTS_LIST,
  TEACHERS_DIRECTORY,
  YEAR_SEARCH_LABEL,
  buildYouTubeSearchUrl,
} from '../data/teachers';
import { ACADEMIC_YEARS_LIST } from '../data/streamsData';
import { loadCurriculumForStream } from '../data/curriculumData';
import { loadUserAppData, saveUserAppData } from '../services/firestoreService';

interface TeachersHubProps {
  onAskAIAboutLesson?: (topic: string, subject: string) => void;
  currentStream?: StreamType;
  currentAcademicYear?: AcademicYearType;
  techBranch?: TechEngineeringBranch;
}

const CUSTOM_VIDEOS_KEY = 'taleb_custom_videos';
const BOOKMARKS_KEY = 'taleb_bookmarks';
const NOTES_KEY = 'taleb_video_notes';
const WATCHED_KEY = 'taleb_watched_videos';

interface ParsedYouTubeRef {
  kind: 'video' | 'playlist';
  id: string;
}

function parseYouTubeUrl(url: string): ParsedYouTubeRef | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  const listMatch = trimmed.match(/[?&]list=([\w-]{10,})/);
  const vidMatch = trimmed.match(
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|shorts\/|watch\?v=|watch\?.+&v=))([\w-]{11})/
  );
  if (vidMatch) return { kind: 'video', id: vidMatch[1] };
  if (listMatch) return { kind: 'playlist', id: listMatch[1] };
  if (/^[\w-]{11}$/.test(trimmed)) return { kind: 'video', id: trimmed };
  return null;
}

function isPlaylistRef(youtubeId: string): boolean {
  return youtubeId.startsWith('PL_REF:');
}

function getRawId(youtubeId: string): string {
  return isPlaylistRef(youtubeId) ? youtubeId.replace('PL_REF:', '') : youtubeId;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

interface TeachersLibraryCloudState {
  customVideos: VideoLesson[];
  bookmarkedIds: string[];
  watchedIds: string[];
  videoNotes: Record<string, string>;
  updatedAt: number;
}

interface CompactSharedVideo {
  t: string; // title
  a: string; // teacherName
  s: string; // subject id
  y: string; // youtubeId (11-char or PL_REF:...)
}

const SHARE_PREFIX = 'TALEB_PL:';

function utf8ToBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToUtf8(b64url: string): string {
  let b64 = b64url.replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4) b64 += '=';
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function isValidStoredYoutubeId(val: unknown): val is string {
  if (typeof val !== 'string') return false;
  if (val.startsWith('PL_REF:')) {
    return /^[\w-]{10,80}$/.test(val.slice(7));
  }
  return /^[\w-]{11}$/.test(val);
}

function encodePlaylistShareCode(videos: VideoLesson[]): string {
  const payload: CompactSharedVideo[] = videos.slice(0, 40).map((v) => ({
    t: v.title.slice(0, 120),
    a: v.teacherName.slice(0, 80),
    s: SUBJECTS_LIST.some((s) => s.id === v.subject) ? v.subject : 'math',
    y: v.youtubeId,
  }));
  return `${SHARE_PREFIX}${utf8ToBase64Url(JSON.stringify(payload))}`;
}

function decodePlaylistShareCode(rawInput: string, stream: StreamType, yearLabel: string): VideoLesson[] | null {
  const cleaned = rawInput.trim();
  if (!cleaned) return null;

  let code = cleaned;
  try {
    if (cleaned.startsWith('http://') || cleaned.startsWith('https://')) {
      const u = new URL(cleaned);
      const param = u.searchParams.get('sharePl');
      if (param) code = param;
    }
  } catch {}

  const idx = code.indexOf(SHARE_PREFIX);
  if (idx === -1) return null;
  const encoded = code.slice(idx + SHARE_PREFIX.length).trim();
  if (!encoded) return null;

  try {
    const parsed = JSON.parse(base64UrlToUtf8(encoded));
    if (!Array.isArray(parsed)) return null;
    const result: VideoLesson[] = [];
    const seen = new Set<string>();
    for (let i = 0; i < Math.min(parsed.length, 50); i++) {
      const item = parsed[i] as Partial<CompactSharedVideo>;
      if (!item || typeof item.t !== 'string' || !isValidStoredYoutubeId(item.y)) continue;
      if (seen.has(item.y)) continue;
      seen.add(item.y);
      const subjId = typeof item.s === 'string' && SUBJECTS_LIST.some((s) => s.id === item.s) ? item.s : 'math';
      const subjName = SUBJECTS_LIST.find((s) => s.id === subjId)?.name || 'الدراسة';
      const isPl = item.y.startsWith('PL_REF:');
      result.push({
        id: `shared-${Date.now()}-${i}`,
        title: item.t.trim().slice(0, 120) || 'درس مشترك',
        teacherName: typeof item.a === 'string' && item.a.trim() ? item.a.trim().slice(0, 80) : 'مشارك من زميل',
        subject: subjId,
        youtubeId: item.y,
        duration: isPl ? 'قائمة تشغيل' : 'فيديو مشترك',
        stream: [stream],
        category: 'lesson',
        description: `${isPl ? 'قائمة تشغيل' : 'درس'} مستورد لمادة ${subjName} (${yearLabel}).`,
      });
    }
    return result.length > 0 ? result : null;
  } catch {
    return null;
  }
}

function mergeVideosUnique(localList: VideoLesson[], incomingList: VideoLesson[]): VideoLesson[] {
  const byKey = new Map<string, VideoLesson>();
  for (const v of localList) {
    if (v?.youtubeId) byKey.set(v.youtubeId, v);
  }
  for (const v of incomingList) {
    if (v?.youtubeId && !byKey.has(v.youtubeId)) {
      byKey.set(v.youtubeId, v);
    }
  }
  return Array.from(byKey.values());
}

export const TeachersHub: React.FC<TeachersHubProps> = ({
  onAskAIAboutLesson,
  currentStream = 'scientific',
  currentAcademicYear = '3as_bac',
  techBranch = 'civil',
}) => {
  const [activeMode, setActiveMode] = useState<'directory' | 'curriculum' | 'library' | 'favorites'>('directory');
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [onlyRelevantStream, setOnlyRelevantStream] = useState<boolean>(true);

  // Official curriculum units for one-click unit/lesson YouTube search
  const [curriculum, setCurriculum] = useState<StreamCurriculum | null>(null);
  const [selectedCurriculumSubject, setSelectedCurriculumSubject] = useState<string>('all');
  const [isCurriculumLoading, setIsCurriculumLoading] = useState(false);

  // Student's personal saved YouTube videos & playlists
  const [customVideos, setCustomVideos] = useState<VideoLesson[]>(() =>
    readJson<VideoLesson[]>(CUSTOM_VIDEOS_KEY, [])
  );
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>(() =>
    readJson<string[]>(BOOKMARKS_KEY, [])
  );
  const [watchedIds, setWatchedIds] = useState<string[]>(() =>
    readJson<string[]>(WATCHED_KEY, [])
  );
  const [videoNotes, setVideoNotes] = useState<Record<string, string>>(() =>
    readJson<Record<string, string>>(NOTES_KEY, {})
  );

  // Active video viewer
  const [activeVideo, setActiveVideo] = useState<VideoLesson | null>(null);
  const [currentNote, setCurrentNote] = useState('');
  const [copiedNote, setCopiedNote] = useState(false);

  // Add / edit video modal
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingVideoId, setEditingVideoId] = useState<string | null>(null);
  const [customTitle, setCustomTitle] = useState('');
  const [customTeacher, setCustomTeacher] = useState('');
  const [customSubject, setCustomSubject] = useState('math');
  const [customUrlOrId, setCustomUrlOrId] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Share / import playlist modals
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [shareScope, setShareScope] = useState<'all' | 'filtered'>('all');
  const [copiedShareCode, setCopiedShareCode] = useState(false);
  const [copiedShareLink, setCopiedShareLink] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importInput, setImportInput] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [importFeedback, setImportFeedback] = useState<string | null>(null);

  // Debounced Firestore sync refs
  const cloudHydratedRef = useRef(false);
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const skipNextSyncRef = useRef(true);

  const scheduleCloudSave = (nextState: Omit<TeachersLibraryCloudState, 'updatedAt'>) => {
    if (!cloudHydratedRef.current) return;
    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    syncTimerRef.current = setTimeout(() => {
      saveUserAppData('teachersLibrary', {
        ...nextState,
        updatedAt: Date.now(),
      }).catch(() => {});
    }, 1000);
  };

  useEffect(() => {
    let active = true;
    loadUserAppData<TeachersLibraryCloudState>('teachersLibrary')
      .then((remote) => {
        if (!active) return;
        if (remote && typeof remote === 'object') {
          const remoteVideos = Array.isArray(remote.customVideos) ? remote.customVideos : [];
          const remoteBookmarks = Array.isArray(remote.bookmarkedIds) ? remote.bookmarkedIds : [];
          const remoteWatched = Array.isArray(remote.watchedIds) ? remote.watchedIds : [];
          const remoteNotes = remote.videoNotes && typeof remote.videoNotes === 'object' ? remote.videoNotes : {};

          skipNextSyncRef.current = true;
          setCustomVideos((prev) => {
            const merged = mergeVideosUnique(prev, remoteVideos);
            try {
              localStorage.setItem(CUSTOM_VIDEOS_KEY, JSON.stringify(merged));
            } catch {}
            return merged;
          });
          setBookmarkedIds((prev) => {
            const merged = Array.from(new Set([...prev, ...remoteBookmarks]));
            try {
              localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(merged));
            } catch {}
            return merged;
          });
          setWatchedIds((prev) => {
            const merged = Array.from(new Set([...prev, ...remoteWatched]));
            try {
              localStorage.setItem(WATCHED_KEY, JSON.stringify(merged));
            } catch {}
            return merged;
          });
          setVideoNotes((prev) => {
            const merged: Record<string, string> = { ...remoteNotes };
            for (const [k, v] of Object.entries(prev)) {
              if (v && v.trim()) merged[k] = v;
            }
            try {
              localStorage.setItem(NOTES_KEY, JSON.stringify(merged));
            } catch {}
            return merged;
          });
        } else {
          skipNextSyncRef.current = false;
        }
      })
      .catch(() => {
        skipNextSyncRef.current = false;
      })
      .finally(() => {
        if (active) {
          cloudHydratedRef.current = true;
        }
      });

    return () => {
      active = false;
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    };
  }, []);

  // Persist changes to cloud with debounce (never on every keystroke)
  useEffect(() => {
    if (!cloudHydratedRef.current) return;
    if (skipNextSyncRef.current) {
      skipNextSyncRef.current = false;
      return;
    }
    scheduleCloudSave({ customVideos, bookmarkedIds, watchedIds, videoNotes });
  }, [customVideos, bookmarkedIds, watchedIds, videoNotes]);

  // Auto-detect peer playlist share link (?sharePl=...)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const url = new URL(window.location.href);
      const param = url.searchParams.get('sharePl');
      if (param && param.startsWith(SHARE_PREFIX)) {
        setImportInput(param);
        setImportError(null);
        setIsImportModalOpen(true);
        setActiveMode('library');
        url.searchParams.delete('sharePl');
        window.history.replaceState({}, '', url.pathname + url.search + url.hash);
      }
    } catch {}
  }, []);

  useEffect(() => {
    let active = true;
    setIsCurriculumLoading(true);
    loadCurriculumForStream(currentStream, techBranch, currentAcademicYear)
      .then((curr) => {
        if (!active) return;
        setCurriculum(curr);
        setSelectedCurriculumSubject('all');
      })
      .catch(() => {
        if (active) setCurriculum(null);
      })
      .finally(() => {
        if (active) setIsCurriculumLoading(false);
      });
    return () => {
      active = false;
    };
  }, [currentStream, techBranch, currentAcademicYear]);

  const yearLabel = useMemo(
    () => ACADEMIC_YEARS_LIST.find((y) => y.id === currentAcademicYear)?.shortName || '3AS',
    [currentAcademicYear]
  );
  const yearSearchSuffix = YEAR_SEARCH_LABEL[currentAcademicYear];

  const watchedCustomCount = useMemo(
    () => customVideos.filter((v) => watchedIds.includes(v.id)).length,
    [customVideos, watchedIds]
  );
  const watchedPct = customVideos.length
    ? Math.round((watchedCustomCount / customVideos.length) * 100)
    : 0;

  const filteredTeachers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return TEACHERS_DIRECTORY.filter((entry) => {
      if (activeMode === 'favorites' && !bookmarkedIds.includes(entry.id)) return false;
      if (activeMode === 'directory' && onlyRelevantStream) {
        if (
          !entry.academicYears.includes(currentAcademicYear) ||
          !entry.streams.includes(currentStream)
        ) {
          return false;
        }
      }
      if (selectedSubject !== 'all' && entry.subject !== selectedSubject) return false;
      if (!q) return true;
      return (
        entry.teacherName.toLowerCase().includes(q) ||
        entry.subjectLabel.toLowerCase().includes(q) ||
        entry.specialty.toLowerCase().includes(q) ||
        entry.suggestedTopics.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [activeMode, bookmarkedIds, selectedSubject, searchQuery, onlyRelevantStream, currentAcademicYear, currentStream]);

  const filteredCustomVideos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return customVideos.filter((v) => {
      if (activeMode === 'favorites' && !bookmarkedIds.includes(v.id)) return false;
      if (selectedSubject !== 'all' && v.subject !== selectedSubject) return false;
      if (!q) return true;
      return (
        v.title.toLowerCase().includes(q) ||
        v.teacherName.toLowerCase().includes(q) ||
        v.description.toLowerCase().includes(q)
      );
    });
  }, [activeMode, bookmarkedIds, customVideos, selectedSubject, searchQuery]);

  const filteredCurriculumSubjects = useMemo(() => {
    if (!curriculum) return [];
    const q = searchQuery.trim().toLowerCase();
    return curriculum.subjects
      .filter((s) => selectedCurriculumSubject === 'all' || s.id === selectedCurriculumSubject)
      .map((s) => ({
        ...s,
        units: s.units.filter((u) => {
          if (!q) return true;
          return (
            s.name.toLowerCase().includes(q) ||
            u.title.toLowerCase().includes(q) ||
            u.lessons.some((l) => l.title.toLowerCase().includes(q))
          );
        }),
      }))
      .filter((s) => s.units.length > 0);
  }, [curriculum, selectedCurriculumSubject, searchQuery]);

  const toggleBookmark = (id: string) => {
    const updated = bookmarkedIds.includes(id)
      ? bookmarkedIds.filter((b) => b !== id)
      : [...bookmarkedIds, id];
    setBookmarkedIds(updated);
    try {
      localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(updated));
    } catch {}
  };

  const toggleWatched = (id: string) => {
    const updated = watchedIds.includes(id)
      ? watchedIds.filter((w) => w !== id)
      : [...watchedIds, id];
    setWatchedIds(updated);
    try {
      localStorage.setItem(WATCHED_KEY, JSON.stringify(updated));
    } catch {}
  };

  const handleOpenVideo = (v: VideoLesson) => {
    setActiveVideo(v);
    setCurrentNote(videoNotes[v.id] || '');
    setCopiedNote(false);
  };

  const handleSaveNote = (text: string) => {
    setCurrentNote(text);
    if (!activeVideo) return;
    const updated = { ...videoNotes, [activeVideo.id]: text };
    setVideoNotes(updated);
    try {
      localStorage.setItem(NOTES_KEY, JSON.stringify(updated));
    } catch {}
  };

  const handleCopyNote = async () => {
    if (!currentNote.trim()) return;
    try {
      await navigator.clipboard.writeText(currentNote);
      setCopiedNote(true);
      setTimeout(() => setCopiedNote(false), 1800);
    } catch {}
  };

  const handleDeleteCustomVideo = (id: string) => {
    const updated = customVideos.filter((v) => v.id !== id);
    setCustomVideos(updated);
    try {
      localStorage.setItem(CUSTOM_VIDEOS_KEY, JSON.stringify(updated));
    } catch {}
    if (activeVideo?.id === id) setActiveVideo(null);
  };

  const openAddModal = () => {
    setEditingVideoId(null);
    setCustomTitle('');
    setCustomTeacher('');
    setCustomSubject('math');
    setCustomUrlOrId('');
    setFormError(null);
    setIsAddModalOpen(true);
  };

  const openEditModal = (video: VideoLesson) => {
    setEditingVideoId(video.id);
    setCustomTitle(video.title);
    setCustomTeacher(video.teacherName);
    setCustomSubject(video.subject);
    const raw = getRawId(video.youtubeId);
    setCustomUrlOrId(
      isPlaylistRef(video.youtubeId)
        ? `https://www.youtube.com/playlist?list=${raw}`
        : `https://www.youtube.com/watch?v=${raw}`
    );
    setFormError(null);
    setIsAddModalOpen(true);
  };

  const handleSaveCustomVideo = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseYouTubeUrl(customUrlOrId);
    if (!parsed) {
      setFormError('أدخل رابط فيديو أو قائمة تشغيل يوتيوب صحيحاً (watch?v=... أو playlist?list=...).');
      return;
    }
    if (!customTitle.trim()) {
      setFormError('يرجى إدخال عنوان واضح للدرس أو قائمة التشغيل.');
      return;
    }

    const storedId = parsed.kind === 'playlist' ? `PL_REF:${parsed.id}` : parsed.id;
    const subjMeta = SUBJECTS_LIST.find((s) => s.id === customSubject);

    if (editingVideoId) {
      const updated = customVideos.map((v) =>
        v.id === editingVideoId
          ? {
              ...v,
              title: customTitle.trim(),
              teacherName: customTeacher.trim() || 'درس محفوظ شخصياً',
              subject: customSubject,
              youtubeId: storedId,
              duration: parsed.kind === 'playlist' ? 'قائمة تشغيل' : 'فيديو محفوظ',
              description: `${parsed.kind === 'playlist' ? 'قائمة تشغيل' : 'درس'} محفوظ لمادة ${subjMeta?.name || 'الدراسة'} (${yearLabel}).`,
            }
          : v
      );
      setCustomVideos(updated);
      try {
        localStorage.setItem(CUSTOM_VIDEOS_KEY, JSON.stringify(updated));
      } catch {}
    } else {
      const newVideo: VideoLesson = {
        id: `custom-${Date.now()}`,
        title: customTitle.trim(),
        teacherName: customTeacher.trim() || 'درس محفوظ شخصياً',
        subject: customSubject,
        youtubeId: storedId,
        duration: parsed.kind === 'playlist' ? 'قائمة تشغيل' : 'فيديو محفوظ',
        stream: [currentStream],
        category: 'lesson',
        description: `${parsed.kind === 'playlist' ? 'قائمة تشغيل' : 'درس'} محفوظ لمادة ${subjMeta?.name || 'الدراسة'} (${yearLabel}).`,
      };
      const updated = [newVideo, ...customVideos];
      setCustomVideos(updated);
      try {
        localStorage.setItem(CUSTOM_VIDEOS_KEY, JSON.stringify(updated));
      } catch {}
      setActiveMode('library');
    }

    setEditingVideoId(null);
    setCustomTitle('');
    setCustomTeacher('');
    setCustomUrlOrId('');
    setFormError(null);
    setIsAddModalOpen(false);
  };

  const directQuickSearchUrl = buildYouTubeSearchUrl(
    `${searchQuery.trim() || 'دروس مراجعة'} ${yearSearchSuffix}`
  );

  const favoritesCount =
    TEACHERS_DIRECTORY.filter((t) => bookmarkedIds.includes(t.id)).length +
    customVideos.filter((v) => bookmarkedIds.includes(v.id)).length;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-stone-800">
        <div className="space-y-1.5 text-right">
          <p className="text-xs font-bold text-teal-700 dark:text-teal-300">
            دليل الأساتذة والمكتبة الشخصية · {yearLabel}
          </p>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight text-balance">
            الأساتذة، البحث بالوحدات، ومكتبتي
          </h1>
          <p className="text-sm text-slate-600 dark:text-stone-300 max-w-2xl leading-relaxed">
            افتح بحث يوتيوب المباشر لأي أستاذ أو وحدة رسمية من منهاجك، واحفظ الفيديوهات أو قوائم التشغيل المفضلة مع تتبّع المشاهدة والملاحظات.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setImportError(null);
              setImportInput('');
              setIsImportModalOpen(true);
            }}
            className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 dark:border-stone-700 hover:bg-slate-100 dark:hover:bg-stone-800 text-slate-800 dark:text-stone-100 text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>استيراد قائمة</span>
          </button>
          {customVideos.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setCopiedShareCode(false);
                setCopiedShareLink(false);
                setShareScope(selectedSubject !== 'all' && filteredCustomVideos.length > 0 ? 'filtered' : 'all');
                setIsShareModalOpen(true);
              }}
              className="min-h-[44px] px-4 py-2.5 rounded-xl border border-teal-300 dark:border-teal-800 bg-teal-50/70 dark:bg-teal-950/30 hover:bg-teal-100 dark:hover:bg-teal-900/40 text-teal-800 dark:text-teal-200 text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Share2 className="w-4 h-4 shrink-0" />
              <span>مشاركة</span>
            </button>
          )}
          <button
            type="button"
            onClick={openAddModal}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>إضافة فيديو أو قائمة</span>
          </button>
        </div>
      </div>

      {importFeedback && (
        <div
          role="status"
          className="px-4 py-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-emerald-800 dark:text-emerald-200 flex items-center justify-between gap-2"
        >
          <span>{importFeedback}</span>
          <button
            type="button"
            onClick={() => setImportFeedback(null)}
            aria-label="إغلاق الرسالة"
            className="p-1 text-emerald-700 dark:text-emerald-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Mode Switcher + Search */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="وضع عرض مكتبة الأساتذة"
          className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-stone-800 overflow-x-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeMode === 'directory'}
            onClick={() => setActiveMode('directory')}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeMode === 'directory'
                ? 'bg-white dark:bg-stone-900 text-teal-700 dark:text-teal-300 shadow-sm'
                : 'text-slate-600 dark:text-stone-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            دليل الأساتذة ({filteredTeachers.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeMode === 'curriculum'}
            onClick={() => setActiveMode('curriculum')}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeMode === 'curriculum'
                ? 'bg-white dark:bg-stone-900 text-teal-700 dark:text-teal-300 shadow-sm'
                : 'text-slate-600 dark:text-stone-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            بحث بالوحدات الرسمية
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeMode === 'library'}
            onClick={() => setActiveMode('library')}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeMode === 'library'
                ? 'bg-white dark:bg-stone-900 text-teal-700 dark:text-teal-300 shadow-sm'
                : 'text-slate-600 dark:text-stone-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            مكتبتي ({customVideos.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeMode === 'favorites'}
            onClick={() => setActiveMode('favorites')}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeMode === 'favorites'
                ? 'bg-white dark:bg-stone-900 text-teal-700 dark:text-teal-300 shadow-sm'
                : 'text-slate-600 dark:text-stone-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            المفضلة ({favoritesCount})
          </button>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 xl:max-w-lg">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث عن أستاذ أو وحدة أو درس..."
              className="w-full min-h-[44px] pr-10 pl-3 rounded-xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm text-slate-900 dark:text-stone-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/40"
            />
          </div>

          {activeMode === 'directory' && (
            <button
              type="button"
              onClick={() => setOnlyRelevantStream((prev) => !prev)}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                onlyRelevantStream
                  ? 'border-teal-500/50 bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-200'
                  : 'border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-900 text-slate-600 dark:text-stone-300'
              }`}
            >
              {onlyRelevantStream ? 'حسب مستواي وشعبتي' : 'عرض كل السنوات'}
            </button>
          )}
        </div>
      </div>

      {/* Subject filter strip (directory / library / favorites) */}
      {activeMode !== 'curriculum' && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedSubject('all')}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              selectedSubject === 'all'
                ? 'bg-slate-900 dark:bg-white text-white dark:text-stone-900'
                : 'bg-slate-100 dark:bg-stone-800 text-slate-600 dark:text-stone-300 hover:bg-slate-200 dark:hover:bg-stone-700'
            }`}
          >
            جميع المواد
          </button>
          {SUBJECTS_LIST.map((subj) => (
            <button
              key={subj.id}
              type="button"
              onClick={() => setSelectedSubject(subj.id)}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                selectedSubject === subj.id
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-stone-900'
                  : 'bg-slate-100 dark:bg-stone-800 text-slate-600 dark:text-stone-300 hover:bg-slate-200 dark:hover:bg-stone-700'
              }`}
            >
              {subj.name}
            </button>
          ))}
        </div>
      )}

      {/* Curriculum subject filter strip */}
      {activeMode === 'curriculum' && curriculum && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedCurriculumSubject('all')}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              selectedCurriculumSubject === 'all'
                ? 'bg-slate-900 dark:bg-white text-white dark:text-stone-900'
                : 'bg-slate-100 dark:bg-stone-800 text-slate-600 dark:text-stone-300 hover:bg-slate-200 dark:hover:bg-stone-700'
            }`}
          >
            كل مواد {yearLabel}
          </button>
          {curriculum.subjects.map((subj) => (
            <button
              key={subj.id}
              type="button"
              onClick={() => setSelectedCurriculumSubject(subj.id)}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                selectedCurriculumSubject === subj.id
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-stone-900'
                  : 'bg-slate-100 dark:bg-stone-800 text-slate-600 dark:text-stone-300 hover:bg-slate-200 dark:hover:bg-stone-700'
              }`}
            >
              {subj.name}
            </button>
          ))}
        </div>
      )}

      {/* Progress summary strip for Personal Library */}
      {activeMode === 'library' && customVideos.length > 0 && (
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-stone-900 border border-slate-200 dark:border-stone-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-right space-y-0.5">
            <div className="text-xs font-bold text-slate-800 dark:text-stone-100">
              تقدّم مشاهدة مكتبتك الخاصة
            </div>
            <div className="text-xs text-slate-500 dark:text-stone-400 tabular-nums">
              شاهدت {watchedCustomCount} من أصل {customVideos.length} عنصر ({watchedPct}%)
            </div>
          </div>
          <div className="w-full sm:w-56 h-2 rounded-full bg-slate-200 dark:bg-stone-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-teal-600 dark:bg-teal-400 transition-[width] duration-300"
              style={{ width: `${watchedPct}%` }}
            />
          </div>
        </div>
      )}

      {/* CURRICULUM UNIT-BY-UNIT SEARCH VIEW */}
      {activeMode === 'curriculum' && (
        <>
          {isCurriculumLoading ? (
            <div className="p-10 text-center text-sm text-slate-500 dark:text-stone-400">
              جارٍ تحميل وحدات منهاجك الرسمي...
            </div>
          ) : filteredCurriculumSubjects.length === 0 ? (
            <div className="p-8 rounded-2xl border border-slate-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-center space-y-3">
              <Layers className="w-7 h-7 text-slate-400 mx-auto" />
              <p className="text-sm text-slate-600 dark:text-stone-300">
                لا توجد وحدات مطابقة لبحثك الحالي.
              </p>
              <a
                href={directQuickSearchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-bold inline-flex items-center gap-2"
              >
                <Youtube className="w-4 h-4" />
                <span>بحث مباشر في يوتيوب</span>
              </a>
            </div>
          ) : (
            <div className="space-y-6">
              {filteredCurriculumSubjects.map((subj) => (
                <section key={subj.id} className="space-y-3">
                  <div className="flex items-center justify-between gap-3 pb-2 border-b border-slate-200 dark:border-stone-800">
                    <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                      {subj.name}
                    </h2>
                    <span className="text-xs text-slate-500 dark:text-stone-400 tabular-nums">
                      معامل {subj.coefficient} · {subj.units.length} وحدات
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {subj.units.map((unit) => (
                      <div
                        key={unit.id}
                        className="p-4 rounded-xl bg-white dark:bg-stone-900 border border-slate-200 dark:border-stone-800 space-y-3 text-right"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                            {unit.title}
                          </h3>
                          <a
                            href={buildYouTubeSearchUrl(`${subj.name} ${unit.title} ${yearSearchSuffix}`)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[36px] px-3 py-1.5 rounded-lg bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 hover:bg-teal-100 dark:hover:bg-teal-900/50 transition-colors"
                          >
                            <span>شرح الوحدة</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>

                        {unit.lessons.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-1 border-t border-slate-100 dark:border-stone-800">
                            {unit.lessons.slice(0, 6).map((lesson) => (
                              <a
                                key={lesson.id}
                                href={buildYouTubeSearchUrl(`${subj.name} ${lesson.title} ${yearSearchSuffix}`)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="min-h-[32px] px-2.5 py-1 rounded-md bg-slate-50 dark:bg-stone-800/70 hover:bg-slate-100 dark:hover:bg-stone-800 text-xs text-slate-700 dark:text-stone-300 inline-flex items-center gap-1 transition-colors"
                              >
                                <span>{lesson.title}</span>
                                <ExternalLink className="w-2.5 h-2.5 opacity-60 shrink-0" />
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </>
      )}

      {/* DIRECTORY & FAVORITES TEACHERS */}
      {(activeMode === 'directory' || activeMode === 'favorites') && filteredTeachers.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredTeachers.map((entry) => {
            const isBookmarked = bookmarkedIds.includes(entry.id);
            const mainSearchUrl = buildYouTubeSearchUrl(
              `${entry.searchQueryBase} ${yearSearchSuffix}`
            );
            return (
              <article
                key={entry.id}
                className="p-5 rounded-2xl bg-white dark:bg-stone-900 border border-slate-200 dark:border-stone-800 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3 text-right">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="text-xs font-medium text-slate-500 dark:text-stone-400">
                        {entry.subjectLabel}
                      </div>
                      <h2 className="text-lg font-extrabold text-slate-900 dark:text-white leading-snug">
                        {entry.teacherName}
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleBookmark(entry.id)}
                      aria-label={isBookmarked ? 'إزالة من المفضلة' : 'حفظ في المفضلة'}
                      className={`min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                        isBookmarked
                          ? 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40'
                          : 'text-slate-400 hover:text-slate-700 dark:hover:text-stone-200 hover:bg-slate-100 dark:hover:bg-stone-800'
                      }`}
                    >
                      {isBookmarked ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                    </button>
                  </div>

                  <p className="text-sm text-slate-600 dark:text-stone-300 leading-relaxed">
                    {entry.specialty}
                  </p>

                  <div className="pt-2 border-t border-slate-100 dark:border-stone-800 space-y-2">
                    <div className="text-xs font-bold text-slate-500 dark:text-stone-400">
                      روابط بحث مباشر عن أبرز الدروس:
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {entry.suggestedTopics.map((topic) => (
                        <a
                          key={topic}
                          href={buildYouTubeSearchUrl(
                            `${entry.searchQueryBase} ${topic} ${yearSearchSuffix}`
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[36px] px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-stone-800/80 hover:bg-teal-50 dark:hover:bg-teal-950/40 border border-slate-200 dark:border-stone-700 text-xs font-semibold text-slate-700 dark:text-stone-200 hover:text-teal-700 dark:hover:text-teal-300 inline-flex items-center gap-1.5 transition-colors"
                        >
                          <span>{topic}</span>
                          <ExternalLink className="w-3 h-3 opacity-60 shrink-0" />
                        </a>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <a
                    href={mainSearchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                  >
                    <Youtube className="w-4 h-4 shrink-0" />
                    <span>فتح دروس الأستاذ</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </a>
                  {onAskAIAboutLesson && (
                    <button
                      type="button"
                      onClick={() =>
                        onAskAIAboutLesson(entry.suggestedTopics[0] || entry.specialty, entry.subjectLabel)
                      }
                      className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 dark:border-stone-700 hover:bg-slate-100 dark:hover:bg-stone-800 text-xs font-bold text-slate-800 dark:text-stone-100 inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                    >
                      <Bot className="w-4 h-4 shrink-0" />
                      <span>اسأل المرشد</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* DIRECTORY EMPTY STATE */}
      {activeMode === 'directory' && filteredTeachers.length === 0 && (
        <div className="p-8 rounded-2xl border border-slate-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-center space-y-4">
          <BookOpen className="w-8 h-8 text-slate-400 mx-auto" />
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              لا توجد بطاقة مطابقة للبحث الحالي
            </h3>
            <p className="text-sm text-slate-500 dark:text-stone-400">
              ابحث مباشرةً في يوتيوب عن «{searchQuery.trim() || 'الدرس المطلوب'}» لصفّك ({yearLabel}).
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <a
              href={directQuickSearchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-bold inline-flex items-center gap-2 transition-colors"
            >
              <Youtube className="w-4 h-4" />
              <span>ابحث في يوتيوب مباشرةً</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            {onlyRelevantStream && (
              <button
                type="button"
                onClick={() => setOnlyRelevantStream(false)}
                className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 dark:border-stone-700 text-sm font-bold text-slate-700 dark:text-stone-200 hover:bg-slate-100 dark:hover:bg-stone-800 cursor-pointer"
              >
                عرض كل السنوات
              </button>
            )}
          </div>
        </div>
      )}

      {/* PERSONAL SAVED LIBRARY & FAVORITES VIDEOS */}
      {(activeMode === 'library' || activeMode === 'favorites') && filteredCustomVideos.length > 0 && (
        <div className="space-y-3">
          {activeMode === 'favorites' && (
            <h3 className="text-xs font-extrabold text-slate-500 dark:text-stone-400">
              الفيديوهات والقوائم المحفوظة في المفضلة
            </h3>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredCustomVideos.map((video) => {
              const subjName =
                SUBJECTS_LIST.find((s) => s.id === video.subject)?.name || 'مادة دراسية';
              const hasNote = Boolean(videoNotes[video.id]?.trim());
              const isWatched = watchedIds.includes(video.id);
              const isBookmarked = bookmarkedIds.includes(video.id);
              const isPlaylist = isPlaylistRef(video.youtubeId);
              const rawId = getRawId(video.youtubeId);
              const ytWatchUrl = isPlaylist
                ? `https://www.youtube.com/playlist?list=${rawId}`
                : `https://www.youtube.com/watch?v=${rawId}`;

              return (
                <article
                  key={video.id}
                  className="p-4 rounded-2xl bg-white dark:bg-stone-900 border border-slate-200 dark:border-stone-800 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2 text-right">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-stone-400">
                      <span className="inline-flex items-center gap-1.5">
                        {isPlaylist && <ListVideo className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />}
                        <span>{subjName}</span>
                        {isPlaylist && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>قائمة</span>
                          </>
                        )}
                      </span>
                      <div className="flex items-center gap-1">
                        {hasNote && (
                          <span title="توجد ملاحظات محفوظة" className="text-teal-600 dark:text-teal-400">
                            <FileText className="w-3.5 h-3.5" />
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => toggleBookmark(video.id)}
                          aria-label={isBookmarked ? 'إزالة من المفضلة' : 'حفظ في المفضلة'}
                          className="p-1 text-slate-400 hover:text-amber-500 cursor-pointer"
                        >
                          {isBookmarked ? (
                            <BookmarkCheck className="w-4 h-4 text-amber-500" />
                          ) : (
                            <Bookmark className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-white leading-snug">
                      {video.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-stone-400">
                      {video.teacherName}
                    </p>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-stone-800">
                    <button
                      type="button"
                      onClick={() => toggleWatched(video.id)}
                      className={`w-full min-h-[36px] px-3 py-1 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        isWatched
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                          : 'bg-slate-50 dark:bg-stone-800 text-slate-600 dark:text-stone-300 border border-slate-200 dark:border-stone-700'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{isWatched ? 'تمت المشاهدة' : 'تحديد كمُشاهد'}</span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleOpenVideo(video)}
                        className="flex-1 min-h-[42px] px-3 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>فتح وملاحظات</span>
                      </button>
                      <a
                        href={ytWatchUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="فتح في يوتيوب"
                        aria-label="فتح في يوتيوب"
                        className="min-w-[40px] min-h-[42px] rounded-xl border border-slate-200 dark:border-stone-700 hover:bg-slate-100 dark:hover:bg-stone-800 text-slate-600 dark:text-stone-300 flex items-center justify-center transition-colors shrink-0"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                      <button
                        type="button"
                        onClick={() => openEditModal(video)}
                        title="تعديل"
                        aria-label="تعديل"
                        className="min-w-[40px] min-h-[42px] rounded-xl border border-slate-200 dark:border-stone-700 hover:bg-slate-100 dark:hover:bg-stone-800 text-slate-600 dark:text-stone-300 flex items-center justify-center cursor-pointer transition-colors shrink-0"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCustomVideo(video.id)}
                        title="حذف"
                        aria-label="حذف"
                        className="min-w-[40px] min-h-[42px] rounded-xl border border-slate-200 dark:border-stone-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-500 hover:text-rose-600 flex items-center justify-center cursor-pointer transition-colors shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* EMPTY STATES FOR LIBRARY / FAVORITES */}
      {activeMode === 'library' && filteredCustomVideos.length === 0 && (
        <div className="p-10 rounded-2xl border border-slate-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-center space-y-4">
          <Play className="w-8 h-8 text-slate-400 mx-auto" />
          <div className="space-y-1 max-w-md mx-auto">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              مكتبتك الخاصة فارغة حالياً
            </h3>
            <p className="text-sm text-slate-500 dark:text-stone-400 leading-relaxed">
              أضف رابط أي درس أو قائمة تشغيل كاملة من يوتيوب لتحفظها هنا مع تتبّع المشاهدة وملاحظاتك الخاصة.
            </p>
          </div>
          <button
            type="button"
            onClick={openAddModal}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>أضف أول درس أو قائمة</span>
          </button>
        </div>
      )}

      {activeMode === 'favorites' && filteredTeachers.length === 0 && filteredCustomVideos.length === 0 && (
        <div className="p-10 rounded-2xl border border-slate-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-center space-y-2">
          <Bookmark className="w-8 h-8 text-slate-400 mx-auto" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            لا توجد عناصر في المفضلة بعد
          </h3>
          <p className="text-sm text-slate-500 dark:text-stone-400">
            اضغط على أيقونة الحفظ بجانب أي أستاذ أو درس لتجدها هنا بسرعة عند المراجعة.
          </p>
        </div>
      )}

      {/* Video / Playlist Viewer & Notes Modal */}
      {activeVideo && (() => {
        const isPlaylist = isPlaylistRef(activeVideo.youtubeId);
        const rawId = getRawId(activeVideo.youtubeId);
        const embedUrl = isPlaylist
          ? `https://www.youtube-nocookie.com/embed/videoseries?list=${rawId}`
          : `https://www.youtube-nocookie.com/embed/${rawId}?rel=0`;
        const extUrl = isPlaylist
          ? `https://www.youtube.com/playlist?list=${rawId}`
          : `https://www.youtube.com/watch?v=${rawId}`;
        const isWatched = watchedIds.includes(activeVideo.id);
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/85 backdrop-blur-md overflow-y-auto"
            role="dialog"
            aria-modal="true"
            onClick={(e) => {
              if (e.target === e.currentTarget) setActiveVideo(null);
            }}
          >
            <div className="w-full max-w-3xl rounded-2xl bg-white dark:bg-stone-900 border border-slate-200 dark:border-stone-800 shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
              <div className="px-5 py-4 border-b border-slate-200 dark:border-stone-800 flex items-start justify-between gap-3">
                <div className="text-right min-w-0">
                  <h2 className="text-base font-extrabold text-slate-900 dark:text-white leading-snug">
                    {activeVideo.title}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-stone-400 mt-0.5">
                    {activeVideo.teacherName} {isPlaylist ? '· قائمة تشغيل' : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveVideo(null)}
                  className="min-w-[44px] min-h-[44px] rounded-xl hover:bg-slate-100 dark:hover:bg-stone-800 text-slate-500 flex items-center justify-center cursor-pointer shrink-0"
                  aria-label="إغلاق"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                <div className="aspect-video w-full rounded-xl overflow-hidden bg-slate-900">
                  <iframe
                    src={embedUrl}
                    title={activeVideo.title}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => toggleWatched(activeVideo.id)}
                    className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                      isWatched
                        ? 'bg-emerald-600 text-white'
                        : 'border border-slate-300 dark:border-stone-700 text-slate-800 dark:text-stone-100 hover:bg-slate-100 dark:hover:bg-stone-800'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{isWatched ? 'مكتمل المشاهدة' : 'تحديد كمُشاهد'}</span>
                  </button>

                  <div className="flex items-center gap-2">
                    {onAskAIAboutLesson && (
                      <button
                        type="button"
                        onClick={() => {
                          const title = activeVideo.title;
                          const subj = SUBJECTS_LIST.find((s) => s.id === activeVideo.subject)?.name || '';
                          setActiveVideo(null);
                          onAskAIAboutLesson(title, subj);
                        }}
                        className="min-h-[40px] px-3.5 py-1.5 rounded-lg border border-slate-300 dark:border-stone-700 text-slate-800 dark:text-stone-100 text-xs font-bold inline-flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-stone-800 cursor-pointer"
                      >
                        <Bot className="w-3.5 h-3.5" />
                        <span>اسأل المرشد</span>
                      </button>
                    )}
                    <a
                      href={extUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <span>فتح في يوتيوب</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>

                <div className="space-y-2 text-right">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="video-study-note"
                      className="text-xs font-bold text-slate-700 dark:text-stone-200"
                    >
                      ملاحظاتك الخاصة (تُحفظ تلقائياً):
                    </label>
                    {currentNote.trim() && (
                      <button
                        type="button"
                        onClick={handleCopyNote}
                        className="text-xs font-bold text-teal-700 dark:text-teal-300 inline-flex items-center gap-1 cursor-pointer hover:underline"
                      >
                        {copiedNote ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedNote ? 'تم النسخ' : 'نسخ الملاحظات'}</span>
                      </button>
                    )}
                  </div>
                  <textarea
                    id="video-study-note"
                    rows={4}
                    value={currentNote}
                    onChange={(e) => handleSaveNote(e.target.value)}
                    placeholder="دوّن القوانين، الدقائق المهمة، أو الأسئلة التي تريد مراجعتها لاحقاً..."
                    className="w-full p-3 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-800/70 text-sm text-slate-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                  />
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Add / Edit Custom Video or Playlist Modal */}
      {isAddModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/80 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsAddModalOpen(false);
          }}
        >
          <form
            onSubmit={handleSaveCustomVideo}
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-stone-900 border border-slate-200 dark:border-stone-800 shadow-2xl p-5 sm:p-6 space-y-4 text-right"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                {editingVideoId ? 'تعديل العنصر المحفوظ' : 'إضافة فيديو أو قائمة تشغيل يوتيوب'}
              </h2>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="min-w-[44px] min-h-[44px] rounded-xl hover:bg-slate-100 dark:hover:bg-stone-800 text-slate-500 flex items-center justify-center cursor-pointer"
                aria-label="إغلاق"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <p className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-bold text-rose-700 dark:text-rose-300">
                {formError}
              </p>
            )}

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-stone-200">
                رابط فيديو أو قائمة تشغيل يوتيوب
              </label>
              <input
                type="text"
                dir="ltr"
                value={customUrlOrId}
                onChange={(e) => setCustomUrlOrId(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=... أو playlist?list=..."
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-sm text-slate-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-teal-500/40"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-stone-200">
                عنوان الدرس أو السلسلة
              </label>
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="مثال: سلسلة الدوال الأسية الكاملة"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-sm text-slate-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-teal-500/40"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-stone-200">
                  اسم الأستاذ (اختياري)
                </label>
                <input
                  type="text"
                  value={customTeacher}
                  onChange={(e) => setCustomTeacher(e.target.value)}
                  placeholder="الأستاذ..."
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-sm text-slate-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-stone-200">
                  المادة
                </label>
                <select
                  value={customSubject}
                  onChange={(e) => setCustomSubject(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-sm text-slate-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                >
                  {SUBJECTS_LIST.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 dark:border-stone-700 text-sm font-bold text-slate-700 dark:text-stone-200 cursor-pointer hover:bg-slate-100 dark:hover:bg-stone-800"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="min-h-[44px] px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-bold cursor-pointer transition-colors"
              >
                {editingVideoId ? 'حفظ التعديلات' : 'حفظ في مكتبتي'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Share Playlist Modal */}
      {isShareModalOpen && (() => {
        const listToShare = shareScope === 'filtered' && filteredCustomVideos.length > 0
          ? filteredCustomVideos
          : customVideos;
        const shareCode = encodePlaylistShareCode(listToShare);
        const shareLink = typeof window !== 'undefined'
          ? `${window.location.origin}${window.location.pathname}?sharePl=${encodeURIComponent(shareCode)}`
          : shareCode;
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/80 backdrop-blur-md"
            role="dialog"
            aria-modal="true"
            onClick={(e) => {
              if (e.target === e.currentTarget) setIsShareModalOpen(false);
            }}
          >
            <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-stone-900 border border-slate-200 dark:border-stone-800 shadow-2xl p-5 sm:p-6 space-y-4 text-right">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  مشاركة قائمة الفيديوهات مع زملائك
                </h2>
                <button
                  type="button"
                  onClick={() => setIsShareModalOpen(false)}
                  className="min-w-[44px] min-h-[44px] rounded-xl hover:bg-slate-100 dark:hover:bg-stone-800 text-slate-500 flex items-center justify-center cursor-pointer"
                  aria-label="إغلاق"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <p className="text-xs sm:text-sm text-slate-600 dark:text-stone-300 leading-relaxed">
                انسخ رمز القائمة أو الرابط وأرسله لأي زميل؛ عند لصقه في «استيراد قائمة» أو فتح الرابط تُضاف الدروس إلى مكتبته فوراً دون تكرار.
              </p>

              {selectedSubject !== 'all' && filteredCustomVideos.length > 0 && filteredCustomVideos.length < customVideos.length && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShareScope('filtered')}
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                      shareScope === 'filtered'
                        ? 'bg-teal-600 text-white'
                        : 'bg-slate-100 dark:bg-stone-800 text-slate-700 dark:text-stone-300'
                    }`}
                  >
                    المادة الحالية ({filteredCustomVideos.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setShareScope('all')}
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                      shareScope === 'all'
                        ? 'bg-teal-600 text-white'
                        : 'bg-slate-100 dark:bg-stone-800 text-slate-700 dark:text-stone-300'
                    }`}
                  >
                    كل المكتبة ({customVideos.length})
                  </button>
                </div>
              )}

              <textarea
                readOnly
                dir="ltr"
                rows={4}
                value={shareCode}
                className="w-full p-3 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-800 text-xs font-mono text-slate-700 dark:text-stone-200 break-all focus:outline-none"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(shareCode);
                      setCopiedShareCode(true);
                      setTimeout(() => setCopiedShareCode(false), 1800);
                    } catch {}
                  }}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  {copiedShareCode ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedShareCode ? 'تم نسخ الرمز' : 'نسخ رمز القائمة'}</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(shareLink);
                      setCopiedShareLink(true);
                      setTimeout(() => setCopiedShareLink(false), 1800);
                    } catch {}
                  }}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 dark:border-stone-700 hover:bg-slate-100 dark:hover:bg-stone-800 text-slate-800 dark:text-stone-100 text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  {copiedShareLink ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
                  <span>{copiedShareLink ? 'تم نسخ الرابط' : 'نسخ رابط مباشر'}</span>
                </button>
              </div>
              {listToShare.length > 40 && (
                <p className="text-xs text-amber-700 dark:text-amber-300">
                  تتم مشاركة أول 40 عنصراً للحفاظ على قصر الرمز وسهولة إرساله.
                </p>
              )}
            </div>
          </div>
        );
      })()}

      {/* Import Peer Playlist Modal */}
      {isImportModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/80 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsImportModalOpen(false);
          }}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const decoded = decodePlaylistShareCode(importInput, currentStream, yearLabel);
              if (!decoded) {
                setImportError('الرمز أو الرابط غير صالح. تأكد من لصقه كاملاً كما أرسله زميلك (يبدأ بـ TALEB_PL:).');
                return;
              }
              const beforeLen = customVideos.length;
              const merged = mergeVideosUnique(customVideos, decoded);
              const addedCount = merged.length - beforeLen;
              setCustomVideos(merged);
              try {
                localStorage.setItem(CUSTOM_VIDEOS_KEY, JSON.stringify(merged));
              } catch {}
              setIsImportModalOpen(false);
              setImportInput('');
              setImportError(null);
              setActiveMode('library');
              setImportFeedback(
                addedCount > 0
                  ? `تم استيراد ${addedCount} ${addedCount === 1 ? 'عنصر جديد' : 'عناصر جديدة'} إلى مكتبتك الخاصة.`
                  : 'جميع عناصر هذه القائمة موجودة مسبقاً في مكتبتك.'
              );
            }}
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-stone-900 border border-slate-200 dark:border-stone-800 shadow-2xl p-5 sm:p-6 space-y-4 text-right"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                استيراد قائمة فيديوهات زميل
              </h2>
              <button
                type="button"
                onClick={() => setIsImportModalOpen(false)}
                className="min-w-[44px] min-h-[44px] rounded-xl hover:bg-slate-100 dark:hover:bg-stone-800 text-slate-500 flex items-center justify-center cursor-pointer"
                aria-label="إغلاق"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {importError && (
              <p className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-bold text-rose-700 dark:text-rose-300">
                {importError}
              </p>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="import-playlist-code"
                className="block text-xs font-bold text-slate-700 dark:text-stone-200"
              >
                الصق رمز القائمة (TALEB_PL:...) أو رابط المشاركة
              </label>
              <textarea
                id="import-playlist-code"
                dir="ltr"
                rows={4}
                value={importInput}
                onChange={(e) => {
                  setImportInput(e.target.value);
                  setImportError(null);
                }}
                placeholder="TALEB_PL:..."
                className="w-full p-3 rounded-xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-xs font-mono text-slate-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-teal-500/40"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsImportModalOpen(false)}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 dark:border-stone-700 text-sm font-bold text-slate-700 dark:text-stone-200 cursor-pointer hover:bg-slate-100 dark:hover:bg-stone-800"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="min-h-[44px] px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-bold cursor-pointer transition-colors"
              >
                دمج في مكتبتي
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
