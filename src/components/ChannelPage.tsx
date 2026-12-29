import { useMemo, useState } from 'react';
import {
  AlertOctagon,
  ArrowLeft,
  Award,
  BarChart3,
  Check,
  Copy,
  Info,
  Lock,
  Mail,
  MoreVertical,
  Share2,
  ShieldCheck,
} from 'lucide-react';
import {
  ALL_BADGES,
  BADGE_STAGES,
  BadgeStageNumber,
  getHighestBadge,
} from '../data/badges';
import { Translations } from '../i18n/translations';
import { OWNER_EMAIL } from '../lib/firebase';
import { buildChannelShareUrl } from '../services/novexStoreService';
import {
  areAllGuidelinesClean,
  Channel,
  isOfficialCompanyDtcChannel,
  StoreApp,
} from '../types/store';
import { AppCard } from './AppCard';
import { AppLogo } from './AppLogo';
import { BadgeSvg, ChannelBadges, MonetizedBadge } from './BadgeSvg';
import { LogoZoomTarget } from './LogoZoomModal';

export type StudioInitialTab = 'dashboard' | 'analytics' | 'create' | 'status' | 'monetization';

interface ChannelPageProps {
  t: Translations;
  channel: Channel;
  apps: StoreApp[];
  allChannels: Channel[];
  currentUserId: string;
  savedAppIds: string[];
  isOwnerOfChannel: boolean;
  onBack: () => void;
  onToggleSupport: (channel: Channel) => void;
  onOpenStudio: (initialTab?: StudioInitialTab) => void;
  onAutoPlay: (app: StoreApp) => void;
  onToggleSave: (appId: string) => void;
  onShareApp: (app: StoreApp) => void;
  onReportApp: (app: StoreApp) => void;
  onZoomLogo: (target: LogoZoomTarget) => void;
  onCopyText: (text: string, msg: string) => void;
}

type ChannelTab = 'home' | 'apps' | 'games' | 'about';

export function ChannelPage({
  t,
  channel,
  apps,
  allChannels,
  currentUserId,
  savedAppIds,
  isOwnerOfChannel,
  onBack,
  onToggleSupport,
  onOpenStudio,
  onAutoPlay,
  onToggleSave,
  onShareApp,
  onReportApp,
  onZoomLogo,
  onCopyText,
}: ChannelPageProps) {
  const [tab, setTab] = useState<ChannelTab>('home');
  const [menuOpen, setMenuOpen] = useState(false);
  const [badgeFilter, setBadgeFilter] = useState<'all' | 'unlocked' | BadgeStageNumber>('all');

  const isSupported = channel.supportedBy?.includes(currentUserId) || false;
  const highestBadge = getHighestBadge(channel.supporters);
  const approvedChannelApps = useMemo(
    () => apps.filter((a) => a.channelId === channel.id && a.status === 'approved'),
    [apps, channel.id]
  );
  const toolApps = approvedChannelApps.filter((a) => a.category !== 'Games');
  const gameApps = approvedChannelApps.filter((a) => a.category === 'Games');

  const channelLink = buildChannelShareUrl(channel);

  const allClean = areAllGuidelinesClean(channel.guidelines);
  const isMonetized = Boolean(channel.monetized && allClean);
  const showContactEmail =
    Boolean(channel.ownerEmail) && channel.ownerEmail.toLowerCase() !== OWNER_EMAIL.toLowerCase();

  const handleShareChannel = async () => {
    setMenuOpen(false);
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${channel.name} (${channel.handle})`,
          text: channel.description,
          url: channelLink,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    onCopyText(channelLink, 'Link Copied!');
  };

  return (
    <div className="space-y-4">
      {/* Compact top navigation row */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          aria-label={t.backToStore}
          className="p-2 -ml-1 text-[#0f172a] hover:bg-slate-100 rounded-lg active:scale-95 transition-all inline-flex items-center justify-center cursor-pointer"
        >
          <ArrowLeft className="h-5 w-5" strokeWidth={2.2} />
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Channel options"
            className="p-2 -mr-1 text-[#0f172a] hover:bg-slate-100 rounded-lg active:scale-95 transition-all inline-flex items-center justify-center cursor-pointer"
          >
            <MoreVertical className="h-5 w-5" strokeWidth={2.2} />
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-[44px] z-30 w-52 rounded-xl bg-white border border-slate-200 shadow-2xl p-1.5 space-y-1">
              <button
                type="button"
                onClick={handleShareChannel}
                className="w-full min-h-[44px] px-3 rounded-lg hover:bg-slate-50 flex items-center gap-2.5 text-sm font-medium text-[#0f172a] cursor-pointer"
              >
                <Share2 className="h-4 w-4" />
                {t.shareChannel}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onCopyText(channelLink, 'Link Copied!');
                }}
                className="w-full min-h-[44px] px-3 rounded-lg hover:bg-slate-50 flex items-center gap-2.5 text-sm font-medium text-[#0f172a] cursor-pointer"
              >
                <Copy className="h-4 w-4" />
                {t.copyLink}
              </button>
            </div>
          )}
        </div>
      </div>

      {channel.suspended && !isOwnerOfChannel ? (
        <div className="surface-card rounded-2xl p-8 text-center space-y-3">
          <div className="mx-auto h-14 w-14 rounded-full bg-red-600 text-white flex items-center justify-center">
            <AlertOctagon className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-bold text-[#0f172a]">Channel Suspended</h1>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            {channel.name} ({channel.handle}) is temporarily suspended while pending community
            guideline review.
          </p>
        </div>
      ) : (
        <>
          {/* Clean, Open Channel Profile Header — NO heavy outer border box */}
          <section className="pt-1 pb-2 space-y-4">
            <div className="flex items-center gap-4">
              <AppLogo
                name={channel.name}
                logoUrl={channel.logoUrl}
                logoGradient={channel.logoGradient}
                size="xl"
                shape="circle"
                onClick={() =>
                  onZoomLogo({
                    name: channel.name,
                    logoUrl: channel.logoUrl,
                    logoGradient: channel.logoGradient,
                    subtitle: channel.handle,
                    shape: 'circle',
                  })
                }
              />
              <div className="min-w-0 flex-1">
                <h1 className="flex items-center gap-[0.35em] text-[22px] sm:text-2xl font-bold text-[#0f172a] leading-tight min-w-0">
                  <span className="truncate">{channel.name}</span>
                  <ChannelBadges
                    badge={highestBadge}
                    monetized={isMonetized}
                    officialDtc={isOfficialCompanyDtcChannel(channel)}
                    className="shrink-0"
                  />
                </h1>
                <p className="font-sans font-semibold text-sm text-[#0266b8] mt-0.5 truncate">
                  LCC: {channel.handle}
                  {channel.isOfficial ? ' · Official' : ''}
                </p>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5 tabular-nums">
                  {!channel.isOfficial && (
                    <>
                      <strong className="font-semibold text-[#0f172a]">
                        {channel.supporters.toLocaleString()}
                      </strong>{' '}
                      {t.supportersLabel.toLowerCase()} ·{' '}
                    </>
                  )}
                  {approvedChannelApps.length} {t.releasesLabel.toLowerCase()}
                </p>
              </div>
            </div>

            {/* Single Clean Horizontal Action Row */}
            <div className="grid grid-cols-2 gap-3">
              {isOwnerOfChannel ? (
                <>
                  {/* Owner view: Left = Analytics, Right = Account Status (cannot support own channel) */}
                  <button
                    type="button"
                    onClick={() => onOpenStudio('analytics')}
                    className="secondary-btn h-[46px] px-4 rounded-full text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <BarChart3 className="h-4 w-4 shrink-0" />
                    <span className="truncate">{t.analyticsLabel}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenStudio('status')}
                    className="install-btn h-[46px] px-4 rounded-full text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <ShieldCheck className="h-4 w-4 shrink-0" />
                    <span className="truncate">{t.accountStatusLabel}</span>
                  </button>
                </>
              ) : (
                <>
                  {/* Visitor view: Left = About, Right = Support / SUPPORTED */}
                  <button
                    type="button"
                    onClick={() => setTab('about')}
                    className="secondary-btn h-[46px] px-4 rounded-full text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Info className="h-4 w-4 shrink-0" />
                    <span className="truncate">{t.about}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleSupport(channel)}
                    className={`h-[46px] px-4 text-sm font-semibold rounded-full inline-flex items-center justify-center gap-1.5 cursor-pointer border transition-all active:scale-95 whitespace-nowrap ${
                      isSupported
                        ? 'bg-gradient-to-r from-rose-700 to-pink-800 hover:brightness-105 border-pink-950/50 text-white shadow-[0_6px_16px_-4px_rgba(190,24,93,0.45)]'
                        : 'bg-gradient-to-r from-pink-500 via-rose-500 to-rose-600 hover:brightness-105 border-pink-700/50 text-white shadow-[0_6px_16px_-4px_rgba(244,63,94,0.45)]'
                    }`}
                  >
                    {isSupported && <Check className="h-4 w-4 stroke-[3] shrink-0" />}
                    <span>{isSupported ? t.supported : t.support}</span>
                  </button>
                </>
              )}
            </div>
          </section>

          {/* Flat, Minimal Underlined Tab Bar (NO pill outer box) */}
          <div className="flex items-center border-b border-gray-200 -mx-1">
            {(
              [
                { id: 'home', label: t.home },
                { id: 'apps', label: t.apps },
                { id: 'games', label: t.games },
                { id: 'about', label: t.about },
              ] as { id: ChannelTab; label: string }[]
            ).map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex-1 py-3 px-2 text-sm font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'border-[#0266b8] text-[#0266b8] font-bold'
                      : 'border-transparent text-slate-600 hover:text-[#0f172a]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {tab === 'home' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-1">
              {approvedChannelApps.length === 0 ? (
                <div className="sm:col-span-2 lg:col-span-3 surface-card rounded-2xl p-8 text-center text-sm text-slate-500">
                  {t.noAppsYet}
                </div>
              ) : (
                approvedChannelApps.map((app) => (
                  <AppCard
                    key={app.id}
                    app={app}
                    channel={allChannels.find((c) => c.id === app.channelId)}
                    isSaved={savedAppIds.includes(app.id)}
                    autoPlayLabel={t.autoPlay}
                    onAutoPlay={onAutoPlay}
                    onToggleSave={onToggleSave}
                    onShare={onShareApp}
                    onReport={onReportApp}
                    onOpenChannel={() => {}}
                    onZoomLogo={onZoomLogo}
                  />
                ))
              )}
            </div>
          )}

          {tab === 'apps' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-1">
              {toolApps.length === 0 ? (
                <div className="sm:col-span-2 lg:col-span-3 surface-card rounded-2xl p-8 text-center text-sm text-slate-500">
                  {t.noAppsYet}
                </div>
              ) : (
                toolApps.map((app) => (
                  <AppCard
                    key={app.id}
                    app={app}
                    channel={channel}
                    isSaved={savedAppIds.includes(app.id)}
                    autoPlayLabel={t.autoPlay}
                    onAutoPlay={onAutoPlay}
                    onToggleSave={onToggleSave}
                    onShare={onShareApp}
                    onReport={onReportApp}
                    onOpenChannel={() => {}}
                    onZoomLogo={onZoomLogo}
                  />
                ))
              )}
            </div>
          )}

          {tab === 'games' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-1">
              {gameApps.length === 0 ? (
                <div className="sm:col-span-2 lg:col-span-3 surface-card rounded-2xl p-8 text-center text-sm text-slate-500">
                  {t.noGamesYet}
                </div>
              ) : (
                gameApps.map((app) => (
                  <AppCard
                    key={app.id}
                    app={app}
                    channel={channel}
                    isSaved={savedAppIds.includes(app.id)}
                    autoPlayLabel={t.autoPlay}
                    onAutoPlay={onAutoPlay}
                    onToggleSave={onToggleSave}
                    onShare={onShareApp}
                    onReport={onReportApp}
                    onOpenChannel={() => {}}
                    onZoomLogo={onZoomLogo}
                  />
                ))
              )}
            </div>
          )}

          {/* Clean Public About Tab — NO 150-Badge Showcase for public viewers */}
          {tab === 'about' && (
            <section className="space-y-4 pt-1">
              <div className="surface-card rounded-2xl p-5 space-y-4">
                <div>
                  <h2 className="text-base font-bold text-[#0f172a]">{t.descriptionLabel}</h2>
                  <p className="text-sm text-slate-700 leading-relaxed mt-1.5">
                    {channel.description || '—'}
                  </p>
                </div>

                {/* Channel URL + Copy */}
                <div className="space-y-1.5 pt-2 border-t border-slate-200">
                  <p className="text-xs font-bold text-slate-600">{t.channelUrlLabel}</p>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <p className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-slate-100 border border-slate-300 text-xs font-sans text-[#0f172a] break-all">
                      {channelLink}
                    </p>
                    <button
                      type="button"
                      onClick={() => onCopyText(channelLink, 'Link Copied!')}
                      className="secondary-btn h-[42px] px-4 rounded-full text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      {t.copyLink}
                    </button>
                  </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-200">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-[11px] font-medium text-slate-500">{t.joinedLabel}</p>
                    <p className="font-sans text-sm font-bold text-[#0f172a] mt-0.5 tabular-nums">
                      {new Date(channel.joinDate).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-[11px] font-medium text-slate-500">
                      {t.totalReleasesLabel}
                    </p>
                    <p className="font-sans text-sm font-bold text-[#0f172a] mt-0.5 tabular-nums">
                      {approvedChannelApps.length}
                    </p>
                  </div>
                  {!channel.isOfficial && (
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 col-span-2 sm:col-span-1">
                      <p className="text-[11px] font-medium text-slate-500">{t.supportersLabel}</p>
                      <p className="font-sans text-sm font-bold text-pink-700 mt-0.5 tabular-nums">
                        {channel.supporters.toLocaleString()}
                      </p>
                    </div>
                  )}
                </div>

                {/* Monetization Status — ONLY displayed if monetized */}
                {isMonetized && (
                  <div className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-700 text-white flex items-center gap-2.5 shadow-sm">
                    <MonetizedBadge size={24} />
                    <span className="text-sm font-semibold">{t.monetizedChannelLabel}</span>
                  </div>
                )}

                {/* Contact / Support Info (only if provided and not protected OWNER_EMAIL) */}
                {showContactEmail && (
                  <div className="pt-2 border-t border-slate-200 flex items-center gap-2 text-xs text-slate-700">
                    <Mail className="h-4 w-4 text-[#0266b8] shrink-0" />
                    <span className="font-sans font-medium break-all">{channel.ownerEmail}</span>
                  </div>
                )}
              </div>

              {/* Monetization Badge Info Card — Localized to viewer's selected language */}
              <div className="rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 text-white p-4 sm:p-5 shadow-md flex items-center gap-3.5">
                <div className="h-14 w-14 rounded-full bg-white/15 ring-2 ring-amber-300/70 flex items-center justify-center shrink-0">
                  <MonetizedBadge size={46} />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-100">
                    {t.monetizedBadgeHeroTag}
                  </p>
                  <p className="text-sm font-bold text-white leading-snug">
                    {isMonetized ? t.monetizedBadgeUnlockActive : t.monetizedBadgeUnlockTitle}
                  </p>
                  <p className="text-xs text-emerald-50/90 mt-0.5 leading-relaxed">
                    {t.monetizedBadgeUnlockDesc}
                  </p>
                </div>
              </div>

              {/* Badges & Unlock Milestones Guide — Localized */}
              <div className="surface-card rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-[#0f172a] flex items-center gap-2">
                      <Award className="h-5 w-5 text-indigo-600 shrink-0" />
                      {t.badgesShowcaseTitle}
                    </h2>
                    <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                      {t.badgesShowcaseSub}
                    </p>
                  </div>
                  <span className="text-xs font-semibold px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 shrink-0 tabular-nums">
                    {channel.supporters >= 300
                      ? ALL_BADGES.filter((b) => channel.supporters >= b.threshold).length
                      : channel.supporters >= 100
                        ? 1
                        : 0}{' '}
                    / 150 {t.badgesUnlockedWord}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setBadgeFilter('all')}
                    className={`h-[36px] px-3.5 rounded-full text-xs font-semibold border cursor-pointer transition-all active:scale-95 ${
                      badgeFilter === 'all'
                        ? 'install-btn border-indigo-700/60'
                        : 'secondary-btn'
                    }`}
                  >
                    {t.badgesAllFilter}
                  </button>
                  <button
                    type="button"
                    onClick={() => setBadgeFilter('unlocked')}
                    className={`h-[36px] px-3.5 rounded-full text-xs font-semibold border cursor-pointer transition-all active:scale-95 ${
                      badgeFilter === 'unlocked'
                        ? 'emerald-btn border-emerald-700/60'
                        : 'secondary-btn'
                    }`}
                  >
                    {t.badgesUnlockedFilter}
                  </button>
                  {BADGE_STAGES.map((st) => (
                    <button
                      key={st.stage}
                      type="button"
                      onClick={() => setBadgeFilter(st.stage)}
                      className={`h-[36px] px-3 rounded-full text-xs font-semibold border cursor-pointer transition-all active:scale-95 ${
                        badgeFilter === st.stage
                          ? 'autoplay-btn border-blue-700/60'
                          : 'secondary-btn'
                      }`}
                    >
                      {st.short}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2">
                  {(badgeFilter === 'all'
                    ? ALL_BADGES
                    : badgeFilter === 'unlocked'
                      ? ALL_BADGES.filter((b) =>
                          b.id === 1
                            ? channel.supporters >= 100
                            : channel.supporters >= 300 && channel.supporters >= b.threshold
                        )
                      : ALL_BADGES.filter((b) => b.stage === badgeFilter)
                  ).map((badge) => {
                    const unlocked =
                      badge.id === 1
                        ? channel.supporters >= 100
                        : channel.supporters >= 300 && channel.supporters >= badge.threshold;
                    return (
                      <div
                        key={badge.id}
                        className={`p-2.5 rounded-xl border flex flex-col items-center text-center gap-1.5 ${
                          unlocked
                            ? 'bg-white border-indigo-300 shadow-[0_1px_3px_rgba(79,70,229,0.12)]'
                            : 'bg-slate-50 border-slate-200 opacity-75'
                        }`}
                      >
                        <div className="relative">
                          <BadgeSvg badge={badge} size={36} />
                          {!unlocked && (
                            <span className="absolute -bottom-1 -right-1 h-4 w-4 rounded-full bg-slate-800 text-white flex items-center justify-center">
                              <Lock className="h-2.5 w-2.5" />
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] font-bold text-[#0f172a] leading-tight line-clamp-2">
                          #{badge.id} {badge.name}
                        </p>
                        <p className="font-sans text-[10px] font-semibold text-slate-500 tabular-nums">
                          {badge.thresholdLabel}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
