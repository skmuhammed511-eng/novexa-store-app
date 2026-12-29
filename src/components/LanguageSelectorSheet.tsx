import { useMemo, useState } from 'react';
import { ArrowLeft, Check, Globe, Search, X } from 'lucide-react';
import { LANGUAGE_OPTIONS } from '../i18n/translations';
import { LanguageCode } from '../types/store';

interface LanguageMeta {
  code: LanguageCode;
  nativeName: string;
  englishName: string;
}

const LANGUAGE_META_LIST: LanguageMeta[] = LANGUAGE_OPTIONS.map((opt) => {
  const match = opt.displayLabel.match(/^(.+?)\s*\((.+?)\)$/);
  if (match) {
    return {
      code: opt.code,
      nativeName: match[1].trim(),
      englishName: match[2].trim(),
    };
  }
  return {
    code: opt.code,
    nativeName: opt.displayLabel,
    englishName: opt.displayLabel,
  };
});

export function getLanguageDisplayMeta(code: LanguageCode): LanguageMeta {
  return (
    LANGUAGE_META_LIST.find((l) => l.code === code) || {
      code: 'en',
      nativeName: 'English',
      englishName: 'English',
    }
  );
}

interface LanguageSelectorSheetProps {
  open: boolean;
  title?: string;
  selectedLanguage: LanguageCode;
  onSelect: (lang: LanguageCode) => void;
  onClose: () => void;
}

export function LanguageSelectorSheet({
  open,
  title = 'App Language',
  selectedLanguage,
  onSelect,
  onClose,
}: LanguageSelectorSheetProps) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return LANGUAGE_META_LIST;
    return LANGUAGE_META_LIST.filter(
      (item) =>
        item.nativeName.toLowerCase().includes(q) ||
        item.englishName.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q)
    );
  }, [query]);

  if (!open) return null;

  const handleClose = () => {
    setQuery('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[75] flex flex-col bg-slate-50 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      {/* Safe-area top header */}
      <header className="pt-header-safe pb-3 px-4 bg-white border-b border-slate-200 shrink-0">
        <div className="max-w-lg mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={handleClose}
              aria-label="Back"
              className="h-9 w-9 -ml-1.5 rounded-lg text-[#0f172a] hover:bg-slate-100 active:scale-95 transition-all inline-flex items-center justify-center shrink-0 cursor-pointer"
            >
              <ArrowLeft className="h-5 w-5" strokeWidth={2.2} />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <span className="h-8 w-8 rounded-xl bg-sky-50 border border-sky-200/80 text-[#0266b8] flex items-center justify-center shrink-0">
                <Globe className="h-4 w-4" />
              </span>
              <h2 className="font-bold text-base sm:text-lg text-[#0f172a] truncate">
                {title}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close language selector"
            className="h-9 w-9 rounded-lg text-[#0f172a] hover:bg-slate-100 active:scale-95 transition-all inline-flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="h-5 w-5" strokeWidth={2.2} />
          </button>
        </div>

        {/* Rounded Search Bar */}
        <div className="max-w-lg mx-auto mt-3 relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search language..."
            className="w-full h-[44px] pl-10 pr-9 rounded-full bg-slate-100 border border-slate-200/90 text-sm text-[#0f172a] placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#0266b8] transition-colors"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 h-6 w-6 rounded-full text-slate-500 hover:bg-slate-200/70 flex items-center justify-center cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </header>

      {/* Scrollable Language Rows */}
      <div className="flex-1 overflow-y-auto thin-scrollbar px-4 py-4 pb-drawer-safe">
        <div className="max-w-lg mx-auto space-y-2.5">
          {filtered.length === 0 ? (
            <div className="surface-card rounded-2xl p-8 text-center">
              <p className="text-sm font-semibold text-slate-600">
                No language matched &ldquo;{query}&rdquo;
              </p>
            </div>
          ) : (
            filtered.map((item) => {
              const active = item.code === selectedLanguage;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => {
                    onSelect(item.code);
                    handleClose();
                  }}
                  className={`w-full min-h-[56px] px-4 py-3 rounded-2xl border flex items-center justify-between gap-3 text-left transition-all active:scale-[0.99] cursor-pointer ${
                    active
                      ? 'bg-sky-50/90 border-[#0266b8] shadow-[0_2px_8px_rgba(2,102,184,0.12)]'
                      : 'bg-white border-slate-200/90 hover:bg-slate-50/80 shadow-[0_1px_3px_rgba(15,23,42,0.03)]'
                  }`}
                >
                  <div className="min-w-0">
                    <p
                      className={`text-[15px] font-bold leading-snug truncate ${
                        active ? 'text-[#0266b8]' : 'text-[#0f172a]'
                      }`}
                    >
                      {item.nativeName}
                    </p>
                    <p className="text-xs font-medium text-slate-500 mt-0.5 truncate">
                      {item.englishName}
                    </p>
                  </div>

                  {active && (
                    <span className="h-7 w-7 rounded-full bg-[#0266b8] text-white flex items-center justify-center shrink-0 shadow-sm">
                      <Check className="h-4 w-4 stroke-[2.6]" />
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
