import type { ActiveTab } from '../components/Navbar';

export type NavSpaceId = 'home' | 'study' | 'path' | 'tools' | 'peers';

export interface NavSubItem {
  id: ActiveTab;
  label: string;
}

export interface NavSpaceDef {
  id: NavSpaceId;
  label: string;
  defaultTab: ActiveTab;
  tabs: NavSubItem[];
}

export const NAV_SPACES: NavSpaceDef[] = [
  {
    id: 'home',
    label: 'الرئيسية',
    defaultTab: 'ai_assistant',
    tabs: [{ id: 'ai_assistant', label: 'المرشد الذكي' }],
  },
  {
    id: 'study',
    label: 'الدراسة',
    defaultTab: 'files',
    tabs: [
      { id: 'files', label: 'الملخصات والأسئلة' },
      { id: 'teachers', label: 'دليل الأساتذة' },
    ],
  },
  {
    id: 'path',
    label: 'مساري',
    defaultTab: 'curriculum',
    tabs: [
      { id: 'curriculum', label: 'المنهاج الرسمي' },
      { id: 'trimesters', label: 'الفصول الثلاثة' },
      { id: 'revisions', label: 'المراجعة المتباعدة' },
    ],
  },
  {
    id: 'tools',
    label: 'أدواتي',
    defaultTab: 'planner',
    tabs: [
      { id: 'planner', label: 'الجدول' },
      { id: 'pomodoro', label: 'بومودورو' },
      { id: 'grades', label: 'حاسبة المعدل' },
      { id: 'achievements', label: 'الأوسمة' },
      { id: 'motivation', label: 'واحة السكينة' },
    ],
  },
  {
    id: 'peers',
    label: 'الزملاء',
    defaultTab: 'students_chat',
    tabs: [{ id: 'students_chat', label: 'الزملاء والمجموعات' }],
  },
];

export function getSpaceForTab(tab: ActiveTab): NavSpaceDef | null {
  return NAV_SPACES.find((space) => space.tabs.some((t) => t.id === tab)) || null;
}

export function getActiveSpaceId(tab: ActiveTab): NavSpaceId | null {
  return getSpaceForTab(tab)?.id || null;
}
