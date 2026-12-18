import {useEffect, useState} from 'react';
import {ArrowRight} from 'lucide-react';
import {
  BACKGROUND_THEMES,
  DEFAULT_VIEWER_SETTINGS,
  HERO_STUDY_IMAGE,
  type ViewerSettings,
} from './types/kakar';
import {TopBar} from './components/TopBar';
import {ResilientImage} from './components/ResilientImage';
import {AiAssistantManager} from './components/AiAssistantManager';
import {TranslatorHub} from './components/TranslatorHub';
import {MathSolverStudio} from './components/MathSolverStudio';
import {ShortsVideoMaker} from './components/ShortsVideoMaker';
import {ViewerSettingsPanel} from './components/ViewerSettingsPanel';

const SETTINGS_STORAGE_KEY = 'kakar_master_viewer_settings_v1';

const STUDY_PILLARS = [
  {
    value: '4 Languages',
    label: 'Pashto · English · Arabic · Urdu',
    context: 'Instant RTL & LTR translation with voice playback',
  },
  {
    value: '5 AI Engines',
    label: 'Gemini · ChatGPT · Claude · Meta · Grok',
    context: 'Unified student mentor with live web citations',
  },
  {
    value: 'Global Math',
    label: 'OpenAI & Gemini Step-by-Step',
    context: 'Derivations plus live interactive function graphing',
  },
  {
    value: 'Free Shorts',
    label: '9:16 AI Flow Video Studio',
    context: 'Create and download study shorts at zero cost',
  },
];

export default function App() {
  const [settings, setSettings] = useState<ViewerSettings>(() => {
    try {
      const saved = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (saved) {
        return {...DEFAULT_VIEWER_SETTINGS, ...JSON.parse(saved)};
      }
    } catch {
      // Ignore storage read errors
    }
    return DEFAULT_VIEWER_SETTINGS;
  });

  const activeTheme =
    BACKGROUND_THEMES.find((t) => t.id === settings.backgroundTheme) ||
    BACKGROUND_THEMES[0];

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage write errors
    }
  }, [settings]);

  useEffect(() => {
    const root = document.documentElement;
    if (activeTheme.isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [activeTheme.isDark]);

  const textScaleClass =
    settings.textScale === 'sm'
      ? 'text-[15px]'
      : settings.textScale === 'lg'
        ? 'text-[17px]'
        : 'text-base';

  return (
    <div
      id="top"
      className={`min-h-screen transition-colors duration-200 ${activeTheme.pageBg} text-slate-900 dark:text-slate-100 ${textScaleClass}`}
    >
      <TopBar />

      <main>
        {/* Hero Split */}
        <section className="py-12 sm:py-16 lg:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-between py-2 space-y-8">
                <div className="space-y-6">
                  <p className="text-sm font-medium text-blue-700 dark:text-blue-400">
                    Dedicated to Educated Students Worldwide · With Best Wishes
                  </p>
                  <h1
                    className="font-display font-bold tracking-tight text-slate-900 dark:text-slate-50 leading-[1.06]"
                    style={{
                      fontSize: 'clamp(2.25rem, 4vw, 3.75rem)',
                      textWrap: 'balance',
                    }}
                  >
                    Learn deeply, speak kindly, and master every subject in four languages.
                  </h1>
                  <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                    kakar Master brings together Pashto, English, Arabic, and Urdu translation,
                    trusted internet research across leading AI mentors, global step-by-step math
                    solving, and a free Shorts video studio for every student.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-5 pt-2">
                  <a
                    href="#assistant"
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2"
                  >
                    Open AI Mentor
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </a>
                  <a
                    href="#translator"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors duration-150 whitespace-nowrap shrink-0"
                  >
                    4-Language Translator
                  </a>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="h-full min-h-[280px] sm:min-h-[360px] lg:min-h-[440px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900">
                  <ResilientImage
                    src={HERO_STUDY_IMAGE.src}
                    alt={HERO_STUDY_IMAGE.alt}
                    fallbackTitle="kakar Master Study Hub"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>

            {/* Full-width 4-column Strip below Hero Split */}
            <div className="mt-12 lg:mt-16 pt-8 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 lg:grid-cols-4 gap-8">
              {STUDY_PILLARS.map((pillar) => (
                <div key={pillar.value} className="space-y-1">
                  <p className="font-mono text-2xl sm:text-3xl font-medium text-slate-900 dark:text-slate-50 tracking-tight">
                    {pillar.value}
                  </p>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {pillar.label}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {pillar.context}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* AI Assistant Manager + Live Internet Data + Love & Sweet Coach */}
        <AiAssistantManager settings={settings} />

        {/* 4-Way Pashto / English / Arabic / Urdu Translator */}
        <TranslatorHub settings={settings} />

        {/* Free Shorts Video Maker (Google Flow style) */}
        <ShortsVideoMaker settings={settings} />

        {/* Global Math Solver (OpenAI Math & Gemini) */}
        <MathSolverStudio settings={settings} />

        {/* Simple Settings for All Viewers */}
        <ViewerSettingsPanel settings={settings} onChange={setSettings} />
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-1">
            <a
              href="#top"
              className="font-display text-base font-bold text-slate-900 dark:text-slate-50 whitespace-nowrap"
            >
              kakar Master
            </a>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Built for educated students worldwide with best wishes · ©{' '}
              {new Date().getFullYear()}
            </p>
          </div>

          <nav
            aria-label="Footer"
            className="flex flex-wrap items-center gap-6 text-xs font-medium text-slate-600 dark:text-slate-300"
          >
            <a href="#assistant" className="hover:text-slate-900 dark:hover:text-white">
              AI Mentor
            </a>
            <a href="#translator" className="hover:text-slate-900 dark:hover:text-white">
              Translator
            </a>
            <a href="#math" className="hover:text-slate-900 dark:hover:text-white">
              Math Solver
            </a>
            <a href="#shorts" className="hover:text-slate-900 dark:hover:text-white">
              Shorts Studio
            </a>
            <a href="#settings" className="hover:text-slate-900 dark:hover:text-white">
              Settings
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
