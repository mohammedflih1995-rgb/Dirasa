import React, { useState, useEffect } from 'react';
import { CloudRain, Radio, Flame, Volume2, VolumeX, Play, Square, Sparkles } from 'lucide-react';
import { soundEngine } from '../utils/audio';

export const AmbientPlayer: React.FC = () => {
  const [activeSound, setActiveSound] = useState<string | null>(() => soundEngine.getCurrentTrack());
  const [volume, setVolume] = useState<number>(() => soundEngine.getVolume());
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isOpen, setIsOpen] = useState<boolean>(false);

  useEffect(() => {
    setActiveSound(soundEngine.getCurrentTrack());
  }, [isOpen]);

  const sounds = [
    {
      id: 'rain',
      name: 'مطر هادئ',
      desc: 'لإزالة التشتت والاسترخاء',
      icon: CloudRain,
      playFn: () => soundEngine.playRain(),
      color: 'text-sky-600 dark:text-sky-400',
      bgColor: 'bg-sky-50 dark:bg-sky-950/40 border-sky-200 dark:border-sky-800',
    },
    {
      id: 'alpha',
      name: 'موجات ألفا 10Hz',
      desc: 'لتحفيز التركيز والاستيعاب السريع',
      icon: Radio,
      playFn: () => soundEngine.playAlphaWaves(),
      color: 'text-indigo-600 dark:text-indigo-400',
      bgColor: 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-800',
    },
    {
      id: 'fireplace',
      name: 'مدفأة وقهوة',
      desc: 'أجواء دافئة ومريحة للأعصاب',
      icon: Flame,
      playFn: () => soundEngine.playFireplace(),
      color: 'text-amber-600 dark:text-amber-400',
      bgColor: 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800',
    },
    {
      id: 'whitenoise',
      name: 'عزل صوتي (Noise)',
      desc: 'حجب أي ضجيج محيط بالكامل',
      icon: Sparkles,
      playFn: () => soundEngine.playWhiteNoise(),
      color: 'text-teal-600 dark:text-teal-400',
      bgColor: 'bg-teal-50 dark:bg-teal-950/40 border-teal-200 dark:border-teal-800',
    },
  ];

  const handleToggleSound = (id: string, playFn: () => void) => {
    if (activeSound === id) {
      soundEngine.stop();
      setActiveSound(null);
    } else {
      if (isMuted || volume === 0) {
        const nextVol = volume > 0 ? volume : 0.6;
        setIsMuted(false);
        setVolume(nextVol);
        soundEngine.setVolume(nextVol);
      } else {
        soundEngine.setVolume(volume);
      }
      playFn();
      setActiveSound(soundEngine.getCurrentTrack() || id);
    }
  };

  const handleStopAll = () => {
    soundEngine.stop();
    setActiveSound(null);
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    if (!isMuted) {
      soundEngine.setVolume(val);
    }
  };

  const toggleMute = () => {
    if (isMuted) {
      setIsMuted(false);
      soundEngine.setVolume(volume);
    } else {
      setIsMuted(true);
      soundEngine.setVolume(0);
    }
  };

  return (
    <div className="relative">
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center justify-center gap-2 px-4 py-2 rounded-xl border transition-all text-xs font-bold cursor-pointer shrink-0 ${
          activeSound
            ? 'bg-teal-600 text-white border-teal-700 shadow-sm shadow-teal-500/20'
            : 'bg-slate-50 dark:bg-stone-800 hover:bg-slate-100 dark:hover:bg-stone-700 text-slate-700 dark:text-stone-200 border-slate-200 dark:border-stone-700'
        }`}
        title="أصوات محيطية مهدئة للدراسة"
        aria-label="أصوات السكينة والتركيز"
      >
        {activeSound ? (
          <>
            <div className="flex items-center gap-0.5 h-3">
              <span className="w-1 bg-white rounded-full wave-bar-1" />
              <span className="w-1 bg-white rounded-full wave-bar-2" />
              <span className="w-1 bg-white rounded-full wave-bar-3" />
            </div>
            <span className="whitespace-nowrap">صوت هادئ شغال</span>
          </>
        ) : (
          <>
            <CloudRain className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
            <span className="whitespace-nowrap">أصوات السكينة</span>
          </>
        )}
      </button>

      {/* Click-outside backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30"
          onClick={() => setIsOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Dropdown Panel */}
      {isOpen && (
        <div className="fixed sm:absolute left-3 right-3 sm:left-0 sm:right-auto top-20 sm:top-full sm:mt-2 w-auto sm:w-88 max-w-[calc(100vw-1.5rem)] p-4 rounded-3xl bg-white dark:bg-stone-900 border border-slate-200/80 dark:border-stone-800 shadow-2xl z-40 animate-fade-in backdrop-blur-xl">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100 dark:border-stone-800">
            <div>
              <h4 className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-teal-500" />
                أصوات التركيز والراحة النفسية
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-stone-400">
                أصوات علمية مهدئة للأعصاب وعازلة للضوضاء
              </p>
            </div>
            {activeSound && (
              <button
                onClick={handleStopAll}
                className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-medium flex items-center gap-1 transition"
                title="إيقاف الصوت"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>إيقاف</span>
              </button>
            )}
          </div>

          {/* Sound Choices Grid */}
          <div className="grid grid-cols-2 gap-2 mb-4">
            {sounds.map((sound) => {
              const Icon = sound.icon;
              const isCurrent = activeSound === sound.id;
              return (
                <button
                  key={sound.id}
                  onClick={() => handleToggleSound(sound.id, sound.playFn)}
                  className={`p-3 rounded-2xl border text-right transition-all flex flex-col justify-between ${
                    isCurrent
                      ? 'border-teal-500 bg-teal-500/10 ring-2 ring-teal-500/20'
                      : 'border-slate-100 dark:border-stone-800 hover:border-slate-300 dark:hover:border-stone-700 bg-slate-50/50 dark:bg-stone-800/40'
                  }`}
                >
                  <div className="flex items-center justify-between w-full mb-2">
                    <Icon className={`w-5 h-5 ${sound.color}`} />
                    <span
                      className={`w-2 h-2 rounded-full ${
                        isCurrent ? 'bg-teal-500 animate-ping' : 'bg-slate-300 dark:bg-stone-600'
                      }`}
                    />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-800 dark:text-stone-200">
                      {sound.id === 'whitenoise' ? (
                        <>عزل صوتي (<bdi>Noise</bdi>)</>
                      ) : sound.id === 'alpha' ? (
                        <>موجات ألفا <bdi>10Hz</bdi></>
                      ) : (
                        sound.name
                      )}
                    </div>
                    <div className="text-[10px] text-slate-400 dark:text-stone-500 break-words whitespace-normal">
                      {sound.desc}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Volume Control */}
          <div className="flex items-center gap-3 pt-2 border-t border-slate-100 dark:border-stone-800">
            <button
              onClick={toggleMute}
              className="text-slate-500 hover:text-slate-800 dark:hover:text-stone-200 transition"
              aria-label={isMuted ? 'إلغاء الكتم' : 'كتم الصوت'}
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-4 h-4 text-rose-500" />
              ) : (
                <Volume2 className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              )}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={isMuted ? 0 : volume}
              onChange={handleVolumeChange}
              className="w-full h-1.5 bg-slate-200 dark:bg-stone-700 rounded-lg appearance-none cursor-pointer accent-teal-500"
            />
            <span className="text-[11px] font-mono text-slate-500 dark:text-stone-400 w-8 text-left">
              {Math.round((isMuted ? 0 : volume) * 100)}%
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
