import React, { useState, useEffect } from 'react';
import {
  Calculator,
  Award,
  Sparkles,
  TrendingUp,
  RotateCcw,
  Target,
  CheckCircle2,
  AlertCircle,
  Info,
  X,
  FileSpreadsheet,
  ExternalLink,
} from 'lucide-react';
import { StreamType, AcademicYearType, TechEngineeringBranch } from '../types';
import { createStudyGoogleSheet } from '../services/googleWorkspace';
import { getCachedAccessToken, signInWithGoogleWorkspace } from '../lib/firebase';
import { soundEngine } from '../utils/audio';
import { loadUserAppData, saveUserAppData } from '../services/firestoreService';
import { setActivityMetric } from '../utils/activityTracker';

interface SubjectMark {
  id: string;
  name: string;
  coef: number;
  mark: number;
}

interface GradeCalculatorProps {
  currentStream?: StreamType;
  currentAcademicYear?: AcademicYearType;
  techBranch?: TechEngineeringBranch;
}

export const GradeCalculator: React.FC<GradeCalculatorProps> = React.memo(({
  currentStream = 'scientific',
  currentAcademicYear = '3as_bac',
  techBranch = 'methods',
}) => {
  const [targetGrade, setTargetGrade] = useState<number>(17.0);
  const [isExporting, setIsExporting] = useState(false);
  const [exportedSheetUrl, setExportedSheetUrl] = useState<string | null>(null);
  const [sheetsAuthNotice, setSheetsAuthNotice] = useState<string | null>(null);
  const [sheetsAuthError, setSheetsAuthError] = useState<string | null>(null);

  const isBac = currentAcademicYear === '3as_bac';
  const is2AS = currentAcademicYear === '2as';
  const is1AS = currentAcademicYear === '1as';

  const branchNames: Record<TechEngineeringBranch, string> = {
    civil: 'هندسة مدنية',
    mechanical: 'هندسة ميكانيكية',
    electrical: 'هندسة كهربائية',
    methods: 'هندسة طرائق',
  };

  const getSubjectsForYearAndStream = (year: AcademicYearType, stream: StreamType, branch: TechEngineeringBranch) => {
    // 4AM: Middle School BEM (شهادة التعليم المتوسط — المجموع الرسمي 25)
    if (year === '4am_bem' || stream === 'middle_school') {
      return [
        { id: 'arab', name: 'اللغة العربية', coef: 5, defaultMark: 15 },
        { id: 'math', name: 'الرياضيات', coef: 4, defaultMark: 15 },
        { id: 'hist', name: 'التاريخ والجغرافيا', coef: 3, defaultMark: 15 },
        { id: 'fr', name: 'اللغة الفرنسية', coef: 3, defaultMark: 14 },
        { id: 'phys', name: 'العلوم الفيزيائية', coef: 2, defaultMark: 15 },
        { id: 'sci', name: 'علوم الطبيعة والحياة', coef: 2, defaultMark: 15 },
        { id: 'isl', name: 'التربية الإسلامية', coef: 2, defaultMark: 17 },
        { id: 'en', name: 'اللغة الإنجليزية', coef: 2, defaultMark: 15 },
        { id: 'civ', name: 'التربية المدنية', coef: 1, defaultMark: 17 },
        { id: 'sport', name: 'التربية البدنية', coef: 1, defaultMark: 18 },
      ];
    }

    // 1AS: First Year Secondary (جذعان مشتركان فقط: علوم وتكنولوجيا أو آداب)
    if (year === '1as') {
      if (stream === 'literature' || stream === 'languages') {
        return [
          { id: 'arab', name: 'اللغة العربية وآدابها', coef: 5, defaultMark: 15 },
          { id: 'hist', name: 'التاريخ والجغرافيا', coef: 3, defaultMark: 15 },
          { id: 'fr', name: 'اللغة الفرنسية', coef: 3, defaultMark: 14 },
          { id: 'en', name: 'اللغة الإنجليزية', coef: 3, defaultMark: 14 },
          { id: 'isl', name: 'العلوم الإسلامية', coef: 2, defaultMark: 16 },
          { id: 'math', name: 'الرياضيات', coef: 2, defaultMark: 13 },
          { id: 'sci', name: 'علوم الطبيعة والحياة', coef: 2, defaultMark: 14 },
          { id: 'phys', name: 'العلوم الفيزيائية', coef: 2, defaultMark: 13 },
          { id: 'info', name: 'الإعلام الآلي', coef: 1, defaultMark: 16 },
          { id: 'sport', name: 'التربية البدنية', coef: 1, defaultMark: 18 },
        ];
      }
      return [
        { id: 'math', name: 'الرياضيات', coef: 5, defaultMark: 15 },
        { id: 'phys', name: 'العلوم الفيزيائية', coef: 4, defaultMark: 15 },
        { id: 'sci', name: 'علوم الطبيعة والحياة', coef: 4, defaultMark: 15 },
        { id: 'tech', name: 'التكنولوجيا (مدخل للهندسة)', coef: 2, defaultMark: 16 },
        { id: 'arab', name: 'اللغة العربية وآدابها', coef: 3, defaultMark: 14 },
        { id: 'hist', name: 'التاريخ والجغرافيا', coef: 2, defaultMark: 15 },
        { id: 'isl', name: 'العلوم الإسلامية', coef: 2, defaultMark: 16 },
        { id: 'fr', name: 'اللغة الفرنسية', coef: 2, defaultMark: 13 },
        { id: 'en', name: 'اللغة الإنجليزية', coef: 2, defaultMark: 14 },
        { id: 'info', name: 'الإعلام الآلي', coef: 1, defaultMark: 16 },
        { id: 'sport', name: 'التربية البدنية', coef: 1, defaultMark: 18 },
      ];
    }

    // 2AS: Second Year Secondary (ALL streams complete)
    if (year === '2as') {
      if (stream === 'tech_math') {
        return [
          { id: 'tech', name: `التكنولوجيا (${branchNames[branch]})`, coef: 6, defaultMark: 16 },
          { id: 'math', name: 'الرياضيات', coef: 6, defaultMark: 15 },
          { id: 'phys', name: 'العلوم الفيزيائية', coef: 5, defaultMark: 15 },
          { id: 'arab', name: 'اللغة العربية وآدابها', coef: 3, defaultMark: 14 },
          { id: 'hist', name: 'التاريخ والجغرافيا', coef: 2, defaultMark: 15 },
          { id: 'isl', name: 'العلوم الإسلامية', coef: 2, defaultMark: 16 },
          { id: 'fr', name: 'اللغة الفرنسية', coef: 2, defaultMark: 13 },
          { id: 'en', name: 'اللغة الإنجليزية', coef: 2, defaultMark: 14 },
          { id: 'sport', name: 'التربية البدنية', coef: 1, defaultMark: 18 },
        ];
      }
      if (stream === 'math') {
        return [
          { id: 'math', name: 'الرياضيات', coef: 7, defaultMark: 16 },
          { id: 'phys', name: 'العلوم الفيزيائية', coef: 6, defaultMark: 15 },
          { id: 'arab', name: 'اللغة العربية وآدابها', coef: 3, defaultMark: 14 },
          { id: 'sci', name: 'علوم الطبيعة والحياة', coef: 2, defaultMark: 14 },
          { id: 'hist', name: 'التاريخ والجغرافيا', coef: 2, defaultMark: 15 },
          { id: 'isl', name: 'العلوم الإسلامية', coef: 2, defaultMark: 16 },
          { id: 'fr', name: 'اللغة الفرنسية', coef: 2, defaultMark: 14 },
          { id: 'en', name: 'اللغة الإنجليزية', coef: 2, defaultMark: 14 },
          { id: 'sport', name: 'التربية البدنية', coef: 1, defaultMark: 18 },
        ];
      }
      if (stream === 'management') {
        return [
          { id: 'econ', name: 'التسيير المالي والمحاسبي', coef: 5, defaultMark: 15 },
          { id: 'manage', name: 'الاقتصاد والمناجمنت', coef: 4, defaultMark: 15 },
          { id: 'math', name: 'الرياضيات', coef: 3, defaultMark: 14 },
          { id: 'hist', name: 'التاريخ والجغرافيا', coef: 3, defaultMark: 15 },
          { id: 'arab', name: 'اللغة العربية', coef: 3, defaultMark: 14 },
          { id: 'law', name: 'القانون', coef: 2, defaultMark: 15 },
          { id: 'isl', name: 'العلوم الإسلامية', coef: 2, defaultMark: 16 },
          { id: 'fr', name: 'اللغة الفرنسية', coef: 2, defaultMark: 13 },
          { id: 'en', name: 'اللغة الإنجليزية', coef: 2, defaultMark: 14 },
          { id: 'sport', name: 'التربية البدنية', coef: 1, defaultMark: 18 },
        ];
      }
      if (stream === 'literature') {
        return [
          { id: 'arab', name: 'اللغة العربية وآدابها', coef: 5, defaultMark: 15 },
          { id: 'phil', name: 'الفلسفة', coef: 5, defaultMark: 14 },
          { id: 'hist', name: 'التاريخ والجغرافيا', coef: 4, defaultMark: 15 },
          { id: 'fr', name: 'اللغة الفرنسية', coef: 3, defaultMark: 14 },
          { id: 'en', name: 'اللغة الإنجليزية', coef: 3, defaultMark: 14 },
          { id: 'isl', name: 'العلوم الإسلامية', coef: 2, defaultMark: 16 },
          { id: 'math', name: 'الرياضيات', coef: 2, defaultMark: 13 },
          { id: 'sport', name: 'التربية البدنية', coef: 1, defaultMark: 18 },
        ];
      }
      if (stream === 'languages') {
        return [
          { id: 'arab', name: 'اللغة العربية وآدابها', coef: 4, defaultMark: 15 },
          { id: 'fr', name: 'اللغة الفرنسية', coef: 4, defaultMark: 15 },
          { id: 'en', name: 'اللغة الإنجليزية', coef: 4, defaultMark: 15 },
          { id: 'lang3', name: 'اللغة الأجنبية الثالثة', coef: 4, defaultMark: 15 },
          { id: 'hist', name: 'التاريخ والجغرافيا', coef: 2, defaultMark: 15 },
          { id: 'isl', name: 'العلوم الإسلامية', coef: 2, defaultMark: 16 },
          { id: 'math', name: 'الرياضيات', coef: 2, defaultMark: 13 },
          { id: 'sport', name: 'التربية البدنية', coef: 1, defaultMark: 18 },
        ];
      }
      return [
        { id: 'sci', name: 'علوم الطبيعة والحياة', coef: 6, defaultMark: 16 },
        { id: 'math', name: 'الرياضيات', coef: 5, defaultMark: 15 },
        { id: 'phys', name: 'العلوم الفيزيائية', coef: 5, defaultMark: 15 },
        { id: 'arab', name: 'اللغة العربية وآدابها', coef: 3, defaultMark: 14 },
        { id: 'hist', name: 'التاريخ والجغرافيا', coef: 2, defaultMark: 15 },
        { id: 'isl', name: 'العلوم الإسلامية', coef: 2, defaultMark: 16 },
        { id: 'fr', name: 'اللغة الفرنسية', coef: 2, defaultMark: 14 },
        { id: 'en', name: 'اللغة الإنجليزية', coef: 2, defaultMark: 15 },
        { id: 'sport', name: 'التربية البدنية', coef: 1, defaultMark: 18 },
      ];
    }

    // 3AS (Baccalaureate)
    if (stream === 'tech_math') {
      return [
        { id: 'tech', name: `التكنولوجيا (${branchNames[branch]})`, coef: 7, defaultMark: 16 },
        { id: 'math', name: 'الرياضيات', coef: 6, defaultMark: 15 },
        { id: 'phys', name: 'العلوم الفيزيائية', coef: 6, defaultMark: 15 },
        { id: 'arab', name: 'اللغة العربية وآدابها', coef: 3, defaultMark: 14 },
        { id: 'phil', name: 'الفلسفة', coef: 2, defaultMark: 12 },
        { id: 'hist', name: 'التاريخ والجغرافيا', coef: 2, defaultMark: 15 },
        { id: 'isl', name: 'العلوم الإسلامية', coef: 2, defaultMark: 16 },
        { id: 'fr', name: 'اللغة الفرنسية', coef: 2, defaultMark: 13 },
        { id: 'en', name: 'اللغة الإنجليزية', coef: 2, defaultMark: 14 },
        { id: 'sport', name: 'التربية البدنية', coef: 1, defaultMark: 18 },
      ];
    }

    if (stream === 'math') {
      return [
        { id: 'math', name: 'الرياضيات', coef: 7, defaultMark: 16 },
        { id: 'phys', name: 'العلوم الفيزيائية', coef: 6, defaultMark: 16 },
        { id: 'arab', name: 'اللغة العربية وآدابها', coef: 3, defaultMark: 14 },
        { id: 'sci', name: 'علوم الطبيعة والحياة', coef: 2, defaultMark: 14 },
        { id: 'phil', name: 'الفلسفة', coef: 2, defaultMark: 13 },
        { id: 'hist', name: 'التاريخ والجغرافيا', coef: 2, defaultMark: 16 },
        { id: 'isl', name: 'العلوم الإسلامية', coef: 2, defaultMark: 17 },
        { id: 'fr', name: 'اللغة الفرنسية', coef: 2, defaultMark: 14 },
        { id: 'en', name: 'اللغة الإنجليزية', coef: 2, defaultMark: 15 },
        { id: 'sport', name: 'التربية البدنية', coef: 1, defaultMark: 18 },
      ];
    }

    if (stream === 'management') {
      return [
        { id: 'econ', name: 'التسيير المالي والمحاسبي', coef: 6, defaultMark: 16 },
        { id: 'math', name: 'الرياضيات', coef: 5, defaultMark: 14 },
        { id: 'manage', name: 'الاقتصاد والمناجمنت', coef: 5, defaultMark: 15 },
        { id: 'law', name: 'القانون', coef: 2, defaultMark: 15 },
        { id: 'hist', name: 'التاريخ والجغرافيا', coef: 4, defaultMark: 16 },
        { id: 'arab', name: 'اللغة العربية', coef: 3, defaultMark: 14 },
        { id: 'phil', name: 'الفلسفة', coef: 2, defaultMark: 12 },
        { id: 'isl', name: 'العلوم الإسلامية', coef: 2, defaultMark: 16 },
        { id: 'fr', name: 'اللغة الفرنسية', coef: 2, defaultMark: 13 },
        { id: 'en', name: 'اللغة الإنجليزية', coef: 2, defaultMark: 14 },
      ];
    }

    if (stream === 'literature') {
      return [
        { id: 'phil', name: 'الفلسفة', coef: 6, defaultMark: 15 },
        { id: 'arab', name: 'اللغة العربية وآدابها', coef: 6, defaultMark: 16 },
        { id: 'hist', name: 'التاريخ والجغرافيا', coef: 4, defaultMark: 16 },
        { id: 'isl', name: 'العلوم الإسلامية', coef: 2, defaultMark: 17 },
        { id: 'fr', name: 'اللغة الفرنسية', coef: 3, defaultMark: 14 },
        { id: 'en', name: 'اللغة الإنجليزية', coef: 3, defaultMark: 15 },
        { id: 'math', name: 'الرياضيات', coef: 2, defaultMark: 14 },
        { id: 'sport', name: 'التربية البدنية', coef: 1, defaultMark: 18 },
      ];
    }

    if (stream === 'languages') {
      return [
        { id: 'lang3', name: 'اللغة الأجنبية الثالثة', coef: 5, defaultMark: 16 },
        { id: 'fr', name: 'اللغة الفرنسية', coef: 5, defaultMark: 15 },
        { id: 'en', name: 'اللغة الإنجليزية', coef: 5, defaultMark: 16 },
        { id: 'arab', name: 'اللغة العربية وآدابها', coef: 5, defaultMark: 15 },
        { id: 'phil', name: 'الفلسفة', coef: 2, defaultMark: 13 },
        { id: 'hist', name: 'التاريخ والجغرافيا', coef: 2, defaultMark: 15 },
        { id: 'isl', name: 'العلوم الإسلامية', coef: 2, defaultMark: 16 },
        { id: 'math', name: 'الرياضيات', coef: 2, defaultMark: 13 },
        { id: 'sport', name: 'التربية البدنية', coef: 1, defaultMark: 18 },
      ];
    }

    // Default: Scientific
    return [
      { id: 'sci', name: 'علوم الطبيعة والحياة', coef: 6, defaultMark: 16 },
      { id: 'math', name: 'الرياضيات', coef: 5, defaultMark: 15 },
      { id: 'phys', name: 'العلوم الفيزيائية', coef: 5, defaultMark: 15 },
      { id: 'arab', name: 'اللغة العربية وآدابها', coef: 3, defaultMark: 14 },
      { id: 'phil', name: 'الفلسفة', coef: 2, defaultMark: 13 },
      { id: 'hist', name: 'التاريخ والجغرافيا', coef: 2, defaultMark: 16 },
      { id: 'isl', name: 'العلوم الإسلامية', coef: 2, defaultMark: 17 },
      { id: 'fr', name: 'اللغة الفرنسية', coef: 2, defaultMark: 14 },
      { id: 'en', name: 'اللغة الإنجليزية', coef: 2, defaultMark: 16 },
      { id: 'sport', name: 'التربية البدنية', coef: 1, defaultMark: 18 },
    ];
  };

  const profileKey = `${currentAcademicYear}_${currentStream}_${techBranch}`;
  const marksStorageKey = `taleb_grades_${profileKey}`;

  const getDefaultMarks = (year: AcademicYearType, stream: StreamType, branch: TechEngineeringBranch) => {
    const subjs = getSubjectsForYearAndStream(year, stream, branch);
    const obj: { [id: string]: number } = {};
    subjs.forEach((s) => {
      obj[s.id] = s.defaultMark;
    });
    return obj;
  };

  const [marks, setMarks] = useState<{ [id: string]: number }>(() => {
    try {
      const saved = localStorage.getItem(marksStorageKey);
      if (saved) return { ...getDefaultMarks(currentAcademicYear, currentStream, techBranch), ...JSON.parse(saved) };
    } catch {}
    return getDefaultMarks(currentAcademicYear, currentStream, techBranch);
  });

  useEffect(() => {
    const defaults = getDefaultMarks(currentAcademicYear, currentStream, techBranch);
    try {
      const saved = localStorage.getItem(marksStorageKey);
      if (saved) {
        setMarks({ ...defaults, ...JSON.parse(saved) });
      } else {
        setMarks(defaults);
      }
    } catch {
      setMarks(defaults);
    }

    loadUserAppData<Record<string, { [id: string]: number }>>('grades')
      .then((remote) => {
        if (remote && remote[profileKey]) {
          const merged = { ...defaults, ...remote[profileKey] };
          setMarks(merged);
          try {
            localStorage.setItem(marksStorageKey, JSON.stringify(merged));
          } catch {}
        }
      })
      .catch(() => {});
  }, [currentStream, currentAcademicYear, techBranch, profileKey, marksStorageKey]);

  const handleMarkChange = (id: string, val: string) => {
    const num = Math.min(20, Math.max(0, parseFloat(val) || 0));
    setMarks((prev) => {
      const next = { ...prev, [id]: num };
      try {
        localStorage.setItem(marksStorageKey, JSON.stringify(next));
      } catch {}
      loadUserAppData<Record<string, { [id: string]: number }>>('grades')
        .then((existing) =>
          saveUserAppData('grades', { ...(existing || {}), [profileKey]: next })
        )
        .catch(() => {});
      return next;
    });
  };

  const currentSubjects = getSubjectsForYearAndStream(currentAcademicYear, currentStream, techBranch);

  let totalWeighted = 0;
  let totalCoef = 0;

  currentSubjects.forEach((s) => {
    const m = marks[s.id] !== undefined ? marks[s.id] : s.defaultMark;
    totalWeighted += m * s.coef;
    totalCoef += s.coef;
  });

  const calculatedAverage = totalCoef > 0 ? totalWeighted / totalCoef : 0;
  const roundedAverage = calculatedAverage.toFixed(2);

  useEffect(() => {
    if (calculatedAverage > 0) {
      setActivityMetric('maxSimulatedAvg', Number(roundedAverage), 'max');
    }
  }, [roundedAverage, calculatedAverage]);

  const getAppreciation = (avg: number) => {
    if (avg >= 18)
      return {
        label: isBac ? 'امتياز مع مرتبة الشرف 🏆' : 'امتياز متألق 🏆',
        color: 'text-amber-500 bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800',
        advice: 'أنت في القمة! حافظ على هذا المستوى التنافسي العالي.',
      };
    if (avg >= 16)
      return {
        label: 'جيد جداً (تفوق استثنائي) 🌟',
        color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800',
        advice: 'علامات ممتازة تؤهلك للتفوق والانتقال بامتياز.',
      };
    if (avg >= 14)
      return {
        label: 'جيد (قاعدة متينة) 🟢',
        color: 'text-teal-600 bg-teal-50 dark:bg-teal-950/60 border-teal-200 dark:border-teal-800',
        advice: 'بداية ممتازة، ركز على المواد ذات المعامل الأكبر للقفز إلى 16+.',
      };
    if (avg >= 12)
      return {
        label: 'مستحسن (فوق المتوسط) 🟡',
        color: 'text-blue-600 bg-blue-50 dark:bg-blue-950/60 border-blue-200 dark:border-blue-800',
        advice: 'أنت على الطريق الصحيح، تكثيف حل التمارين سيجعلك تقفز قفزة نوعية.',
      };
    if (avg >= 10)
      return {
        label: isBac ? 'مقبول (ناجح) ⚪' : 'مقبول (انتقال) ⚪',
        color: 'text-slate-600 bg-slate-50 dark:bg-stone-800 border-slate-200 dark:border-stone-700',
        advice: 'أنت في منطقة الأمان، لكن طموحك يستحق معدلاً أعلى بكثير!',
      };
    return {
      label: 'يحتاج مضاعفة الجهد 🔴',
      color: 'text-rose-600 bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800',
      advice: 'لا تقلق، الوقت أمامك! جدول منظم مع المرشد الذكي سيحدث الفارق سريعاً.',
    };
  };

  const apprec = getAppreciation(calculatedAverage);
  const diffToTarget = targetGrade - calculatedAverage;

  // Export to Google Sheets
  const handleExportToSheets = async () => {
    setIsExporting(true);
    setSheetsAuthNotice(null);
    setSheetsAuthError(null);
    try {
      let accessToken = getCachedAccessToken();
      if (!accessToken) {
        const signRes = await signInWithGoogleWorkspace();
        if (signRes) {
          accessToken = signRes.accessToken;
          if (signRes.notice) {
            setSheetsAuthNotice(signRes.notice);
          }
        }
      }

      if (!accessToken) {
        setIsExporting(false);
        return;
      }

      const yearTitle = isBac
        ? 'البكالوريا BAC'
        : is2AS
        ? 'السنة الثانية ثانوي 2AS'
        : is1AS
        ? 'السنة الأولى ثانوي 1AS'
        : 'شهادة BEM';

      const sheetTitle = `كشف معدل طالب - ${yearTitle} (${new Date().toLocaleDateString('ar-DZ')})`;

      const rows: string[][] = [
        ['محاكاة حساب المعدل الفصلي والسنوي - منصة طالب التعليمية الجزائرية 🇩🇿'],
        ['المستوى الدراسي:', yearTitle],
        ['الشعبة:', currentStream === 'tech_math' ? `تقني رياضي (${branchNames[techBranch]})` : currentStream],
        ['المعدل المحسوب:', `${roundedAverage} / 20`],
        ['التقدير العام:', apprec.label],
        [''],
        ['المادة', 'المعامل', 'النقطة المقدرة (/20)', 'الجداء (النقطة × المعامل)', 'الحالة والتقييم'],
      ];

      currentSubjects.forEach((s) => {
        const m = marks[s.id] !== undefined ? marks[s.id] : s.defaultMark;
        const weighted = (m * s.coef).toFixed(1);
        const status = m >= 16 ? 'ممتاز' : m >= 14 ? 'جيد جداً' : m >= 10 ? 'متحكم فيه' : 'يحتاج دعم';
        rows.push([s.name, String(s.coef), String(m), weighted, status]);
      });

      rows.push(['']);
      rows.push(['مجموع المعاملات:', String(totalCoef), 'مجموع النقاط:', totalWeighted.toFixed(1)]);
      rows.push(['المعدل النهائي:', `${roundedAverage} / 20`, 'الهدف المستهدف:', `${targetGrade.toFixed(2)} / 20`]);

      const res = await createStudyGoogleSheet(accessToken, sheetTitle, rows);
      setExportedSheetUrl(res.spreadsheetUrl);
      soundEngine.playSuccessPing();
    } catch (err: any) {
      if (
        err?.code !== 'auth/popup-closed-by-user' &&
        err?.code !== 'auth/cancelled-popup-request'
      ) {
        console.warn('Export to sheets notice:', err?.message || err);
        const msg =
          typeof err?.message === 'string' && /[\u0600-\u06FF]/.test(err.message)
            ? err.message
            : 'تعذر تصدير الملف إلى Google Sheets حالياً، يرجى المحاولة مرة أخرى.';
        setSheetsAuthError(msg);
        soundEngine.playNotice();
      }
    } finally {
      setIsExporting(false);
    }
  };

  const calculatorTitle = isBac
    ? 'حاسبة معدل البكالوريا ومحاكي التفوق (BAC 🇩🇿)'
    : is2AS
    ? 'حاسبة المعدل الفصلي والسنوي (السنة الثانية ثانوي 2AS 📐)'
    : is1AS
    ? 'حاسبة المعدل الفصلي والانتقال (السنة الأولى ثانوي 1AS 📘)'
    : 'حاسبة معدل شهادة التعليم المتوسط (BEM 🏅)';

  const averageCardLabel = isBac
    ? 'معدل البكالوريا التقديري'
    : is2AS
    ? 'المعدل الفصلي التقديري (2AS)'
    : is1AS
    ? 'معدل الفصل والانتقال (1AS)'
    : 'معدل شهادة BEM التقديري';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-stone-900 rounded-3xl p-6 border border-slate-200/80 dark:border-stone-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Calculator className="w-5 h-5 text-teal-600 dark:text-teal-400" />
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-800 dark:text-white">
              {calculatorTitle}
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-stone-400 mt-1">
            {is1AS
              ? 'المعاملات الرسمية للجذعين المشتركين (علوم وتكنولوجيا / آداب) في الأولى ثانوي.'
              : 'المعاملات الدقيقة المعتمدة وزارياً في الجزائر مع حساب المجموع التقديري وإمكانية التصدير إلى Google Sheets.'}
          </p>
        </div>

        {/* Export to Google Sheets Control */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleExportToSheets}
            disabled={isExporting}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-sm cursor-pointer disabled:opacity-50"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>{isExporting ? 'جاري التصدير...' : <>تصدير إلى <bdi>Google Sheets</bdi></>}</span>
          </button>
        </div>
      </div>

      {sheetsAuthNotice && (
        <div
          role="status"
          className="p-4 rounded-3xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/80 flex items-center justify-between gap-3 text-xs font-bold text-amber-800 dark:text-amber-200"
        >
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>{sheetsAuthNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setSheetsAuthNotice(null)}
            className="p-1 rounded-lg hover:bg-amber-200/50 dark:hover:bg-amber-900/60 transition cursor-pointer shrink-0"
            aria-label="إغلاق التنبيه"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {sheetsAuthError && (
        <div
          role="alert"
          className="p-4 rounded-3xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/80 flex items-center justify-between gap-3 text-xs font-bold text-rose-800 dark:text-rose-200"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            <span>{sheetsAuthError}</span>
          </div>
          <button
            type="button"
            onClick={() => setSheetsAuthError(null)}
            className="p-1 rounded-lg hover:bg-rose-200/50 dark:hover:bg-rose-900/60 transition cursor-pointer shrink-0"
            aria-label="إغلاق الخطأ"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {exportedSheetUrl && (
        <div className="p-4 rounded-3xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 dark:text-emerald-300">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>تم تصدير كشف الدرجات والمعدل بنجاح إلى حساب Google الخاص بك!</span>
          </div>
          <a
            href={exportedSheetUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1.5 rounded-xl bg-white dark:bg-stone-800 text-emerald-700 dark:text-emerald-300 text-xs font-bold hover:underline flex items-center gap-1 shadow-sm"
          >
            <span>فتح في <bdi>Google Sheets</bdi></span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      )}

      {/* Hero Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Main Average Card */}
        <div className="bg-gradient-to-tr from-teal-500 to-emerald-600 rounded-3xl p-6 text-white shadow-xl shadow-teal-500/20 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-teal-100">{averageCardLabel}</span>
            <Award className="w-5 h-5 text-amber-300" />
          </div>
          <div className="my-4">
            <span className="text-5xl font-black font-mono tracking-tight">{roundedAverage}</span>
            <span className="text-xl font-bold text-teal-200 mr-2">/ 20</span>
          </div>
          <div className="text-xs font-bold text-teal-50 break-words whitespace-normal">
            مجموع النقاط: {totalWeighted.toFixed(1)} من {totalCoef * 20} (مجموع المعاملات: {totalCoef})
          </div>
        </div>

        {/* Appreciation Card */}
        <div className="bg-white dark:bg-stone-900 rounded-3xl p-6 border border-slate-200/80 dark:border-stone-800 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-stone-400">التقدير والتقييم</span>
            <Sparkles className="w-5 h-5 text-amber-500" />
          </div>
          <div className="my-2">
            <span className={`inline-block px-3 py-1.5 rounded-2xl text-xs font-extrabold border ${apprec.color}`}>
              {apprec.label}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-stone-400 leading-relaxed">{apprec.advice}</p>
        </div>

        {/* Target Simulator Card */}
        <div className="bg-white dark:bg-stone-900 rounded-3xl p-6 border border-slate-200/80 dark:border-stone-800 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-stone-400">هدفي الدراسي</span>
            <Target className="w-5 h-5 text-indigo-500" />
          </div>
          <div className="my-2 flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-800 dark:text-white font-mono">
              {targetGrade.toFixed(2)}
            </span>
            <span className="text-xs text-slate-400">/ 20</span>
          </div>
          <div className="space-y-2">
            <input
              type="range"
              min="10"
              max="19.5"
              step="0.25"
              value={targetGrade}
              onChange={(e) => setTargetGrade(parseFloat(e.target.value))}
              className="w-full accent-teal-600 h-1.5 bg-slate-200 dark:bg-stone-800 rounded-lg cursor-pointer"
            />
            <div className="text-[11px] font-bold text-slate-500 flex items-center justify-between">
              <span>الفارق للهدف:</span>
              <span className={diffToTarget <= 0 ? 'text-emerald-600 font-extrabold' : 'text-amber-600 font-extrabold'}>
                {diffToTarget <= 0
                  ? `تجاوزت هدفك بـ +${Math.abs(diffToTarget).toFixed(2)} نقطه! 🎉`
                  : `ينقصك +${diffToTarget.toFixed(2)} نقطة للهدف 🎯`}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Marks Input Table */}
      <div className="bg-white dark:bg-stone-900 rounded-3xl p-6 border border-slate-200/80 dark:border-stone-800 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-stone-800 pb-3">
          <h3 className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-teal-600" />
            تعديل نقاط المواد المحصلة:
          </h3>
          <button
            onClick={() => {
              const obj: { [id: string]: number } = {};
              currentSubjects.forEach((s) => {
                obj[s.id] = s.defaultMark;
              });
              setMarks(obj);
            }}
            className="flex items-center gap-1 text-xs text-slate-400 hover:text-teal-600 transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>إعادة التعيين</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {currentSubjects.map((s) => {
            const currentMark = marks[s.id] !== undefined ? marks[s.id] : s.defaultMark;
            const pointsContribution = (currentMark * s.coef).toFixed(1);

            return (
              <div
                key={s.id}
                className="p-3.5 rounded-2xl border border-slate-200/70 dark:border-stone-800 bg-slate-50/50 dark:bg-stone-850 flex items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-slate-800 dark:text-white">{s.name}</span>
                    <span className="px-1.5 py-0.5 rounded-md bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 text-[10px] font-black">
                      معامل {s.coef}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400">
                    مساهمتها: <span className="font-bold text-slate-600 dark:text-stone-300">{pointsContribution}</span> نقطة
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <input
                    type="number"
                    min="0"
                    max="20"
                    step="0.25"
                    value={currentMark}
                    onChange={(e) => handleMarkChange(s.id, e.target.value)}
                    className="w-16 text-center font-mono font-bold text-xs p-2 rounded-xl border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-slate-800 dark:text-white outline-none focus:ring-2 focus:ring-teal-500"
                  />
                  <span className="text-xs text-slate-400">/20</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
});
