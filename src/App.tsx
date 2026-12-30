import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  BookOpen,
  Compass,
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
  ShieldCheck,
  Star,
  Store,
  User,
} from 'lucide-react';
import { AppCard, SaveStarIcon } from './components/AppCard';
import { AppLogo, NovexBrandLogo } from './components/AppLogo';
import { AuthModal } from './components/AuthModal';
import { AutoPlayModal } from './components/AutoPlayModal';
import { ChannelBadges } from './components/BadgeSvg';
import { ChannelPage, StudioInitialTab } from './components/ChannelPage';
import { CreateChannelFlow } from './components/CreateChannelFlow';
import { CreatorHubIntro } from './components/CreatorHubIntro';
import { CreatorStudio } from './components/CreatorStudio';
import { QuickLibraryModal, TrustInfoModal } from './components/DrawerModals';
import { ExploreLinksSheet } from './components/ExploreLinksSheet';
import { LanguageSelectorSheet } from './components/LanguageSelectorSheet';
import { LccHandlePopup, LccPopupTarget } from './components/LccHandlePopup';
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
import {
  buildAppShareUrl,
  getPublicBaseUrl,
  novexStoreService,
  slugifyAppName,
} from './services/novexStoreService';
import {
  APP_CATEGORIES,
  AppCategory,
  AppReport,
  AppVisibility,
  areAllGuidelinesClean,
  BottomTab,
  Channel,
  ChannelAppeal,
  ChannelJoiner,
  getVisibilityLabel,
  GuidelineKey,
  GuidelineState,
  isAppVisibleToViewer,
  isOfficialCompanyDtcChannel,
  LanguageCode,
  NewAppInput,
  NovexaAccount,
  OfficialLink,
  ScreenMode,
  StoreApp,
  StoreNotification,
  StoreSortMode,
  SupportTicket,
} from './types/store';
import { getAppRatingSummary } from './utils/analyticsUtils';

function formatCompactCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, '')}k`;
  return String(n);
}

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
  const { isOnline, isChecking: isCheckingNetwork, retryNow } = useOnlineStatus();
  const { canPromptNative, isInstalled, install } = usePWAInstall();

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
  const [storeChipFilter, setStoreChipFilter] = useState<
    'all' | 'official' | 'apps' | 'games' | 'tools' | 'new'
  >('all');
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
  const [supportPrefill, setSupportPrefill] = useState<{
    category?: SupportTicket['category'];
    subject?: string;
    message?: string;
  } | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [playingApp, setPlayingApp] = useState<StoreApp | null>(null);
  const [reportingApp, setReportingApp] = useState<StoreApp | null>(null);
  const [zoomTarget, setZoomTarget] = useState<LogoZoomTarget | null>(null);
  const [lccPopupTarget, setLccPopupTarget] = useState<LccPopupTarget | null>(null);
  const [libraryModal, setLibraryModal] = useState<'saved' | 'recent' | null>(null);
  const [trustModal, setTrustModal] = useState<'safety' | 'privacy' | null>(null);
  const [langSheetOpen, setLangSheetOpen] = useState(false);
  const [exploreOpen, setExploreOpen] = useState(false);
  const [officialLinks, setOfficialLinks] = useState<OfficialLink[]>([]);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [showSlowNotice, setShowSlowNotice] = useState(false);
  const [lastSeenNotifAt, setLastSeenNotifAt] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    return window.localStorage.getItem('novex_last_seen_notif_at_v1') || '';
  });

  // Inline toast
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Deep link (?app=ID or ?channel=@Handle) handled once on load
  const deepLinkHandledRef = useRef(false);

  // Hold Monetize -> Earning transition popup until user leaves channel/app and returns
  const [monetizeHoldChannelId, setMonetizeHoldChannelId] = useState<string | null>(null);

  // App-detail Rate & Review draft state
  const [reviewStars, setReviewStars] = useState<number>(0);
  const [reviewComment, setReviewComment] = useState<string>('');
  const [submittingReview, setSubmittingReview] = useState(false);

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
      onOfficialLinks: setOfficialLinks,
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

  // Gentle non-blocking slow-loading hint (never locks the screen while online)
  useEffect(() => {
    if (!isHydrating || !isOnline) {
      setShowSlowNotice(false);
      return;
    }
    const timer = window.setTimeout(() => {
      if (isHydrating && isOnline) setShowSlowNotice(true);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [isHydrating, isOnline]);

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

  // Release Monetize -> Earning reveal hold once user exits channel to tabs or leaves/returns to app
  useEffect(() => {
    if (monetizeHoldChannelId && screen.type === 'tabs') {
      setMonetizeHoldChannelId(null);
    }
  }, [monetizeHoldChannelId, screen.type]);

  useEffect(() => {
    if (!monetizeHoldChannelId) return;
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        setMonetizeHoldChannelId(null);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [monetizeHoldChannelId]);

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
      apps.filter((a) => {
        if (a.status !== 'approved' || suspendedChannelIds.has(a.channelId)) return false;
        const ch = channels.find((c) => c.id === a.channelId);
        return isAppVisibleToViewer(a, ch, currentUserId, userChannel?.id, ownerUnlocked);
      }),
    [apps, channels, suspendedChannelIds, currentUserId, userChannel?.id, ownerUnlocked]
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

  const officialChannelIds = useMemo(
    () => new Set(channels.filter((c) => c.isOfficial).map((c) => c.id)),
    [channels]
  );

  const filteredStoreApps = useMemo(() => {
    if (storeChipFilter === 'all') return sortedStoreApps;
    if (storeChipFilter === 'official') {
      return sortedStoreApps.filter((a) => officialChannelIds.has(a.channelId));
    }
    if (storeChipFilter === 'apps') {
      return sortedStoreApps.filter((a) => a.category !== 'Games');
    }
    if (storeChipFilter === 'games') {
      return sortedStoreApps.filter((a) => a.category === 'Games');
    }
    if (storeChipFilter === 'tools') {
      return sortedStoreApps.filter((a) => a.category === 'Tools');
    }
    // 'new' — newest approved apps first
    return [...sortedStoreApps].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  }, [sortedStoreApps, storeChipFilter, officialChannelIds]);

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
    () =>
      notifications.filter((n) => {
        if (n.readBy?.includes(uniquePlayUserId)) return false;
        if (lastSeenNotifAt && (n.createdAt || '') <= lastSeenNotifAt) return false;
        return true;
      }).length,
    [notifications, uniquePlayUserId, lastSeenNotifAt]
  );

  // Safety auto-approve: if any app under an Official Channel ever enters 'pending', approve it immediately
  const autoApprovedIdsRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (!ownerUnlocked) return;
    apps.forEach((a) => {
      if (a.status !== 'pending' || autoApprovedIdsRef.current.has(a.id)) return;
      const ch = channels.find((c) => c.id === a.channelId);
      if (ch?.isOfficial) {
        autoApprovedIdsRef.current.add(a.id);
        void novexStoreService.updateAppStatus(a, 'approved').catch(() => {
          autoApprovedIdsRef.current.delete(a.id);
        });
      }
    });
  }, [apps, channels, ownerUnlocked]);

  const activeChannel = useMemo(() => {
    if (screen.type !== 'channel') return null;
    return channels.find((c) => c.id === screen.channelId) || null;
  }, [screen, channels]);

  const deepLinkApp = useMemo(() => {
    if (screen.type !== 'app-detail') return null;
    const found = apps.find((a) => a.id === screen.appId) || null;
    if (!found) return null;
    const ch = channels.find((c) => c.id === found.channelId);
    if (!isAppVisibleToViewer(found, ch, currentUserId, userChannel?.id, ownerUnlocked)) {
      return null;
    }
    return found;
  }, [screen, apps, channels, currentUserId, userChannel?.id, ownerUnlocked]);

  useEffect(() => {
    if (!deepLinkApp || !currentUserId) {
      setReviewStars(0);
      setReviewComment('');
      return;
    }
    const existingStar = deepLinkApp.ratings?.[currentUserId] || 0;
    const existingComment = deepLinkApp.reviews?.[currentUserId]?.comment || '';
    setReviewStars(existingStar);
    setReviewComment(existingComment);
  }, [deepLinkApp?.id, currentUserId]);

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
    if (isInstalled) {
      showToast('App Installed ✓');
      return;
    }
    if (canPromptNative) {
      const result = await install();
      if (result === 'accepted') {
        showToast('Novexa Store installed!');
      }
      return;
    }
    showToast('Install directly from the live browser site.');
  };

  const handleShareStore = useCallback(async () => {
    const url = getPublicBaseUrl();
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Novexa Store',
          text: 'Discover and launch instant web apps and games on Novexa Store.',
          url,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    await copyToClipboard(url, 'Link copied!');
  }, [copyToClipboard]);

  const handleOpenSubmitApp = useCallback(() => {
    if (userChannel) {
      setOwnerSelectedChannelId(null);
      setStudioReturnTarget('tabs');
      setStudioInitialTab('create');
      setScreen({ type: 'creator-studio' });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (ownerUnlocked) {
      setScreen({ type: 'owner-studio' });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setScreen({ type: 'create-channel' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [userChannel, ownerUnlocked]);

  const handleCheckUpdates = useCallback(async () => {
    setCheckingUpdate(true);
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.update().catch(() => {})));
      }
      if ('caches' in window) {
        const keys = await window.caches.keys();
        await Promise.all(keys.map((k) => window.caches.delete(k).catch(() => {})));
      }
      showToast('Refreshing latest version...');
      window.setTimeout(() => {
        window.location.reload();
      }, 450);
    } catch {
      showToast('Already up to date.');
      setCheckingUpdate(false);
    }
  }, [showToast]);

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

  const isOwnerOfApp = useCallback(
    (app: StoreApp): boolean => {
      if (userChannel && userChannel.id === app.channelId) return true;
      if (activeAccount && channels.some((c) => c.id === app.channelId && c.ownerUserId === activeAccount.id)) {
        return true;
      }
      return false;
    },
    [userChannel, activeAccount, channels]
  );

  const handleAutoPlay = (app: StoreApp) => {
    setPlayingApp(app);
    const updatedRecent = novexStoreService.addRecentlyPlayed(app.id);
    setRecentAppIds(updatedRecent);
    // Monetization fairness rule: Creator's own plays (private or public) NEVER count toward analytics/monetization
    if (isOwnerOfApp(app)) return;
    void novexStoreService.incrementAutoPlay(app, uniquePlayUserId).catch(() => {
      // Non-blocking analytics increment
    });
  };

  const handleToggleSupport = async (channel: Channel) => {
    if (
      (userChannel && userChannel.id === channel.id) ||
      (currentUserId && channel.ownerUserId === currentUserId)
    ) {
      showToast('You cannot support your own channel.');
      return;
    }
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

  const handleToggleJoin = async (channel: Channel) => {
    if (
      (userChannel && userChannel.id === channel.id) ||
      (currentUserId && channel.ownerUserId === currentUserId)
    ) {
      showToast('You cannot join your own channel.');
      return;
    }
    if (!activeAccount) {
      setAuthOpen(true);
      showToast('Please sign in to join this channel.');
      return;
    }
    try {
      const joiner: ChannelJoiner = {
        uid: activeAccount.id,
        displayName: activeAccount.name,
        avatarUrl: activeAccount.avatarUrl || '',
        avatarGradient: activeAccount.avatarGradient,
        channelId: userChannel?.id,
        channelHandle: userChannel?.handle,
        joinedAt: new Date().toISOString(),
      };
      const joined = await novexStoreService.toggleChannelJoin(channel, joiner);
      showToast(joined ? `Joined ${channel.name}!` : 'Left channel');
    } catch {
      showToast('Could not update membership.');
    }
  };

  const handleRecordUsageSeconds = useCallback(
    (app: StoreApp, seconds: number) => {
      // Monetization fairness rule: Creator's own usage time NEVER counts toward monetization
      if (isOwnerOfApp(app)) return;
      void novexStoreService.addUsageSeconds(app, seconds).catch(() => {
        // Non-blocking usage flush
      });
    },
    [isOwnerOfApp]
  );

  const handleChannelCreated = async (channel: Channel, linkedAccount: NovexaAccount) => {
    await novexStoreService.createChannel(channel, true, {
      isOwnerAuthenticated: ownerUnlocked,
    });
    setDeviceChannelId(channel.id);
    handleAuthenticated(linkedAccount);
    showToast('Channel created!');
  };

  const handlePublishApp = async (
    input: NewAppInput,
    options?: { initialStatus?: 'pending' | 'approved' }
  ) => {
    const targetChannel = channels.find((c) => c.id === input.channelId);
    const isOfficialChannel = Boolean(ownerUnlocked || targetChannel?.isOfficial);
    const effectiveOptions = targetChannel?.isOfficial
      ? { initialStatus: 'approved' as const, isOfficialChannel }
      : { ...options, isOfficialChannel };
    await novexStoreService.submitApp(input, effectiveOptions);
  };

  const handleUpdateAppDetails = async (
    appId: string,
    patch: {
      name: string;
      description: string;
      logoUrl: string;
      category?: AppCategory;
      isPaid?: boolean;
      visibility?: AppVisibility;
    }
  ) => {
    try {
      const targetApp = apps.find((a) => a.id === appId);
      const targetChannel = targetApp
        ? channels.find((c) => c.id === targetApp.channelId)
        : undefined;
      const isOfficialChannel = Boolean(ownerUnlocked || targetChannel?.isOfficial);
      await novexStoreService.updateAppDetails(appId, patch, { isOfficialChannel });
      showToast('App updated!');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not update app.';
      showToast(msg);
      throw new Error(msg);
    }
  };

  const handleRateApp = async (app: StoreApp, stars: number, comment?: string) => {
    if (!activeAccount) {
      setAuthOpen(true);
      showToast('Please sign in to rate and review this app.');
      return;
    }
    if (isOwnerOfApp(app)) {
      showToast('Creators cannot rate their own apps.');
      return;
    }
    const clamped = Math.max(1, Math.min(5, Math.round(stars)));
    const hadPrevious = Boolean(app.ratings?.[activeAccount.id]);
    setSubmittingReview(true);
    try {
      await novexStoreService.rateApp(app, activeAccount.id, clamped, {
        comment,
        userName: activeAccount.name,
        userAvatarUrl: activeAccount.avatarUrl,
        userAvatarGradient: activeAccount.avatarGradient,
      });
      showToast(hadPrevious ? 'Review updated!' : `Rated ${clamped} star${clamped === 1 ? '' : 's'}!`);
    } catch {
      showToast('Could not save rating.');
    } finally {
      setSubmittingReview(false);
    }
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
  ) => {
    try {
      const target = channels.find((c) => c.id === channelId);
      const isExempt = Boolean(ownerUnlocked || target?.isOfficial);
      await novexStoreService.updateChannelDetails(channelId, patch, { isExempt });
      showToast('Channel updated!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update channel.');
      throw new Error('Update failed');
    }
  };

  const handleActivatePartner = async (channelId: string) => {
    try {
      await novexStoreService.activateChannelPartnerMonetization(channelId);
      setMonetizeHoldChannelId(channelId);
      showToast('Novexa Partner Program activated!');
    } catch {
      showToast('Could not activate monetization.');
      throw new Error('Activation failed');
    }
  };

  const handleResetMonetizationTest = async (channelId: string) => {
    const target = channels.find((c) => c.id === channelId);
    if (!ownerUnlocked || !isOfficialCompanyDtcChannel(target)) {
      showToast('Monetized channels cannot be self-demonetized.');
      return;
    }
    try {
      await novexStoreService.resetChannelMonetizationTest(channelId);
      setMonetizeHoldChannelId(null);
      if (typeof window !== 'undefined') {
        window.localStorage.removeItem(`novexa_monetize_to_earning_seen_${channelId}`);
      }
      showToast('Monetization reset to unmonetized for testing.');
    } catch {
      showToast('Could not reset monetization.');
    }
  };

  const handleDemonetizeChannel = async (channelId: string) => {
    try {
      await novexStoreService.demonetizeChannel(channelId);
      showToast('Channel demonetized.');
    } catch {
      showToast('Could not demonetize channel.');
    }
  };

  const handleRemoveChannelJoiner = async (channel: Channel, joinerUid: string) => {
    try {
      await novexStoreService.removeChannelJoiner(channel, joinerUid);
      showToast('Joiner removed.');
    } catch {
      showToast('Could not remove joiner.');
    }
  };

  const openLccPopup = useCallback(
    (channel: Channel, options?: { hideViewChannel?: boolean }) => {
      setLccPopupTarget({ channel, hideViewChannel: options?.hideViewChannel });
    },
    []
  );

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

  const handleCreateOfficialLink = async (input: Omit<OfficialLink, 'id' | 'createdAt'>) => {
    await novexStoreService.createOfficialLink(input);
  };

  const handleDeleteOfficialLink = async (linkId: string) => {
    try {
      await novexStoreService.deleteOfficialLink(linkId);
      showToast('Link deleted.');
    } catch {
      showToast('Could not delete link.');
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

  const handleMarkAllRead = async (silent = false) => {
    const latestTs = notifications.reduce(
      (max, n) => ((n.createdAt || '') > max ? n.createdAt || '' : max),
      new Date().toISOString()
    );
    setLastSeenNotifAt(latestTs);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('novex_last_seen_notif_at_v1', latestTs);
    }
    try {
      await novexStoreService.markAllNotificationsRead(notifications, uniquePlayUserId);
      if (!silent) showToast('All marked as read');
    } catch {
      if (!silent) showToast('Could not update notifications.');
    }
  };

  const openChannelPage = (channelId: string) => {
    setScreen({ type: 'channel', channelId });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openAppDetail = (app: StoreApp) => {
    setScreen({ type: 'app-detail', appId: app.id });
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
    <div className="surface-card rounded-2xl p-10 text-center space-y-3">
      <div className="mx-auto h-14 w-14 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-400">
        <PackageOpen className="h-7 w-7" />
      </div>
      <div className="space-y-1">
        <h2 className="text-lg font-bold text-[#0f172a]">{title}</h2>
        <p className="text-sm text-slate-600 max-w-sm mx-auto">{subtitle}</p>
      </div>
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
            onOpenAppDetail={openAppDetail}
            onOpenLccPopup={openLccPopup}
            onZoomLogo={setZoomTarget}
          />
        ))}
      </div>
    );
  };

  return (
    <div dir="ltr" className="min-h-dvh w-full overflow-x-hidden flex flex-col bg-white text-[#0f172a]">
      {/* Safe-Area Sticky Pure White Header — CENTER COMPLETELY EMPTY */}
      <header className="sticky top-0 z-40 pt-header-safe bg-white border-b border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="mx-auto max-w-6xl min-h-[44px] pl-3.5 pr-2 sm:pl-5 sm:pr-3 flex items-center justify-between gap-1">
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
              onClick={() => {
                setNotifOpen(true);
                if (unreadNotifCount > 0) {
                  void handleMarkAllRead(true);
                }
              }}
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

        {/* Pinned YouTube-Style Category Strip directly beneath brand bar on Store tab */}
        {screen.type === 'tabs' && activeTab === 'store' && (
          <div className="border-t border-slate-100 bg-white">
            <div className="mx-auto max-w-6xl px-3 sm:px-5 py-2 flex items-center gap-2 overflow-x-auto no-scrollbar">
              {/* YouTube-style Explore Compass icon button before "All" */}
              <button
                type="button"
                onClick={() => setExploreOpen(true)}
                aria-label="Explore official links"
                className="relative h-[34px] w-[42px] rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200/80 text-[#0f172a] inline-flex items-center justify-center shrink-0 cursor-pointer active:scale-95 transition-all"
              >
                <Compass className="h-[18px] w-[18px]" strokeWidth={2.1} />
                {officialLinks.length > 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute top-1 right-1.5 h-1.5 w-1.5 rounded-full bg-red-500"
                  />
                )}
              </button>

              <span className="h-5 w-px bg-slate-200 shrink-0" aria-hidden="true" />

              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'official', label: 'Official' },
                  { id: 'apps', label: 'Apps' },
                  { id: 'games', label: 'Games' },
                  { id: 'tools', label: 'Tools' },
                  { id: 'new', label: 'New' },
                ] as const
              ).map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setStoreChipFilter(chip.id)}
                  className={`h-[34px] px-3.5 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-all active:scale-95 ${
                    storeChipFilter === chip.id ? 'autoplay-btn' : 'secondary-btn'
                  }`}
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* Full-Screen Offline Overlay — Shown ONLY when truly offline (3s debounce + manifest check) */}
      {!isOnline && (
        <OfflineScreen isChecking={isCheckingNetwork} onRetry={() => void retryNow()} />
      )}

      {/* Gentle Dismissible Slow-Connection Banner (never locks the app while online) */}
      {isOnline && showSlowNotice && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 flex items-center justify-between gap-3 text-xs font-medium text-amber-900">
          <span>Slow connection — loading...</span>
          <button
            type="button"
            onClick={() => setShowSlowNotice(false)}
            className="underline font-semibold cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 mx-auto w-full max-w-6xl px-3.5 sm:px-5 pt-2.5 pb-28 space-y-5 overflow-x-hidden">
        {screen.type === 'app-detail' && deepLinkApp ? (
          <div className="max-w-2xl mx-auto space-y-2">
            <div className="flex items-center -ml-1">
              <button
                type="button"
                onClick={handleBackToStore}
                aria-label={t.backToStore}
                className="h-9 w-9 text-[#0f172a] hover:bg-slate-100 rounded-full active:scale-95 transition-all inline-flex items-center justify-center cursor-pointer"
              >
                <ArrowLeft className="h-5 w-5" strokeWidth={2.2} />
              </button>
            </div>

            {(() => {
              const ch = channels.find((c) => c.id === deepLinkApp.channelId);
              const badge = ch ? getHighestBadge(ch.supporters) : null;
              const isMonetized = Boolean(ch?.monetized);
              const isSaved = savedAppIds.includes(deepLinkApp.id);

              const ratingSummary = getAppRatingSummary(deepLinkApp);
              const ratingCount = ratingSummary.count;
              const avgRating = ratingSummary.average;
              const myRating = currentUserId ? deepLinkApp.ratings?.[currentUserId] || 0 : 0;
              const isCreatorOwnApp = isOwnerOfApp(deepLinkApp);

              let trustLabel = 'Trusted';
              let trustSub = 'Safe';
              let trustTone = 'text-emerald-700';
              let trustWarn = false;
              if (ch?.isOfficial) {
                trustLabel = 'Verified';
                trustSub = 'Official';
                trustTone = 'text-[#0266b8]';
              } else if (ch?.guidelines) {
                const gVals = Object.values(ch.guidelines);
                if (gVals.includes('flag')) {
                  trustLabel = 'Caution';
                  trustSub = 'Flagged';
                  trustTone = 'text-rose-600';
                  trustWarn = true;
                } else if (gVals.includes('warning') || !areAllGuidelinesClean(ch.guidelines, ch)) {
                  trustLabel = 'Review';
                  trustSub = 'Warning';
                  trustTone = 'text-amber-600';
                  trustWarn = true;
                }
              }

              return (
                <article className="surface-card rounded-2xl p-4 sm:p-5 space-y-3.5">
                  <div className="flex items-center gap-3.5">
                    <AppLogo
                      name={deepLinkApp.name}
                      logoUrl={deepLinkApp.logoUrl}
                      logoGradient={deepLinkApp.logoGradient}
                      size="lg"
                      className="h-[74px] w-[74px] sm:h-[84px] sm:w-[84px] rounded-[20px]"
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
                      <h1 className="text-xl sm:text-2xl font-bold text-[#0f172a] leading-tight line-clamp-2">
                        {deepLinkApp.name}
                      </h1>
                      <button
                        type="button"
                        onClick={() => openChannelPage(deepLinkApp.channelId)}
                        className="mt-0.5 inline-flex items-center gap-[0.35em] text-sm font-semibold text-[#0284c7] hover:underline cursor-pointer"
                      >
                        <span className="font-sans">LCC: {deepLinkApp.channelHandle}</span>
                        <ChannelBadges
                          badge={badge}
                          monetized={isMonetized}
                          officialDtc={isOfficialCompanyDtcChannel(ch)}
                        />
                      </button>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {deepLinkApp.category}
                        {(deepLinkApp.visibility || 'public') !== 'public'
                          ? ` · ${getVisibilityLabel(deepLinkApp.visibility)}`
                          : ''}
                      </p>
                    </div>
                  </div>

                  {/* Google Play Store–Style Stats Strip
                      - Regular apps (4 cols): Rating | Auto Plays | Trust | Free/Paid
                      - Official apps (3 cols): Rating | Trust (Verified) | Free/Paid — NO Auto Plays & NO Web/No Install! */}
                  <div className="overflow-x-auto no-scrollbar -mx-1 px-1">
                    <div
                      className={`grid ${
                        ch?.isOfficial ? 'grid-cols-3' : 'grid-cols-4 min-w-[300px]'
                      } items-center divide-x divide-slate-200 border-y border-slate-100 py-2.5`}
                    >
                      {/* 1. Rating */}
                      <div className="flex flex-col items-center justify-center px-2 text-center">
                        <div className="inline-flex items-center gap-0.5 text-sm font-bold text-[#0f172a] tabular-nums leading-tight">
                          <span>{ratingCount > 0 ? avgRating.toFixed(1) : '0.0'}</span>
                          <Star
                            className={`h-3.5 w-3.5 shrink-0 ${
                              ratingCount > 0
                                ? 'fill-amber-400 text-amber-500'
                                : 'text-slate-300'
                            }`}
                          />
                        </div>
                        <span className="text-[11px] font-medium text-slate-500 mt-0.5 whitespace-nowrap">
                          {ratingCount > 0
                            ? `${ratingCount} review${ratingCount === 1 ? '' : 's'}`
                            : 'No ratings yet'}
                        </span>
                      </div>

                      {/* 2. Auto Plays (regular apps only) */}
                      {!ch?.isOfficial && (
                        <div className="flex flex-col items-center justify-center px-2 text-center">
                          <span className="text-sm font-bold text-[#0f172a] tabular-nums leading-tight">
                            {formatCompactCount(deepLinkApp.autoPlays || 0)}
                          </span>
                          <span className="text-[11px] font-medium text-slate-500 mt-0.5 whitespace-nowrap">
                            Auto Plays
                          </span>
                        </div>
                      )}

                      {/* 3. Trust / Safety */}
                      <div className="flex flex-col items-center justify-center px-2 text-center">
                        <div
                          className={`inline-flex items-center gap-1 text-sm font-bold leading-tight ${trustTone}`}
                        >
                          {trustWarn ? (
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                          ) : (
                            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                          )}
                          <span className="whitespace-nowrap">{trustLabel}</span>
                        </div>
                        <span className="text-[11px] font-medium text-slate-500 mt-0.5 whitespace-nowrap">
                          {trustSub}
                        </span>
                      </div>

                      {/* 4. Free / Paid */}
                      <div className="flex flex-col items-center justify-center px-2 text-center">
                        <span
                          className={`text-sm font-bold leading-tight ${
                            deepLinkApp.isPaid ? 'text-indigo-700' : 'text-emerald-700'
                          }`}
                        >
                          {deepLinkApp.isPaid ? 'Paid' : 'Free'}
                        </span>
                        <span className="text-[11px] font-medium text-slate-500 mt-0.5 whitespace-nowrap">
                          Pricing
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Full-Width Play Store–Style Primary Auto Play Button */}
                  <button
                    type="button"
                    onClick={() => handleAutoPlay(deepLinkApp)}
                    className="autoplay-btn w-full min-h-[48px] px-6 rounded-full font-bold text-[15px] shadow-sm flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98]"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    {t.autoPlay}
                  </button>

                  {/* Secondary Actions Row */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleSave(deepLinkApp.id)}
                      aria-label={isSaved ? 'Remove from Saved' : 'Save & Star App'}
                      className={`h-[42px] w-[42px] shrink-0 rounded-full flex items-center justify-center border shadow-sm transition-all active:scale-95 cursor-pointer ${
                        isSaved
                          ? 'bg-gradient-to-br from-emerald-500 to-emerald-700 border-emerald-800/50 text-white shadow-[0_4px_12px_-2px_rgba(5,150,105,0.45)]'
                          : 'secondary-btn text-slate-700 hover:text-emerald-700'
                      }`}
                    >
                      <SaveStarIcon saved={isSaved} className="h-[20px] w-[20px]" />
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleShareApp(deepLinkApp)}
                      aria-label="Share App"
                      className="h-[42px] w-[42px] shrink-0 rounded-full secondary-btn flex items-center justify-center cursor-pointer"
                    >
                      <Share2 className="h-4 w-4" />
                    </button>

                    {!ch?.isOfficial && (
                      <button
                        type="button"
                        onClick={() => handleOpenReport(deepLinkApp)}
                        aria-label={t.reportApp}
                        className="h-[42px] w-[42px] shrink-0 rounded-full secondary-btn flex items-center justify-center text-slate-600 hover:text-red-600 cursor-pointer"
                      >
                        <Flag className="h-4 w-4" />
                      </button>
                    )}

                    <a
                      href={deepLinkApp.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-[42px] flex-1 px-4 rounded-full secondary-btn text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap"
                    >
                      <ExternalLink className="h-4 w-4 shrink-0" />
                      Open Site
                    </a>
                  </div>

                  {/* About this app / Description directly below Auto Play */}
                  <div className="pt-2.5 border-t border-slate-100 space-y-1">
                    <h2 className="font-bold text-sm text-[#0f172a]">
                      About this app
                    </h2>
                    <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                      {deepLinkApp.description}
                    </p>
                  </div>

                  {/* Interactive 5-Star Rating & Review System (Login required; creators blocked from own apps) */}
                  <div className="pt-3 border-t border-slate-100 space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h2 className="text-sm font-bold text-[#0f172a]">Rate &amp; Review</h2>
                        <p className="text-[11px] text-slate-500">
                          {ratingCount > 0
                            ? `${avgRating.toFixed(1)} ★ average from ${ratingCount} ${
                                ratingCount === 1 ? 'review' : 'reviews'
                              }`
                            : 'No ratings yet — be the first to review'}
                        </p>
                      </div>
                      {myRating > 0 && (
                        <span className="text-xs font-semibold text-amber-700 tabular-nums">
                          Your rating: {myRating} ★
                        </span>
                      )}
                    </div>

                    {isCreatorOwnApp ? (
                      <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-xs text-slate-600 font-medium">
                        Creators cannot rate or review their own apps.
                      </div>
                    ) : !activeAccount ? (
                      <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 flex items-center justify-between gap-3">
                        <p className="text-xs text-slate-600 font-medium">
                          Sign in to rate this app and post a review.
                        </p>
                        <button
                          type="button"
                          onClick={() => setAuthOpen(true)}
                          className="autoplay-btn h-[38px] px-4 rounded-full text-xs font-semibold shrink-0 cursor-pointer"
                        >
                          {t.signIn}
                        </button>
                      </div>
                    ) : (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (reviewStars < 1) {
                            showToast('Select 1 to 5 stars first.');
                            return;
                          }
                          void handleRateApp(deepLinkApp, reviewStars, reviewComment);
                        }}
                        className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="text-xs font-semibold text-[#0f172a]">
                            {reviewStars > 0 ? `Selected: ${reviewStars} / 5` : 'Tap stars to rate'}
                          </span>
                          <div className="flex items-center gap-0.5" role="group" aria-label="Rate 1 to 5 stars">
                            {[1, 2, 3, 4, 5].map((starVal) => {
                              const activeStar = starVal <= reviewStars;
                              return (
                                <button
                                  key={starVal}
                                  type="button"
                                  onClick={() => setReviewStars(starVal)}
                                  aria-label={`Select ${starVal} star${starVal === 1 ? '' : 's'}`}
                                  className="min-h-[44px] min-w-[40px] flex items-center justify-center rounded-full hover:bg-amber-50 active:scale-90 transition-all cursor-pointer"
                                >
                                  <Star
                                    className={`h-6 w-6 ${
                                      activeStar
                                        ? 'fill-amber-400 text-amber-500'
                                        : 'text-slate-300 hover:text-amber-400'
                                    }`}
                                  />
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <textarea
                          rows={2}
                          maxLength={280}
                          value={reviewComment}
                          onChange={(e) => setReviewComment(e.target.value)}
                          placeholder="Add an optional short review..."
                          className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm text-[#0f172a] resize-none focus:outline-none focus:border-[#0284c7]"
                        />

                        <button
                          type="submit"
                          disabled={submittingReview || reviewStars < 1}
                          className="autoplay-btn w-full h-[42px] px-4 rounded-full text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-50"
                        >
                          {submittingReview
                            ? 'Saving...'
                            : myRating > 0
                              ? 'Update Review'
                              : 'Submit Rating'}
                        </button>
                      </form>
                    )}

                    {/* Viewer Reviews List */}
                    {ratingSummary.writtenReviews.some((r) => Boolean(r.comment)) && (
                      <div className="space-y-2.5 pt-1">
                        <p className="text-xs font-bold text-slate-600">Reviews</p>
                        {ratingSummary.writtenReviews
                          .filter((r) => Boolean(r.comment))
                          .map((rev) => (
                            <div
                              key={rev.userId}
                              className="rounded-xl border border-slate-200 bg-white p-3 space-y-1.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  <AppLogo
                                    name={rev.userName}
                                    logoUrl={rev.userAvatarUrl}
                                    logoGradient={rev.userAvatarGradient || 'from-sky-600 to-indigo-700'}
                                    size="sm"
                                    shape="circle"
                                    className="h-7 w-7 text-xs"
                                  />
                                  <span className="text-xs font-bold text-[#0f172a] truncate">
                                    {rev.userName}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <div className="flex items-center gap-0.5">
                                    {[1, 2, 3, 4, 5].map((s) => (
                                      <Star
                                        key={s}
                                        className={`h-3 w-3 ${
                                          s <= rev.stars
                                            ? 'fill-amber-400 text-amber-500'
                                            : 'text-slate-200'
                                        }`}
                                      />
                                    ))}
                                  </div>
                                  <span className="text-[10px] text-slate-400 tabular-nums ml-1">
                                    {new Date(rev.updatedAt || rev.createdAt).toLocaleDateString()}
                                  </span>
                                </div>
                              </div>
                              <p className="text-xs text-slate-700 leading-relaxed">{rev.comment}</p>
                            </div>
                          ))}
                      </div>
                    )}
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
            onToggleJoin={(ch) => void handleToggleJoin(ch)}
            onOpenChannel={openChannelPage}
            onOpenLccPopup={openLccPopup}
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
            onOpenAppDetail={openAppDetail}
            onZoomLogo={setZoomTarget}
            onCopyText={(txt, msg) => void copyToClipboard(txt, msg)}
          />
        ) : screen.type === 'creator-hub' ? (
          <CreatorHubIntro
            onBack={() => {
              setScreen({ type: 'tabs' });
              setActiveTab('profile');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onStartCreateChannel={() => {
              setScreen({ type: 'create-channel' });
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        ) : screen.type === 'create-channel' ? (
          <CreateChannelFlow
            language={language}
            activeAccount={activeAccount}
            hasDeviceChannel={hasDeviceChannel}
            isOwnerAuthenticated={ownerUnlocked}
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
            isOwnerAuthenticated={ownerUnlocked}
            suppressMonetizedReveal={monetizeHoldChannelId === activeStudioChannel.id}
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
            onOpenLccPopup={openLccPopup}
            onPublishApp={handlePublishApp}
            onUpdateApp={handleUpdateAppDetails}
            onDeleteApp={handleDeleteApp}
            onTogglePublicCounts={handleTogglePublicCounts}
            onUpdateChannelLogo={handleUpdateChannelLogo}
            onUpdateChannelDetails={handleUpdateChannelDetails}
            onActivatePartner={handleActivatePartner}
            onResetMonetizationTest={
              ownerUnlocked && isOfficialCompanyDtcChannel(activeStudioChannel)
                ? handleResetMonetizationTest
                : undefined
            }
            onSubmitAppeal={handleSubmitAppeal}
            onRequestAgeCorrection={(currentDob) => {
              setSupportPrefill({
                category: 'Account',
                subject: 'Age Correction Request',
                message: `Age correction request — current DOB on account: ${currentDob || 'Not set'}`,
              });
              setSupportOpen(true);
            }}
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
            officialLinks={officialLinks}
            isUnlocked={ownerUnlocked}
            onUnlock={() => setOwnerUnlocked(true)}
            onBack={handleBackToStore}
            onCreateOfficialChannel={handleCreateOfficialChannel}
            onCreateOfficialLink={handleCreateOfficialLink}
            onDeleteOfficialLink={handleDeleteOfficialLink}
            onPublishApp={handlePublishApp}
            onOpenOfficialStudio={(channelId) => {
              setOwnerSelectedChannelId(channelId);
              setStudioReturnTarget('owner-studio');
              setStudioInitialTab('dashboard');
              setScreen({ type: 'creator-studio' });
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenChannel={openChannelPage}
            onOpenLccPopup={openLccPopup}
            onApproveApp={handleApproveApp}
            onRejectApp={handleRejectApp}
            onDeleteApp={handleDeleteApp}
            onPinFeaturedApp={handlePinFeaturedApp}
            onUpdateGuideline={handleUpdateGuideline}
            onRemoveChannelJoiner={handleRemoveChannelJoiner}
            onDemonetizeChannel={handleDemonetizeChannel}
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
                            <button
                              type="button"
                              onClick={() => openAppDetail(app)}
                              className="font-bold text-xs text-[#0f172a] hover:text-[#0266b8] hover:underline leading-snug text-left truncate block max-w-full cursor-pointer"
                            >
                              {app.name}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const ch = channels.find((c) => c.id === app.channelId);
                                if (ch) openLccPopup(ch);
                                else openChannelPage(app.channelId);
                              }}
                              className="font-sans text-[11px] text-[#0266b8] font-medium hover:underline truncate block text-left max-w-full cursor-pointer"
                            >
                              LCC: {app.channelHandle}
                            </button>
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

                {/* Compact Heading + Sort Pills shown only when apps exist (moved below sticky category strip) */}
                {approvedApps.length > 0 && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h1 className="text-xl font-bold text-[#0f172a]">{t.allAppsHeading}</h1>
                      <p className="text-xs sm:text-sm text-slate-600 mt-0.5">{t.allAppsSubtitle}</p>
                    </div>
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
                          className={`min-h-[40px] px-4 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer ${
                            storeSort === opt.id ? 'autoplay-btn' : 'secondary-btn'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {renderAppGrid(
                  filteredStoreApps,
                  storeChipFilter === 'all' ? t.noAppsYet : 'No apps in this filter yet',
                  `${t.allAppsHeading} — ${t.allAppsSubtitle}`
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
                  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                    {(['All', ...APP_CATEGORIES.filter((c) => c !== 'Games')] as const).map((cat) => (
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
                hasDeviceChannel={hasDeviceChannel}
                userChannel={userChannel}
                onViewChannel={() => {
                  if (userChannel) openChannelPage(userChannel.id);
                }}
                onOpenCreatorHub={() => {
                  setScreen({ type: 'creator-hub' });
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onOpenAuth={() => setAuthOpen(true)}
                onSignOut={handleSignOut}
                onUpdateAvatar={handleUpdateAvatar}
                onOpenSupport={() => {
                  setSupportPrefill(null);
                  setSupportOpen(true);
                }}
                onAutoPlay={handleAutoPlay}
                onToggleSave={handleToggleSave}
                onShare={(a) => void handleShareApp(a)}
                onReport={handleOpenReport}
                onOpenChannel={openChannelPage}
                onOpenAppDetail={openAppDetail}
                onOpenLccPopup={openLccPopup}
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

      {/* Right-Side Slide-Over Menu Drawer */}
      <SideDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        t={t}
        language={language}
        savedCount={savedApps.length}
        recentCount={recentlyPlayedApps.length}
        isInstalled={isInstalled}
        checkingUpdate={checkingUpdate}
        onOpenLanguageSelector={() => setLangSheetOpen(true)}
        onOpenSaved={() => setLibraryModal('saved')}
        onOpenRecent={() => setLibraryModal('recent')}
        onSubmitApp={handleOpenSubmitApp}
        onShareStore={() => void handleShareStore()}
        onInstallApp={() => void handleInstallClick()}
        onCheckUpdates={() => void handleCheckUpdates()}
        onOpenInfoModal={setTrustModal}
        onOpenSupport={() => {
          setSupportPrefill(null);
          setSupportOpen(true);
        }}
        onCopyText={(txt, lbl) => void copyToClipboard(txt, lbl)}
      />

      {/* Custom Full-Screen Language Selector Sheet */}
      <LanguageSelectorSheet
        open={langSheetOpen}
        title={t.language}
        selectedLanguage={language}
        onSelect={(lang) => setLanguage(lang)}
        onClose={() => setLangSheetOpen(false)}
      />

      {/* Quick Library Modal (Saved / Recently Opened) */}
      <QuickLibraryModal
        mode={libraryModal}
        apps={libraryModal === 'saved' ? savedApps : recentlyPlayedApps}
        channels={channels}
        onClose={() => setLibraryModal(null)}
        onAutoPlay={handleAutoPlay}
        onToggleSave={handleToggleSave}
        onOpenChannel={openChannelPage}
        onOpenLccPopup={openLccPopup}
      />

      {/* Trust & Info Modal (Safety & Guidelines / Privacy & Terms) */}
      <TrustInfoModal section={trustModal} onClose={() => setTrustModal(null)} />

      {/* Instant Search Overlay */}
      <SearchOverlay
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        apps={apps}
        channels={channels}
        onAutoPlay={handleAutoPlay}
        onOpenChannel={openChannelPage}
        onOpenAppDetail={openAppDetail}
        onOpenLccPopup={openLccPopup}
        viewerUserId={currentUserId}
        viewerChannelId={userChannel?.id || null}
        isOwnerUnlocked={ownerUnlocked}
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
        onClose={() => {
          setSupportOpen(false);
          setSupportPrefill(null);
        }}
        activeAccount={activeAccount}
        onSubmitTicket={handleSubmitTicket}
        tickets={tickets}
        prefill={supportPrefill}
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

      {/* YouTube-Style Explore & Official Links Sheet (triggered by Compass icon left of All) */}
      <ExploreLinksSheet
        open={exploreOpen}
        links={officialLinks}
        onClose={() => setExploreOpen(false)}
      />

      {/* Compact Floating LCC Handle Quick-Popup (stays on current screen) */}
      <LccHandlePopup
        target={lccPopupTarget}
        onClose={() => setLccPopupTarget(null)}
        onViewChannel={openChannelPage}
        onCopyText={(txt, msg) => void copyToClipboard(txt, msg)}
      />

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
