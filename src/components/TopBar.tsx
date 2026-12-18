import {useState} from 'react';
import {Menu, X} from 'lucide-react';

export function TopBar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNavClick = () => {
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/90 dark:bg-slate-950/90 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#top"
          className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded-sm"
        >
          kakar Master
        </a>

        {/* Zone 2: 5 concise single-line text navigation links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300"
        >
          <a
            href="#assistant"
            className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            AI Mentor
          </a>
          <a
            href="#translator"
            className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Translator
          </a>
          <a
            href="#math"
            className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Math Solver
          </a>
          <a
            href="#shorts"
            className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Shorts Studio
          </a>
          <a
            href="#settings"
            className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Settings
          </a>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <a
            href="#assistant"
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2"
          >
            Ask Mentor
          </a>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors duration-150"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-4 space-y-2">
          <nav aria-label="Mobile" className="flex flex-col space-y-1">
            <a
              href="#assistant"
              onClick={handleNavClick}
              className="py-2.5 px-3 text-sm font-medium text-slate-800 dark:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-900"
            >
              AI Mentor
            </a>
            <a
              href="#translator"
              onClick={handleNavClick}
              className="py-2.5 px-3 text-sm font-medium text-slate-800 dark:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-900"
            >
              Translator
            </a>
            <a
              href="#math"
              onClick={handleNavClick}
              className="py-2.5 px-3 text-sm font-medium text-slate-800 dark:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-900"
            >
              Math Solver
            </a>
            <a
              href="#shorts"
              onClick={handleNavClick}
              className="py-2.5 px-3 text-sm font-medium text-slate-800 dark:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-900"
            >
              Shorts Studio
            </a>
            <a
              href="#settings"
              onClick={handleNavClick}
              className="py-2.5 px-3 text-sm font-medium text-slate-800 dark:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-900"
            >
              Settings
            </a>
          </nav>
          <a
            href="#assistant"
            onClick={handleNavClick}
            className="block w-full text-center px-4 py-2.5 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800"
          >
            Ask Mentor
          </a>
        </div>
      )}
    </header>
  );
}
