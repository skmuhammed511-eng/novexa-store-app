import { ChangeEvent, FormEvent, useState } from 'react';
import {
  AlertOctagon,
  ArrowLeft,
  Award,
  CheckCircle2,
  ExternalLink,
  Eye,
  Flag,
  ImagePlus,
  Inbox,
  LayoutDashboard,
  LayoutGrid,
  Link2,
  Lock,
  MessageSquare,
  Pin,
  PlusCircle,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  UserMinus,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import {
  ALL_BADGES,
  BADGE_STAGES,
  BadgeStageNumber,
  getHighestBadge,
  MONETIZED_BADGE_ASSET,
} from '../data/badges';
import { Translations } from '../i18n/translations';
import { APPEALS_EMAIL, OWNER_EMAIL } from '../lib/firebase';
import {
  isSafeHttpUrl,
  isValidMixedCaseHandle,
  normalizeExternalUrl,
  novexStoreService,
} from '../services/novexStoreService';
import {
  APP_CATEGORIES,
  AppCategory,
  AppReport,
  AppVisibility,
  areAllGuidelinesViolated,
  CHANNEL_CATEGORIES,
  Channel,
  ChannelAppeal,
  DEFAULT_GUIDELINES,
  getChannelBalanceINR,
  getCurrencyForCountry,
  getEffectiveGuidelineState,
  getVisibilityLabel,
  GUIDELINE_LABELS,
  GuidelineKey,
  GuidelineState,
  isOfficialCompanyDtcChannel,
  NewAppInput,
  OFFICIAL_LINK_TYPES,
  OfficialLink,
  OfficialLinkType,
  StoreApp,
  SupportTicket,
} from '../types/store';
import {
  convertFromINR,
  formatCurrencyAmount,
  formatINR,
  useDailyInrRates,
} from '../utils/currencyUtils';
import { AppLogo } from './AppLogo';
import { AppSelectModal, SelectFieldTrigger } from './AppPickers';
import { BadgeSvg, ChannelBadges, MonetizedBadge } from './BadgeSvg';
import { getOfficialLinkMeta, getOfficialLinkStyle, OfficialLinkIcon } from './ExploreLinksSheet';
import { ImageCropperModal } from './ImageCropperModal';

interface OwnerStudioProps {
  t: Translations;
  apps: StoreApp[];
  channels: Channel[];
  tickets: SupportTicket[];
  reports: AppReport[];
  appeals: ChannelAppeal[];
  officialLinks?: OfficialLink[];
  isUnlocked: boolean;
  onUnlock: () => void;
  onBack: () => void;
  onCreateOfficialChannel: (channel: Channel) => Promise<void>;
  onCreateOfficialLink?: (input: Omit<OfficialLink, 'id' | 'createdAt'>) => Promise<void>;
  onDeleteOfficialLink?: (linkId: string) => Promise<void>;
  onPublishApp: (
    input: NewAppInput,
    options?: { initialStatus?: 'pending' | 'approved' }
  ) => Promise<void>;
  onOpenOfficialStudio: (channelId: string) => void;
  onOpenChannel?: (channelId: string) => void;
  onOpenLccPopup?: (channel: Channel) => void;
  onApproveApp: (app: StoreApp) => Promise<void>;
  onRejectApp: (app: StoreApp) => Promise<void>;
  onDeleteApp: (appId: string) => Promise<void>;
  onPinFeaturedApp: (app: StoreApp) => Promise<void>;
  onUpdateGuideline: (channel: Channel, key: GuidelineKey, value: GuidelineState) => Promise<void>;
  onRemoveChannelJoiner?: (channel: Channel, joinerUid: string) => Promise<void>;
  onDemonetizeChannel: (channelId: string) => Promise<void>;
  onRestoreChannel: (channelId: string, appealId?: string) => Promise<void>;
  onDeleteChannelPermanently: (channelId: string, appealId?: string) => Promise<void>;
  onResolveReport: (reportId: string) => Promise<void>;
  onReplyTicket: (ticket: SupportTicket, replyText: string) => Promise<void>;
  onToast: (msg: string) => void;
}

const MAX_OFFICIAL_CHANNELS = 2;

type OwnerTab = 'apps' | 'official' | 'channels' | 'badges' | 'inbox' | 'manage';
type InboxSubTab = 'appeals' | 'reports' | 'tickets';
type ManageFilter = 'all' | 'monetized' | 'flagged' | 'suspended' | 'official';

export function OwnerStudio({
  t,
  apps,
  channels,
  tickets,
  reports,
  appeals,
  officialLinks = [],
  isUnlocked,
  onUnlock,
  onBack,
  onCreateOfficialChannel,
  onCreateOfficialLink,
  onDeleteOfficialLink,
  onPublishApp,
  onOpenOfficialStudio,
  onOpenChannel,
  onOpenLccPopup,
  onApproveApp,
  onRejectApp,
  onDeleteApp,
  onPinFeaturedApp,
  onUpdateGuideline,
  onRemoveChannelJoiner,
  onDemonetizeChannel,
  onRestoreChannel,
  onDeleteChannelPermanently,
  onResolveReport,
  onReplyTicket,
  onToast,
}: OwnerStudioProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const [tab, setTab] = useState<OwnerTab>('apps');
  const [inboxTab, setInboxTab] = useState<InboxSubTab>('appeals');
  const [badgeFilter, setBadgeFilter] = useState<'all' | BadgeStageNumber>('all');
  const [previewAppId, setPreviewAppId] = useState<string | null>(null);
  const [previewReloadKey, setPreviewReloadKey] = useState(0);
  const [demonetizeTarget, setDemonetizeTarget] = useState<Channel | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Channel | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [manageQuery, setManageQuery] = useState('');
  const [manageFilter, setManageFilter] = useState<ManageFilter>('all');
  const [expandedFlagsId, setExpandedFlagsId] = useState<string | null>(null);
  const [expandedJoinersId, setExpandedJoinersId] = useState<string | null>(null);

  // Official channel form
  const [offName, setOffName] = useState('');
  const [offHandle, setOffHandle] = useState('');
  const [offCategory, setOffCategory] = useState<string>(CHANNEL_CATEGORIES[0]);
  const [offDesc, setOffDesc] = useState('');
  const [offLogo, setOffLogo] = useState('');
  const [cropFile, setCropFile] = useState<File | null>(null);
  const [cropTarget, setCropTarget] = useState<'official-logo' | 'app-logo' | 'link-logo'>('official-logo');

  // Direct publish app form (Owner Studio & Official Channels)
  const [pubChannelId, setPubChannelId] = useState('');
  const [pubName, setPubName] = useState('');
  const [pubUrl, setPubUrl] = useState('');
  const [pubLogo, setPubLogo] = useState('');
  const [pubCategory, setPubCategory] = useState<AppCategory>('Tools');
  const [pubIsPaid, setPubIsPaid] = useState(false);
  const [pubVisibility, setPubVisibility] = useState<AppVisibility>('public');
  const [pubDesc, setPubDesc] = useState('');
  const [pubSubmitting, setPubSubmitting] = useState(false);

  // Official Links form (shown under YouTube-style Explore Compass icon)
  const [linkTitle, setLinkTitle] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [linkLogo, setLinkLogo] = useState('');
  const [linkType, setLinkType] = useState<OfficialLinkType>('app');
  const [linkBtnLabel, setLinkBtnLabel] = useState('Open App');
  const [linkDesc, setLinkDesc] = useState('');
  const [linkSubmitting, setLinkSubmitting] = useState(false);

  // Unified native-app-like popup picker state
  const [pickerOpen, setPickerOpen] = useState<
    null | 'pub-channel' | 'pub-category' | 'pub-pricing' | 'pub-visibility' | 'off-category' | 'link-type'
  >(null);

  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const fxRatesPayload = useDailyInrRates();

  // Real Firebase Auth login — Exact official email + password ONLY (no password reset, no chips, no hints)
  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setSigningIn(true);
    try {
      await novexStoreService.signInOwnerWithFirebaseAuth(email, password);
      setPassword('');
      onUnlock();
      onToast('Owner Studio unlocked!');
    } catch {
      setLoginError(t.ownerInvalid);
    } finally {
      setSigningIn(false);
    }
  };

  if (!isUnlocked) {
    return (
      <div className="max-w-md mx-auto space-y-4 pt-2 px-1">
        <button
          type="button"
          onClick={onBack}
          aria-label={t.backToStore}
          className="p-2 -ml-1 text-[#0f172a] hover:bg-slate-100 rounded-lg active:scale-95 transition-all inline-flex items-center justify-center cursor-pointer"
        >
          <ArrowLeft className="h-5 w-5" strokeWidth={2.2} />
        </button>

        <form onSubmit={handleLogin} className="surface-card rounded-2xl p-6 space-y-4">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-700 text-white shadow-sm flex items-center justify-center">
            <Lock className="h-6 w-6" />
          </div>
          <div className="text-center space-y-1">
            <h1 className="text-2xl font-bold text-[#0f172a]">Owner Studio</h1>
            <p className="text-xs text-slate-600 leading-relaxed">{t.ownerPrompt}</p>
          </div>

          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Official Email"
            autoComplete="off"
            className="w-full h-[48px] px-4 rounded-xl border border-slate-300 bg-white font-sans text-sm text-[#0f172a] focus:outline-none focus:border-indigo-600"
          />

          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="w-full h-[48px] px-4 rounded-xl border border-slate-300 bg-white text-sm text-[#0f172a] focus:outline-none focus:border-indigo-600"
          />

          {loginError && (
            <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs font-semibold text-red-700 leading-relaxed">
              {loginError}
            </div>
          )}

          <button
            type="submit"
            disabled={signingIn}
            className="w-full h-[48px] rounded-full install-btn font-semibold text-sm inline-flex items-center justify-center cursor-pointer disabled:opacity-60"
          >
            {signingIn ? t.ownerVerifying : t.signIn}
          </button>
        </form>
      </div>
    );
  }

  const handleLogoFile = (
    e: ChangeEvent<HTMLInputElement>,
    target: 'official-logo' | 'app-logo' | 'link-logo' = 'official-logo'
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !file.type.startsWith('image/')) return;
    setCropTarget(target);
    setCropFile(file);
  };

  const handleCreateOfficial = async (e: FormEvent) => {
    e.preventDefault();
    const existingOfficial = channels.filter((c) => c.isOfficial);
    if (existingOfficial.length >= MAX_OFFICIAL_CHANNELS) {
      onToast('Official channel limit reached (2 / 2).');
      return;
    }
    const rawHandle = offHandle.trim().replace(/^@/, '');
    if (!offName.trim() || !isValidMixedCaseHandle(rawHandle)) {
      onToast('Enter channel name and mixed-case handle.');
      return;
    }
    const nowIso = new Date().toISOString();
    const ch: Channel = {
      id: `ch-off-${Date.now().toString(36)}`,
      ownerUserId: 'OWNER',
      ownerEmail: OWNER_EMAIL,
      name: offName.trim(),
      handle: `@${rawHandle}`,
      category: offCategory,
      logoUrl: offLogo.trim(),
      logoGradient: 'from-sky-600 to-indigo-700',
      description: offDesc.trim() || `Official ${offName.trim()} channel.`,
      country: 'Global',
      gender: 'Prefer not to say',
      birthday: '1995-01-01',
      dobSetAt: nowIso,
      dobEditCount: 0,
      dobLocked: false,
      joinDate: nowIso,
      supporters: 0,
      supportedBy: [],
      totalViews: 0,
      totalAutoPlays: 0,
      totalUsageSeconds: 0,
      balanceINR: 0,
      pendingINR: 0,
      lifetimeEarningsINR: 0,
      payoutHistory: [],
      guidelines: { ...DEFAULT_GUIDELINES },
      monetized: false,
      suspended: false,
      isOfficial: true,
      showPublicCounts: false,
    };
    await onCreateOfficialChannel(ch);
    setOffName('');
    setOffHandle('');
    setOffDesc('');
    setOffLogo('');
    onToast('Official channel created!');
  };

  const officialChannels = channels.filter((c) => c.isOfficial);
  const canCreateMoreOfficial = officialChannels.length < MAX_OFFICIAL_CHANNELS;
  const hasCompanyDtcOfficial = officialChannels.some((c) => isOfficialCompanyDtcChannel(c));
  const selectedPubChannel =
    officialChannels.find((c) => c.id === pubChannelId) ||
    officialChannels[0] ||
    null;

  const handleDirectPublish = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedPubChannel) {
      onToast('Create an Official Channel first to publish apps.');
      return;
    }
    const norm = normalizeExternalUrl(pubUrl);
    if (
      !pubName.trim() ||
      !norm.startsWith('https://') ||
      !isSafeHttpUrl(norm) ||
      pubDesc.trim().length < 10
    ) {
      onToast('Provide App Name, a valid https:// URL, and a short description (min 10 chars).');
      return;
    }
    setPubSubmitting(true);
    try {
      await onPublishApp(
        {
          name: pubName,
          url: norm,
          logoUrl: pubLogo,
          category: pubCategory,
          description: pubDesc,
          isPaid: pubIsPaid,
          visibility: pubVisibility,
          channelId: selectedPubChannel.id,
          channelName: selectedPubChannel.name,
          channelHandle: selectedPubChannel.handle,
        },
        { initialStatus: 'approved' }
      );
      setPubName('');
      setPubUrl('');
      setPubLogo('');
      setPubDesc('');
      setPubIsPaid(false);
      setPubVisibility('public');
      onToast(`Published live under ${selectedPubChannel.handle}!`);
      setTab('apps');
    } catch {
      onToast('Could not publish app.');
    } finally {
      setPubSubmitting(false);
    }
  };

  const pendingAppsCount = apps.filter((a) => a.status === 'pending').length;
  const openAppealsCount = appeals.filter((a) => a.status === 'pending').length;
  const openReportsCount = reports.filter((r) => r.status === 'open').length;
  const openTicketsCount = tickets.filter((t) => t.status === 'open').length;
  const totalInboxCount = openAppealsCount + openReportsCount + openTicketsCount;

  return (
    <div className="space-y-5">
      <ImageCropperModal
        open={Boolean(cropFile)}
        file={cropFile}
        title={
          cropTarget === 'app-logo'
            ? 'Crop & Resize App Logo'
            : cropTarget === 'link-logo'
              ? 'Crop & Resize Link Logo'
              : 'Crop & Resize Official Logo'
        }
        onCancel={() => setCropFile(null)}
        onConfirm={(dataUrl) => {
          setCropFile(null);
          if (cropTarget === 'app-logo') setPubLogo(dataUrl);
          else if (cropTarget === 'link-logo') setLinkLogo(dataUrl);
          else setOffLogo(dataUrl);
        }}
      />

      {/* Custom App-Style Picker Popups (replaces all native browser selects) */}
      <AppSelectModal
        open={pickerOpen === 'pub-channel'}
        title="Select Official Channel"
        value={selectedPubChannel?.id || ''}
        options={officialChannels.map((c) => ({
          value: c.id,
          label: c.name,
          sublabel: c.handle,
        }))}
        onSelect={(val) => setPubChannelId(val)}
        onClose={() => setPickerOpen(null)}
      />
      <AppSelectModal
        open={pickerOpen === 'pub-category'}
        title="Select App Category"
        value={pubCategory}
        searchable
        searchPlaceholder="Search category..."
        options={APP_CATEGORIES.map((cat) => ({ value: cat, label: cat }))}
        onSelect={(val) => setPubCategory(val as AppCategory)}
        onClose={() => setPickerOpen(null)}
      />
      <AppSelectModal
        open={pickerOpen === 'pub-pricing'}
        title="Select Pricing"
        value={pubIsPaid ? 'paid' : 'free'}
        options={[
          { value: 'free', label: 'Free', sublabel: 'Available at zero cost' },
          { value: 'paid', label: 'Paid', sublabel: 'Paid release or subscription' },
        ]}
        onSelect={(val) => setPubIsPaid(val === 'paid')}
        onClose={() => setPickerOpen(null)}
      />
      <AppSelectModal
        open={pickerOpen === 'pub-visibility'}
        title="Select Visibility"
        value={pubVisibility}
        options={[
          { value: 'public', label: 'Public', sublabel: 'Visible to everyone' },
          { value: 'unlisted', label: 'Unlisted', sublabel: 'Only channel supporters' },
          { value: 'private', label: 'Private', sublabel: 'Only visible to you' },
        ]}
        onSelect={(val) => setPubVisibility(val as AppVisibility)}
        onClose={() => setPickerOpen(null)}
      />
      <AppSelectModal
        open={pickerOpen === 'off-category'}
        title="Channel Category"
        value={offCategory}
        options={CHANNEL_CATEGORIES.map((c) => ({ value: c, label: c }))}
        onSelect={(val) => setOffCategory(val)}
        onClose={() => setPickerOpen(null)}
      />
      <AppSelectModal
        open={pickerOpen === 'link-type'}
        title="Select Link Type"
        subtitle="Apps, channels, websites & social pages"
        value={linkType}
        searchable
        searchPlaceholder="Search link type..."
        options={OFFICIAL_LINK_TYPES.map((lt) => ({
          value: lt.id,
          label: lt.label,
          sublabel: `Default button: ${lt.defaultButton}`,
          icon: <OfficialLinkIcon type={lt.id} className="h-4.5 w-4.5" />,
        }))}
        onSelect={(val) => {
          const next = val as OfficialLinkType;
          const prevDefault = getOfficialLinkMeta(linkType).defaultButton;
          const nextDefault = getOfficialLinkMeta(next).defaultButton;
          setLinkType(next);
          if (!linkBtnLabel.trim() || linkBtnLabel === prevDefault) {
            setLinkBtnLabel(nextDefault);
          }
        }}
        onClose={() => setPickerOpen(null)}
      />

      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Store"
            className="p-2 -ml-1 shrink-0 text-[#0f172a] hover:bg-slate-100 rounded-lg active:scale-95 transition-all inline-flex items-center justify-center cursor-pointer"
          >
            <ArrowLeft className="h-5 w-5" strokeWidth={2.2} />
          </button>
          <div className="min-w-0">
            <h1 className="font-bold text-lg sm:text-xl text-[#0f172a] flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-indigo-600 shrink-0" />
              <span>Owner Studio</span>
            </h1>
            <p className="font-sans text-xs text-slate-500">Official Management Console</p>
          </div>
        </div>
      </div>

      {/* Full-Screen Interactive App Preview Modal for Owner Review */}
      {(() => {
        const previewApp = previewAppId ? apps.find((a) => a.id === previewAppId) : null;
        if (!previewApp) return null;
        const previewCh = channels.find((c) => c.id === previewApp.channelId);
        return (
          <div
            className="fixed inset-0 z-[80] h-[100dvh] w-full flex flex-col bg-white"
            role="dialog"
            aria-modal="true"
            aria-label={`Full-screen preview of ${previewApp.name}`}
          >
            <header
              className="flex items-center justify-between gap-2 px-3 pb-2.5 bg-white border-b border-slate-200 shrink-0"
              style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 10px)' }}
            >
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => setPreviewAppId(null)}
                  aria-label="Back to Owner Studio"
                  className="p-2 -ml-1 rounded-full text-[#0f172a] hover:bg-slate-100 active:scale-95 transition-all cursor-pointer shrink-0"
                >
                  <ArrowLeft className="h-5 w-5" strokeWidth={2.2} />
                </button>
                <AppLogo
                  name={previewApp.name}
                  logoUrl={previewApp.logoUrl}
                  logoGradient={previewApp.logoGradient}
                  size="sm"
                />
                <div className="min-w-0">
                  <h2 className="font-bold text-sm text-[#0f172a] leading-tight truncate">
                    {previewApp.name}
                  </h2>
                  <p className="text-[11px] text-slate-500 font-sans truncate">
                    {previewApp.channelHandle} · {previewApp.status}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setPreviewReloadKey((k) => k + 1)}
                  aria-label="Reload preview"
                  className="p-2 rounded-full text-[#0f172a] hover:bg-slate-100 active:scale-95 transition-all cursor-pointer"
                >
                  <RefreshCw className="h-4 w-4" />
                </button>
                <a
                  href={previewApp.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Open in new tab"
                  className="p-2 rounded-full text-[#0266b8] hover:bg-sky-50 active:scale-95 transition-all"
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewAppId(null)}
                  aria-label="Close preview"
                  className="p-2 rounded-full text-red-600 hover:bg-red-50 active:scale-95 transition-all cursor-pointer"
                >
                  <X className="h-5 w-5" strokeWidth={2.3} />
                </button>
              </div>
            </header>

            <div className="relative flex-1 w-full bg-white overflow-hidden">
              <iframe
                key={`${previewApp.id}-${previewReloadKey}`}
                src={previewApp.url}
                title={`Full-screen preview ${previewApp.name}`}
                className="w-full h-full border-0"
                allow="clipboard-read; clipboard-write; fullscreen; microphone; camera"
                sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-downloads"
              />
            </div>

            {!previewCh?.isOfficial && (
              <footer
                className="flex items-center justify-between gap-2 px-3 pt-2.5 bg-white border-t border-slate-200 shrink-0"
                style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 10px)' }}
              >
                <button
                  type="button"
                  onClick={() => setPreviewAppId(null)}
                  className="secondary-btn h-[44px] px-4 rounded-full text-xs font-semibold cursor-pointer"
                >
                  Back
                </button>
                <div className="flex items-center gap-2">
                  {previewApp.status !== 'rejected' && (
                    <button
                      type="button"
                      onClick={() => {
                        void onRejectApp(previewApp);
                        setPreviewAppId(null);
                      }}
                      className="h-[44px] px-4 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 border border-amber-600/60 text-white font-semibold text-xs inline-flex items-center gap-1.5 cursor-pointer active:scale-95"
                    >
                      <XCircle className="h-4 w-4" />
                      Reject
                    </button>
                  )}
                  {previewApp.status !== 'approved' && (
                    <button
                      type="button"
                      onClick={() => {
                        void onApproveApp(previewApp);
                        setPreviewAppId(null);
                      }}
                      className="emerald-btn h-[44px] px-5 rounded-full font-semibold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Approve
                    </button>
                  )}
                </div>
              </footer>
            )}
          </div>
        );
      })()}

      {/* 1. Review & Approve Apps + Full-Screen Live Preview + Pin Featured Spotlight */}
      {tab === 'apps' && (
        <div className="space-y-3">
          {apps.length === 0 ? (
            <div className="surface-card rounded-2xl p-8 text-center text-sm text-slate-500">
              No apps submitted to Firestore yet.
            </div>
          ) : (
            apps.map((app) => {
              const appChannel = channels.find((c) => c.id === app.channelId);
              const isOfficialApp = Boolean(appChannel?.isOfficial);
              return (
                <article key={app.id} className="surface-card rounded-2xl p-4 space-y-3">
                  <div className="flex items-start gap-3">
                    <AppLogo
                      name={app.name}
                      logoUrl={app.logoUrl}
                      logoGradient={app.logoGradient}
                      size="md"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-semibold text-base text-[#0f172a] truncate">
                          {app.name}
                        </h2>
                        {app.pinned && (
                          <span className="text-[11px] font-bold text-[#0284c7]">
                            Pinned Spotlight
                          </span>
                        )}
                        {isOfficialApp && (
                          <span className="text-[11px] font-bold text-emerald-700">
                            Official · Auto-Approved
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">
                        {app.category} · {app.channelHandle} ·{' '}
                        <strong className="text-[#0f172a] capitalize">{app.status}</strong> ·{' '}
                        {getVisibilityLabel(app.visibility)}
                      </p>
                      <p className="font-sans text-[11px] text-[#0284c7] truncate mt-0.5">
                        {app.url}
                      </p>
                      <p className="text-xs text-slate-700 mt-1">{app.description}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewReloadKey((k) => k + 1);
                        setPreviewAppId(app.id);
                      }}
                      className="min-h-[42px] px-4 rounded-full secondary-btn text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Eye className="h-4 w-4" />
                      Preview Full Screen
                    </button>

                    {!isOfficialApp && app.status !== 'approved' && (
                      <button
                        type="button"
                        onClick={() => void onApproveApp(app)}
                        className="emerald-btn min-h-[42px] px-4 rounded-full font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="h-4 w-4" /> Approve
                      </button>
                    )}

                    {app.status === 'approved' && (
                      <button
                        type="button"
                        onClick={() => void onPinFeaturedApp(app)}
                        className={`min-h-[42px] px-4 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                          app.pinned ? 'autoplay-btn' : 'secondary-btn'
                        }`}
                      >
                        <Pin className="h-3.5 w-3.5" />
                        {app.pinned ? 'Unpin Spotlight' : 'Pin Spotlight'}
                      </button>
                    )}

                    {app.status !== 'rejected' && (
                      <button
                        type="button"
                        onClick={() => void onRejectApp(app)}
                        className="min-h-[42px] px-4 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 border border-amber-600/60 text-white font-semibold text-xs shadow-sm flex items-center gap-1.5 cursor-pointer transition-all active:scale-95"
                      >
                        <XCircle className="h-4 w-4" /> Reject
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => void onDeleteApp(app.id)}
                      className="danger-btn min-h-[42px] px-4 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" /> Delete
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}

      {/* 2. Official Channels Dashboard (Max 2: Abul Hasan & Novixia DTC) & Direct Live Publish */}
      {tab === 'official' && (
        <div className="space-y-5">
          {/* Existing Official Channels — Direct Dashboard Access */}
          {officialChannels.length > 0 && (
            <section className="surface-card rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-bold text-base text-[#0f172a]">
                  Official Channels ({officialChannels.length} / {MAX_OFFICIAL_CHANNELS})
                </h2>
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 shrink-0">
                  Protected
                </span>
              </div>
              <div className="space-y-2.5">
                {officialChannels.map((ch) => (
                  <div
                    key={ch.id}
                    className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <AppLogo
                        name={ch.name}
                        logoUrl={ch.logoUrl}
                        logoGradient={ch.logoGradient}
                        size="sm"
                        shape="circle"
                      />
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-[#0f172a] truncate">{ch.name}</p>
                        <p className="font-sans text-xs text-[#0284c7] truncate">
                          {ch.handle} · Official
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenOfficialStudio(ch.id)}
                      className="autoplay-btn h-[40px] px-4 rounded-full text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
                    >
                      <LayoutDashboard className="h-3.5 w-3.5" />
                      Open Studio
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Direct Live Publish App / Game under Official Channels (No Approval Needed) */}
          <form onSubmit={handleDirectPublish} className="surface-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <LayoutDashboard className="h-5 w-5 text-indigo-600" />
              <h2 className="font-bold text-base text-[#0f172a]">
                Publish App or Game (Direct Live)
              </h2>
            </div>
            <p className="text-xs text-slate-600">
              Publish directly under your Official Channels. Apps go live immediately in Novexa
              Store for all visitors — zero approval needed.
            </p>

            {officialChannels.length === 0 ? (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-900">
                Create an Official Channel below first so your published app has an LCC studio tag.
              </div>
            ) : (
              <>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600">
                    Publish As Official Channel *
                  </label>
                  <SelectFieldTrigger
                    valueLabel={
                      selectedPubChannel
                        ? `${selectedPubChannel.name} (${selectedPubChannel.handle})`
                        : ''
                    }
                    placeholder="Select Official Channel"
                    onClick={() => setPickerOpen('pub-channel')}
                  />
                </div>

                <div className="flex items-center gap-3">
                  <AppLogo name={pubName || 'App'} logoUrl={pubLogo} size="md" shape="square" />
                  <div className="flex-1 flex flex-col sm:flex-row gap-2">
                    <input
                      type="url"
                      value={pubLogo}
                      onChange={(e) => setPubLogo(e.target.value)}
                      placeholder="App Logo URL (optional)"
                      className="flex-1 min-h-[46px] px-4 rounded-xl border border-slate-300 bg-white text-sm text-[#0f172a]"
                    />
                    <label className="secondary-btn h-[46px] px-4 rounded-full flex items-center justify-center gap-1.5 text-xs cursor-pointer shrink-0 whitespace-nowrap">
                      <ImagePlus className="h-4 w-4 text-[#0266b8]" />
                      Upload & Crop
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleLogoFile(e, 'app-logo')}
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>

                <input
                  type="text"
                  required
                  value={pubName}
                  onChange={(e) => setPubName(e.target.value)}
                  placeholder="App or Game Name *"
                  className="w-full min-h-[48px] px-4 rounded-xl border border-slate-300 bg-white text-sm text-[#0f172a]"
                />

                <input
                  type="url"
                  required
                  value={pubUrl}
                  onChange={(e) => setPubUrl(e.target.value)}
                  placeholder="https://your-web-app.com *"
                  className="w-full min-h-[48px] px-4 rounded-xl border border-slate-300 bg-white text-sm text-[#0f172a]"
                />

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Category</label>
                  <SelectFieldTrigger
                    valueLabel={pubCategory}
                    onClick={() => setPickerOpen('pub-category')}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Pricing</label>
                  <SelectFieldTrigger
                    valueLabel={pubIsPaid ? 'Paid' : 'Free'}
                    onClick={() => setPickerOpen('pub-pricing')}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Visibility</label>
                  <SelectFieldTrigger
                    valueLabel={
                      pubVisibility === 'public'
                        ? 'Public — Everyone'
                        : pubVisibility === 'unlisted'
                          ? 'Unlisted — Supporters Only'
                          : 'Private — Only You'
                    }
                    onClick={() => setPickerOpen('pub-visibility')}
                  />
                </div>

                <textarea
                  required
                  rows={3}
                  value={pubDesc}
                  onChange={(e) => setPubDesc(e.target.value)}
                  placeholder="Short description (min 10 chars) *"
                  className="w-full p-4 rounded-xl border border-slate-300 bg-white text-sm text-[#0f172a] resize-none"
                />

                <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold">Instant Live Publish</p>
                    <p className="text-[11px] text-emerald-800">
                      Official Channel apps bypass the approval queue and go live right away.
                    </p>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={pubSubmitting}
                  className="install-btn w-full min-h-[50px] rounded-full font-semibold text-sm cursor-pointer disabled:opacity-60"
                >
                  {pubSubmitting ? 'Publishing...' : 'Publish Live Now'}
                </button>
              </>
            )}
          </form>

          {/* Create Official Channel — ONLY visible while under the 2-channel limit */}
          {canCreateMoreOfficial && (
            <form onSubmit={handleCreateOfficial} className="surface-card rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <PlusCircle className="h-5 w-5 text-[#0284c7]" />
                  <h2 className="font-bold text-base text-[#0f172a]">Create Official Channel</h2>
                </div>
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-sky-50 border border-sky-200 text-[#0266b8] shrink-0 tabular-nums">
                  {MAX_OFFICIAL_CHANNELS - officialChannels.length} left
                </span>
              </div>
              <p className="text-xs text-slate-600">
                Maximum {MAX_OFFICIAL_CHANNELS} Official Channels allowed (your personal official
                channel &amp; your company channel). Once both are created, this form closes
                permanently.
              </p>

              {!hasCompanyDtcOfficial && (
                <button
                  type="button"
                  onClick={() => {
                    setOffName('Novexar DTC');
                    setOffHandle('NovexarDTC');
                    setOffDesc('Official Novexar DTC company channel on Novexa Store.');
                  }}
                  className="secondary-btn h-[40px] px-4 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-indigo-600" />
                  Fill: Novexar DTC (@NovexarDTC)
                </button>
              )}

              <div className="flex items-center gap-3">
                <AppLogo name={offName || 'O'} logoUrl={offLogo} size="md" shape="circle" />
                <div className="flex-1 flex flex-col sm:flex-row gap-2">
                  <input
                    type="url"
                    value={offLogo}
                    onChange={(e) => setOffLogo(e.target.value)}
                    placeholder="Logo Image URL (optional)"
                    className="flex-1 min-h-[48px] px-4 rounded-xl border border-slate-300 bg-white text-sm text-[#0f172a]"
                  />
                  <label className="secondary-btn min-h-[48px] px-5 rounded-full flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer shrink-0">
                    <ImagePlus className="h-4 w-4 text-[#0284c7]" />
                    Crop Logo
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleLogoFile(e, 'official-logo')}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>

              <input
                type="text"
                required
                value={offName}
                onChange={(e) => setOffName(e.target.value)}
                placeholder="Official Channel Name *"
                className="w-full min-h-[48px] px-4 rounded-xl border border-slate-300 bg-white text-sm text-[#0f172a]"
              />
              <input
                type="text"
                required
                value={offHandle}
                onChange={(e) => setOffHandle(e.target.value.replace(/[^A-Za-z0-9_]/g, ''))}
                placeholder="MixedCaseHandle (no @) *"
                className="w-full min-h-[48px] px-4 rounded-xl border border-slate-300 bg-white font-sans text-sm text-[#0f172a]"
              />
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600">Channel Category</label>
                <SelectFieldTrigger
                  valueLabel={offCategory}
                  onClick={() => setPickerOpen('off-category')}
                />
              </div>
              <textarea
                rows={2}
                value={offDesc}
                onChange={(e) => setOffDesc(e.target.value)}
                placeholder="Description"
                className="w-full p-3.5 rounded-xl border border-slate-300 bg-white text-sm text-[#0f172a] resize-none"
              />
              <button
                type="submit"
                className="autoplay-btn w-full min-h-[52px] rounded-full font-semibold text-sm shadow-sm transition-all active:scale-95 cursor-pointer"
              >
                Create Official Channel
              </button>
            </form>
          )}

          {/* Publish Official Link / Page (Displayed under Explore Compass icon left of "All") */}
          {onCreateOfficialLink && (
            <section className="surface-card rounded-2xl p-5 space-y-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Link2 className="h-5 w-5 text-[#0266b8]" />
                  <h2 className="font-bold text-base text-[#0f172a]">
                    Publish Official Link (Explore Menu)
                  </h2>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Add your own App/Store links, Official Channels, Websites, YouTube, Facebook, or
                  any link with a custom logo and button label (Open, Download, Install, etc.).
                </p>
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const norm = normalizeExternalUrl(linkUrl);
                  if (!linkTitle.trim() || !norm.startsWith('https://') || !isSafeHttpUrl(norm)) {
                    onToast('Enter a link name and valid https:// URL.');
                    return;
                  }
                  setLinkSubmitting(true);
                  try {
                    await onCreateOfficialLink({
                      title: linkTitle.trim(),
                      url: norm,
                      type: linkType,
                      buttonLabel: linkBtnLabel.trim() || getOfficialLinkMeta(linkType).defaultButton,
                      logoUrl: linkLogo.trim(),
                      description: linkDesc.trim(),
                    });
                    setLinkTitle('');
                    setLinkUrl('');
                    setLinkLogo('');
                    setLinkDesc('');
                    onToast('Official link published to Explore!');
                  } catch {
                    onToast('Could not publish link.');
                  } finally {
                    setLinkSubmitting(false);
                  }
                }}
                className="space-y-3"
              >
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600">Link Type *</label>
                  <SelectFieldTrigger
                    valueLabel={getOfficialLinkMeta(linkType).label}
                    icon={<OfficialLinkIcon type={linkType} className="h-4.5 w-4.5" />}
                    onClick={() => setPickerOpen('link-type')}
                  />
                </div>

                {/* Custom Logo URL + Upload & Crop for Explore Links */}
                <div className="flex items-center gap-3">
                  {linkLogo ? (
                    <img
                      src={linkLogo}
                      alt="Link logo preview"
                      className="h-12 w-12 rounded-2xl object-cover border border-slate-200 bg-white shrink-0"
                    />
                  ) : (
                    <span
                      className={`h-12 w-12 rounded-2xl border flex items-center justify-center shrink-0 ${
                        getOfficialLinkStyle(linkType).iconBg
                      }`}
                    >
                      <OfficialLinkIcon type={linkType} className="h-5 w-5" />
                    </span>
                  )}
                  <div className="flex-1 flex flex-col sm:flex-row gap-2">
                    <input
                      type="url"
                      value={linkLogo}
                      onChange={(e) => setLinkLogo(e.target.value)}
                      placeholder="Custom Logo URL (optional)"
                      className="flex-1 min-h-[46px] px-4 rounded-xl border border-slate-300 bg-white text-sm text-[#0f172a]"
                    />
                    <label className="secondary-btn h-[46px] px-4 rounded-full flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer shrink-0 whitespace-nowrap">
                      <ImagePlus className="h-4 w-4 text-[#0266b8]" />
                      Upload Logo
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleLogoFile(e, 'link-logo')}
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>

                <input
                  type="text"
                  required
                  value={linkTitle}
                  onChange={(e) => setLinkTitle(e.target.value)}
                  placeholder="Name (e.g. Novexa Facebook Page or My App) *"
                  className="w-full min-h-[48px] px-4 rounded-xl border border-slate-300 bg-white text-sm text-[#0f172a]"
                />

                <input
                  type="url"
                  required
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  placeholder="https://example.com *"
                  className="w-full min-h-[48px] px-4 rounded-xl border border-slate-300 bg-white text-sm text-[#0f172a]"
                />

                <div className="space-y-2">
                  <input
                    type="text"
                    value={linkBtnLabel}
                    onChange={(e) => setLinkBtnLabel(e.target.value)}
                    placeholder="Button Label (e.g. Open, Download, Install App)"
                    className="w-full min-h-[48px] px-4 rounded-xl border border-slate-300 bg-white text-sm text-[#0f172a]"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {['Open', 'Download', 'Install App', 'Open App', 'Open Channel', 'Open Website'].map(
                      (preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setLinkBtnLabel(preset)}
                          className={`px-3 py-1.5 rounded-full text-[11px] font-semibold cursor-pointer transition-all ${
                            linkBtnLabel === preset
                              ? 'bg-[#0266b8] text-white'
                              : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                          }`}
                        >
                          {preset}
                        </button>
                      )
                    )}
                  </div>
                </div>

                <input
                  type="text"
                  value={linkDesc}
                  onChange={(e) => setLinkDesc(e.target.value)}
                  placeholder="Short description (optional)"
                  className="w-full min-h-[48px] px-4 rounded-xl border border-slate-300 bg-white text-sm text-[#0f172a]"
                />

                <button
                  type="submit"
                  disabled={linkSubmitting}
                  className="install-btn w-full min-h-[48px] rounded-full font-semibold text-sm cursor-pointer disabled:opacity-60"
                >
                  {linkSubmitting ? 'Publishing Link...' : 'Publish Link'}
                </button>
              </form>

              {officialLinks.length > 0 && (
                <div className="space-y-2 pt-3 border-t border-slate-200">
                  <p className="text-xs font-bold text-slate-700">
                    Published Links ({officialLinks.length})
                  </p>
                  <div className="space-y-2">
                    {officialLinks.map((lnk) => {
                      const style = getOfficialLinkStyle(lnk.type);
                      const meta = getOfficialLinkMeta(lnk.type);
                      return (
                        <div
                          key={lnk.id}
                          className="flex items-center justify-between gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {lnk.logoUrl ? (
                              <img
                                src={lnk.logoUrl}
                                alt={lnk.title}
                                className="h-9 w-9 rounded-xl object-cover border border-slate-200 bg-white shrink-0"
                              />
                            ) : (
                              <span
                                className={`h-9 w-9 rounded-xl border flex items-center justify-center shrink-0 ${style.iconBg}`}
                              >
                                <OfficialLinkIcon type={lnk.type} className="h-4 w-4" />
                              </span>
                            )}
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-[#0f172a] truncate">
                                {lnk.title}
                              </p>
                              <p className="text-[11px] text-slate-500 truncate">
                                {meta.label} · {lnk.buttonLabel || 'Open'}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <a
                              href={lnk.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Open ${lnk.title}`}
                              className="h-8 px-2.5 rounded-full secondary-btn text-[11px] font-semibold inline-flex items-center gap-1"
                            >
                              <ExternalLink className="h-3 w-3" /> Open
                            </a>
                            {onDeleteOfficialLink && (
                              <button
                                type="button"
                                onClick={() => void onDeleteOfficialLink(lnk.id)}
                                aria-label={`Delete ${lnk.title}`}
                                className="h-8 w-8 rounded-full bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 inline-flex items-center justify-center cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {/* 3. Manage Channels & 6 Guidelines */}
      {tab === 'channels' && (
        <div className="space-y-4">
          {channels.length === 0 ? (
            <div className="surface-card rounded-2xl p-8 text-center text-sm text-slate-500">
              No channels created yet.
            </div>
          ) : (
            channels.map((ch) => {
              const badge = getHighestBadge(ch.supporters);
              const isMonetized = Boolean(ch.monetized);
              const allSixViolated = areAllGuidelinesViolated(ch.guidelines, ch);
              const canShowDemonetize = !ch.isOfficial && isMonetized && allSixViolated;
              const chBalanceINR = getChannelBalanceINR(ch);
              const chCurr = getCurrencyForCountry(ch.country);
              const chConverted = convertFromINR(chBalanceINR, chCurr.code, fxRatesPayload.rates);
              return (
                <section key={ch.id} className="surface-card rounded-2xl p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <AppLogo
                        name={ch.name}
                        logoUrl={ch.logoUrl}
                        logoGradient={ch.logoGradient}
                        size="md"
                        shape="circle"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-[0.35em] text-base font-bold text-[#0f172a] min-w-0">
                          <h2 className="truncate">{ch.name}</h2>
                          <ChannelBadges
                            badge={badge}
                            monetized={isMonetized}
                            officialDtc={isOfficialCompanyDtcChannel(ch)}
                            className="shrink-0"
                          />
                          {ch.suspended && (
                            <span className="text-[11px] font-bold text-rose-600 shrink-0">
                              SUSPENDED
                            </span>
                          )}
                        </div>
                        <p className="font-sans text-xs text-[#0284c7] truncate">
                          {ch.isOfficial
                            ? `${ch.handle} · Official`
                            : `${ch.handle} · ${ch.supporters.toLocaleString()} supports`}
                        </p>
                        <p className="font-sans text-[11px] text-slate-500 tabular-nums truncate">
                          Balance: {formatINR(chBalanceINR)}
                          {chCurr.code !== 'INR' &&
                            !isOfficialCompanyDtcChannel(ch) &&
                            ` · ~${formatCurrencyAmount(chConverted.amount, chCurr.code, chCurr.symbol)} (${chCurr.code})`}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {ch.isOfficial ? (
                        <button
                          type="button"
                          onClick={() => onOpenOfficialStudio(ch.id)}
                          className="autoplay-btn min-h-[42px] px-4 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                        >
                          <LayoutDashboard className="h-3.5 w-3.5" /> Open Studio
                        </button>
                      ) : (
                        <>
                          {canShowDemonetize && (
                            <button
                              type="button"
                              onClick={() => setDemonetizeTarget(ch)}
                              className="bg-gradient-to-r from-amber-500 to-orange-600 hover:brightness-105 border border-amber-700/60 text-white shadow-sm min-h-[42px] px-4 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                            >
                              <AlertOctagon className="h-3.5 w-3.5" /> Demonetize
                            </button>
                          )}
                          {ch.suspended && (
                            <button
                              type="button"
                              onClick={() => void onRestoreChannel(ch.id)}
                              className="emerald-btn min-h-[42px] px-4 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                            >
                              <RotateCcw className="h-3.5 w-3.5" /> Restore Channel
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(ch)}
                            className="danger-btn min-h-[42px] px-4 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Delete Permanently
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {ch.isOfficial ? (
                    <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900">
                      <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0" />
                      <p className="text-xs font-semibold">
                        Protected Official Channel — Cannot be flagged, reported, or suspended.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {GUIDELINE_LABELS.map((item) => {
                        const current = getEffectiveGuidelineState(ch, item.key);
                        return (
                          <div
                            key={item.key}
                            className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200"
                          >
                            <span className="text-xs font-medium text-[#0f172a]">{item.label}</span>
                            <div className="flex items-center gap-1.5">
                              {(['none', 'warning', 'flag'] as GuidelineState[]).map((st) => (
                                <button
                                  key={st}
                                  type="button"
                                  onClick={() => void onUpdateGuideline(ch, item.key, st)}
                                  className={`min-h-[38px] px-3.5 rounded-full text-[11px] font-bold capitalize cursor-pointer ${
                                    current === st
                                      ? st === 'none'
                                        ? 'emerald-btn'
                                        : st === 'warning'
                                          ? 'bg-gradient-to-r from-amber-500 to-orange-500 border border-amber-700/60 text-white shadow-sm'
                                          : 'danger-btn'
                                      : 'secondary-btn'
                                  }`}
                                >
                                  {st}
                                </button>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              );
            })
          )}
        </div>
      )}

      {/* 3B. Complete 150-Badge Showcase + Standalone Monetization Badge (Owner Studio ONLY) */}
      {tab === 'badges' && (
        <div className="space-y-4">
          {/* Standalone Monetized Creator Badge ('M' + Crown) */}
          <section className="rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 text-white p-5 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <div className="h-16 w-16 rounded-full bg-white/15 ring-2 ring-amber-300/70 flex items-center justify-center shrink-0">
                <MonetizedBadge size={54} />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-100">
                  Standalone Badge · Independent of Supporter Tier
                </p>
                <h2 className="text-lg font-bold text-white leading-snug">
                  {MONETIZED_BADGE_ASSET.name} Badge (&apos;M&apos; + Crown)
                </h2>
                <p className="text-xs text-emerald-50/90 mt-0.5 leading-relaxed">
                  Displayed independently next to a channel name once monetization is active and all
                  6 guidelines are clean. Checkered corners clipped with circular CSS mask.
                </p>
              </div>
            </div>
            <div className="inline-flex items-center gap-[0.35em] px-4 py-2 rounded-full bg-white text-[#0f172a] font-bold text-sm shadow-sm shrink-0 self-start sm:self-center">
              <span>Preview Channel</span>
              <MonetizedBadge />
            </div>
          </section>

          {/* 150-Badge Verification System Grid */}
          <section className="surface-card rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#0f172a] flex items-center gap-2">
                  <Award className="h-5 w-5 text-indigo-600 shrink-0" />
                  Complete 150-Badge Verification System
                </h2>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed tabular-nums">
                  100 Supporters unlocks <strong>#1 Pure Jet Black Checkmark</strong> · 101–299 no
                  extra badge · 300+ unlocks Badges #2 through #150 up to 3 Crore (30M).
                </p>
              </div>
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 shrink-0">
                100% Original Artwork
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setBadgeFilter('all')}
                className={`h-[36px] px-3.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border shadow-sm transition-all active:scale-95 ${
                  badgeFilter === 'all'
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 border-indigo-700/60 text-white'
                    : 'secondary-btn'
                }`}
              >
                All (150)
              </button>
              {BADGE_STAGES.map((st) => (
                <button
                  key={st.stage}
                  type="button"
                  onClick={() => setBadgeFilter(st.stage)}
                  className={`h-[36px] px-3.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border shadow-sm transition-all active:scale-95 ${
                    badgeFilter === st.stage
                      ? 'bg-gradient-to-r from-sky-600 to-blue-700 border-blue-700/60 text-white'
                      : 'secondary-btn'
                  }`}
                >
                  S{st.stage}: {st.short} ({st.count})
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
              {(badgeFilter === 'all'
                ? ALL_BADGES
                : ALL_BADGES.filter((b) => b.stage === badgeFilter)
              ).map((badge) => (
                <div
                  key={badge.id}
                  className="p-3 rounded-2xl border border-slate-200 bg-white hover:border-indigo-300 transition-colors flex flex-col items-center text-center gap-2 shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
                >
                  <div className="relative flex items-center justify-center">
                    <BadgeSvg badge={badge} size={46} />
                  </div>
                  <div className="space-y-0.5 min-w-0">
                    <p className="text-[11px] font-bold text-[#0f172a] leading-tight">
                      #{badge.id} {badge.name}
                    </p>
                    <p className="font-sans text-[10px] font-semibold text-slate-500 tabular-nums">
                      {badge.thresholdLabel} supporters · S{badge.stage}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* 4. Inbox: Appeals (hello@novexamarket.team), App Reports & Support Tickets */}
      {tab === 'inbox' && (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl surface-card">
            {(
              [
                { id: 'appeals', label: `Appeals (${openAppealsCount})` },
                { id: 'reports', label: `Reports (${openReportsCount})` },
                { id: 'tickets', label: `Tickets (${openTicketsCount})` },
              ] as { id: InboxSubTab; label: string }[]
            ).map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={() => setInboxTab(sub.id)}
                className={`min-h-[44px] px-2 rounded-full text-xs font-semibold cursor-pointer ${
                  inboxTab === sub.id ? 'autoplay-btn' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                {sub.label}
              </button>
            ))}
          </div>

          {inboxTab === 'appeals' && (
            <div className="space-y-3">
              {appeals.length === 0 ? (
                <div className="surface-card rounded-2xl p-8 text-center text-sm text-slate-500">
                  No appeals sent to {APPEALS_EMAIL} yet.
                </div>
              ) : (
                appeals.map((apl) => (
                  <article key={apl.id} className="surface-card rounded-2xl p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-sm text-[#0f172a] flex items-center gap-1.5">
                          <AlertOctagon className="h-4 w-4 text-rose-600" />
                          {apl.channelName} ({apl.channelHandle})
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {apl.ownerEmail} · {apl.reason}
                        </p>
                      </div>
                      <span className="text-xs font-bold uppercase text-[#0284c7]">
                        {apl.status}
                      </span>
                    </div>
                    <p className="text-sm text-slate-700">{apl.message}</p>
                    {apl.status === 'pending' && (
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => void onRestoreChannel(apl.channelId, apl.id)}
                          className="emerald-btn min-h-[44px] px-5 rounded-full font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                        >
                          <RotateCcw className="h-4 w-4" /> Restore Channel
                        </button>
                        <button
                          type="button"
                          onClick={() => void onDeleteChannelPermanently(apl.channelId, apl.id)}
                          className="danger-btn min-h-[44px] px-5 rounded-full font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" /> Delete Permanently
                        </button>
                      </div>
                    )}
                  </article>
                ))
              )}
            </div>
          )}

          {inboxTab === 'reports' && (
            <div className="space-y-3">
              {reports.length === 0 ? (
                <div className="surface-card rounded-2xl p-8 text-center text-sm text-slate-500">
                  No app reports submitted yet.
                </div>
              ) : (
                reports.map((rep) => (
                  <article key={rep.id} className="surface-card rounded-2xl p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-sm text-[#0f172a] flex items-center gap-1.5">
                          <Flag className="h-4 w-4 text-rose-600" />
                          {rep.appName} ({rep.channelHandle})
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Reason: {rep.reason} · By {rep.reporterEmail}
                        </p>
                      </div>
                      <span
                        className={`text-xs font-bold capitalize ${
                          rep.status === 'resolved' ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {rep.status}
                      </span>
                    </div>
                    <p className="text-sm text-slate-700">{rep.details}</p>
                    <div className="flex flex-wrap gap-2">
                      {rep.status !== 'resolved' && (
                        <button
                          type="button"
                          onClick={() => void onResolveReport(rep.id)}
                          className="emerald-btn min-h-[44px] px-5 rounded-full font-semibold text-xs cursor-pointer"
                        >
                          Mark Resolved
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void onDeleteApp(rep.appId)}
                        className="danger-btn min-h-[44px] px-5 rounded-full font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete Reported App
                      </button>
                    </div>
                  </article>
                ))
              )}
            </div>
          )}

          {inboxTab === 'tickets' && (
            <div className="space-y-3">
              {tickets.length === 0 ? (
                <div className="surface-card rounded-2xl p-8 text-center text-sm text-slate-500">
                  No support tickets yet.
                </div>
              ) : (
                tickets.map((t) => (
                  <article key={t.id} className="surface-card rounded-2xl p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-bold text-sm text-[#0f172a] flex items-center gap-1.5">
                          <MessageSquare className="h-4 w-4 text-emerald-600 shrink-0" />
                          <span className="truncate">{t.subject}</span>
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5 break-all">
                          {t.userName} ({t.userEmail}) · {t.category}
                        </p>
                      </div>
                      <span
                        className={`text-xs font-bold capitalize px-3 py-1 rounded-full shrink-0 ${
                          t.status === 'replied'
                            ? 'bg-emerald-600 text-white'
                            : 'bg-amber-500 text-white'
                        }`}
                      >
                        {t.status}
                      </span>
                    </div>
                    <p className="text-sm text-slate-700">{t.message}</p>
                    {t.reply && (
                      <p className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-xs text-emerald-900">
                        <strong>Replied:</strong> {t.reply}
                      </p>
                    )}
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={replyDrafts[t.id] || ''}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))
                        }
                        placeholder="Write reply..."
                        className="flex-1 min-h-[46px] px-4 rounded-xl border border-slate-300 bg-white text-sm text-[#0f172a]"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          const txt = replyDrafts[t.id]?.trim();
                          if (!txt) return;
                          await onReplyTicket(t, txt);
                          setReplyDrafts((prev) => ({ ...prev, [t.id]: '' }));
                          onToast('Reply sent!');
                        }}
                        className="emerald-btn min-h-[46px] px-5 rounded-full font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                      >
                        <Send className="h-3.5 w-3.5" /> Reply
                      </button>
                    </div>
                  </article>
                ))
              )}
            </div>
          )}
        </div>
      )}
      {/* 5. Management Console — Platform Overview, Quick Spam Flag, Flags & Joiners Management */}
      {tab === 'manage' &&
        (() => {
          const totalJoinersAll = channels.reduce(
            (sum, c) => sum + (Array.isArray(c.joiners) ? c.joiners.length : c.joinedBy?.length || 0),
            0
          );
          const totalSupportersAll = channels.reduce((sum, c) => sum + (c.supporters || 0), 0);
          const monetizedCount = channels.filter((c) => Boolean(c.monetized)).length;
          const flaggedOrSuspendedCount = channels.filter(
            (c) =>
              Boolean(c.suspended) ||
              GUIDELINE_LABELS.some((item) => getEffectiveGuidelineState(c, item.key) !== 'none')
          ).length;

          const q = manageQuery.trim().toLowerCase();
          const filteredChannels = channels.filter((ch) => {
            const hasViolation = GUIDELINE_LABELS.some(
              (item) => getEffectiveGuidelineState(ch, item.key) !== 'none'
            );
            if (manageFilter === 'monetized' && !ch.monetized) return false;
            if (manageFilter === 'flagged' && !hasViolation) return false;
            if (manageFilter === 'suspended' && !ch.suspended) return false;
            if (manageFilter === 'official' && !ch.isOfficial) return false;
            if (!q) return true;
            return (
              ch.name.toLowerCase().includes(q) ||
              ch.handle.toLowerCase().includes(q) ||
              (ch.ownerEmail || '').toLowerCase().includes(q)
            );
          });

          return (
            <div className="space-y-4">
              {/* Compact Platform KPI Grid */}
              <section className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="surface-card rounded-2xl p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">Total Channels</p>
                  <p className="font-sans text-xl font-bold text-[#0f172a] tabular-nums mt-0.5">
                    {channels.length}
                  </p>
                </div>
                <div className="surface-card rounded-2xl p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">Monetized</p>
                  <p className="font-sans text-xl font-bold text-emerald-700 tabular-nums mt-0.5">
                    {monetizedCount}
                  </p>
                </div>
                <div className="surface-card rounded-2xl p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">Flagged / Susp.</p>
                  <p className="font-sans text-xl font-bold text-rose-600 tabular-nums mt-0.5">
                    {flaggedOrSuspendedCount}
                  </p>
                </div>
                <div className="surface-card rounded-2xl p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">Total Joiners</p>
                  <p className="font-sans text-xl font-bold text-[#0266b8] tabular-nums mt-0.5">
                    {totalJoinersAll.toLocaleString()}
                  </p>
                </div>
              </section>

              {/* Search & Filter Controls */}
              <section className="surface-card rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-bold text-sm text-[#0f172a] flex items-center gap-1.5">
                    <SlidersHorizontal className="h-4 w-4 text-indigo-600" />
                    Platform Management
                  </h2>
                  <span className="text-[11px] font-medium text-slate-500 tabular-nums">
                    {totalSupportersAll.toLocaleString()} supports · {apps.length} apps
                  </span>
                </div>

                <div className="relative">
                  <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={manageQuery}
                    onChange={(e) => setManageQuery(e.target.value)}
                    placeholder="Search channel name, @handle, or email..."
                    className="w-full h-[44px] pl-10 pr-4 rounded-xl border border-slate-300 bg-white text-sm text-[#0f172a] focus:outline-none focus:border-indigo-600"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'all', label: `All (${channels.length})` },
                      { id: 'monetized', label: `Monetized (${monetizedCount})` },
                      { id: 'flagged', label: `Flagged (${flaggedOrSuspendedCount})` },
                      {
                        id: 'suspended',
                        label: `Suspended (${channels.filter((c) => c.suspended).length})`,
                      },
                      {
                        id: 'official',
                        label: `Official (${channels.filter((c) => c.isOfficial).length})`,
                      },
                    ] as { id: ManageFilter; label: string }[]
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setManageFilter(f.id)}
                      className={`h-[34px] px-3 rounded-full text-[11px] font-semibold border cursor-pointer transition-all active:scale-95 ${
                        manageFilter === f.id
                          ? 'install-btn border-indigo-700/60'
                          : 'secondary-btn'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </section>

              {/* Channel Management Cards */}
              {filteredChannels.length === 0 ? (
                <div className="surface-card rounded-2xl p-8 text-center text-sm text-slate-500">
                  No channels match this filter.
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredChannels.map((ch) => {
                    const badge = getHighestBadge(ch.supporters);
                    const isMonetized = Boolean(ch.monetized);
                    const violationCount = GUIDELINE_LABELS.filter(
                      (item) => getEffectiveGuidelineState(ch, item.key) !== 'none'
                    ).length;
                    const allSixViolated = areAllGuidelinesViolated(ch.guidelines, ch);
                    const canShowDemonetize = !ch.isOfficial && isMonetized && allSixViolated;
                    const chBalanceINR = getChannelBalanceINR(ch);
                    const chCurr = getCurrencyForCountry(ch.country);
                    const chConverted = convertFromINR(chBalanceINR, chCurr.code, fxRatesPayload.rates);
                    const isSpamFlagged = ch.guidelines.spamFakeEngagement === 'flag';
                    const chAppsCount = apps.filter((a) => a.channelId === ch.id).length;
                    const joinersList = Array.isArray(ch.joiners) ? ch.joiners : [];
                    const flagsOpen = expandedFlagsId === ch.id;
                    const joinersOpen = expandedJoinersId === ch.id;

                    return (
                      <section key={ch.id} className="surface-card rounded-2xl p-4 space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <AppLogo
                              name={ch.name}
                              logoUrl={ch.logoUrl}
                              logoGradient={ch.logoGradient}
                              size="sm"
                              shape="circle"
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <h3 className="font-bold text-sm text-[#0f172a] truncate">
                                  {ch.name}
                                </h3>
                                <ChannelBadges
                                  badge={badge}
                                  monetized={isMonetized}
                                  officialDtc={isOfficialCompanyDtcChannel(ch)}
                                  size={18}
                                  className="shrink-0"
                                />
                              </div>
                              <button
                                type="button"
                                onClick={() => onOpenLccPopup?.(ch)}
                                className="font-sans text-xs font-semibold text-[#0266b8] hover:underline truncate block cursor-pointer"
                              >
                                LCC: {ch.handle}
                              </button>
                              <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums truncate">
                                {chAppsCount} apps · {ch.supporters.toLocaleString()} supports ·{' '}
                                {joinersList.length} joiners
                                {!ch.isOfficial && ` · ${violationCount}/6 flags`}
                              </p>
                              <p className="font-sans text-[11px] text-emerald-700 font-medium tabular-nums truncate">
                                {formatINR(chBalanceINR)}
                                {chCurr.code !== 'INR' &&
                                  !isOfficialCompanyDtcChannel(ch) &&
                                  ` · ~${formatCurrencyAmount(chConverted.amount, chCurr.code, chCurr.symbol)} (${chCurr.code})`}
                              </p>
                            </div>
                          </div>

                          <span
                            className={`text-[10px] font-bold uppercase px-2 py-1 rounded-md border shrink-0 ${
                              ch.isOfficial
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                : ch.suspended
                                  ? 'bg-rose-50 border-rose-200 text-rose-700'
                                  : violationCount > 0
                                    ? 'bg-amber-50 border-amber-200 text-amber-700'
                                    : 'bg-slate-50 border-slate-200 text-slate-600'
                            }`}
                          >
                            {ch.isOfficial
                              ? 'Official'
                              : ch.suspended
                                ? 'Suspended'
                                : violationCount > 0
                                  ? `${violationCount}/6 Flag`
                                  : 'Clean'}
                          </span>
                        </div>

                        {/* Quick Action Row */}
                        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
                          {onOpenChannel && (
                            <button
                              type="button"
                              onClick={() => onOpenChannel(ch.id)}
                              className="secondary-btn h-[36px] px-3 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <ExternalLink className="h-3 w-3" /> View
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() =>
                              setExpandedJoinersId(joinersOpen ? null : ch.id)
                            }
                            className={`h-[36px] px-3 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                              joinersOpen ? 'autoplay-btn' : 'secondary-btn'
                            }`}
                          >
                            <Users className="h-3 w-3" /> Joiners ({joinersList.length})
                          </button>

                          {ch.isOfficial ? (
                            <button
                              type="button"
                              onClick={() => onOpenOfficialStudio(ch.id)}
                              className="autoplay-btn h-[36px] px-3 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <LayoutDashboard className="h-3 w-3" /> Open Studio
                            </button>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  void onUpdateGuideline(
                                    ch,
                                    'spamFakeEngagement',
                                    isSpamFlagged ? 'none' : 'flag'
                                  )
                                }
                                className={`h-[36px] px-3 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                                  isSpamFlagged
                                    ? 'bg-amber-600 text-white border border-amber-700'
                                    : 'secondary-btn text-rose-700 hover:bg-rose-50'
                                }`}
                              >
                                <Flag className="h-3 w-3" />
                                {isSpamFlagged ? 'Clear Spam' : 'Spam Flag'}
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedFlagsId(flagsOpen ? null : ch.id)
                                }
                                className={`h-[36px] px-3 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                                  flagsOpen ? 'install-btn' : 'secondary-btn'
                                }`}
                              >
                                <SlidersHorizontal className="h-3 w-3" /> Flags ({violationCount}/6)
                              </button>

                              {ch.suspended && (
                                <button
                                  type="button"
                                  onClick={() => void onRestoreChannel(ch.id)}
                                  className="emerald-btn h-[36px] px-3 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <RotateCcw className="h-3 w-3" /> Restore
                                </button>
                              )}

                              {canShowDemonetize && (
                                <button
                                  type="button"
                                  onClick={() => setDemonetizeTarget(ch)}
                                  className="bg-gradient-to-r from-amber-500 to-orange-600 border border-amber-700/60 text-white h-[36px] px-3 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <AlertOctagon className="h-3 w-3" /> Demonetize
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => setDeleteTarget(ch)}
                                className="danger-btn h-[36px] px-3 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Trash2 className="h-3 w-3" /> Delete
                              </button>
                            </>
                          )}
                        </div>

                        {/* Expanded 6-Guideline Flag Controls */}
                        {flagsOpen && !ch.isOfficial && (
                          <div className="space-y-1.5 pt-2 border-t border-slate-100">
                            {GUIDELINE_LABELS.map((item) => {
                              const current = getEffectiveGuidelineState(ch, item.key);
                              return (
                                <div
                                  key={item.key}
                                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200"
                                >
                                  <span className="text-xs font-medium text-[#0f172a]">
                                    {item.label}
                                  </span>
                                  <div className="flex items-center gap-1">
                                    {(['none', 'warning', 'flag'] as GuidelineState[]).map((st) => (
                                      <button
                                        key={st}
                                        type="button"
                                        onClick={() => void onUpdateGuideline(ch, item.key, st)}
                                        className={`h-[32px] px-2.5 rounded-full text-[10px] font-bold capitalize cursor-pointer ${
                                          current === st
                                            ? st === 'none'
                                              ? 'emerald-btn'
                                              : st === 'warning'
                                                ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white'
                                                : 'danger-btn'
                                            : 'secondary-btn'
                                        }`}
                                      >
                                        {st}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* Expanded Joiners Manager */}
                        {joinersOpen && (
                          <div className="space-y-2 pt-2 border-t border-slate-100">
                            <p className="text-xs font-bold text-slate-700">
                              Channel Joiners ({joinersList.length})
                            </p>
                            {joinersList.length === 0 ? (
                              <p className="text-xs text-slate-500 py-2">No joiners yet.</p>
                            ) : (
                              <div className="space-y-1.5 max-h-56 overflow-y-auto">
                                {joinersList.map((joiner) => (
                                  <div
                                    key={joiner.uid}
                                    className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-50 border border-slate-200"
                                  >
                                    <div className="flex items-center gap-2 min-w-0">
                                      <AppLogo
                                        name={joiner.displayName}
                                        logoUrl={joiner.avatarUrl}
                                        logoGradient={joiner.avatarGradient || 'from-sky-600 to-indigo-700'}
                                        size="sm"
                                        shape="circle"
                                      />
                                      <div className="min-w-0">
                                        <p className="text-xs font-bold text-[#0f172a] truncate">
                                          {joiner.displayName}
                                        </p>
                                        <p className="text-[10px] text-slate-500 truncate">
                                          {joiner.channelHandle ? `${joiner.channelHandle} · ` : ''}
                                          {new Date(joiner.joinedAt).toLocaleDateString()}
                                        </p>
                                      </div>
                                    </div>
                                    {onRemoveChannelJoiner && (
                                      <button
                                        type="button"
                                        onClick={() => void onRemoveChannelJoiner(ch, joiner.uid)}
                                        aria-label={`Remove ${joiner.displayName}`}
                                        className="h-8 px-2.5 rounded-full bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-[10px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                                      >
                                        <UserMinus className="h-3 w-3" /> Remove
                                      </button>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </section>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })()}

      {/* Conditional Demonetize Confirmation Modal (Shared across Channels & Manage tabs) */}
      {demonetizeTarget && (
        <div
          className="fixed inset-0 z-[80] bg-black/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Demonetization"
          onClick={() => setDemonetizeTarget(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 shadow-2xl p-5 space-y-4 animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1.5">
              <h3 className="font-bold text-base text-[#0f172a]">Demonetize this channel?</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Demonetize this channel? This will remove the monetization badge, Join button, and
                Joiners tab for <strong>{demonetizeTarget.name}</strong>.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setDemonetizeTarget(null)}
                className="secondary-btn h-[44px] rounded-full text-xs sm:text-sm font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={confirmBusy}
                onClick={async () => {
                  setConfirmBusy(true);
                  try {
                    await onDemonetizeChannel(demonetizeTarget.id);
                    setDemonetizeTarget(null);
                  } finally {
                    setConfirmBusy(false);
                  }
                }}
                className="danger-btn h-[44px] rounded-full text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-60"
              >
                {confirmBusy ? 'Removing...' : 'Demonetize'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Channel Confirmation Modal (Shared across Channels & Manage tabs) */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-[80] bg-black/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Permanent Channel Deletion"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 shadow-2xl p-5 space-y-4 animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1.5">
              <h3 className="font-bold text-base text-[#0f172a]">Delete channel permanently?</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                This permanently deletes <strong>{deleteTarget.name}</strong> ({deleteTarget.handle}
                ) and its published apps. This action cannot be undone.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="secondary-btn h-[44px] rounded-full text-xs sm:text-sm font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={confirmBusy}
                onClick={async () => {
                  setConfirmBusy(true);
                  try {
                    await onDeleteChannelPermanently(deleteTarget.id);
                    setDeleteTarget(null);
                  } finally {
                    setConfirmBusy(false);
                  }
                }}
                className="danger-btn h-[44px] rounded-full text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-60"
              >
                {confirmBusy ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dedicated 6-Tab Owner Studio Bottom Navigation Bar (Includes Management Tab) */}
      <nav
        aria-label="Owner Studio navigation"
        className="fixed bottom-0 inset-x-0 z-40 pb-safe bg-white border-t border-slate-200 shadow-[0_-2px_10px_rgba(15,23,42,0.06)]"
      >
        <div className="mx-auto max-w-6xl grid grid-cols-6">
          {(
            [
              { id: 'apps', label: 'Apps', Icon: LayoutGrid, count: pendingAppsCount },
              { id: 'official', label: 'Official', Icon: PlusCircle, count: 0 },
              { id: 'channels', label: 'Channels', Icon: Users, count: 0 },
              { id: 'badges', label: 'Badges', Icon: Award, count: 0 },
              { id: 'inbox', label: 'Inbox', Icon: Inbox, count: totalInboxCount },
              { id: 'manage', label: 'Manage', Icon: SlidersHorizontal, count: 0 },
            ] as { id: OwnerTab; label: string; Icon: typeof LayoutGrid; count: number }[]
          ).map(({ id, label, Icon, count }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setTab(id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`relative min-h-[62px] px-0.5 flex flex-col items-center justify-center gap-1 transition-colors active:scale-95 cursor-pointer ${
                  active ? 'text-indigo-600 font-bold' : 'text-slate-600 font-semibold hover:text-[#0f172a]'
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 h-[3px] w-7 rounded-b-full bg-indigo-600"
                  />
                )}
                <span className="relative inline-flex items-center justify-center">
                  <Icon className="h-[19px] w-[19px] shrink-0" />
                  {count > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[15px] h-[15px] px-1 rounded-full bg-red-600 text-white text-[9px] font-bold leading-none flex items-center justify-center tabular-nums">
                      {count > 99 ? '99+' : count}
                    </span>
                  )}
                </span>
                <span className="text-[10px] sm:text-[11px] leading-tight text-center truncate max-w-full">
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
