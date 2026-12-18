export type WritingLevel = 'simple' | 'standard' | 'academic';

export type BackgroundThemeId =
  | 'crisp-paper'
  | 'warm-parchment'
  | 'sky-mist'
  | 'midnight-ink'
  | 'forest-study';

export type SupportedLang = 'Pashto' | 'English' | 'Arabic' | 'Urdu';

export type ProviderId = 'gemini' | 'openai' | 'anthropic' | 'meta' | 'grok';

export interface ViewerSettings {
  backgroundTheme: BackgroundThemeId;
  writingLevel: WritingLevel;
  loveAndSweetTone: boolean;
  preferredLang: SupportedLang;
  textScale: 'sm' | 'md' | 'lg';
}

export const DEFAULT_VIEWER_SETTINGS: ViewerSettings = {
  backgroundTheme: 'crisp-paper',
  writingLevel: 'standard',
  loveAndSweetTone: true,
  preferredLang: 'English',
  textScale: 'md',
};

export interface BackgroundThemeConfig {
  id: BackgroundThemeId;
  name: string;
  description: string;
  isDark: boolean;
  pageBg: string;
  surfaceBg: string;
  swatch: string;
}

export const BACKGROUND_THEMES: BackgroundThemeConfig[] = [
  {
    id: 'crisp-paper',
    name: 'Crisp Paper',
    description: 'Clean neutral off-white for bright daytime study',
    isDark: false,
    pageBg: 'bg-slate-50',
    surfaceBg: 'bg-white',
    swatch: '#F8FAFC',
  },
  {
    id: 'warm-parchment',
    name: 'Warm Parchment',
    description: 'Soft ivory paper tone for comfortable long reading',
    isDark: false,
    pageBg: 'bg-stone-100',
    surfaceBg: 'bg-stone-50',
    swatch: '#F5F5F4',
  },
  {
    id: 'sky-mist',
    name: 'Sky Mist',
    description: 'Calm cool blue-slate atmosphere for focus',
    isDark: false,
    pageBg: 'bg-sky-50',
    surfaceBg: 'bg-white',
    swatch: '#F0F9FF',
  },
  {
    id: 'midnight-ink',
    name: 'Midnight Ink',
    description: 'Deep slate night canvas for low-glare evening study',
    isDark: true,
    pageBg: 'bg-slate-950',
    surfaceBg: 'bg-slate-900',
    swatch: '#020617',
  },
  {
    id: 'forest-study',
    name: 'Forest Study',
    description: 'Deep charcoal-emerald study room theme',
    isDark: true,
    pageBg: 'bg-zinc-950',
    surfaceBg: 'bg-zinc-900',
    swatch: '#09090B',
  },
];

export const LANGUAGE_META: Record<
  SupportedLang,
  {nativeName: string; dir: 'ltr' | 'rtl'; speechCode: string}
> = {
  Pashto: {nativeName: 'پښتو', dir: 'rtl', speechCode: 'ps-AF'},
  English: {nativeName: 'English', dir: 'ltr', speechCode: 'en-US'},
  Arabic: {nativeName: 'العربية', dir: 'rtl', speechCode: 'ar-SA'},
  Urdu: {nativeName: 'اردو', dir: 'rtl', speechCode: 'ur-PK'},
};

export interface StudentResource {
  name: string;
  category: string;
  url: string;
  summary: string;
}

export const STUDENT_INTERNET_RESOURCES: StudentResource[] = [
  {
    name: 'Khan Academy',
    category: 'Math & Science',
    url: 'https://www.khanacademy.org',
    summary: 'Free structured lessons in algebra, calculus, biology, physics, and economics.',
  },
  {
    name: 'MIT OpenCourseWare',
    category: 'University Lectures',
    url: 'https://ocw.mit.edu',
    summary: 'Complete undergraduate and graduate syllabi, notes, and problem sets.',
  },
  {
    name: 'Google Scholar',
    category: 'Academic Papers',
    url: 'https://scholar.google.com',
    summary: 'Search peer-reviewed theses, books, abstracts, and global university journals.',
  },
  {
    name: 'arXiv Open Archive',
    category: 'STEM Research',
    url: 'https://arxiv.org',
    summary: 'Open-access preprints in mathematics, physics, computer science, and AI.',
  },
  {
    name: 'Wolfram MathWorld',
    category: 'Mathematics Encyclopedia',
    url: 'https://mathworld.wolfram.com',
    summary: 'Comprehensive reference for theorems, proofs, geometry, and symbolic identities.',
  },
  {
    name: 'Wikipedia Education',
    category: 'Multilingual Encyclopedia',
    url: 'https://www.wikipedia.org',
    summary: 'Open reference articles across Pashto, English, Arabic, Urdu, and 300+ languages.',
  },
];

export const HERO_STUDY_IMAGE = {
  src: '/src/assets/images/kakar_master_hero_1797604017118.jpg',
  alt: 'Sunlit study hall desk with open notebooks, geometric models, and digital workstation',
};

export const MATH_GEOMETRY_IMAGE = {
  src: '/src/assets/images/kakar_math_geometry_1797604018080.jpg',
  alt: 'Brass drafting compass and glass prism resting on a clean grid mathematics notebook',
};
