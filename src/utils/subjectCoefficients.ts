import type { AcademicYearType, StreamType } from '../types';

/**
 * Returns the official Algerian Ministry of Education subject coefficient
 * for the given subject name, academic year, and stream.
 * Matches the coefficients used in GradeCalculator.tsx.
 */
export function getSubjectCoefficient(
  subjectName: string,
  year: AcademicYearType,
  stream: StreamType
): number {
  const s = (subjectName || '').toLowerCase();

  const isMath = s.includes('رياضيات');
  const isPhysics = s.includes('فيزيائي') || s.includes('فيزياء');
  const isSciences = s.includes('طبيعة') || (s.includes('علوم') && !s.includes('إسلامي') && !s.includes('فيزيائي'));
  const isTech = s.includes('تكنولوجيا') || s.includes('هندسة');
  const isArabic = s.includes('عربية') || s.includes('أدب');
  const isPhilo = s.includes('فلسفة');
  const isHisGeo = s.includes('تاريخ') || s.includes('جغرافيا');
  const isIslamic = s.includes('إسلامي') || s.includes('شريعة');
  const isFrench = s.includes('فرنسية');
  const isEnglish = s.includes('إنجليزية');
  const isAccounting = s.includes('محاسب') || s.includes('تسيير مالي') || s.includes('تسيير');
  const isLaw = s.includes('قانون') && !s.includes('اقتصاد');
  const isEcon = s.includes('اقتصاد') || s.includes('مناجمنت');
  const isCivic = s.includes('مدنية');

  // 4AM BEM
  if (year === '4am_bem' || stream === 'middle_school') {
    if (isArabic) return 5;
    if (isMath) return 4;
    if (isHisGeo || isFrench) return 3;
    if (isPhysics || isSciences || isIslamic || isEnglish) return 2;
    if (isCivic) return 1;
    return 1;
  }

  // 1AS
  if (year === '1as') {
    if (stream === 'literature' || stream === 'languages') {
      if (isArabic) return 5;
      if (isHisGeo || isFrench || isEnglish) return 3;
      return 2;
    }
    if (isMath) return 5;
    if (isPhysics || isSciences) return 4;
    if (isArabic) return 3;
    return 2;
  }

  // 2AS
  if (year === '2as') {
    if (stream === 'tech_math') {
      if (isTech || isMath) return 6;
      if (isPhysics) return 5;
      if (isArabic) return 3;
      return 2;
    }
    if (stream === 'math') {
      if (isMath) return 7;
      if (isPhysics) return 6;
      if (isArabic) return 3;
      return 2;
    }
    if (stream === 'management') {
      if (isAccounting) return 5;
      if (isEcon) return 4;
      if (isMath || isHisGeo || isArabic) return 3;
      return 2;
    }
    if (stream === 'literature') {
      if (isArabic || isPhilo) return 5;
      if (isHisGeo) return 4;
      if (isFrench || isEnglish) return 3;
      return 2;
    }
    if (stream === 'languages') {
      if (isArabic || isFrench || isEnglish) return 4;
      return 2;
    }
    // 2AS scientific
    if (isSciences) return 6;
    if (isMath || isPhysics) return 5;
    if (isArabic) return 3;
    return 2;
  }

  // 3AS BAC
  if (stream === 'tech_math') {
    if (isTech) return 7;
    if (isMath || isPhysics) return 6;
    if (isArabic) return 3;
    return 2;
  }
  if (stream === 'math') {
    if (isMath) return 7;
    if (isPhysics) return 6;
    if (isArabic) return 3;
    return 2;
  }
  if (stream === 'management') {
    if (isAccounting) return 6;
    if (isMath || isEcon) return 5;
    if (isHisGeo) return 4;
    if (isArabic) return 3;
    if (isLaw) return 2;
    return 2;
  }
  if (stream === 'literature') {
    if (isPhilo || isArabic) return 6;
    if (isHisGeo) return 4;
    if (isFrench || isEnglish) return 3;
    return 2;
  }
  if (stream === 'languages') {
    if (isArabic || isFrench || isEnglish) return 5;
    return 2;
  }
  // 3AS scientific (default)
  if (isSciences) return 6;
  if (isMath || isPhysics) return 5;
  if (isArabic) return 3;
  return 2;
}

export interface PriorityAssessment {
  coefficient: number;
  errorRate: number;
  priorityScore: number; // 0..700
  level: 'high' | 'medium' | 'low';
  label: string;
  badgeClass: string;
}

export function computeRevisionPriority(
  subjectName: string,
  accuracy: number,
  year: AcademicYearType,
  stream: StreamType
): PriorityAssessment {
  const coefficient = getSubjectCoefficient(subjectName, year, stream);
  const errorRate = Math.max(0, 100 - accuracy);
  const priorityScore = Math.round(coefficient * errorRate);

  if (priorityScore >= 200 || (errorRate >= 50 && coefficient >= 4)) {
    return {
      coefficient,
      errorRate,
      priorityScore,
      level: 'high',
      label: 'أولوية قصوى',
      badgeClass: 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300',
    };
  }
  if (priorityScore >= 90 || errorRate >= 30) {
    return {
      coefficient,
      errorRate,
      priorityScore,
      level: 'medium',
      label: 'أولوية متوسطة',
      badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
    };
  }
  return {
    coefficient,
    errorRate,
    priorityScore,
    level: 'low',
    label: 'تحكم جيد',
    badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
  };
}
