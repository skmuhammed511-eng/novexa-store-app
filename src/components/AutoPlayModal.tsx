import { useEffect, useRef, useState } from 'react';
import {
  ExternalLink,
  Flag,
  Loader2,
  RefreshCw,
  Share2,
  ShieldAlert,
  X,
} from 'lucide-react';
import { StoreApp } from '../types/store';
import { AppLogo } from './AppLogo';
import { LogoZoomTarget } from './LogoZoomModal';

interface AutoPlayModalProps {
  app: StoreApp | null;
  isOfficial?: boolean;
  onClose: () => void;
  onShare: (app: StoreApp) => void;
  onReport: (app: StoreApp) => void;
  onZoomLogo: (target: LogoZoomTarget) => void;
  onRecordUsageSeconds: (app: StoreApp, seconds: number) => void;
}

export function AutoPlayModal({
  app,
  isOfficial = false,
  onClose,
  onShare,
  onReport,
  onZoomLogo,
  onRecordUsageSeconds,
}: AutoPlayModalProps) {
  const [reloadKey, setReloadKey] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [showExternalHint, setShowExternalHint] = useState(false);
  const [elapsedDisplay, setElapsedDisplay] = useState(0);
  const unsavedSecondsRef = useRef(0);

  useEffect(() => {
    if (!app) return;
    setIsLoading(true);
    setShowExternalHint(false);
    setElapsedDisplay(0);
    setReloadKey((k) => k + 1);
    unsavedSecondsRef.current = 0;

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);

    const tickId = window.setInterval(() => {
      unsavedSecondsRef.current += 1;
      setElapsedDisplay((s) => s + 1);
      if (unsavedSecondsRef.current >= 15) {
        onRecordUsageSeconds(app, unsavedSecondsRef.current);
        unsavedSecondsRef.current = 0;
      }
    }, 1000);

    const hintTimer = window.setTimeout(() => {
      setShowExternalHint(true);
      setIsLoading(false);
    }, 4500);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
      window.clearInterval(tickId);
      window.clearTimeout(hintTimer);
      if (unsavedSecondsRef.current > 0) {
        onRecordUsageSeconds(app, unsavedSecondsRef.current);
        unsavedSecondsRef.current = 0;
      }
    };
  }, [app?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!app) return null;

  const mins = String(Math.floor(elapsedDisplay / 60)).padStart(2, '0');
  const secs = String(elapsedDisplay % 60).padStart(2, '0');

  return (
    <div
      className="fixed inset-0 z-[60] flex flex-col bg-white"
      role="dialog"
      aria-modal="true"
      aria-label={`${app.name} in-app viewer`}
    >
      <header className="pt-safe flex items-center justify-between gap-2 px-3 min-h-[60px] bg-white border-b border-slate-200 text-[#0f172a] shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <AppLogo
            name={app.name}
            logoUrl={app.logoUrl}
            logoGradient={app.logoGradient}
            size="sm"
            onClick={() =>
              onZoomLogo({
                name: app.name,
                logoUrl: app.logoUrl,
                logoGradient: app.logoGradient,
                subtitle: `LCC: ${app.channelHandle}`,
              })
            }
          />
          <div className="min-w-0">
            <h2 className="font-bold text-sm text-[#0f172a] leading-tight">{app.name}</h2>
            <p className="text-[11px] text-slate-600 font-sans tabular-nums">
              {mins}:{secs}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setIsLoading(true);
              setReloadKey((k) => k + 1);
            }}
            aria-label="Reload"
            className="p-2 text-[#0f172a] hover:bg-slate-100 rounded-lg active:scale-95 transition-all inline-flex items-center justify-center cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => onShare(app)}
            aria-label="Share App Link"
            className="p-2 text-[#0f172a] hover:bg-slate-100 rounded-lg active:scale-95 transition-all inline-flex items-center justify-center cursor-pointer"
          >
            <Share2 className="h-4 w-4" />
          </button>

          {!isOfficial && (
            <button
              type="button"
              onClick={() => onReport(app)}
              aria-label="Report App"
              className="p-2 text-slate-700 hover:text-red-600 hover:bg-red-50 rounded-lg active:scale-95 transition-all inline-flex items-center justify-center cursor-pointer"
            >
              <Flag className="h-4 w-4" />
            </button>
          )}

          <a
            href={app.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open in New Tab"
            className="h-9 w-9 sm:w-auto sm:px-3.5 rounded-full autoplay-btn flex items-center justify-center gap-1.5 text-xs font-bold whitespace-nowrap"
          >
            <ExternalLink className="h-4 w-4" />
            <span className="hidden md:inline">Open in New Tab</span>
          </a>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-all active:scale-95 inline-flex items-center justify-center cursor-pointer"
          >
            <X className="h-5 w-5" strokeWidth={2.4} />
          </button>
        </div>
      </header>

      {showExternalHint && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 bg-amber-50 border-b border-amber-200 text-amber-900 text-xs shrink-0">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600" />
            <span>If this site blocks embedding via X-Frame-Options, tap Open in New Tab.</span>
          </div>
          <button
            type="button"
            onClick={() => setShowExternalHint(false)}
            className="underline font-medium cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="relative flex-1 w-full bg-white overflow-hidden">
        {isLoading && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-white text-[#0f172a]">
            <Loader2 className="h-7 w-7 animate-spin text-[#0284c7]" />
            <p className="text-sm font-medium">Loading {app.name}...</p>
          </div>
        )}
        <iframe
          key={`${app.id}-${reloadKey}`}
          src={app.url}
          title={app.name}
          onLoad={() => setIsLoading(false)}
          className="h-full w-full border-0"
          allow="clipboard-read; clipboard-write; fullscreen; microphone; camera"
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-downloads"
        />
      </div>
    </div>
  );
}
