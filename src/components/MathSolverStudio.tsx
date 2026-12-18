import {useMemo, useState} from 'react';
import {AlertCircle, Calculator, Loader2} from 'lucide-react';
import {
  LANGUAGE_META,
  MATH_GEOMETRY_IMAGE,
  type SupportedLang,
  type ViewerSettings,
} from '../types/kakar';
import {ResilientImage} from './ResilientImage';

interface MathStep {
  title: string;
  equation: string;
  explanation: string;
}

interface MathSolution {
  engine: 'gemini' | 'openai';
  finalAnswer: string;
  topic: string;
  steps: MathStep[];
  conceptSummary: string;
  plotExpression: string;
  bestWish: string;
}

const MATH_PRESETS = [
  {
    label: 'Quadratic Equation',
    problem: 'Solve 2x^2 - 7x + 3 = 0 and show the roots and vertex',
  },
  {
    label: 'Calculus Derivative',
    problem: 'Find the derivative of f(x) = x^3 - 3*x + 2 and locate critical points',
  },
  {
    label: 'Trigonometry Wave',
    problem: 'Analyze y = 2 * sin(x) across x in [-6, 6] and find its amplitude and period',
  },
  {
    label: 'Global Physics / Geometry',
    problem: 'A right triangle has legs 9 cm and 12 cm. Find the hypotenuse, area, and perimeter.',
  },
];

// Safe recursive-descent expression parser for single-variable x (no eval / no Function)
function evaluateMathExpression(rawExpr: string, xVal: number): number | null {
  try {
    const cleaned = rawExpr
      .replace(/Math\./g, '')
      .replace(/\*\*/g, '^')
      .replace(/\s+/g, '')
      .toLowerCase();
    if (!cleaned || /[^0-9x+\-*/^().,a-z]/.test(cleaned)) return null;

    let pos = 0;

    const parseExpr = (): number => {
      let left = parseTerm();
      while (pos < cleaned.length && (cleaned[pos] === '+' || cleaned[pos] === '-')) {
        const op = cleaned[pos++];
        const right = parseTerm();
        left = op === '+' ? left + right : left - right;
      }
      return left;
    };

    const parseTerm = (): number => {
      let left = parsePower();
      while (pos < cleaned.length && (cleaned[pos] === '*' || cleaned[pos] === '/')) {
        const op = cleaned[pos++];
        const right = parsePower();
        left = op === '*' ? left * right : left / right;
      }
      return left;
    };

    const parsePower = (): number => {
      const base = parseUnary();
      if (pos < cleaned.length && cleaned[pos] === '^') {
        pos++;
        const exp = parsePower();
        return Math.pow(base, exp);
      }
      return base;
    };

    const parseUnary = (): number => {
      if (cleaned[pos] === '-') {
        pos++;
        return -parseUnary();
      }
      if (cleaned[pos] === '+') {
        pos++;
        return parseUnary();
      }
      return parsePrimary();
    };

    const parsePrimary = (): number => {
      if (cleaned[pos] === '(') {
        pos++;
        const val = parseExpr();
        if (cleaned[pos] === ')') pos++;
        return val;
      }
      if (cleaned[pos] === 'x') {
        pos++;
        return xVal;
      }
      const numMatch = cleaned.slice(pos).match(/^[0-9]+(\.[0-9]+)?/);
      if (numMatch) {
        pos += numMatch[0].length;
        return parseFloat(numMatch[0]);
      }
      const fnMatch = cleaned.slice(pos).match(/^(sin|cos|tan|sqrt|abs|log|exp|pi|e)/);
      if (fnMatch) {
        const token = fnMatch[0];
        pos += token.length;
        if (token === 'pi') return Math.PI;
        if (token === 'e') return Math.E;
        const arg = parsePrimary();
        if (token === 'sin') return Math.sin(arg);
        if (token === 'cos') return Math.cos(arg);
        if (token === 'tan') return Math.tan(arg);
        if (token === 'sqrt') return Math.sqrt(arg);
        if (token === 'abs') return Math.abs(arg);
        if (token === 'log') return Math.log(arg);
        if (token === 'exp') return Math.exp(arg);
      }
      throw new Error('Invalid token');
    };

    const result = parseExpr();
    if (!Number.isFinite(result) || Math.abs(result) > 1e6) return null;
    return result;
  } catch {
    return null;
  }
}

interface MathSolverStudioProps {
  settings: ViewerSettings;
}

export function MathSolverStudio({settings}: MathSolverStudioProps) {
  const [engine, setEngine] = useState<'gemini' | 'openai'>('gemini');
  const [problem, setProblem] = useState(MATH_PRESETS[0].problem);
  const [solutionLang, setSolutionLang] = useState<SupportedLang>(settings.preferredLang);
  const [plotRange, setPlotRange] = useState(6);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<{message: string; fallback?: boolean} | null>(null);
  const [solution, setSolution] = useState<MathSolution>({
    engine: 'gemini',
    topic: 'Quadratic Algebra',
    finalAnswer: 'x = 3  or  x = 1/2 (0.5), with vertex at (1.75, -3.125)',
    steps: [
      {
        title: 'Identify coefficients',
        equation: 'a = 2, b = -7, c = 3',
        explanation: 'Compare 2x^2 - 7x + 3 = 0 with the standard quadratic form ax^2 + bx + c = 0.',
      },
      {
        title: 'Factor the quadratic expression',
        equation: '(2x - 1)(x - 3) = 0',
        explanation: 'Find two factors multiplying to a·c = 6 and adding to b = -7, which are -1 and -6.',
      },
      {
        title: 'Solve for each root & vertex',
        equation: 'x = 1/2, x = 3  |  x_vertex = -b / (2a) = 7/4 = 1.75',
        explanation: 'Set each linear factor to zero to obtain the roots, and evaluate f(1.75) = -3.125 for the minimum point.',
      },
    ],
    conceptSummary:
      'Because a = 2 > 0, the parabola opens upward and crosses the x-axis at x = 0.5 and x = 3.',
    plotExpression: '2*x^2 - 7*x + 3',
    bestWish: 'Every equation becomes clear one careful step at a time—keep shining!',
  });

  const handleSolve = async (overrideEngine?: 'gemini' | 'openai') => {
    const engineToUse = overrideEngine || engine;
    if (!problem.trim()) {
      setError({message: 'Please enter a math equation or word problem.'});
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/math', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          problem: problem.trim(),
          engine: engineToUse,
          writingLevel: settings.writingLevel,
          language: solutionLang,
          loveAndSweetTone: settings.loveAndSweetTone,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError({
          message: data.error || 'Math solver encountered an issue.',
          fallback: data.code === 'PROVIDER_NOT_CONFIGURED',
        });
        return;
      }
      if (overrideEngine) {
        setEngine(overrideEngine);
      }
      setSolution(data as MathSolution);
    } catch (err) {
      setError({
        message: err instanceof Error ? err.message : 'Network error solving math problem.',
      });
    } finally {
      setLoading(false);
    }
  };

  const plotPath = useMemo(() => {
    const expr = solution.plotExpression?.trim();
    if (!expr) return null;

    const width = 420;
    const height = 240;
    const samples = 90;
    const points: Array<{px: number; py: number; y: number}> = [];

    let minY = -10;
    let maxY = 10;
    const rawPts: Array<{x: number; y: number | null}> = [];
    for (let i = 0; i <= samples; i++) {
      const x = -plotRange + (2 * plotRange * i) / samples;
      const y = evaluateMathExpression(expr, x);
      rawPts.push({x, y});
    }

    const validYs = rawPts
      .map((p) => p.y)
      .filter((v): v is number => v !== null && Math.abs(v) <= 200);
    if (validYs.length < 4) return null;

    minY = Math.min(...validYs, -2);
    maxY = Math.max(...validYs, 2);
    const pad = Math.max((maxY - minY) * 0.12, 1);
    minY -= pad;
    maxY += pad;

    for (let i = 0; i < rawPts.length; i++) {
      const {x, y} = rawPts[i];
      if (y === null || Math.abs(y) > 200) continue;
      const px = ((x + plotRange) / (2 * plotRange)) * width;
      const py = height - ((y - minY) / (maxY - minY)) * height;
      points.push({px, py, y});
    }

    if (points.length < 2) return null;
    const d = points
      .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.px.toFixed(1)} ${pt.py.toFixed(1)}`)
      .join(' ');
    const zeroY = height - ((0 - minY) / (maxY - minY)) * height;
    return {d, width, height, zeroY};
  }, [plotRange, solution.plotExpression]);

  const dir = LANGUAGE_META[solutionLang]?.dir || 'ltr';

  return (
    <section
      id="math"
      className="py-16 sm:py-24 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-3">
            <p className="text-sm font-medium text-blue-700 dark:text-blue-400">
              Global Math Solver · OpenAI Math & Gemini Engine
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-50 text-balance">
              Step-by-step math mastery for students around the world
            </h2>
            <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
              Solve arithmetic, algebra, calculus, geometry, and physics problems with clear
              derivations, interactive 2D function plotting, and explanations in Pashto, English,
              Arabic, or Urdu.
            </p>
          </div>
          <div className="lg:col-span-5">
            <div className="aspect-[16/9] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950">
              <ResilientImage
                src={MATH_GEOMETRY_IMAGE.src}
                alt={MATH_GEOMETRY_IMAGE.alt}
                fallbackTitle="Global Math Studio"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Input & Engine Controls */}
        <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="inline-flex items-center gap-1 p-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setEngine('gemini');
                  setError(null);
                }}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  engine === 'gemini'
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Gemini Math Engine
              </button>
              <button
                type="button"
                onClick={() => {
                  setEngine('openai');
                  setError(null);
                }}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  engine === 'openai'
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                OpenAI Math API
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {MATH_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setProblem(preset.problem)}
                  className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-blue-700 transition-colors whitespace-nowrap shrink-0"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-9">
              <textarea
                rows={2}
                dir="auto"
                value={problem}
                onChange={(e) => setProblem(e.target.value)}
                placeholder="Enter any equation, integral, geometry question, or word problem..."
                className="w-full px-4 py-3 text-base font-mono bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>
            <div className="lg:col-span-3 flex flex-col gap-2">
              <select
                aria-label="Math explanation language"
                value={solutionLang}
                onChange={(e) => setSolutionLang(e.target.value as SupportedLang)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              >
                <option value="English">Explain in English</option>
                <option value="Pashto">Explain in Pashto (پښتو)</option>
                <option value="Arabic">Explain in Arabic (العربية)</option>
                <option value="Urdu">Explain in Urdu (اردو)</option>
              </select>
              <button
                type="button"
                onClick={() => handleSolve()}
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Calculator className="w-4 h-4" />
                )}
                {loading ? 'Solving...' : 'Solve Step-by-Step'}
              </button>
            </div>
          </div>

          {error && (
            <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex flex-wrap items-center justify-between gap-3">
              <p className="flex items-center gap-2 text-sm text-amber-900 dark:text-amber-200">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {error.message}
              </p>
              {error.fallback && (
                <button
                  type="button"
                  onClick={() => handleSolve('gemini')}
                  className="px-3.5 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800"
                >
                  Solve with Gemini Now
                </button>
              )}
            </div>
          )}
        </div>

        {/* Solution & Interactive Graph Stage */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-4">
            <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-2">
              <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
                Final Answer · {solution.topic} · {solution.engine.toUpperCase()}
              </p>
              <p
                dir={dir}
                className="font-mono text-lg sm:text-xl font-semibold text-slate-900 dark:text-slate-50"
              >
                {solution.finalAnswer}
              </p>
            </div>

            <div className="space-y-3">
              {solution.steps.map((step, index) => (
                <div
                  key={`${step.title}-${index}`}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-2"
                >
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Step {index + 1} · {step.title}
                  </p>
                  <p className="font-mono text-sm sm:text-base font-medium text-blue-700 dark:text-blue-400 bg-slate-50 dark:bg-slate-950 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 overflow-x-auto">
                    {step.equation}
                  </p>
                  <p
                    dir={dir}
                    className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed"
                  >
                    {step.explanation}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-5">
            <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-50">
                  Interactive Coordinate Graph
                </h3>
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                  x ∈ [-{plotRange}, +{plotRange}]
                </span>
              </div>

              {plotPath ? (
                <>
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3">
                    <svg
                      viewBox={`0 0 ${plotPath.width} ${plotPath.height}`}
                      className="w-full h-auto"
                      role="img"
                      aria-label={`Graph of ${solution.plotExpression}`}
                    >
                      {/* Center Y-axis */}
                      <line
                        x1={plotPath.width / 2}
                        y1={0}
                        x2={plotPath.width / 2}
                        y2={plotPath.height}
                        stroke="currentColor"
                        className="text-slate-300 dark:text-slate-700"
                        strokeWidth={1}
                      />
                      {/* X-axis */}
                      {plotPath.zeroY >= 0 && plotPath.zeroY <= plotPath.height && (
                        <line
                          x1={0}
                          y1={plotPath.zeroY}
                          x2={plotPath.width}
                          y2={plotPath.zeroY}
                          stroke="currentColor"
                          className="text-slate-300 dark:text-slate-700"
                          strokeWidth={1}
                        />
                      )}
                      <path
                        d={plotPath.d}
                        fill="none"
                        stroke="#1d4ed8"
                        strokeWidth={2.5}
                        strokeLinecap="round"
                      />
                    </svg>
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor="plot-range"
                      className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400"
                    >
                      <span>Horizontal Zoom Range</span>
                      <span className="font-mono">±{plotRange} units</span>
                    </label>
                    <input
                      id="plot-range"
                      type="range"
                      min={2}
                      max={20}
                      value={plotRange}
                      onChange={(e) => setPlotRange(Number(e.target.value))}
                      className="w-full accent-blue-700"
                    />
                  </div>
                </>
              ) : (
                <p className="text-sm text-slate-600 dark:text-slate-400 py-6 text-center">
                  Enter a function of <code className="font-mono">x</code> (e.g.{' '}
                  <code className="font-mono">x^2 - 4</code> or{' '}
                  <code className="font-mono">sin(x)</code>) to visualize its curve here.
                </p>
              )}
            </div>

            <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Concept Summary
              </p>
              <p dir={dir} className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {solution.conceptSummary}
              </p>
              <p
                dir={dir}
                className="pt-3 border-t border-slate-200 dark:border-slate-800 text-sm font-medium text-blue-700 dark:text-blue-400"
              >
                {solution.bestWish}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
