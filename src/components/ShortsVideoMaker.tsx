import {useEffect, useRef, useState} from 'react';
import {
  AlertCircle,
  Download,
  Film,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Wand2,
} from 'lucide-react';
import type {SupportedLang, ViewerSettings} from '../types/kakar';

interface ShortScene {
  heading: string;
  caption: string;
  visualCue: string;
  durationSec: number;
}

interface ShortsStoryboard {
  title: string;
  hook: string;
  scenes: ShortScene[];
  closingWish: string;
}

const MOOD_PALETTES: Record<string, {bg1: string; bg2: string; accent: string}> = {
  'Scholarly Calm': {bg1: '#0F172A', bg2: '#1E3A8A', accent: '#60A5FA'},
  'Warm Heritage': {bg1: '#1C1917', bg2: '#78350F', accent: '#FBBF24'},
  'Midnight Focus': {bg1: '#020617', bg2: '#312E81', accent: '#38BDF8'},
  'Forest Dawn': {bg1: '#064E3B', bg2: '#0F172A', accent: '#34D399'},
};

const INITIAL_STORYBOARD: ShortsStoryboard = {
  title: 'The Pythagorean Theorem in 20 Seconds',
  hook: 'One golden geometry rule that connects every right triangle on Earth.',
  scenes: [
    {
      heading: '01. Meet the Right Triangle',
      caption: 'Two shorter legs a and b meet at a crisp ninety-degree corner.',
      visualCue: 'Luminous right triangle wireframe expanding smoothly',
      durationSec: 4,
    },
    {
      heading: '02. Square Every Side',
      caption: 'Build a square on a, a square on b, and a square on c.',
      visualCue: 'Three glowing geometric squares aligning along edges',
      durationSec: 4,
    },
    {
      heading: '03. The Eternal Balance',
      caption: 'Area of a squared plus b squared always equals c squared.',
      visualCue: 'a^2 + b^2 = c^2 highlighted in bold center typography',
      durationSec: 4,
    },
    {
      heading: '04. Keep Exploring',
      caption: 'May mathematics guide your curiosity toward bright discoveries.',
      visualCue: 'Soft particle constellation fading into kakar Master sign-off',
      durationSec: 4,
    },
  ],
  closingWish: 'Created with kakar Master Free Shorts Flow Studio.',
};

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
) {
  const words = text.split(' ');
  let line = '';
  let currentY = y;

  for (let n = 0; n < words.length; n++) {
    const testLine = line + words[n] + ' ';
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && n > 0) {
      ctx.fillText(line.trim(), x, currentY);
      line = words[n] + ' ';
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  ctx.fillText(line.trim(), x, currentY);
}

interface ShortsVideoMakerProps {
  settings: ViewerSettings;
}

export function ShortsVideoMaker({settings}: ShortsVideoMakerProps) {
  const [topic, setTopic] = useState('Pythagorean Theorem in 20 Seconds');
  const [language, setLanguage] = useState<SupportedLang>(settings.preferredLang);
  const [mood, setMood] = useState<string>('Scholarly Calm');
  const [storyboard, setStoryboard] = useState<ShortsStoryboard>(INITIAL_STORYBOARD);
  const [generating, setGenerating] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeSceneIndex, setActiveSceneIndex] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const timeRef = useRef(0);

  const totalDuration = storyboard.scenes.reduce(
    (sum, s) => sum + Math.max(2, s.durationSec || 4),
    0,
  );

  // Canvas animation loop
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const drawFrame = (now: number) => {
      const dt = (now - lastTs) / 1000;
      lastTs = now;
      if (isPlaying) {
        timeRef.current = (timeRef.current + dt) % Math.max(totalDuration, 4);
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          const palette = MOOD_PALETTES[mood] || MOOD_PALETTES['Scholarly Calm'];

          // Determine current scene
          let elapsed = timeRef.current;
          let idx = 0;
          let sceneProgress = 0;
          for (let i = 0; i < storyboard.scenes.length; i++) {
            const dur = Math.max(2, storyboard.scenes[i].durationSec || 4);
            if (elapsed <= dur || i === storyboard.scenes.length - 1) {
              idx = i;
              sceneProgress = Math.min(1, elapsed / dur);
              break;
            }
            elapsed -= dur;
          }
          setActiveSceneIndex(idx);
          const scene = storyboard.scenes[idx] || storyboard.scenes[0];

          // Animated gradient background
          const grad = ctx.createLinearGradient(0, 0, w, h);
          grad.addColorStop(0, palette.bg1);
          grad.addColorStop(1, palette.bg2);
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, w, h);

          // Kinetic orbital rings (Google Flow style smooth motion)
          const pulse = Math.sin(now * 0.0015) * 18;
          ctx.strokeStyle = `${palette.accent}33`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(w / 2, h * 0.36, 120 + pulse, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = `${palette.accent}55`;
          ctx.beginPath();
          ctx.arc(w / 2, h * 0.36, 72 - pulse * 0.5, 0, Math.PI * 2);
          ctx.stroke();

          // Top Brand Header
          ctx.fillStyle = '#E2E8F0';
          ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('kakar Master · Free Shorts Flow', w / 2, 56);

          // Scene Progress Bars
          const barGap = 8;
          const barWidth =
            (w - 64 - barGap * (storyboard.scenes.length - 1)) /
            Math.max(1, storyboard.scenes.length);
          storyboard.scenes.forEach((_, bIdx) => {
            const bx = 32 + bIdx * (barWidth + barGap);
            ctx.fillStyle = 'rgba(255,255,255,0.2)';
            ctx.fillRect(bx, 78, barWidth, 4);
            const fillRatio =
              bIdx < idx ? 1 : bIdx === idx ? sceneProgress : 0;
            ctx.fillStyle = palette.accent;
            ctx.fillRect(bx, 78, barWidth * fillRatio, 4);
          });

          // Central kinetic scene badge & title
          const slideOffset = (1 - Math.min(1, sceneProgress * 3)) * 18;
          ctx.fillStyle = palette.accent;
          ctx.font = '600 16px "JetBrains Mono", monospace';
          ctx.fillText(
            `SCENE 0${idx + 1} / 0${storyboard.scenes.length}`,
            w / 2,
            h * 0.34 + slideOffset,
          );

          ctx.fillStyle = '#FFFFFF';
          ctx.font = '700 32px "Bricolage Grotesque", sans-serif';
          wrapCanvasText(
            ctx,
            scene.heading,
            w / 2,
            h * 0.42 + slideOffset,
            w - 72,
            40,
          );

          // Caption box
          ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
          ctx.fillRect(32, h * 0.62, w - 64, 170);
          ctx.strokeStyle = 'rgba(255,255,255,0.14)';
          ctx.lineWidth = 1;
          ctx.strokeRect(32, h * 0.62, w - 64, 170);

          ctx.fillStyle = '#F8FAFC';
          ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
          wrapCanvasText(ctx, scene.caption, w / 2, h * 0.69, w - 104, 32);

          // Footer Wish
          ctx.fillStyle = '#CBD5E1';
          ctx.font = '400 15px "Plus Jakarta Sans", sans-serif';
          wrapCanvasText(ctx, storyboard.closingWish, w / 2, h - 54, w - 80, 22);
        }
      }

      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, mood, storyboard, totalDuration]);

  const handleGenerateStoryboard = async () => {
    if (!topic.trim()) {
      setError('Please enter a study topic for your Shorts video.');
      return;
    }
    setGenerating(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/shorts-script', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          topic: topic.trim(),
          language,
          mood,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not generate Shorts storyboard.');
      }
      setStoryboard(data as ShortsStoryboard);
      timeRef.current = 0;
      setIsPlaying(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Storyboard generation failed.');
    } finally {
      setGenerating(false);
    }
  };

  const handleExportVideo = () => {
    const canvas = canvasRef.current;
    if (!canvas || typeof MediaRecorder === 'undefined') {
      setError('Video recording is not supported in this browser environment.');
      return;
    }

    setExporting(true);
    setError(null);
    timeRef.current = 0;
    setIsPlaying(true);

    try {
      const stream = canvas.captureStream(30);
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';
      const recorder = new MediaRecorder(stream, {mimeType});
      const chunks: BlobPart[] = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunks, {type: 'video/webm'});
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `kakar-master-short-${Date.now()}.webm`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        setExporting(false);
      };

      recorder.start();
      const recordMs = Math.min(Math.max(totalDuration, 4), 16) * 1000;
      window.setTimeout(() => {
        if (recorder.state !== 'inactive') {
          recorder.stop();
        }
      }, recordMs);
    } catch {
      setError('Could not initialize browser video recording.');
      setExporting(false);
    }
  };

  const updateScene = (idx: number, field: 'heading' | 'caption', value: string) => {
    setStoryboard((prev) => ({
      ...prev,
      scenes: prev.scenes.map((sc, i) => (i === idx ? {...sc, [field]: value} : sc)),
    }));
  };

  return (
    <section
      id="shorts"
      className="py-16 sm:py-24 border-t border-slate-200 dark:border-slate-800"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <p className="text-sm font-medium text-blue-700 dark:text-blue-400">
              Free AI Shorts Video Maker · 9:16 Flow Studio
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-50 text-balance">
              Create and download vertical study shorts completely free
            </h2>
            <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Generate a 4-scene vertical storyboard with AI in Pashto, English, Arabic, or Urdu,
              customize captions live, and export a ready-to-share WebM short video.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Director Controls & Scene Editor */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
              <div>
                <label
                  htmlFor="shorts-topic"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Short Video Study Topic
                </label>
                <input
                  id="shorts-topic"
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g., How Solar Panels Work, 4 Sweet Pashto Greetings"
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="shorts-lang"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Video Language
                  </label>
                  <select
                    id="shorts-lang"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as SupportedLang)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  >
                    <option value="English">English</option>
                    <option value="Pashto">Pashto (پښتو)</option>
                    <option value="Arabic">Arabic (العربية)</option>
                    <option value="Urdu">Urdu (اردو)</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="shorts-mood"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Flow Visual Mood
                  </label>
                  <select
                    id="shorts-mood"
                    value={mood}
                    onChange={(e) => setMood(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  >
                    {Object.keys(MOOD_PALETTES).map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {error && (
                <p className="flex items-center gap-2 text-sm text-rose-700 dark:text-rose-400">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {error}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleGenerateStoryboard}
                  disabled={generating}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors"
                >
                  {generating ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Wand2 className="w-4 h-4" />
                  )}
                  {generating ? 'Directing Scenes...' : 'Generate AI Flow Scenes'}
                </button>

                <button
                  type="button"
                  onClick={handleExportVideo}
                  disabled={exporting}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-900 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-60 transition-colors"
                >
                  {exporting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  {exporting ? 'Recording Free Video...' : 'Download Free Video (.webm)'}
                </button>
              </div>
            </div>

            {/* Editable Scene Cards */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-50">
                  Editable Flow Scenes ({totalDuration}s total)
                </h3>
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                  9:16 Vertical · Free Export
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {storyboard.scenes.map((scene, idx) => {
                  const isCurrent = idx === activeSceneIndex;
                  return (
                    <div
                      key={idx}
                      className={`bg-white dark:bg-slate-900 rounded-xl p-4 border space-y-2.5 transition-colors ${
                        isCurrent
                          ? 'border-blue-700 dark:border-blue-500'
                          : 'border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono">Scene 0{idx + 1}</span>
                        <span className="font-mono">{scene.durationSec}s</span>
                      </div>
                      <input
                        type="text"
                        aria-label={`Scene ${idx + 1} heading`}
                        value={scene.heading}
                        onChange={(e) => updateScene(idx, 'heading', e.target.value)}
                        className="w-full px-2.5 py-1.5 text-sm font-semibold bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                      />
                      <textarea
                        rows={2}
                        aria-label={`Scene ${idx + 1} caption`}
                        value={scene.caption}
                        onChange={(e) => updateScene(idx, 'caption', e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-700 dark:text-slate-300"
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right 9:16 Vertical Canvas Preview */}
          <div className="lg:col-span-5 flex flex-col items-center space-y-4">
            <div className="w-full max-w-[320px] rounded-2xl overflow-hidden border border-slate-300 dark:border-slate-700 bg-slate-950 shadow-sm">
              <canvas
                ref={canvasRef}
                width={540}
                height={960}
                className="w-full h-auto block"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {isPlaying ? 'Pause' : 'Play'}
              </button>
              <button
                type="button"
                onClick={() => {
                  timeRef.current = 0;
                  setIsPlaying(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Restart
              </button>
              <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 px-2">
                <Film className="w-3.5 h-3.5" aria-hidden="true" />
                9:16
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
