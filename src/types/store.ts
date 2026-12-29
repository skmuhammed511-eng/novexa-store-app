export type AppCategory =
  | 'Tools'
  | 'Games'
  | 'Video Player'
  | 'Music & Audio'
  | 'Utility'
  | 'Productivity'
  | 'Education'
  | 'Social'
  | 'Photo & Design'
  | 'Shopping'
  | 'News'
  | 'Entertainment'
  | 'Finance'
  | 'Other';
export type AppStatus = 'pending' | 'approved' | 'rejected';
export type AppVisibility = 'public' | 'unlisted' | 'supporters' | 'private';
export type LanguageCode =
  | 'en'
  | 'bn'
  | 'hi'
  | 'ta'
  | 'te'
  | 'mr'
  | 'gu'
  | 'kn'
  | 'ml'
  | 'es'
  | 'fr';
export const SUPPORTED_LANGUAGES: readonly LanguageCode[] = [
  'en',
  'bn',
  'hi',
  'ta',
  'te',
  'mr',
  'gu',
  'kn',
  'ml',
  'es',
  'fr',
] as const;
export type BottomTab = 'store' | 'apps' | 'games' | 'tips' | 'profile';
export type StoreSortMode = 'newest' | 'most-played';

export type ScreenMode =
  | { type: 'tabs' }
  | { type: 'app-detail'; appId: string }
  | { type: 'channel'; channelId: string }
  | { type: 'creator-hub' }
  | { type: 'create-channel' }
  | { type: 'creator-studio' }
  | { type: 'owner-studio' };

export type GuidelineKey =
  | 'spamFakeEngagement'
  | 'maliciousHarmfulLinks'
  | 'copiedCopyrightedApps'
  | 'safetyPolicyViolations'
  | 'communityConduct';

export type GuidelineState = 'none' | 'warning' | 'flag';

export type AccountGuidelines = Record<GuidelineKey, GuidelineState>;

export const GUIDELINE_LABELS: { key: GuidelineKey; label: string; description: string }[] = [
  {
    key: 'spamFakeEngagement',
    label: 'Spam & Fake Engagement',
    description: 'Artificial plays, automated supports, or misleading app metadata.',
  },
  {
    key: 'maliciousHarmfulLinks',
    label: 'Malicious / Harmful Links',
    description: 'Phishing pages, malware redirects, or deceptive downloads.',
  },
  {
    key: 'copiedCopyrightedApps',
    label: 'Copied / Copyrighted Apps',
    description: 'Cloned web apps or unauthorized trademarked assets.',
  },
  {
    key: 'safetyPolicyViolations',
    label: 'Safety & Policy Violations',
    description: 'Unsafe content or breach of platform safety standards.',
  },
  {
    key: 'communityConduct',
    label: 'Community Conduct',
    description: 'Respectful conduct toward creators, visitors, and reviewers.',
  },
];

export interface StoreApp {
  id: string;
  name: string;
  url: string;
  displayUrl?: string;
  logoUrl: string;
  logoGradient?: string;
  category: AppCategory;
  description: string;
  channelId: string;
  channelName: string;
  channelHandle: string;
  status: AppStatus;
  visibility?: AppVisibility;
  pinned?: boolean;
  isPaid?: boolean;
  ratings?: Record<string, number>;
  views: number;
  autoPlays: number;
  uniqueAutoPlayUsers: string[];
  usageSeconds: number;
  createdAt: string;
  updatedAt: string;
  rejectionReason?: string;
}

export interface ChannelJoiner {
  uid: string;
  displayName: string;
  avatarUrl?: string;
  avatarGradient?: string;
  channelId?: string;
  channelHandle?: string;
  joinedAt: string;
}

export interface Channel {
  id: string;
  ownerUserId: string;
  ownerEmail: string;
  deviceId?: string;
  name: string;
  handle: string; // Mixed-case e.g. @NovexaStudio
  category: string;
  logoUrl: string;
  logoGradient?: string;
  description: string;
  country: string;
  gender: string;
  birthday: string;
  joinDate: string;
  supporters: number;
  supportedBy: string[];
  joiners?: ChannelJoiner[];
  joinedBy?: string[];
  totalViews: number;
  totalAutoPlays: number;
  totalUsageSeconds: number;
  guidelines: AccountGuidelines;
  monetized: boolean;
  estimatedEarnings?: number;
  suspended?: boolean;
  isOfficial?: boolean; // Hides public support count while still allowing support
  showPublicCounts?: boolean; // Default false: hides views/plays counts on public cards
}

export interface StoreNotification {
  id: string;
  userId: string; // 'all' or specific user id
  type: 'approval' | 'badge' | 'status' | 'support' | 'appeal';
  title: string;
  message: string;
  createdAt: string;
  readBy: string[];
}

export interface SupportTicket {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  subject: string;
  message: string;
  category: 'Bug' | 'Policy' | 'Channel' | 'Account' | 'Feedback' | 'Appeal';
  status: 'open' | 'replied' | 'closed';
  reply?: string;
  repliedAt?: string;
  createdAt: string;
}

export interface AppReport {
  id: string;
  appId: string;
  appName: string;
  channelId: string;
  channelHandle: string;
  reporterId: string;
  reporterEmail: string;
  reason: 'Broken Link' | 'Malicious / Phishing' | 'Copied / Copyright' | 'Spam' | 'Other';
  details: string;
  status: 'open' | 'resolved';
  createdAt: string;
}

export interface ChannelAppeal {
  id: string;
  channelId: string;
  channelName: string;
  channelHandle: string;
  ownerEmail: string;
  deviceId: string;
  reason: string;
  message: string;
  status: 'pending' | 'restored' | 'deleted';
  ownerNote?: string;
  createdAt: string;
  resolvedAt?: string;
}

export interface NovexaAccount {
  id: string;
  name: string;
  handle: string;
  email: string;
  authMethod: 'novexa-mail' | 'novexa-key' | 'novexa-account';
  avatarUrl: string;
  avatarGradient: string;
  birthday?: string;
  gender?: string;
  country?: string;
}

export interface NewAppInput {
  name: string;
  url: string;
  logoUrl: string;
  category: AppCategory;
  description: string;
  isPaid?: boolean;
  visibility?: AppVisibility;
  channelId: string;
  channelName: string;
  channelHandle: string;
}

export type OfficialLinkType =
  | 'website'
  | 'youtube'
  | 'facebook'
  | 'instagram'
  | 'telegram'
  | 'whatsapp'
  | 'twitter'
  | 'discord'
  | 'github'
  | 'other';

export const OFFICIAL_LINK_TYPES: {
  id: OfficialLinkType;
  label: string;
  defaultButton: string;
}[] = [
  { id: 'website', label: 'Website', defaultButton: 'Open in Website' },
  { id: 'youtube', label: 'YouTube Channel', defaultButton: 'Open YouTube' },
  { id: 'facebook', label: 'Facebook Page', defaultButton: 'Open Facebook' },
  { id: 'instagram', label: 'Instagram', defaultButton: 'Open Instagram' },
  { id: 'telegram', label: 'Telegram', defaultButton: 'Open Telegram' },
  { id: 'whatsapp', label: 'WhatsApp', defaultButton: 'Open WhatsApp' },
  { id: 'twitter', label: 'X / Twitter', defaultButton: 'Open X' },
  { id: 'discord', label: 'Discord', defaultButton: 'Open Discord' },
  { id: 'github', label: 'GitHub', defaultButton: 'Open GitHub' },
  { id: 'other', label: 'Other Link', defaultButton: 'Open' },
];

export interface OfficialLink {
  id: string;
  title: string;
  url: string;
  type: OfficialLinkType;
  buttonLabel: string;
  description?: string;
  createdAt: string;
}

export const CHANNEL_CATEGORIES = [
  'Personal Creator',
  'Digital Creator',
  'Business Creator',
] as const;

export const APP_CATEGORIES: AppCategory[] = [
  'Tools',
  'Games',
  'Video Player',
  'Music & Audio',
  'Utility',
  'Productivity',
  'Education',
  'Social',
  'Photo & Design',
  'Shopping',
  'News',
  'Entertainment',
  'Finance',
  'Other',
];

export interface CountryCurrencyInfo {
  country: string;
  symbol: string;
  code: string;
}

export const COUNTRY_CURRENCY_OPTIONS: CountryCurrencyInfo[] = [
  { country: 'India', symbol: '₹', code: 'INR' },
  { country: 'Bangladesh', symbol: '৳', code: 'BDT' },
  { country: 'United States', symbol: '$', code: 'USD' },
  { country: 'United Kingdom', symbol: '£', code: 'GBP' },
  { country: 'Pakistan', symbol: 'Rs', code: 'PKR' },
  { country: 'Canada', symbol: 'CA$', code: 'CAD' },
  { country: 'Australia', symbol: 'A$', code: 'AUD' },
  { country: 'Germany', symbol: '€', code: 'EUR' },
  { country: 'France', symbol: '€', code: 'EUR' },
  { country: 'Spain', symbol: '€', code: 'EUR' },
  { country: 'Italy', symbol: '€', code: 'EUR' },
  { country: 'Japan', symbol: '¥', code: 'JPY' },
  { country: 'United Arab Emirates', symbol: 'AED ', code: 'AED' },
  { country: 'Saudi Arabia', symbol: 'SAR ', code: 'SAR' },
  { country: 'Singapore', symbol: 'S$', code: 'SGD' },
  { country: 'Malaysia', symbol: 'RM', code: 'MYR' },
  { country: 'Indonesia', symbol: 'Rp', code: 'IDR' },
  { country: 'Brazil', symbol: 'R$', code: 'BRL' },
  { country: 'Nepal', symbol: 'रू', code: 'NPR' },
  { country: 'Sri Lanka', symbol: 'Rs', code: 'LKR' },
];

const COUNTRY_CURRENCY_MAP: { aliases: string[]; symbol: string; code: string }[] = [
  { aliases: ['india', 'in', 'bharat', 'ভারত', 'भारत'], symbol: '₹', code: 'INR' },
  { aliases: ['bangladesh', 'bd', 'বাংলাদেশ'], symbol: '৳', code: 'BDT' },
  { aliases: ['united states', 'usa', 'us', 'america', 'united states of america'], symbol: '$', code: 'USD' },
  { aliases: ['united kingdom', 'uk', 'gb', 'great britain', 'england'], symbol: '£', code: 'GBP' },
  { aliases: ['pakistan', 'pk', 'پاکستان'], symbol: 'Rs', code: 'PKR' },
  { aliases: ['canada', 'ca'], symbol: 'CA$', code: 'CAD' },
  { aliases: ['australia', 'au'], symbol: 'A$', code: 'AUD' },
  {
    aliases: ['germany', 'de', 'france', 'fr', 'spain', 'es', 'italy', 'it', 'netherlands', 'nl', 'portugal', 'pt', 'belgium', 'be', 'ireland', 'ie', 'austria', 'at', 'europe', 'eu'],
    symbol: '€',
    code: 'EUR',
  },
  { aliases: ['japan', 'jp'], symbol: '¥', code: 'JPY' },
  { aliases: ['united arab emirates', 'uae', 'ae', 'dubai'], symbol: 'AED ', code: 'AED' },
  { aliases: ['saudi arabia', 'ksa', 'sa'], symbol: 'SAR ', code: 'SAR' },
  { aliases: ['singapore', 'sg'], symbol: 'S$', code: 'SGD' },
  { aliases: ['malaysia', 'my'], symbol: 'RM', code: 'MYR' },
  { aliases: ['indonesia', 'id'], symbol: 'Rp', code: 'IDR' },
  { aliases: ['brazil', 'br', 'brasil'], symbol: 'R$', code: 'BRL' },
  { aliases: ['nepal', 'np', 'नेपाल'], symbol: 'रू', code: 'NPR' },
  { aliases: ['sri lanka', 'lk', 'srilanka'], symbol: 'Rs', code: 'LKR' },
  { aliases: ['philippines', 'ph'], symbol: '₱', code: 'PHP' },
  { aliases: ['turkey', 'tr'], symbol: '₺', code: 'TRY' },
  { aliases: ['nigeria', 'ng'], symbol: '₦', code: 'NGN' },
  { aliases: ['south africa', 'za'], symbol: 'R', code: 'ZAR' },
  { aliases: ['south korea', 'korea', 'kr'], symbol: '₩', code: 'KRW' },
  { aliases: ['china', 'cn'], symbol: '¥', code: 'CNY' },
];

export function getCurrencyForCountry(
  country?: string,
  isCompanyDtc = false
): { symbol: string; code: string } {
  const normalized = (country || '').trim().toLowerCase();
  if ((!normalized || normalized === 'global') && isCompanyDtc) {
    return { symbol: '₹', code: 'INR' };
  }
  if (normalized) {
    const matched = COUNTRY_CURRENCY_MAP.find((entry) =>
      entry.aliases.some((alias) => alias === normalized || (alias.length >= 4 && normalized.includes(alias)))
    );
    if (matched) return { symbol: matched.symbol, code: matched.code };
  }
  return { symbol: '$', code: 'USD' };
}

export function getVisibilityLabel(vis?: AppVisibility): 'Public' | 'Unlisted' | 'Private' {
  if (vis === 'private') return 'Private';
  if (vis === 'unlisted' || vis === 'supporters') return 'Unlisted';
  return 'Public';
}

export const DEFAULT_GUIDELINES: AccountGuidelines = {
  spamFakeEngagement: 'none',
  maliciousHarmfulLinks: 'none',
  copiedCopyrightedApps: 'none',
  safetyPolicyViolations: 'none',
  communityConduct: 'none',
};

export function areAllGuidelinesClean(g: AccountGuidelines): boolean {
  return (
    g.spamFakeEngagement === 'none' &&
    g.maliciousHarmfulLinks === 'none' &&
    g.copiedCopyrightedApps === 'none' &&
    g.safetyPolicyViolations === 'none' &&
    g.communityConduct === 'none'
  );
}

export function areAllGuidelinesViolated(g: AccountGuidelines): boolean {
  return (
    g.spamFakeEngagement !== 'none' &&
    g.maliciousHarmfulLinks !== 'none' &&
    g.copiedCopyrightedApps !== 'none' &&
    g.safetyPolicyViolations !== 'none' &&
    g.communityConduct !== 'none'
  );
}

/**
 * Strictly matches ONLY the official company DTC channel (Novexa DTC / Novexar DTC / Novixia DTC).
 * Requires channel.isOfficial === true AND matching company DTC name/handle.
 */
export function isOfficialCompanyDtcChannel(
  channel?: Pick<Channel, 'isOfficial' | 'name' | 'handle'> | null
): boolean {
  if (!channel || !channel.isOfficial) return false;
  const hay = `${channel.name || ''} ${channel.handle || ''}`.toLowerCase();
  return (
    hay.includes('novexar') ||
    hay.includes('novixia') ||
    (hay.includes('novexa') && hay.includes('dtc'))
  );
}

export const RESERVED_BRAND_ERROR =
  "This name or handle contains a reserved brand term ('Novexa') and cannot be used. Please choose another name.";

export const RESERVED_BRAND_PASSWORD_WARNING =
  "Security tip: Avoid using 'Novexa' in your password for better protection.";

const RESERVED_ENGLISH_VARIANTS = [
  'novexa',
  'novexar',
  'novexsa',
  'nobexa',
  'nobexsa',
  'novaxa',
  'novexia',
  'novex',
  'novksa',
  'novx',
  'novexaa',
  'novexxa',
];

const RESERVED_BENGALI_VARIANTS = [
  'নোভেক্সা',
  'নভেক্সা',
  'নভিক্সা',
  'নোবিক্সা',
  'নোবক্সা',
  'নোভেক্স',
  'নোবিক্স',
];

const SEPARATOR_REGEX =
  /[\s\u200B-\u200D\uFEFF\u00A0._\-/\\|,;:!?()[\]{}'"+*~`^#%&=<>\u2010-\u2015]+/g;

function mapLookalikes(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/0/g, 'o')
    .replace(/1/g, 'i')
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/5/g, 's')
    .replace(/@/g, 'a')
    .replace(/\$/g, 's');
}

function editDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[] = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i += 1) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j += 1) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[n];
}

/**
 * Checks if an input contains the reserved "Novexa" brand name or close lookalikes/misspellings
 * in English (with separator stripping + digit/symbol lookalike mapping + edit-distance 1 typo check)
 * or Bengali.
 */
export function checkReservedBrandName(input: string): boolean {
  if (!input) return false;

  // 1. Bengali variant check (ignore spaces, zero-width chars, and common separators)
  const strippedRaw = input.replace(SEPARATOR_REGEX, '');
  if (RESERVED_BENGALI_VARIANTS.some((term) => strippedRaw.includes(term))) {
    return true;
  }

  // 2. English normalization: lowercase + lookalike mapping + strip separators
  const mapped = mapLookalikes(input);
  const collapsed = mapped.replace(SEPARATOR_REGEX, '');
  if (RESERVED_ENGLISH_VARIANTS.some((term) => collapsed.includes(term))) {
    return true;
  }

  // 3. Simple typo check: 5–7 char token starting with 'nov' or 'nob' within edit distance 1 of 'novexa'
  const tokens = mapped.split(SEPARATOR_REGEX).filter(Boolean);
  for (const token of tokens) {
    if (
      token.length >= 5 &&
      token.length <= 7 &&
      (token.startsWith('nov') || token.startsWith('nob')) &&
      /^[a-z]+$/.test(token) &&
      editDistance(token, 'novexa') <= 1
    ) {
      return true;
    }
  }

  return false;
}

export function containsReservedBrandTerm(value: string): boolean {
  return checkReservedBrandName(value);
}

/**
 * Checks whether a published app is visible to the current viewer based on its visibility setting:
 * - 'public' (or undefined): everyone
 * - 'unlisted' (or legacy 'supporters'): channel owner, Owner Studio, or users who support the channel
 * - 'private': strictly channel owner (and Owner Studio)
 */
export function isAppVisibleToViewer(
  app: StoreApp,
  channel: Channel | undefined,
  viewerUserId: string,
  viewerChannelId: string | null | undefined,
  isOwnerUnlocked = false
): boolean {
  if (isOwnerUnlocked) return true;
  if (viewerChannelId && app.channelId === viewerChannelId) return true;
  const vis: AppVisibility = app.visibility || 'public';
  if (vis === 'public') return true;
  if (vis === 'private') return false;
  // 'unlisted' / legacy 'supporters'
  if (!viewerUserId || !channel) return false;
  return Boolean(channel.supportedBy?.includes(viewerUserId));
}
