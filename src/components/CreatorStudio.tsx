import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowLeft,
  Award,
  BarChart3,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  Flag,
  ImagePlus,
  LayoutDashboard,
  Lock,
  Pencil,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  Wallet,
  X,
} from 'lucide-react';
import {
  ALL_BADGES,
  BADGE_STAGES,
  BadgeStageNumber,
  getHighestBadge,
} from '../data/badges';
import { Translations } from '../i18n/translations';
import { APPEALS_EMAIL } from '../lib/firebase';
import { isSafeHttpUrl, normalizeExternalUrl, novexStoreService } from '../services/novexStoreService';
import {
  APP_CATEGORIES,
  AppCategory,
  areAllGuidelinesClean,
  areAllGuidelinesViolated,
  Channel,
  ChannelAppeal,
  checkReservedBrandName,
  GUIDELINE_LABELS,
  isOfficialCompanyDtcChannel,
  NewAppInput,
  RESERVED_BRAND_ERROR,
  StoreApp,
} from '../types/store';
import { AppLogo } from './AppLogo';
import { BadgeSvg, ChannelBadges, MonetizedBadge } from './BadgeSvg';
import { StudioInitialTab } from './ChannelPage';
import { ImageCropperModal } from './ImageCropperModal';
import { MonetizationFlowModal } from './MonetizationFlowModal';

interface CreatorStudioProps {
  t: Translations;
  channel: Channel;
  apps: StoreApp[];
  appeals: ChannelAppeal[];
  initialTab?: StudioInitialTab;
  onBack: () => void;
  onOpenPublicChannel: (channelId: string) => void;
  onPublishApp: (input: NewAppInput, options?: { initialStatus?: 'pending' | 'approved' }) => Promise<void>;
  isOfficialStudio?: boolean;
  isOwnerAuthenticated?: boolean;
  onTogglePublicCounts: (channelId: string, show: boolean) => Promise<void>;
  onUpdateChannelLogo: (channelId: string, logoUrl: string) => Promise<void>;
  onUpdateChannelDetails: (
    channelId: string,
    patch: { name: string; description: string; logoUrl: string }
  ) => Promise<void>;
  onActivatePartner: (channelId: string) => Promise<void>;
  onResetMonetizationTest?: (channelId: string) => Promise<void>;
  onSubmitAppeal: (
    input: Omit<ChannelAppeal, 'id' | 'status' | 'createdAt'>
  ) => Promise<void>;
  onToast: (msg: string) => void;
}

type StudioTab = StudioInitialTab;

export function CreatorStudio({
  t,
  channel,
  apps,
  appeals,
  initialTab = 'dashboard',
  onBack,
  onOpenPublicChannel,
  onPublishApp,
  isOfficialStudio = false,
  isOwnerAuthenticated = false,
  onTogglePublicCounts,
  onUpdateChannelDetails,
  onActivatePartner,
  onResetMonetizationTest,
  onSubmitAppeal,
  onToast,
}: CreatorStudioProps) {
  const [tab, setTab] = useState<StudioTab>(initialTab);

  // Publish App / Game form state (inside Create tab)
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [category, setCategory] = useState<AppCategory>('Tools');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Dedicated Edit Channel modal state (ONLY place to edit Channel Logo, Name, Description)
  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState(channel.name);
  const [editDesc, setEditDesc] = useState(channel.description);
  const [editLogo, setEditLogo] = useState(channel.logoUrl);
  const [editError, setEditError] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const [badgeFilter, setBadgeFilter] = useState<'all' | 'unlocked' | BadgeStageNumber>('all');

  // Appeal chat form state (shown when auto-suspended)
  const [appealReason, setAppealReason] = useState('False Violation / Policy Cleared');
  const [appealMessage, setAppealMessage] = useState('');
  const [sendingAppeal, setSendingAppeal] = useState(false);

  // Universal Cropper state
  const [cropState, setCropState] = useState<{
    file: File;
    target: 'app-logo' | 'channel-logo';
  } | null>(null);

  // Interactive 2-step Monetization Flow + Owner DTC Reset confirmation modal
  const [monetizeFlowOpen, setMonetizeFlowOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [resettingTest, setResettingTest] = useState(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const openEditChannel = () => {
    setEditName(channel.name);
    setEditDesc(channel.description);
    setEditLogo(channel.logoUrl);
    setEditError('');
    setEditOpen(true);
  };

  const exemptBrandCheck = Boolean(
    isOwnerAuthenticated || isOfficialStudio || channel.isOfficial || isOfficialCompanyDtcChannel(channel)
  );

  const handleSaveEditChannel = async (e: FormEvent) => {
    e.preventDefault();
    setEditError('');
    if (!editName.trim()) {
      setEditError('Channel name is required.');
      return;
    }
    if (!exemptBrandCheck && checkReservedBrandName(editName)) {
      setEditError(RESERVED_BRAND_ERROR);
      return;
    }
    setSavingEdit(true);
    try {
      await onUpdateChannelDetails(channel.id, {
        name: editName.trim(),
        description: editDesc.trim(),
        logoUrl: editLogo.trim(),
      });
      setEditOpen(false);
    } finally {
      setSavingEdit(false);
    }
  };

  const channelApps = useMemo(
    () => apps.filter((a) => a.channelId === channel.id),
    [apps, channel.id]
  );

  const myAppeals = useMemo(
    () => appeals.filter((a) => a.channelId === channel.id),
    [appeals, channel.id]
  );

  const totalAutoPlays = useMemo(
    () => Math.max(channel.totalAutoPlays, channelApps.reduce((s, a) => s + a.autoPlays, 0)),
    [channel.totalAutoPlays, channelApps]
  );
  const uniqueAutoPlays = useMemo(() => {
    const set = new Set<string>();
    channelApps.forEach((a) => (a.uniqueAutoPlayUsers || []).forEach((u) => set.add(u)));
    return set.size;
  }, [channelApps]);
  const totalUsageMinutes = useMemo(() => {
    const secs = Math.max(
      channel.totalUsageSeconds || 0,
      channelApps.reduce((s, a) => s + (a.usageSeconds || 0), 0)
    );
    return Math.round(secs / 60);
  }, [channel.totalUsageSeconds, channelApps]);

  const highestBadge = getHighestBadge(channel.supporters);
  const isCompanyDtc = isOfficialCompanyDtcChannel(channel);
  const allGuidelinesClean = isCompanyDtc ? true : areAllGuidelinesClean(channel.guidelines);
  const allGuidelinesViolated = isCompanyDtc ? false : areAllGuidelinesViolated(channel.guidelines);
  // IMPORTANT: Reflect persisted monetization state directly — never silently auto-demonetize
  const isMonetized = Boolean(channel.monetized);

  // Exact 3 Progress Criteria + 5 Guidelines (fulfilled cleanly for official company DTC channel)
  const critSupporters = isCompanyDtc ? true : channel.supporters >= 300;
  const critAutoPlays = isCompanyDtc
    ? true
    : uniqueAutoPlays >= 1000 || totalAutoPlays >= 3000;
  const critUsageTime = isCompanyDtc ? true : totalUsageMinutes >= 1200;
  const allCriteriaMet =
    critSupporters && critAutoPlays && critUsageTime && allGuidelinesClean && !allGuidelinesViolated;

  const handleUploadAppLogo = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !file.type.startsWith('image/')) return;
    setCropState({ file, target: 'app-logo' });
  };

  const handleUploadEditChannelLogo = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !file.type.startsWith('image/')) return;
    setCropState({ file, target: 'channel-logo' });
  };

  const handlePublish = async (e: FormEvent) => {
    e.preventDefault();
    const norm = normalizeExternalUrl(url);
    if (
      !name.trim() ||
      !norm.startsWith('https://') ||
      !isSafeHttpUrl(norm) ||
      description.trim().length < 10
    ) {
      onToast('Provide App Name, a valid https:// website URL, and a short description.');
      return;
    }
    setSubmitting(true);
    try {
      const status = isOfficialStudio || channel.isOfficial ? 'approved' : 'pending';
      await onPublishApp(
        {
          name,
          url: norm,
          logoUrl,
          category,
          description,
          channelId: channel.id,
          channelName: channel.name,
          channelHandle: channel.handle,
        },
        { initialStatus: status }
      );
      setName('');
      setUrl('');
      setLogoUrl('');
      setDescription('');
      onToast(
        status === 'approved'
          ? 'Published live on Novexa Store!'
          : 'Submitted! Pending Owner approval.'
      );
      setTab('dashboard');
    } catch {
      onToast('Could not submit app to Firestore.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendAppeal = async (e: FormEvent) => {
    e.preventDefault();
    if (!appealMessage.trim()) return;
    setSendingAppeal(true);
    try {
      await onSubmitAppeal({
        channelId: channel.id,
        channelName: channel.name,
        channelHandle: channel.handle,
        ownerEmail: channel.ownerEmail,
        deviceId: channel.deviceId || novexStoreService.getOrCreateDeviceId(),
        reason: appealReason,
        message: appealMessage.trim(),
      });
      setAppealMessage('');
      onToast(`Appeal sent to ${APPEALS_EMAIL}!`);
    } finally {
      setSendingAppeal(false);
    }
  };

  return (
    <div className="space-y-5 pb-4">
      <ImageCropperModal
        open={Boolean(cropState)}
        file={cropState?.file || null}
        title={
          cropState?.target === 'channel-logo'
            ? 'Crop & Resize Channel Logo'
            : 'Crop & Resize App Logo'
        }
        onCancel={() => setCropState(null)}
        onConfirm={(dataUrl) => {
          const target = cropState?.target;
          setCropState(null);
          if (target === 'app-logo') {
            setLogoUrl(dataUrl);
          } else if (target === 'channel-logo') {
            setEditLogo(dataUrl);
          }
        }}
      />

      {/* Dedicated Edit Channel Modal — ONLY place to edit Channel Logo */}
      {editOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Edit Channel"
          onClick={() => setEditOpen(false)}
        >
          <div
            className="w-full sm:max-w-md max-h-[90dvh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-white border border-slate-300 shadow-2xl overflow-hidden animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 px-4 py-3.5 border-b border-slate-200">
              <h2 className="font-bold text-base text-[#0f172a]">Edit Channel</h2>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                aria-label="Close Edit Channel"
                className="p-2 shrink-0 text-[#0f172a] hover:bg-slate-100 rounded-lg active:scale-95 transition-all inline-flex items-center justify-center cursor-pointer"
              >
                <X className="h-5 w-5" strokeWidth={2.2} />
              </button>
            </div>

            <form
              onSubmit={(e) => void handleSaveEditChannel(e)}
              className="flex-1 overflow-y-auto p-5 space-y-4 pb-safe"
            >
              <div className="flex flex-col items-center gap-3">
                <AppLogo
                  name={editName || channel.name}
                  logoUrl={editLogo}
                  logoGradient={channel.logoGradient}
                  size="xl"
                  shape="circle"
                />
                <label className="py-2 px-4 rounded-full secondary-btn text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
                  <ImagePlus className="h-4 w-4 text-[#0266b8]" />
                  Change Channel Logo
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleUploadEditChannelLogo}
                    className="sr-only"
                  />
                </label>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Channel Name *</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => {
                    setEditName(e.target.value);
                    if (editError) setEditError('');
                  }}
                  className="w-full min-h-[48px] px-4 rounded-xl border border-slate-300 bg-white text-sm text-[#0f172a]"
                />
                {editError && (
                  <p className="text-xs font-semibold text-rose-600 pt-0.5">{editError}</p>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Description / Bio</label>
                <textarea
                  rows={3}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  placeholder="Describe your studio..."
                  className="w-full p-3.5 rounded-xl border border-slate-300 bg-white text-sm text-[#0f172a] resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={savingEdit}
                className="autoplay-btn w-full min-h-[48px] rounded-full font-bold text-sm cursor-pointer disabled:opacity-60"
              >
                {savingEdit ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Clean Compact Studio Header — NO scattered logo edit icon! */}
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Store"
            className="p-2 -ml-1 shrink-0 text-[#0f172a] hover:bg-slate-100 rounded-lg active:scale-95 transition-all inline-flex items-center justify-center cursor-pointer"
          >
            <ArrowLeft className="h-5 w-5" strokeWidth={2.2} />
          </button>
          <AppLogo
            name={channel.name}
            logoUrl={channel.logoUrl}
            logoGradient={channel.logoGradient}
            size="sm"
            shape="circle"
          />
          <div className="min-w-0">
            <h1 className="flex items-center gap-[0.35em] font-bold text-base sm:text-lg text-[#0f172a] leading-tight min-w-0">
              <span className="truncate">{channel.name}</span>
              <ChannelBadges
                badge={highestBadge}
                monetized={isMonetized}
                officialDtc={isCompanyDtc}
                className="shrink-0"
              />
            </h1>
            <p className="font-sans font-semibold text-xs text-[#0266b8] truncate">
              LCC: {channel.handle}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onOpenPublicChannel(channel.id)}
          className="secondary-btn h-[38px] px-3.5 rounded-full text-xs inline-flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
        >
          {t.publicLabel}
          <ExternalLink className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Auto-Suspend Notice & Appeal Chat */}
      {channel.suspended && (
        <section className="surface-card rounded-2xl p-5 border-red-300 bg-red-50 space-y-4">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-full bg-red-600 text-white flex items-center justify-center shrink-0">
              <AlertOctagon className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-bold text-base text-[#0f172a]">
                Channel Auto-Suspended — Appeal to {APPEALS_EMAIL}
              </h2>
              <p className="text-xs sm:text-sm text-slate-700 mt-1">
                All 5 community guidelines currently have active warnings or flags. Submit an appeal
                below for review.
              </p>
            </div>
          </div>

          <form onSubmit={handleSendAppeal} className="space-y-3">
            <input
              type="text"
              value={appealReason}
              onChange={(e) => setAppealReason(e.target.value)}
              placeholder="Appeal reason"
              className="w-full min-h-[46px] px-4 rounded-xl border border-slate-300 bg-white text-sm text-[#0f172a]"
            />
            <textarea
              required
              rows={3}
              value={appealMessage}
              onChange={(e) => setAppealMessage(e.target.value)}
              placeholder={`Explain why ${channel.handle} should be restored (${APPEALS_EMAIL})...`}
              className="w-full p-3.5 rounded-xl border border-slate-300 bg-white text-sm text-[#0f172a] resize-none"
            />
            <button
              type="submit"
              disabled={sendingAppeal}
              className="w-full min-h-[48px] rounded-full bg-red-600 hover:bg-red-700 text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              {sendingAppeal ? 'Submitting Appeal...' : `Submit Appeal to ${APPEALS_EMAIL}`}
            </button>
          </form>

          {myAppeals.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-red-200">
              <p className="text-xs font-bold text-slate-700">Appeal History</p>
              {myAppeals.map((apl) => (
                <div
                  key={apl.id}
                  className="p-3 rounded-xl bg-white border border-slate-200 space-y-1 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#0f172a]">{apl.reason}</span>
                    <span className="font-bold uppercase text-[#0266b8]">{apl.status}</span>
                  </div>
                  <p className="text-slate-600">{apl.message}</p>
                  {apl.ownerNote && (
                    <p className="text-emerald-700 font-medium">Owner Note: {apl.ownerNote}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 1. STUDIO DASHBOARD (Clean Overview + Edit Channel Button) */}
      {tab === 'dashboard' && (
        <div className="space-y-4">
          <div className="surface-card rounded-2xl p-5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <AppLogo
                name={channel.name}
                logoUrl={channel.logoUrl}
                logoGradient={channel.logoGradient}
                size="md"
                shape="circle"
              />
              <div className="min-w-0">
                <h2 className="font-bold text-base text-[#0f172a] leading-snug">{channel.name}</h2>
                <p className="text-xs text-slate-600 font-medium">{channel.category}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={openEditChannel}
              className="install-btn h-[40px] px-4 rounded-full text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Pencil className="h-3.5 w-3.5" />
              {t.editChannelLabel}
            </button>
          </div>

          <div className={`grid gap-2.5 ${channel.isOfficial ? 'grid-cols-2' : 'grid-cols-3'}`}>
            {!channel.isOfficial && (
              <div className="surface-card rounded-2xl p-3.5 text-center">
                <p className="text-[11px] font-medium text-slate-600">Supporters</p>
                <p className="font-sans text-lg font-bold text-pink-700 tabular-nums mt-0.5">
                  {channel.supporters.toLocaleString()}
                </p>
              </div>
            )}
            <div className="surface-card rounded-2xl p-3.5 text-center">
              <p className="text-[11px] font-medium text-slate-600">Plays</p>
              <p className="font-sans text-lg font-bold text-[#0266b8] tabular-nums mt-0.5">
                {totalAutoPlays.toLocaleString()}
              </p>
            </div>
            <div className="surface-card rounded-2xl p-3.5 text-center">
              <p className="text-[11px] font-medium text-slate-600">Releases</p>
              <p className="font-sans text-lg font-bold text-emerald-700 tabular-nums mt-0.5">
                {channelApps.length}
              </p>
            </div>
          </div>

          <div className="surface-card rounded-2xl p-4 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="font-bold text-sm text-[#0f172a]">Show Public Play Counts</p>
              <p className="text-xs text-slate-600 mt-0.5">Hidden by default on public cards.</p>
            </div>
            <button
              type="button"
              onClick={() => void onTogglePublicCounts(channel.id, !channel.showPublicCounts)}
              className={`py-2 px-4 rounded-full font-bold text-xs flex items-center gap-1.5 shrink-0 cursor-pointer border-[1.5px] shadow-sm transition-all active:scale-95 ${
                channel.showPublicCounts
                  ? 'bg-emerald-700 border-emerald-900 text-white'
                  : 'secondary-btn'
              }`}
            >
              {channel.showPublicCounts ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
              {channel.showPublicCounts ? 'Shown' : 'Hidden'}
            </button>
          </div>

          <section className="surface-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-bold text-base text-[#0f172a]">Your Releases</h3>
              <button
                type="button"
                onClick={() => setTab('create')}
                className="py-1.5 px-3.5 rounded-full autoplay-btn text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Publish
              </button>
            </div>
            {channelApps.length === 0 ? (
              <p className="text-sm text-slate-500 py-4 text-center">
                No apps published yet. Tap the center <strong>+ Create</strong> button below to
                publish your first app or game.
              </p>
            ) : (
              channelApps.map((app) => (
                <div
                  key={app.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <AppLogo
                      name={app.name}
                      logoUrl={app.logoUrl}
                      logoGradient={app.logoGradient}
                      size="sm"
                      shape="square"
                    />
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-[#0f172a] leading-snug">{app.name}</p>
                      <p className="text-xs text-slate-600 tabular-nums">{app.category}</p>
                    </div>
                  </div>
                  <span
                    className={`text-xs font-bold capitalize px-3 py-1 rounded-full shrink-0 ${
                      app.status === 'approved'
                        ? 'bg-emerald-700 text-white'
                        : app.status === 'rejected'
                          ? 'bg-red-600 text-white'
                          : 'bg-amber-600 text-white'
                    }`}
                  >
                    {app.status}
                  </span>
                </div>
              ))
            )}
          </section>
        </div>
      )}

      {/* 2. ANALYTICS */}
      {tab === 'analytics' && (
        <div className="space-y-4">
          <div className={`grid gap-3 ${channel.isOfficial ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3'}`}>
            {!channel.isOfficial && (
              <div className="surface-card rounded-2xl p-4">
                <p className="text-xs font-medium text-slate-600">Supporters</p>
                <p className="font-sans text-2xl font-bold text-pink-700 tabular-nums mt-1">
                  {channel.supporters.toLocaleString()}
                </p>
              </div>
            )}
            <div className="surface-card rounded-2xl p-4">
              <p className="text-xs font-medium text-slate-600">Auto Plays</p>
              <p className="font-sans text-2xl font-bold text-[#0266b8] tabular-nums mt-1">
                {totalAutoPlays.toLocaleString()}
              </p>
            </div>
            <div className={`surface-card rounded-2xl p-4 ${channel.isOfficial ? '' : 'col-span-2 sm:col-span-1'}`}>
              <p className="text-xs font-medium text-slate-600">Lifetime Usage</p>
              <p className="font-sans text-2xl font-bold text-emerald-700 tabular-nums mt-1">
                {(totalUsageMinutes / 60).toFixed(1)}h
              </p>
            </div>
          </div>

          <section className="surface-card rounded-2xl p-5 space-y-3">
            <h2 className="font-bold text-base text-[#0f172a]">
              Release Performance ({channelApps.length})
            </h2>
            {channelApps.length === 0 ? (
              <p className="text-sm text-slate-500 py-4 text-center">
                No apps published yet. Tap the center <strong>+ Create</strong> tab to submit your
                first web app or game.
              </p>
            ) : (
              channelApps.map((app) => (
                <div
                  key={app.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <AppLogo
                      name={app.name}
                      logoUrl={app.logoUrl}
                      logoGradient={app.logoGradient}
                      size="sm"
                      shape="square"
                    />
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-[#0f172a] leading-snug">{app.name}</p>
                      <p className="text-xs text-slate-600 tabular-nums">
                        {app.autoPlays} plays · {Math.round((app.usageSeconds || 0) / 60)}m usage
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-xs font-bold capitalize px-3 py-1 rounded-full shrink-0 ${
                      app.status === 'approved'
                        ? 'bg-emerald-700 text-white'
                        : app.status === 'rejected'
                          ? 'bg-red-600 text-white'
                          : 'bg-amber-600 text-white'
                    }`}
                  >
                    {app.status}
                  </span>
                </div>
              ))
            )}
          </section>
        </div>
      )}

      {/* 3. CREATE TAB (Dedicated Publish App / Game Form) */}
      {tab === 'create' && (
        <form onSubmit={handlePublish} className="surface-card rounded-2xl p-5 space-y-4">
          <div>
            <h2 className="font-bold text-lg text-[#0f172a]">Publish App or Game</h2>
            <p className="text-xs text-slate-600 mt-1">
              Requires a valid{' '}
              <span className="font-sans font-semibold text-[#0266b8]">https://</span> URL.{' '}
              {isOfficialStudio || channel.isOfficial
                ? 'Official channel apps publish live immediately with no approval required.'
                : 'Submissions stay pending until approved by the Owner.'}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <AppLogo name={name || 'App'} logoUrl={logoUrl} size="md" shape="square" />
            <div className="flex-1 flex flex-col sm:flex-row gap-2">
              <input
                type="url"
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                placeholder="App Logo URL (optional)"
                className="flex-1 min-h-[46px] px-4 rounded-xl border border-slate-300 bg-white text-sm text-[#0f172a]"
              />
              <label className="secondary-btn h-[46px] px-4 rounded-full flex items-center justify-center gap-1.5 text-xs cursor-pointer shrink-0 whitespace-nowrap">
                <ImagePlus className="h-4 w-4 text-[#0266b8]" />
                Upload & Crop
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleUploadAppLogo}
                  className="sr-only"
                />
              </label>
            </div>
          </div>

          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="App or Game Name *"
            className="w-full min-h-[48px] px-4 rounded-xl border border-slate-300 bg-white text-sm text-[#0f172a]"
          />

          <input
            type="url"
            required
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://your-web-app.com *"
            className="w-full min-h-[48px] px-4 rounded-xl border border-slate-300 bg-white text-sm text-[#0f172a]"
          />

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {APP_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`min-h-[44px] rounded-full text-xs sm:text-sm font-bold border-[1.5px] cursor-pointer transition-all active:scale-95 ${
                  category === cat
                    ? 'bg-[#0266b8] border-[#014f8f] text-white'
                    : 'secondary-btn'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <textarea
            required
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short description (min 10 chars) *"
            className="w-full p-4 rounded-xl border border-slate-300 bg-white text-sm text-[#0f172a] resize-none"
          />

          {(isOfficialStudio || channel.isOfficial) && (
            <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900">
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold">Direct Live Publish Active</p>
                <p className="text-[11px] text-emerald-800">
                  No approval needed — appears immediately in Novexa Store for all visitors.
                </p>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="autoplay-btn w-full min-h-[50px] rounded-full font-bold text-sm cursor-pointer disabled:opacity-60"
          >
            {submitting
              ? 'Publishing...'
              : isOfficialStudio || channel.isOfficial
                ? 'Publish Live Now'
                : 'Submit for Approval'}
          </button>
        </form>
      )}

      {/* 4. ACCOUNT STATUS & GUIDELINES + Badges & Unlock Milestones */}
      {tab === 'status' && (
        <div className="space-y-4">
          <section className="surface-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-bold text-base text-[#0f172a]">{t.accountStatusLabel}</h2>
              <span
                className={`text-xs font-semibold px-3 py-1 rounded-full shrink-0 ${
                  allGuidelinesClean ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'
                }`}
              >
                {allGuidelinesClean ? t.allClear : t.actionNeeded}
              </span>
            </div>
            <div className="space-y-2">
              {GUIDELINE_LABELS.map((item) => {
                const status = channel.guidelines[item.key] || 'none';
                return (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200"
                  >
                    <span className="text-xs sm:text-sm font-semibold text-[#0f172a]">
                      {item.label}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-semibold px-3 py-1 rounded-full shrink-0 ${
                        status === 'none'
                          ? 'bg-emerald-600 text-white'
                          : status === 'warning'
                            ? 'bg-amber-500 text-white'
                            : 'bg-red-600 text-white'
                      }`}
                    >
                      {status === 'none' && <ShieldCheck className="h-3.5 w-3.5" />}
                      {status === 'warning' && <AlertTriangle className="h-3.5 w-3.5" />}
                      {status === 'flag' && <Flag className="h-3.5 w-3.5" />}
                      {status === 'none'
                        ? t.statusNone
                        : status === 'warning'
                          ? t.statusWarning
                          : t.statusFlag}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Owner-Only Monetization Reset Control (STRICTLY Novexa DTC + Authenticated Owner) */}
          {isOwnerAuthenticated && isCompanyDtc && onResetMonetizationTest && (
            <section className="surface-card rounded-2xl p-4 sm:p-5 border-amber-200 bg-amber-50/60 space-y-2.5">
              <div className="space-y-0.5">
                <h3 className="font-bold text-sm text-[#0f172a]">Reset Monetization Test</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Resets <strong>{channel.name}</strong> back to unmonetized so you can re-test the
                  full 2-step Partner Program flow while keeping all eligibility checks fulfilled.
                </p>
              </div>
              <button
                type="button"
                disabled={!channel.monetized}
                onClick={() => setConfirmResetOpen(true)}
                className={`w-full sm:w-auto h-[44px] px-5 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center justify-center ${
                  channel.monetized
                    ? 'danger-btn cursor-pointer'
                    : 'bg-slate-200 border border-slate-300 text-slate-500 cursor-not-allowed'
                }`}
              >
                {channel.monetized ? 'Reset Monetization Test' : 'Already Unmonetized'}
              </button>
            </section>
          )}

          {/* Complete Badges & Unlock Milestones Showcase (Localized) */}
          <section className="surface-card rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#0f172a] flex items-center gap-2">
                  <Award className="h-5 w-5 text-indigo-600 shrink-0" />
                  {t.badgesShowcaseTitle}
                </h2>
                <p className="text-xs text-slate-600 mt-0.5 tabular-nums">{t.badgesShowcaseSub}</p>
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
                  badgeFilter === 'all' ? 'install-btn border-indigo-700/60' : 'secondary-btn'
                }`}
              >
                {t.badgesAllFilter}
              </button>
              <button
                type="button"
                onClick={() => setBadgeFilter('unlocked')}
                className={`h-[36px] px-3.5 rounded-full text-xs font-semibold border cursor-pointer transition-all active:scale-95 ${
                  badgeFilter === 'unlocked' ? 'emerald-btn border-emerald-700/60' : 'secondary-btn'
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
                    badgeFilter === st.stage ? 'autoplay-btn border-blue-700/60' : 'secondary-btn'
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
          </section>
        </div>
      )}

      {/* 5. MONETIZATION — 100% Dynamically Translated to Selected Language */}
      {tab === 'monetization' && (
        <div className="space-y-4">
          <section className="rounded-2xl bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 text-white p-5 sm:p-6 shadow-md space-y-5">
            {/* Hero Monetization Badge Unlock Notice */}
            <div className="rounded-2xl bg-white/10 border border-white/20 p-4 flex items-center gap-3.5">
              <div className="h-14 w-14 rounded-full bg-white/15 ring-2 ring-amber-300/80 flex items-center justify-center shrink-0">
                <MonetizedBadge size={46} />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-yellow-200">
                  {t.monetizedBadgeHeroTag}
                </p>
                <p className="text-sm font-bold text-white leading-snug mt-0.5">
                  {channel.monetized ? t.monetizedBadgeUnlockActive : t.monetizedBadgeUnlockTitle}
                </p>
                <p className="text-xs text-blue-100 mt-1 leading-relaxed">
                  {t.monetizedBadgeUnlockDesc}
                </p>
              </div>
            </div>

            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-bold text-lg text-white flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-yellow-300 shrink-0" />
                  {channel.monetized ? t.monetizationActiveHeading : t.monetizationReqHeading}
                </h2>
                <p className="text-xs sm:text-sm text-blue-100 mt-1 leading-relaxed">
                  {t.monetizationReqSub}
                </p>
              </div>
              <span
                className={`text-xs font-bold px-3 py-1 rounded-full shrink-0 ${
                  channel.monetized
                    ? 'bg-emerald-500 text-white'
                    : allCriteriaMet
                      ? 'bg-yellow-400 text-slate-950'
                      : 'bg-white/20 text-white border border-white/30'
                }`}
              >
                {channel.monetized ? t.active : allCriteriaMet ? t.ready : t.inProgress}
              </span>
            </div>

            <div className="space-y-4">
              <BlueProgressRow
                title={t.monetizationGoal1}
                current={isCompanyDtc ? 300 : channel.supporters}
                target={300}
                detail={
                  isCompanyDtc
                    ? '300 / 300'
                    : `${channel.supporters.toLocaleString()} / 300`
                }
                met={critSupporters}
              />
              <BlueProgressRow
                title={t.monetizationGoal2}
                current={
                  isCompanyDtc
                    ? 100
                    : Math.max(uniqueAutoPlays / 1000, totalAutoPlays / 3000) * 100
                }
                target={100}
                detail={
                  isCompanyDtc
                    ? '1,000 / 1,000 · 3,000 / 3,000'
                    : `${uniqueAutoPlays.toLocaleString()} / 1,000 · ${totalAutoPlays.toLocaleString()} / 3,000`
                }
                met={critAutoPlays}
              />
              <BlueProgressRow
                title={t.monetizationGoal3}
                current={isCompanyDtc ? 1200 : totalUsageMinutes}
                target={1200}
                detail={
                  isCompanyDtc
                    ? '1,200 / 1,200 min (20.0 / 20h)'
                    : `${totalUsageMinutes.toLocaleString()} / 1,200 min (${(totalUsageMinutes / 60).toFixed(1)} / 20h)`
                }
                met={critUsageTime}
              />
            </div>
          </section>

          <section className="surface-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-bold text-sm sm:text-base text-[#0f172a]">
                {t.guidelinesTitle5}
              </h3>
              <span
                className={`text-xs font-bold px-3 py-1 rounded-full ${
                  allGuidelinesClean ? 'bg-emerald-700 text-white' : 'bg-red-600 text-white'
                }`}
              >
                {allGuidelinesClean ? t.allClear : t.actionNeeded}
              </span>
            </div>
            <div className="space-y-2">
              {GUIDELINE_LABELS.map((item) => {
                const status = isCompanyDtc ? 'none' : channel.guidelines[item.key] || 'none';
                return (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200"
                  >
                    <span className="text-xs sm:text-sm font-semibold text-[#0f172a]">
                      {item.label}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-bold px-3 py-1 rounded-full shrink-0 ${
                        status === 'none'
                          ? 'bg-emerald-700 text-white'
                          : status === 'warning'
                            ? 'bg-amber-600 text-white'
                            : 'bg-red-600 text-white'
                      }`}
                    >
                      {status === 'none' && <ShieldCheck className="h-3.5 w-3.5" />}
                      {status === 'warning' && <AlertTriangle className="h-3.5 w-3.5" />}
                      {status === 'flag' && <Flag className="h-3.5 w-3.5" />}
                      {status === 'none'
                        ? t.statusNone
                        : status === 'warning'
                          ? t.statusWarning
                          : t.statusFlag}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {channel.monetized ? (
            <div className="emerald-btn w-full min-h-[50px] px-5 rounded-full text-sm flex items-center justify-center gap-2.5">
              <MonetizedBadge size={24} />
              <span>{t.monetizationActiveBtn}</span>
            </div>
          ) : (
            <button
              type="button"
              disabled={!allCriteriaMet}
              onClick={() => setMonetizeFlowOpen(true)}
              className={`w-full min-h-[50px] px-5 rounded-full font-semibold text-sm inline-flex items-center justify-center gap-2 ${
                allCriteriaMet
                  ? 'install-btn cursor-pointer'
                  : 'bg-slate-200 border border-slate-300 text-slate-500 cursor-not-allowed'
              }`}
            >
              {t.monetizationApplyNow}
            </button>
          )}
        </div>
      )}

      {/* Interactive 2-Step Monetization Flow + Celebration Screen */}
      <MonetizationFlowModal
        open={monetizeFlowOpen}
        channel={channel}
        allCriteriaMet={allCriteriaMet}
        isCompanyDtc={isCompanyDtc}
        onClose={() => setMonetizeFlowOpen(false)}
        onConfirmJoin={onActivatePartner}
        onBackToChannel={(channelId) => {
          setMonetizeFlowOpen(false);
          onOpenPublicChannel(channelId);
        }}
      />

      {/* Owner-Only Reset Monetization Confirmation Modal */}
      {confirmResetOpen && onResetMonetizationTest && (
        <div
          className="fixed inset-0 z-[80] bg-black/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Reset Monetization Test"
          onClick={() => setConfirmResetOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 shadow-2xl p-5 space-y-4 animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1.5">
              <h3 className="font-bold text-base text-[#0f172a]">Reset Monetization Test?</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                This will remove the active <strong>M</strong> badge, <strong>Join</strong> button,
                and <strong>Joiners</strong> tab from <strong>{channel.name}</strong> so you can
                test the 2-step Partner flow again.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="secondary-btn h-[44px] rounded-full text-xs sm:text-sm font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={resettingTest}
                onClick={async () => {
                  setResettingTest(true);
                  try {
                    await onResetMonetizationTest(channel.id);
                    setConfirmResetOpen(false);
                  } finally {
                    setResettingTest(false);
                  }
                }}
                className="danger-btn h-[44px] rounded-full text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-60"
              >
                {resettingTest ? 'Resetting...' : 'Reset'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5-Tab Creator Studio Bottom Navigation Bar with Prominent Centered + Create Tab */}
      <nav
        aria-label="Creator Studio navigation"
        className="fixed bottom-0 inset-x-0 z-40 pb-safe bg-white border-t border-slate-300 shadow-[0_-2px_8px_rgba(15,23,42,0.06)]"
      >
        <div className="mx-auto max-w-6xl grid grid-cols-5">
          <StudioNavButton
            active={tab === 'dashboard'}
            label={t.studioLabel}
            Icon={LayoutDashboard}
            onClick={() => {
              setTab('dashboard');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
          <StudioNavButton
            active={tab === 'analytics'}
            label={t.analyticsLabel}
            Icon={BarChart3}
            onClick={() => {
              setTab('analytics');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
          {/* Centered prominent + Create tab for publishing apps/games */}
          <button
            type="button"
            onClick={() => {
              setTab('create');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            aria-label="Create and publish app"
            className="min-h-[62px] px-1 flex flex-col items-center justify-center gap-0.5 cursor-pointer active:scale-95 transition-transform"
          >
            <span
              className={`h-9 w-9 rounded-full flex items-center justify-center shadow-sm transition-colors ${
                tab === 'create'
                  ? 'bg-[#0266b8] text-white ring-2 ring-[#0266b8]/30'
                  : 'bg-slate-900 text-white hover:bg-[#0266b8]'
              }`}
            >
              <Plus className="h-5 w-5" strokeWidth={2.6} />
            </span>
            <span
              className={`text-[11px] leading-tight truncate max-w-full ${
                tab === 'create' ? 'text-[#0266b8] font-bold' : 'text-slate-700 font-semibold'
              }`}
            >
              {t.createLabel}
            </span>
          </button>
          <StudioNavButton
            active={tab === 'status'}
            label={t.statusLabel}
            Icon={ShieldCheck}
            onClick={() => {
              setTab('status');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
          <StudioNavButton
            active={tab === 'monetization'}
            label={t.monetizeLabel}
            Icon={Wallet}
            onClick={() => {
              setTab('monetization');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </div>
      </nav>
    </div>
  );
}

function StudioNavButton({
  active,
  label,
  Icon,
  onClick,
}: {
  active: boolean;
  label: string;
  Icon: typeof LayoutDashboard;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative min-h-[62px] px-1 flex flex-col items-center justify-center gap-1 transition-colors active:scale-95 cursor-pointer ${
        active ? 'text-[#0266b8] font-bold' : 'text-slate-600 font-semibold hover:text-[#0f172a]'
      }`}
    >
      {active && (
        <span
          aria-hidden="true"
          className="absolute top-0 h-[3px] w-8 rounded-b-full bg-[#0266b8]"
        />
      )}
      <Icon className="h-5 w-5 shrink-0" />
      <span className="text-[11px] leading-tight text-center">{label}</span>
    </button>
  );
}

function BlueProgressRow({
  title,
  current,
  target,
  detail,
  met,
}: {
  title: string;
  current: number;
  target: number;
  detail: string;
  met: boolean;
}) {
  const pct = Math.min(100, Math.max(0, Math.round((current / target) * 100)));
  return (
    <div className="space-y-1.5 bg-white/10 rounded-xl p-3.5 border border-white/20">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs sm:text-sm font-bold text-white flex items-center gap-1.5">
          {met && <CheckCircle2 className="h-4 w-4 text-emerald-300 shrink-0" />}
          {title}
        </span>
        <span className="font-sans text-xs font-bold text-white tabular-nums shrink-0">
          {pct}%
        </span>
      </div>
      <div className="h-2.5 w-full rounded-full bg-white/25 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${
            met ? 'bg-emerald-400' : 'bg-white'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="text-[11px] text-blue-100 tabular-nums">{detail}</p>
    </div>
  );
}
