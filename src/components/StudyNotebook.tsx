import React, { useState, useMemo, useEffect } from 'react';
import {
  BookOpen,
  Search,
  FileText,
  Plus,
  Trash2,
  CheckCircle2,
  Sparkles,
  ExternalLink,
  Eye,
  FileCheck,
  FileSpreadsheet,
  X,
  Filter,
  ChevronDown,
  ChevronUp,
  Zap,
  Bookmark,
  BookmarkCheck,
  Award,
  AlertCircle,
  Check,
  Copy,
  Loader2,
  Download,
  Printer,
  HelpCircle,
  Layers,
  BarChart3,
} from 'lucide-react';
import katex from 'katex';
import { MathRenderer } from './MathRenderer';
import { OfflineQuizBank } from './OfflineQuizBank';
import { OfflineFlashcards } from './OfflineFlashcards';
import { WeeklyProgressReport } from './WeeklyProgressReport';
import { CHEATSHEETS_DATA, Cheatsheet, CheatsheetSummaryType } from '../data/cheatsheets';
import { getCurriculumForStream, loadCurriculumForStream } from '../data/curriculumData';
import { RESOURCE_FILES, getStreamLabel } from '../data/streamsData';
import { ResourceFile, StreamType, AcademicYearType, StreamCurriculum, TechEngineeringBranch } from '../types';
import { escapeHtml } from '../utils/urlSafety';
import { loadUserAppData, saveUserAppData } from '../services/firestoreService';
import { setActivityMetric } from '../utils/activityTracker';
import { recordCheatsheetActivity } from '../utils/studyProgressStore';
import {
  alignCheatsheetToCurriculum,
  doesCheatsheetMatchTechBranch,
  groupCheatsheetsByCurriculum,
} from '../utils/cheatsheetCurriculumAligner';

interface PersonalNote {
  id: string;
  title: string;
  subject: string;
  content: string;
  updatedAt: string;
}

export type NotebookSubTab = 'files' | 'cheatsheets' | 'quiz_bank' | 'flashcards' | 'weekly_report' | 'my_notes';

interface StudyNotebookProps {
  currentStream: StreamType;
  currentAcademicYear?: AcademicYearType;
  techBranch?: TechEngineeringBranch;
  initialSubTab?: NotebookSubTab;
  subTabTrigger?: number;
}

const getSummaryTypeMeta = (type?: CheatsheetSummaryType) => {
  switch (type) {
    case 'all_in_one':
      return {
        label: 'ملخص فيه كلشي 🧠',
        badge: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
        cardBorder: 'border-r-4 border-r-emerald-500',
      };
    case 'unit_ideas':
      return {
        label: 'أفكار الوحدة 💎',
        badge: 'bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800',
        cardBorder: 'border-r-4 border-r-purple-500',
      };
    case 'methodology':
      return {
        label: 'منهجية الامتحان 🎯',
        badge: 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
        cardBorder: 'border-r-4 border-r-amber-500',
      };
    default:
      return {
        label: 'قوانين وتعريفات 📐',
        badge: 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800',
        cardBorder: 'border-r-4 border-r-indigo-500',
      };
  }
};

export const StudyNotebook: React.FC<StudyNotebookProps> = React.memo(({
  currentStream,
  currentAcademicYear = '3as_bac',
  techBranch = 'civil',
  initialSubTab,
  subTabTrigger,
}) => {
  const [activeTab, setActiveTab] = useState<NotebookSubTab>(initialSubTab || 'cheatsheets');

  useEffect(() => {
    if (initialSubTab) {
      setActiveTab(initialSubTab);
    }
  }, [initialSubTab, subTabTrigger]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState('all');
  const [selectedCheatsheetSubject, setSelectedCheatsheetSubject] = useState('all');
  const [selectedCheatsheetUnit, setSelectedCheatsheetUnit] = useState('all');
  const [flashcardInitialSubject, setFlashcardInitialSubject] = useState<string | undefined>(undefined);
  const [flashcardSubjectTrigger, setFlashcardSubjectTrigger] = useState(0);
  const [selectedSummaryType, setSelectedSummaryType] = useState<'all' | CheatsheetSummaryType>('all');
  const [cheatsheetStatusFilter, setCheatsheetStatusFilter] = useState<'all' | 'saved' | 'completed' | 'unread'>('all');
  const [savedCheatsheetIds, setSavedCheatsheetIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('taleb_saved_cheatsheets');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [completedCheatsheetIds, setCompletedCheatsheetIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('taleb_completed_cheatsheets');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [showAllStreamsCheatsheets, setShowAllStreamsCheatsheets] = useState<boolean>(false);
  const [previewLevelOverride, setPreviewLevelOverride] = useState<string | null>(null);
  const [showLevelSwitcher, setShowLevelSwitcher] = useState<boolean>(false);
  const [selectedFileType, setSelectedFileType] = useState<string>('all');
  const [previewFile, setPreviewFile] = useState<ResourceFile | null>(null);
  const [viewingCheatsheet, setViewingCheatsheet] = useState<Cheatsheet | null>(null);
  const [isQuickRead, setIsQuickRead] = useState<boolean>(false);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    intro: true,
    core: true,
    summary: true,
    bac: true,
  });

  const toggleSection = (sectionKey: string) => {
    setExpandedSections((prev) => ({ ...prev, [sectionKey]: !prev[sectionKey] }));
  };

  const [previewTab, setPreviewTab] = useState<'content' | 'solution' | 'tips'>('content');

  const getSubjectCategory = (subject: string): 'philosophy' | 'arabic' | 'languages' | 'history_geo' | 'islamic' | 'management' | 'stem' => {
    if (subject.includes('فلسفة')) return 'philosophy';
    if (subject.includes('عربية') || subject.includes('أدب')) return 'arabic';
    if (subject.includes('لغات') || subject.includes('فرنسية') || subject.includes('إنجليزية')) return 'languages';
    if (subject.includes('تاريخ') || subject.includes('جغرافيا')) return 'history_geo';
    if (subject.includes('إسلامية') || subject.includes('شريعة')) return 'islamic';
    if (subject.includes('تسيير') || subject.includes('محاسبة') || subject.includes('اقتصاد')) return 'management';
    return 'stem';
  };

  const getEddirasaUrlForSubject = (subject: string): string => {
    const s = (subject || '').toLowerCase();
    if (s.includes('طرائق') || s.includes('procédés')) return 'https://eddirasa.com/ens-sec/3as/genie-procedes/';
    if (s.includes('مدنية') || s.includes('civil')) return 'https://eddirasa.com/ens-sec/3as/genie-civil/';
    if (s.includes('ميكانيك') || s.includes('mecanique')) return 'https://eddirasa.com/ens-sec/3as/genie-mecanique/';
    if (s.includes('كهربائ') || s.includes('electrique')) return 'https://eddirasa.com/ens-sec/3as/genie-electrique/';
    if (s.includes('طبيعة') || s.includes('علوم الطبيعة') || s.includes('علوم')) return 'https://eddirasa.com/ens-sec/3as/sciences/';
    if (s.includes('رياضيات') || s.includes('math')) return 'https://eddirasa.com/ens-sec/3as/maths/';
    if (s.includes('فيزياء') || s.includes('physique')) return 'https://eddirasa.com/ens-sec/3as/physics/';
    if (s.includes('فلسفة') || s.includes('philo')) return 'https://eddirasa.com/ens-sec/3as/philo/';
    if (s.includes('عربية') || s.includes('أدب') || s.includes('arabe')) return 'https://eddirasa.com/ens-sec/3as/arabic/';
    if (s.includes('تاريخ') || s.includes('جغرافيا') || s.includes('histoire')) return 'https://eddirasa.com/ens-sec/3as/his-geo/';
    if (s.includes('إسلامية') || s.includes('شريعة') || s.includes('islam')) return 'https://eddirasa.com/ens-sec/3as/islamic/';
    if (s.includes('تسيير') || s.includes('محاسبة') || s.includes('اقتصاد')) return 'https://eddirasa.com/ens-sec/3as/gestion/';
    if (s.includes('فرنسية') || s.includes('francais')) return 'https://eddirasa.com/ens-sec/3as/francais/';
    if (s.includes('إنجليزية') || s.includes('anglais')) return 'https://eddirasa.com/ens-sec/3as/english/';
    return 'https://eddirasa.com/ens-sec/3as/';
  };

  const [copiedNotification, setCopiedNotification] = useState<string | null>(null);

  /**
   * Compiles raw Markdown & LaTeX to rich, rendered HTML using KaTeX for true mathematical symbols.
   * Eliminates raw LaTeX notation ($e^x$, \frac, \lim, \cdot) and raw markdown (###, **) from documents.
   */
  const renderMarkdownAndKaTeXToHtml = (rawText: string): string => {
    if (!rawText) return '';

    let text = rawText
      .replace(/\r\n/g, '\n')
      .replace(/\\+$/, '');

    const protectedBlocks: string[] = [];
    const stash = (html: string) => {
      const token = `@@SAFE_BLOCK_${protectedBlocks.length}@@`;
      protectedBlocks.push(html);
      return token;
    };

    // 1. Process Code Blocks: ``` ... ``` (escaped)
    text = text.replace(/```([\s\S]*?)```/g, (_, code) => {
      return stash(
        `<pre style="direction: ltr; text-align: left; background: #0f172a; color: #f8fafc; padding: 14px; border-radius: 12px; font-family: monospace; font-size: 13px; overflow-x: auto; margin: 14px 0;"><code>${escapeHtml(code.trim())}</code></pre>`
      );
    });

    // 2. Process Display Math: $$ ... $$ or \[ ... \] with trust: false
    const renderMathBlock = (math: string) => {
      try {
        const rendered = katex.renderToString(math.trim(), {
          displayMode: true,
          throwOnError: false,
          strict: false,
          trust: false,
        });
        return stash(
          `<div class="math-display" style="direction: ltr; text-align: center; margin: 16px 0; padding: 12px 10px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; overflow-x: auto;">${rendered}</div>`
        );
      } catch {
        return stash(`<div style="direction: ltr; text-align: center; font-family: monospace; padding: 10px;">${escapeHtml(math)}</div>`);
      }
    };
    text = text.replace(/\$\$([\s\S]*?)\$\$/g, (_, math) => renderMathBlock(math));
    text = text.replace(/\\\[([\s\S]*?)\\\]/g, (_, math) => renderMathBlock(math));

    // 3. Process Inline Math: $ ... $ or \( ... \) with trust: false
    const renderMathInline = (math: string) => {
      try {
        const rendered = katex.renderToString(math.trim(), {
          displayMode: false,
          throwOnError: false,
          strict: false,
          trust: false,
        });
        return stash(
          `<span class="math-inline" style="direction: ltr; display: inline-flex; align-items: baseline; padding: 0 3px; font-size: 1.05em; vertical-align: middle;">${rendered}</span>`
        );
      } catch {
        return stash(`<span style="font-family: monospace;">${escapeHtml(math)}</span>`);
      }
    };
    text = text.replace(/\$((?:\\.|[^$\\\n])+?)\$/g, (_, math) => renderMathInline(math));
    text = text.replace(/\\\(((?:\\.|[^\\\n])+?)\\\)/g, (_, math) => renderMathInline(math));

    // Escape remaining raw HTML before formatting Markdown
    text = escapeHtml(text);

    // 4. Line by line Markdown structure
    const lines = text.split('\n');
    const renderedLines = lines.map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return '<div style="height: 8px;"></div>';

      if (trimmed.startsWith('# ')) {
        return `<h1 style="color: #0f172a; font-size: 20px; font-weight: 900; margin: 20px 0 10px; border-bottom: 2px solid #0d9488; padding-bottom: 6px;">${trimmed.slice(2)}</h1>`;
      }
      if (trimmed.startsWith('## ')) {
        return `<h2 style="color: #0f766e; font-size: 17px; font-weight: 800; margin: 18px 0 8px; border-bottom: 1px solid #99f6e4; padding-bottom: 4px;">${trimmed.slice(3)}</h2>`;
      }
      if (trimmed.startsWith('### ')) {
        return `<h3 style="color: #115e59; font-size: 15px; font-weight: 800; margin: 14px 0 6px;">${trimmed.slice(4)}</h3>`;
      }
      if (trimmed === '---' || trimmed === '***') {
        return '<hr style="border: 0; border-top: 1px solid #cbd5e1; margin: 16px 0;" />';
      }
      if (trimmed.includes('⚠️') || trimmed.includes('فخ شائع') || trimmed.includes('تنبيه هام')) {
        return `<div style="margin: 12px 0; padding: 12px 16px; background: #fffbeb; border: 1px solid #fde68a; border-radius: 12px; color: #92400e; font-size: 13px; line-height: 1.7;">${trimmed}</div>`;
      }
      if (trimmed.includes('💡') || trimmed.includes('سر اقتناص') || trimmed.includes('توجيهات لجان التصحيح')) {
        return `<div style="margin: 12px 0; padding: 12px 16px; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; color: #166534; font-size: 13px; line-height: 1.7;">${trimmed}</div>`;
      }
      if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
        return `<div style="display: flex; align-items: flex-start; gap: 8px; margin: 6px 0; font-size: 14px; line-height: 1.8;"><span style="color: #0d9488; font-weight: bold; margin-top: 2px;">•</span><span style="flex: 1;">${trimmed.slice(2)}</span></div>`;
      }
      const numMatch = trimmed.match(/^(\d+)\.\s+(.*)/);
      if (numMatch) {
        return `<div style="display: flex; align-items: flex-start; gap: 8px; margin: 6px 0; font-size: 14px; line-height: 1.8;"><span style="background: #ccfbf1; color: #0f766e; font-weight: bold; font-size: 12px; padding: 1px 7px; border-radius: 6px; margin-top: 2px;">${numMatch[1]}</span><span style="flex: 1;">${numMatch[2]}</span></div>`;
      }

      return `<p style="margin: 6px 0; font-size: 14px; line-height: 1.8; color: #1e293b;">${trimmed}</p>`;
    });

    let html = renderedLines.join('\n');
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong style="color: #0f172a; font-weight: 800;">$1</strong>');
    html = html.replace(/\*(.*?)\*/g, '<em style="color: #0d9488;">$1</em>');
    html = html.replace(/`([^`]+)`/g, '<code style="direction: ltr; unicode-bidi: isolate; background: #f1f5f9; color: #0f766e; padding: 2px 6px; border-radius: 5px; font-family: monospace; font-size: 12px;">$1</code>');

    // Restore protected KaTeX / code HTML blocks
    html = html.replace(/@@SAFE_BLOCK_(\d+)@@/g, (_, idx) => protectedBlocks[Number(idx)] || '');

    return html;
  };

  /**
   * Generates a complete standalone HTML document with embedded KaTeX CSS & typography.
   */
  const generateFullDocumentHtml = (file: ResourceFile): string => {
    const contentHtml = renderMarkdownAndKaTeXToHtml(file.fullContent || file.description);
    const solutionsHtml = file.modelSolutions ? renderMarkdownAndKaTeXToHtml(file.modelSolutions) : '';
    const tipsHtml = file.examTips ? renderMarkdownAndKaTeXToHtml(file.examTips) : '';

  return `<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="utf-8">
  <title>${escapeHtml(file.title)} | بكالوريا الجزائر</title>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css" crossorigin="anonymous">
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: 'Cairo', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      padding: 32px 24px;
      line-height: 1.8;
      color: #0f172a;
      background: #ffffff;
      margin: 0 auto;
      max-width: 900px;
    }
    .header {
      border-bottom: 3px double #0d9488;
      padding-bottom: 18px;
      margin-bottom: 24px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
    }
    .badge {
      background: #0d9488;
      color: #ffffff;
      padding: 4px 12px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 800;
      display: inline-block;
      margin-bottom: 8px;
    }
    .meta-box {
      text-align: left;
      font-size: 12px;
      color: #475569;
      background: #f1f5f9;
      padding: 8px 14px;
      border-radius: 10px;
      border: 1px solid #e2e8f0;
    }
    h1 {
      font-size: 21px;
      font-weight: 900;
      color: #0f172a;
      margin: 0 0 6px 0;
      line-height: 1.4;
    }
    .verified-seal {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      color: #16a34a;
      font-size: 12px;
      font-weight: bold;
    }
    .section-card {
      margin-bottom: 24px;
      padding: 20px;
      border-radius: 14px;
      background: #ffffff;
      border: 1px solid #cbd5e1;
      box-shadow: 0 1px 3px rgba(0,0,0,0.05);
    }
    .section-title {
      font-weight: 900;
      font-size: 16px;
      color: #0f766e;
      margin-bottom: 14px;
      display: flex;
      align-items: center;
      gap: 8px;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 8px;
    }
    .footer {
      margin-top: 40px;
      text-align: center;
      font-size: 12px;
      color: #64748b;
      border-top: 1px solid #e2e8f0;
      padding-top: 16px;
      font-weight: 600;
    }
    .katex { font-size: 1.1em !important; }
    @media print {
      body { padding: 10px; max-width: 100%; font-size: 12pt; }
      .section-card { box-shadow: none; border: 1px solid #94a3b8; page-break-inside: avoid; }
      .no-print { display: none !important; }
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <span class="badge">🇩🇿 ${escapeHtml(file.subject)} • بكالوريا الجزائر</span>
      <h1>${escapeHtml(file.title)}</h1>
      <div class="verified-seal">
        <span>✓ محتوى مفحوص ومطابق للمنهاج الرسمي لوزارة التربية الوطنية</span>
      </div>
    </div>
    <div class="meta-box">
      <strong>سنة:</strong> ${escapeHtml(String(file.year || '2027'))} • <strong>الحجم:</strong> ${escapeHtml(file.size)}<br>
      <strong>الشعبة:</strong> ${escapeHtml(file.stream.map((s) => getStreamLabel(s)).join('، '))}
    </div>
  </div>

  <div class="section-card">
    <div class="section-title">
      <span>📖 نص الموضوع والمحتوى العلمي والمنهجي</span>
    </div>
    <div class="doc-body">
      ${contentHtml}
    </div>
  </div>

  ${solutionsHtml ? `
  <div class="section-card" style="border-color: #86efac; background: #f0fdf4;">
    <div class="section-title" style="color: #15803d; border-color: #bbf7d0;">
      <span>✅ سلم التنقيط الوزاري والتصحيح النموذجي</span>
    </div>
    <div class="doc-body">
      ${solutionsHtml}
    </div>
  </div>
  ` : ''}

  ${tipsHtml ? `
  <div class="section-card" style="border-color: #fde047; background: #fefce8;">
    <div class="section-title" style="color: #854d0e; border-color: #fef08a;">
      <span>💡 توجيهات لجان التصحيح وأسرار نيل العلامة الكاملة</span>
    </div>
    <div class="doc-body">
      ${tipsHtml}
    </div>
  </div>
  ` : ''}

  <div class="footer">
    تطبيق طالب متفوق • بنك الوثائق والمواضيع الرسمية لبكالوريا الجزائر 🇩🇿 • جاهز للطباعة والحفظ كـ PDF مباشرة
  </div>
</body>
</html>`;
  };

  /**
   * Downloads a standalone printable HTML document (no window.open needed).
   */
  const handleDownloadHtmlDoc = (title: string, html: string) => {
    const safeName = title.replace(/[^a-zA-Z0-9\u0600-\u06FF_-]+/g, '_').slice(0, 60) || 'document';
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${safeName}.html`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  /**
   * Prints a document directly via a hidden iframe (supports Save as PDF, no window.open).
   */
  const handlePrintHtmlDoc = (html: string) => {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.setAttribute('sandbox', 'allow-modals allow-same-origin');
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(html);
      doc.close();
      setTimeout(() => {
        try {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
        } catch {}
        setTimeout(() => iframe.remove(), 1500);
      }, 350);
    } else {
      iframe.remove();
    }
  };

  const generateCheatsheetHtml = (sheet: Cheatsheet): string => {
    return generateFullDocumentHtml({
      id: sheet.id,
      title: sheet.title,
      subject: sheet.subject,
      stream: (sheet.stream ?? []) as ResourceFile['stream'],
      fileType: 'summary',
      size: `${Math.max(1, Math.round(sheet.content.length / 1024))} KB`,
      year: '2027',
      description: sheet.unit || sheet.title,
      downloadUrl: sheet.eddirasaUrl || '',
      fullContent: sheet.content,
    });
  };

  /**
   * Copies formatted text content cleanly to clipboard
   */
  const handleCopyContent = (file: ResourceFile) => {
    const text = `${file.title}\nالمادة: ${file.subject} • السنة: ${file.year || '2027'}\nالشعبة: ${file.stream.map((s) => getStreamLabel(s)).join('، ')}\n\n${file.fullContent || file.description}\n\n${file.modelSolutions ? 'الحلول وسلالم التنقيط:\n' + file.modelSolutions : ''}`;
    navigator.clipboard.writeText(text);
    setCopiedNotification(file.id);
    setTimeout(() => {
      setCopiedNotification(null);
    }, 2500);
  };

  // Personal notes stored in localStorage (clean and empty for student's authentic notes)
  const [personalNotes, setPersonalNotes] = useState<PersonalNote[]>(() => {
    if (typeof window === 'undefined') return [];
    const saved = localStorage.getItem('taleb_personal_notes');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          // Remove any legacy mock notes
          const realNotes = parsed.filter(
            (n: any) =>
              n &&
              n.id !== '1' &&
              n.id !== '2' &&
              !n.title?.includes('فخاخ شائعة في المتتاليات') &&
              !n.title?.includes('منهجية استغلال وثائق العلوم')
          );
          if (realNotes.length !== parsed.length) {
            localStorage.setItem('taleb_personal_notes', JSON.stringify(realNotes));
          }
          return realNotes;
        }
      } catch {}
    }
    return [];
  });

  // New Note Modal
  const [isNewNoteOpen, setIsNewNoteOpen] = useState(false);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteSubject, setNoteSubject] = useState('الرياضيات');
  const [noteContent, setNoteContent] = useState('');

  // Sync personal notes from Firestore on mount
  useEffect(() => {
    loadUserAppData<PersonalNote[]>('notes')
      .then((remote) => {
        if (Array.isArray(remote) && remote.length > 0) {
          setPersonalNotes((prev) => {
            const map = new Map<string, PersonalNote>();
            for (const n of remote) if (n?.id) map.set(n.id, n);
            for (const n of prev) if (n?.id) map.set(n.id, n);
            const merged = Array.from(map.values());
            try {
              localStorage.setItem('taleb_personal_notes', JSON.stringify(merged));
            } catch {}
            setActivityMetric('notesCount', merged.length, 'max');
            return merged;
          });
        }
      })
      .catch(() => {});
  }, []);

  const handleSaveNewNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim()) return;

    const newNote: PersonalNote = {
      id: Date.now().toString(),
      title: noteTitle.trim(),
      subject: noteSubject,
      content: noteContent,
      updatedAt: new Date().toLocaleDateString('ar-EG'),
    };

    const updated = [newNote, ...personalNotes];
    setPersonalNotes(updated);
    localStorage.setItem('taleb_personal_notes', JSON.stringify(updated));
    saveUserAppData('notes', updated).catch(() => {});
    setActivityMetric('notesCount', updated.length, 'max');

    setIsNewNoteOpen(false);
    setNoteTitle('');
    setNoteContent('');
  };

  const handleDeleteNote = (id: string) => {
    const updated = personalNotes.filter((n) => n.id !== id);
    setPersonalNotes(updated);
    localStorage.setItem('taleb_personal_notes', JSON.stringify(updated));
    saveUserAppData('notes', updated).catch(() => {});
    setActivityMetric('notesCount', updated.length, 'set');
  };

  const handleExportNotes = () => {
    const textContent = personalNotes
      .map(
        (n) =>
          `العنوان: ${n.title}\nالمادة: ${n.subject}\nالتاريخ: ${n.updatedAt}\n\n${n.content}\n----------------------------------\n`
      )
      .join('\n');

    const blob = new Blob([textContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'ملاحظاتي_طالب_متفوق.txt';
    link.click();
    URL.revokeObjectURL(url);
  };

  // Filter Files
  const filteredFiles = useMemo(() => {
    return RESOURCE_FILES.filter((f) => {
      const matchesYear = !f.academicYears || f.academicYears.includes(currentAcademicYear);
      const matchesStream = f.stream.includes(currentStream) || (f.academicYears ? false : f.stream.length >= 4 && currentAcademicYear === '3as_bac');
      const matchesSubject = selectedSubjectFilter === 'all' || f.subject === selectedSubjectFilter;
      const matchesType = selectedFileType === 'all' || f.fileType === selectedFileType;
      const matchesSearch =
        f.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        f.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        f.subject.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesYear && matchesStream && matchesSubject && matchesType && matchesSearch;
    });
  }, [currentAcademicYear, currentStream, selectedSubjectFilter, selectedFileType, searchQuery]);

  const effectiveYear = (previewLevelOverride || currentAcademicYear) as AcademicYearType;
  const effectiveStreamForCurriculum: StreamType =
    effectiveYear === '4am_bem' ? 'middle_school' : currentStream;

  const [activeCurriculum, setActiveCurriculum] = useState<StreamCurriculum | null>(() =>
    getCurriculumForStream(effectiveStreamForCurriculum, techBranch, effectiveYear)
  );

  useEffect(() => {
    let cancelled = false;
    setActiveCurriculum(
      getCurriculumForStream(effectiveStreamForCurriculum, techBranch, effectiveYear)
    );
    loadCurriculumForStream(effectiveStreamForCurriculum, techBranch, effectiveYear)
      .then((loaded) => {
        if (!cancelled) setActiveCurriculum(loaded);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [effectiveStreamForCurriculum, techBranch, effectiveYear]);

  const getAcademicYearArabicLabel = (yr: string) => {
    switch (yr) {
      case '4am_bem':
        return 'السنة الرابعة متوسط (BEM)';
      case '1as':
        return 'السنة الأولى ثانوي (1AS)';
      case '2as':
        return 'السنة الثانية ثانوي (2AS)';
      default:
        return 'السنة الثالثة ثانوي (بكالوريا 3AS)';
    }
  };

  // Reset subject & unit filters when active academic level, stream, or branch changes
  useEffect(() => {
    setSelectedCheatsheetSubject('all');
    setSelectedCheatsheetUnit('all');
    setPreviewLevelOverride(null);
  }, [currentAcademicYear, currentStream, techBranch]);

  // Hydrate saved & completed cheatsheets from Firestore progress doc
  useEffect(() => {
    loadUserAppData<Record<string, any>>('progress')
      .then((remote) => {
        if (!remote) return;
        if (Array.isArray(remote.savedCheatsheetIds)) {
          setSavedCheatsheetIds((prev) => {
            const merged = Array.from(new Set([...prev, ...remote.savedCheatsheetIds]));
            try { localStorage.setItem('taleb_saved_cheatsheets', JSON.stringify(merged)); } catch {}
            return merged;
          });
        }
        if (Array.isArray(remote.completedCheatsheetIds)) {
          setCompletedCheatsheetIds((prev) => {
            const merged = Array.from(new Set([...prev, ...remote.completedCheatsheetIds]));
            try { localStorage.setItem('taleb_completed_cheatsheets', JSON.stringify(merged)); } catch {}
            return merged;
          });
        }
      })
      .catch(() => {});
  }, []);

  const persistCheatsheetProgress = (nextSaved: string[], nextCompleted: string[]) => {
    try {
      localStorage.setItem('taleb_saved_cheatsheets', JSON.stringify(nextSaved));
      localStorage.setItem('taleb_completed_cheatsheets', JSON.stringify(nextCompleted));
    } catch {}
    loadUserAppData<Record<string, any>>('progress')
      .then((existing) =>
        saveUserAppData('progress', {
          ...(existing || {}),
          savedCheatsheetIds: nextSaved,
          completedCheatsheetIds: nextCompleted,
        })
      )
      .catch(() => {});
  };

  const toggleSaveCheatsheet = (id: string) => {
    setSavedCheatsheetIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      persistCheatsheetProgress(next, completedCheatsheetIds);
      return next;
    });
  };

  const toggleCompleteCheatsheet = (id: string) => {
    const sheet = CHEATSHEETS_DATA.find((c) => c.id === id);
    setCompletedCheatsheetIds((prev) => {
      const wasDone = prev.includes(id);
      const next = wasDone ? prev.filter((x) => x !== id) : [...prev, id];
      persistCheatsheetProgress(savedCheatsheetIds, next);
      if (sheet) {
        recordCheatsheetActivity(sheet.subject, wasDone ? -1 : 1);
      }
      return next;
    });
  };

  // Filter Cheatsheets automatically by active year/stream/techBranch — zero extra clicks needed
  const streamScopedCheatsheets = useMemo(() => {
    if (showAllStreamsCheatsheets) return CHEATSHEETS_DATA;
    return CHEATSHEETS_DATA.filter((c) => {
      const matchesYear = !c.academicYears || c.academicYears.includes(effectiveYear);
      if (!matchesYear) return false;
      // When peeking at another level, show all subjects for that level cleanly
      if (previewLevelOverride) return true;
      if (effectiveYear === '4am_bem') {
        return !c.stream || c.stream.includes('middle_school');
      }
      if (effectiveYear === '1as') {
        return (
          !c.stream ||
          c.stream.includes(currentStream) ||
          c.stream.includes('scientific') ||
          c.stream.includes('literature')
        );
      }
      if (c.stream && !c.stream.includes(currentStream)) return false;
      if (currentStream === 'tech_math' && !doesCheatsheetMatchTechBranch(c, techBranch)) {
        return false;
      }
      return true;
    });
  }, [showAllStreamsCheatsheets, effectiveYear, previewLevelOverride, currentStream, techBranch]);

  const curriculumForAlignment = showAllStreamsCheatsheets ? null : activeCurriculum;

  const allScopedSubjectGroups = useMemo(() => {
    return groupCheatsheetsByCurriculum(streamScopedCheatsheets, curriculumForAlignment);
  }, [streamScopedCheatsheets, curriculumForAlignment]);

  const availableCheatsheetSubjects = useMemo(() => {
    return allScopedSubjectGroups.map((g) => ({
      key: g.key,
      label: g.subjectName,
      count: g.totalCount,
      coefficient: g.coefficient,
    }));
  }, [allScopedSubjectGroups]);

  const activeSubjectGroup = useMemo(() => {
    if (selectedCheatsheetSubject === 'all') return null;
    return allScopedSubjectGroups.find((g) => g.key === selectedCheatsheetSubject) || null;
  }, [allScopedSubjectGroups, selectedCheatsheetSubject]);

  const availableUnitFilters = useMemo(() => {
    if (!activeSubjectGroup) return [];
    return activeSubjectGroup.unitGroups.map((u) => ({
      key: u.key,
      label: u.title,
      count: u.items.length,
      isGeneral: u.isGeneral,
    }));
  }, [activeSubjectGroup]);

  const filteredCheatsheets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const effectiveSubjectFilter =
      selectedCheatsheetSubject !== 'all' &&
      !allScopedSubjectGroups.some((g) => g.key === selectedCheatsheetSubject)
        ? 'all'
        : selectedCheatsheetSubject;

    const list: Cheatsheet[] = [];
    for (const subjGroup of allScopedSubjectGroups) {
      if (effectiveSubjectFilter !== 'all' && subjGroup.key !== effectiveSubjectFilter) continue;
      for (const unitGroup of subjGroup.unitGroups) {
        if (
          effectiveSubjectFilter !== 'all' &&
          selectedCheatsheetUnit !== 'all' &&
          availableUnitFilters.some((u) => u.key === selectedCheatsheetUnit) &&
          unitGroup.key !== selectedCheatsheetUnit
        ) {
          continue;
        }
        for (const aligned of unitGroup.items) {
          const c = aligned.sheet;
          const matchesSummaryType =
            selectedSummaryType === 'all' ||
            c.summaryType === selectedSummaryType ||
            (selectedSummaryType === 'laws_definitions' &&
              (c.summaryType === 'laws_definitions' || c.summaryType === 'methodology'));
          const matchesStatus =
            cheatsheetStatusFilter === 'all' ||
            (cheatsheetStatusFilter === 'saved' && savedCheatsheetIds.includes(c.id)) ||
            (cheatsheetStatusFilter === 'completed' && completedCheatsheetIds.includes(c.id)) ||
            (cheatsheetStatusFilter === 'unread' && !completedCheatsheetIds.includes(c.id));
          const lessonsText = aligned.matchedLessons.map((l) => l.title).join(' ').toLowerCase();
          const matchesSearch =
            !q ||
            c.title.toLowerCase().includes(q) ||
            c.subject.toLowerCase().includes(q) ||
            subjGroup.subjectName.toLowerCase().includes(q) ||
            unitGroup.title.toLowerCase().includes(q) ||
            lessonsText.includes(q) ||
            (c.unit && c.unit.toLowerCase().includes(q)) ||
            c.content.toLowerCase().includes(q) ||
            c.tags.some((t) => t.toLowerCase().includes(q));
          if (matchesSummaryType && matchesStatus && matchesSearch) {
            list.push(c);
          }
        }
      }
    }
    const rank = (c: Cheatsheet) =>
      c.id.startsWith('deep-') ? 0 : c.summaryType === 'all_in_one' ? 1 : c.summaryType === 'unit_ideas' ? 2 : 3;
    return [...list].sort((a, b) => rank(a) - rank(b));
  }, [
    allScopedSubjectGroups,
    availableUnitFilters,
    selectedCheatsheetSubject,
    selectedCheatsheetUnit,
    selectedSummaryType,
    cheatsheetStatusFilter,
    savedCheatsheetIds,
    completedCheatsheetIds,
    searchQuery,
  ]);

  const completedInScopeCount = useMemo(() => {
    return streamScopedCheatsheets.filter((c) => completedCheatsheetIds.includes(c.id)).length;
  }, [streamScopedCheatsheets, completedCheatsheetIds]);
  const savedInScopeCount = useMemo(() => {
    return streamScopedCheatsheets.filter((c) => savedCheatsheetIds.includes(c.id)).length;
  }, [streamScopedCheatsheets, savedCheatsheetIds]);
  const progressPercent = streamScopedCheatsheets.length > 0
    ? Math.round((completedInScopeCount / streamScopedCheatsheets.length) * 100)
    : 0;

  const alignedSubjectGroupsToRender = useMemo(() => {
    return groupCheatsheetsByCurriculum(filteredCheatsheets, curriculumForAlignment);
  }, [filteredCheatsheets, curriculumForAlignment]);

  const viewingCheatsheetAlignment = useMemo(() => {
    if (!viewingCheatsheet) return null;
    return alignCheatsheetToCurriculum(viewingCheatsheet, curriculumForAlignment);
  }, [viewingCheatsheet, curriculumForAlignment]);

  return (
    <div className="space-y-6">
      {/* Top Header — Calm 3-Pillar Navigation */}
      <div className="bg-white dark:bg-stone-900 rounded-3xl p-4 sm:p-5 border border-slate-200/80 dark:border-stone-800 shadow-sm space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <BookOpen className="w-5 h-5 text-teal-600 dark:text-teal-400 shrink-0" />
            <h2 className="text-base sm:text-lg font-extrabold text-slate-800 dark:text-white truncate">
              مركز الدراسة والمراجعة
            </h2>
          </div>
          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-stone-400">
            كل ملخصاتك، أسئلتك، بطاقاتك، وتقريرك في ثلاث خانات منظمة.
          </p>
        </div>

        {/* 3 Primary Pillars (Always fits 1 clean row on phone) */}
        <div className="grid grid-cols-3 gap-1.5 bg-slate-100 dark:bg-stone-800 p-1.5 rounded-2xl">
          <button
            type="button"
            onClick={() => {
              if (activeTab !== 'cheatsheets' && activeTab !== 'files') setActiveTab('cheatsheets');
            }}
            className={`py-2 px-2 sm:px-3 rounded-xl text-xs font-extrabold transition cursor-pointer flex items-center justify-center gap-1.5 ${
              activeTab === 'cheatsheets' || activeTab === 'files'
                ? 'bg-white dark:bg-stone-900 text-teal-700 dark:text-teal-300 shadow-sm'
                : 'text-slate-600 dark:text-stone-400 hover:text-slate-900'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">الدروس</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (activeTab !== 'quiz_bank' && activeTab !== 'flashcards') setActiveTab('quiz_bank');
            }}
            className={`py-2 px-2 sm:px-3 rounded-xl text-xs font-extrabold transition cursor-pointer flex items-center justify-center gap-1.5 ${
              activeTab === 'quiz_bank' || activeTab === 'flashcards'
                ? 'bg-white dark:bg-stone-900 text-indigo-700 dark:text-indigo-300 shadow-sm'
                : 'text-slate-600 dark:text-stone-400 hover:text-slate-900'
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">التدريب</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (activeTab !== 'weekly_report' && activeTab !== 'my_notes') setActiveTab('weekly_report');
            }}
            className={`py-2 px-2 sm:px-3 rounded-xl text-xs font-extrabold transition cursor-pointer flex items-center justify-center gap-1.5 ${
              activeTab === 'weekly_report' || activeTab === 'my_notes'
                ? 'bg-white dark:bg-stone-900 text-amber-700 dark:text-amber-300 shadow-sm'
                : 'text-slate-600 dark:text-stone-400 hover:text-slate-900'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">تقدمي</span>
          </button>
        </div>

        {/* Clean 2-Item Contextual Sub-Switcher */}
        <div className="flex items-center gap-2 pt-0.5">
          {(activeTab === 'cheatsheets' || activeTab === 'files') && (
            <>
              <button
                type="button"
                onClick={() => setActiveTab('cheatsheets')}
                className={`flex-1 sm:flex-none px-3.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  activeTab === 'cheatsheets'
                    ? 'bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 border-teal-300 dark:border-teal-700'
                    : 'bg-transparent text-slate-500 dark:text-stone-400 border-slate-200 dark:border-stone-700 hover:text-slate-800'
                }`}
              >
                ملخصات الدروس ({CHEATSHEETS_DATA.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('files')}
                className={`flex-1 sm:flex-none px-3.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                  activeTab === 'files'
                    ? 'bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 border-teal-300 dark:border-teal-700'
                    : 'bg-transparent text-slate-500 dark:text-stone-400 border-slate-200 dark:border-stone-700 hover:text-slate-800'
                }`}
              >
                <FileCheck className="w-3.5 h-3.5" />
                <span>ملفات PDF والمواضيع</span>
              </button>
            </>
          )}

          {(activeTab === 'quiz_bank' || activeTab === 'flashcards') && (
            <>
              <button
                type="button"
                onClick={() => setActiveTab('quiz_bank')}
                className={`flex-1 sm:flex-none px-3.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                  activeTab === 'quiz_bank'
                    ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border-indigo-300 dark:border-indigo-700'
                    : 'bg-transparent text-slate-500 dark:text-stone-400 border-slate-200 dark:border-stone-700 hover:text-slate-800'
                }`}
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>بنك الأسئلة QCM</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('flashcards')}
                className={`flex-1 sm:flex-none px-3.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                  activeTab === 'flashcards'
                    ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-700'
                    : 'bg-transparent text-slate-500 dark:text-stone-400 border-slate-200 dark:border-stone-700 hover:text-slate-800'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>بطاقات الحفظ السريع</span>
              </button>
            </>
          )}

          {(activeTab === 'weekly_report' || activeTab === 'my_notes') && (
            <>
              <button
                type="button"
                onClick={() => setActiveTab('weekly_report')}
                className={`flex-1 sm:flex-none px-3.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                  activeTab === 'weekly_report'
                    ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border-indigo-300 dark:border-indigo-700'
                    : 'bg-transparent text-slate-500 dark:text-stone-400 border-slate-200 dark:border-stone-700 hover:text-slate-800'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>تقريري الأسبوعي</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('my_notes')}
                className={`flex-1 sm:flex-none px-3.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                  activeTab === 'my_notes'
                    ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-700'
                    : 'bg-transparent text-slate-500 dark:text-stone-400 border-slate-200 dark:border-stone-700 hover:text-slate-800'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>ملاحظاتي ({personalNotes.length})</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* TAB 1: READY DOWNLOADABLE PDF FILES & PAST PAPERS */}
      {activeTab === 'files' && (
        <div className="space-y-4">
          {/* Search & Filters */}
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث في ملفات البكالوريا، الحلول، والملخصات..."
                className="w-full text-xs font-medium rounded-2xl border border-slate-200 dark:border-stone-800 bg-white dark:bg-stone-900 pr-9 pl-4 py-2.5 text-slate-800 dark:text-stone-100 outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 no-scrollbar">
              <select
                value={selectedFileType}
                onChange={(e) => setSelectedFileType(e.target.value)}
                className="text-xs font-bold rounded-2xl border border-slate-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-2.5 text-slate-800 dark:text-stone-100"
              >
                <option value="all">جميع الأنواع</option>
                <option value="exam">مواضيع بكالوريا رسمية</option>
                <option value="solution">تصحيحات وزارية نموذجية</option>
                <option value="pdf">ملخصات PDF شاملة</option>
                <option value="summary">جداول وقوانين</option>
              </select>
            </div>
          </div>

          {/* Files Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredFiles.map((file) => (
              <div
                key={file.id}
                className="bg-white dark:bg-stone-900 rounded-3xl p-6 border border-slate-200/80 dark:border-stone-800 shadow-sm hover:border-teal-400 dark:hover:border-teal-600 transition-all flex flex-col justify-between space-y-4 group"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-extrabold text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/50 px-2.5 py-1 rounded-xl">
                      {file.subject}
                    </span>
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                      <span>{file.year || '2027'}</span>
                      <span>•</span>
                      <span dir="ltr" className="font-mono">{file.size}</span>
                    </div>
                  </div>

                  <h3 className="text-sm sm:text-base font-extrabold text-slate-800 dark:text-white group-hover:text-teal-600 dark:group-hover:text-teal-400 transition leading-snug">
                    {file.title}
                  </h3>

                  <p className="text-xs text-slate-500 dark:text-stone-400 line-clamp-2 mt-2 leading-relaxed">
                    {file.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-stone-800 flex items-center justify-between">
                  <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>ملف رسمي ومفحوص جاهز</span>
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setPreviewFile(file);
                        setPreviewTab('content');
                      }}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-stone-700 hover:bg-slate-50 dark:hover:bg-stone-800 text-xs font-bold text-slate-700 dark:text-stone-200 transition cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-teal-600" />
                      <span>معاينة وقراءة</span>
                    </button>

                    <a
                      href={getEddirasaUrlForSubject(file.subject)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition shadow-sm cursor-pointer"
                      title="فتح قسم المادة في موقع الدراسة الجزائري"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>موقع الدراسة الجزائري 🇩🇿</span>
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: INTERACTIVE CHEATSHEETS — AUTO-ORGANIZED BY ACTIVE LEVEL & SUBJECT */}
      {activeTab === 'cheatsheets' && (
        <div className="space-y-4">
          {/* Active Level Auto-Banner (no need to re-select your level!) */}
          <div className="bg-gradient-to-l from-teal-50 via-white to-emerald-50 dark:from-teal-950/30 dark:via-stone-900 dark:to-emerald-950/20 rounded-3xl p-4 sm:p-5 border border-teal-200/80 dark:border-teal-800/60 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-black text-teal-800 dark:text-teal-200 bg-teal-100/80 dark:bg-teal-900/50 px-3 py-1 rounded-xl">
                    <span>🎓</span>
                    <span>
                      {showAllStreamsCheatsheets
                        ? 'عرض كل المستويات والشعب'
                        : getAcademicYearArabicLabel(effectiveYear)}
                    </span>
                  </span>
                  {!showAllStreamsCheatsheets && !previewLevelOverride && effectiveYear !== '4am_bem' && (
                    <span className="text-[11px] font-bold text-slate-600 dark:text-stone-300 bg-white dark:bg-stone-800 border border-slate-200 dark:border-stone-700 px-2.5 py-0.5 rounded-xl">
                      {getStreamLabel(currentStream)}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-600 dark:text-stone-400">
                  ملخصاتك مرتبة تلقائياً حسب مستواك وموادك: <strong>{availableCheatsheetSubjects.length} مادة</strong> • <strong>{streamScopedCheatsheets.length} ملخص</strong> — لا داعي لإعادة اختيار المستوى.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(previewLevelOverride || showAllStreamsCheatsheets) && (
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewLevelOverride(null);
                      setShowAllStreamsCheatsheets(false);
                      setSelectedCheatsheetSubject('all');
                      setSelectedCheatsheetUnit('all');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-bold transition cursor-pointer"
                  >
                    العودة لمستواي تلقائياً
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowLevelSwitcher((prev) => !prev)}
                  className="px-3 py-1.5 rounded-xl bg-white dark:bg-stone-800 border border-slate-200 dark:border-stone-700 hover:border-teal-400 text-slate-700 dark:text-stone-200 text-[11px] font-bold transition cursor-pointer"
                >
                  {showLevelSwitcher ? 'إخفاء المستويات' : 'تصفح مستوى آخر'}
                </button>
              </div>
            </div>

            {/* Reading progress bar */}
            <div className="pt-2 border-t border-teal-200/50 dark:border-teal-800/40 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold">
                <span className="text-teal-800 dark:text-teal-200">
                  تقدّمك في مراجعة هذا المستوى: {completedInScopeCount} / {streamScopedCheatsheets.length} ملخص مكتمل ({progressPercent}%)
                </span>
                <span className="text-amber-700 dark:text-amber-300">
                  المفضلة: {savedInScopeCount}
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-white/80 dark:bg-stone-800 overflow-hidden border border-teal-200/60 dark:border-teal-800/50">
                <div
                  className="h-full bg-gradient-to-l from-emerald-500 to-teal-500 transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            {showLevelSwitcher && (
              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-teal-200/50 dark:border-teal-800/40">
                {(
                  [
                    { id: '3as_bac', label: '3AS بكالوريا' },
                    { id: '2as', label: '2AS ثانية ثانوي' },
                    { id: '1as', label: '1AS أولى ثانوي' },
                    { id: '4am_bem', label: '4AM بيام BEM' },
                  ] as const
                ).map((lvl) => {
                  const isCurrent = !showAllStreamsCheatsheets && effectiveYear === lvl.id;
                  return (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() => {
                        setShowAllStreamsCheatsheets(false);
                        setPreviewLevelOverride(lvl.id === currentAcademicYear ? null : lvl.id);
                        setSelectedCheatsheetSubject('all');
                        setSelectedCheatsheetUnit('all');
                      }}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition cursor-pointer border ${
                        isCurrent
                          ? 'bg-teal-600 text-white border-teal-600'
                          : 'bg-white dark:bg-stone-900 text-slate-700 dark:text-stone-300 border-slate-200 dark:border-stone-700 hover:border-teal-400'
                      }`}
                    >
                      {lvl.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    setShowAllStreamsCheatsheets(true);
                    setPreviewLevelOverride(null);
                    setSelectedCheatsheetSubject('all');
                    setSelectedCheatsheetUnit('all');
                  }}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition cursor-pointer border ${
                    showAllStreamsCheatsheets
                      ? 'bg-slate-800 text-white border-slate-800 dark:bg-stone-100 dark:text-stone-900'
                      : 'bg-white dark:bg-stone-900 text-slate-700 dark:text-stone-300 border-slate-200 dark:border-stone-700 hover:border-slate-400'
                  }`}
                >
                  عرض الكل
                </button>
              </div>
            )}
          </div>

          {/* Search + Subject Pills + Summary Type Chips */}
          <div className="bg-white dark:bg-stone-900 rounded-3xl p-4 border border-slate-200/80 dark:border-stone-800 shadow-xs space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث عن درس، وحدة، قانون، تعريف، أو تمرين محلول..."
                className="w-full text-xs font-medium rounded-2xl border border-slate-200 dark:border-stone-800 bg-slate-50 dark:bg-stone-950 pr-9 pl-4 py-2.5 text-slate-800 dark:text-stone-100 outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            {/* Organized Subject Buttons following official curriculum order */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setSelectedCheatsheetSubject('all');
                  setSelectedCheatsheetUnit('all');
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer border ${
                  selectedCheatsheetSubject === 'all' ||
                  !availableCheatsheetSubjects.some((s) => s.key === selectedCheatsheetSubject)
                    ? 'bg-teal-600 text-white border-teal-600 shadow-xs'
                    : 'bg-slate-50 dark:bg-stone-950 text-slate-700 dark:text-stone-300 border-slate-200 dark:border-stone-800 hover:border-teal-400'
                }`}
              >
                كل المواد ({streamScopedCheatsheets.length})
              </button>
              {availableCheatsheetSubjects.map((subj) => {
                const isSelected = selectedCheatsheetSubject === subj.key;
                return (
                  <button
                    key={subj.key}
                    type="button"
                    onClick={() => {
                      setSelectedCheatsheetSubject(subj.key);
                      setSelectedCheatsheetUnit('all');
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer border ${
                      isSelected
                        ? 'bg-teal-600 text-white border-teal-600 shadow-xs'
                        : 'bg-slate-50 dark:bg-stone-950 text-slate-700 dark:text-stone-300 border-slate-200 dark:border-stone-800 hover:border-teal-400'
                    }`}
                  >
                    {subj.label} ({subj.count})
                  </button>
                );
              })}
            </div>

            {/* Official Axis / Unit Filter Bar when a Subject is selected */}
            {activeSubjectGroup && availableUnitFilters.length > 1 && (
              <div className="pt-2.5 border-t border-slate-100 dark:border-stone-800 space-y-1.5">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 dark:text-stone-400">
                  <Layers className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                  <span>تصفية حسب المحور أو الوحدة الرسمية:</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedCheatsheetUnit('all')}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition cursor-pointer border ${
                      selectedCheatsheetUnit === 'all' ||
                      !availableUnitFilters.some((u) => u.key === selectedCheatsheetUnit)
                        ? 'bg-slate-800 text-white border-slate-800 dark:bg-stone-100 dark:text-stone-900'
                        : 'bg-white dark:bg-stone-950 text-slate-700 dark:text-stone-300 border-slate-200 dark:border-stone-800 hover:border-teal-400'
                    }`}
                  >
                    كل المحاور والوحدات ({activeSubjectGroup.totalCount})
                  </button>
                  {availableUnitFilters.map((u) => {
                    const isUnitSelected = selectedCheatsheetUnit === u.key;
                    return (
                      <button
                        key={u.key}
                        type="button"
                        onClick={() => setSelectedCheatsheetUnit(u.key)}
                        className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition cursor-pointer border text-right max-w-full ${
                          isUnitSelected
                            ? 'bg-teal-700 text-white border-teal-700'
                            : u.isGeneral
                            ? 'bg-amber-50/70 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 border-amber-200/80 dark:border-amber-800/60 hover:border-amber-400'
                            : 'bg-slate-50 dark:bg-stone-950 text-slate-700 dark:text-stone-300 border-slate-200 dark:border-stone-800 hover:border-teal-400'
                        }`}
                      >
                        <span className="line-clamp-1">{u.label} ({u.count})</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Summary Type Filter Chips */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-stone-800">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all', label: 'كل الأنواع', activeClass: 'bg-slate-800 text-white dark:bg-stone-100 dark:text-stone-900' },
                    { id: 'all_in_one', label: 'ملخص شامل فيه كلشي 🧠', activeClass: 'bg-emerald-600 text-white' },
                    { id: 'unit_ideas', label: 'أفكار الوحدة 💎', activeClass: 'bg-purple-600 text-white' },
                    { id: 'laws_definitions', label: 'قوانين ومنهجية 📐', activeClass: 'bg-indigo-600 text-white' },
                  ] as const
                ).map((chip) => {
                  const isActive = selectedSummaryType === chip.id;
                  return (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() => setSelectedSummaryType(chip.id)}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition cursor-pointer ${
                        isActive
                          ? chip.activeClass
                          : 'bg-slate-100 dark:bg-stone-800 text-slate-600 dark:text-stone-300 hover:bg-slate-200 dark:hover:bg-stone-700'
                      }`}
                    >
                      {chip.label}
                    </button>
                  );
                })}
              </div>

              <span className="text-[11px] font-bold text-slate-400">
                النتائج: {filteredCheatsheets.length} ملخص
              </span>
            </div>

            {/* Progress / Bookmark Filter Chips */}
            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-stone-800">
              {(
                [
                  { id: 'all', label: 'الكل' },
                  { id: 'saved', label: `المفضلة (${savedInScopeCount})` },
                  { id: 'completed', label: `المكتملة (${completedInScopeCount})` },
                  { id: 'unread', label: `لم أقرأها بعد (${Math.max(0, streamScopedCheatsheets.length - completedInScopeCount)})` },
                ] as const
              ).map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setCheatsheetStatusFilter(chip.id)}
                  className={`px-3 py-1 rounded-xl text-[11px] font-bold transition cursor-pointer ${
                    cheatsheetStatusFilter === chip.id
                      ? 'bg-teal-600 text-white'
                      : 'bg-slate-100 dark:bg-stone-800 text-slate-600 dark:text-stone-300 hover:bg-slate-200 dark:hover:bg-stone-700'
                  }`}
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>

          {filteredCheatsheets.length === 0 ? (
            <div className="bg-white dark:bg-stone-900 rounded-3xl p-10 border border-slate-200/80 dark:border-stone-800 text-center space-y-3">
              <p className="text-sm font-extrabold text-slate-700 dark:text-stone-200">
                لا توجد ملخصات مطابقة للتصفية الحالية
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCheatsheetSubject('all');
                  setSelectedCheatsheetUnit('all');
                  setSelectedSummaryType('all');
                  setShowAllStreamsCheatsheets(false);
                  setPreviewLevelOverride(null);
                }}
                className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition cursor-pointer"
              >
                إعادة عرض ملخصات مستواي
              </button>
            </div>
          ) : (
            <div className="space-y-8">
              {alignedSubjectGroupsToRender.map((subjGroup) => {
                const officialUnitsCount = subjGroup.unitGroups.filter((u) => !u.isGeneral).length;
                return (
                  <section key={subjGroup.key} className="space-y-4">
                    {/* Official Subject Header */}
                    <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 rounded-2xl bg-slate-100/80 dark:bg-stone-800/60 border border-slate-200/70 dark:border-stone-700/60">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="w-2.5 h-6 rounded-full bg-teal-600 dark:bg-teal-400 shrink-0" />
                        <h3 className="text-sm sm:text-base font-black text-slate-800 dark:text-white">
                          {subjGroup.subjectName}
                        </h3>
                        {subjGroup.coefficient !== null && (
                          <span className="text-[11px] font-bold text-slate-700 dark:text-stone-200 bg-white dark:bg-stone-900 border border-slate-200 dark:border-stone-700 px-2 py-0.5 rounded-lg">
                            معامل {subjGroup.coefficient}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] font-bold">
                        {officialUnitsCount > 0 && (
                          <span className="text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200/70 dark:border-indigo-800/60 px-2 py-0.5 rounded-lg">
                            {officialUnitsCount} {officialUnitsCount === 1 ? 'وحدة' : 'وحدات'}
                          </span>
                        )}
                        <span className="text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/50 border border-teal-200/70 dark:border-teal-800/60 px-2 py-0.5 rounded-lg">
                          {subjGroup.totalCount} {subjGroup.totalCount === 1 ? 'ملخص' : 'ملخصات'}
                        </span>
                      </div>
                    </div>

                    {/* Official Axes / Units in exact curriculum order */}
                    <div className="space-y-5 pr-1 sm:pr-2">
                      {subjGroup.unitGroups.map((unitGroup) => (
                        <div key={unitGroup.key} className="space-y-3">
                          {/* Unit / Axis Sub-header with Official Lessons */}
                          <div
                            className={`rounded-2xl px-3.5 py-2.5 border space-y-2 ${
                              unitGroup.isGeneral
                                ? 'bg-amber-50/60 dark:bg-amber-950/20 border-amber-200/70 dark:border-amber-800/50'
                                : 'bg-white dark:bg-stone-900 border-slate-200/80 dark:border-stone-800'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className={`text-[11px] font-black px-2 py-0.5 rounded-lg shrink-0 ${
                                    unitGroup.isGeneral
                                      ? 'bg-amber-200/70 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200'
                                      : 'bg-teal-100/80 dark:bg-teal-900/50 text-teal-800 dark:text-teal-200'
                                  }`}
                                >
                                  {unitGroup.isGeneral ? '★ شاملة' : `#${unitGroup.unitNumber}`}
                                </span>
                                <h4 className="text-xs sm:text-sm font-extrabold text-slate-800 dark:text-white leading-snug">
                                  {unitGroup.title}
                                </h4>
                              </div>
                              <span className="text-[10px] font-bold text-slate-500 dark:text-stone-400 shrink-0">
                                {unitGroup.items.length} {unitGroup.items.length === 1 ? 'ملخص' : 'ملخصات'}
                              </span>
                            </div>

                            {unitGroup.lessons.length > 0 && (
                              <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100 dark:border-stone-800/80">
                                <span className="text-[10px] font-bold text-slate-400 shrink-0">الدروس المرتبطة:</span>
                                {unitGroup.lessons.slice(0, 4).map((lesson) => (
                                  <span
                                    key={lesson.id}
                                    className="text-[10px] font-medium text-slate-600 dark:text-stone-300 bg-slate-100/90 dark:bg-stone-800 px-2 py-0.5 rounded-md leading-relaxed"
                                  >
                                    {lesson.title}
                                  </span>
                                ))}
                                {unitGroup.lessons.length > 4 && (
                                  <span className="text-[10px] font-bold text-teal-600 dark:text-teal-400">
                                    +{unitGroup.lessons.length - 4} دروس أخرى
                                  </span>
                                )}
                              </div>
                            )}
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {unitGroup.items.map((aligned) => {
                              const { sheet, unitDisplayLabel, matchedLessons } = aligned;
                              const typeMeta = getSummaryTypeMeta(sheet.summaryType);
                              const isDeep = sheet.id.startsWith('deep-');
                              const previewText = sheet.content
                                .replace(/[#*$`|>_]/g, ' ')
                                .replace(/---+/g, ' ')
                                .replace(/\\text\{([^}]+)\}/g, '$1')
                                .replace(/\s+/g, ' ')
                                .trim()
                                .slice(0, 190);
                              const sectionsCount = (sheet.content.match(/^#{2,3}\s+/gm) || []).length;
                              const wordsCount = sheet.content.split(/\s+/).filter(Boolean).length;
                              const readMinutes = Math.max(2, Math.round(wordsCount / 140));

                              return (
                                <div
                                  key={sheet.id}
                                  onClick={() => setViewingCheatsheet(sheet)}
                                  className={`bg-white dark:bg-stone-900 rounded-3xl p-5 border border-slate-200/80 dark:border-stone-800 ${typeMeta.cardBorder} shadow-sm hover:border-teal-400 dark:hover:border-teal-600 transition-all cursor-pointer flex flex-col justify-between space-y-3.5 group`}
                                >
                                  <div>
                                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <span className={`text-[11px] font-extrabold px-2.5 py-1 rounded-xl border ${typeMeta.badge}`}>
                                          {typeMeta.label}
                                        </span>
                                        {isDeep && (
                                          <span className="text-[10px] font-extrabold px-2 py-1 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                                            ★ درس شامل
                                          </span>
                                        )}
                                      </div>
                                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 rounded-lg">
                                        📖 {sectionsCount || 3} محاور • ⏱️ {readMinutes} د
                                      </span>
                                    </div>

                                    <div className="mb-2">
                                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 dark:text-stone-300 bg-slate-100 dark:bg-stone-800/80 px-2.5 py-0.5 rounded-lg">
                                        <span>📌</span>
                                        <span className="line-clamp-1">{unitDisplayLabel}</span>
                                      </span>
                                    </div>

                                    <h4 className="text-sm sm:text-base font-extrabold text-slate-800 dark:text-white group-hover:text-teal-600 dark:group-hover:text-teal-400 transition leading-snug">
                                      {sheet.title}
                                    </h4>

                                    <p className="text-xs text-slate-500 dark:text-stone-400 line-clamp-3 mt-2 leading-relaxed">
                                      {previewText}...
                                    </p>

                                    {matchedLessons.length > 0 && !unitGroup.isGeneral && (
                                      <div className="mt-2.5 text-[10px] font-semibold text-teal-700 dark:text-teal-300 line-clamp-1">
                                        يغطي: {matchedLessons.map((l) => l.title).join(' • ')}
                                      </div>
                                    )}
                                  </div>

                                  <div className="pt-3 border-t border-slate-100 dark:border-stone-800 flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          toggleSaveCheatsheet(sheet.id);
                                        }}
                                        title={savedCheatsheetIds.includes(sheet.id) ? 'إزالة من المفضلة' : 'حفظ في المفضلة'}
                                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer border ${
                                          savedCheatsheetIds.includes(sheet.id)
                                            ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-700'
                                            : 'bg-slate-50 dark:bg-stone-800 text-slate-500 dark:text-stone-400 border-slate-200 dark:border-stone-700 hover:text-amber-600'
                                        }`}
                                      >
                                        {savedCheatsheetIds.includes(sheet.id) ? (
                                          <BookmarkCheck className="w-3.5 h-3.5" />
                                        ) : (
                                          <Bookmark className="w-3.5 h-3.5" />
                                        )}
                                        <span>{savedCheatsheetIds.includes(sheet.id) ? 'محفوظ' : 'حفظ'}</span>
                                      </button>

                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          toggleCompleteCheatsheet(sheet.id);
                                        }}
                                        title={completedCheatsheetIds.includes(sheet.id) ? 'إلغاء تحديد كمكتمل' : 'تحديد كمكتمل'}
                                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer border ${
                                          completedCheatsheetIds.includes(sheet.id)
                                            ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
                                            : 'bg-slate-50 dark:bg-stone-800 text-slate-500 dark:text-stone-400 border-slate-200 dark:border-stone-700 hover:text-emerald-600'
                                        }`}
                                      >
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                        <span>{completedCheatsheetIds.includes(sheet.id) ? 'مكتمل' : 'أكملت'}</span>
                                      </button>
                                    </div>

                                    <span className="text-xs font-bold text-teal-600 dark:text-teal-400 group-hover:underline shrink-0">
                                      فتح الملخص ↗
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB: OFFLINE QCM QUESTION BANK */}
      {activeTab === 'quiz_bank' && (
        <OfflineQuizBank
          currentStream={currentStream}
          currentAcademicYear={currentAcademicYear}
          onOpenCheatsheet={(subject, unit) => {
            const normalizedUnit = unit.trim().toLowerCase();
            const yearMatch = (c: Cheatsheet) => !c.academicYears || c.academicYears.includes(currentAcademicYear);
            const exactUnit = CHEATSHEETS_DATA.find(
              (c) =>
                yearMatch(c) &&
                c.subject === subject &&
                ((c.unit && c.unit.toLowerCase().includes(normalizedUnit)) ||
                  c.title.toLowerCase().includes(normalizedUnit) ||
                  c.tags.some((t) => normalizedUnit.includes(t.toLowerCase())))
            );
            const fallbackSubject = CHEATSHEETS_DATA.find(
              (c) => yearMatch(c) && c.subject === subject
            );
            const target = exactUnit || fallbackSubject;
            const targetKey = target
              ? (() => {
                  const alignedTarget = alignCheatsheetToCurriculum(target, curriculumForAlignment);
                  return alignedTarget.matchedSubject
                    ? `official:${alignedTarget.matchedSubject.id}`
                    : `raw:${target.subject}`;
                })()
              : 'all';
            setSelectedCheatsheetSubject(targetKey);
            setSelectedCheatsheetUnit('all');
            setSearchQuery('');
            setActiveTab('cheatsheets');
            if (target) {
              setViewingCheatsheet(target);
            }
          }}
          onOpenFlashcards={(subject) => {
            setFlashcardInitialSubject(subject);
            setFlashcardSubjectTrigger((n) => n + 1);
            setActiveTab('flashcards');
          }}
        />
      )}

      {/* TAB: OFFLINE FLASHCARDS */}
      {activeTab === 'flashcards' && (
        <OfflineFlashcards
          currentStream={currentStream}
          currentAcademicYear={currentAcademicYear}
          initialSubject={flashcardInitialSubject}
          subjectTrigger={flashcardSubjectTrigger}
        />
      )}

      {/* TAB: WEEKLY PROGRESS REPORT */}
      {activeTab === 'weekly_report' && (
        <WeeklyProgressReport
          currentStream={currentStream}
          currentAcademicYear={currentAcademicYear}
          onJumpToTab={(sub) => setActiveTab(sub)}
        />
      )}

      {/* TAB 3: PERSONAL NOTES */}
      {activeTab === 'my_notes' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-500 dark:text-stone-400">
              دون ملاحظاتك السريعة، القوانين الصعبة، وأفكار التمارين؛ كل شيء محفوظ في جهازك بأمان.
            </p>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsNewNoteOpen(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition shadow-sm cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>تدوين ملاحظة جديدة</span>
              </button>
            </div>
          </div>

          {personalNotes.length === 0 ? (
            <div className="bg-white dark:bg-stone-900 rounded-3xl p-10 border border-slate-200/80 dark:border-stone-800 text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-teal-50 dark:bg-stone-800 text-teal-600 mx-auto flex items-center justify-center">
                <FileText className="w-7 h-7" />
              </div>
              <h3 className="text-base font-bold text-slate-800 dark:text-white">
                دفترك الشخصي فارغ حالياً ✍️
              </h3>
              <p className="text-xs text-slate-500 dark:text-stone-400 max-w-sm mx-auto">
                اضغط على زر "تدوين ملاحظة جديدة" أعلاه لتدوين القوانين الصعبة وملاحظاتك الدراسية الخاصة.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {personalNotes.map((note) => (
              <div
                key={note.id}
                className="bg-white dark:bg-stone-900 rounded-3xl p-5 border border-slate-200/80 dark:border-stone-800 shadow-sm flex flex-col justify-between space-y-3"
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[11px] font-bold text-teal-600 dark:text-teal-400">
                      {note.subject}
                    </span>
                    <button
                      onClick={() => handleDeleteNote(note.id)}
                      className="p-1 rounded-lg text-slate-400 hover:text-rose-500 transition"
                      title="حذف الملاحظة"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <h4 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-white mb-2">
                    {note.title}
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-stone-300 whitespace-pre-wrap leading-relaxed">
                    {note.content}
                  </p>
                </div>

                <div className="text-[10px] text-slate-400 pt-2 border-t border-slate-100 dark:border-stone-800">
                  تم التحديث: {note.updatedAt}
                </div>
              </div>
            ))}
          </div>
          )}
        </div>
      )}

      {/* PREVIEW FILE MODAL */}
      {/* PREVIEW FILE MODAL (IN-APP DOCUMENT PREVIEW & SAFE DOWNLOAD) */}
      {previewFile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md animate-fade-in">
          <div className="relative w-full max-w-3xl max-h-[92vh] rounded-3xl bg-white dark:bg-stone-900 border border-slate-200 dark:border-stone-800 shadow-2xl p-6 sm:p-8 flex flex-col overflow-hidden">
            <button
              onClick={() => setPreviewFile(null)}
              className="absolute top-5 left-5 p-2 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-stone-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Header info & Verification badge */}
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2 pr-1">
              <div className="flex items-center gap-2 text-teal-600 dark:text-teal-400">
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800">
                  {previewFile.subject}
                </span>
                <span className="text-xs text-slate-400">• سنة {previewFile.year || '2027'}</span>
                <span className="text-xs font-mono text-slate-400">• <span dir="ltr">{previewFile.size}</span></span>
              </div>
            </div>

            <h3 className="text-base sm:text-xl font-black text-slate-800 dark:text-white mb-3 pr-1">
              {previewFile.title}
            </h3>

            {/* Tab selector within Preview Modal */}
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-stone-800 mb-3 overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => setPreviewTab('content')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition cursor-pointer flex items-center gap-1.5 ${
                  previewTab === 'content'
                    ? 'bg-teal-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-stone-800 text-slate-600 dark:text-stone-300 hover:bg-slate-200'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>نص الموضوع والمحتوى</span>
              </button>

              <button
                type="button"
                onClick={() => setPreviewTab('solution')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition cursor-pointer flex items-center gap-1.5 ${
                  previewTab === 'solution'
                    ? 'bg-teal-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-stone-800 text-slate-600 dark:text-stone-300 hover:bg-slate-200'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>التصحيح وسلم التنقيط</span>
              </button>

              <button
                type="button"
                onClick={() => setPreviewTab('tips')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition cursor-pointer flex items-center gap-1.5 ${
                  previewTab === 'tips'
                    ? 'bg-teal-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-stone-800 text-slate-600 dark:text-stone-300 hover:bg-slate-200'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>توجيهات لجان التصحيح</span>
              </button>
            </div>

            {/* Tab content viewer */}
            <div className="flex-1 overflow-y-auto pr-2 space-y-3 scrollbar-thin text-xs sm:text-sm">
              {previewTab === 'content' && (
                <div className="space-y-3">
                  <div className="p-3.5 rounded-2xl bg-teal-50/50 dark:bg-teal-950/20 border border-teal-100 dark:border-teal-900/30 text-teal-900 dark:text-teal-200">
                    <span className="font-bold block mb-1">📄 ملخص المحتوى الرسمي:</span>
                    <p className="leading-relaxed">{previewFile.description}</p>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-stone-850 border border-slate-200 dark:border-stone-800 text-slate-800 dark:text-stone-200 leading-relaxed">
                    <MathRenderer content={previewFile.fullContent || previewFile.description} />
                  </div>
                </div>
              )}

              {previewTab === 'solution' && (
                <div className="p-4 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/40 text-emerald-950 dark:text-emerald-100 space-y-2">
                  <div className="flex items-center gap-1.5 font-black text-emerald-800 dark:text-emerald-300">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>سلالم التنقيط والإجابات الوزارية النموذجية:</span>
                  </div>
                  <div className="text-xs sm:text-sm leading-relaxed">
                    <MathRenderer content={previewFile.modelSolutions || 'الحل النموذجي مفصل بالكامل وفق معايير التوزيع النقطي الوزاري الرسمي.'} />
                  </div>
                </div>
              )}

              {previewTab === 'tips' && (
                <div className="space-y-3">
                  <div className="p-4 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/40 text-amber-900 dark:text-amber-200 space-y-1.5">
                    <div className="flex items-center gap-2 font-black text-amber-800 dark:text-amber-300">
                      <Sparkles className="w-4 h-4 text-amber-600" />
                      <span>نصائح المتفوقين في التعامل مع ورقة الامتحان:</span>
                    </div>
                    <div className="leading-relaxed">
                      <MathRenderer content={previewFile.examTips || 'اطبع الموضوع وحاول حله في ظروف تحاكي الامتحان الرسمي دون الاستعانة بالحل، ثم قارن إجابتك بسلم التنقيط لتسجيل الأخطاء وتفاديها في اليوم الموعود.'} />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer with Safe Download & Direct Print */}
            <div className="pt-4 border-t border-slate-100 dark:border-stone-800 flex flex-wrap items-center justify-end gap-3">

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setPreviewFile(null)}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-100 dark:hover:bg-stone-800 cursor-pointer"
                >
                  إغلاق
                </button>

                <button
                  type="button"
                  onClick={() => handleCopyContent(previewFile)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-stone-700 hover:bg-slate-100 dark:hover:bg-stone-800 text-slate-700 dark:text-stone-200 text-xs font-bold transition cursor-pointer"
                  title="نسخ محتوى الموضوع"
                >
                  {copiedNotification === previewFile.id ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-600" />
                      <span className="text-emerald-600">تم النسخ ✓</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 text-slate-500" />
                      <span>نسخ النص</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handlePrintHtmlDoc(generateFullDocumentHtml(previewFile))}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition cursor-pointer shadow-sm"
                  title="طباعة مباشرة أو حفظ كملف PDF"
                >
                  <Printer className="w-4 h-4" />
                  <span>طباعة / حفظ PDF</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    handleDownloadHtmlDoc(previewFile.title, generateFullDocumentHtml(previewFile))
                  }
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer shadow-sm"
                  title="تحميل الملف مباشرة للعمل دون إنترنت"
                >
                  <Download className="w-4 h-4" />
                  <span>تحميل الملف مباشرة</span>
                </button>

                <a
                  href={getEddirasaUrlForSubject(previewFile.subject)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-black shadow-md shadow-teal-600/20 active:scale-95 transition cursor-pointer"
                  title="تصفح الموضوع والملخصات الرسمية في موقع الدراسة الجزائري"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>موقع الدراسة (<bdi>eddirasa.com</bdi>) 🇩🇿</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW CHEATSHEET MODAL WITH STRUCTURED DISCLOSURES & QUICK READ */}
      {viewingCheatsheet && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md animate-fade-in">
          <div className="relative w-full max-w-3xl max-h-[92vh] rounded-3xl bg-white dark:bg-stone-900 border border-slate-200 dark:border-stone-800 shadow-2xl p-5 sm:p-7 flex flex-col overflow-hidden">
            <button
              onClick={() => setViewingCheatsheet(null)}
              className="absolute top-5 left-5 p-2 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-stone-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Header info + Quick Read Switch */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3 pr-2">
              <div className="flex flex-wrap items-center gap-2 text-teal-600 dark:text-teal-400">
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800">
                  {viewingCheatsheet.subject}
                </span>
                <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${getSummaryTypeMeta(viewingCheatsheet.summaryType).badge}`}>
                  {getSummaryTypeMeta(viewingCheatsheet.summaryType).label}
                </span>
                {(viewingCheatsheetAlignment?.unitDisplayLabel || viewingCheatsheet.unit) && (
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-stone-800 text-slate-700 dark:text-stone-300">
                    📌 {viewingCheatsheetAlignment?.unitDisplayLabel || viewingCheatsheet.unit}
                  </span>
                )}
              </div>

              {/* Quick Read & Print Action Dock */}
              <div className="flex flex-wrap items-center gap-2 pl-8">
                <button
                  type="button"
                  onClick={() => toggleSaveCheatsheet(viewingCheatsheet.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer border ${
                    savedCheatsheetIds.includes(viewingCheatsheet.id)
                      ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-700'
                      : 'bg-slate-100 dark:bg-stone-800 text-slate-700 dark:text-stone-300 border-slate-200 dark:border-stone-700'
                  }`}
                >
                  {savedCheatsheetIds.includes(viewingCheatsheet.id) ? (
                    <BookmarkCheck className="w-3.5 h-3.5" />
                  ) : (
                    <Bookmark className="w-3.5 h-3.5" />
                  )}
                  <span>{savedCheatsheetIds.includes(viewingCheatsheet.id) ? 'محفوظ بالمفضلة' : 'حفظ بالمفضلة'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => toggleCompleteCheatsheet(viewingCheatsheet.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer border ${
                    completedCheatsheetIds.includes(viewingCheatsheet.id)
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-slate-100 dark:bg-stone-800 text-slate-700 dark:text-stone-300 border-slate-200 dark:border-stone-700'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{completedCheatsheetIds.includes(viewingCheatsheet.id) ? 'أكملت المراجعة ✓' : 'تحديد كمكتمل'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsQuickRead((prev) => !prev)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black transition cursor-pointer shadow-xs ${
                    isQuickRead
                      ? 'bg-amber-400 text-stone-950 ring-2 ring-amber-300 shadow-amber-400/20'
                      : 'bg-slate-100 dark:bg-stone-800 text-slate-700 dark:text-stone-300 hover:bg-slate-200'
                  }`}
                  title="تفعيل وضع القراءة السريعة وإبراز المفاهيم والقوانين بلون مميز"
                >
                  <Zap className={`w-3.5 h-3.5 ${isQuickRead ? 'fill-current text-amber-900' : 'text-amber-500'}`} />
                  <span>{isQuickRead ? 'قراءة سريعة مفعّلة ⚡' : <>قراءة سريعة (<bdi>Quick Read</bdi>)</>}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handlePrintHtmlDoc(generateCheatsheetHtml(viewingCheatsheet))}
                  className="p-1.5 px-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                  title="طباعة الملخص أو حفظه كـ PDF"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>PDF / طباعة</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    handleDownloadHtmlDoc(
                      viewingCheatsheet.title,
                      generateCheatsheetHtml(viewingCheatsheet)
                    )
                  }
                  className="p-1.5 px-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                  title="تحميل الملخص للعمل دون إنترنت"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>تحميل</span>
                </button>

                <a
                  href={viewingCheatsheet.eddirasaUrl || getEddirasaUrlForSubject(viewingCheatsheet.subject)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-1.5 px-2.5 rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/80 text-teal-700 dark:text-teal-300 text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                  title="فتح في موقع الدراسة الجزائري"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>موقع الدراسة 🇩🇿</span>
                </a>
              </div>
            </div>

            <h3 className="text-base sm:text-xl font-black text-slate-800 dark:text-white mb-2 pr-2">
              {viewingCheatsheet.title}
            </h3>

            {viewingCheatsheetAlignment &&
              !viewingCheatsheetAlignment.isGeneralOrMethodology &&
              viewingCheatsheetAlignment.matchedLessons.length > 0 && (
                <div className="mb-3 pr-2 flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-bold text-teal-700 dark:text-teal-300">الدروس الرسمية المرتبطة:</span>
                  {viewingCheatsheetAlignment.matchedLessons.map((lesson) => (
                    <span
                      key={lesson.id}
                      className="text-[10px] font-semibold bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-200 border border-teal-200/70 dark:border-teal-800/60 px-2 py-0.5 rounded-md"
                    >
                      {lesson.title}
                    </span>
                  ))}
                </div>
              )}



            {/* Quick Read Highlights Banner */}
            {isQuickRead && (
              <div className="mb-3 p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-900 dark:text-amber-200 text-xs flex items-center gap-2 animate-fade-in">
                <Sparkles className="w-4 h-4 text-amber-600 shrink-0 animate-pulse" />
                <span>
                  <strong>وضع القراءة السريعة نشط:</strong> تم إبراز الأفكار الجوهرية والتوجيهات المنهجية بألوان واضحة لتسهيل المراجعة الخاطفة قبل الامتحان.
                </span>
              </div>
            )}

            {/* Structured Content with Accordion Disclosures & Content-Accuracy Logic */}
            {(() => {
              const subjCat = getSubjectCategory(viewingCheatsheet.subject);
              const isPhilo = subjCat === 'philosophy';
              const isArabic = subjCat === 'arabic';
              const isLangs = subjCat === 'languages';
              const isHistGeo = subjCat === 'history_geo';
              const isIslam = subjCat === 'islamic';
              const isHumanities = isPhilo || isArabic || isLangs || isHistGeo || isIslam;

              return (
                <div className="flex-1 overflow-y-auto pr-2 space-y-3 scrollbar-thin">
                  {/* SECTION 1: مقدمة المحور والإشكالية / المفاهيم الأساسية */}
                  <div className="rounded-2xl border border-slate-200 dark:border-stone-800 bg-white dark:bg-stone-850 overflow-hidden shadow-xs">
                    <button
                      type="button"
                      onClick={() => toggleSection('intro')}
                      className="w-full p-3.5 bg-slate-50 dark:bg-stone-800 flex items-center justify-between font-black text-xs sm:text-sm text-slate-800 dark:text-white cursor-pointer hover:bg-slate-100 dark:hover:bg-stone-750 transition"
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-teal-500/15 text-teal-600 dark:text-teal-400 flex items-center justify-center text-xs">
                          📌
                        </span>
                        <span>
                          {isPhilo
                            ? '1. مقدمة المحور والإشكال الفلسفي (طرح المشكلة)'
                            : isArabic
                            ? '1. تمهيد النص والظاهرة الأدبية'
                            : isLangs
                            ? '1. Introduction & Contexte du Thème'
                            : isHistGeo
                            ? '1. السياق التاريخي والجغرافي والمفاهيم المعلمية'
                            : isIslam
                            ? '1. مدخل المقاصد والأحكام الشرعية'
                            : '1. مقدمة الدرس والمفاهيم الأساسية'}
                        </span>
                      </div>
                      {expandedSections.intro ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                    </button>
                    {expandedSections.intro && (
                      <div className="p-4 text-xs sm:text-sm leading-relaxed border-t border-slate-100 dark:border-stone-800 space-y-2">
                        <p className="text-slate-600 dark:text-stone-300">
                          يعد هذا المحور من الركائز الأساسية المعتمدة في امتحانات البكالوريا والفصول الدراسية لمادة {viewingCheatsheet.subject}.
                        </p>
                        <div className={`p-3 rounded-xl border ${isQuickRead ? 'bg-teal-500/15 border-teal-400 text-teal-900 dark:text-teal-200 font-bold' : 'bg-slate-50 dark:bg-stone-800/60 border-slate-200 dark:border-stone-700 text-slate-700 dark:text-stone-300'}`}>
                          <span>الهدف المنهجي والتعليمي: </span>
                          <span>
                            {isPhilo
                              ? 'ضبط الإشكالية الفلسفية، تحديد المفاهيم بدقة، وإبراز المفارقة والعناد الفلسفي بين الموقفين لنيل 4/4 في طرح المشكلة.'
                              : isArabic
                              ? 'استيعاب البناء الفكري للنص الأدبي، ظاهرة الالتزام أو النزعة الرومانسية/الإنسانية، وضبط قواعد اللغة العربية.'
                              : isLangs
                              ? 'Maîtrise de la compréhension de l\'écrit, repérage de la visée communicative et méthodologie du compte-rendu objectif/critique.'
                              : isHistGeo
                              ? 'استيعاب سياق الأحداث، التواريخ المعلمية، أدوار الشخصيات، ومصطلحات المنهاج والتوقيع الدقيق على الخريطة الصماء.'
                              : isIslam
                              ? 'فهم مقاصد الشريعة، استخراج الأحكام والفوائد وفق الشروط الوزارية، والربط بالنصوص الشرعية.'
                              : 'التمكن من تطبيق القواعد الرياضية والعلاقات الدقيقة لحل المسائل ونيل العلامة الكاملة في سلم التنقيط الوزاري.'}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* SECTION 2: النقاط الجوهرية والمواقف / القوانين */}
                  <div className="rounded-2xl border border-slate-200 dark:border-stone-800 bg-white dark:bg-stone-850 overflow-hidden shadow-xs">
                    <button
                      type="button"
                      onClick={() => toggleSection('core')}
                      className="w-full p-3.5 bg-slate-50 dark:bg-stone-800 flex items-center justify-between font-black text-xs sm:text-sm text-slate-800 dark:text-white cursor-pointer hover:bg-slate-100 dark:hover:bg-stone-750 transition"
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center text-xs">
                          {isHumanities ? '📚' : '📐'}
                        </span>
                        <span>
                          {isPhilo
                            ? '2. المواقف الفلسفية، الحجج المنطقية، وأقوال الفلاسفة'
                            : isHumanities
                            ? '2. القواعد المركزية، البناء اللغوي، والتحليل المنهجي'
                            : '2. النقاط الجوهرية، القوانين، والعلاقات الرياضية'}
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-bold">
                          {isPhilo ? 'تحليل وحجج فلسفية' : isHumanities ? 'قواعد ومنهجية' : 'معادلات KaTeX'}
                        </span>
                      </div>
                      {expandedSections.core ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                    </button>
                    {expandedSections.core && (
                      <div className="p-4 sm:p-5 border-t border-slate-100 dark:border-stone-800 space-y-3">
                        <div className={`p-4 rounded-2xl border transition-all ${
                          isQuickRead
                            ? 'bg-teal-50/50 dark:bg-stone-800/90 border-teal-500 ring-2 ring-teal-500/20'
                            : 'bg-slate-50/60 dark:bg-stone-900/60 border-slate-200 dark:border-stone-800'
                        }`}>
                          <MathRenderer
                            content={viewingCheatsheet.content}
                            className={`text-xs sm:text-sm leading-relaxed ${isQuickRead ? 'font-medium' : ''}`}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* SECTION 3: ملخص نهائي وطرق التطبيق المنهجي */}
                  <div className="rounded-2xl border border-slate-200 dark:border-stone-800 bg-white dark:bg-stone-850 overflow-hidden shadow-xs">
                    <button
                      type="button"
                      onClick={() => toggleSection('summary')}
                      className="w-full p-3.5 bg-slate-50 dark:bg-stone-800 flex items-center justify-between font-black text-xs sm:text-sm text-slate-800 dark:text-white cursor-pointer hover:bg-slate-100 dark:hover:bg-stone-750 transition"
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-xs">
                          💡
                        </span>
                        <span>
                          {isPhilo
                            ? '3. ملخص منهجي ونماذج الحجج الواقعية والتركيب الفلسفي'
                            : isArabic
                            ? '3. ملخص البناء اللغوي وأسرار الصور البيانية'
                            : isLangs
                            ? '3. Guide d\'application & Grille du Compte Rendu'
                            : isHistGeo
                            ? '3. ملخص التواريخ والمعالم والشخصيات الرسمية'
                            : isIslam
                            ? '3. ضوابط صياغة الأحكام والفوائد الشرعية'
                            : '3. ملخص نهائي وطرق التطبيق السريع'}
                        </span>
                      </div>
                      {expandedSections.summary ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                    </button>
                    {expandedSections.summary && (
                      <div className="p-4 text-xs sm:text-sm leading-relaxed border-t border-slate-100 dark:border-stone-800 space-y-2 text-slate-700 dark:text-stone-300">
                        {isPhilo ? (
                          <div className="space-y-2">
                            <p className="font-semibold text-slate-800 dark:text-white">
                              منهجية معالجة المقالة الفلسفية (المحطات الأربع الكبرى):
                            </p>
                            <ul className="list-disc list-inside space-y-1 pr-1 text-xs">
                              <li><strong>الأطروحة الأولى:</strong> بسط المسلمات الفلسفية، تدعيمها بأقوال الفلاسفة المعتمدين، وأمثلة واقعية ملموسة من التجربة الإنسانية.</li>
                              <li><strong>نقد الأطروحة الأولى:</strong> نقد متزن يبرز مواطن القصور والمبالغة دون الهدم الكلي للموقف.</li>
                              <li><strong>نقيض الأطروحة:</strong> استعراض الموقف المعاكس بحججه وفلاسفته ثم نقده بموضوعية.</li>
                              <li><strong>التركيب أو التجاوز:</strong> تقديم حل فلسفي منطقي ومؤسس يجمع بين الرؤيتين أو يتجاوزهما بوعي نقدي، مع إبداء الرأي الشخصي المؤسس.</li>
                            </ul>
                          </div>
                        ) : isArabic ? (
                          <div className="space-y-1">
                            <p><strong>منهجية التعامل مع موضوع اللغة العربية:</strong></p>
                            <p>1. في البناء الفكري: فهم الفكرة العامة، تحديد النمط (حواري، حجاجي، تفسيري)، وإجابة الأسئلة مع التمثيل من النص.</p>
                            <p>2. في البناء اللغوي: إعراب المفردات والجمل (محل الجمل من الإعراب)، استخراج الصور البيانية وتبيان بلاغتها (تشخيص أو تجسيد المعنى).</p>
                          </div>
                        ) : isLangs ? (
                          <div className="space-y-1">
                            <p><strong>Méthodologie d'examen:</strong></p>
                            <p>Dans le compte-rendu objectif: respecter l'accroche (titre, auteur, source, visée), résumer les idées principales au style indirect sans utiliser "je" ni "nous", et employer les verbes d'opinion neutres.</p>
                          </div>
                        ) : isHistGeo ? (
                          <div className="space-y-1">
                            <p><strong>منهجية التاريخ والجغرافيا:</strong></p>
                            <p>• الشخصيات: ذكر الجنسية والمنصب وأبرز إنجازين مقرريْن في المنهاج.</p>
                            <p>• الخريطة الصماء: كتابة العنوان في الأعلى أو الأسفل، إنجاز المفتاح الرمزي أو اللوني، ودقة التوقيع داخل الحدود السياسية.</p>
                          </div>
                        ) : isIslam ? (
                          <div className="space-y-1">
                            <p><strong>ضوابط الصياغة في العلوم الإسلامية:</strong></p>
                            <p>• الأحكام تبدأ بـ: وجوب، تحريم، استحباب، كراهة، إباحة.</p>
                            <p>• الفوائد تبدأ بـ: الحث على...، بيان فضل...، التحذير من...</p>
                          </div>
                        ) : (
                          <p>
                            عند البدء في حل المسائل: حدد المعطيات أولاً، اكتب القانون الحرفي في سطر مستقل، ثم قم بالتعويض العددي المباشر وأطر النتيجة مع وحدتها الدولية (<bdi>SI</bdi>).
                          </p>
                        )}
                        <div className="flex flex-wrap gap-1.5 pt-2">
                          {viewingCheatsheet.tags.map((tag) => (
                            <span key={tag} className="px-2.5 py-0.5 rounded-lg bg-slate-100 dark:bg-stone-800 text-[11px] font-bold text-slate-600 dark:text-stone-300 border border-slate-200 dark:border-stone-700">
                              #{tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* SECTION 4: خلاصة للبكالوريا وتوجيهات مصححي الامتحان الرسمي */}
                  <div className="rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/30 dark:bg-rose-950/20 overflow-hidden shadow-xs">
                    <button
                      type="button"
                      onClick={() => toggleSection('bac')}
                      className="w-full p-3.5 bg-rose-100/60 dark:bg-rose-950/40 flex items-center justify-between font-black text-xs sm:text-sm text-rose-900 dark:text-rose-200 cursor-pointer hover:bg-rose-100 dark:hover:bg-rose-900/50 transition"
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-rose-600 text-white flex items-center justify-center text-xs">
                          🇩🇿
                        </span>
                        <span>
                          {isPhilo
                            ? '4. توجيهات مصححي الامتحان الرسمي لمادة الفلسفة'
                            : isHumanities
                            ? '4. توجيهات مصححي البكالوريا للغات والعلوم الإنسانية'
                            : '4. خلاصة للبكالوريا وتوجيهات مصححي الامتحان الرسمي'}
                        </span>
                      </div>
                      {expandedSections.bac ? <ChevronUp className="w-4 h-4 text-rose-400" /> : <ChevronDown className="w-4 h-4 text-rose-400" />}
                    </button>
                    {expandedSections.bac && (
                      <div className="p-4 text-xs sm:text-sm leading-relaxed border-t border-rose-200/60 dark:border-rose-900/40 space-y-2 text-rose-950 dark:text-rose-200">
                        {isPhilo ? (
                          <div className="space-y-1.5 font-medium">
                            <p className="font-bold text-rose-900 dark:text-rose-100">
                              ⚠️ تنبيه لجان التصحيح الوزاري لمادة الفلسفة:
                            </p>
                            <p>
                              • يشدد مصححو البكالوريا على أن المقالة الفلسفية تحليل فكري وإنساني راقٍ؛ يُمنع الحفظ الحرفي الأعمى دون فهم الإشكال الفلسفي.
                            </p>
                            <p>
                              • سلم التنقيط الرسمي يمنح 4ن للمقدمة وطرح المشكلة، 4ن للأطروحة ونقدها، 4ن للنقيض ونقده، 4ن للتركيب والتبرير، و 4ن للخاتمة وحل المشكلة.
                            </p>
                            <p>
                              • الاستشهاد الدقيق بأقوال الفلاسفة وسلامة اللغة ونظافة الخط تضمن لك علامة الامتياز (16 إلى 19/20).
                            </p>
                          </div>
                        ) : isHumanities ? (
                          <p className="font-semibold">
                            ⚠️ <strong>تنبيه التصحيح الرسمي:</strong> تجنب النسخ الحرفي للجمل من السند دون إعادة صياغة؛ استعمل أدوات الربط المنطقية وحافظ على سلامة التعبير وقواعد الإعراب لنيل العلامة الكاملة.
                          </p>
                        ) : (
                          <p className="font-semibold">
                            ⚠️ <strong>تنبيه التصحيح الرسمي:</strong> يشدد أساتذة التصحيح على عدم القفز المباشر للنتائج دون تبرير الخطوات. كتابة القانون والتعويض تمنحك نصف علامة السؤال حتى لو أخطأت في الحساب العددي الأخير.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

            <div className="pt-4 border-t border-slate-100 dark:border-stone-800 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs text-slate-400 font-bold">
                <span>
                  {viewingCheatsheet.academicYears?.includes('4am_bem')
                    ? 'معتمد لشهادة التعليم المتوسط BEM 🇩🇿'
                    : viewingCheatsheet.academicYears?.includes('2as') || viewingCheatsheet.academicYears?.includes('1as')
                    ? 'معتمد للطور الثانوي الجزائري 🇩🇿'
                    : 'معتمد لبكالوريا 2027 🇩🇿'}
                </span>
              </div>
              <button
                onClick={() => setViewingCheatsheet(null)}
                className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-sm cursor-pointer"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CREATE NEW NOTE MODAL */}
      {isNewNoteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md animate-fade-in">
          <div className="relative w-full max-w-lg rounded-3xl bg-white dark:bg-stone-900 border border-slate-200 dark:border-stone-800 shadow-2xl p-6 space-y-4">
            <button
              onClick={() => setIsNewNoteOpen(false)}
              className="absolute top-4 left-4 p-2 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-teal-600 dark:text-teal-400">
              <Plus className="w-5 h-5" />
              <h3 className="font-bold text-base text-slate-800 dark:text-white">
                تدوين ملاحظة دراسية جديدة
              </h3>
            </div>

            <form onSubmit={handleSaveNewNote} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-stone-300 mb-1">
                  عنوان الملاحظة
                </label>
                <input
                  type="text"
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  placeholder="مثال: فخ إشارة الناقص في تكامل الدوال"
                  className="w-full text-xs font-medium rounded-2xl border border-slate-200 dark:border-stone-800 bg-slate-50 dark:bg-stone-800 p-2.5 text-slate-800 dark:text-stone-100 outline-none focus:ring-2 focus:ring-teal-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-stone-300 mb-1">
                  المادة
                </label>
                <select
                  value={noteSubject}
                  onChange={(e) => setNoteSubject(e.target.value)}
                  className="w-full text-xs font-medium rounded-2xl border border-slate-200 dark:border-stone-800 bg-slate-50 dark:bg-stone-800 p-2.5 text-slate-800 dark:text-stone-100"
                >
                  <option value="الرياضيات">الرياضيات</option>
                  <option value="العلوم الفيزيائية">العلوم الفيزيائية</option>
                  <option value="علوم الطبيعة والحياة">علوم الطبيعة والحياة</option>
                  <option value="التكنولوجيا">التكنولوجيا والهندسة</option>
                  <option value="التسيير والمحاسبة">التسيير والمحاسبة</option>
                  <option value="الفلسفة">الفلسفة</option>
                  <option value="اللغة العربية">اللغة العربية</option>
                  <option value="التاريخ والجغرافيا">التاريخ والجغرافيا</option>
                  <option value="العلوم الإسلامية">العلوم الإسلامية</option>
                  <option value="اللغات الأجنبية">اللغات الأجنبية</option>
                  <option value="عام">نصائح عامة</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-stone-300 mb-1">
                  المحتوى والنصائح
                </label>
                <textarea
                  rows={5}
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  placeholder="اكتب القوانين أو الأخطاء التي تود تذكرها دائماً..."
                  className="w-full text-xs font-medium rounded-2xl border border-slate-200 dark:border-stone-800 bg-slate-50 dark:bg-stone-800 p-3 text-slate-800 dark:text-stone-100 outline-none focus:ring-2 focus:ring-teal-500"
                  required
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsNewNoteOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-100"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-sm"
                >
                  حفظ الملاحظة
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
});

StudyNotebook.displayName = 'StudyNotebook';
