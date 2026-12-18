import {RotateCcw, Sliders} from 'lucide-react';
import {
  BACKGROUND_THEMES,
  DEFAULT_VIEWER_SETTINGS,
  type SupportedLang,
  type ViewerSettings,
  type WritingLevel,
} from '../types/kakar';

interface ViewerSettingsPanelProps {
  settings: ViewerSettings;
  onChange: (next: ViewerSettings) => void;
}

const WRITING_LEVELS: Array<{id: WritingLevel; label: string; desc: string}> = [
  {
    id: 'simple',
    label: 'Simple & Sweet',
    desc: 'Warm, gentle everyday words easy for school students and beginners',
  },
  {
    id: 'standard',
    label: 'High School & College',
    desc: 'Balanced academic clarity with clear examples and structure',
  },
  {
    id: 'academic',
    label: 'University & Research',
    desc: 'Deep formal vocabulary, proofs, and scholarly citations',
  },
];

export function ViewerSettingsPanel({
  settings,
  onChange,
}: ViewerSettingsPanelProps) {
  return (
    <section
      id="settings"
      className="py-16 sm:py-24 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <p className="text-sm font-medium text-blue-700 dark:text-blue-400">
              Simple Settings for All Viewers
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-50 text-balance">
              Customize background, writing level, and study comfort
            </h2>
            <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Every viewer can personalize the page background, AI writing complexity, reading
              text scale, and warm speaking voice. Changes save automatically on your device.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onChange(DEFAULT_VIEWER_SETTINGS)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors self-start sm:self-auto whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            Reset All Settings
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Edit Background */}
          <div className="lg:col-span-6 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-blue-700 dark:text-blue-400" aria-hidden="true" />
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-50">
                01. Edit Background Atmosphere
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {BACKGROUND_THEMES.map((theme) => {
                const active = settings.backgroundTheme === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => onChange({...settings, backgroundTheme: theme.id})}
                    className={`text-left p-4 rounded-xl border transition-colors ${
                      active
                        ? 'border-blue-700 bg-blue-50/70 dark:bg-blue-950/40 dark:border-blue-500'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {theme.name}
                      </span>
                      <span
                        className="w-5 h-5 rounded-full border border-slate-300 dark:border-slate-600 shrink-0"
                        style={{backgroundColor: theme.swatch}}
                        aria-hidden="true"
                      />
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                      {theme.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Write Level & Reader Preferences */}
          <div className="lg:col-span-6 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6">
            <div className="space-y-3">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-50">
                02. Write & Explanation Level
              </h3>
              <div className="space-y-2.5">
                {WRITING_LEVELS.map((lvl) => {
                  const active = settings.writingLevel === lvl.id;
                  return (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() => onChange({...settings, writingLevel: lvl.id})}
                      className={`w-full text-left p-3.5 rounded-xl border transition-colors ${
                        active
                          ? 'border-blue-700 bg-blue-50/70 dark:bg-blue-950/40 dark:border-blue-500'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {lvl.label}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                        {lvl.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="settings-lang"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Preferred Study Language
                </label>
                <select
                  id="settings-lang"
                  value={settings.preferredLang}
                  onChange={(e) =>
                    onChange({
                      ...settings,
                      preferredLang: e.target.value as SupportedLang,
                    })
                  }
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                >
                  <option value="English">English</option>
                  <option value="Pashto">Pashto (پښتو)</option>
                  <option value="Arabic">Arabic (العربية)</option>
                  <option value="Urdu">Urdu (اردو)</option>
                </select>
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Reading Text Size
                </span>
                <div className="grid grid-cols-3 gap-1 p-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
                  {(
                    [
                      {id: 'sm', label: 'Compact'},
                      {id: 'md', label: 'Standard'},
                      {id: 'lg', label: 'Large'},
                    ] as const
                  ).map((sz) => (
                    <button
                      key={sz.id}
                      type="button"
                      onClick={() => onChange({...settings, textScale: sz.id})}
                      className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
                        settings.textScale === sz.id
                          ? 'bg-blue-700 text-white'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {sz.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
              <label className="flex items-center justify-between gap-4 cursor-pointer">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Love & Sweet Speaking & Writing Mode
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Encouraging, warm, respectful wording and study wishes in every AI response
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.loveAndSweetTone}
                  onChange={(e) =>
                    onChange({...settings, loveAndSweetTone: e.target.checked})
                  }
                  className="h-5 w-5 rounded border-slate-300 text-blue-700 focus:ring-blue-700 shrink-0"
                />
              </label>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
