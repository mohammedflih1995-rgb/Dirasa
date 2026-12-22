import fs from 'fs';
import path from 'path';

const header = `import { StreamCurriculum, StreamType, TechEngineeringBranch, CurriculumSubject, AcademicYearType } from '../types';
import {
  TECH_CIVIL_2AS_SUBJECT,
  TECH_MECHANICAL_2AS_SUBJECT,
  TECH_ELECTRICAL_2AS_SUBJECT,
  TECH_METHODS_2AS_SUBJECT,
  TECH_MATH_COMMON_SUBJECTS_2AS,
  SECONDARY_1AS_SCI_TECH_SUBJECTS,
  SECONDARY_1AS_LITERATURE_SUBJECTS,
} from './curriculumDataByYear';

// =========================================================================
// OFFICIAL ALGERIAN BACCALAUREATE SYLLABUS - ALL STREAMS & SUBJECTS
// المنهاج الرسمي الكامل المعتمد لوزارة التربية الوطنية لبكالوريا الجزائر
// =========================================================================
`;

const part1 = fs.readFileSync(path.join(process.cwd(), 'scripts', 'curriculum_part1.txt'), 'utf8')
  .replace(/import[\s\S]*?\/\/ =========================================================================\n/, '')
  .replace(/\/\/ Export main object and selector[\s\S]*$/, '');

const part2 = fs.readFileSync(path.join(process.cwd(), 'scripts', 'curriculum_part2.txt'), 'utf8');
const part3 = fs.readFileSync(path.join(process.cwd(), 'scripts', 'curriculum_part3.txt'), 'utf8');
const part4 = fs.readFileSync(path.join(process.cwd(), 'scripts', 'curriculum_part4.txt'), 'utf8');

const finalCode = header + '\n' + part1 + '\n' + part2 + '\n' + part3 + '\n' + part4;

fs.writeFileSync(path.join(process.cwd(), 'src', 'data', 'curriculumData.ts'), finalCode, 'utf8');
console.log('src/data/curriculumData.ts assembled successfully! Total length:', finalCode.length);
