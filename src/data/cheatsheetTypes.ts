export type CheatsheetSummaryType = 'all_in_one' | 'unit_ideas' | 'laws_definitions' | 'methodology';

export interface Cheatsheet {
  id: string;
  title: string;
  subject: string;
  unit?: string;
  category: string;
  summaryType?: CheatsheetSummaryType;
  content: string;
  tags: string[];
  eddirasaUrl?: string;
  stream?: string[];
  academicYears?: string[];
}
