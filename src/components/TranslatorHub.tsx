import {useState} from 'react';
import {AlertCircle, Check, Copy, Languages, Loader2, Volume2} from 'lucide-react';
import {
  LANGUAGE_META,
  type SupportedLang,
  type ViewerSettings,
} from '../types/kakar';

interface TranslationResult {
  detectedSource: string;
  translations: Record<SupportedLang, string>;
  culturalNote: string;
  bestWish: string;
}

const SAMPLE_PHRASES: Array<{label: string; lang: SupportedLang | 'Auto'; text: string}> = [
  {
    label: 'Warm Study Greeting (English)',
    lang: 'English',
    text: 'May your curiosity illuminate every page you study today, and may knowledge bring peace and strength to your future.',
  },
  {
    label: 'Pashto Wisdom (پښتو)',
    lang: 'Pashto',
    text: 'پوهه د انسان د ژوند رڼا ده، په مینه او درناوي سره زده کړه وکړئ.',
  },
  {
    label: 'Arabic Proverb (العربية)',
    lang: 'Arabic',
    text: 'اطلبوا العلم من المهد إلى اللحد، وبالكلمة الطيبة تفتح القلوب.',
  },
  {
    label: 'Urdu Encouragement (اردو)',
    lang: 'Urdu',
    text: 'علم وہ چراغ ہے جو محبت، ادب اور محنت سے پوری دنیا کو روشن کرتا ہے۔',
  },
];

const ORDERED_LANGS: SupportedLang[] = ['Pashto', 'English', 'Arabic', 'Urdu'];

interface TranslatorHubProps {
  settings: ViewerSettings;
}

export function TranslatorHub({settings}: TranslatorHubProps) {
  const [sourceLang, setSourceLang] = useState<SupportedLang | 'Auto'>('Auto');
  const [inputText, setInputText] = useState(SAMPLE_PHRASES[0].text);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedLang, setCopiedLang] = useState<SupportedLang | null>(null);
  const [result, setResult] = useState<TranslationResult>({
    detectedSource: 'English',
    translations: {
      Pashto:
        'ستاسو علمي تنده دې ستاسو د نن ورځې هره پاڼه روښانه کړي، او پوهه دې ستاسو راتلونکي ته سوله او ځواک راوړي.',
      English:
        'May your curiosity illuminate every page you study today, and may knowledge bring peace and strength to your future.',
      Arabic:
        'ليضئ شغفك بالعلم كل صفحة تدرسها اليوم، ولتجلب لك المعرفة السلام والقوة لمستقبلك.',
      Urdu:
        'آپ کا شوقِ علم آج آپ کے مطالعے کے ہر صفحے کو روشن کرے، اور علم آپ کے مستقبل میں سکون اور قوت لائے۔',
    },
    culturalNote:
      'All four translations preserve warm, respectful academic register suitable for teachers, classmates, and formal speeches.',
    bestWish: 'Wishing you steady focus, clarity, and joyful learning across every language.',
  });

  const handleTranslate = async () => {
    if (!inputText.trim()) {
      setError('Please write or paste text in Pashto, English, Arabic, or Urdu.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/ai/translate', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          text: inputText.trim(),
          sourceLang,
          writingLevel: settings.writingLevel,
          loveAndSweetTone: settings.loveAndSweetTone,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not translate text right now.');
      }
      setResult(data as TranslationResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Translation failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (lang: SupportedLang, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedLang(lang);
      window.setTimeout(() => setCopiedLang(null), 1600);
    } catch {
      setCopiedLang(null);
    }
  };

  const handleSpeak = (lang: SupportedLang, text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = LANGUAGE_META[lang].speechCode;
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
  };

  const isSourceRtl =
    sourceLang === 'Pashto' || sourceLang === 'Arabic' || sourceLang === 'Urdu';

  return (
    <section
      id="translator"
      className="py-16 sm:py-24 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <p className="text-sm font-medium text-blue-700 dark:text-blue-400">
              Four-Way Multilingual Bridge
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-50 text-balance">
              Pashto, English, Arabic, and Urdu translation in one view
            </h2>
            <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Write in any of the four languages and receive graceful, accurate translations
              across all four simultaneously with right-to-left script support and voice playback.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {SAMPLE_PHRASES.map((sample) => (
              <button
                key={sample.label}
                type="button"
                onClick={() => {
                  setSourceLang(sample.lang);
                  setInputText(sample.text);
                }}
                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-blue-700 dark:hover:border-blue-400 transition-colors duration-150 whitespace-nowrap shrink-0"
              >
                {sample.label}
              </button>
            ))}
          </div>
        </div>

        {/* Input Composer */}
        <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1.5 bg-white dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-800">
              {(['Auto', ...ORDERED_LANGS] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setSourceLang(lang)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 ${
                    sourceLang === lang
                      ? 'bg-blue-700 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {lang === 'Auto'
                    ? 'Auto Detect'
                    : `${lang} · ${LANGUAGE_META[lang].nativeName}`}
                </button>
              ))}
            </div>

            <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
              {inputText.length} / 3000 chars
            </span>
          </div>

          <textarea
            rows={3}
            dir={sourceLang === 'Auto' ? 'auto' : isSourceRtl ? 'rtl' : 'ltr'}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Write a study note, greeting, essay paragraph, or question in Pashto, English, Arabic, or Urdu..."
            className="w-full px-4 py-3 text-base bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-700 leading-relaxed"
          />

          {error && (
            <p className="flex items-center gap-2 text-sm text-rose-700 dark:text-rose-400">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Writing Level: <span className="font-semibold text-slate-800 dark:text-slate-200">{settings.writingLevel}</span>
              {' · '}
              Tone: <span className="font-semibold text-slate-800 dark:text-slate-200">{settings.loveAndSweetTone ? 'Love & Sweet' : 'Neutral Academic'}</span>
            </p>
            <button
              type="button"
              onClick={handleTranslate}
              disabled={loading}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors duration-150 whitespace-nowrap shrink-0"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Languages className="w-4 h-4" aria-hidden="true" />
              )}
              {loading ? 'Translating All 4...' : 'Translate All 4 Languages'}
            </button>
          </div>
        </div>

        {/* 4-Language Output Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {ORDERED_LANGS.map((lang) => {
            const meta = LANGUAGE_META[lang];
            const translatedText = result.translations[lang] || '';
            const isCopied = copiedLang === lang;

            return (
              <div
                key={lang}
                className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col justify-between space-y-4"
              >
                <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    <span>{lang}</span>
                    <span aria-hidden="true" className="text-slate-400">·</span>
                    <span className="text-blue-700 dark:text-blue-400">{meta.nativeName}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleSpeak(lang, translatedText)}
                      aria-label={`Listen to ${lang} translation`}
                      className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(lang, translatedText)}
                      aria-label={`Copy ${lang} translation`}
                      className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <p
                  dir={meta.dir}
                  className="text-base sm:text-lg leading-relaxed text-slate-900 dark:text-slate-100 min-h-[4.5rem]"
                >
                  {translatedText}
                </p>
              </div>
            );
          })}
        </div>

        {/* Cultural Note & Best Study Wish */}
        <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              Detected Source · {result.detectedSource}
            </p>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {result.culturalNote}
            </p>
          </div>
          <div className="md:border-l md:border-slate-200 md:dark:border-slate-800 md:pl-6">
            <p className="text-xs font-medium text-blue-700 dark:text-blue-400 mb-1">
              Mentor Best Wish
            </p>
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
              {result.bestWish}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
