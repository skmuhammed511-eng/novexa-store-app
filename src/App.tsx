import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  BookOpen,
  Bookmark,
  Download,
  ExternalLink,
  Flag,
  Gamepad2,
  LayoutGrid,
  Menu,
  PackageOpen,
  Play,
  Search,
  Share2,
  Star,
  Store,
  User,
  X,
} from 'lucide-react';
import { AppCard } from './components/AppCard';
import { AppLogo, NovexBrandLogo } from './components/AppLogo';
import { AuthModal } from './components/AuthModal';
import { AutoPlayModal } from './components/AutoPlayModal';
import { ChannelBadges } from './components/BadgeSvg';
import { ChannelPage, StudioInitialTab } from './components/ChannelPage';
import { CreateChannelFlow } from './components/CreateChannelFlow';
import { CreatorStudio } from './components/CreatorStudio';
import { LogoZoomModal, LogoZoomTarget } from './components/LogoZoomModal';
import { NotificationsModal, ReportAppModal, SearchOverlay, SupportModal } from './components/Overlays';
import { OfflineScreen } from './components/OfflineScreen';
import { OwnerStudio } from './components/OwnerStudio';
import { ProfileView } from './components/ProfileView';
import { SideDrawer } from './components/SideDrawer';
import { TipsView } from './components/TipsView';
import { getHighestBadge } from './data/badges';
import { useOnlineStatus, usePWAInstall } from './hooks/usePWAInstall';
import { TRANSLATIONS } from './i18n/translations';
import { buildAppShareUrl, novexStoreService, slugifyAppName } from './services/novexStoreService';
import {
  AppCategory,
  AppReport,
  areAllGuidelinesClean,
  BottomTab,
  Channel,
  ChannelAppeal,
  GuidelineKey,
  GuidelineState,
  LanguageCode,
  NewAppInput,
  NovexaAccount,
  ScreenMode,
  StoreApp,
  StoreNotification,
  StoreSortMode,
  SupportTicket,
} from './types/store';

function getOrCreateVisitorId(): string {
  if (typeof window === 'undefined') return 'visitor';
  const key = 'novex_visitor_uid_v4';
  const existing = window.localStorage.getItem(key);
  if (existing) return existing;
  const created = `vis-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  window.localStorage.setItem(key, created);
  return created;
}

function shouldOpenHiddenOwnerFromUrl(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('owner') === 'studio' || window.location.hash === '#owner';
}

export default function App() {
  const [language, setLanguage] = useState<LanguageCode>(() => novexStoreService.getLanguage());
  const t = TRANSLATIONS[language];
  const isOnline = useOnlineStatus();
  const { canPromptNative, isInstalled, isIOS, install } = usePWAInstall();

  // Real-time Firestore collections (ZERO fake / mock / seed data)
  const [apps, setApps] = useState<StoreApp[]>([]);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [notifications, setNotifications] = useState<StoreNotification[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [reports, setReports] = useState<AppReport[]>([]);
  const [appeals, setAppeals] = useState<ChannelAppeal[]>([]);
  const [isHydrating, setIsHydrating] = useState(true);

  // Navigation & sort state
  const [activeTab, setActiveTab] = useState<BottomTab>('store');
  const [storeSort, setStoreSort] = useState<StoreSortMode>('newest');
  const [appsCategoryFilter, setAppsCategoryFilter] = useState<'All' | Exclude<AppCategory, 'Games'>>('All');
  const [screen, setScreen] = useState<ScreenMode>(() =>
    shouldOpenHiddenOwnerFromUrl() ? { type: 'owner-studio' } : { type: 'tabs' }
  );
  const [studioInitialTab, setStudioInitialTab] = useState<StudioInitialTab>('dashboard');

  // Auth, 1-device-1-channel, saved & recently played
  const [savedAccounts, setSavedAccounts] = useState<NovexaAccount[]>(() =>
    novexStoreService.getSavedAccounts()
  );
  const [activeAccount, setActiveAccount] = useState<NovexaAccount | null>(() =>
    novexStoreService.getActiveAccount()
  );
  const [savedAppIds, setSavedAppIds] = useState<string[]>(() =>
    novexStoreService.getSavedAppIds()
  );
  const [recentAppIds, setRecentAppIds] = useState<string[]>(() =>
    novexStoreService.getRecentlyPlayedIds()
  );
  const [deviceChannelId, setDeviceChannelId] = useState<string | null>(() =>
    novexStoreService.getDeviceChannelId()
  );
  const [ownerUnlocked, setOwnerUnlocked] = useState(false);
  const [ownerSelectedChannelId, setOwnerSelectedChannelId] = useState<string | null>(null);
  const [studioReturnTarget, setStudioReturnTarget] = useState<'tabs' | 'owner-studio'>('tabs');

  const visitorIdRef = useRef<string>(getOrCreateVisitorId());
  const deviceIdRef = useRef<string>(novexStoreService.getOrCreateDeviceId());

  // Modals / Drawers / Viewers
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [playingApp, setPlayingApp] = useState<StoreApp | null>(null);
  const [reportingApp, setReportingApp] = useState<StoreApp | null>(null);
  const [zoomTarget, setZoomTarget] = useState<LogoZoomTarget | null>(null);
  const [showInstallGuideModal, setShowInstallGuideModal] = useState(false);

  // Inline toast
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Deep link (?app=ID or ?channel=@Handle) handled once on load
  const deepLinkHandledRef = useRef(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  useEffect(() => {
    novexStoreService.setLanguage(language);
  }, [language]);

  // Sync verified Firebase Auth Owner session across reloads
  useEffect(() => {
    const unsubAuth = novexStoreService.subscribeOwnerAuthState((verified) => {
      setOwnerUnlocked(verified);
    });
    return () => unsubAuth();
  }, []);

  // Real-time Firestore listener
  useEffect(() => {
    const unsub = novexStoreService.subscribeAll({
      onApps: setApps,
      onChannels: setChannels,
      onNotifications: setNotifications,
      onTickets: setTickets,
      onReports: setReports,
      onAppeals: setAppeals,
      onLoaded: () => setIsHydrating(false),
      onError: (msg) => {
        if (typeof navigator === 'undefined' || navigator.onLine) {
          showToast(msg);
        }
      },
    });
    return () => {
      unsub();
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, [showToast]);

  // Listen to hash changes for hidden #owner route
  useEffect(() => {
    const onHash = () => {
      if (shouldOpenHiddenOwnerFromUrl()) {
        setScreen({ type: 'owner-studio' });
      }
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Working Deep Linking (?id=ID&app=Slug&handle=Handle or ?app=ID or ?channel=@Handle)
  useEffect(() => {
    if (deepLinkHandledRef.current || isHydrating) return;
    const params = new URLSearchParams(window.location.search);
    const idParam = params.get('id')?.trim();
    const appParam = params.get('app')?.trim();
    const handleParam = params.get('handle')?.trim().replace(/^@/, '').toLowerCase();
    const chParam = params.get('channel')?.trim().replace(/^@/, '').toLowerCase();

    if (idParam || appParam) {
      const normalizedAppParam = (appParam || '').toLowerCase();
      const foundApp =
        (idParam && apps.find((a) => a.id === idParam && a.status === 'approved')) ||
        (appParam && apps.find((a) => a.id === appParam && a.status === 'approved')) ||
        apps.find((a) => {
          if (a.status !== 'approved') return false;
          const slugMatch = normalizedAppParam && slugifyAppName(a.name) === normalizedAppParam;
          const handleMatch =
            !handleParam || a.channelHandle.replace(/^@/, '').toLowerCase() === handleParam;
          return slugMatch && handleMatch;
        }) ||
        (normalizedAppParam
          ? apps.find(
              (a) => a.status === 'approved' && slugifyAppName(a.name) === normalizedAppParam
            )
          : undefined);
      if (foundApp) {
        deepLinkHandledRef.current = true;
        setScreen({ type: 'app-detail', appId: foundApp.id });
        return;
      }
    }

    if (chParam && channels.length > 0) {
      const foundCh = channels.find(
        (c) => c.handle.replace(/^@/, '').toLowerCase() === chParam
      );
      if (foundCh) {
        deepLinkHandledRef.current = true;
        setScreen({ type: 'channel', channelId: foundCh.id });
        return;
      }
    }

    if (!idParam && !appParam && !chParam) {
      deepLinkHandledRef.current = true;
    }
  }, [apps, channels, isHydrating]);

  const currentUserId = activeAccount?.id || '';
  const uniquePlayUserId = activeAccount?.id || visitorIdRef.current;

  // Enforce 1-device-1-channel across localStorage + Firestore deviceId
  const userChannel = useMemo(() => {
    const byDevice = channels.find(
      (c) =>
        (deviceChannelId && c.id === deviceChannelId) ||
        (c.deviceId && c.deviceId === deviceIdRef.current)
    );
    if (byDevice) return byDevice;
    if (!activeAccount) return null;
    return (
      channels.find(
        (c) =>
          c.ownerUserId === activeAccount.id ||
          c.ownerEmail.toLowerCase() === activeAccount.email.toLowerCase()
      ) || null
    );
  }, [channels, activeAccount, deviceChannelId]);

  // Clear local device lock if Owner permanently deleted the channel
  useEffect(() => {
    if (!isHydrating && deviceChannelId && channels.length >= 0) {
      const stillExists = channels.some((c) => c.id === deviceChannelId);
      if (!stillExists) {
        novexStoreService.setDeviceChannelId(null);
        setDeviceChannelId(null);
      }
    }
  }, [channels, deviceChannelId, isHydrating]);

  const hasDeviceChannel = Boolean(userChannel);

  const activeStudioChannel = useMemo(() => {
    if (ownerUnlocked && ownerSelectedChannelId) {
      const officialTarget = channels.find((c) => c.id === ownerSelectedChannelId);
      if (officialTarget) return officialTarget;
    }
    return userChannel;
  }, [ownerUnlocked, ownerSelectedChannelId, channels, userChannel]);

  const suspendedChannelIds = useMemo(
    () => new Set(channels.filter((c) => c.suspended).map((c) => c.id)),
    [channels]
  );

  const approvedApps = useMemo(
    () =>
      apps.filter((a) => a.status === 'approved' && !suspendedChannelIds.has(a.channelId)),
    [apps, suspendedChannelIds]
  );

  const sortedStoreApps = useMemo(() => {
    const list = [...approvedApps];
    list.sort((a, b) => {
      // Pinned Featured/Spotlight app always stays at the top of Store
      if (a.pinned && !b.pinned) return -1;
      if (!a.pinned && b.pinned) return 1;
      if (storeSort === 'most-played') {
        return b.autoPlays - a.autoPlays;
      }
      return (b.createdAt || '').localeCompare(a.createdAt || '');
    });
    return list;
  }, [approvedApps, storeSort]);

  const recentlyPlayedApps = useMemo(
    () =>
      recentAppIds
        .map((id) => approvedApps.find((a) => a.id === id))
        .filter((a): a is StoreApp => Boolean(a)),
    [recentAppIds, approvedApps]
  );

  const toolApps = useMemo(
    () => approvedApps.filter((a) => a.category !== 'Games'),
    [approvedApps]
  );
  const filteredToolApps = useMemo(
    () =>
      appsCategoryFilter === 'All'
        ? toolApps
        : toolApps.filter((a) => a.category === appsCategoryFilter),
    [toolApps, appsCategoryFilter]
  );
  const gameApps = useMemo(
    () => approvedApps.filter((a) => a.category === 'Games'),
    [approvedApps]
  );
  const savedApps = useMemo(
    () => approvedApps.filter((a) => savedAppIds.includes(a.id)),
    [approvedApps, savedAppIds]
  );

  const unreadNotifCount = useMemo(
    () => notifications.filter((n) => !n.readBy?.includes(uniquePlayUserId)).length,
    [notifications, uniquePlayUserId]
  );

  const activeChannel = useMemo(() => {
    if (screen.type !== 'channel') return null;
    return channels.find((c) => c.id === screen.channelId) || null;
  }, [screen, channels]);

  const deepLinkApp = useMemo(() => {
    if (screen.type !== 'app-detail') return null;
    return apps.find((a) => a.id === screen.appId) || null;
  }, [screen, apps]);

  const copyToClipboard = useCallback(
    async (text: string, label: string) => {
      try {
        await navigator.clipboard.writeText(text);
        showToast(label);
      } catch {
        showToast(label);
      }
    },
    [showToast]
  );

  const handleShareApp = useCallback(
    async (app: StoreApp) => {
      const shareUrl = buildAppShareUrl(app);
      if (navigator.share) {
        try {
          await navigator.share({
            title: app.name,
            text: `${app.name} (LCC: ${app.channelHandle}) — ${app.description}`,
            url: shareUrl,
          });
          return;
        } catch {
          // Fall back to copy
        }
      }
      await copyToClipboard(shareUrl, 'Link Copied!');
    },
    [copyToClipboard]
  );

  const handleBackToStore = () => {
    if (typeof window !== 'undefined' && (window.location.search || window.location.hash)) {
      window.history.replaceState(null, '', window.location.pathname);
    }
    setScreen({ type: 'tabs' });
    setActiveTab('store');
  };

  const handleBrandTap = () => {
    handleBackToStore();
  };

  const handleInstallClick = async () => {
    if (canPromptNative) {
      const result = await install();
      if (result === 'accepted') {
        showToast('Novexa Store installed!');
      }
      return;
    }
    setShowInstallGuideModal(true);
  };

  const handleAuthenticated = (account: NovexaAccount, openOwnerStudio = false) => {
    novexStoreService.setActiveAccount(account);
    setActiveAccount(account);
    setSavedAccounts(novexStoreService.getSavedAccounts());
    if (openOwnerStudio) {
      setOwnerUnlocked(true);
      setScreen({ type: 'owner-studio' });
    }
  };

  const handleUpdateAvatar = (croppedDataUrl: string) => {
    if (!activeAccount) return;
    const updated: NovexaAccount = { ...activeAccount, avatarUrl: croppedDataUrl };
    novexStoreService.setActiveAccount(updated);
    setActiveAccount(updated);
    setSavedAccounts(novexStoreService.getSavedAccounts());
    showToast('Profile avatar updated!');
  };

  const handleSignOut = () => {
    // Only terminate the verified Owner Firebase session when explicitly signing out of the owner account
    if (activeAccount?.id === 'NOVEXATBC') {
      void novexStoreService.signOutOwnerFirebaseAuth();
      setOwnerUnlocked(false);
      setOwnerSelectedChannelId(null);
    }
    novexStoreService.setActiveAccount(null);
    setActiveAccount(null);
    showToast('Signed out');
  };

  const handleToggleSave = (appId: string) => {
    const next = novexStoreService.toggleSavedApp(appId);
    setSavedAppIds(next);
    showToast(next.includes(appId) ? 'Saved!' : 'Removed from saved');
  };

  const handleAutoPlay = (app: StoreApp) => {
    setPlayingApp(app);
    const updatedRecent = novexStoreService.addRecentlyPlayed(app.id);
    setRecentAppIds(updatedRecent);
    void novexStoreService.incrementAutoPlay(app, uniquePlayUserId).catch(() => {
      // Non-blocking analytics increment
    });
  };

  const handleToggleSupport = async (channel: Channel) => {
    if (!activeAccount) {
      setAuthOpen(true);
      showToast('Please sign in to support this channel.');
      return;
    }
    try {
      const supported = await novexStoreService.toggleChannelSupport(channel, activeAccount.id);
      showToast(supported ? 'Supported!' : 'Support removed');
    } catch {
      showToast('Could not update support.');
    }
  };

  const handleRecordUsageSeconds = useCallback((app: StoreApp, seconds: number) => {
    void novexStoreService.addUsageSeconds(app, seconds).catch(() => {
      // Non-blocking usage flush
    });
  }, []);

  const handleChannelCreated = async (channel: Channel, linkedAccount: NovexaAccount) => {
    await novexStoreService.createChannel(channel, true);
    setDeviceChannelId(channel.id);
    handleAuthenticated(linkedAccount);
    showToast('Channel created!');
  };

  const handlePublishApp = async (
    input: NewAppInput,
    options?: { initialStatus?: 'pending' | 'approved' }
  ) => {
    const targetChannel = channels.find((c) => c.id === input.channelId);
    const effectiveOptions = targetChannel?.isOfficial
      ? { initialStatus: 'approved' as const }
      : options;
    await novexStoreService.submitApp(input, effectiveOptions);
  };

  const handleTogglePublicCounts = async (channelId: string, show: boolean) => {
    try {
      await novexStoreService.updateChannelShowPublicCounts(channelId, show);
      showToast(show ? 'Public counts shown' : 'Public counts hidden');
    } catch {
      showToast('Could not update privacy setting.');
    }
  };

  const handleUpdateChannelLogo = async (channelId: string, logoUrl: string) => {
    try {
      await novexStoreService.updateChannelLogo(channelId, logoUrl);
      showToast('Channel logo updated!');
    } catch {
      showToast('Could not update channel logo.');
    }
  };

  const handleUpdateChannelDetails = async (
    channelId: string,
    patch: { name: string; description: string; logoUrl: string }
  ) => {
    try {
      await novexStoreService.updateChannelDetails(channelId, patch);
      showToast('Channel updated!');
    } catch {
      showToast('Could not update channel.');
      throw new Error('Update failed');
    }
  };

  const handleActivatePartner = async (channelId: string) => {
    try {
      await novexStoreService.activateChannelPartnerMonetization(channelId);
      showToast('Novexa Partner Program activated!');
    } catch {
      showToast('Could not activate monetization.');
    }
  };

  const handleApproveApp = async (app: StoreApp) => {
    try {
      await novexStoreService.updateAppStatus(app, 'approved');
      showToast(`${app.name} approved!`);
    } catch {
      showToast('Could not approve app.');
    }
  };

  const handleRejectApp = async (app: StoreApp) => {
    try {
      await novexStoreService.updateAppStatus(app, 'rejected');
      showToast(`${app.name} rejected.`);
    } catch {
      showToast('Could not reject app.');
    }
  };

  const handleDeleteApp = async (appId: string) => {
    try {
      await novexStoreService.deleteApp(appId);
      showToast('App deleted.');
    } catch {
      showToast('Could not delete app.');
    }
  };

  const handlePinFeaturedApp = async (app: StoreApp) => {
    try {
      const pinned = await novexStoreService.pinFeaturedApp(app, apps);
      showToast(pinned ? `${app.name} pinned to top of Store!` : `${app.name} unpinned.`);
    } catch {
      showToast('Could not update spotlight pin.');
    }
  };

  const handleUpdateGuideline = async (
    channel: Channel,
    key: GuidelineKey,
    value: GuidelineState
  ) => {
    try {
      await novexStoreService.updateChannelGuideline(channel, key, value);
      showToast('Guideline updated.');
    } catch {
      showToast('Could not update guideline.');
    }
  };

  const handleRestoreChannel = async (channelId: string, appealId?: string) => {
    try {
      await novexStoreService.restoreSuspendedChannel(channelId, appealId);
      showToast('Channel restored!');
    } catch {
      showToast('Could not restore channel.');
    }
  };

  const handleDeleteChannelPermanently = async (channelId: string, appealId?: string) => {
    try {
      await novexStoreService.permanentlyDeleteChannel(channelId, apps, appealId);
      if (deviceChannelId === channelId) {
        novexStoreService.setDeviceChannelId(null);
        setDeviceChannelId(null);
      }
      showToast('Channel permanently deleted.');
    } catch {
      showToast('Could not delete channel.');
    }
  };

  const handleCreateOfficialChannel = async (channel: Channel) => {
    const existingOfficial = channels.filter((c) => c.isOfficial);
    if (existingOfficial.length >= 2) {
      showToast('Official channel limit reached (2 / 2).');
      throw new Error('Limit reached');
    }
    try {
      await novexStoreService.createChannel(channel, false);
    } catch {
      showToast('Could not create official channel.');
      throw new Error('Firestore error');
    }
  };

  const handleSubmitTicket = async (
    input: Omit<SupportTicket, 'id' | 'status' | 'createdAt'>
  ) => {
    try {
      await novexStoreService.submitSupportTicket(input);
      showToast('Support ticket sent!');
    } catch {
      showToast('Could not submit support ticket.');
      throw new Error('Firestore error');
    }
  };

  const handleReplyTicket = async (ticket: SupportTicket, replyText: string) => {
    try {
      await novexStoreService.replySupportTicket(ticket, replyText);
    } catch {
      showToast('Could not send reply.');
    }
  };

  const handleOpenReport = useCallback(
    (app: StoreApp) => {
      const ch = channels.find((c) => c.id === app.channelId);
      if (ch?.isOfficial) return;
      setReportingApp(app);
    },
    [channels]
  );

  const handleSubmitReport = async (
    input: Omit<AppReport, 'id' | 'status' | 'createdAt'>
  ) => {
    const app = apps.find((a) => a.id === input.appId);
    const ch = app ? channels.find((c) => c.id === app.channelId) : undefined;
    if (ch?.isOfficial) {
      showToast('Official channels cannot be reported.');
      return;
    }
    try {
      await novexStoreService.submitAppReport(input);
      showToast('Report submitted to Owner!');
    } catch {
      showToast('Could not submit report.');
      throw new Error('Firestore error');
    }
  };

  const handleResolveReport = async (reportId: string) => {
    try {
      await novexStoreService.resolveAppReport(reportId);
      showToast('Report marked resolved.');
    } catch {
      showToast('Could not update report.');
    }
  };

  const handleSubmitAppeal = async (
    input: Omit<ChannelAppeal, 'id' | 'status' | 'createdAt'>
  ) => {
    try {
      await novexStoreService.submitAppeal(input);
    } catch {
      showToast('Could not submit appeal.');
      throw new Error('Firestore error');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await novexStoreService.markAllNotificationsRead(notifications, uniquePlayUserId);
      showToast('All marked as read');
    } catch {
      showToast('Could not update notifications.');
    }
  };

  const openChannelPage = (channelId: string) => {
    setScreen({ type: 'channel', channelId });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderSkeletonGrid = () => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {[1, 2, 3].map((n) => (
        <div key={n} className="surface-card rounded-2xl p-4 space-y-4">
          <div className="flex items-start gap-3.5">
            <div className="h-16 w-16 rounded-2xl skeleton-shimmer shrink-0" />
            <div className="flex-1 space-y-2 pt-1">
              <div className="h-4 w-3/4 rounded-md skeleton-shimmer" />
              <div className="h-3 w-1/2 rounded-md skeleton-shimmer" />
              <div className="h-3 w-1/3 rounded-md skeleton-shimmer" />
            </div>
          </div>
          <div className="h-10 w-full rounded-xl skeleton-shimmer" />
          <div className="h-12 w-full rounded-xl skeleton-shimmer" />
        </div>
      ))}
    </div>
  );

  const renderEmptyState = (title: string, subtitle: string) => (
    <div className="surface-card rounded-2xl p-10 text-center space-y-2">
      <div className="mx-auto h-14 w-14 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-400">
        <PackageOpen className="h-7 w-7" />
      </div>
      <h2 className="text-lg font-bold text-[#0f172a] pt-1">{title}</h2>
      <p className="text-sm text-slate-600 max-w-sm mx-auto">{subtitle}</p>
    </div>
  );

  const renderAppGrid = (list: StoreApp[], emptyTitle: string, emptySubtitle: string) => {
    if (isHydrating) return renderSkeletonGrid();
    if (list.length === 0) return renderEmptyState(emptyTitle, emptySubtitle);
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {list.map((app) => (
          <AppCard
            key={app.id}
            app={app}
            channel={channels.find((c) => c.id === app.channelId)}
            isSaved={savedAppIds.includes(app.id)}
            autoPlayLabel={t.autoPlay}
            featuredLabel={t.featuredSpotlight}
            onAutoPlay={handleAutoPlay}
            onToggleSave={handleToggleSave}
            onShare={(a) => void handleShareApp(a)}
            onReport={handleOpenReport}
            onOpenChannel={openChannelPage}
            onZoomLogo={setZoomTarget}
          />
        ))}
      </div>
    );
  };

  return (
    <div dir="ltr" className="min-h-dvh w-full overflow-x-hidden flex flex-col bg-white text-[#0f172a]">
      {/* Camera-Notch / Punch-Hole Safe Pure White Header — CENTER COMPLETELY EMPTY */}
      <header className="sticky top-0 z-40 pt-safe bg-white border-b border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="mx-auto max-w-6xl min-h-[58px] pl-2.5 pr-1 sm:pl-4 sm:pr-2 flex items-center justify-between gap-1">
          {/* FAR LEFT: Full-bleed Novexa Store Logo & Professional Red Brand Name */}
          <button
            type="button"
            onClick={handleBrandTap}
            className="flex items-center gap-2 min-h-[44px] shrink-0 cursor-pointer active:scale-[0.98] transition-transform"
          >
            <NovexBrandLogo size="sm" />
            <span className="font-extrabold text-[18px] sm:text-[21px] tracking-[-0.02em] text-red-600 leading-none whitespace-nowrap">
              Novexa Store
            </span>
          </button>

          {/* CENTER: Intentionally EMPTY so phone front camera notch/punch-hole never overlaps */}
          <div className="flex-1 min-w-[16px]" aria-hidden="true" />

          {/* RIGHT: Compact, tightly aligned icon bar pushed cleanly to the far right: [Bell][Search][Menu] */}
          <div className="flex items-center gap-0 shrink-0 -mr-0.5">
            <button
              type="button"
              onClick={() => setNotifOpen(true)}
              aria-label={t.notifications}
              className="relative h-10 w-10 sm:h-11 sm:w-11 rounded-full flex items-center justify-center text-[#0f172a] hover:bg-slate-100 active:scale-95 transition-all cursor-pointer"
            >
              <Bell className="h-[21px] w-[21px]" strokeWidth={2.1} />
              {unreadNotifCount > 0 && (
                <span className="absolute top-2 right-2 h-2.5 w-2.5 rounded-full bg-red-600 ring-2 ring-white" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
              className="h-10 w-10 sm:h-11 sm:w-11 rounded-full flex items-center justify-center text-[#0f172a] hover:bg-slate-100 active:scale-95 transition-all cursor-pointer"
            >
              <Search className="h-[21px] w-[21px]" strokeWidth={2.1} />
            </button>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Menu"
              className="h-10 w-10 sm:h-11 sm:w-11 rounded-full flex items-center justify-center text-[#0f172a] hover:bg-slate-100 active:scale-95 transition-all cursor-pointer"
            >
              <Menu className="h-[22px] w-[22px]" strokeWidth={2.2} />
            </button>
          </div>
        </div>
      </header>

      {/* Full-Screen Offline / Unusable Network Overlay — Zero Buttons, Auto Recovers */}
      {!isOnline && <OfflineScreen />}

      {/* Main Content */}
      <main className="flex-1 mx-auto w-full max-w-6xl px-3.5 sm:px-5 pt-4 pb-28 space-y-5 overflow-x-hidden">
        {screen.type === 'app-detail' && deepLinkApp ? (
          <div className="max-w-2xl mx-auto space-y-5">
            <button
              type="button"
              onClick={handleBackToStore}
              aria-label={t.backToStore}
              className="p-2 text-[#0f172a] hover:bg-slate-100 rounded-lg active:scale-95 transition-all inline-flex items-center justify-center cursor-pointer"
            >
              <ArrowLeft className="h-5 w-5" strokeWidth={2.2} />
            </button>

            {(() => {
              const ch = channels.find((c) => c.id === deepLinkApp.channelId);
              const badge = ch ? getHighestBadge(ch.supporters) : null;
              const isMonetized = Boolean(ch && ch.monetized && areAllGuidelinesClean(ch.guidelines));
              const isSaved = savedAppIds.includes(deepLinkApp.id);
              return (
                <article className="surface-card rounded-2xl p-6 space-y-5">
                  <div className="flex items-start gap-4">
                    <AppLogo
                      name={deepLinkApp.name}
                      logoUrl={deepLinkApp.logoUrl}
                      logoGradient={deepLinkApp.logoGradient}
                      size="xl"
                      onClick={() =>
                        setZoomTarget({
                          name: deepLinkApp.name,
                          logoUrl: deepLinkApp.logoUrl,
                          logoGradient: deepLinkApp.logoGradient,
                          subtitle: `LCC: ${deepLinkApp.channelHandle}`,
                        })
                      }
                    />
                    <div className="min-w-0 flex-1">
                      <h1 className="text-2xl font-bold text-[#0f172a] leading-tight">
                        {deepLinkApp.name}
                      </h1>
                      <button
                        type="button"
                        onClick={() => openChannelPage(deepLinkApp.channelId)}
                        className="mt-1 inline-flex items-center gap-[0.35em] text-sm font-semibold text-[#0284c7] hover:underline cursor-pointer"
                      >
                        <span className="font-sans">LCC: {deepLinkApp.channelHandle}</span>
                        <ChannelBadges badge={badge} monetized={isMonetized} />
                      </button>
                      <p className="text-xs text-slate-500 mt-1">{deepLinkApp.category}</p>
                    </div>
                  </div>

                  <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                    {deepLinkApp.description}
                  </p>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleAutoPlay(deepLinkApp)}
                      className="autoplay-btn flex-1 min-w-[160px] min-h-[50px] px-6 rounded-full font-semibold text-sm shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Play className="h-4 w-4 fill-current" />
                      {t.autoPlay}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleSave(deepLinkApp.id)}
                      aria-label="Save App"
                      className={`relative h-[48px] w-[48px] rounded-full flex items-center justify-center border shadow-sm transition-all active:scale-95 cursor-pointer ${
                        isSaved
                          ? 'bg-gradient-to-br from-amber-400 to-orange-500 border-amber-600 text-white'
                          : 'secondary-btn'
                      }`}
                    >
                      <Bookmark className={`h-5 w-5 ${isSaved ? 'fill-current opacity-35' : ''}`} />
                      <Star
                        className={`h-2.5 w-2.5 absolute ${isSaved ? 'fill-current' : ''}`}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleShareApp(deepLinkApp)}
                      aria-label="Share App"
                      className="min-h-[50px] min-w-[50px] rounded-full secondary-btn flex items-center justify-center cursor-pointer"
                    >
                      <Share2 className="h-4 w-4" />
                    </button>

                    {!ch?.isOfficial && (
                      <button
                        type="button"
                        onClick={() => handleOpenReport(deepLinkApp)}
                        aria-label={t.reportApp}
                        className="min-h-[50px] min-w-[50px] rounded-full secondary-btn flex items-center justify-center text-slate-600 hover:text-red-600 cursor-pointer"
                      >
                        <Flag className="h-4 w-4" />
                      </button>
                    )}

                    <a
                      href={deepLinkApp.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[50px] px-5 rounded-full secondary-btn text-xs font-semibold flex items-center gap-1.5"
                    >
                      <ExternalLink className="h-4 w-4" />
                      Open Site
                    </a>
                  </div>
                </article>
              );
            })()}
          </div>
        ) : screen.type === 'channel' && activeChannel ? (
          <ChannelPage
            t={t}
            channel={activeChannel}
            apps={apps}
            allChannels={channels}
            currentUserId={currentUserId}
            savedAppIds={savedAppIds}
            isOwnerOfChannel={Boolean(
              (userChannel && userChannel.id === activeChannel.id) ||
                (ownerUnlocked && activeChannel.isOfficial)
            )}
            onBack={handleBackToStore}
            onToggleSupport={(ch) => void handleToggleSupport(ch)}
            onOpenStudio={(tab = 'dashboard') => {
              if (ownerUnlocked && activeChannel.isOfficial) {
                setOwnerSelectedChannelId(activeChannel.id);
              } else {
                setOwnerSelectedChannelId(null);
              }
              setStudioReturnTarget('tabs');
              setStudioInitialTab(tab);
              setScreen({ type: 'creator-studio' });
            }}
            onAutoPlay={handleAutoPlay}
            onToggleSave={handleToggleSave}
            onShareApp={(a) => void handleShareApp(a)}
            onReportApp={handleOpenReport}
            onZoomLogo={setZoomTarget}
            onCopyText={(txt, msg) => void copyToClipboard(txt, msg)}
          />
        ) : screen.type === 'create-channel' ? (
          <CreateChannelFlow
            activeAccount={activeAccount}
            hasDeviceChannel={hasDeviceChannel}
            onBack={() => setScreen({ type: 'tabs' })}
            onCreated={handleChannelCreated}
            onOpenChannel={openChannelPage}
            onOpenStudio={() => {
              setOwnerSelectedChannelId(null);
              setStudioReturnTarget('tabs');
              setStudioInitialTab('dashboard');
              setScreen({ type: 'creator-studio' });
            }}
          />
        ) : screen.type === 'creator-studio' && activeStudioChannel ? (
          <CreatorStudio
            t={t}
            channel={activeStudioChannel}
            apps={apps}
            appeals={appeals}
            initialTab={studioInitialTab}
            isOfficialStudio={Boolean(ownerUnlocked && activeStudioChannel.isOfficial)}
            onBack={() => {
              if (studioReturnTarget === 'owner-studio' && ownerUnlocked) {
                setOwnerSelectedChannelId(null);
                setScreen({ type: 'owner-studio' });
              } else {
                setOwnerSelectedChannelId(null);
                setScreen({ type: 'tabs' });
              }
            }}
            onOpenPublicChannel={openChannelPage}
            onPublishApp={handlePublishApp}
            onTogglePublicCounts={handleTogglePublicCounts}
            onUpdateChannelLogo={handleUpdateChannelLogo}
            onUpdateChannelDetails={handleUpdateChannelDetails}
            onActivatePartner={handleActivatePartner}
            onSubmitAppeal={handleSubmitAppeal}
            onToast={showToast}
          />
        ) : screen.type === 'owner-studio' ? (
          <OwnerStudio
            t={t}
            apps={apps}
            channels={channels}
            tickets={tickets}
            reports={reports}
            appeals={appeals}
            isUnlocked={ownerUnlocked}
            onUnlock={() => setOwnerUnlocked(true)}
            onBack={handleBackToStore}
            onCreateOfficialChannel={handleCreateOfficialChannel}
            onPublishApp={handlePublishApp}
            onOpenOfficialStudio={(channelId) => {
              setOwnerSelectedChannelId(channelId);
              setStudioReturnTarget('owner-studio');
              setStudioInitialTab('dashboard');
              setScreen({ type: 'creator-studio' });
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onApproveApp={handleApproveApp}
            onRejectApp={handleRejectApp}
            onDeleteApp={handleDeleteApp}
            onPinFeaturedApp={handlePinFeaturedApp}
            onUpdateGuideline={handleUpdateGuideline}
            onRestoreChannel={handleRestoreChannel}
            onDeleteChannelPermanently={handleDeleteChannelPermanently}
            onResolveReport={handleResolveReport}
            onReplyTicket={handleReplyTicket}
            onToast={showToast}
          />
        ) : (
          <>
            {activeTab === 'store' && (
              <div className="space-y-6">
                {/* AT THE VERY TOP (above all app cards): Install Novexa Store PWA Banner */}
                {!isInstalled && (
                  <section className="surface-card rounded-2xl p-4 sm:p-5 border-indigo-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <NovexBrandLogo size="md" />
                      <div className="min-w-0">
                        <h2 className="font-bold text-base text-[#0f172a]">
                          {t.installBannerTitle}
                        </h2>
                        <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                          {t.installBannerSubtitle}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleInstallClick()}
                      className="install-btn min-h-[48px] px-6 rounded-full font-semibold text-sm flex items-center justify-center gap-2 shrink-0 cursor-pointer whitespace-nowrap"
                    >
                      <Download className="h-4 w-4" />
                      {t.installButton}
                    </button>
                  </section>
                )}

                {/* Recently Played Row (from localStorage) */}
                {recentlyPlayedApps.length > 0 && (
                  <section className="space-y-2.5">
                    <h2 className="text-sm font-bold text-[#0f172a]">{t.recentlyPlayed}</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {recentlyPlayedApps.map((app) => (
                        <div
                          key={app.id}
                          className="surface-card rounded-2xl p-3 flex items-center gap-3 w-full min-w-0"
                        >
                          <AppLogo
                            name={app.name}
                            logoUrl={app.logoUrl}
                            logoGradient={app.logoGradient}
                            size="sm"
                            onClick={() =>
                              setZoomTarget({
                                name: app.name,
                                logoUrl: app.logoUrl,
                                logoGradient: app.logoGradient,
                                subtitle: `LCC: ${app.channelHandle}`,
                              })
                            }
                          />
                          <div className="min-w-0 flex-1">
                            <p className="font-bold text-xs text-[#0f172a] leading-snug">
                              {app.name}
                            </p>
                            <p className="font-sans text-[11px] text-[#0266b8] font-medium">
                              {app.channelHandle}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleAutoPlay(app)}
                            aria-label={`Play ${app.name}`}
                            className="autoplay-btn h-10 w-10 rounded-full flex items-center justify-center cursor-pointer shrink-0"
                          >
                            <Play className="h-3.5 w-3.5 fill-current" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* Store Heading + Sort Pills (Newest / Most Played) */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h1 className="text-2xl font-bold text-[#0f172a]">{t.allAppsHeading}</h1>
                    <p className="text-sm text-slate-600 mt-1">{t.allAppsSubtitle}</p>
                  </div>

                  {approvedApps.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {(
                        [
                          { id: 'newest', label: t.newest },
                          { id: 'most-played', label: t.mostPlayed },
                        ] as { id: StoreSortMode; label: string }[]
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setStoreSort(opt.id)}
                          className={`min-h-[44px] px-4 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer ${
                            storeSort === opt.id ? 'autoplay-btn' : 'secondary-btn'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {renderAppGrid(
                  sortedStoreApps,
                  t.noAppsYet,
                  t.allAppsSubtitle
                )}
              </div>
            )}

            {activeTab === 'apps' && (
              <div className="space-y-5">
                <div>
                  <h1 className="text-2xl font-bold text-[#0f172a]">{t.toolsHeading}</h1>
                  <p className="text-sm text-slate-600 mt-1">{t.toolsSubtitle}</p>
                </div>

                {toolApps.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 pb-1">
                    {(['All', 'Tools', 'Utility', 'Productivity'] as const).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setAppsCategoryFilter(cat)}
                        className={`min-h-[42px] px-4 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                          appsCategoryFilter === cat ? 'autoplay-btn' : 'secondary-btn'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                )}

                {renderAppGrid(
                  filteredToolApps,
                  t.noAppsYet,
                  t.toolsSubtitle
                )}
              </div>
            )}

            {activeTab === 'games' && (
              <div className="space-y-5">
                <div>
                  <h1 className="text-2xl font-bold text-[#0f172a]">{t.gamesHeading}</h1>
                  <p className="text-sm text-slate-600 mt-1">{t.gamesSubtitle}</p>
                </div>
                {renderAppGrid(
                  gameApps,
                  t.noGamesYet,
                  t.gamesSubtitle
                )}
              </div>
            )}

            {activeTab === 'tips' && (
              <TipsView
                language={language}
                hasDeviceChannel={hasDeviceChannel}
                onCreateChannel={() => setScreen({ type: 'create-channel' })}
                onViewChannel={() => {
                  setOwnerSelectedChannelId(null);
                  setStudioReturnTarget('tabs');
                  setStudioInitialTab('dashboard');
                  setScreen({ type: 'creator-studio' });
                }}
              />
            )}

            {activeTab === 'profile' && (
              <ProfileView
                t={t}
                activeAccount={activeAccount}
                savedApps={savedApps}
                channels={channels}
                savedAppIds={savedAppIds}
                isOwnerAuthenticated={
                  ownerUnlocked && (!activeAccount || activeAccount.id === 'NOVEXATBC')
                }
                onOpenOwnerStudio={() => {
                  setScreen({ type: 'owner-studio' });
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onOpenAuth={() => setAuthOpen(true)}
                onSignOut={handleSignOut}
                onUpdateAvatar={handleUpdateAvatar}
                onOpenSupport={() => setSupportOpen(true)}
                onAutoPlay={handleAutoPlay}
                onToggleSave={handleToggleSave}
                onShare={(a) => void handleShareApp(a)}
                onReport={handleOpenReport}
                onOpenChannel={openChannelPage}
                onZoomLogo={setZoomTarget}
              />
            )}
          </>
        )}
      </main>

      {/* Regular 5-Tab Bottom Navigation Bar — HIDDEN inside Creator Studio, Owner Studio & Offline Screen */}
      {isOnline && screen.type !== 'creator-studio' && screen.type !== 'owner-studio' && (
        <nav
          aria-label="Primary navigation"
          className="fixed bottom-0 inset-x-0 z-40 pb-safe bg-white border-t border-slate-200"
        >
          <div className="mx-auto max-w-6xl grid grid-cols-5">
            {(
              [
                { id: 'store', label: t.store, Icon: Store },
                { id: 'apps', label: t.apps, Icon: LayoutGrid },
                { id: 'games', label: t.games, Icon: Gamepad2 },
                { id: 'tips', label: t.tips, Icon: BookOpen },
                { id: 'profile', label: t.profile, Icon: User },
              ] as { id: BottomTab; label: string; Icon: typeof Store }[]
            ).map(({ id, label, Icon }) => {
              const active = screen.type === 'tabs' && activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setScreen({ type: 'tabs' });
                    setActiveTab(id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`relative min-h-[62px] px-1 flex flex-col items-center justify-center gap-1 transition-colors active:scale-95 cursor-pointer ${
                    active ? 'text-[#0266b8] font-bold' : 'text-slate-600 font-medium hover:text-[#0f172a]'
                  }`}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute top-0 h-[3px] w-8 rounded-b-full bg-[#0266b8]"
                    />
                  )}
                  <Icon className="h-5 w-5 shrink-0" />
                  <span className="text-[11px] leading-tight text-center w-full px-0.5">
                    {label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Right-Side Slide-Over Menu Drawer (Dynamic Create/View Channel button ONLY here) */}
      <SideDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        t={t}
        language={language}
        onChangeLanguage={setLanguage}
        hasDeviceChannel={hasDeviceChannel}
        userChannel={userChannel}
        onCreateChannel={() => setScreen({ type: 'create-channel' })}
        onViewChannel={() => {
          setOwnerSelectedChannelId(null);
          setStudioReturnTarget('tabs');
          setStudioInitialTab('dashboard');
          setScreen({ type: 'creator-studio' });
        }}
        onOpenSupport={() => setSupportOpen(true)}
        onCopyText={(txt, lbl) => void copyToClipboard(txt, lbl)}
      />

      {/* Instant Search Overlay */}
      <SearchOverlay
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        apps={apps}
        channels={channels}
        onAutoPlay={handleAutoPlay}
        onOpenChannel={openChannelPage}
        placeholder={t.searchPlaceholder}
      />

      {/* Notifications Modal */}
      <NotificationsModal
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        notifications={notifications}
        userId={uniquePlayUserId}
        onMarkAllRead={() => void handleMarkAllRead()}
      />

      {/* Built-in In-App Support / Appeal Chat */}
      <SupportModal
        open={supportOpen}
        onClose={() => setSupportOpen(false)}
        activeAccount={activeAccount}
        onSubmitTicket={handleSubmitTicket}
        tickets={tickets}
      />

      {/* Report App Modal */}
      <ReportAppModal
        app={reportingApp}
        activeAccount={activeAccount}
        onClose={() => setReportingApp(null)}
        onSubmitReport={handleSubmitReport}
      />

      {/* 3-Option Novexa Auth Modal */}
      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        savedAccounts={savedAccounts}
        isOwnerAuthenticated={ownerUnlocked}
        onAuthenticated={handleAuthenticated}
        onToast={showToast}
      />

      {/* Full-Screen In-App Auto Play Viewer */}
      <AutoPlayModal
        app={playingApp}
        isOfficial={Boolean(
          playingApp && channels.find((c) => c.id === playingApp.channelId)?.isOfficial
        )}
        onClose={() => setPlayingApp(null)}
        onShare={(a) => void handleShareApp(a)}
        onReport={handleOpenReport}
        onZoomLogo={setZoomTarget}
        onRecordUsageSeconds={handleRecordUsageSeconds}
      />

      {/* Universal Click-to-Zoom Logo Modal */}
      <LogoZoomModal target={zoomTarget} onClose={() => setZoomTarget(null)} />

      {/* PWA Install Guide Fallback Modal (iOS Safari / Browsers without native prompt) */}
      {showInstallGuideModal && (
        <div
          className="fixed inset-0 z-[75] bg-black/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Install Novexa Store"
          onClick={() => setShowInstallGuideModal(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 p-6 space-y-4 shadow-2xl animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <NovexBrandLogo size="sm" />
                <h2 className="font-bold text-base text-[#0f172a]">Install Novexa Store</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowInstallGuideModal(false)}
                aria-label="Close"
                className="p-2 shrink-0 text-[#0f172a] hover:bg-slate-100 rounded-lg active:scale-95 transition-all cursor-pointer"
              >
                <X className="h-5 w-5" strokeWidth={2.2} />
              </button>
            </div>
            {isIOS ? (
              <p className="text-sm text-slate-700 leading-relaxed">
                1. Tap the <strong>Share</strong> icon in Safari’s bottom toolbar.
                <br />
                2. Scroll down and tap <strong>Add to Home Screen</strong>.
              </p>
            ) : (
              <p className="text-sm text-slate-700 leading-relaxed">
                Open your browser’s <strong>Menu (⋮)</strong> and choose{' '}
                <strong>Install Novexa Store</strong> or <strong>Add to Home Screen</strong>.
              </p>
            )}
            <button
              type="button"
              onClick={() => setShowInstallGuideModal(false)}
              className="w-full min-h-[48px] rounded-full install-btn font-bold text-sm cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}

      {/* Crisp Inline Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[85] px-5 py-3 rounded-xl bg-slate-900 text-white font-semibold text-sm shadow-2xl border border-slate-800 whitespace-nowrap max-w-[92vw] truncate"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
