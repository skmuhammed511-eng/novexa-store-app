import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as fbSignOut,
} from 'firebase/auth';
import {
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  increment,
  onSnapshot,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  APP_PUBLIC_BASE_URL,
  auth,
  COLLECTIONS,
  db,
  OWNER_EMAIL,
  SUPPORT_GMAIL,
} from '../lib/firebase';
import {
  AccountGuidelines,
  AppReport,
  AppReview,
  AppVisibility,
  areAllGuidelinesViolated,
  Channel,
  ChannelAppeal,
  ChannelJoiner,
  checkReservedBrandName,
  DEFAULT_GUIDELINES,
  GuidelineKey,
  GuidelineState,
  RESERVED_BRAND_ERROR,
  LanguageCode,
  NewAppInput,
  NovexaAccount,
  OfficialLink,
  StoreApp,
  StoreNotification,
  SUPPORTED_LANGUAGES,
  SupportTicket,
} from '../types/store';
import { getTodayDateKey } from '../utils/analyticsUtils';

const LOCAL_KEYS = {
  lang: 'novex_store_lang_v4',
  savedAccounts: 'novex_saved_accounts_v4',
  activeAccount: 'novex_active_account_v4',
  savedAppIds: 'novex_saved_app_ids_v4',
  recentAppIds: 'novex_recent_app_ids_v4',
  deviceId: 'novex_device_id_v4',
  deviceChannelId: 'novex_device_channel_id_v4',
} as const;

// Quick guest/system account presets ONLY for visitors without a Novexa account yet (1-tap quick picker)
export const QUICK_SYSTEM_AVATARS: NovexaAccount[] = [
  {
    id: 'GST1001A',
    name: 'Novexa Visitor',
    handle: '@NovexaVisitor',
    email: 'GST1001A@novexa.mail',
    authMethod: 'novexa-account',
    avatarUrl: '',
    avatarGradient: 'from-sky-500 to-indigo-600',
  },
  {
    id: 'GST2002B',
    name: 'Explorer Guest',
    handle: '@ExplorerGuest',
    email: 'GST2002B@novexa.mail',
    authMethod: 'novexa-account',
    avatarUrl: '',
    avatarGradient: 'from-emerald-500 to-teal-600',
  },
];

export function normalizeExternalUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed;
  return `https://${trimmed}`;
}

export function extractHostname(url: string): string {
  try {
    const parsed = new URL(
      url,
      typeof window !== 'undefined' ? window.location.origin : 'https://novexa.app'
    );
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function slugifyAppName(name: string): string {
  const clean = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return clean || 'app';
}

export function getPublicBaseUrl(): string {
  const configured = APP_PUBLIC_BASE_URL.trim().replace(/\/+$/, '');
  if (configured) return configured;
  if (typeof window !== 'undefined' && window.location.origin) {
    return window.location.origin.replace(/\/+$/, '');
  }
  return 'https://novexa.store';
}

export function buildAppShareUrl(app: Pick<StoreApp, 'id' | 'name' | 'channelHandle'>): string {
  const base = getPublicBaseUrl();
  const slug = slugifyAppName(app.name);
  const handle = app.channelHandle.trim().replace(/^@/, '');
  const params = new URLSearchParams({
    app: slug,
    handle,
    id: app.id,
  });
  return `${base}/?${params.toString()}`;
}

export function buildChannelShareUrl(channel: Pick<Channel, 'handle'>): string {
  const base = getPublicBaseUrl();
  const handle = channel.handle.trim().replace(/^@/, '');
  return `${base}/?channel=${encodeURIComponent(handle)}`;
}

export function isValidMixedCaseHandle(handle: string): boolean {
  const clean = handle.trim().replace(/^@/, '');
  if (clean.length < 3 || clean.length > 24) return false;
  if (!/^[A-Za-z0-9_]+$/.test(clean)) return false;
  return /[a-z]/.test(clean) && /[A-Z]/.test(clean);
}

export function suggestMixedCaseHandle(channelName: string): string {
  const words = channelName
    .trim()
    .replace(/[^A-Za-z0-9\s_]/g, '')
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'NovexaCreator';
  const joined = words
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join('')
    .slice(0, 22);
  if (joined.length < 3) return `${joined}Hub`;
  if (!/[a-z]/.test(joined)) return `${joined.slice(0, 1).toUpperCase()}${joined.slice(1).toLowerCase()}Hub`;
  if (!/[A-Z]/.test(joined)) return `${joined.slice(0, 1).toUpperCase()}${joined.slice(1)}`;
  return joined;
}

export function isAtLeast15(birthday: string): boolean {
  if (!birthday) return false;
  const dob = new Date(birthday);
  if (Number.isNaN(dob.getTime())) return false;
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  const m = now.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < dob.getDate())) age -= 1;
  return age >= 15;
}

function safeParse<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeSave<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function pickGradient(seed: string): string {
  const list = [
    'from-sky-600 to-indigo-700',
    'from-emerald-600 to-teal-700',
    'from-indigo-600 to-violet-700',
    'from-amber-500 to-orange-600',
    'from-pink-600 to-rose-700',
    'from-cyan-600 to-blue-700',
  ];
  let sum = 0;
  for (let i = 0; i < seed.length; i += 1) sum += seed.charCodeAt(i);
  return list[sum % list.length];
}

export const novexStoreService = {
  // === Device Lock & Local Preferences ===
  getOrCreateDeviceId(): string {
    if (typeof window === 'undefined') return 'device-ssr';
    const existing = window.localStorage.getItem(LOCAL_KEYS.deviceId);
    if (existing) return existing;
    const created = `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    window.localStorage.setItem(LOCAL_KEYS.deviceId, created);
    return created;
  },

  getDeviceChannelId(): string | null {
    if (typeof window === 'undefined') return null;
    return window.localStorage.getItem(LOCAL_KEYS.deviceChannelId);
  },

  setDeviceChannelId(channelId: string | null): void {
    if (typeof window === 'undefined') return;
    if (channelId) window.localStorage.setItem(LOCAL_KEYS.deviceChannelId, channelId);
    else window.localStorage.removeItem(LOCAL_KEYS.deviceChannelId);
  },

  getLanguage(): LanguageCode {
    if (typeof window === 'undefined') return 'en';
    const stored = window.localStorage.getItem(LOCAL_KEYS.lang);
    return SUPPORTED_LANGUAGES.includes(stored as LanguageCode) ? (stored as LanguageCode) : 'en';
  },
  setLanguage(lang: LanguageCode): void {
    if (typeof window !== 'undefined') window.localStorage.setItem(LOCAL_KEYS.lang, lang);
  },

  getSavedAccounts(): NovexaAccount[] {
    return safeParse<NovexaAccount[]>(LOCAL_KEYS.savedAccounts, []);
  },
  saveAccountToList(account: NovexaAccount): NovexaAccount[] {
    const current = this.getSavedAccounts();
    const filtered = current.filter((a) => a.id !== account.id && a.email !== account.email);
    const next = [account, ...filtered].slice(0, 8);
    safeSave(LOCAL_KEYS.savedAccounts, next);
    return next;
  },

  getActiveAccount(): NovexaAccount | null {
    return safeParse<NovexaAccount | null>(LOCAL_KEYS.activeAccount, null);
  },
  setActiveAccount(account: NovexaAccount | null): void {
    safeSave(LOCAL_KEYS.activeAccount, account);
    if (account) this.saveAccountToList(account);
  },

  getSavedAppIds(): string[] {
    return safeParse<string[]>(LOCAL_KEYS.savedAppIds, []);
  },
  toggleSavedApp(appId: string): string[] {
    const current = this.getSavedAppIds();
    const next = current.includes(appId)
      ? current.filter((id) => id !== appId)
      : [appId, ...current];
    safeSave(LOCAL_KEYS.savedAppIds, next);
    return next;
  },

  getRecentlyPlayedIds(): string[] {
    return safeParse<string[]>(LOCAL_KEYS.recentAppIds, []);
  },
  addRecentlyPlayed(appId: string): string[] {
    const current = this.getRecentlyPlayedIds();
    const next = [appId, ...current.filter((id) => id !== appId)].slice(0, 8);
    safeSave(LOCAL_KEYS.recentAppIds, next);
    return next;
  },

  // === Real Firebase Auth for Owner Studio (Exact email + password ONLY, no reset, no STP) ===
  async signInOwnerWithFirebaseAuth(email: string, password: string): Promise<void> {
    const cleanEmail = email.trim().toLowerCase();
    const allowedEmails = [OWNER_EMAIL.toLowerCase(), SUPPORT_GMAIL.toLowerCase()];
    if (!allowedEmails.includes(cleanEmail)) {
      throw new Error('Incorrect email or password.');
    }
    await signInWithEmailAndPassword(auth, cleanEmail, password);
  },

  // Official novexatbc sign-in inside AuthModal: skips STP Code ONLY when Firebase Auth verifies the password
  async signInOfficialAccountWithFirebaseAuth(identifier: string, password: string): Promise<string> {
    const clean = identifier.trim().toLowerCase();
    const isOwnerMail = clean === OWNER_EMAIL.toLowerCase() || clean === 'novexatbc';
    const isSupportGmail = clean === SUPPORT_GMAIL.toLowerCase();
    if (!isOwnerMail && !isSupportGmail) {
      throw new Error('Incorrect email or password.');
    }
    const targetEmail = isSupportGmail ? SUPPORT_GMAIL.toLowerCase() : OWNER_EMAIL.toLowerCase();
    await signInWithEmailAndPassword(auth, targetEmail, password);
    return targetEmail;
  },

  async signOutOwnerFirebaseAuth(): Promise<void> {
    try {
      await fbSignOut(auth);
    } catch {
      // Ignore signout errors
    }
  },

  subscribeOwnerAuthState(callback: (isVerifiedOwner: boolean) => void): () => void {
    try {
      const allowedEmails = [OWNER_EMAIL.toLowerCase(), SUPPORT_GMAIL.toLowerCase()];
      return onAuthStateChanged(
        auth,
        (user) => {
          const email = user?.email?.toLowerCase() || '';
          callback(Boolean(user && allowedEmails.includes(email)));
        },
        () => callback(false)
      );
    } catch {
      callback(false);
      return () => {};
    }
  },

  // === Real-Time Firestore Subscriptions (ZERO FAKE / SEED DATA) ===
  subscribeAll(callbacks: {
    onApps: (apps: StoreApp[]) => void;
    onChannels: (channels: Channel[]) => void;
    onNotifications: (notifs: StoreNotification[]) => void;
    onTickets: (tickets: SupportTicket[]) => void;
    onReports: (reports: AppReport[]) => void;
    onAppeals: (appeals: ChannelAppeal[]) => void;
    onOfficialLinks?: (links: OfficialLink[]) => void;
    onLoaded: () => void;
    onError: (msg: string) => void;
  }): () => void {
    const unsubs: (() => void)[] = [];
    let appsLoaded = false;

    const markLoaded = () => {
      if (!appsLoaded) {
        appsLoaded = true;
        callbacks.onLoaded();
      }
    };

    try {
      unsubs.push(
        onSnapshot(
          collection(db, COLLECTIONS.apps),
          (snap) => {
            const rows = snap.docs
              .map((d) => ({ ...(d.data() as StoreApp), id: d.id }))
              .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
            callbacks.onApps(rows);
            markLoaded();
          },
          (err) => {
            console.warn('Firestore apps read error:', err.message);
            callbacks.onApps([]);
            callbacks.onError('Could not load apps from Firestore.');
            markLoaded();
          }
        )
      );

      unsubs.push(
        onSnapshot(
          collection(db, COLLECTIONS.channels),
          (snap) => {
            const rows = snap.docs.map((d) => {
              const data = d.data() as Channel;
              const guidelines = { ...DEFAULT_GUIDELINES, ...(data.guidelines || {}) };
              const normalizedChannel: Channel = {
                ...data,
                id: d.id,
                guidelines,
                balanceINR: Number(data.balanceINR ?? data.estimatedEarnings ?? 0),
                pendingINR: Number(data.pendingINR || 0),
                lifetimeEarningsINR: Number(
                  data.lifetimeEarningsINR ?? data.balanceINR ?? data.estimatedEarnings ?? 0
                ),
                payoutHistory: Array.isArray(data.payoutHistory) ? data.payoutHistory : [],
                dobSetAt: data.dobSetAt || data.birthdayUpdatedAt || (data.birthday ? data.joinDate : undefined),
                dobEditCount: Number(data.dobEditCount || 0),
                dobLocked: Boolean(data.dobLocked),
              };
              normalizedChannel.suspended = Boolean(
                data.suspended || areAllGuidelinesViolated(guidelines, normalizedChannel)
              );
              return normalizedChannel;
            });
            callbacks.onChannels(rows);
          },
          (err) => {
            console.warn('Firestore channels read error:', err.message);
            callbacks.onChannels([]);
          }
        )
      );

      unsubs.push(
        onSnapshot(
          collection(db, COLLECTIONS.notifications),
          (snap) => {
            const rows = snap.docs
              .map((d) => ({ ...(d.data() as StoreNotification), id: d.id }))
              .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
            callbacks.onNotifications(rows);
          },
          () => callbacks.onNotifications([])
        )
      );

      unsubs.push(
        onSnapshot(
          collection(db, COLLECTIONS.supportTickets),
          (snap) => {
            const rows = snap.docs
              .map((d) => ({ ...(d.data() as SupportTicket), id: d.id }))
              .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
            callbacks.onTickets(rows);
          },
          () => callbacks.onTickets([])
        )
      );

      unsubs.push(
        onSnapshot(
          collection(db, COLLECTIONS.reports),
          (snap) => {
            const rows = snap.docs
              .map((d) => ({ ...(d.data() as AppReport), id: d.id }))
              .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
            callbacks.onReports(rows);
          },
          () => callbacks.onReports([])
        )
      );

      unsubs.push(
        onSnapshot(
          collection(db, COLLECTIONS.appeals),
          (snap) => {
            const rows = snap.docs
              .map((d) => ({ ...(d.data() as ChannelAppeal), id: d.id }))
              .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
            callbacks.onAppeals(rows);
          },
          () => callbacks.onAppeals([])
        )
      );

      if (callbacks.onOfficialLinks) {
        const emitLinks = callbacks.onOfficialLinks;
        unsubs.push(
          onSnapshot(
            collection(db, COLLECTIONS.officialLinks),
            (snap) => {
              const rows = snap.docs
                .map((d) => ({ ...(d.data() as OfficialLink), id: d.id }))
                .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
              emitLinks(rows);
            },
            () => emitLinks([])
          )
        );
      }
    } catch (err) {
      console.warn('Firestore init error:', err);
      markLoaded();
    }

    return () => {
      unsubs.forEach((u) => u());
    };
  },

  // === Real Firestore Mutations ===
  async submitApp(
    input: NewAppInput,
    options?: { initialStatus?: 'pending' | 'approved'; isOfficialChannel?: boolean }
  ): Promise<StoreApp> {
    if (!options?.isOfficialChannel && checkReservedBrandName(input.name)) {
      throw new Error(RESERVED_BRAND_ERROR);
    }
    const now = new Date().toISOString();
    const url = normalizeExternalUrl(input.url);
    const id = `app-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const initialStatus = options?.initialStatus || 'pending';
    const app: StoreApp = {
      id,
      name: input.name.trim(),
      url,
      displayUrl: extractHostname(url),
      logoUrl: input.logoUrl.trim(),
      logoGradient: pickGradient(input.name),
      category: input.category,
      description: input.description.trim(),
      channelId: input.channelId,
      channelName: input.channelName,
      channelHandle: input.channelHandle,
      status: initialStatus,
      visibility: input.visibility || 'public',
      pinned: false,
      isPaid: Boolean(input.isPaid),
      ratings: {},
      views: 0,
      autoPlays: 0,
      uniqueAutoPlayUsers: [],
      usageSeconds: 0,
      createdAt: now,
      updatedAt: now,
    };
    await setDoc(doc(db, COLLECTIONS.apps, id), app);
    if (initialStatus === 'approved' && (app.visibility || 'public') === 'public') {
      await this.pushNotification({
        userId: 'all',
        type: 'approval',
        title: `${app.name} Published`,
        message: `${app.name} by ${app.channelHandle} is now live in Novexa Store.`,
      });
    }
    return app;
  },

  async updateAppDetails(
    appId: string,
    patch: {
      name: string;
      description: string;
      logoUrl: string;
      category?: StoreApp['category'];
      isPaid?: boolean;
      visibility?: AppVisibility;
    },
    options?: { isOfficialChannel?: boolean }
  ): Promise<void> {
    if (!options?.isOfficialChannel && checkReservedBrandName(patch.name)) {
      throw new Error(RESERVED_BRAND_ERROR);
    }
    // URL / displayUrl are intentionally immutable after publishing and NEVER written here.
    const updateData: Partial<StoreApp> = {
      name: patch.name.trim(),
      description: patch.description.trim(),
      logoUrl: patch.logoUrl.trim(),
      updatedAt: new Date().toISOString(),
    };
    if (patch.category) {
      updateData.category = patch.category;
    }
    if (typeof patch.isPaid === 'boolean') {
      updateData.isPaid = patch.isPaid;
    }
    if (patch.visibility) {
      updateData.visibility = patch.visibility;
    }
    await updateDoc(doc(db, COLLECTIONS.apps, appId), updateData);
  },

  async rateApp(
    app: StoreApp,
    userId: string,
    stars: number,
    options?: {
      comment?: string;
      userName?: string;
      userAvatarUrl?: string;
      userAvatarGradient?: string;
    }
  ): Promise<Record<string, number>> {
    const safeUserId = (userId || '').trim();
    if (!safeUserId) throw new Error('User identifier required to rate.');
    const clampedStars = Math.max(1, Math.min(5, Math.round(stars)));
    const prevStar = Number(app.ratings?.[safeUserId] || 0);
    const isNew = prevStar <= 0;
    const deltaSum = clampedStars - (prevStar > 0 ? prevStar : 0);
    const nowIso = new Date().toISOString();
    const todayKey = getTodayDateKey();

    const existingReview = app.reviews?.[safeUserId];
    const cleanComment = (options?.comment || '').trim().slice(0, 280);
    const reviewRecord: AppReview = {
      userId: safeUserId,
      userName: (options?.userName || existingReview?.userName || 'Novexa User').trim(),
      userAvatarUrl: options?.userAvatarUrl ?? existingReview?.userAvatarUrl ?? '',
      userAvatarGradient:
        options?.userAvatarGradient ?? existingReview?.userAvatarGradient ?? 'from-sky-600 to-indigo-700',
      stars: clampedStars,
      comment: cleanComment,
      createdAt: existingReview?.createdAt || nowIso,
      updatedAt: nowIso,
    };

    const nextRatings: Record<string, number> = {
      ...(app.ratings || {}),
      [safeUserId]: clampedStars,
    };

    await updateDoc(doc(db, COLLECTIONS.apps, app.id), {
      ratings: nextRatings,
      [`reviews.${safeUserId}`]: reviewRecord,
      ...(isNew ? { [`dailyStats.${todayKey}.ratingsCount`]: increment(1) } : {}),
      ...(deltaSum !== 0 ? { [`dailyStats.${todayKey}.ratingsSum`]: increment(deltaSum) } : {}),
    });
    if (app.channelId && (isNew || deltaSum !== 0)) {
      await updateDoc(doc(db, COLLECTIONS.channels, app.channelId), {
        ...(isNew ? { [`dailyStats.${todayKey}.ratingsCount`]: increment(1) } : {}),
        ...(deltaSum !== 0 ? { [`dailyStats.${todayKey}.ratingsSum`]: increment(deltaSum) } : {}),
      });
    }
    return nextRatings;
  },

  async updateAppStatus(
    app: StoreApp,
    status: 'approved' | 'rejected' | 'pending',
    reason?: string
  ): Promise<void> {
    const patch: Partial<StoreApp> = {
      status,
      updatedAt: new Date().toISOString(),
      rejectionReason: status === 'rejected' ? reason || 'Did not meet review guidelines.' : '',
      ...(status !== 'approved' ? { pinned: false } : {}),
    };
    await updateDoc(doc(db, COLLECTIONS.apps, app.id), patch);
    if (status === 'approved' || status === 'rejected') {
      await this.pushNotification({
        userId: 'all',
        type: 'approval',
        title: status === 'approved' ? `${app.name} Approved` : `${app.name} Rejected`,
        message:
          status === 'approved'
            ? `${app.name} by ${app.channelHandle} is now live in Novexa Store.`
            : `${app.name} was rejected: ${patch.rejectionReason}`,
      });
    }
  },

  async pinFeaturedApp(targetApp: StoreApp, allApps: StoreApp[]): Promise<boolean> {
    const nextPinned = !targetApp.pinned;
    const batch = writeBatch(db);
    allApps.forEach((a) => {
      if (a.pinned && a.id !== targetApp.id) {
        batch.update(doc(db, COLLECTIONS.apps, a.id), { pinned: false });
      }
    });
    batch.update(doc(db, COLLECTIONS.apps, targetApp.id), {
      pinned: nextPinned,
      updatedAt: new Date().toISOString(),
    });
    await batch.commit();
    return nextPinned;
  },

  async deleteApp(appId: string): Promise<void> {
    await deleteDoc(doc(db, COLLECTIONS.apps, appId));
  },

  async incrementAutoPlay(app: StoreApp, userId: string): Promise<void> {
    const isUnique = Boolean(userId) && !app.uniqueAutoPlayUsers?.includes(userId);
    const todayKey = getTodayDateKey();
    await updateDoc(doc(db, COLLECTIONS.apps, app.id), {
      autoPlays: increment(1),
      views: increment(1),
      [`dailyStats.${todayKey}.autoPlays`]: increment(1),
      ...(isUnique ? { uniqueAutoPlayUsers: arrayUnion(userId) } : {}),
    });
    if (app.channelId) {
      await updateDoc(doc(db, COLLECTIONS.channels, app.channelId), {
        totalAutoPlays: increment(1),
        totalViews: increment(1),
        [`dailyStats.${todayKey}.autoPlays`]: increment(1),
      });
    }
  },

  async addUsageSeconds(app: StoreApp, seconds: number): Promise<void> {
    const safeSec = Math.max(0, Math.round(seconds));
    if (safeSec <= 0) return;
    const todayKey = getTodayDateKey();
    await updateDoc(doc(db, COLLECTIONS.apps, app.id), {
      usageSeconds: increment(safeSec),
      [`dailyStats.${todayKey}.usageSeconds`]: increment(safeSec),
    });
    if (app.channelId) {
      await updateDoc(doc(db, COLLECTIONS.channels, app.channelId), {
        totalUsageSeconds: increment(safeSec),
        [`dailyStats.${todayKey}.usageSeconds`]: increment(safeSec),
      });
    }
  },

  async createChannel(
    channel: Channel,
    setDeviceFlag = true,
    options?: { isOwnerAuthenticated?: boolean }
  ): Promise<Channel> {
    const isExempt = Boolean(channel.isOfficial || options?.isOwnerAuthenticated);
    if (
      !isExempt &&
      (checkReservedBrandName(channel.name) || checkReservedBrandName(channel.handle))
    ) {
      throw new Error(RESERVED_BRAND_ERROR);
    }
    await setDoc(doc(db, COLLECTIONS.channels, channel.id), channel);
    if (setDeviceFlag) {
      this.setDeviceChannelId(channel.id);
    }
    await this.pushNotification({
      userId: 'all',
      type: 'badge',
      title: `New Channel: ${channel.name}`,
      message: `${channel.handle} joined Novexa Store.`,
    });
    return channel;
  },

  async updateChannelLogo(channelId: string, logoUrl: string): Promise<void> {
    await updateDoc(doc(db, COLLECTIONS.channels, channelId), {
      logoUrl,
    });
  },

  async updateChannelDetails(
    channelId: string,
    patch: {
      name?: string;
      description?: string;
      logoUrl?: string;
      country?: string;
      birthday?: string;
      birthdayUpdatedAt?: string;
      dobSetAt?: string;
      dobEditCount?: number;
      dobLocked?: boolean;
      guidelines?: AccountGuidelines;
    },
    options?: { isExempt?: boolean }
  ): Promise<void> {
    if (!options?.isExempt && patch.name && checkReservedBrandName(patch.name)) {
      throw new Error(RESERVED_BRAND_ERROR);
    }
    await updateDoc(doc(db, COLLECTIONS.channels, channelId), patch);
  },

  async updateChannelShowPublicCounts(channelId: string, show: boolean): Promise<void> {
    await updateDoc(doc(db, COLLECTIONS.channels, channelId), {
      showPublicCounts: show,
    });
  },

  async activateChannelPartnerMonetization(channelId: string): Promise<void> {
    await updateDoc(doc(db, COLLECTIONS.channels, channelId), {
      monetized: true,
    });
    await this.pushNotification({
      userId: 'all',
      type: 'status',
      title: 'Partner Program Unlocked',
      message: 'A creator studio has joined the Novexa Partner Program.',
    });
  },

  async demonetizeChannel(channelId: string): Promise<void> {
    await updateDoc(doc(db, COLLECTIONS.channels, channelId), {
      monetized: false,
    });
    await this.pushNotification({
      userId: 'all',
      type: 'status',
      title: 'Channel Demonetized',
      message: 'Monetization was removed following guideline violation review.',
    });
  },

  async resetChannelMonetizationTest(channelId: string): Promise<void> {
    await updateDoc(doc(db, COLLECTIONS.channels, channelId), {
      monetized: false,
    });
  },

  async toggleChannelJoin(channel: Channel, joiner: ChannelJoiner): Promise<boolean> {
    const existingJoiners = Array.isArray(channel.joiners) ? channel.joiners : [];
    const alreadyJoined =
      channel.joinedBy?.includes(joiner.uid) ||
      existingJoiners.some((j) => j.uid === joiner.uid);
    const nextJoined = !alreadyJoined;
    const todayKey = getTodayDateKey();

    const updatedJoiners = nextJoined
      ? [joiner, ...existingJoiners.filter((j) => j.uid !== joiner.uid)]
      : existingJoiners.filter((j) => j.uid !== joiner.uid);
    const updatedJoinedBy = nextJoined
      ? Array.from(new Set([...(channel.joinedBy || []), joiner.uid]))
      : (channel.joinedBy || []).filter((id) => id !== joiner.uid);

    await updateDoc(doc(db, COLLECTIONS.channels, channel.id), {
      joiners: updatedJoiners,
      joinedBy: updatedJoinedBy,
      [`dailyStats.${todayKey}.joins`]: increment(nextJoined ? 1 : -1),
    });
    return nextJoined;
  },

  async removeChannelJoiner(channel: Channel, joinerUid: string): Promise<void> {
    const existingJoiners = Array.isArray(channel.joiners) ? channel.joiners : [];
    const updatedJoiners = existingJoiners.filter((j) => j.uid !== joinerUid);
    const updatedJoinedBy = (channel.joinedBy || []).filter((id) => id !== joinerUid);
    await updateDoc(doc(db, COLLECTIONS.channels, channel.id), {
      joiners: updatedJoiners,
      joinedBy: updatedJoinedBy,
    });
  },

  async toggleChannelSupport(channel: Channel, userId: string): Promise<boolean> {
    const alreadySupported = channel.supportedBy?.includes(userId);
    const nextSupported = !alreadySupported;
    const todayKey = getTodayDateKey();
    await updateDoc(doc(db, COLLECTIONS.channels, channel.id), {
      supporters: increment(nextSupported ? 1 : -1),
      supportedBy: nextSupported ? arrayUnion(userId) : arrayRemove(userId),
      [`dailyStats.${todayKey}.supports`]: increment(nextSupported ? 1 : -1),
    });
    return nextSupported;
  },

  async updateChannelGuideline(
    channel: Channel,
    key: GuidelineKey,
    value: GuidelineState
  ): Promise<void> {
    if (channel.isOfficial) return;
    const nextGuidelines: AccountGuidelines = {
      ...DEFAULT_GUIDELINES,
      ...channel.guidelines,
      [key]: value,
    };
    const allViolated = areAllGuidelinesViolated(nextGuidelines, {
      ...channel,
      guidelines: nextGuidelines,
    });
    // IMPORTANT: Never auto-demonetize an already-monetized channel silently.
    // Only the Owner manually decides to click the conditional Demonetize button.
    await updateDoc(doc(db, COLLECTIONS.channels, channel.id), {
      guidelines: nextGuidelines,
      suspended: allViolated,
    });
    await this.pushNotification({
      userId: 'all',
      type: 'status',
      title: allViolated ? `Channel Auto-Suspended: ${channel.handle}` : 'Channel Guideline Updated',
      message: allViolated
        ? `${channel.name} (${channel.handle}) was suspended because all 6 guidelines received active warnings/flags. Submit an appeal to hello@novexamarket.team.`
        : `${channel.name} (${channel.handle}) guideline updated to ${value.toUpperCase()}.`,
    });
  },

  async pushNotification(
    input: Omit<StoreNotification, 'id' | 'createdAt' | 'readBy'>
  ): Promise<void> {
    const notif: StoreNotification = {
      id: `notif-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      ...input,
      createdAt: new Date().toISOString(),
      readBy: [],
    };
    await setDoc(doc(db, COLLECTIONS.notifications, notif.id), notif);
  },

  async markAllNotificationsRead(notifs: StoreNotification[], userId: string): Promise<void> {
    await Promise.all(
      notifs
        .filter((n) => !n.readBy?.includes(userId))
        .map((n) =>
          updateDoc(doc(db, COLLECTIONS.notifications, n.id), {
            readBy: arrayUnion(userId),
          })
        )
    );
  },

  async submitSupportTicket(
    input: Omit<SupportTicket, 'id' | 'status' | 'createdAt'>
  ): Promise<SupportTicket> {
    const ticket: SupportTicket = {
      id: `ticket-${Date.now().toString(36)}`,
      ...input,
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    await setDoc(doc(db, COLLECTIONS.supportTickets, ticket.id), ticket);
    return ticket;
  },

  async replySupportTicket(ticket: SupportTicket, replyText: string): Promise<void> {
    const patch: Partial<SupportTicket> = {
      reply: replyText.trim(),
      status: 'replied',
      repliedAt: new Date().toISOString(),
    };
    await updateDoc(doc(db, COLLECTIONS.supportTickets, ticket.id), patch);
    await this.pushNotification({
      userId: 'all',
      type: 'support',
      title: `Support Reply: ${ticket.subject}`,
      message: replyText.trim(),
    });
  },

  async submitAppReport(
    input: Omit<AppReport, 'id' | 'status' | 'createdAt'>
  ): Promise<AppReport> {
    const report: AppReport = {
      id: `rep-${Date.now().toString(36)}`,
      ...input,
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    await setDoc(doc(db, COLLECTIONS.reports, report.id), report);
    return report;
  },

  async resolveAppReport(reportId: string): Promise<void> {
    await updateDoc(doc(db, COLLECTIONS.reports, reportId), {
      status: 'resolved',
    });
  },

  async submitAppeal(
    input: Omit<ChannelAppeal, 'id' | 'status' | 'createdAt'>
  ): Promise<ChannelAppeal> {
    const appeal: ChannelAppeal = {
      id: `apl-${Date.now().toString(36)}`,
      ...input,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    await setDoc(doc(db, COLLECTIONS.appeals, appeal.id), appeal);
    await this.pushNotification({
      userId: 'all',
      type: 'appeal',
      title: `Appeal Received: ${input.channelHandle}`,
      message: `Suspension appeal submitted to hello@novexamarket.team for ${input.channelName}.`,
    });
    return appeal;
  },

  async restoreSuspendedChannel(
    channelId: string,
    appealId?: string,
    ownerNote?: string
  ): Promise<void> {
    await updateDoc(doc(db, COLLECTIONS.channels, channelId), {
      suspended: false,
      guidelines: { ...DEFAULT_GUIDELINES },
    });
    if (appealId) {
      await updateDoc(doc(db, COLLECTIONS.appeals, appealId), {
        status: 'restored',
        ownerNote: ownerNote || 'Channel restored by Novexa Store Owner.',
        resolvedAt: new Date().toISOString(),
      });
    }
    await this.pushNotification({
      userId: 'all',
      type: 'appeal',
      title: 'Channel Restored',
      message: 'A suspended channel appeal was approved and restored.',
    });
  },

  async permanentlyDeleteChannel(
    channelId: string,
    allApps: StoreApp[],
    appealId?: string,
    ownerNote?: string
  ): Promise<void> {
    const batch = writeBatch(db);
    allApps
      .filter((a) => a.channelId === channelId)
      .forEach((a) => batch.delete(doc(db, COLLECTIONS.apps, a.id)));
    batch.delete(doc(db, COLLECTIONS.channels, channelId));
    if (appealId) {
      batch.update(doc(db, COLLECTIONS.appeals, appealId), {
        status: 'deleted',
        ownerNote: ownerNote || 'Channel permanently removed after policy review.',
        resolvedAt: new Date().toISOString(),
      });
    }
    await batch.commit();
  },

  async createOfficialLink(input: Omit<OfficialLink, 'id' | 'createdAt'>): Promise<OfficialLink> {
    const id = `lnk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const link: OfficialLink = {
      id,
      title: input.title.trim(),
      url: normalizeExternalUrl(input.url),
      type: input.type,
      buttonLabel: input.buttonLabel.trim() || 'Open',
      description: input.description?.trim() || '',
      createdAt: new Date().toISOString(),
    };
    await setDoc(doc(db, COLLECTIONS.officialLinks, id), link);
    return link;
  },

  async deleteOfficialLink(linkId: string): Promise<void> {
    await deleteDoc(doc(db, COLLECTIONS.officialLinks, linkId));
  },
};
