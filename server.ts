import 'dotenv/config';
import express, {type Request, type Response} from 'express';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {GoogleGenAI} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();export default app;
app.use(express.json({limit: '1mb'}));

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {headers: {'User-Agent': 'aistudio-build'}},
  });
}

type WritingLevel = 'simple' | 'standard' | 'academic';
type ProviderId = 'gemini' | 'openai' | 'anthropic' | 'meta' | 'grok';
type SupportedLang = 'Pashto' | 'English' | 'Arabic' | 'Urdu';

function buildToneInstruction(
  writingLevel: WritingLevel,
  loveAndSweetTone: boolean,
  language?: string,
): string {
  const levelGuide =
    writingLevel === 'simple'
      ? 'Use clear, gentle, easy-to-follow sentences suitable for school students and beginners.'
      : writingLevel === 'academic'
        ? 'Use rigorous, well-structured university and research-grade prose with precise terminology.'
        : 'Use clear, balanced high-school and undergraduate academic prose.';

  const warmthGuide = loveAndSweetTone
    ? 'Speak with genuine warmth, kindness, humility, and encouragement ("love and sweet speaking and writing"). Begin or close with a sincere, uplifting study wish for the student.'
    : 'Keep the tone helpful, clear, and respectful.';

  const langGuide = language
    ? `Respond primarily in ${language} unless the student asks for another language.`
    : '';

  return [
    'You are kakar Master, a dedicated global academic mentor for educated students.',
    levelGuide,
    warmthGuide,
    langGuide,
  ]
    .filter(Boolean)
    .join(' ');
}

function extractCitations(interaction: {
  steps?: Array<{
    type?: string;
    content?: Array<{
      type?: string;
      annotations?: Array<{type?: string; url?: string; title?: string}>;
    }>;
  }>;
}): Array<{url: string; title: string}> {
  const seen = new Set<string>();
  const sources: Array<{url: string; title: string}> = [];
  for (const step of interaction.steps ?? []) {
    if (step.type === 'model_output') {
      for (const block of step.content ?? []) {
        if (block.type === 'text') {
          for (const ann of block.annotations ?? []) {
            if (ann.type === 'url_citation' && ann.url && !seen.has(ann.url)) {
              seen.add(ann.url);
              sources.push({url: ann.url, title: ann.title || ann.url});
            }
          }
        }
      }
    }
  }
  return sources;
}

async function callOpenAICompatible(
  url: string,
  apiKey: string,
  model: string,
  systemPrompt: string,
  userPrompt: string,
  jsonMode = false,
): Promise<string> {
  const body: Record<string, unknown> = {
    model,
    messages: [
      {role: 'system', content: systemPrompt},
      {role: 'user', content: userPrompt},
    ],
  };
  if (jsonMode) {
    body.response_format = {type: 'json_object'};
  }
  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });
  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`Upstream provider error (${resp.status}): ${errText.slice(0, 200)}`);
  }
  const data = (await resp.json()) as {
    choices?: Array<{message?: {content?: string}}>;
  };
  return data.choices?.[0]?.message?.content?.trim() || '';
}

async function callAnthropic(
  apiKey: string,
  systemPrompt: string,
  userPrompt: string,
): Promise<string> {
  const resp = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-3-5-sonnet-latest',
      max_tokens: 1500,
      system: systemPrompt,
      messages: [{role: 'user', content: userPrompt}],
    }),
  });
  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`Claude API error (${resp.status}): ${errText.slice(0, 200)}`);
  }
  const data = (await resp.json()) as {
    content?: Array<{type?: string; text?: string}>;
  };
  return (data.content ?? [])
    .filter((b) => b.type === 'text' && b.text)
    .map((b) => b.text)
    .join('\n');
}

app.get('/api/providers', (_req: Request, res: Response) => {
  const hasKey = (v: string | undefined, placeholder?: string) =>
    Boolean(v && v.trim() && v !== placeholder);

  res.json({
    providers: [
      {
        id: 'gemini',
        name: 'Google Gemini',
        subtitle: 'Live Web Search & Grounded Student Research',
        configured: hasKey(process.env.GEMINI_API_KEY, 'MY_GEMINI_API_KEY'),
      },
      {
        id: 'openai',
        name: 'OpenAI (ChatGPT)',
        subtitle: 'GPT Reasoning & OpenAI Math Engine',
        configured: hasKey(process.env.OPENAI_API_KEY),
      },
      {
        id: 'anthropic',
        name: 'Anthropic Claude',
        subtitle: 'Long-Form Essay & Literature Mentor',
        configured: hasKey(process.env.ANTHROPIC_API_KEY),
      },
      {
        id: 'meta',
        name: 'Meta Llama',
        subtitle: 'Open-Weights Multilingual Tutor (via Groq)',
        configured: hasKey(process.env.GROQ_API_KEY),
      },
      {
        id: 'grok',
        name: 'xAI Grok',
        subtitle: 'Fast Synthesis & STEM Companion',
        configured: hasKey(process.env.XAI_API_KEY),
      },
    ],
  });
});

app.post('/api/ai/assistant', async (req: Request, res: Response) => {
  try {
    const {
      prompt,
      provider = 'gemini',
      writingLevel = 'standard',
      loveAndSweetTone = true,
      useWebSearch = true,
      language = 'English',
    } = req.body as {
      prompt?: string;
      provider?: ProviderId;
      writingLevel?: WritingLevel;
      loveAndSweetTone?: boolean;
      useWebSearch?: boolean;
      language?: string;
    };

    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
      return res.status(400).json({error: 'Please enter a study question or topic.'});
    }
    if (prompt.length > 4000) {
      return res.status(400).json({error: 'Prompt exceeds 4,000 characters.'});
    }

    const systemInstruction = buildToneInstruction(
      writingLevel,
      Boolean(loveAndSweetTone),
      language,
    );

    if (provider === 'gemini') {
      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: prompt.trim(),
        system_instruction: systemInstruction,
        tools: useWebSearch ? [{type: 'google_search'}] : undefined,
        store: false,
      });

      const sources = extractCitations(
        interaction as Parameters<typeof extractCitations>[0],
      );
      return res.json({
        provider: 'gemini',
        answer: interaction.output_text || 'No response generated.',
        sources,
      });
    }

    if (provider === 'openai') {
      const key = process.env.OPENAI_API_KEY?.trim();
      if (!key) {
        return res.status(503).json({
          code: 'PROVIDER_NOT_CONFIGURED',
          error:
            'OpenAI (ChatGPT) API key is not configured in Settings > Secrets yet. You can run this query immediately with Gemini Live Search.',
          suggestedFallback: 'gemini',
        });
      }
      const answer = await callOpenAICompatible(
        'https://api.openai.com/v1/chat/completions',
        key,
        'gpt-4o-mini',
        systemInstruction,
        prompt.trim(),
      );
      return res.json({provider: 'openai', answer, sources: []});
    }

    if (provider === 'anthropic') {
      const key = process.env.ANTHROPIC_API_KEY?.trim();
      if (!key) {
        return res.status(503).json({
          code: 'PROVIDER_NOT_CONFIGURED',
          error:
            'Anthropic Claude API key is not configured in Settings > Secrets yet. You can run this query immediately with Gemini Live Search.',
          suggestedFallback: 'gemini',
        });
      }
      const answer = await callAnthropic(key, systemInstruction, prompt.trim());
      return res.json({provider: 'anthropic', answer, sources: []});
    }

    if (provider === 'meta') {
      const key = process.env.GROQ_API_KEY?.trim();
      if (!key) {
        return res.status(503).json({
          code: 'PROVIDER_NOT_CONFIGURED',
          error:
            'Meta Llama (Groq) API key is not configured in Settings > Secrets yet. You can run this query immediately with Gemini Live Search.',
          suggestedFallback: 'gemini',
        });
      }
      const answer = await callOpenAICompatible(
        'https://api.groq.com/openai/v1/chat/completions',
        key,
        'llama-3.3-70b-versatile',
        systemInstruction,
        prompt.trim(),
      );
      return res.json({provider: 'meta', answer, sources: []});
    }

    if (provider === 'grok') {
      const key = process.env.XAI_API_KEY?.trim();
      if (!key) {
        return res.status(503).json({
          code: 'PROVIDER_NOT_CONFIGURED',
          error:
            'xAI Grok API key is not configured in Settings > Secrets yet. You can run this query immediately with Gemini Live Search.',
          suggestedFallback: 'gemini',
        });
      }
      const answer = await callOpenAICompatible(
        'https://api.x.ai/v1/chat/completions',
        key,
        'grok-2-latest',
        systemInstruction,
        prompt.trim(),
      );
      return res.json({provider: 'grok', answer, sources: []});
    }

    return res.status(400).json({error: 'Unsupported AI provider selected.'});
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Assistant request failed.';
    return res.status(500).json({error: message});
  }
});

app.post('/api/ai/translate', async (req: Request, res: Response) => {
  try {
    const {
      text,
      sourceLang = 'Auto',
      writingLevel = 'standard',
      loveAndSweetTone = true,
    } = req.body as {
      text?: string;
      sourceLang?: SupportedLang | 'Auto';
      writingLevel?: WritingLevel;
      loveAndSweetTone?: boolean;
    };

    if (!text || typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({error: 'Please enter text to translate.'});
    }
    if (text.length > 3000) {
      return res.status(400).json({error: 'Text must be 3,000 characters or fewer.'});
    }

    const ai = getGeminiClient();
    const systemInstruction = [
      'You are an expert literary and academic translator fluent in Pashto (پښتو), English, Arabic (العربية), and Urdu (اردو).',
      buildToneInstruction(writingLevel, Boolean(loveAndSweetTone)),
      'Preserve exact meaning while using natural, respectful, eloquent phrasing in each script.',
    ].join(' ');

    const prompt = `Translate the following text (source language: ${sourceLang}) into ALL four languages: Pashto, English, Arabic, and Urdu. Also provide a short pronunciation/script tip and a warm encouraging student note.\n\nText:\n${text.trim()}`;

    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      input: prompt,
      system_instruction: systemInstruction,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            detectedSource: {type: 'string'},
            translations: {
              type: 'object',
              properties: {
                Pashto: {type: 'string'},
                English: {type: 'string'},
                Arabic: {type: 'string'},
                Urdu: {type: 'string'},
              },
              required: ['Pashto', 'English', 'Arabic', 'Urdu'],
            },
            culturalNote: {type: 'string'},
            bestWish: {type: 'string'},
          },
          required: ['detectedSource', 'translations', 'culturalNote', 'bestWish'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text || '{}');
    return res.json(parsed);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Translation failed.';
    return res.status(500).json({error: message});
  }
});

app.post('/api/ai/math', async (req: Request, res: Response) => {
  try {
    const {
      problem,
      engine = 'gemini',
      writingLevel = 'standard',
      language = 'English',
      loveAndSweetTone = true,
    } = req.body as {
      problem?: string;
      engine?: 'gemini' | 'openai';
      writingLevel?: WritingLevel;
      language?: SupportedLang;
      loveAndSweetTone?: boolean;
    };

    if (!problem || typeof problem !== 'string' || !problem.trim()) {
      return res.status(400).json({error: 'Please enter a math problem or equation.'});
    }

    const systemInstruction = [
      'You are kakar Master Global Math Mentor, solving arithmetic, algebra, calculus, geometry, trigonometry, statistics, and physics problems for students worldwide.',
      buildToneInstruction(writingLevel, Boolean(loveAndSweetTone), language),
      'Show clear step-by-step derivations. If the problem involves a single-variable function f(x), provide plotExpression as a plain JavaScript Math expression in x (for example "x*x - 4" or "Math.sin(x)"), otherwise empty string "".',
    ].join(' ');

    if (engine === 'openai') {
      const openaiKey = process.env.OPENAI_API_KEY?.trim();
      if (!openaiKey) {
        return res.status(503).json({
          code: 'PROVIDER_NOT_CONFIGURED',
          error:
            'OpenAI Math API key is not configured in Settings > Secrets yet. Click "Solve with Gemini" to compute the full step-by-step solution now.',
          suggestedFallback: 'gemini',
        });
      }

      const rawJson = await callOpenAICompatible(
        'https://api.openai.com/v1/chat/completions',
        openaiKey,
        'gpt-4o-mini',
        systemInstruction +
          ' Respond ONLY with valid JSON matching keys: finalAnswer (string), topic (string), steps (array of {title, equation, explanation}), conceptSummary (string), plotExpression (string), bestWish (string).',
        problem.trim(),
        true,
      );
      return res.json({engine: 'openai', ...JSON.parse(rawJson)});
    }

    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      input: `Solve this math problem step-by-step in ${language}: ${problem.trim()}`,
      system_instruction: systemInstruction,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            finalAnswer: {type: 'string'},
            topic: {type: 'string'},
            steps: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: {type: 'string'},
                  equation: {type: 'string'},
                  explanation: {type: 'string'},
                },
                required: ['title', 'equation', 'explanation'],
              },
            },
            conceptSummary: {type: 'string'},
            plotExpression: {type: 'string'},
            bestWish: {type: 'string'},
          },
          required: [
            'finalAnswer',
            'topic',
            'steps',
            'conceptSummary',
            'plotExpression',
            'bestWish',
          ],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text || '{}');
    return res.json({engine: 'gemini', ...parsed});
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Math solver failed.';
    return res.status(500).json({error: message});
  }
});

app.post('/api/ai/love-write', async (req: Request, res: Response) => {
  try {
    const {
      input,
      mode = 'polish-speech',
      language = 'English',
      writingLevel = 'standard',
    } = req.body as {
      input?: string;
      mode?: 'polish-speech' | 'sweet-letter' | 'debate-grace' | 'study-motivation';
      language?: SupportedLang;
      writingLevel?: WritingLevel;
    };

    if (!input || typeof input !== 'string' || !input.trim()) {
      return res.status(400).json({error: 'Please write a draft, topic, or greeting.'});
    }

    const ai = getGeminiClient();
    const systemInstruction = [
      'You are kakar Master Love & Sweet Speaking & Writing Coach.',
      'Help students communicate with warmth, kindness, dignity, poetic clarity, and respectful eloquence.',
      buildToneInstruction(writingLevel, true, language),
    ].join(' ');

    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      input: `Mode: ${mode}. Language: ${language}. Student input:\n${input.trim()}`,
      system_instruction: systemInstruction,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            improvedText: {type: 'string'},
            speakingTips: {type: 'array', items: {type: 'string'}},
            vocabularyGems: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  phrase: {type: 'string'},
                  meaning: {type: 'string'},
                },
                required: ['phrase', 'meaning'],
              },
            },
            warmWish: {type: 'string'},
          },
          required: ['improvedText', 'speakingTips', 'vocabularyGems', 'warmWish'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text || '{}');
    return res.json(parsed);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Writing coach request failed.';
    return res.status(500).json({error: message});
  }
});

app.post('/api/ai/shorts-script', async (req: Request, res: Response) => {
  try {
    const {
      topic,
      language = 'English',
      mood = 'Scholarly Calm',
    } = req.body as {
      topic?: string;
      language?: SupportedLang;
      mood?: string;
    };

    if (!topic || typeof topic !== 'string' || !topic.trim()) {
      return res.status(400).json({error: 'Please enter a topic for your Shorts video.'});
    }

    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      input: `Create a 4-scene vertical educational Shorts video storyboard in ${language} about: "${topic.trim()}". Visual mood: ${mood}. Keep each scene heading concise (3-6 words) and caption clear (10-18 words) so it reads beautifully on a 9:16 video canvas.`,
      system_instruction:
        'You are kakar Master Flow Director, crafting concise, inspiring educational Shorts storyboards for students.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: {type: 'string'},
            hook: {type: 'string'},
            scenes: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  heading: {type: 'string'},
                  caption: {type: 'string'},
                  visualCue: {type: 'string'},
                  durationSec: {type: 'integer'},
                },
                required: ['heading', 'caption', 'visualCue', 'durationSec'],
              },
            },
            closingWish: {type: 'string'},
          },
          required: ['title', 'hook', 'scenes', 'closingWish'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text || '{}');
    return res.json(parsed);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Shorts storyboard generation failed.';
    return res.status(500).json({error: message});
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`kakar Master server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
