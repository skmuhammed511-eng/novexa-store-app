import { Loader2, RefreshCw, WifiOff } from 'lucide-react';
import { NovexBrandLogo } from './AppLogo';

interface OfflineScreenProps {
  title?: string;
  subtitle?: string;
  isChecking?: boolean;
  onRetry?: () => void;
}

/**
 * Full-screen offline view shown ONLY when genuinely offline (navigator.onLine === false
 * continuously for 3s + failed same-origin check).
 */
export function OfflineScreen({
  title = 'No Internet Connection',
  subtitle = 'No internet connection detected. Turn on Wi-Fi or mobile data to use online features of Novexa Store.',
  isChecking = false,
  onRetry,
}: OfflineScreenProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[90] flex flex-col bg-gradient-to-b from-[#0b1324] via-[#12203d] to-[#0b1324] text-white select-none overflow-hidden"
    >
      {/* Locked Brand Header with comfortable safe-area top spacing */}
      <div className="pt-header-safe px-4 border-b border-white/10">
        <div className="mx-auto max-w-6xl flex items-center gap-2.5">
          <NovexBrandLogo size="sm" />
          <span className="font-extrabold text-[18px] sm:text-[21px] tracking-[-0.02em] text-red-500 leading-none whitespace-nowrap">
            Novexa Store
          </span>
        </div>
      </div>

      {/* Centered Offline Card with Retry Now button */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-3xl bg-white/[0.06] border border-white/15 backdrop-blur-md p-8 sm:p-10 text-center space-y-6 shadow-2xl">
          {/* Large Wi-Fi Off + Mobile Network Signal Off Icons */}
          <div className="flex items-center justify-center gap-5">
            <div className="h-24 w-24 rounded-3xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center shadow-inner">
              <WifiOff className="h-12 w-12 text-sky-300" strokeWidth={1.9} />
            </div>

            <div className="h-24 w-24 rounded-3xl bg-rose-500/15 border border-rose-400/30 flex items-center justify-center shadow-inner">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.9}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-12 w-12 text-rose-300"
                aria-hidden="true"
              >
                <path d="M2 20h.01" />
                <path d="M7 20v-4" />
                <path d="M12 20v-8" opacity="0.45" />
                <path d="M17 20V8" opacity="0.35" />
                <path d="M22 20V4" opacity="0.25" />
                <path d="m3 3 18 18" className="text-rose-400" stroke="currentColor" />
              </svg>
            </div>
          </div>

          <div className="space-y-2.5">
            <h1 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-white">
              {title}
            </h1>
            <p className="text-sm sm:text-[15px] text-slate-300 leading-relaxed">{subtitle}</p>
          </div>

          {onRetry && (
            <button
              type="button"
              disabled={isChecking}
              onClick={onRetry}
              className="autoplay-btn h-[48px] px-7 mx-auto rounded-full text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
            >
              {isChecking ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              <span>{isChecking ? 'Checking...' : 'Retry Now'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
