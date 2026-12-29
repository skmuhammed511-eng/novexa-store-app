import { Bookmark, Flag, Play, Share2, Star } from 'lucide-react';
import { getHighestBadge } from '../data/badges';
import {
  Channel,
  isOfficialCompanyDtcChannel,
  StoreApp,
} from '../types/store';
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

function formatCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, '')}k`;
  return String(n);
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
  onReport,
  onOpenChannel,
  onOpenAppDetail,
  onOpenLccPopup,
  onZoomLogo,
}: AppCardProps) {
  const badge = channel ? getHighestBadge(channel.supporters) : null;
  const isOfficial = Boolean(channel?.isOfficial);
  const isMonetized = Boolean(channel?.monetized);
  // Privacy rule: Hide play/view counts on public cards BY DEFAULT unless creator enables it
  const showCounts = Boolean(channel?.showPublicCounts);

  return (
    <article className="surface-card rounded-2xl p-4 flex flex-col justify-between gap-4">
      <div className="space-y-3">
        {app.pinned && (
          <p className="text-[11px] font-semibold text-[#0284c7] tracking-wide uppercase">
            {featuredLabel}
          </p>
        )}

        <div className="flex items-start gap-3.5">
          <AppLogo
            name={app.name}
            logoUrl={app.logoUrl}
            logoGradient={app.logoGradient}
            size="lg"
            onClick={() =>
              onZoomLogo({
                name: app.name,
                logoUrl: app.logoUrl,
                logoGradient: app.logoGradient,
                subtitle: `LCC: ${app.channelHandle}`,
              })
            }
          />
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-base text-[#0f172a] leading-snug line-clamp-1">
              {onOpenAppDetail ? (
                <button
                  type="button"
                  onClick={() => onOpenAppDetail(app)}
                  className="text-left hover:text-[#0266b8] hover:underline cursor-pointer truncate max-w-full block"
                >
                  {app.name}
                </button>
              ) : (
                app.name
              )}
            </h3>

            {/* Clickable LCC studio license tag — opens quick popup with copy & View Channel */}
            <button
              type="button"
              onClick={() => {
                if (channel && onOpenLccPopup) {
                  onOpenLccPopup(channel);
                } else {
                  onOpenChannel(app.channelId);
                }
              }}
              className="mt-0.5 inline-flex items-center gap-[0.35em] text-xs font-semibold text-[#0284c7] hover:underline cursor-pointer max-w-full"
            >
              <span className="truncate font-sans">LCC: {app.channelHandle}</span>
              <ChannelBadges
                badge={badge}
                monetized={isMonetized}
                officialDtc={isOfficialCompanyDtcChannel(channel)}
              />
            </button>

            <div className="flex flex-wrap items-center gap-x-1.5 text-xs text-slate-600 mt-1 tabular-nums">
              <span>{app.category}</span>
              {showCounts && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{formatCompact(app.autoPlays)} plays</span>
                </>
              )}
            </div>
          </div>
        </div>

        <p className="text-sm text-slate-700 leading-relaxed line-clamp-2">{app.description}</p>
      </div>

      {/* Sleek, symmetrical tactile pill action row */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onAutoPlay(app)}
          className="autoplay-btn flex-1 min-w-0 h-[42px] px-4 rounded-full font-semibold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-all active:scale-95"
        >
          <Play className="h-3.5 w-3.5 fill-current shrink-0" />
          <span className="truncate">{autoPlayLabel}</span>
        </button>

        {/* Save & Star icon */}
        <button
          type="button"
          onClick={() => onToggleSave(app.id)}
          aria-label={isSaved ? 'Remove from Saved' : 'Save & Star App'}
          className={`relative h-[42px] w-[42px] shrink-0 rounded-full inline-flex items-center justify-center border shadow-sm transition-all active:scale-95 cursor-pointer ${
            isSaved
              ? 'bg-gradient-to-br from-amber-400 via-amber-500 to-orange-500 border-amber-600/70 text-white shadow-[0_4px_12px_-2px_rgba(245,158,11,0.45)]'
              : 'secondary-btn'
          }`}
        >
          <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-current opacity-35' : ''}`} />
          <Star className={`h-2.5 w-2.5 absolute ${isSaved ? 'fill-current' : ''}`} />
        </button>

        {/* Share App Link */}
        <button
          type="button"
          onClick={() => onShare(app)}
          aria-label="Share app link"
          className="h-[42px] w-[42px] shrink-0 rounded-full secondary-btn inline-flex items-center justify-center cursor-pointer"
        >
          <Share2 className="h-4 w-4" />
        </button>

        {/* Report App — hidden on protected Official Channel apps */}
        {!isOfficial && (
          <button
            type="button"
            onClick={() => onReport(app)}
            aria-label="Report app"
            className="h-[42px] w-[42px] shrink-0 rounded-full secondary-btn inline-flex items-center justify-center text-slate-700 hover:text-red-600 cursor-pointer"
          >
            <Flag className="h-4 w-4" />
          </button>
        )}
      </div>
    </article>
  );
}
