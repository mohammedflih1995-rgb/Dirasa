import React from 'react';
import { Bot, BookOpen, Layers, Calendar, Users } from 'lucide-react';
import type { ActiveTab } from './Navbar';

interface MobileBottomNavProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  onOpenAccount?: () => void;
  onOpenBreathing?: () => void;
  onOpenNotifSettings?: () => void;
  onOpenGuide?: () => void;
}

const MOBILE_SPACES: Array<{
  id: string;
  label: string;
  defaultTab: ActiveTab;
  matchTabs: ActiveTab[];
  icon: any;
}> = [
  {
    id: 'home',
    label: 'الرئيسية',
    defaultTab: 'ai_assistant',
    matchTabs: ['ai_assistant'],
    icon: Bot,
  },
  {
    id: 'study',
    label: 'الدراسة',
    defaultTab: 'files',
    matchTabs: ['files', 'teachers'],
    icon: BookOpen,
  },
  {
    id: 'path',
    label: 'مساري',
    defaultTab: 'curriculum',
    matchTabs: ['curriculum', 'trimesters', 'revisions'],
    icon: Layers,
  },
  {
    id: 'tools',
    label: 'أدواتي',
    defaultTab: 'planner',
    matchTabs: ['planner', 'pomodoro', 'grades', 'achievements', 'motivation'],
    icon: Calendar,
  },
  {
    id: 'peers',
    label: 'الزملاء',
    defaultTab: 'students_chat',
    matchTabs: ['students_chat'],
    icon: Users,
  },
];

export const MobileBottomNav: React.FC<MobileBottomNavProps> = React.memo(({
  activeTab,
  setActiveTab,
}) => {
  return (
    <nav
      aria-label="التنقل الرئيسي على الهاتف"
      className="fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-stone-900/95 backdrop-blur-xl border-t border-slate-200/90 dark:border-stone-800/90 pt-1.5 pb-1.5 px-2 md:hidden shadow-[0_-4px_20px_rgba(0,0,0,0.06)] select-none"
      style={{ paddingBottom: 'calc(0.4rem + env(safe-area-inset-bottom, 0px))' }}
    >
      <div className="grid grid-cols-5 items-center gap-1 max-w-md mx-auto">
        {MOBILE_SPACES.map((space) => {
          const Icon = space.icon;
          const isActive = space.matchTabs.includes(activeTab);
          return (
            <button
              key={space.id}
              type="button"
              onClick={() => setActiveTab(space.defaultTab)}
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-[48px] flex flex-col items-center justify-center py-1 px-1 rounded-xl transition-colors cursor-pointer relative ${
                isActive
                  ? 'text-teal-700 dark:text-teal-300 font-extrabold'
                  : 'text-slate-500 dark:text-stone-400 hover:text-slate-800 dark:hover:text-stone-200 font-medium'
              }`}
            >
              {isActive && (
                <span className="absolute -top-1.5 w-6 h-0.5 rounded-full bg-teal-600 dark:bg-teal-400" />
              )}
              <div
                className={`p-1 rounded-xl transition-colors ${
                  isActive ? 'bg-teal-50 dark:bg-teal-950/70' : ''
                }`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <span className="text-[10px] tracking-tight mt-0.5 leading-none text-center whitespace-nowrap">
                {space.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
});
