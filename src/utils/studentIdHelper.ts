import { AcademicYearType } from '../types';

const RANDOM_ID_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/**
 * Generates a cryptographically random alphanumeric suffix (minimum 8 chars)
 * for collision-resistant student IDs and handles.
 */
export function generateRandomSuffix(length: number = 8): string {
  const safeLen = Math.max(8, length);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(safeLen);
    crypto.getRandomValues(bytes);
    let out = '';
    for (let i = 0; i < safeLen; i++) {
      out += RANDOM_ID_ALPHABET[bytes[i] % RANDOM_ID_ALPHABET.length];
    }
    return out;
  }

  let out = '';
  for (let i = 0; i < safeLen; i++) {
    out += RANDOM_ID_ALPHABET[Math.floor(Math.random() * RANDOM_ID_ALPHABET.length)];
  }
  return out;
}

/**
 * Returns the official ID prefix corresponding to each academic year.
 * For Algerian high school:
 * - 3AS (Baccalaureate): BAC-2027
 * - 2AS (Second year secondary): 2AS-2027
 * - 1AS (First year secondary): 1AS-2027
 * - 4AM (Middle school certificate): BEM-2027
 */
export function getStudentIdPrefix(year: AcademicYearType): string {
  if (year === '1as') return '1AS-2027';
  if (year === '2as') return '2AS-2027';
  if (year === '4am_bem') return 'BEM-2027';
  return 'BAC-2027';
}

/**
 * Generates a brand-new student ID with at least 8 random alphanumeric characters after the prefix.
 */
export function generateFreshStudentId(year: AcademicYearType): string {
  return `${getStudentIdPrefix(year)}-${generateRandomSuffix(8)}`;
}

/**
 * Checks if a given student ID matches the target academic year prefix.
 */
export function isStudentIdMatchingYear(
  studentId: string | undefined | null,
  year: AcademicYearType
): boolean {
  if (!studentId) return false;
  const targetPrefix = getStudentIdPrefix(year);
  return studentId.trim().toUpperCase().startsWith(targetPrefix);
}

/**
 * Normalizes any student ID to strictly match the selected academic year while preserving
 * the student's unique suffix if it is at least 8 alphanumeric characters long.
 * Older 4-digit suffixes or malformed IDs are upgraded to an 8-character random suffix.
 */
export function normalizeStudentId(
  existingId: string | undefined | null,
  targetYear: AcademicYearType
): string {
  const targetPrefix = getStudentIdPrefix(targetYear);

  if (!existingId || typeof existingId !== 'string') {
    return `${targetPrefix}-${generateRandomSuffix(8)}`;
  }

  const cleaned = existingId.trim().toUpperCase();
  const parts = cleaned.split('-');
  const lastPart = (parts[parts.length - 1] || '').replace(/[^A-Z0-9]/g, '');

  const suffix = lastPart.length >= 8 ? lastPart : generateRandomSuffix(8);
  return `${targetPrefix}-${suffix}`;
}

/**
 * Detects the year label description from a student ID
 */
export function getYearLabelFromStudentId(studentId: string | undefined | null): string {
  if (!studentId) return 'سنة غير محددة';
  const upper = studentId.toUpperCase();
  if (upper.startsWith('BAC-2027')) return 'بكالوريا 2027 (BAC)';
  if (upper.startsWith('2AS-2027')) return 'السنة الثانية ثانوي (2AS)';
  if (upper.startsWith('1AS-2027')) return 'السنة الأولى ثانوي (1AS)';
  if (upper.startsWith('BEM-2027')) return 'شهادة التعليم المتوسط (BEM)';
  if (upper.startsWith('BAC-2025') || upper.startsWith('BAC-2026')) return 'بكالوريا سابقة';
  return 'معرف مخصص';
}
