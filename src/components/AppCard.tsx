import { useRef, useState } from 'react';
import {
  Globe,
  Lock,
  Play,
  Share2,
  Star,
  Users,
  X,
} from 'lucide-react';
import { getHighestBadge } from '../data/badges';
import {
  Channel,
  getVisibilityLabel,
  isOfficialCompanyDtcChannel,
  StoreApp,
} from '../types/store';
import { getAppRatingSummary } from '../utils/analyticsUtils';
import { AppLogo } from './AppLogo';
import { ChannelBadges } from './BadgeSvg';
import { LogoZoomTarget } from './LogoZoomModal';

interface AppCardProps {
  app: StoreApp;
  channel?: Channel;
  isSaved: boolean;
  autoPlayLabel: string;
  featuredLabel?: string;
  onAutoPlay: (app: StoreApp) => void;
  onToggleSave: (appId: string) => void;
  onShare: (app: StoreApp) => void;
  onReport: (app: StoreApp) => void;
  onOpenChannel: (channelId: string) => void;
  onOpenAppDetail?: (app: StoreApp) => void;
  onOpenLccPopup?: (channel: Channel) => void;
  onZoomLogo: (target: LogoZoomTarget) => void;
}

const LONG_PRESS_MS = 450;

/**
 * Crisp bookmark ribbon SVG with a razor-sharp 5-point star centered squarely inside the body.
 * High-contrast in both unsaved (outline) and saved (solid white ribbon + emerald star) states.
 */
export function SaveStarIcon({
  saved,
  className = 'h-[19px] w-[19px]',
  starColor,
}: {
  saved: boolean;
  className?: string;
  starColor?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M6 4.75A2.25 2.25 0 0 1 8.25 2.5h7.5A2.25 2.25 0 0 1 18 4.75v16.19a.75.75 0 0 1-1.2.6L12 17.95l-4.8 3.59a.75.75 0 0 1-1.2-.6V4.75Z"
        fill={saved ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth={saved ? 1.2 : 1.9}
        strokeLinejoin="round"
      />
      <path
        d="M12 6.2l1.22 2.48 2.74.4-1.98 1.93.47 2.73L12 12.45l-2.45 1.29.47-2.73-1.98-1.93 2.74-.4L12 6.2Z"
        fill={saved ? starColor || '#047857' : 'none'}
        stroke={saved ? starColor || '#047857' : 'currentColor'}
        strokeWidth={saved ? 0.5 : 1.4}
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function AppCard({
  app,
  channel,
  isSaved,
  autoPlayLabel,
  featuredLabel = 'Featured Spotlight',
  onAutoPlay,
  onToggleSave,
  onShare,
  onOpenChannel,
  onOpenAppDetail,
  onOpenLccPopup,
  onZoomLogo,
}: AppCardProps) {
  const badge = channel ? getHighestBadge(channel.supporters) : null;
  const isMonetized = Boolean(channel?.monetized);
  const visibility = app.visibility || 'public';
  const ratingSummary = getAppRatingSummary(app);

  const [quickPreviewOpen, setQuickPreviewOpen] = useState(false);
  const pressTimerRef = useRef<number | null>(null);
  const longPressedRef = useRef(false);
  const touchMovedRef = useRef(false);

  const clearPressTimer = () => {
    if (pressTimerRef.current !== null) {
      window.clearTimeout(pressTimerRef.current);
      pressTimerRef.current = null;
    }
  };

  const handlePressStart = () => {
    longPressedRef.current = false;
    touchMovedRef.current = false;
    clearPressTimer();
    pressTimerRef.current = window.setTimeout(() => {
      longPressedRef.current = true;
      setQuickPreviewOpen(true);
    }, LONG_PRESS_MS);
  };

  const handlePressEnd = () => {
    clearPressTimer();
  };

  const handleCardClick = () => {
    if (longPressedRef.current) {
      longPressedRef.current = false;
      return;
    }
    if (onOpenAppDetail) {
      onOpenAppDetail(app);
    } else {
      onAutoPlay(app);
    }
  };

  return (
    <>
      <article
        onClick={handleCardClick}
        onContextMenu={(e) => {
          e.preventDefault();
          setQuickPreviewOpen(true);
        }}
        onTouchStart={handlePressStart}
        onTouchEnd={handlePressEnd}
        onTouchCancel={handlePressEnd}
        onTouchMove={() => {
          touchMovedRef.current = true;
          clearPressTimer();
        }}
        onMouseDown={(e) => {
          if (e.button === 0) handlePressStart();
        }}
        onMouseUp={handlePressEnd}
        onMouseLeave={handlePressEnd}
        className="surface-card rounded-2xl p-4 flex flex-col justify-between gap-4 cursor-pointer select-none hover:border-slate-300 transition-all active:scale-[0.99]"
      >
        <div className="space-y-2.5">
          {(app.pinned || visibility !== 'public') && (
            <div className="flex items-center justify-between gap-2">
              {app.pinned ? (
                <p className="text-[11px] font-semibold text-[#0284c7] tracking-wide uppercase">
                  {featuredLabel}
                </p>
              ) : (
                <span />
              )}
              {visibility !== 'public' && (
                <span
                  className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                    visibility === 'private'
                      ? 'bg-slate-100 border-slate-300 text-slate-700'
                      : 'bg-sky-50 border-sky-200 text-[#0266b8]'
                  }`}
                >
                  {visibility === 'private' ? (
                    <Lock className="h-2.5 w-2.5" />
                  ) : (
                    <Users className="h-2.5 w-2.5" />
                  )}
                  {getVisibilityLabel(visibility)}
                </span>
              )}
            </div>
          )}

          {/* Clean Play Store–style Header: Large Logo + Large Bold Name + LCC Handle ONLY */}
          <div className="flex items-center gap-3.5">
            <div
              onClick={(e) => e.stopPropagation()}
              className="shrink-0"
            >
              <AppLogo
                name={app.name}
                logoUrl={app.logoUrl}
                logoGradient={app.logoGradient}
                size="lg"
                className="h-[68px] w-[68px] rounded-[18px]"
                onClick={() =>
                  onZoomLogo({
                    name: app.name,
                    logoUrl: app.logoUrl,
                    logoGradient: app.logoGradient,
                    subtitle: `LCC: ${app.channelHandle}`,
                  })
                }
              />
            </div>

            <div className="min-w-0 flex-1 flex flex-col justify-center gap-1">
              <h3 className="font-bold text-[18px] text-[#0f172a] leading-tight line-clamp-1">
                {app.name}
              </h3>

              {/* Clickable LCC studio handle with inline badges */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (channel && onOpenLccPopup) {
                    onOpenLccPopup(channel);
                  } else {
                    onOpenChannel(app.channelId);
                  }
                }}
                className="inline-flex items-center gap-[0.35em] text-[13px] font-semibold text-[#0284c7] hover:underline cursor-pointer max-w-full w-fit"
              >
                <span className="truncate font-sans">LCC: {app.channelHandle}</span>
                <ChannelBadges
                  badge={badge}
                  monetized={isMonetized}
                  officialDtc={isOfficialCompanyDtcChannel(channel)}
                />
              </button>

              {/* Average Star Rating & Review Count */}
              <p className="inline-flex items-center gap-1 text-[12px] text-slate-600 font-medium tabular-nums">
                {ratingSummary.count > 0 ? (
                  <>
                    <span className="font-bold text-[#0f172a]">
                      {ratingSummary.average.toFixed(1)}
                    </span>
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500 shrink-0" />
                    <span className="text-slate-400">·</span>
                    <span>
                      {ratingSummary.count} {ratingSummary.count === 1 ? 'review' : 'reviews'}
                    </span>
                  </>
                ) : (
                  <span className="text-slate-500">No ratings yet</span>
                )}
              </p>
            </div>
          </div>
        </div>

        {/* Clean Bottom Action Row: Left = Share & Save/Star, Right = Auto Play */}
        <div
          className="flex items-center justify-between gap-2.5 pt-0.5"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onShare(app)}
              aria-label="Share app link"
              className="h-[42px] w-[42px] shrink-0 rounded-full secondary-btn inline-flex items-center justify-center cursor-pointer active:scale-95 transition-all"
            >
              <Share2 className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => onToggleSave(app.id)}
              aria-label={isSaved ? 'Remove from Saved' : 'Save & Star App'}
              className={`h-[42px] w-[42px] shrink-0 rounded-full inline-flex items-center justify-center border shadow-sm transition-all active:scale-95 cursor-pointer ${
                isSaved
                  ? 'bg-gradient-to-br from-emerald-500 to-emerald-700 border-emerald-800/50 text-white shadow-[0_4px_12px_-2px_rgba(5,150,105,0.45)]'
                  : 'secondary-btn text-slate-700 hover:text-emerald-700'
              }`}
            >
              <SaveStarIcon saved={isSaved} className="h-[20px] w-[20px]" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onAutoPlay(app)}
            className="autoplay-btn min-w-[138px] sm:min-w-[148px] h-[42px] px-5 rounded-full font-semibold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-all active:scale-95"
          >
            <Play className="h-3.5 w-3.5 fill-current shrink-0" />
            <span className="truncate">{autoPlayLabel}</span>
          </button>
        </div>
      </article>

      {/* Long-Press Quick Preview Bottom Sheet (shows description, visibility & quick actions) */}
      {quickPreviewOpen && (
        <div
          className="fixed inset-0 z-[80] bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Preview ${app.name}`}
          onClick={() => setQuickPreviewOpen(false)}
        >
          <div
            className="w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 shadow-2xl p-5 space-y-4 animate-slide-up pb-safe"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <AppLogo
                  name={app.name}
                  logoUrl={app.logoUrl}
                  logoGradient={app.logoGradient}
                  size="md"
                  className="rounded-2xl shrink-0"
                />
                <div className="min-w-0">
                  <h3 className="font-bold text-base text-[#0f172a] leading-snug truncate">
                    {app.name}
                  </h3>
                  <p className="font-sans text-xs font-semibold text-[#0284c7] truncate">
                    LCC: {app.channelHandle}
                  </p>
                  <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                    <Globe className="h-3 w-3 shrink-0" />
                    {app.category} · {app.isPaid ? 'Paid' : 'Free'} · {getVisibilityLabel(visibility)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setQuickPreviewOpen(false)}
                aria-label="Close preview"
                className="p-1.5 rounded-full text-slate-600 hover:bg-slate-100 cursor-pointer shrink-0"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-sm text-slate-700 leading-relaxed max-h-40 overflow-y-auto thin-scrollbar">
              {app.description}
            </p>

            <div className="grid grid-cols-2 gap-2.5">
              {onOpenAppDetail && (
                <button
                  type="button"
                  onClick={() => {
                    setQuickPreviewOpen(false);
                    onOpenAppDetail(app);
                  }}
                  className="secondary-btn h-[46px] px-4 rounded-full text-xs sm:text-sm font-semibold cursor-pointer"
                >
                  Open Details
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setQuickPreviewOpen(false);
                  onAutoPlay(app);
                }}
                className={`autoplay-btn h-[46px] px-4 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  onOpenAppDetail ? '' : 'col-span-2'
                }`}
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                {autoPlayLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
