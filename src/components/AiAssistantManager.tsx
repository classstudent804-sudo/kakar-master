import {useEffect, useState} from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  Copy,
  Globe,
  HeartHandshake,
  Loader2,
  Send,
} from 'lucide-react';
import {
  LANGUAGE_META,
  STUDENT_INTERNET_RESOURCES,
  type ProviderId,
  type SupportedLang,
  type ViewerSettings,
} from '../types/kakar';

interface ProviderStatus {
  id: ProviderId;
  name: string;
  subtitle: string;
  configured: boolean;
}

interface CitationSource {
  url: string;
  title: string;
}

interface LoveWriteResponse {
  improvedText: string;
  speakingTips: string[];
  vocabularyGems: Array<{phrase: string; meaning: string}>;
  warmWish: string;
}

const STUDY_PROMPTS = [
  'Explain photosynthesis and cellular respiration for my biology exam',
  'Summarize the golden age of Islamic astronomy and mathematics with key scholars',
  'Give me a complete study roadmap for computer science and algorithms',
  'What are the top scholarship opportunities and open research libraries worldwide?',
];

const LOVE_MODES = [
  {id: 'polish-speech', label: 'Polish Speech'},
  {id: 'sweet-letter', label: 'Sweet Letter'},
  {id: 'debate-grace', label: 'Respectful Debate'},
  {id: 'study-motivation', label: 'Study Encouragement'},
] as const;

interface AiAssistantManagerProps {
  settings: ViewerSettings;
}

export function AiAssistantManager({settings}: AiAssistantManagerProps) {
  const [activeTab, setActiveTab] = useState<'mentor' | 'love-write'>('mentor');
  const [providers, setProviders] = useState<ProviderStatus[]>([
    {
      id: 'gemini',
      name: 'Google Gemini',
      subtitle: 'Live Web Search & Grounded Student Research',
      configured: true,
    },
    {
      id: 'openai',
      name: 'OpenAI (ChatGPT)',
      subtitle: 'GPT Reasoning & OpenAI Math Engine',
      configured: false,
    },
    {
      id: 'anthropic',
      name: 'Anthropic Claude',
      subtitle: 'Long-Form Essay & Literature Mentor',
      configured: false,
    },
    {
      id: 'meta',
      name: 'Meta Llama',
      subtitle: 'Open-Weights Multilingual Tutor',
      configured: false,
    },
    {
      id: 'grok',
      name: 'xAI Grok',
      subtitle: 'Fast Synthesis & STEM Companion',
      configured: false,
    },
  ]);

  const [selectedProvider, setSelectedProvider] = useState<ProviderId>('gemini');
  const [responseLang, setResponseLang] = useState<SupportedLang>(settings.preferredLang);
  const [useWebSearch, setUseWebSearch] = useState(true);
  const [prompt, setPrompt] = useState(STUDY_PROMPTS[0]);
  const [loading, setLoading] = useState(false);
  const [answer, setAnswer] = useState<string | null>(null);
  const [sources, setSources] = useState<CitationSource[]>([]);
  const [error, setError] = useState<{message: string; fallback?: boolean} | null>(null);
  const [copiedAnswer, setCopiedAnswer] = useState(false);

  // Love & Sweet Speaking & Writing state
  const [loveMode, setLoveMode] = useState<
    'polish-speech' | 'sweet-letter' | 'debate-grace' | 'study-motivation'
  >('polish-speech');
  const [loveInput, setLoveInput] = useState(
    'Dear teacher and classmates, thank you for helping me understand difficult lessons this semester. I wish everyone success in our final exams.',
  );
  const [loveLoading, setLoveLoading] = useState(false);
  const [loveError, setLoveError] = useState<string | null>(null);
  const [loveResult, setLoveResult] = useState<LoveWriteResponse | null>(null);

  useEffect(() => {
    setResponseLang(settings.preferredLang);
  }, [settings.preferredLang]);

  useEffect(() => {
    let active = true;
    fetch('/api/providers')
      .then((res) => res.json())
      .then((data: {providers?: ProviderStatus[]}) => {
        if (active && Array.isArray(data.providers)) {
          setProviders(data.providers);
        }
      })
      .catch(() => {
        // Keep initial provider list on transient fetch error
      });
    return () => {
      active = false;
    };
  }, []);

  const runAssistant = async (overrideProvider?: ProviderId) => {
    const providerToUse = overrideProvider || selectedProvider;
    if (!prompt.trim()) {
      setError({message: 'Please enter a study question or research topic.'});
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          prompt: prompt.trim(),
          provider: providerToUse,
          writingLevel: settings.writingLevel,
          loveAndSweetTone: settings.loveAndSweetTone,
          useWebSearch,
          language: responseLang,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError({
          message: data.error || 'Could not reach the AI assistant.',
          fallback: data.code === 'PROVIDER_NOT_CONFIGURED',
        });
        return;
      }
      if (overrideProvider) {
        setSelectedProvider(overrideProvider);
      }
      setAnswer(data.answer);
      setSources(Array.isArray(data.sources) ? data.sources : []);
    } catch (err) {
      setError({
        message: err instanceof Error ? err.message : 'Network error contacting AI server.',
      });
    } finally {
      setLoading(false);
    }
  };

  const runLoveWriteCoach = async () => {
    if (!loveInput.trim()) {
      setLoveError('Please write a greeting, draft speech, or message to refine.');
      return;
    }
    setLoveLoading(true);
    setLoveError(null);
    try {
      const res = await fetch('/api/ai/love-write', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          input: loveInput.trim(),
          mode: loveMode,
          language: responseLang,
          writingLevel: settings.writingLevel,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not refine your writing right now.');
      }
      setLoveResult(data as LoveWriteResponse);
    } catch (err) {
      setLoveError(err instanceof Error ? err.message : 'Writing coach failed.');
    } finally {
      setLoveLoading(false);
    }
  };

  const handleCopyAnswer = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedAnswer(true);
      window.setTimeout(() => setCopiedAnswer(false), 1600);
    } catch {
      setCopiedAnswer(false);
    }
  };

  const dir = LANGUAGE_META[responseLang]?.dir || 'ltr';

  return (
    <section
      id="assistant"
      className="py-16 sm:py-24 border-t border-slate-200 dark:border-slate-800"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <p className="text-sm font-medium text-blue-700 dark:text-blue-400">
              AI Assistant Manager & Global Student Web Research
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-50 text-balance">
              All leading AI models, live internet sources, and kind communication coaching
            </h2>
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl self-start lg:self-auto">
            <button
              type="button"
              onClick={() => setActiveTab('mentor')}
              className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'mentor'
                  ? 'bg-blue-700 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              AI Mentor & Internet Data
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('love-write')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'love-write'
                  ? 'bg-blue-700 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <HeartHandshake className="w-3.5 h-3.5" aria-hidden="true" />
              Love & Sweet Speaking Coach
            </button>
          </div>
        </div>

        {activeTab === 'mentor' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Provider Selector */}
            <div className="lg:col-span-4 space-y-4">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-50">
                    Select AI Assistant Manager
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Choose your preferred AI model for student research and mentoring.
                  </p>
                </div>

                <div className="space-y-2">
                  {providers.map((prov) => {
                    const active = selectedProvider === prov.id;
                    return (
                      <button
                        key={prov.id}
                        type="button"
                        onClick={() => {
                          setSelectedProvider(prov.id);
                          setError(null);
                        }}
                        className={`w-full text-left p-3.5 rounded-xl border transition-colors duration-150 ${
                          active
                            ? 'border-blue-700 bg-blue-50/70 dark:bg-blue-950/40 dark:border-blue-500'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {prov.name}
                          </span>
                          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                            {prov.configured ? 'Active' : 'Optional Key'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                          {prov.subtitle}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
                  <label className="flex items-center justify-between gap-3 cursor-pointer">
                    <span className="flex items-center gap-2 text-xs font-medium text-slate-800 dark:text-slate-200">
                      <Globe className="w-4 h-4 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                      Live Internet Search Grounding
                    </span>
                    <input
                      type="checkbox"
                      checked={useWebSearch}
                      onChange={(e) => setUseWebSearch(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-700"
                    />
                  </label>

                  <div>
                    <label
                      htmlFor="mentor-lang"
                      className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
                    >
                      Response Language
                    </label>
                    <select
                      id="mentor-lang"
                      value={responseLang}
                      onChange={(e) => setResponseLang(e.target.value as SupportedLang)}
                      className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                    >
                      <option value="English">English</option>
                      <option value="Pashto">Pashto (پښتو)</option>
                      <option value="Arabic">Arabic (العربية)</option>
                      <option value="Urdu">Urdu (اردو)</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Query & Output Area */}
            <div className="lg:col-span-8 space-y-6">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
                <div className="flex flex-wrap gap-2">
                  {STUDY_PROMPTS.map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      onClick={() => setPrompt(sample)}
                      className="text-left px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:border-blue-700 dark:hover:border-blue-400 transition-colors"
                    >
                      {sample}
                    </button>
                  ))}
                </div>

                <textarea
                  rows={4}
                  dir={dir}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Ask any science, history, coding, literature, or university question..."
                  className="w-full px-4 py-3 text-base bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-700 leading-relaxed"
                />

                {error && (
                  <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 space-y-3">
                    <p className="flex items-start gap-2 text-sm text-amber-900 dark:text-amber-200">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{error.message}</span>
                    </p>
                    {error.fallback && (
                      <button
                        type="button"
                        onClick={() => runAssistant('gemini')}
                        className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors"
                      >
                        Run Now with Google Gemini Live Search
                      </button>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-4">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Level: <span className="font-semibold text-slate-800 dark:text-slate-200">{settings.writingLevel}</span>
                    {' · '}
                    Speaking Style:{' '}
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {settings.loveAndSweetTone ? 'Warm & Encouraging' : 'Direct'}
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={() => runAssistant()}
                    disabled={loading}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
                  >
                    {loading ? (
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Send className="w-4 h-4" aria-hidden="true" />
                    )}
                    {loading ? 'Researching...' : 'Ask AI Mentor'}
                  </button>
                </div>
              </div>

              {answer && (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
                  <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-200 dark:border-slate-800">
                    <span className="text-xs font-medium text-blue-700 dark:text-blue-400">
                      Mentor Response · {selectedProvider.toUpperCase()} · {responseLang}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyAnswer(answer)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      {copiedAnswer ? (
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

                  <div
                    dir={dir}
                    className="text-base leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre-line"
                  >
                    {answer}
                  </div>

                  {sources.length > 0 && (
                    <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                      <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Verified Internet Research Sources
                      </p>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {sources.map((src) => (
                          <li key={src.url}>
                            <a
                              href={src.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-blue-700 dark:text-blue-400 hover:underline"
                            >
                              <span className="truncate">{src.title}</span>
                              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Love & Sweet Speaking & Writing Coach */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
              <div className="space-y-1">
                <h3 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
                  Love & Sweet Speaking and Writing Studio
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Transform rough notes into gentle, eloquent, respectful speeches, essays,
                  or letters in Pashto, English, Arabic, or Urdu.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {LOVE_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setLoveMode(m.id)}
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                      loveMode === m.id
                        ? 'border-blue-700 bg-blue-700 text-white'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="love-lang"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                  >
                    Output Language
                  </label>
                  <select
                    id="love-lang"
                    value={responseLang}
                    onChange={(e) => setResponseLang(e.target.value as SupportedLang)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  >
                    <option value="English">English</option>
                    <option value="Pashto">Pashto (پښتو)</option>
                    <option value="Arabic">Arabic (العربية)</option>
                    <option value="Urdu">Urdu (اردو)</option>
                  </select>
                </div>
                <div className="flex items-end">
                  <div className="w-full px-3 py-2 text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg">
                    Level: <span className="font-semibold">{settings.writingLevel}</span>
                  </div>
                </div>
              </div>

              <textarea
                rows={5}
                dir="auto"
                value={loveInput}
                onChange={(e) => setLoveInput(e.target.value)}
                placeholder="Write what you want to express kindly and persuasively..."
                className="w-full px-4 py-3 text-base bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-700 leading-relaxed"
              />

              {loveError && (
                <p className="flex items-center gap-2 text-sm text-rose-700 dark:text-rose-400">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {loveError}
                </p>
              )}

              <button
                type="button"
                onClick={runLoveWriteCoach}
                disabled={loveLoading}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors"
              >
                {loveLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <HeartHandshake className="w-4 h-4" />
                )}
                {loveLoading ? 'Crafting Sweet Expression...' : 'Refine with Love & Eloquence'}
              </button>
            </div>

            <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
              {loveResult ? (
                <>
                  <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                    <span className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                      Polished Expression · {responseLang}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyAnswer(loveResult.improvedText)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Copy
                    </button>
                  </div>
                  <p
                    dir={dir}
                    className="text-base sm:text-lg leading-relaxed text-slate-900 dark:text-slate-100 whitespace-pre-line"
                  >
                    {loveResult.improvedText}
                  </p>
                  <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Speaking Delivery Tips
                    </p>
                    <ul className="space-y-1.5 text-sm text-slate-600 dark:text-slate-300 list-disc pl-5">
                      {loveResult.speakingTips.map((tip) => (
                        <li key={tip}>{tip}</li>
                      ))}
                    </ul>
                  </div>
                  {loveResult.vocabularyGems.length > 0 && (
                    <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
                      <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Graceful Expressions Learned
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {loveResult.vocabularyGems.map((gem) => (
                          <div
                            key={gem.phrase}
                            className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                          >
                            <p dir={dir} className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                              {gem.phrase}
                            </p>
                            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                              {gem.meaning}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  <p className="pt-3 border-t border-slate-200 dark:border-slate-800 text-sm font-medium text-blue-700 dark:text-blue-400">
                    {loveResult.warmWish}
                  </p>
                </>
              ) : (
                <div className="py-12 text-center space-y-3">
                  <HeartHandshake className="w-8 h-8 text-blue-700 dark:text-blue-400 mx-auto" />
                  <h4 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                    Speak with warmth, write with clarity
                  </h4>
                  <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
                    Select a communication goal on the left and submit your draft to receive
                    a gentle, inspiring rewrite plus vocabulary expressions.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Global Student Internet Knowledge Portals */}
        <div className="pt-8 border-t border-slate-200 dark:border-slate-800 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h3 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
                Global Student Internet Knowledge Library
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                Direct open-access academic portals curated for students worldwide.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {STUDENT_INTERNET_RESOURCES.map((res) => (
              <a
                key={res.name}
                href={res.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between space-y-3 hover:border-blue-700 dark:hover:border-blue-500 transition-colors"
              >
                <div className="space-y-1.5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {res.category}
                  </p>
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-display text-base font-bold text-slate-900 dark:text-slate-50 group-hover:text-blue-700 dark:group-hover:text-blue-400">
                      {res.name}
                    </h4>
                    <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-blue-700" aria-hidden="true" />
                  </div>
                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {res.summary}
                  </p>
                </div>
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
