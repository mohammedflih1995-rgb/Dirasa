import React from 'react';
import {
  X,
  CheckCircle2,
  GraduationCap,
  Sparkles,
  BookOpen,
  Building2,
  Cog,
  Zap,
  FlaskConical,
  Layers,
  ArrowRight,
} from 'lucide-react';
import { StreamType, AcademicYearType, TechEngineeringBranch } from '../types';
import {
  ACADEMIC_YEARS_LIST,
  TECH_MATH_BRANCHES,
  getStreamsForAcademicYear,
  getStreamInfoForYear,
} from '../data/streamsData';
import { soundEngine } from '../utils/audio';

interface StreamSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentStream: StreamType;
  onSelectStream: (stream: StreamType) => void;
  currentAcademicYear: AcademicYearType;
  onSelectAcademicYear: (year: AcademicYearType) => void;
  techBranch?: TechEngineeringBranch;
  onSelectTechBranch?: (branch: TechEngineeringBranch) => void;
}

export const StreamSelectionModal: React.FC<StreamSelectionModalProps> = ({
  isOpen,
  onClose,
  currentStream,
  onSelectStream,
  currentAcademicYear,
  onSelectAcademicYear,
  techBranch = 'methods',
  onSelectTechBranch,
}) => {
  if (!isOpen) return null;

  const availableStreams = getStreamsForAcademicYear(currentAcademicYear);
  const is1AS = currentAcademicYear === '1as';
  const isBEM = currentAcademicYear === '4am_bem';
  const currentYearInfo = ACADEMIC_YEARS_LIST.find((y) => y.id === currentAcademicYear) || ACADEMIC_YEARS_LIST[0];
  const currentStreamInfo = getStreamInfoForYear(currentStream, currentAcademicYear);
  const currentBranchInfo = TECH_MATH_BRANCHES[techBranch] || TECH_MATH_BRANCHES['methods'];

  const handleSelectYear = (yearId: AcademicYearType) => {
    onSelectAcademicYear(yearId);
    soundEngine.playFocusStart();
  };

  const handleSelectStreamItem = (streamId: StreamType) => {
    onSelectStream(streamId);
    soundEngine.playSuccessPing();
  };

  const handleSelectBranch = (branchKey: TechEngineeringBranch) => {
    if (onSelectTechBranch) {
      onSelectTechBranch(branchKey);
      soundEngine.playSuccessPing();
    }
  };

  const renderBiDiTitle = (text: string) => {
    const match = text.match(/^(.*?)\s*\(([^)]+)\)(.*)$/);
    if (!match) return text;
    return (
      <>
        {match[1]} (<bdi>{match[2]}</bdi>){match[3]}
      </>
    );
  };

  return (
    <div className="fixed inset-0 z-[999999] flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in overflow-y-auto">
      <div className="relative w-full max-w-2xl rounded-3xl bg-white dark:bg-stone-900 border border-slate-200 dark:border-stone-800 shadow-2xl p-5 sm:p-6 space-y-5 my-auto max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-stone-800">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-teal-500/10 border border-teal-500/20 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base sm:text-lg text-slate-900 dark:text-white">
                تحديد المستوى والشعبة الدراسية
              </h3>
              <p className="text-xs text-slate-500 dark:text-stone-400 mt-0.5">
                تحكّم موحد وفوري في الدروس، المنهاج، الفصول الثلاثة، حاسبة المعدل، والمرشد الذكي.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-stone-200 hover:bg-slate-100 dark:hover:bg-stone-800 transition cursor-pointer"
            title="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 1. Academic Year Selector */}
        <div className="space-y-2">
          <label className="block text-xs font-bold text-slate-700 dark:text-stone-300">
            1. اختر السنة والمرحلة الدراسية:
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {ACADEMIC_YEARS_LIST.map((year) => {
              const isSelected = year.id === currentAcademicYear;
              return (
                <button
                  key={year.id}
                  onClick={() => handleSelectYear(year.id)}
                  className={`p-3 rounded-2xl border text-right transition cursor-pointer flex flex-col justify-between gap-1.5 ${
                    isSelected
                      ? 'bg-indigo-50 dark:bg-indigo-950/70 border-indigo-500 ring-2 ring-indigo-400 text-indigo-950 dark:text-indigo-200 font-extrabold shadow-sm'
                      : 'bg-slate-50/70 dark:bg-stone-800/60 border-slate-200 dark:border-stone-800 text-slate-700 dark:text-stone-300 hover:bg-slate-100 dark:hover:bg-stone-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-black">
                      {year.id === '3as_bac' ? (
                        <>3 ثانوي (<bdi>BAC</bdi>)</>
                      ) : year.id === '2as' ? (
                        <>2 ثانوي (<bdi>2AS</bdi>)</>
                      ) : year.id === '1as' ? (
                        <>1 ثانوي (<bdi>1AS</bdi>)</>
                      ) : (
                        <>4 متوسط (<bdi>BEM</bdi>)</>
                      )}
                    </span>
                    {isSelected && <CheckCircle2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />}
                  </div>
                  <span className="text-[10px] text-slate-500 dark:text-stone-400 leading-tight">
                    {year.id === '3as_bac'
                      ? 'بكالوريا 2027 الرسمية'
                      : year.id === '2as'
                      ? 'سنة تثبيت التخصص'
                      : year.id === '1as'
                      ? 'الجذع المشترك والتوجيه'
                      : 'شهادة التعليم المتوسط'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Streams Selector */}
        <div className="space-y-2">
          <div className="flex items-center justify-between flex-wrap gap-1">
            <label className="block text-xs font-bold text-slate-700 dark:text-stone-300">
              {is1AS
                ? '2. اختر الجذع المشترك (الأولى ثانوي - شعبتان فقط):'
                : isBEM
                ? '2. المسار الدراسي المعتمد لشهادة التعليم المتوسط:'
                : '2. اختر الشعبة الدراسية:'}
            </label>
            {is1AS && (
              <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400">
                في <bdi>1AS</bdi> يوجد جذعان مشتركان فقط 🇩🇿
              </span>
            )}
          </div>

          <div
            className={`grid gap-2.5 ${
              isBEM
                ? 'grid-cols-1'
                : is1AS
                ? 'grid-cols-1 sm:grid-cols-2'
                : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
            }`}
          >
            {availableStreams.map((st) => {
              const isSelected = isBEM ? true : st.id === currentStream;
              return (
                <button
                  key={st.id}
                  onClick={() => handleSelectStreamItem(st.id)}
                  className={`p-3 rounded-2xl border text-right transition cursor-pointer flex flex-col justify-between gap-1.5 ${
                    isSelected
                      ? 'bg-teal-50 dark:bg-teal-950/70 border-teal-500 ring-2 ring-teal-400 font-extrabold shadow-sm'
                      : 'bg-white dark:bg-stone-800/80 border-slate-200 dark:border-stone-800 hover:border-slate-300 dark:hover:border-stone-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-black ${st.color}`}>
                      {renderBiDiTitle(st.name)}
                    </span>
                    {isSelected && <CheckCircle2 className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />}
                  </div>
                  <span className="text-[10px] text-slate-500 dark:text-stone-400 break-words whitespace-normal">
                    {st.badge}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Tech Branch Selector (if tech_math selected and NOT 1as or BEM) */}
        {currentStream === 'tech_math' && !is1AS && !isBEM && (
          <div className="space-y-2 p-3.5 rounded-2xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 animate-fade-in">
            <label className="block text-xs font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
              <Cog className="w-4 h-4 text-amber-600" />
              <span>3. اختر تخصصك في شعبة تقني رياضي (الهندسة):</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {(Object.keys(TECH_MATH_BRANCHES) as TechEngineeringBranch[]).map((bKey) => {
                const bInfo = TECH_MATH_BRANCHES[bKey];
                const isSelected = techBranch === bKey;
                return (
                  <button
                    key={bKey}
                    onClick={() => handleSelectBranch(bKey)}
                    className={`p-2.5 rounded-xl border text-right transition cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? 'bg-white dark:bg-stone-900 border-amber-500 ring-2 ring-amber-400 shadow-sm'
                        : 'bg-white/60 dark:bg-stone-900/60 border-amber-200/70 dark:border-amber-900/40 hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-bold ${bInfo.color}`}>
                        {renderBiDiTitle(bInfo.name)}
                      </span>
                      {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-amber-600 shrink-0" />}
                    </div>
                    <span className="text-[10px] text-slate-500 dark:text-stone-400 break-words whitespace-normal mt-0.5">
                      {bInfo.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Active Summary & Action Button */}
        <div className="pt-2 space-y-2.5">
          <div className="px-3.5 py-2 rounded-2xl bg-slate-50 dark:bg-stone-800/70 border border-slate-200/80 dark:border-stone-700/70 text-[11px] font-bold text-slate-600 dark:text-stone-300 flex items-center justify-between gap-2 flex-wrap">
            <span>الاختيار النشط في كامل المنصة:</span>
            <span className="font-black text-teal-700 dark:text-teal-300">
              {currentYearInfo.shortName} • {isBEM ? 'التعليم المتوسط' : currentStreamInfo.shortName}
              {currentStream === 'tech_math' && !is1AS && !isBEM ? ` • ${currentBranchInfo.shortName}` : ''}
            </span>
          </div>
          <button
            onClick={onClose}
            className="w-full py-3 px-6 rounded-2xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-teal-500/25 transition cursor-pointer"
          >
            <span>تأكيد ومتابعة الدراسة 🎯</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
