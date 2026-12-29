import { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, X } from 'lucide-react';
import { getHighestBadge } from '../data/badges';
import { Channel, isOfficialCompanyDtcChannel } from '../types/store';
import { AppLogo } from './AppLogo';
import { ChannelBadges } from './BadgeSvg';

export interface LccPopupTarget {
  channel: Channel;
  /** Hide the View Channel button when opened from inside that channel's own page */
  hideViewChannel?: boolean;
}

interface LccHandlePopupProps {
  target: LccPopupTarget | null;
  onClose: () => void;
  onViewChannel: (channelId: string) => void;
  onCopyText: (text: string, msg: string) => void;
}

/**
 * Compact floating LCC Handle Quick-Popup.
 * Appears smoothly in the upper-middle of the current screen without navigating away.
 */
export function LccHandlePopup({
  target,
  onClose,
  onViewChannel,
  onCopyText,
}: LccHandlePopupProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
  }, [target?.channel.id]);

  useEffect(() => {
    if (!target) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [target, onClose]);

  if (!target) return null;

  const { channel, hideViewChannel = false } = target;
  const highestBadge = getHighestBadge(channel.supporters);
  const isMonetized = Boolean(channel.monetized);
  const isOfficialDtc = isOfficialCompanyDtcChannel(channel);
  const handleCopyText = channel.handle;

  const handleCopy = () => {
    onCopyText(handleCopyText, `Copied ${handleCopyText}`);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-[90] bg-black/35 flex items-start justify-center px-4 pt-[14vh] sm:pt-[16vh]"
      role="dialog"
      aria-modal="true"
      aria-label={`LCC handle details for ${channel.name}`}
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 shadow-2xl p-4 sm:p-5 space-y-4 animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Channel Summary Header */}
        <div className="flex items-start gap-3">
          <AppLogo
            name={channel.name}
            logoUrl={channel.logoUrl}
            logoGradient={channel.logoGradient}
            size="md"
            shape="circle"
            className="shrink-0"
          />
          <div className="min-w-0 flex-1 pt-0.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <h3 className="font-bold text-base text-[#0f172a] leading-snug truncate">
                {channel.name}
              </h3>
              <ChannelBadges
                badge={highestBadge}
                monetized={isMonetized}
                officialDtc={isOfficialDtc}
                size={20}
                className="shrink-0"
              />
            </div>
            <p className="text-xs font-medium text-slate-500 mt-0.5">
              {channel.isOfficial ? 'Official Channel' : channel.category}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close handle popup"
            className="p-1.5 -mr-1 -mt-1 text-slate-500 hover:text-[#0f172a] hover:bg-slate-100 rounded-lg transition-colors cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" strokeWidth={2.2} />
          </button>
        </div>

        {/* Short Channel Description */}
        {channel.description && (
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-2">
            {channel.description}
          </p>
        )}

        {/* Copyable LCC Handle Box */}
        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            LCC Handle
          </p>
          <div className="flex items-center gap-2 p-2 pl-3 rounded-xl bg-slate-50 border border-slate-200">
            <span className="flex-1 min-w-0 font-sans text-sm font-semibold text-[#0266b8] truncate">
              LCC: {channel.handle}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className={`h-9 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-all active:scale-95 ${
                copied
                  ? 'bg-emerald-600 text-white'
                  : 'bg-white border border-slate-300 text-[#0f172a] hover:bg-slate-100'
              }`}
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* View Channel Button — Hidden when already inside this channel's page */}
        {!hideViewChannel && (
          <button
            type="button"
            onClick={() => {
              onClose();
              onViewChannel(channel.id);
            }}
            className="install-btn w-full h-[44px] rounded-full text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <ExternalLink className="h-4 w-4" />
            <span>View Channel</span>
          </button>
        )}
      </div>
    </div>
  );
}
