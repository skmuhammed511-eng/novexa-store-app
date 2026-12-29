import { BADGE_SHEETS, BadgeDefinition, MONETIZED_BADGE_ASSET } from '../data/badges';

interface BadgeSvgProps {
  badge: BadgeDefinition;
  /** Optional explicit pixel size (used in Owner Studio showcase). When omitted, scales proportionally to parent font-size at 1.05em. */
  size?: number;
  className?: string;
  title?: string;
}

/**
 * Renders an exact original badge sliced via CSS positioning from the uploaded sprite sheets.
 * ZERO recoloring, filtering, redrawing, or white color-key removal — white artwork stays 100% intact.
 * Sheet 2/3/4 use a circular CSS mask (border-radius: 50%; overflow: hidden);
 * Sheet 1 keeps its transparent background so scalloped wavy seals (#6–#10) never clip.
 */
export function BadgeSvg({ badge, size, className = '', title }: BadgeSvgProps) {
  const sheet = BADGE_SHEETS[badge.sheet];
  const [cropX, cropY, cropSize] = badge.crop;

  const boxStyle = size
    ? { width: `${size}px`, height: `${size}px`, contain: 'layout size' as const }
    : { width: '1.05em', height: '1.05em', contain: 'layout size' as const };

  const imgStyle = {
    width: `${(sheet.width / cropSize) * 100}%`,
    height: `${(sheet.height / cropSize) * 100}%`,
    left: `${(-cropX / cropSize) * 100}%`,
    top: `${(-cropY / cropSize) * 100}%`,
    maxWidth: 'none',
    maxHeight: 'none',
  };

  return (
    <span
      role="img"
      title={title || `#${badge.id} ${badge.name} (${badge.thresholdLabel} supporters)`}
      aria-label={title || `${badge.name} (${badge.thresholdLabel} supporters)`}
      style={boxStyle}
      className={`relative inline-block shrink-0 overflow-hidden select-none align-middle leading-none ${
        sheet.circularMask ? 'rounded-full' : ''
      } ${className}`}
    >
      <img
        src={sheet.src}
        alt=""
        aria-hidden="true"
        width={sheet.width}
        height={sheet.height}
        loading="eager"
        decoding="sync"
        draggable={false}
        style={imgStyle}
        className="absolute block pointer-events-none select-none object-cover"
      />
    </span>
  );
}

interface MonetizedBadgeProps {
  /** Optional explicit pixel size. When omitted, scales proportionally to parent font-size at 1.05em. */
  size?: number;
  className?: string;
  title?: string;
}

/**
 * Standalone Monetized Creator Badge ('M' + Crown).
 * Uses a circular CSS mask so checkered outer corners are cleanly clipped while silver 'M', pearls, and crown stay 100% intact.
 */
export function MonetizedBadge({ size, className = '', title }: MonetizedBadgeProps) {
  const [cropX, cropY, cropSize] = MONETIZED_BADGE_ASSET.crop;

  const boxStyle = size
    ? { width: `${size}px`, height: `${size}px`, contain: 'layout size' as const }
    : { width: '1.05em', height: '1.05em', contain: 'layout size' as const };

  const imgStyle = {
    width: `${(MONETIZED_BADGE_ASSET.width / cropSize) * 100}%`,
    height: `${(MONETIZED_BADGE_ASSET.height / cropSize) * 100}%`,
    left: `${(-cropX / cropSize) * 100}%`,
    top: `${(-cropY / cropSize) * 100}%`,
    maxWidth: 'none',
    maxHeight: 'none',
  };

  return (
    <span
      role="img"
      title={title || MONETIZED_BADGE_ASSET.name}
      aria-label={title || MONETIZED_BADGE_ASSET.name}
      style={boxStyle}
      className={`relative inline-block shrink-0 rounded-full overflow-hidden select-none align-middle leading-none ${className}`}
    >
      <img
        src={MONETIZED_BADGE_ASSET.src}
        alt=""
        aria-hidden="true"
        width={MONETIZED_BADGE_ASSET.width}
        height={MONETIZED_BADGE_ASSET.height}
        loading="eager"
        decoding="sync"
        draggable={false}
        style={imgStyle}
        className="absolute block pointer-events-none select-none object-cover"
      />
    </span>
  );
}

export const OFFICIAL_DTC_VIP_BADGE_SRC =
  '/assets/aistudio/file_0000000068a0920b9736bfa572d592bc_4621f72c.png';

interface OfficialDtcVipBadgeProps {
  /** Optional explicit pixel size. When omitted, scales proportionally to parent font-size at 1.15em. */
  size?: number;
  className?: string;
  title?: string;
}

/**
 * Exclusive uploaded VIP Crown Badge reserved strictly for the official Novexar DTC / Novixia DTC channel.
 * Original artwork is preserved untouched — only a circular CSS mask removes outer white corners cleanly.
 */
export function OfficialDtcVipBadge({
  size,
  className = '',
  title = 'Official Novexar DTC VIP Badge',
}: OfficialDtcVipBadgeProps) {
  const boxStyle = size
    ? { width: `${size}px`, height: `${size}px`, contain: 'layout size' as const }
    : { width: '1.15em', height: '1.15em', contain: 'layout size' as const };

  return (
    <span
      role="img"
      title={title}
      aria-label={title}
      style={boxStyle}
      className={`relative inline-block shrink-0 rounded-full overflow-hidden select-none align-middle leading-none ${className}`}
    >
      <img
        src={OFFICIAL_DTC_VIP_BADGE_SRC}
        alt=""
        aria-hidden="true"
        loading="eager"
        decoding="sync"
        draggable={false}
        className="w-full h-full block object-cover scale-[1.04] pointer-events-none select-none"
      />
    </span>
  );
}

interface ChannelBadgesProps {
  badge?: BadgeDefinition | null;
  monetized?: boolean;
  officialDtc?: boolean;
  size?: number;
  className?: string;
}

/**
 * Renders the exclusive official DTC VIP crown badge, verification badge, and/or standalone Monetization ('M' + Crown) badge
 * with a clean balanced gap matching the channel name's vertical height.
 */
export function ChannelBadges({
  badge,
  monetized,
  officialDtc,
  size,
  className = '',
}: ChannelBadgesProps) {
  if (!badge && !monetized && !officialDtc) return null;
  return (
    <span className={`inline-flex items-center gap-[0.3em] shrink-0 leading-none ${className}`}>
      {officialDtc && <OfficialDtcVipBadge size={size} />}
      {badge && <BadgeSvg badge={badge} size={size} />}
      {monetized && <MonetizedBadge size={size} />}
    </span>
  );
}
