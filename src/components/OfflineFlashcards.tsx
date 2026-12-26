import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  RotateCw,
  ChevronRight,
  ChevronLeft,
  Shuffle,
  CheckCircle2,
  Repeat,
  WifiOff,
  Sparkles,
  Filter,
  Plus,
  Trash2,
  X,
  Edit3,
  Search,
  List,
  CreditCard,
} from 'lucide-react';
import { MathRenderer } from './MathRenderer';
import {
  FLASHCARDS_DATA,
  FLASHCARD_CATEGORY_META,
  FlashcardCategory,
  FlashcardItem,
} from '../data/flashcardsData';
import { AcademicYearType, StreamType } from '../types';
import { ACADEMIC_YEARS_LIST, getStreamLabel } from '../data/streamsData';
import { soundEngine } from '../utils/audio';
import { recordFlashcardActivity } from '../utils/studyProgressStore';

interface OfflineFlashcardsProps {
  currentStream: StreamType;
  currentAcademicYear: AcademicYearType;
  initialSubject?: string;
  subjectTrigger?: number;
  initialCardId?: string;
  cardTrigger?: number;
}

interface CustomFlashcard extends FlashcardItem {
  isCustom: true;
  createdAt: number;
}

const MASTERED_KEY = 'taleb_flashcards_mastered';
const CUSTOM_KEY = 'taleb_flashcards_custom';

const SUBJECT_PRESETS = [
  'الرياضيات',
  'العلوم الفيزيائية',
  'علوم الطبيعة والحياة',
  'التاريخ والجغرافيا',
  'العلوم الإسلامية',
  'الفلسفة',
  'اللغة العربية وآدابها',
  'اللغة الفرنسية',
  'اللغة الإنجليزية',
  'التسيير المحاسبي والمالي',
  'الاقتصاد والمناجمنت والقانون',
  'التكنولوجيا (الهندسة الكهربائية)',
  'التكنولوجيا (الهندسة المدنية)',
  'التكنولوجيا (الهندسة الميكانيكية)',
  'التكنولوجيا (هندسة الطرائق)',
  'التربية المدنية',
];

function readCustomCards(): CustomFlashcard[] {
  try {
    const raw = localStorage.getItem(CUSTOM_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const OfflineFlashcards: React.FC<OfflineFlashcardsProps> = React.memo(({
  currentStream,
  currentAcademicYear,
  initialSubject,
  subjectTrigger,
  initialCardId,
  cardTrigger,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'custom' | FlashcardCategory>('all');
  const [selectedSubject, setSelectedSubject] = useState<string>(initialSubject || 'all');
  const [onlyUnmastered, setOnlyUnmastered] = useState(false);
  const [isFlipped, setIsFlipped] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [cardSearch, setCardSearch] = useState('');
  const [viewMode, setViewMode] = useState<'card' | 'list'>('card');

  const [masteredIds, setMasteredIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(MASTERED_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [customCards, setCustomCards] = useState<CustomFlashcard[]>(() => readCustomCards());
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [formFront, setFormFront] = useState('');
  const [formBack, setFormBack] = useState('');
  const [formSubject, setFormSubject] = useState('التاريخ والجغرافيا');
  const [formCategory, setFormCategory] = useState<FlashcardCategory>('terms');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    setSelectedSubject('all');
    setCurrentIndex(0);
    setIsFlipped(false);
  }, [currentAcademicYear, currentStream]);

  useEffect(() => {
    if (initialSubject && subjectTrigger) {
      setSelectedCategory('all');
      setOnlyUnmastered(false);
      setCardSearch('');
      setSelectedSubject(initialSubject);
      setCurrentIndex(0);
      setIsFlipped(false);
    }
  }, [initialSubject, subjectTrigger]);

  const saveCustomCards = (next: CustomFlashcard[]) => {
    setCustomCards(next);
    try {
      localStorage.setItem(CUSTOM_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event('storage'));
    } catch {}
  };

  const levelCards = useMemo<Array<FlashcardItem & { isCustom?: boolean }>>(() => {
    const builtIn = FLASHCARDS_DATA.filter((card) => {
      if (!card.academicYears.includes(currentAcademicYear)) return false;
      if (currentAcademicYear === '4am_bem') return card.stream.includes('middle_school');
      return card.stream.includes(currentStream);
    });
    const userOwned = customCards.filter((c) => {
      if (!c.academicYears.includes(currentAcademicYear)) return false;
      if (currentAcademicYear === '4am_bem') return c.stream.includes('middle_school');
      return c.stream.includes(currentStream);
    });
    return [...userOwned, ...builtIn];
  }, [currentAcademicYear, currentStream, customCards]);

  const customCountInLevel = useMemo(
    () => levelCards.filter((c) => c.isCustom).length,
    [levelCards]
  );

  const subjects = useMemo(() => {
    const map = new Map<string, number>();
    levelCards.forEach((c) => map.set(c.subject, (map.get(c.subject) || 0) + 1));
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [levelCards]);

  const deck = useMemo(() => {
    const q = cardSearch.trim().toLowerCase();
    const filtered = levelCards.filter((c) => {
      if (selectedCategory === 'custom' && !c.isCustom) return false;
      if (selectedCategory !== 'all' && selectedCategory !== 'custom' && c.category !== selectedCategory) return false;
      if (selectedSubject !== 'all' && c.subject !== selectedSubject) return false;
      if (onlyUnmastered && masteredIds.includes(c.id)) return false;
      if (q && !c.front.toLowerCase().includes(q) && !c.back.toLowerCase().includes(q) && !c.subject.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
    if (shuffleSeed === 0) return filtered;
    const copy = [...filtered];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = (i * 31 + shuffleSeed * 17) % (i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }, [levelCards, selectedCategory, selectedSubject, onlyUnmastered, masteredIds, shuffleSeed, cardSearch]);

  const lastHandledCardJumpRef = useRef<number>(0);

  useEffect(() => {
    if (!initialCardId || !cardTrigger) return;
    if (lastHandledCardJumpRef.current === cardTrigger) return;
    lastHandledCardJumpRef.current = cardTrigger;

    setSelectedCategory('all');
    setSelectedSubject('all');
    setOnlyUnmastered(false);
    setCardSearch('');
    setShuffleSeed(0);
    setViewMode('card');
    setIsFlipped(false);
    const idx = levelCards.findIndex((c) => c.id === initialCardId);
    if (idx >= 0) setCurrentIndex(idx);
  }, [initialCardId, cardTrigger, levelCards]);

  const safeIndex = deck.length > 0 ? Math.min(currentIndex, deck.length - 1) : 0;
  const activeCard = deck[safeIndex];

  const masteredInLevel = levelCards.filter((c) => masteredIds.includes(c.id)).length;
  const masteryPercent = levelCards.length > 0 ? Math.round((masteredInLevel / levelCards.length) * 100) : 0;
  const yearLabel = ACADEMIC_YEARS_LIST.find((y) => y.id === currentAcademicYear)?.shortName || currentAcademicYear;

  const saveMastered = (next: string[]) => {
    setMasteredIds(next);
    try {
      localStorage.setItem(MASTERED_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event('storage'));
    } catch {}
  };

  const handleMarkMastered = (id: string, subject: string) => {
    if (!masteredIds.includes(id)) {
      saveMastered([...masteredIds, id]);
      recordFlashcardActivity(subject, 1);
    }
    soundEngine.playSuccessPing();
    setIsFlipped(false);
    if (deck.length > 1) {
      setCurrentIndex((prev) => (prev + 1) % deck.length);
    }
  };

  const handleMarkNeedsReview = (id: string, subject: string) => {
    if (masteredIds.includes(id)) {
      saveMastered(masteredIds.filter((x) => x !== id));
      recordFlashcardActivity(subject, -1);
    }
    soundEngine.playSoftClick();
    setIsFlipped(false);
    if (deck.length > 1) {
      setCurrentIndex((prev) => (prev + 1) % deck.length);
    }
  };

  const resetForm = () => {
    setFormFront('');
    setFormBack('');
    setFormCategory('terms');
    setEditingId(null);
    setFormError('');
  };

  const handleSaveCustomCard = (e: React.FormEvent) => {
    e.preventDefault();
    const front = formFront.trim();
    const back = formBack.trim();
    if (!front || !back) {
      setFormError('يرجى كتابة وجه السؤال/المصطلح والإجابة معاً.');
      return;
    }

    if (editingId) {
      const updated = customCards.map((c) =>
        c.id === editingId
          ? { ...c, front, back, subject: formSubject, category: formCategory }
          : c
      );
      saveCustomCards(updated);
    } else {
      const newCard: CustomFlashcard = {
        id: `fc-user-${Date.now()}`,
        academicYears: [currentAcademicYear],
        stream: currentAcademicYear === '4am_bem' ? ['middle_school'] : [currentStream],
        subject: formSubject,
        category: formCategory,
        front,
        back,
        isCustom: true,
        createdAt: Date.now(),
      };
      saveCustomCards([newCard, ...customCards]);
      setSelectedCategory('all');
      setSelectedSubject('all');
      setOnlyUnmastered(false);
      setCurrentIndex(0);
      setIsFlipped(false);
    }

    soundEngine.playSuccessPing();
    resetForm();
    setShowCreateForm(false);
  };

  const handleEditCustomCard = (card: FlashcardItem) => {
    setEditingId(card.id);
    setFormFront(card.front);
    setFormBack(card.back);
    setFormSubject(card.subject);
    setFormCategory(card.category);
    setFormError('');
    setShowCreateForm(true);
  };

  const handleDeleteCustomCard = (id: string) => {
    saveCustomCards(customCards.filter((c) => c.id !== id));
    if (masteredIds.includes(id)) {
      saveMastered(masteredIds.filter((x) => x !== id));
    }
    setConfirmDeleteId(null);
    setIsFlipped(false);
    setCurrentIndex(0);
    soundEngine.playSoftClick();
  };

  return (
    <div className="space-y-5 animate-fade-in" dir="rtl">
      {/* Header Banner */}
      <div className="rounded-3xl border border-amber-200 dark:border-amber-800/60 bg-gradient-to-l from-amber-50 via-white to-teal-50/70 dark:from-amber-950/30 dark:via-stone-900 dark:to-teal-950/30 p-5 sm:p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
                بطاقات الحفظ السريع (التواريخ والقوانين والمصطلحات)
              </h3>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-[11px] font-bold">
                <WifiOff className="w-3 h-3" />
                <span>دون إنترنت</span>
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-stone-300">
              مخصصة لمستواك: <strong>{yearLabel}</strong> · <strong>{getStreamLabel(currentStream)}</strong> — يمكنك أيضاً إنشاء بطاقاتك الخاصة وحفظها في جهازك.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                resetForm();
                setShowCreateForm((v) => !v);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer transition shadow-sm"
            >
              {showCreateForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              <span>{showCreateForm ? 'إغلاق النموذج' : 'إضافة بطاقتي الخاصة'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setShuffleSeed((s) => s + 1);
                setCurrentIndex(0);
                setIsFlipped(false);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-stone-800 border border-slate-200 dark:border-stone-700 text-xs font-bold text-slate-700 dark:text-stone-200 hover:border-amber-400 cursor-pointer transition"
            >
              <Shuffle className="w-3.5 h-3.5 text-amber-600" />
              <span>خلط البطاقات</span>
            </button>
          </div>
        </div>

        {/* Mastery Progress Bar */}
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between text-[11px] font-bold">
            <span className="text-amber-800 dark:text-amber-300">
              البطاقات المتقَنة: {masteredInLevel} / {levelCards.length} ({masteryPercent}%)
            </span>
            <button
              type="button"
              onClick={() => {
                setOnlyUnmastered((v) => !v);
                setCurrentIndex(0);
                setIsFlipped(false);
              }}
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg border cursor-pointer transition ${
                onlyUnmastered
                  ? 'bg-amber-500 text-white border-amber-500'
                  : 'bg-white/80 dark:bg-stone-800 text-slate-600 dark:text-stone-300 border-slate-200 dark:border-stone-700'
              }`}
            >
              <Filter className="w-3 h-3" />
              <span>{onlyUnmastered ? 'غير المتقَنة فقط ✓' : 'إخفاء المتقَنة'}</span>
            </button>
          </div>
          <div className="w-full h-2 rounded-full bg-white/80 dark:bg-stone-800 overflow-hidden border border-amber-200/60 dark:border-amber-800/40">
            <div
              className="h-full bg-gradient-to-l from-amber-500 to-emerald-500 transition-all duration-300"
              style={{ width: `${masteryPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Create / Edit Custom Flashcard Form */}
      {showCreateForm && (
        <form
          onSubmit={handleSaveCustomCard}
          className="rounded-3xl border border-teal-300 dark:border-teal-800 bg-white dark:bg-stone-900 p-5 space-y-4 shadow-sm animate-fade-in"
        >
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-teal-600" />
              <span>{editingId ? 'تعديل بطاقتك الخاصة' : 'إنشاء بطاقة حفظ جديدة خاصة بك'}</span>
            </h4>
            <button
              type="button"
              onClick={() => {
                resetForm();
                setShowCreateForm(false);
              }}
              className="text-xs font-bold text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              إلغاء
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-stone-300 mb-1">
                المادة
              </label>
              <select
                value={formSubject}
                onChange={(e) => setFormSubject(e.target.value)}
                className="w-full text-xs font-bold rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-800 px-3 py-2 text-slate-800 dark:text-white outline-none focus:ring-2 focus:ring-teal-500"
              >
                {SUBJECT_PRESETS.map((subj) => (
                  <option key={subj} value={subj}>{subj}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-stone-300 mb-1">
                التصنيف
              </label>
              <select
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value as FlashcardCategory)}
                className="w-full text-xs font-bold rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-800 px-3 py-2 text-slate-800 dark:text-white outline-none focus:ring-2 focus:ring-teal-500"
              >
                <option value="terms">مصطلحات وتعريفات</option>
                <option value="laws">قوانين وعلاقات</option>
                <option value="dates">تواريخ ومعالم</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-stone-300 mb-1">
              الوجه الأمامي (السؤال، المصطلح، التاريخ أو اسم القانون)
            </label>
            <input
              type="text"
              value={formFront}
              onChange={(e) => {
                setFormFront(e.target.value);
                if (formError) setFormError('');
              }}
              placeholder="مثال: ما هو قانون المردود الكيميائي؟"
              className="w-full text-xs sm:text-sm font-medium rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-800 px-3.5 py-2.5 text-slate-800 dark:text-white outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-stone-300 mb-1">
              الوجه الخلفي (الإجابة أو الشرح المختصر — يدعم المعادلات داخل علامتي $)
            </label>
            <textarea
              rows={3}
              value={formBack}
              onChange={(e) => {
                setFormBack(e.target.value);
                if (formError) setFormError('');
              }}
              placeholder="مثال: r = (n_exp / n_th) × 100%"
              className="w-full text-xs sm:text-sm font-medium rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-800 px-3.5 py-2.5 text-slate-800 dark:text-white outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          {formError && (
            <p className="text-xs font-bold text-rose-600 dark:text-rose-400">{formError}</p>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                resetForm();
                setShowCreateForm(false);
              }}
              className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-stone-800 text-xs font-bold text-slate-600 dark:text-stone-300 cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer shadow-sm"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{editingId ? 'حفظ التعديل' : 'حفظ البطاقة في جهازي'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Search + Compact Single-Row Filters */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={cardSearch}
              onChange={(e) => {
                setCardSearch(e.target.value);
                setCurrentIndex(0);
                setIsFlipped(false);
              }}
              placeholder="ابحث داخل البطاقات عن تاريخ، قانون أو مصطلح..."
              aria-label="البحث في البطاقات"
              className="w-full min-h-[42px] text-xs sm:text-sm font-medium rounded-xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-900 pr-9 pl-9 py-2 text-slate-900 dark:text-stone-100 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
            />
            {cardSearch && (
              <button
                type="button"
                onClick={() => {
                  setCardSearch('');
                  setCurrentIndex(0);
                }}
                aria-label="مسح البحث"
                className="absolute left-2 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-stone-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-stone-800 shrink-0">
            <button
              type="button"
              onClick={() => setViewMode('card')}
              aria-label="عرض البطاقة"
              title="عرض البطاقة"
              className={`min-h-[34px] px-2.5 rounded-lg inline-flex items-center gap-1 text-xs font-bold transition-colors cursor-pointer ${
                viewMode === 'card'
                  ? 'bg-white dark:bg-stone-900 text-teal-700 dark:text-teal-300 shadow-xs'
                  : 'text-slate-500 dark:text-stone-400'
              }`}
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">بطاقة</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="عرض القائمة"
              title="عرض كقائمة سريعة"
              className={`min-h-[34px] px-2.5 rounded-lg inline-flex items-center gap-1 text-xs font-bold transition-colors cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-white dark:bg-stone-900 text-teal-700 dark:text-teal-300 shadow-xs'
                  : 'text-slate-500 dark:text-stone-400'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">قائمة</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
          {(
            [
              { id: 'all', label: `الكل (${levelCards.length})` },
              { id: 'dates', label: 'تواريخ' },
              { id: 'terms', label: 'مصطلحات' },
              { id: 'laws', label: 'قوانين' },
              { id: 'custom', label: `بطاقاتي (${customCountInLevel})` },
            ] as const
          ).map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setSelectedCategory(cat.id);
                setCurrentIndex(0);
                setIsFlipped(false);
              }}
              className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                selectedCategory === cat.id
                  ? cat.id === 'custom'
                    ? 'bg-teal-600 text-white'
                    : 'bg-amber-500 text-white'
                  : 'bg-white dark:bg-stone-900 border border-slate-200 dark:border-stone-700 text-slate-700 dark:text-stone-200 hover:border-amber-400'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
          <button
            type="button"
            onClick={() => {
              setSelectedSubject('all');
              setCurrentIndex(0);
              setIsFlipped(false);
            }}
            className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              selectedSubject === 'all'
                ? 'bg-teal-600 text-white'
                : 'bg-slate-100 dark:bg-stone-800 text-slate-600 dark:text-stone-300 hover:bg-slate-200 dark:hover:bg-stone-700'
            }`}
          >
            كل المواد
          </button>
          {subjects.map(([subj, count]) => (
            <button
              key={subj}
              type="button"
              onClick={() => {
                setSelectedSubject(subj);
                setCurrentIndex(0);
                setIsFlipped(false);
              }}
              className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                selectedSubject === subj
                  ? 'bg-teal-600 text-white'
                  : 'bg-slate-100 dark:bg-stone-800 text-slate-600 dark:text-stone-300 hover:bg-slate-200 dark:hover:bg-stone-700'
              }`}
            >
              {subj} ({count})
            </button>
          ))}
        </div>
      </div>

      {/* Active Flashcard or Quick Scan List */}
      {!activeCard ? (
        <div className="rounded-3xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-900 p-10 text-center space-y-3">
          <Sparkles className="w-10 h-10 text-emerald-500 mx-auto" />
          <p className="text-base font-black text-slate-800 dark:text-white">
            {selectedCategory === 'custom' && customCountInLevel === 0
              ? 'لم تنشئ أي بطاقة خاصة بك بعد'
              : onlyUnmastered
              ? 'ممتاز! أتقنت جميع البطاقات في هذه المجموعة 🎉'
              : 'لا توجد بطاقات مطابقة للتصفية الحالية'}
          </p>
          <div className="flex items-center justify-center gap-2 flex-wrap">
            {selectedCategory === 'custom' && (
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  setShowCreateForm(true);
                }}
                className="px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold cursor-pointer"
              >
                أنشئ أول بطاقة الآن
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setOnlyUnmastered(false);
                setSelectedCategory('all');
                setSelectedSubject('all');
              }}
              className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-stone-800 text-slate-700 dark:text-stone-200 text-xs font-bold cursor-pointer"
            >
              عرض جميع البطاقات
            </button>
          </div>
        </div>
      ) : viewMode === 'list' ? (
        <div className="rounded-2xl border border-slate-200 dark:border-stone-800 bg-white dark:bg-stone-900 divide-y divide-slate-100 dark:divide-stone-800 overflow-hidden">
          {deck.map((card, idx) => {
            const isMastered = masteredIds.includes(card.id);
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => {
                  setCurrentIndex(idx);
                  setIsFlipped(false);
                  setViewMode('card');
                }}
                className="w-full px-4 py-3 text-right hover:bg-slate-50 dark:hover:bg-stone-800/60 transition-colors cursor-pointer flex items-start justify-between gap-3"
              >
                <div className="min-w-0 space-y-1 flex-1">
                  <div className="text-xs text-slate-500 dark:text-stone-400">
                    {card.subject} · {FLASHCARD_CATEGORY_META[card.category].label}
                    {isMastered ? ' · متقنة' : ''}
                  </div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                    <MathRenderer content={card.front} />
                  </div>
                  <div className="text-xs text-slate-600 dark:text-stone-300 line-clamp-2 leading-relaxed">
                    <MathRenderer content={card.back} />
                  </div>
                </div>
                <span className="text-xs font-bold text-teal-600 dark:text-teal-400 shrink-0 mt-1">
                  فتح
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="space-y-4">
          <div
            role="button"
            tabIndex={0}
            onClick={() => {
              setIsFlipped((v) => !v);
              soundEngine.playCardFlip();
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setIsFlipped((v) => !v);
                soundEngine.playCardFlip();
              }
            }}
            className={`w-full min-h-[250px] sm:min-h-[280px] rounded-3xl border-2 p-6 sm:p-8 text-center flex flex-col items-center justify-between gap-4 shadow-md transition-all cursor-pointer select-none ${
              isFlipped
                ? 'border-teal-400 bg-gradient-to-br from-teal-50 via-white to-emerald-50 dark:from-teal-950/40 dark:via-stone-900 dark:to-emerald-950/30'
                : 'border-amber-300 dark:border-amber-700/70 bg-white dark:bg-stone-900 hover:border-amber-400'
            }`}
          >
            <div className="w-full flex items-center justify-between gap-2 text-[11px] font-bold">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className={`px-2.5 py-0.5 rounded-lg ${FLASHCARD_CATEGORY_META[activeCard.category].badge}`}>
                  {FLASHCARD_CATEGORY_META[activeCard.category].label}
                </span>
                <span className="px-2.5 py-0.5 rounded-lg bg-slate-100 dark:bg-stone-800 text-slate-600 dark:text-stone-300">
                  {activeCard.subject}
                </span>
                {activeCard.isCustom && (
                  <span className="px-2.5 py-0.5 rounded-lg bg-teal-100 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300">
                    بطاقتي
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {activeCard.isCustom && (
                  <div
                    className="flex items-center gap-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => handleEditCustomCard(activeCard)}
                      className="p-1.5 rounded-lg bg-slate-100 dark:bg-stone-800 text-slate-600 dark:text-stone-300 hover:text-teal-600 cursor-pointer"
                      title="تعديل البطاقة"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    {confirmDeleteId === activeCard.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomCard(activeCard.id)}
                          className="px-2 py-1 rounded-lg bg-rose-600 text-white text-[10px] font-bold cursor-pointer"
                        >
                          حذف
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1 rounded-lg bg-slate-200 dark:bg-stone-700 text-slate-700 dark:text-stone-200 text-[10px] font-bold cursor-pointer"
                        >
                          إلغاء
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(activeCard.id)}
                        className="p-1.5 rounded-lg bg-slate-100 dark:bg-stone-800 text-slate-500 hover:text-rose-600 cursor-pointer"
                        title="حذف البطاقة"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
                <span className="font-mono text-slate-400">
                  {safeIndex + 1} / {deck.length}
                </span>
              </div>
            </div>

            <div className="my-auto py-4 space-y-2 max-w-2xl w-full">
              <span className="text-[11px] font-bold uppercase tracking-wide text-slate-400 block">
                {isFlipped ? 'الإجابة / الشرح' : 'السؤال / التاريخ / القانون'}
              </span>
              <div className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white leading-relaxed">
                <MathRenderer content={isFlipped ? activeCard.back : activeCard.front} />
              </div>
              {masteredIds.includes(activeCard.id) && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold mt-2">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>أتقنت هذه البطاقة</span>
                </span>
              )}
            </div>

            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-stone-400">
              <RotateCw className="w-3.5 h-3.5" />
              <span>{isFlipped ? 'اضغط للعودة للوجه الأمامي' : 'اضغط لإظهار الإجابة'}</span>
            </div>
          </div>

          {/* Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsFlipped(false);
                  setCurrentIndex((prev) => (prev - 1 + deck.length) % deck.length);
                }}
                className="inline-flex items-center gap-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-xs font-bold text-slate-700 dark:text-stone-200 cursor-pointer hover:bg-slate-50"
              >
                <ChevronRight className="w-4 h-4" />
                <span>السابقة</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsFlipped(false);
                  setCurrentIndex((prev) => (prev + 1) % deck.length);
                }}
                className="inline-flex items-center gap-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-xs font-bold text-slate-700 dark:text-stone-200 cursor-pointer hover:bg-slate-50"
              >
                <span>التالية</span>
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleMarkNeedsReview(activeCard.id, activeCard.subject)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-bold cursor-pointer hover:bg-rose-100"
              >
                <Repeat className="w-4 h-4" />
                <span>أحتاج مراجعة</span>
              </button>
              <button
                type="button"
                onClick={() => handleMarkMastered(activeCard.id, activeCard.subject)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer shadow-sm"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>أتقنتها ✓</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});
