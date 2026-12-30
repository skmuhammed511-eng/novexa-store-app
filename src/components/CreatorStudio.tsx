import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowLeft,
  Award,
  BarChart3,
  Calendar,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  Eye,
  EyeOff,
  Flag,
  Globe,
  ImagePlus,
  LayoutDashboard,
  Lock,
  Pencil,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  TrendingUp,
  Users,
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
  AppVisibility,
  areAllGuidelinesClean,
  areAllGuidelinesViolated,
  Channel,
  ChannelAppeal,
  checkReservedBrandName,
  COUNTRY_CURRENCY_OPTIONS,
  DEFAULT_GUIDELINES,
  getChannelBalanceINR,
  getChannelDobLockState,
  getCurrencyForCountry,
  getEffectiveChannelAgeViolation,
  getEffectiveGuidelineState,
  getVisibilityLabel,
  GUIDELINE_LABELS,
  isAtLeast15,
  isOfficialCompanyDtcChannel,
  NewAppInput,
  RESERVED_BRAND_ERROR,
  StoreApp,
} from '../types/store';
import {
  AnalyticsRange,
  ANALYTICS_RANGE_OPTIONS,
  buildDailyActivitySeries,
  DailySeriesPoint,
  formatUsageDuration,
  getAppRatingSummary,
} from '../utils/analyticsUtils';
import {
  convertFromINR,
  formatCurrencyAmount,
  formatINR,
  useDailyInrRates,
} from '../utils/currencyUtils';
import { AppLogo } from './AppLogo';
import {
  AppDatePickerModal,
  AppSelectModal,
  formatReadableDate,
  SelectFieldTrigger,
} from './AppPickers';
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
  onOpenLccPopup?: (channel: Channel) => void;
  onPublishApp: (input: NewAppInput, options?: { initialStatus?: 'pending' | 'approved' }) => Promise<void>;
  onUpdateApp?: (
    appId: string,
    patch: {
      name: string;
      description: string;
      logoUrl: string;
      category?: AppCategory;
      isPaid?: boolean;
      visibility?: AppVisibility;
    }
  ) => Promise<void>;
  onDeleteApp?: (appId: string) => Promise<void>;
  isOfficialStudio?: boolean;
  isOwnerAuthenticated?: boolean;
  suppressMonetizedReveal?: boolean;
  onTogglePublicCounts: (channelId: string, show: boolean) => Promise<void>;
  onUpdateChannelLogo: (channelId: string, logoUrl: string) => Promise<void>;
  onUpdateChannelDetails: (
    channelId: string,
    patch: {
      name: string;
      description: string;
      logoUrl: string;
      country?: string;
      birthday?: string;
      birthdayUpdatedAt?: string;
      dobSetAt?: string;
      dobEditCount?: number;
      dobLocked?: boolean;
      guidelines?: Channel['guidelines'];
    }
  ) => Promise<void>;
  onActivatePartner: (channelId: string) => Promise<void>;
  onResetMonetizationTest?: (channelId: string) => Promise<void>;
  onSubmitAppeal: (
    input: Omit<ChannelAppeal, 'id' | 'status' | 'createdAt'>
  ) => Promise<void>;
  onRequestAgeCorrection?: (currentBirthday: string) => void;
  onToast: (msg: string) => void;
}

type StudioTab = StudioInitialTab;
type ChannelTrendMetric = 'autoPlays' | 'usageSeconds' | 'supports' | 'joins' | 'ratingsCount';
type AppTrendMetric = 'autoPlays' | 'usageSeconds' | 'ratingsCount';

export function CreatorStudio({
  t,
  channel,
  apps,
  appeals,
  initialTab = 'dashboard',
  onBack,
  onOpenPublicChannel,
  onOpenLccPopup,
  onPublishApp,
  onUpdateApp,
  onDeleteApp,
  isOfficialStudio = false,
  isOwnerAuthenticated = false,
  suppressMonetizedReveal = false,
  onTogglePublicCounts,
  onUpdateChannelDetails,
  onActivatePartner,
  onResetMonetizationTest,
  onSubmitAppeal,
  onRequestAgeCorrection,
  onToast,
}: CreatorStudioProps) {
  const [tab, setTab] = useState<StudioTab>(initialTab);
  const fxRatesPayload = useDailyInrRates();

  // Publish App / Game form state (inside Create tab)
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [category, setCategory] = useState<AppCategory>('Tools');
  const [description, setDescription] = useState('');
  const [isPaid, setIsPaid] = useState(false);
  const [visibility, setVisibility] = useState<AppVisibility>('public');
  const [publishError, setPublishError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Dedicated Edit Channel modal state (ONLY place to edit Channel Logo, Name, Description, Country, Birthday)
  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState(channel.name);
  const [editDesc, setEditDesc] = useState(channel.description);
  const [editLogo, setEditLogo] = useState(channel.logoUrl);
  const [editCountry, setEditCountry] = useState(channel.country || '');
  const [editBirthday, setEditBirthday] = useState(channel.birthday || '');
  const [editDobConfirmed, setEditDobConfirmed] = useState(false);
  const [editError, setEditError] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Unified native-app-style picker modal state
  const [pickerOpen, setPickerOpen] = useState<
    | null
    | 'create-category'
    | 'create-pricing'
    | 'create-visibility'
    | 'edit-category'
    | 'edit-pricing'
    | 'edit-visibility'
    | 'edit-country'
    | 'edit-birthday'
  >(null);

  // Edit Published App modal state (Logo, Name, Description, Category, Pricing, Visibility — URL permanently locked)
  const [editingApp, setEditingApp] = useState<StoreApp | null>(null);
  const [editAppName, setEditAppName] = useState('');
  const [editAppDesc, setEditAppDesc] = useState('');
  const [editAppLogo, setEditAppLogo] = useState('');
  const [editAppCategory, setEditAppCategory] = useState<AppCategory>('Tools');
  const [editAppIsPaid, setEditAppIsPaid] = useState(false);
  const [editAppVisibility, setEditAppVisibility] = useState<AppVisibility>('public');
  const [editAppError, setEditAppError] = useState('');
  const [savingAppEdit, setSavingAppEdit] = useState(false);

  // 2-Step App Delete Confirmation Modal state (Step 1: Confirm -> Step 2: OK)
  const [deleteFlow, setDeleteFlow] = useState<{ app: StoreApp; step: 1 | 2 } | null>(null);
  const [deletingApp, setDeletingApp] = useState(false);

  const [badgeFilter, setBadgeFilter] = useState<'all' | 'unlocked' | BadgeStageNumber>('all');

  // Appeal chat form state (shown when auto-suspended)
  const [appealReason, setAppealReason] = useState('False Violation / Policy Cleared');
  const [appealMessage, setAppealMessage] = useState('');
  const [sendingAppeal, setSendingAppeal] = useState(false);

  // Universal Cropper state
  const [cropState, setCropState] = useState<{
    file: File;
    target: 'app-logo' | 'channel-logo' | 'edit-app-logo';
  } | null>(null);

  // Interactive 2-step Monetization Flow + Owner DTC Reset confirmation modal
  const [monetizeFlowOpen, setMonetizeFlowOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [resettingTest, setResettingTest] = useState(false);

  // Analytics time-range, daily trend switcher & dedicated Single-App Analytics selection
  const [analyticsRange, setAnalyticsRange] = useState<AnalyticsRange>('28d');
  const [trendMetric, setTrendMetric] = useState<ChannelTrendMetric>('autoPlays');
  const [selectedTrendDayKey, setSelectedTrendDayKey] = useState<string | null>(null);
  const [selectedAnalyticsAppId, setSelectedAnalyticsAppId] = useState<string | null>(null);
  const [appTrendMetric, setAppTrendMetric] = useState<AppTrendMetric>('autoPlays');
  const [selectedAppTrendDayKey, setSelectedAppTrendDayKey] = useState<string | null>(null);

  // Automatic Monetize -> Earning Entry Celebration Popup & Bottom-Tab Swap
  // Strictly held while user remains in the channel/studio session right after monetizing
  const [showMonetizedCelebrate, setShowMonetizedCelebrate] = useState(false);
  const [monetizeAnimPhase, setMonetizeAnimPhase] = useState<'idle' | 'intro' | 'swapped'>(() => {
    if (!channel.monetized) return 'idle';
    if (suppressMonetizedReveal) return 'intro';
    if (
      typeof window !== 'undefined' &&
      window.localStorage.getItem(`novexa_monetize_to_earning_seen_${channel.id}`) === '1'
    ) {
      return 'swapped';
    }
    return 'intro';
  });

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (tab !== 'analytics') {
      setSelectedAnalyticsAppId(null);
    }
  }, [tab]);

  useEffect(() => {
    setSelectedAnalyticsAppId(null);
    setSelectedTrendDayKey(null);
    setSelectedAppTrendDayKey(null);
  }, [channel.id]);

  useEffect(() => {
    const seenKey = `novexa_monetize_to_earning_seen_${channel.id}`;
    if (!channel.monetized) {
      setShowMonetizedCelebrate(false);
      setMonetizeAnimPhase('idle');
      return;
    }
    if (suppressMonetizedReveal || monetizeFlowOpen) {
      // Keep Monetize button visible until user leaves channel/app and returns
      setShowMonetizedCelebrate(false);
      setMonetizeAnimPhase('intro');
      return;
    }
    const alreadySeen =
      typeof window !== 'undefined' && window.localStorage.getItem(seenKey) === '1';
    if (alreadySeen) {
      setMonetizeAnimPhase('swapped');
      setShowMonetizedCelebrate(false);
      return;
    }
    setMonetizeAnimPhase('intro');
    setShowMonetizedCelebrate(true);
    const swapTimer = window.setTimeout(() => {
      setMonetizeAnimPhase('swapped');
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(seenKey, '1');
      }
    }, 1250);
    return () => window.clearTimeout(swapTimer);
  }, [channel.id, channel.monetized, suppressMonetizedReveal, monetizeFlowOpen]);

  const dobLockState = getChannelDobLockState(channel, isOwnerAuthenticated);

  const openEditChannel = () => {
    setEditName(channel.name);
    setEditDesc(channel.description);
    setEditLogo(channel.logoUrl);
    setEditCountry(channel.country || (isOfficialCompanyDtcChannel(channel) ? 'India' : ''));
    setEditBirthday(channel.birthday || '');
    setEditDobConfirmed(false);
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
    const birthdayChanged = Boolean(editBirthday && editBirthday !== (channel.birthday || ''));
    if (birthdayChanged) {
      if (!dobLockState.canEdit) {
        setEditError('Date of birth is locked to prevent misuse.');
        return;
      }
      if (!isOwnerAuthenticated && !isOfficialCompanyDtcChannel(channel) && !isAtLeast15(editBirthday)) {
        setEditError('Creator must be at least 15 years old.');
        return;
      }
      if (!isOwnerAuthenticated && !editDobConfirmed) {
        setEditError('Please confirm the date of birth declaration before saving.');
        return;
      }
    }

    setSavingEdit(true);
    try {
      const nowIso = new Date().toISOString();
      const hadExistingDob = Boolean(channel.birthday);
      const nextGuidelines = birthdayChanged
        ? {
            ...DEFAULT_GUIDELINES,
            ...channel.guidelines,
            ageEligibility: isAtLeast15(editBirthday) ? ('none' as const) : ('flag' as const),
          }
        : undefined;

      await onUpdateChannelDetails(channel.id, {
        name: editName.trim(),
        description: editDesc.trim(),
        logoUrl: editLogo.trim(),
        ...(editCountry.trim() ? { country: editCountry.trim() } : {}),
        ...(birthdayChanged
          ? {
              birthday: editBirthday,
              birthdayUpdatedAt: nowIso,
              dobSetAt: channel.dobSetAt || (hadExistingDob ? channel.birthdayUpdatedAt || channel.joinDate : nowIso),
              dobEditCount: isOwnerAuthenticated
                ? channel.dobEditCount ?? 0
                : hadExistingDob
                  ? (channel.dobEditCount ?? 0) + 1
                  : 0,
              dobLocked: isOwnerAuthenticated ? Boolean(channel.dobLocked) : hadExistingDob,
              guidelines: nextGuidelines,
            }
          : {}),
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
  const totalUsageSeconds = useMemo(
    () =>
      Math.max(
        channel.totalUsageSeconds || 0,
        channelApps.reduce((s, a) => s + (a.usageSeconds || 0), 0)
      ),
    [channel.totalUsageSeconds, channelApps]
  );
  const totalUsageMinutes = Math.round(totalUsageSeconds / 60);

  const channelRatingSummary = useMemo(() => {
    let totalCount = 0;
    let weightedSum = 0;
    channelApps.forEach((app) => {
      const summary = getAppRatingSummary(app);
      if (summary.count > 0) {
        totalCount += summary.count;
        weightedSum += summary.average * summary.count;
      }
    });
    return {
      average: totalCount > 0 ? weightedSum / totalCount : 0,
      count: totalCount,
    };
  }, [channelApps]);

  const channelDailySeries = useMemo(
    () => buildDailyActivitySeries(channel.dailyStats, analyticsRange),
    [channel.dailyStats, analyticsRange]
  );

  const selectedAnalyticsApp = useMemo(
    () =>
      selectedAnalyticsAppId
        ? channelApps.find((a) => a.id === selectedAnalyticsAppId) || null
        : null,
    [channelApps, selectedAnalyticsAppId]
  );

  const selectedAppDailySeries = useMemo(
    () =>
      selectedAnalyticsApp
        ? buildDailyActivitySeries(selectedAnalyticsApp.dailyStats, analyticsRange)
        : null,
    [selectedAnalyticsApp, analyticsRange]
  );

  const selectedAppRatingSummary = useMemo(
    () => (selectedAnalyticsApp ? getAppRatingSummary(selectedAnalyticsApp) : null),
    [selectedAnalyticsApp]
  );

  const highestBadge = getHighestBadge(channel.supporters);
  const isCompanyDtc = isOfficialCompanyDtcChannel(channel);
  const allGuidelinesClean = isCompanyDtc ? true : areAllGuidelinesClean(channel.guidelines, channel);
  const allGuidelinesViolated = isCompanyDtc ? false : areAllGuidelinesViolated(channel.guidelines, channel);
  const underageHardBlocked = isCompanyDtc ? false : getEffectiveChannelAgeViolation(channel);
  // IMPORTANT: Reflect persisted monetization state directly — never silently auto-demonetize
  const isMonetized = Boolean(channel.monetized);
  const joinersCount = Array.isArray(channel.joiners)
    ? channel.joiners.length
    : Array.isArray(channel.joinedBy)
      ? channel.joinedBy.length
      : 0;

  useEffect(() => {
    if (!isMonetized && trendMetric === 'joins') {
      setTrendMetric('autoPlays');
    }
  }, [isMonetized, trendMetric]);
  const activeViolationsCount = isCompanyDtc
    ? 0
    : GUIDELINE_LABELS.filter((item) => getEffectiveGuidelineState(channel, item.key) !== 'none').length;
  const earningsCurrency = getCurrencyForCountry(channel.country, isCompanyDtc);
  const balanceINR = getChannelBalanceINR(channel);
  const { amount: convertedDisplayAmount } = convertFromINR(
    balanceINR,
    earningsCurrency.code,
    fxRatesPayload.rates
  );

  // Exact 3 Progress Criteria + 6 Guidelines (fulfilled cleanly for official company DTC channel)
  const critSupporters = isCompanyDtc ? true : channel.supporters >= 300;
  const critAutoPlays = isCompanyDtc
    ? true
    : uniqueAutoPlays >= 1000 || totalAutoPlays >= 3000;
  const critUsageTime = isCompanyDtc ? true : totalUsageMinutes >= 1200;
  const allCriteriaMet =
    critSupporters &&
    critAutoPlays &&
    critUsageTime &&
    allGuidelinesClean &&
    !allGuidelinesViolated &&
    !underageHardBlocked;

  const openEditApp = (app: StoreApp) => {
    setEditingApp(app);
    setEditAppName(app.name);
    setEditAppDesc(app.description);
    setEditAppLogo(app.logoUrl || '');
    setEditAppCategory(app.category || 'Tools');
    setEditAppIsPaid(Boolean(app.isPaid));
    setEditAppVisibility(app.visibility === 'supporters' ? 'unlisted' : app.visibility || 'public');
    setEditAppError('');
  };

  const handleUploadEditAppLogo = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !file.type.startsWith('image/')) return;
    setCropState({ file, target: 'edit-app-logo' });
  };

  const handleSaveEditApp = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingApp || !onUpdateApp) return;
    setEditAppError('');
    if (!editAppName.trim()) {
      setEditAppError('App name is required.');
      return;
    }
    if (!exemptBrandCheck && checkReservedBrandName(editAppName)) {
      setEditAppError(RESERVED_BRAND_ERROR);
      return;
    }
    if (editAppDesc.trim().length < 10) {
      setEditAppError('Description must be at least 10 characters.');
      return;
    }
    setSavingAppEdit(true);
    try {
      await onUpdateApp(editingApp.id, {
        name: editAppName.trim(),
        description: editAppDesc.trim(),
        logoUrl: editAppLogo.trim(),
        category: editAppCategory,
        isPaid: editAppIsPaid,
        visibility: editAppVisibility,
      });
      setEditingApp(null);
    } catch (err) {
      setEditAppError(
        err instanceof Error ? err.message : 'Could not save app changes. Please try again.'
      );
    } finally {
      setSavingAppEdit(false);
    }
  };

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
    setPublishError('');
    if (!exemptBrandCheck && checkReservedBrandName(name)) {
      setPublishError(RESERVED_BRAND_ERROR);
      onToast(RESERVED_BRAND_ERROR);
      return;
    }
    const norm = normalizeExternalUrl(url);
    if (
      !name.trim() ||
      !norm.startsWith('https://') ||
      !isSafeHttpUrl(norm) ||
      description.trim().length < 10
    ) {
      const msg = 'Provide App Name, a valid https:// website URL, and a short description.';
      setPublishError(msg);
      onToast(msg);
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
          isPaid,
          visibility,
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
      setIsPaid(false);
      setVisibility('public');
      setPublishError('');
      onToast(
        status === 'approved'
          ? 'Published live on Novexa Store!'
          : 'Submitted! Pending Owner approval.'
      );
      setTab('dashboard');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not submit app to Firestore.';
      setPublishError(msg);
      onToast(msg);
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
          } else if (target === 'edit-app-logo') {
            setEditAppLogo(dataUrl);
          }
        }}
      />

      {/* Native-App-Style Picker Popups (zero ugly browser selects) */}
      <AppSelectModal
        open={pickerOpen === 'create-category'}
        title="Select App Category"
        value={category}
        searchable
        searchPlaceholder="Search category..."
        options={APP_CATEGORIES.map((cat) => ({ value: cat, label: cat }))}
        onSelect={(val) => setCategory(val as AppCategory)}
        onClose={() => setPickerOpen(null)}
      />
      <AppSelectModal
        open={pickerOpen === 'create-pricing'}
        title="Select Pricing"
        value={isPaid ? 'paid' : 'free'}
        options={[
          { value: 'free', label: 'Free', sublabel: 'Available at zero cost' },
          { value: 'paid', label: 'Paid', sublabel: 'Paid release or subscription' },
        ]}
        onSelect={(val) => setIsPaid(val === 'paid')}
        onClose={() => setPickerOpen(null)}
      />
      <AppSelectModal
        open={pickerOpen === 'create-visibility'}
        title="Select Visibility"
        value={visibility === 'supporters' ? 'unlisted' : visibility}
        options={[
          { value: 'public', label: 'Public', sublabel: 'Visible to everyone in Novexa Store' },
          { value: 'unlisted', label: 'Unlisted', sublabel: 'Only users who support your channel' },
          { value: 'private', label: 'Private', sublabel: 'Only you can open it (no monetization count)' },
        ]}
        onSelect={(val) => setVisibility(val as AppVisibility)}
        onClose={() => setPickerOpen(null)}
      />
      <AppSelectModal
        open={pickerOpen === 'edit-category'}
        title="Select App Category"
        value={editAppCategory}
        searchable
        searchPlaceholder="Search category..."
        options={APP_CATEGORIES.map((cat) => ({ value: cat, label: cat }))}
        onSelect={(val) => setEditAppCategory(val as AppCategory)}
        onClose={() => setPickerOpen(null)}
      />
      <AppSelectModal
        open={pickerOpen === 'edit-pricing'}
        title="Select Pricing"
        value={editAppIsPaid ? 'paid' : 'free'}
        options={[
          { value: 'free', label: 'Free', sublabel: 'Available at zero cost' },
          { value: 'paid', label: 'Paid', sublabel: 'Paid release or subscription' },
        ]}
        onSelect={(val) => setEditAppIsPaid(val === 'paid')}
        onClose={() => setPickerOpen(null)}
      />
      <AppSelectModal
        open={pickerOpen === 'edit-visibility'}
        title="Select Visibility"
        value={editAppVisibility === 'supporters' ? 'unlisted' : editAppVisibility}
        options={[
          { value: 'public', label: 'Public', sublabel: 'Visible to everyone in Novexa Store' },
          { value: 'unlisted', label: 'Unlisted', sublabel: 'Only users who support your channel' },
          { value: 'private', label: 'Private', sublabel: 'Only you can open it (no monetization count)' },
        ]}
        onSelect={(val) => setEditAppVisibility(val as AppVisibility)}
        onClose={() => setPickerOpen(null)}
      />
      <AppSelectModal
        open={pickerOpen === 'edit-country'}
        title="Select Country"
        subtitle="India & neighboring countries shown first"
        value={editCountry}
        searchable
        searchPlaceholder="Search country..."
        options={COUNTRY_CURRENCY_OPTIONS.map((opt) => ({
          value: opt.country,
          label: opt.country,
          badge: `${opt.code} · ${opt.symbol.trim()}`,
        }))}
        onSelect={(val) => setEditCountry(val)}
        onClose={() => setPickerOpen(null)}
      />
      <AppDatePickerModal
        open={pickerOpen === 'edit-birthday'}
        title="Update Date of Birth (15+)"
        subtitle="Minimum age 15+ required. You have 1 correction within 24 hours of creation."
        value={editBirthday}
        onConfirm={(iso) => {
          setEditBirthday(iso);
          setEditDobConfirmed(false);
          if (editError) setEditError('');
        }}
        onClose={() => setPickerOpen(null)}
      />

      {/* Dedicated Edit Published App Modal (Logo, Name, Description, Pricing — URL LOCKED) */}
      {editingApp && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Edit Published App"
          onClick={() => setEditingApp(null)}
        >
          <div
            className="w-full sm:max-w-md max-h-[90dvh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-white border border-slate-300 shadow-2xl overflow-hidden animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 px-4 py-3.5 border-b border-slate-200">
              <h2 className="font-bold text-base text-[#0f172a]">Edit App</h2>
              <button
                type="button"
                onClick={() => setEditingApp(null)}
                aria-label="Close Edit App"
                className="p-2 shrink-0 text-[#0f172a] hover:bg-slate-100 rounded-lg active:scale-95 transition-all inline-flex items-center justify-center cursor-pointer"
              >
                <X className="h-5 w-5" strokeWidth={2.2} />
              </button>
            </div>

            <form
              onSubmit={(e) => void handleSaveEditApp(e)}
              className="flex-1 overflow-y-auto p-5 space-y-4 pb-safe"
            >
              <div className="flex flex-col items-center gap-3">
                <AppLogo
                  name={editAppName || editingApp.name}
                  logoUrl={editAppLogo}
                  logoGradient={editingApp.logoGradient}
                  size="xl"
                  shape="square"
                />
                <div className="w-full flex flex-col sm:flex-row gap-2">
                  <input
                    type="url"
                    value={editAppLogo}
                    onChange={(e) => setEditAppLogo(e.target.value)}
                    placeholder="App Logo URL (optional)"
                    className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm text-[#0f172a]"
                  />
                  <label className="secondary-btn h-[44px] px-4 rounded-full text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap">
                    <ImagePlus className="h-4 w-4 text-[#0266b8]" />
                    Upload & Crop
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleUploadEditAppLogo}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">App Name *</label>
                <input
                  type="text"
                  required
                  value={editAppName}
                  onChange={(e) => {
                    setEditAppName(e.target.value);
                    if (editAppError) setEditAppError('');
                  }}
                  className="w-full min-h-[48px] px-4 rounded-xl border border-slate-300 bg-white text-sm text-[#0f172a]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5 text-slate-500" />
                  App Link (Locked)
                </label>
                <input
                  type="url"
                  value={editingApp.url}
                  disabled
                  readOnly
                  className="w-full min-h-[46px] px-4 rounded-xl border border-slate-200 bg-slate-100 text-xs sm:text-sm text-slate-500 cursor-not-allowed select-all"
                />
                <p className="text-[11px] font-medium text-slate-500 pt-0.5">
                  Link cannot be changed after publishing.
                </p>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Category</label>
                <SelectFieldTrigger
                  valueLabel={editAppCategory}
                  onClick={() => setPickerOpen('edit-category')}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Pricing</label>
                <SelectFieldTrigger
                  valueLabel={editAppIsPaid ? 'Paid' : 'Free'}
                  onClick={() => setPickerOpen('edit-pricing')}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Visibility</label>
                <SelectFieldTrigger
                  valueLabel={
                    editAppVisibility === 'public'
                      ? 'Public — Everyone'
                      : editAppVisibility === 'unlisted' || editAppVisibility === 'supporters'
                        ? 'Unlisted — Supporters Only'
                        : 'Private — Only You'
                  }
                  onClick={() => setPickerOpen('edit-visibility')}
                />
                <p className="text-[11px] text-slate-500 leading-snug pt-0.5">
                  {editAppVisibility === 'public'
                    ? 'Visible to everyone in Novexa Store.'
                    : editAppVisibility === 'unlisted' || editAppVisibility === 'supporters'
                      ? 'Visible only to users who support your channel.'
                      : 'Only you can open this app. Your own plays and usage time do not count toward monetization.'}
                </p>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Description (min 10 chars) *</label>
                <textarea
                  rows={3}
                  required
                  value={editAppDesc}
                  onChange={(e) => {
                    setEditAppDesc(e.target.value);
                    if (editAppError) setEditAppError('');
                  }}
                  className="w-full p-3.5 rounded-xl border border-slate-300 bg-white text-sm text-[#0f172a] resize-none"
                />
              </div>

              {editAppError && (
                <p className="text-xs font-semibold text-rose-600">{editAppError}</p>
              )}

              <button
                type="submit"
                disabled={savingAppEdit}
                className="autoplay-btn w-full min-h-[48px] rounded-full font-bold text-sm cursor-pointer disabled:opacity-60"
              >
                {savingAppEdit ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          </div>
        </div>
      )}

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

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">
                  Country (sets earnings currency)
                </label>
                <SelectFieldTrigger
                  valueLabel={editCountry}
                  placeholder="Search & select country"
                  icon={<Globe className="h-4.5 w-4.5" />}
                  onClick={() => setPickerOpen('edit-country')}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-[#0266b8]" />
                  Date of Birth (15+ required)
                </label>
                <SelectFieldTrigger
                  valueLabel={formatReadableDate(editBirthday)}
                  placeholder="Select date of birth"
                  icon={<Calendar className="h-4.5 w-4.5" />}
                  disabled={!dobLockState.canEdit}
                  onClick={() => {
                    if (dobLockState.canEdit) setPickerOpen('edit-birthday');
                  }}
                />
                {!dobLockState.canEdit ? (
                  <div className="space-y-2 pt-0.5">
                    <p className="text-[11px] text-slate-500 font-medium flex items-center gap-1.5">
                      <Lock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      Date of birth is locked to prevent misuse.
                    </p>
                    {onRequestAgeCorrection && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditOpen(false);
                          onRequestAgeCorrection(channel.birthday || '');
                        }}
                        className="secondary-btn h-[36px] px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        Request Age Correction
                      </button>
                    )}
                  </div>
                ) : (
                  editBirthday &&
                  editBirthday !== (channel.birthday || '') &&
                  !isOwnerAuthenticated && (
                    <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={editDobConfirmed}
                        onChange={(e) => {
                          setEditDobConfirmed(e.target.checked);
                          if (editError) setEditError('');
                        }}
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#0266b8] focus:ring-[#0266b8] shrink-0"
                      />
                      <span className="text-[11px] text-slate-700 leading-snug">
                        I confirm my date of birth is accurate. False age information may lead to
                        loss of monetization or channel removal.
                      </span>
                    </label>
                  )
                )}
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
            <button
              type="button"
              onClick={() => onOpenLccPopup?.(channel)}
              className="font-sans font-semibold text-xs text-[#0266b8] hover:underline truncate cursor-pointer block text-left max-w-full"
            >
              LCC: {channel.handle}
            </button>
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
                All 6 community guidelines currently have active warnings or flags. Submit an appeal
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

      {/* 1. STUDIO CONTENT HOME (Strictly Channel Header + Content List — NO aggregate analytics here!) */}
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
              <div>
                <h3 className="font-bold text-base text-[#0f172a]">
                  Content ({channelApps.length})
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Manage your published web apps and games.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTab('create')}
                className="py-1.5 px-3.5 rounded-full autoplay-btn text-xs font-bold inline-flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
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
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200"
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
                      <div className="flex items-center gap-2 min-w-0">
                        <p className="font-bold text-sm text-[#0f172a] leading-snug truncate">
                          {app.name}
                        </p>
                        <span
                          className={`text-[10px] font-bold capitalize px-2 py-0.5 rounded-full shrink-0 ${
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
                      <p className="text-xs text-slate-600 tabular-nums mt-0.5">
                        {app.category} · {app.isPaid ? 'Paid' : 'Free'} ·{' '}
                        {getVisibilityLabel(app.visibility)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-2 shrink-0">
                    {onUpdateApp && (
                      <button
                        type="button"
                        onClick={() => openEditApp(app)}
                        className="secondary-btn h-[36px] px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                    )}
                    {onDeleteApp && (
                      <button
                        type="button"
                        onClick={() => setDeleteFlow({ app, step: 1 })}
                        className="h-[36px] px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition-colors active:scale-95"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </section>
        </div>
      )}

      {/* 2. ANALYTICS — Spacious Mobile-First Channel & Dedicated Single-App Analytics */}
      {tab === 'analytics' && (
        <div className="min-h-[calc(100dvh-176px)] flex flex-col gap-5 pb-2">
          {selectedAnalyticsApp && selectedAppDailySeries && selectedAppRatingSummary ? (
            /* DEDICATED SINGLE-APP ANALYTICS VIEW */
            <>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedAnalyticsAppId(null);
                      setSelectedAppTrendDayKey(null);
                    }}
                    aria-label="Back to Channel Analytics"
                    className="h-11 w-11 -ml-1 rounded-xl text-[#0f172a] hover:bg-slate-100 active:scale-95 transition-all inline-flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <ArrowLeft className="h-5 w-5" strokeWidth={2.2} />
                  </button>
                  <AppLogo
                    name={selectedAnalyticsApp.name}
                    logoUrl={selectedAnalyticsApp.logoUrl}
                    logoGradient={selectedAnalyticsApp.logoGradient}
                    size="sm"
                    shape="square"
                  />
                  <div className="min-w-0">
                    <h2 className="font-bold text-base sm:text-lg text-[#0f172a] leading-tight truncate">
                      {selectedAnalyticsApp.name}
                    </h2>
                    <p className="text-xs text-slate-500 truncate mt-0.5">
                      {selectedAnalyticsApp.category} ·{' '}
                      {getVisibilityLabel(selectedAnalyticsApp.visibility)}
                    </p>
                  </div>
                </div>
                {onUpdateApp && (
                  <button
                    type="button"
                    onClick={() => openEditApp(selectedAnalyticsApp)}
                    className="secondary-btn h-[38px] px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                )}
              </div>

              {/* Date Range Filter Pills */}
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                {ANALYTICS_RANGE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setAnalyticsRange(opt.id);
                      setSelectedAppTrendDayKey(null);
                    }}
                    className={`h-[38px] px-4 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-all active:scale-95 cursor-pointer border ${
                      analyticsRange === opt.id
                        ? 'autoplay-btn border-blue-700/60'
                        : 'secondary-btn'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {/* Single-App 4 KPI Cards */}
              <div className="grid grid-cols-2 gap-3.5 sm:gap-4">
                <div className="surface-card rounded-2xl p-4 sm:p-5 min-h-[118px] flex flex-col justify-between">
                  <p className="text-xs font-semibold text-slate-500 whitespace-nowrap">Auto Play</p>
                  <p className="font-sans text-2xl sm:text-3xl font-bold text-[#0266b8] tabular-nums leading-none mt-2">
                    {(analyticsRange === 'all'
                      ? selectedAnalyticsApp.autoPlays
                      : selectedAppDailySeries.totals.autoPlays
                    ).toLocaleString()}
                  </p>
                  <p className="text-[11px] font-medium text-slate-500 tabular-nums mt-2 truncate">
                    {analyticsRange === 'all'
                      ? `${(selectedAnalyticsApp.uniqueAutoPlayUsers?.length || 0).toLocaleString()} unique players`
                      : `Selected ${ANALYTICS_RANGE_OPTIONS.find((r) => r.id === analyticsRange)?.label} plays`}
                  </p>
                </div>

                <div className="surface-card rounded-2xl p-4 sm:p-5 min-h-[118px] flex flex-col justify-between">
                  <p className="text-xs font-semibold text-slate-500 whitespace-nowrap">Use Time</p>
                  <p className="font-sans text-2xl sm:text-3xl font-bold text-emerald-700 tabular-nums leading-none mt-2">
                    {formatUsageDuration(
                      analyticsRange === 'all'
                        ? selectedAnalyticsApp.usageSeconds || 0
                        : selectedAppDailySeries.totals.usageSeconds
                    )}
                  </p>
                  <p className="text-[11px] font-medium text-slate-500 tabular-nums mt-2 truncate">
                    {analyticsRange === 'all'
                      ? 'Total active duration'
                      : `Selected ${ANALYTICS_RANGE_OPTIONS.find((r) => r.id === analyticsRange)?.label} duration`}
                  </p>
                </div>

                <div className="surface-card rounded-2xl p-4 sm:p-5 min-h-[118px] flex flex-col justify-between">
                  <p className="text-xs font-semibold text-slate-500 whitespace-nowrap">Rating</p>
                  <p className="font-sans text-2xl sm:text-3xl font-bold text-amber-600 tabular-nums leading-none mt-2">
                    {selectedAppRatingSummary.count > 0
                      ? `${selectedAppRatingSummary.average.toFixed(1)} ★`
                      : '0.0 ★'}
                  </p>
                  <p className="text-[11px] font-medium text-slate-500 tabular-nums mt-2 truncate">
                    {selectedAppRatingSummary.count > 0
                      ? `From ${selectedAppRatingSummary.count} ratings`
                      : 'No ratings yet'}
                  </p>
                </div>

                <div className="surface-card rounded-2xl p-4 sm:p-5 min-h-[118px] flex flex-col justify-between">
                  <p className="text-xs font-semibold text-slate-500 whitespace-nowrap">Reviews</p>
                  <p className="font-sans text-2xl sm:text-3xl font-bold text-[#0f172a] tabular-nums leading-none mt-2">
                    {selectedAppRatingSummary.count.toLocaleString()}
                  </p>
                  <p className="text-[11px] font-medium text-slate-500 tabular-nums mt-2 truncate">
                    {selectedAppRatingSummary.writtenReviews.filter((r) => Boolean(r.comment?.trim())).length}{' '}
                    written reviews
                  </p>
                </div>
              </div>

              {/* 5-Star to 1-Star Distribution Bars */}
              <section className="surface-card rounded-2xl p-5 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-sm sm:text-base text-[#0f172a]">
                      Rating Breakdown
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      5-star to 1-star distribution across all viewers
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-sm font-bold text-amber-600 tabular-nums shrink-0">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
                    {selectedAppRatingSummary.average.toFixed(1)}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {([5, 4, 3, 2, 1] as const).map((star) => {
                    const starCount = selectedAppRatingSummary.distribution[star];
                    const pct =
                      selectedAppRatingSummary.count > 0
                        ? Math.round((starCount / selectedAppRatingSummary.count) * 100)
                        : 0;
                    return (
                      <div key={star} className="flex items-center gap-3">
                        <span className="w-10 text-xs font-bold text-[#0f172a] tabular-nums shrink-0 inline-flex items-center gap-1">
                          {star}
                          <Star className="h-3 w-3 fill-amber-400 text-amber-500" />
                        </span>
                        <div className="flex-1 h-2.5 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-amber-400 transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="w-12 text-right text-xs font-semibold text-slate-600 tabular-nums shrink-0">
                          {starCount}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Single-App Daily Activity Trend */}
              <DailyActivityTrendCard
                title="App Daily Activity"
                points={selectedAppDailySeries.points}
                activeRows={selectedAppDailySeries.activeRows}
                metric={appTrendMetric}
                metricOptions={[
                  { id: 'autoPlays', label: 'Auto Play' },
                  { id: 'usageSeconds', label: 'Use Time' },
                  { id: 'ratingsCount', label: 'Ratings' },
                ]}
                onMetricChange={(m) => {
                  setAppTrendMetric(m as AppTrendMetric);
                  setSelectedAppTrendDayKey(null);
                }}
                selectedDayKey={selectedAppTrendDayKey}
                onSelectDayKey={setSelectedAppTrendDayKey}
                showSupport={false}
                showJoin={false}
              />

              {/* Written Viewer Reviews Preview */}
              <section className="surface-card rounded-2xl p-5 space-y-3">
                <h3 className="font-bold text-sm sm:text-base text-[#0f172a]">
                  Recent Viewer Reviews
                </h3>
                {selectedAppRatingSummary.writtenReviews.length === 0 ? (
                  <p className="text-xs sm:text-sm text-slate-500 py-3 text-center">
                    No viewer ratings or reviews submitted yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {selectedAppRatingSummary.writtenReviews.slice(0, 10).map((rev) => (
                      <div
                        key={rev.userId}
                        className="rounded-xl bg-slate-50 border border-slate-200/90 p-3.5 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-xs sm:text-sm text-[#0f172a] truncate">
                            {rev.userName || 'Viewer'}
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-amber-500 shrink-0">
                            {[1, 2, 3, 4, 5].map((n) => (
                              <Star
                                key={n}
                                className={`h-3.5 w-3.5 ${
                                  n <= rev.stars
                                    ? 'fill-amber-400 text-amber-500'
                                    : 'text-slate-300'
                                }`}
                              />
                            ))}
                          </span>
                        </div>
                        {rev.comment?.trim() && (
                          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                            {rev.comment}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </>
          ) : (
            /* CHANNEL OVERVIEW ANALYTICS */
            <>
              {/* Date Range Filter Pills */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                  {ANALYTICS_RANGE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setAnalyticsRange(opt.id);
                        setSelectedTrendDayKey(null);
                      }}
                      className={`h-[38px] px-4 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-all active:scale-95 cursor-pointer border ${
                        analyticsRange === opt.id
                          ? 'autoplay-btn border-blue-700/60'
                          : 'secondary-btn'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Strict 3-Row Top KPI Grid */}
              <div className="grid grid-cols-2 gap-3.5 sm:gap-4">
                {isMonetized ? (
                  <>
                    {/* Row 1 Left: Join */}
                    <div className="surface-card rounded-2xl p-4 sm:p-5 min-h-[120px] flex flex-col justify-between">
                      <p className="text-xs font-semibold text-slate-500 whitespace-nowrap">Join</p>
                      <p className="font-sans text-2xl sm:text-3xl font-bold text-indigo-700 tabular-nums leading-none mt-2">
                        {joinersCount.toLocaleString()}
                      </p>
                      <p className="text-[11px] font-medium text-slate-500 tabular-nums mt-2 truncate">
                        {analyticsRange !== 'all' && channelDailySeries.totals.joins > 0
                          ? `+${channelDailySeries.totals.joins} in ${ANALYTICS_RANGE_OPTIONS.find((r) => r.id === analyticsRange)?.label}`
                          : 'Total joiners'}
                      </p>
                    </div>

                    {/* Row 1 Right: Support */}
                    <div className="surface-card rounded-2xl p-4 sm:p-5 min-h-[120px] flex flex-col justify-between">
                      <p className="text-xs font-semibold text-slate-500 whitespace-nowrap">
                        Support
                      </p>
                      <p className="font-sans text-2xl sm:text-3xl font-bold text-pink-700 tabular-nums leading-none mt-2">
                        {channel.supporters.toLocaleString()}
                      </p>
                      <p className="text-[11px] font-medium text-slate-500 tabular-nums mt-2 truncate">
                        {analyticsRange !== 'all' && channelDailySeries.totals.supports > 0
                          ? `+${channelDailySeries.totals.supports} in ${ANALYTICS_RANGE_OPTIONS.find((r) => r.id === analyticsRange)?.label}`
                          : 'Total supports'}
                      </p>
                    </div>
                  </>
                ) : (
                  /* NOT Monetized — Row 1 Full Width: Support */
                  <div className="surface-card rounded-2xl p-4 sm:p-5 min-h-[118px] col-span-2 flex flex-col justify-between">
                    <p className="text-xs font-semibold text-slate-500 whitespace-nowrap">
                      Support
                    </p>
                    <p className="font-sans text-3xl font-bold text-pink-700 tabular-nums leading-none mt-2">
                      {channel.supporters.toLocaleString()}
                    </p>
                    <p className="text-[11px] font-medium text-slate-500 tabular-nums mt-2 truncate">
                      {analyticsRange !== 'all' && channelDailySeries.totals.supports > 0
                        ? `+${channelDailySeries.totals.supports} new in ${ANALYTICS_RANGE_OPTIONS.find((r) => r.id === analyticsRange)?.label} · Total channel supporters`
                        : 'Total channel supporters'}
                    </p>
                  </div>
                )}

                {/* Row 2 Left: Releases (Keep exact "Releases" label) */}
                <div className="surface-card rounded-2xl p-4 sm:p-5 min-h-[120px] flex flex-col justify-between">
                  <p className="text-xs font-semibold text-slate-500 whitespace-nowrap">Releases</p>
                  <p className="font-sans text-2xl sm:text-3xl font-bold text-[#0f172a] tabular-nums leading-none mt-2">
                    {channelApps.length.toLocaleString()}
                  </p>
                  <p className="text-[11px] font-medium text-slate-500 tabular-nums mt-2 truncate">
                    Published apps &amp; games
                  </p>
                </div>

                {/* Row 2 Right: Auto Play */}
                <div className="surface-card rounded-2xl p-4 sm:p-5 min-h-[120px] flex flex-col justify-between">
                  <p className="text-xs font-semibold text-slate-500 whitespace-nowrap">
                    Auto Play
                  </p>
                  <p className="font-sans text-2xl sm:text-3xl font-bold text-[#0266b8] tabular-nums leading-none mt-2">
                    {(analyticsRange === 'all'
                      ? totalAutoPlays
                      : channelDailySeries.totals.autoPlays
                    ).toLocaleString()}
                  </p>
                  <p className="text-[11px] font-medium text-slate-500 tabular-nums mt-2 truncate">
                    {analyticsRange === 'all'
                      ? `${uniqueAutoPlays.toLocaleString()} unique players`
                      : `Last ${ANALYTICS_RANGE_OPTIONS.find((r) => r.id === analyticsRange)?.label} plays`}
                  </p>
                </div>

                {/* Row 3 Left: Rating */}
                <div className="surface-card rounded-2xl p-4 sm:p-5 min-h-[120px] flex flex-col justify-between">
                  <p className="text-xs font-semibold text-slate-500 whitespace-nowrap">Rating</p>
                  <p className="font-sans text-2xl sm:text-3xl font-bold text-amber-600 tabular-nums leading-none mt-2">
                    {channelRatingSummary.count > 0
                      ? `${channelRatingSummary.average.toFixed(1)} ★`
                      : '0.0 ★'}
                  </p>
                  <p className="text-[11px] font-medium text-slate-500 tabular-nums mt-2 truncate">
                    {channelRatingSummary.count > 0
                      ? `${channelRatingSummary.count} ${channelRatingSummary.count === 1 ? 'review' : 'reviews'}`
                      : 'No ratings yet'}
                  </p>
                </div>

                {/* Row 3 Right: Use Time */}
                <div className="surface-card rounded-2xl p-4 sm:p-5 min-h-[120px] flex flex-col justify-between">
                  <p className="text-xs font-semibold text-slate-500 whitespace-nowrap">Use Time</p>
                  <p className="font-sans text-2xl sm:text-3xl font-bold text-emerald-700 tabular-nums leading-none mt-2">
                    {formatUsageDuration(
                      analyticsRange === 'all'
                        ? totalUsageSeconds
                        : channelDailySeries.totals.usageSeconds
                    )}
                  </p>
                  <p className="text-[11px] font-medium text-slate-500 tabular-nums mt-2 truncate">
                    {analyticsRange === 'all'
                      ? `${totalUsageMinutes.toLocaleString()} min total`
                      : `Last ${ANALYTICS_RANGE_OPTIONS.find((r) => r.id === analyticsRange)?.label} duration`}
                  </p>
                </div>
              </div>

              {/* Subtle Earnings Balance Card for Monetized Channels */}
              {isMonetized && (
                <section className="surface-card rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-11 w-11 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                      <Wallet className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        Earnings Balance · {earningsCurrency.code}
                      </p>
                      <p className="font-sans text-lg sm:text-xl font-bold text-[#0f172a] tabular-nums mt-0.5 truncate">
                        {earningsCurrency.code === 'INR'
                          ? formatINR(balanceINR)
                          : `~${formatCurrencyAmount(convertedDisplayAmount, earningsCurrency.code, earningsCurrency.symbol)}`}
                        {earningsCurrency.code !== 'INR' && (
                          <span className="text-xs font-medium text-slate-500 ml-2">
                            ({formatINR(balanceINR)})
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('monetization')}
                    className="secondary-btn h-[38px] px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    Earning
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </section>
              )}

              {/* Daily Activity Trend Section (Pure CSS Bars + Date-by-Date Summary) */}
              <DailyActivityTrendCard
                title="Daily Activity Trend"
                points={channelDailySeries.points}
                activeRows={channelDailySeries.activeRows}
                metric={trendMetric}
                metricOptions={[
                  { id: 'autoPlays', label: 'Auto Play' },
                  { id: 'usageSeconds', label: 'Use Time' },
                  { id: 'supports', label: 'Support' },
                  ...(isMonetized ? [{ id: 'joins', label: 'Join' }] : []),
                  { id: 'ratingsCount', label: 'Ratings' },
                ]}
                onMetricChange={(m) => {
                  setTrendMetric(m as ChannelTrendMetric);
                  setSelectedTrendDayKey(null);
                }}
                selectedDayKey={selectedTrendDayKey}
                onSelectDayKey={setSelectedTrendDayKey}
                showSupport
                showJoin={isMonetized}
              />

              {/* Per-App Analytics List */}
              <section className="surface-card rounded-2xl p-5 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-bold text-base text-[#0f172a]">
                      Per-App Analytics ({channelApps.length})
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Tap any app for daily trends and 5-star rating breakdown.
                    </p>
                  </div>
                </div>

                {channelApps.length === 0 ? (
                  <div className="rounded-xl bg-slate-50 border border-dashed border-slate-300 px-4 py-6 text-center">
                    <p className="text-sm font-medium text-slate-600">
                      Publish an app from your channel to see per-app analytics.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {channelApps.map((app) => {
                      const summary = getAppRatingSummary(app);
                      const usageLabel = formatUsageDuration(app.usageSeconds || 0);
                      return (
                        <button
                          key={app.id}
                          type="button"
                          onClick={() => {
                            setSelectedAnalyticsAppId(app.id);
                            setSelectedAppTrendDayKey(null);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="w-full text-left p-3.5 rounded-xl bg-slate-50 hover:bg-slate-100/90 border border-slate-200 transition-colors active:scale-[0.99] cursor-pointer space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <AppLogo
                                name={app.name}
                                logoUrl={app.logoUrl}
                                logoGradient={app.logoGradient}
                                size="sm"
                                shape="square"
                              />
                              <div className="min-w-0">
                                <p className="font-bold text-sm text-[#0f172a] leading-snug truncate">
                                  {app.name}
                                </p>
                                <p className="text-[11px] font-medium text-slate-500 mt-0.5 truncate">
                                  {app.category} · {getVisibilityLabel(app.visibility)}
                                </p>
                              </div>
                            </div>
                            <ChevronRight className="h-4.5 w-4.5 text-slate-400 shrink-0" />
                          </div>

                          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200/80">
                            <div>
                              <p className="text-[10px] font-medium text-slate-500">Auto Play</p>
                              <p className="text-xs sm:text-sm font-bold text-[#0266b8] tabular-nums mt-0.5">
                                {app.autoPlays.toLocaleString()}
                              </p>
                            </div>
                            <div>
                              <p className="text-[10px] font-medium text-slate-500">Use Time</p>
                              <p className="text-xs sm:text-sm font-bold text-emerald-700 tabular-nums mt-0.5">
                                {usageLabel}
                              </p>
                            </div>
                            <div>
                              <p className="text-[10px] font-medium text-slate-500">Rating</p>
                              <p className="text-xs sm:text-sm font-bold text-amber-600 tabular-nums mt-0.5 truncate">
                                {summary.count > 0
                                  ? `${summary.average.toFixed(1)} ★ (${summary.count})`
                                  : 'No ratings'}
                              </p>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>
            </>
          )}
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
            onChange={(e) => {
              setName(e.target.value);
              if (publishError) setPublishError('');
            }}
            placeholder="App or Game Name *"
            className="w-full min-h-[48px] px-4 rounded-xl border border-slate-300 bg-white text-sm text-[#0f172a]"
          />

          <input
            type="url"
            required
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              if (publishError) setPublishError('');
            }}
            placeholder="https://your-web-app.com *"
            className="w-full min-h-[48px] px-4 rounded-xl border border-slate-300 bg-white text-sm text-[#0f172a]"
          />

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700">Category</label>
            <SelectFieldTrigger
              valueLabel={category}
              onClick={() => setPickerOpen('create-category')}
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700">Pricing</label>
            <SelectFieldTrigger
              valueLabel={isPaid ? 'Paid' : 'Free'}
              onClick={() => setPickerOpen('create-pricing')}
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700">Visibility</label>
            <SelectFieldTrigger
              valueLabel={
                visibility === 'public'
                  ? 'Public — Everyone'
                  : visibility === 'unlisted' || visibility === 'supporters'
                    ? 'Unlisted — Supporters Only'
                    : 'Private — Only You'
              }
              onClick={() => setPickerOpen('create-visibility')}
            />
            <p className="text-[11px] text-slate-500 leading-snug pt-0.5">
              {visibility === 'public'
                ? 'Visible to everyone in Novexa Store.'
                : visibility === 'unlisted' || visibility === 'supporters'
                  ? 'Visible only to users who support your channel.'
                  : 'Only you can open this app. Your own plays and usage time do not count toward monetization.'}
            </p>
          </div>

          <textarea
            required
            rows={3}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              if (publishError) setPublishError('');
            }}
            placeholder="Short description (min 10 chars) *"
            className="w-full p-4 rounded-xl border border-slate-300 bg-white text-sm text-[#0f172a] resize-none"
          />

          {publishError && (
            <p className="text-xs font-semibold text-rose-600">{publishError}</p>
          )}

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
          <section className="surface-card rounded-2xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 border ${
                    allGuidelinesClean
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      : 'bg-rose-50 border-rose-200 text-rose-600'
                  }`}
                >
                  {allGuidelinesClean ? (
                    <ShieldCheck className="h-5 w-5" />
                  ) : (
                    <AlertTriangle className="h-5 w-5" />
                  )}
                </div>
                <div className="min-w-0">
                  <h2 className="font-bold text-base text-[#0f172a] leading-snug">
                    {t.accountStatusLabel}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                    {allGuidelinesClean
                      ? 'In good standing · 0 active violations'
                      : `${activeViolationsCount} active ${activeViolationsCount === 1 ? 'issue' : 'issues'} requiring attention`}
                  </p>
                </div>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-lg border shrink-0 whitespace-nowrap ${
                  allGuidelinesClean
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-700'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 rounded-full ${
                    allGuidelinesClean ? 'bg-emerald-500' : 'bg-rose-500'
                  }`}
                />
                {allGuidelinesClean ? t.allClear : t.actionNeeded}
              </span>
            </div>
            <div className="space-y-2">
              {GUIDELINE_LABELS.map((item) => {
                const status = getEffectiveGuidelineState(channel, item.key);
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

      {/* 5. MONETIZATION — Shows YouTube Studio–style Partner & Earnings Hub once monetized */}
      {tab === 'monetization' && (
        <div className="space-y-4">
          {isMonetized ? (
            <>
              {/* Partner Program Active Hero Card */}
              <section className="rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white p-5 sm:p-6 shadow-md space-y-4">
                <div className="flex items-center gap-4">
                  <div className="h-16 w-16 rounded-full bg-white/10 ring-2 ring-amber-300/80 flex items-center justify-center shrink-0">
                    <MonetizedBadge size={50} />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300 uppercase tracking-wider">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                        Partner Active
                      </span>
                    </div>
                    <h2 className="font-bold text-lg sm:text-xl text-white leading-tight">
                      Novexa Partner Program
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                      Your Monetization (&lsquo;M&rsquo;) badge is permanently unlocked and your
                      channel has joined the Partner Program for future earning opportunities.
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/10 text-xs text-slate-300">
                  <span className="inline-flex items-center gap-1.5 font-medium text-white">
                    <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
                    Badge Unlocked &amp; Active
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 shrink-0">
                    <Lock className="h-3 w-3 shrink-0" />
                    Managed by Platform
                  </span>
                </div>
              </section>

              {/* YouTube Studio–Style Estimated Earnings & Performance Overview (INR Single Base Currency) */}
              <section className="surface-card rounded-2xl p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 flex items-center gap-1.5">
                      <Wallet className="h-3.5 w-3.5 text-emerald-600" />
                      Estimated Earnings · {earningsCurrency.code}
                    </p>
                    <p className="font-sans text-3xl sm:text-4xl font-bold text-[#0f172a] tabular-nums mt-1">
                      {earningsCurrency.code === 'INR'
                        ? formatINR(balanceINR)
                        : `~${formatCurrencyAmount(convertedDisplayAmount, earningsCurrency.code, earningsCurrency.symbol)}`}
                    </p>
                    {earningsCurrency.code !== 'INR' ? (
                      <div className="space-y-1 mt-1.5">
                        <p className="text-xs font-semibold text-slate-600 tabular-nums">
                          Base balance: {formatINR(balanceINR)} INR
                        </p>
                        <p className="text-[11px] text-slate-500 leading-relaxed">
                          Conversions reflect daily reference rates; final payout uses the exact INR
                          equivalent at settlement.
                        </p>
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500 mt-1">
                        Revenue tracking uses INR (₹) as the single base currency. Future ad,
                        sponsor, and creator payouts will appear here automatically.
                      </p>
                    )}
                    <p className="text-[11px] text-slate-400 mt-1.5">
                      Exchange rates by ExchangeRate-API
                    </p>
                  </div>
                  <div className="h-10 w-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                    <TrendingUp className="h-5 w-5" />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-3 border-t border-slate-100">
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                    <p className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
                      <Users className="h-3 w-3 shrink-0" />
                      Joiners
                    </p>
                    <p className="font-sans text-lg font-bold text-[#0f172a] tabular-nums mt-0.5">
                      {joinersCount.toLocaleString()}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                    <p className="text-[11px] font-medium text-slate-500">Total Plays</p>
                    <p className="font-sans text-lg font-bold text-[#0266b8] tabular-nums mt-0.5">
                      {totalAutoPlays.toLocaleString()}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                    <p className="text-[11px] font-medium text-slate-500">Usage Time</p>
                    <p className="font-sans text-lg font-bold text-emerald-700 tabular-nums mt-0.5">
                      {(totalUsageMinutes / 60).toFixed(1)}h
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                    <p className="text-[11px] font-medium text-slate-500">Releases</p>
                    <p className="font-sans text-lg font-bold text-[#0f172a] tabular-nums mt-0.5">
                      {channelApps.length}
                    </p>
                  </div>
                </div>
              </section>

              {/* Organized Partner Benefits Summary (No Conditions / No Self-Demonetize) */}
              <section className="surface-card rounded-2xl p-5 space-y-3">
                <h3 className="font-bold text-sm sm:text-base text-[#0f172a]">
                  Unlocked Partner Benefits
                </h3>
                <div className="divide-y divide-slate-100">
                  {[
                    {
                      title: 'Golden M Badge Unlocked',
                      desc: 'Displayed publicly beside your channel name to signify Partner status.',
                    },
                    {
                      title: 'Partner Program Active',
                      desc: 'Your channel is enrolled — no re-application or activation button needed.',
                    },
                    {
                      title: 'Join Button & Joiners Community Tab',
                      desc: 'Visitors can join your channel and appear in your dedicated Joiners tab.',
                    },
                    {
                      title: 'Future Earning Opportunities Ready',
                      desc: 'Eligible for upcoming creator rewards, sponsorships, and revenue payouts.',
                    },
                  ].map((benefit) => (
                    <div key={benefit.title} className="flex items-start gap-3 py-3 first:pt-1 last:pb-1">
                      <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold text-[#0f172a]">
                          {benefit.title}
                        </p>
                        <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                          {benefit.desc}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </>
          ) : (
            <>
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
                      {t.monetizedBadgeUnlockTitle}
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
                      {t.monetizationReqHeading}
                    </h2>
                    <p className="text-xs sm:text-sm text-blue-100 mt-1 leading-relaxed">
                      {t.monetizationReqSub}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-bold px-3 py-1 rounded-full shrink-0 ${
                      allCriteriaMet
                        ? 'bg-yellow-400 text-slate-950'
                        : 'bg-white/20 text-white border border-white/30'
                    }`}
                  >
                    {allCriteriaMet ? t.ready : t.inProgress}
                  </span>
                </div>

                <div className="space-y-4">
                  <BlueProgressRow
                    title={t.monetizationGoal1}
                    current={isCompanyDtc ? 300 : channel.supporters}
                    target={300}
                    detail={
                      isCompanyDtc ? '300 / 300' : `${channel.supporters.toLocaleString()} / 300`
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
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                  <h3 className="font-bold text-sm sm:text-base text-[#0f172a]">
                    {t.guidelinesTitle6}
                  </h3>
                  <span
                    className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-lg border shrink-0 whitespace-nowrap ${
                      allGuidelinesClean
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-rose-50 border-rose-200 text-rose-700'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`h-1.5 w-1.5 rounded-full ${
                        allGuidelinesClean ? 'bg-emerald-500' : 'bg-rose-500'
                      }`}
                    />
                    {allGuidelinesClean ? t.allClear : t.actionNeeded}
                  </span>
                </div>
                <div className="space-y-2">
                  {GUIDELINE_LABELS.map((item) => {
                    const status = isCompanyDtc ? 'none' : getEffectiveGuidelineState(channel, item.key);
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
            </>
          )}
        </div>
      )}

      {/* 2-Step App Delete Confirmation Modal (Step 1: Confirm -> Step 2: OK) */}
      {deleteFlow && onDeleteApp && (
        <div
          className="fixed inset-0 z-[82] bg-black/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Delete App Confirmation"
          onClick={() => !deletingApp && setDeleteFlow(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 shadow-2xl p-5 space-y-4 animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            {deleteFlow.step === 1 ? (
              <>
                <div className="flex items-start gap-3">
                  <div className="h-10 w-10 rounded-full bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
                    <Trash2 className="h-5 w-5" />
                  </div>
                  <div className="space-y-1 min-w-0">
                    <h3 className="font-bold text-base text-[#0f172a]">Delete App?</h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      Do you want to delete <strong>{deleteFlow.app.name}</strong> from your channel?
                      Tap <strong>Confirm</strong> to proceed to final confirmation.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setDeleteFlow(null)}
                    className="secondary-btn h-[44px] rounded-full text-xs sm:text-sm font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteFlow({ app: deleteFlow.app, step: 2 })}
                    className="danger-btn h-[44px] rounded-full text-xs sm:text-sm font-semibold cursor-pointer"
                  >
                    Confirm
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-start gap-3">
                  <div className="h-10 w-10 rounded-full bg-red-600 text-white flex items-center justify-center shrink-0">
                    <AlertOctagon className="h-5 w-5" />
                  </div>
                  <div className="space-y-1 min-w-0">
                    <h3 className="font-bold text-base text-[#0f172a]">Final Confirmation</h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      <strong>{deleteFlow.app.name}</strong> will be permanently deleted from Novexa
                      Store. Tap <strong>OK</strong> to delete permanently.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={deletingApp}
                    onClick={() => setDeleteFlow(null)}
                    className="secondary-btn h-[44px] rounded-full text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={deletingApp}
                    onClick={async () => {
                      setDeletingApp(true);
                      try {
                        await onDeleteApp(deleteFlow.app.id);
                        setDeleteFlow(null);
                      } finally {
                        setDeletingApp(false);
                      }
                    }}
                    className="danger-btn h-[44px] rounded-full text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-60"
                  >
                    {deletingApp ? 'Deleting...' : 'OK'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Centered Monetization Celebration & Automatic Monetize -> Earning Transition Popup */}
      {showMonetizedCelebrate && isMonetized && (
        <div
          className="fixed inset-0 z-[84] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Channel Monetized Celebration"
          onClick={() => {
            if (monetizeAnimPhase === 'swapped') setShowMonetizedCelebrate(false);
          }}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white border border-emerald-200 shadow-2xl overflow-hidden animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-gradient-to-br from-emerald-600 via-teal-600 to-indigo-700 p-5 text-white text-center space-y-2.5 relative">
              <button
                type="button"
                onClick={() => setShowMonetizedCelebrate(false)}
                aria-label="Close celebration popup"
                className="absolute top-3 right-3 h-8 w-8 rounded-full bg-white/15 hover:bg-white/25 text-white inline-flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="mx-auto h-16 w-16 rounded-full bg-white/15 ring-4 ring-amber-300/75 flex items-center justify-center shadow-lg">
                <MonetizedBadge size={48} />
              </div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-100">
                Novexa Partner Program
              </p>
              <h3 className="text-xl font-bold text-white leading-snug">
                Your Channel Is Monetized!
              </h3>
              <p className="text-xs text-emerald-50/95 leading-relaxed">
                Congratulations! Monetization is now active for <strong>{channel.name}</strong>. Your{' '}
                <strong>Monetize</strong> tab is upgrading into your live{' '}
                <strong>Earning</strong> hub.
              </p>
            </div>

            <div className="p-5 space-y-4">
              {/* Visual Auto-Transition Stage (No click needed: Monetize moves to retired slot, Earning snaps into active slot) */}
              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500 text-center">
                  {monetizeAnimPhase === 'swapped'
                    ? 'Earning Tab Now Active'
                    : 'Activating Earning Tab...'}
                </p>

                <div className="grid grid-cols-2 gap-3 items-center">
                  {/* Left: Empty Slot that receives retired Monetize pill */}
                  <div className="h-14 rounded-xl border border-dashed border-slate-300 bg-white flex flex-col items-center justify-center px-2">
                    {monetizeAnimPhase === 'swapped' ? (
                      <div className="inline-flex items-center gap-1.5 text-slate-400 animate-slide-up">
                        <Wallet className="h-3.5 w-3.5 shrink-0" />
                        <span className="text-[11px] font-semibold line-through">Monetize</span>
                      </div>
                    ) : (
                      <span className="text-[10px] font-medium text-slate-400">
                        Previous Slot
                      </span>
                    )}
                  </div>

                  {/* Right: Live Bottom-Bar Slot where Monetize transitions out and Earning settles in */}
                  <div className="h-14 rounded-xl border border-emerald-300 bg-emerald-50/80 flex items-center justify-center px-2 relative overflow-hidden">
                    {monetizeAnimPhase !== 'swapped' ? (
                      <div className="inline-flex items-center gap-1.5 text-[#0266b8] font-bold text-xs">
                        <Wallet className="h-4 w-4 shrink-0" />
                        <span>Monetize</span>
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-1.5 text-emerald-700 font-bold text-xs animate-earning-in">
                        <TrendingUp className="h-4 w-4 shrink-0" />
                        <span>Earning</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMonetizeAnimPhase('swapped');
                    if (typeof window !== 'undefined') {
                      window.localStorage.setItem(
                        `novexa_monetize_to_earning_seen_${channel.id}`,
                        '1'
                      );
                    }
                    setShowMonetizedCelebrate(false);
                    setTab('monetization');
                  }}
                  className="emerald-btn w-full h-[46px] px-5 rounded-full text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <TrendingUp className="h-4 w-4 shrink-0" />
                  Open Earning
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMonetizeAnimPhase('swapped');
                    if (typeof window !== 'undefined') {
                      window.localStorage.setItem(
                        `novexa_monetize_to_earning_seen_${channel.id}`,
                        '1'
                      );
                    }
                    setShowMonetizedCelebrate(false);
                  }}
                  className="secondary-btn w-full h-[40px] px-4 rounded-full text-xs font-semibold cursor-pointer"
                >
                  Continue to Studio
                </button>
              </div>
            </div>
          </div>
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
      {confirmResetOpen && isOwnerAuthenticated && isCompanyDtc && onResetMonetizationTest && (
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
            label={isMonetized && monetizeAnimPhase === 'swapped' ? 'Earning' : t.monetizeLabel}
            Icon={isMonetized && monetizeAnimPhase === 'swapped' ? TrendingUp : Wallet}
            isEarningHighlight={isMonetized && monetizeAnimPhase === 'swapped'}
            animateSwapIn={isMonetized && showMonetizedCelebrate && monetizeAnimPhase === 'swapped'}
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
  isEarningHighlight = false,
  animateSwapIn = false,
  onClick,
}: {
  active: boolean;
  label: string;
  Icon: typeof LayoutDashboard;
  isEarningHighlight?: boolean;
  animateSwapIn?: boolean;
  onClick: () => void;
}) {
  const colorClass = active
    ? isEarningHighlight
      ? 'text-emerald-700 font-bold'
      : 'text-[#0266b8] font-bold'
    : isEarningHighlight
      ? 'text-emerald-700 font-semibold hover:text-emerald-800'
      : 'text-slate-600 font-semibold hover:text-[#0f172a]';

  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative min-h-[62px] px-1 flex flex-col items-center justify-center gap-1 transition-colors active:scale-95 cursor-pointer ${colorClass} ${
        animateSwapIn ? 'animate-earning-in' : ''
      }`}
    >
      {active && (
        <span
          aria-hidden="true"
          className={`absolute top-0 h-[3px] w-8 rounded-b-full ${
            isEarningHighlight ? 'bg-emerald-600' : 'bg-[#0266b8]'
          }`}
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

function DailyActivityTrendCard({
  title,
  points,
  activeRows,
  metric,
  metricOptions,
  onMetricChange,
  selectedDayKey,
  onSelectDayKey,
  showSupport,
  showJoin,
}: {
  title: string;
  points: DailySeriesPoint[];
  activeRows: DailySeriesPoint[];
  metric: ChannelTrendMetric;
  metricOptions: { id: string; label: string }[];
  onMetricChange: (metricId: string) => void;
  selectedDayKey: string | null;
  onSelectDayKey: (dayKey: string | null) => void;
  showSupport: boolean;
  showJoin: boolean;
}) {
  const getMetricValue = (row: DailySeriesPoint) => {
    if (metric === 'autoPlays') return row.autoPlays;
    if (metric === 'usageSeconds') return Math.round(row.usageSeconds / 60);
    if (metric === 'supports') return row.supports;
    if (metric === 'joins') return row.joins;
    return row.ratingsCount;
  };

  const formatMetricValue = (row: DailySeriesPoint) => {
    if (metric === 'autoPlays') return `${row.autoPlays.toLocaleString()} plays`;
    if (metric === 'usageSeconds') return formatUsageDuration(row.usageSeconds);
    if (metric === 'supports') return `${row.supports.toLocaleString()} support`;
    if (metric === 'joins') return `${row.joins.toLocaleString()} join`;
    return `${row.ratingsCount.toLocaleString()} ratings`;
  };

  const maxVal = Math.max(1, ...points.map((p) => getMetricValue(p)));
  const hasAnyMetricActivity = points.some((p) => getMetricValue(p) > 0);
  const selectedPoint =
    (selectedDayKey ? points.find((p) => p.dateKey === selectedDayKey) : null) ||
    [...points].reverse().find((p) => getMetricValue(p) > 0) ||
    null;

  const barColorClass =
    metric === 'usageSeconds'
      ? 'bg-emerald-600'
      : metric === 'supports'
        ? 'bg-pink-600'
        : metric === 'joins'
          ? 'bg-indigo-600'
          : metric === 'ratingsCount'
            ? 'bg-amber-500'
            : 'bg-[#0266b8]';

  // Keep compact visual density on 90D mobile by showing up to last 30 bars if points > 35 while totals reflect full range
  const displayPoints = points.length > 35 ? points.slice(points.length - 30) : points;

  return (
    <section className="surface-card rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold text-sm sm:text-base text-[#0f172a]">{title}</h3>
        {selectedPoint && hasAnyMetricActivity && (
          <span className="text-xs font-semibold text-slate-600 tabular-nums">
            {selectedPoint.label} · {formatMetricValue(selectedPoint)}
          </span>
        )}
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {metricOptions.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => onMetricChange(opt.id)}
            className={`h-[34px] px-3 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 border transition-all cursor-pointer ${
              metric === opt.id ? 'install-btn border-indigo-700/60' : 'secondary-btn'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {activeRows.length === 0 ? (
        <div className="rounded-xl bg-slate-50 border border-dashed border-slate-200 px-4 py-6 text-center">
          <p className="text-xs sm:text-sm font-medium text-slate-500">
            No activity recorded in this period yet.
          </p>
        </div>
      ) : (
        <>
          {/* Pure CSS/HTML Bar Chart */}
          <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-3 pt-4 pb-2.5 space-y-2">
            <div className="h-28 flex items-end gap-1 sm:gap-1.5">
              {displayPoints.map((pt) => {
                const val = getMetricValue(pt);
                const heightPct = val > 0 ? Math.max(10, Math.round((val / maxVal) * 100)) : 0;
                const isSelected = selectedPoint?.dateKey === pt.dateKey;
                return (
                  <button
                    key={pt.dateKey}
                    type="button"
                    onClick={() => onSelectDayKey(pt.dateKey)}
                    title={`${pt.label}: ${formatMetricValue(pt)}`}
                    className="flex-1 h-full flex flex-col justify-end items-center group cursor-pointer focus:outline-none"
                  >
                    <span
                      className={`w-full rounded-t-md transition-all ${
                        val > 0
                          ? `${barColorClass} ${isSelected ? 'opacity-100 ring-2 ring-slate-900/20' : 'opacity-80 group-hover:opacity-100'}`
                          : 'h-[3px] rounded-full bg-slate-200'
                      }`}
                      style={val > 0 ? { height: `${heightPct}%` } : undefined}
                    />
                  </button>
                );
              })}
            </div>
            {displayPoints.length > 1 && (
              <div className="flex items-center justify-between text-[10px] font-semibold text-slate-400 tabular-nums pt-1 border-t border-slate-200/70">
                <span>{displayPoints[0].label}</span>
                <span>{displayPoints[Math.floor(displayPoints.length / 2)].label}</span>
                <span>{displayPoints[displayPoints.length - 1].label}</span>
              </div>
            )}
          </div>

          {/* Date-by-Date Summary List */}
          <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto pr-0.5">
            {activeRows.slice(0, 30).map((row) => {
              const parts: string[] = [];
              if (row.autoPlays > 0) {
                parts.push(`${row.autoPlays.toLocaleString()} ${row.autoPlays === 1 ? 'play' : 'plays'}`);
              }
              if (row.usageSeconds > 0) {
                parts.push(formatUsageDuration(row.usageSeconds));
              }
              if (showSupport && row.supports > 0) {
                parts.push(`${row.supports.toLocaleString()} support`);
              }
              if (showJoin && row.joins > 0) {
                parts.push(`${row.joins.toLocaleString()} join`);
              }
              if (row.ratingsCount > 0) {
                parts.push(`${row.ratingsCount.toLocaleString()} ${row.ratingsCount === 1 ? 'rating' : 'ratings'}`);
              }
              return (
                <div
                  key={row.dateKey}
                  className="py-2.5 flex items-center justify-between gap-2 text-xs"
                >
                  <span className="font-semibold text-[#0f172a] shrink-0">{row.label}</span>
                  <span className="text-slate-600 font-medium tabular-nums text-right truncate">
                    {parts.join(' • ')}
                  </span>
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
