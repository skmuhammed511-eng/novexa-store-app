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
  | 'communityConduct'
  | 'ageEligibility';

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
  {
    key: 'ageEligibility',
    label: 'Minimum Age Requirement (15+)',
    description: 'Creator must be at least 15 years old with an accurate date of birth.',
  },
];

export interface AppReview {
  userId: string;
  userName: string;
  userAvatarUrl?: string;
  userAvatarGradient?: string;
  stars: number;
  comment?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DailyMetricEntry {
  autoPlays?: number;
  usageSeconds?: number;
  supports?: number;
  joins?: number;
  ratingsCount?: number;
  ratingsSum?: number;
}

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
  reviews?: Record<string, AppReview>;
  dailyStats?: Record<string, DailyMetricEntry>;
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

export interface PayoutRecord {
  id: string;
  amountINR: number;
  date: string;
  status: string;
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
  birthdayUpdatedAt?: string;
  dobSetAt?: string;
  dobEditCount?: number;
  dobLocked?: boolean;
  joinDate: string;
  supporters: number;
  supportedBy: string[];
  joiners?: ChannelJoiner[];
  joinedBy?: string[];
  totalViews: number;
  totalAutoPlays: number;
  totalUsageSeconds: number;
  dailyStats?: Record<string, DailyMetricEntry>;
  guidelines: AccountGuidelines;
  monetized: boolean;
  balanceINR?: number;
  pendingINR?: number;
  lifetimeEarningsINR?: number;
  payoutHistory?: PayoutRecord[];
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
  dobSetAt?: string;
  dobEditCount?: number;
  dobLocked?: boolean;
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
  | 'app'
  | 'channel'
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
  { id: 'app', label: 'App / Store Link', defaultButton: 'Open App' },
  { id: 'channel', label: 'Official Channel', defaultButton: 'Open Channel' },
  { id: 'website', label: 'Website', defaultButton: 'Open Website' },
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
  logoUrl?: string;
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
  // India & neighboring countries FIRST
  { country: 'India', symbol: '₹', code: 'INR' },
  { country: 'Bangladesh', symbol: '৳', code: 'BDT' },
  { country: 'Pakistan', symbol: 'Rs', code: 'PKR' },
  { country: 'Nepal', symbol: 'रू', code: 'NPR' },
  { country: 'Sri Lanka', symbol: 'Rs', code: 'LKR' },
  { country: 'Bhutan', symbol: 'Nu', code: 'BTN' },
  { country: 'Maldives', symbol: 'Rf', code: 'MVR' },
  { country: 'Myanmar', symbol: 'K', code: 'MMK' },
  { country: 'Afghanistan', symbol: '؋', code: 'AFN' },
  { country: 'China', symbol: '¥', code: 'CNY' },
  // Rest of the world
  { country: 'Albania', symbol: 'L', code: 'ALL' },
  { country: 'Algeria', symbol: 'DA ', code: 'DZD' },
  { country: 'Argentina', symbol: 'AR$', code: 'ARS' },
  { country: 'Armenia', symbol: '֏', code: 'AMD' },
  { country: 'Australia', symbol: 'A$', code: 'AUD' },
  { country: 'Austria', symbol: '€', code: 'EUR' },
  { country: 'Azerbaijan', symbol: '₼', code: 'AZN' },
  { country: 'Bahrain', symbol: 'BD ', code: 'BHD' },
  { country: 'Belgium', symbol: '€', code: 'EUR' },
  { country: 'Bolivia', symbol: 'Bs', code: 'BOB' },
  { country: 'Brazil', symbol: 'R$', code: 'BRL' },
  { country: 'Brunei', symbol: 'B$', code: 'BND' },
  { country: 'Bulgaria', symbol: 'лв', code: 'BGN' },
  { country: 'Cambodia', symbol: '៛', code: 'KHR' },
  { country: 'Cameroon', symbol: 'FCFA ', code: 'XAF' },
  { country: 'Canada', symbol: 'CA$', code: 'CAD' },
  { country: 'Chile', symbol: 'CL$', code: 'CLP' },
  { country: 'Colombia', symbol: 'CO$', code: 'COP' },
  { country: 'Costa Rica', symbol: '₡', code: 'CRC' },
  { country: 'Croatia', symbol: '€', code: 'EUR' },
  { country: 'Cyprus', symbol: '€', code: 'EUR' },
  { country: 'Czechia', symbol: 'Kč', code: 'CZK' },
  { country: 'Denmark', symbol: 'kr', code: 'DKK' },
  { country: 'Dominican Republic', symbol: 'RD$', code: 'DOP' },
  { country: 'Ecuador', symbol: '$', code: 'USD' },
  { country: 'Egypt', symbol: 'E£', code: 'EGP' },
  { country: 'Estonia', symbol: '€', code: 'EUR' },
  { country: 'Ethiopia', symbol: 'Br ', code: 'ETB' },
  { country: 'Finland', symbol: '€', code: 'EUR' },
  { country: 'France', symbol: '€', code: 'EUR' },
  { country: 'Georgia', symbol: '₾', code: 'GEL' },
  { country: 'Germany', symbol: '€', code: 'EUR' },
  { country: 'Ghana', symbol: '₵', code: 'GHS' },
  { country: 'Greece', symbol: '€', code: 'EUR' },
  { country: 'Hong Kong', symbol: 'HK$', code: 'HKD' },
  { country: 'Hungary', symbol: 'Ft', code: 'HUF' },
  { country: 'Iceland', symbol: 'kr', code: 'ISK' },
  { country: 'Indonesia', symbol: 'Rp', code: 'IDR' },
  { country: 'Iran', symbol: '﷼', code: 'IRR' },
  { country: 'Iraq', symbol: 'IQD ', code: 'IQD' },
  { country: 'Ireland', symbol: '€', code: 'EUR' },
  { country: 'Israel', symbol: '₪', code: 'ILS' },
  { country: 'Italy', symbol: '€', code: 'EUR' },
  { country: 'Jamaica', symbol: 'J$', code: 'JMD' },
  { country: 'Japan', symbol: '¥', code: 'JPY' },
  { country: 'Jordan', symbol: 'JD ', code: 'JOD' },
  { country: 'Kazakhstan', symbol: '₸', code: 'KZT' },
  { country: 'Kenya', symbol: 'KSh ', code: 'KES' },
  { country: 'Kuwait', symbol: 'KD ', code: 'KWD' },
  { country: 'Kyrgyzstan', symbol: 'с', code: 'KGS' },
  { country: 'Laos', symbol: '₭', code: 'LAK' },
  { country: 'Latvia', symbol: '€', code: 'EUR' },
  { country: 'Lebanon', symbol: 'L£', code: 'LBP' },
  { country: 'Lithuania', symbol: '€', code: 'EUR' },
  { country: 'Luxembourg', symbol: '€', code: 'EUR' },
  { country: 'Malaysia', symbol: 'RM', code: 'MYR' },
  { country: 'Malta', symbol: '€', code: 'EUR' },
  { country: 'Mexico', symbol: 'MX$', code: 'MXN' },
  { country: 'Mongolia', symbol: '₮', code: 'MNT' },
  { country: 'Morocco', symbol: 'MAD ', code: 'MAD' },
  { country: 'Netherlands', symbol: '€', code: 'EUR' },
  { country: 'New Zealand', symbol: 'NZ$', code: 'NZD' },
  { country: 'Nigeria', symbol: '₦', code: 'NGN' },
  { country: 'Norway', symbol: 'kr', code: 'NOK' },
  { country: 'Oman', symbol: 'OMR ', code: 'OMR' },
  { country: 'Panama', symbol: 'B/.', code: 'PAB' },
  { country: 'Paraguay', symbol: '₲', code: 'PYG' },
  { country: 'Peru', symbol: 'S/', code: 'PEN' },
  { country: 'Philippines', symbol: '₱', code: 'PHP' },
  { country: 'Poland', symbol: 'zł', code: 'PLN' },
  { country: 'Portugal', symbol: '€', code: 'EUR' },
  { country: 'Qatar', symbol: 'QR ', code: 'QAR' },
  { country: 'Romania', symbol: 'lei', code: 'RON' },
  { country: 'Russia', symbol: '₽', code: 'RUB' },
  { country: 'Saudi Arabia', symbol: 'SAR ', code: 'SAR' },
  { country: 'Senegal', symbol: 'CFA ', code: 'XOF' },
  { country: 'Serbia', symbol: 'din', code: 'RSD' },
  { country: 'Singapore', symbol: 'S$', code: 'SGD' },
  { country: 'Slovakia', symbol: '€', code: 'EUR' },
  { country: 'Slovenia', symbol: '€', code: 'EUR' },
  { country: 'South Africa', symbol: 'R', code: 'ZAR' },
  { country: 'South Korea', symbol: '₩', code: 'KRW' },
  { country: 'Spain', symbol: '€', code: 'EUR' },
  { country: 'Sweden', symbol: 'kr', code: 'SEK' },
  { country: 'Switzerland', symbol: 'CHF ', code: 'CHF' },
  { country: 'Taiwan', symbol: 'NT$', code: 'TWD' },
  { country: 'Tajikistan', symbol: 'SM', code: 'TJS' },
  { country: 'Tanzania', symbol: 'TSh ', code: 'TZS' },
  { country: 'Thailand', symbol: '฿', code: 'THB' },
  { country: 'Tunisia', symbol: 'DT ', code: 'TND' },
  { country: 'Turkey', symbol: '₺', code: 'TRY' },
  { country: 'Uganda', symbol: 'USh ', code: 'UGX' },
  { country: 'Ukraine', symbol: '₴', code: 'UAH' },
  { country: 'United Arab Emirates', symbol: 'AED ', code: 'AED' },
  { country: 'United Kingdom', symbol: '£', code: 'GBP' },
  { country: 'United States', symbol: '$', code: 'USD' },
  { country: 'Uruguay', symbol: '$U', code: 'UYU' },
  { country: 'Uzbekistan', symbol: 'soʻm', code: 'UZS' },
  { country: 'Venezuela', symbol: 'Bs', code: 'VES' },
  { country: 'Vietnam', symbol: '₫', code: 'VND' },
  { country: 'Yemen', symbol: '﷼', code: 'YER' },
  { country: 'Zimbabwe', symbol: 'US$', code: 'USD' },
];

export const WORLD_COUNTRIES = COUNTRY_CURRENCY_OPTIONS;

const COUNTRY_CURRENCY_MAP: { aliases: string[]; symbol: string; code: string }[] = [
  { aliases: ['india', 'in', 'bharat', 'ভারত', 'भारत'], symbol: '₹', code: 'INR' },
  { aliases: ['bangladesh', 'bd', 'বাংলাদেশ'], symbol: '৳', code: 'BDT' },
  { aliases: ['united states', 'usa', 'us', 'america', 'united states of america'], symbol: '$', code: 'USD' },
  { aliases: ['united kingdom', 'uk', 'gb', 'great britain', 'england'], symbol: '£', code: 'GBP' },
  { aliases: ['pakistan', 'pk', 'پاکستان'], symbol: 'Rs', code: 'PKR' },
  { aliases: ['canada', 'ca'], symbol: 'CA$', code: 'CAD' },
  { aliases: ['australia', 'au'], symbol: 'A$', code: 'AUD' },
  {
    aliases: ['germany', 'de', 'france', 'fr', 'spain', 'es', 'italy', 'it', 'netherlands', 'nl', 'portugal', 'pt', 'belgium', 'be', 'ireland', 'ie', 'austria', 'at', 'europe', 'eu', 'finland', 'greece', 'slovakia', 'slovenia', 'estonia', 'latvia', 'lithuania', 'croatia', 'cyprus', 'luxembourg', 'malta'],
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
    const exactWorld = COUNTRY_CURRENCY_OPTIONS.find(
      (entry) => entry.country.toLowerCase() === normalized
    );
    if (exactWorld) return { symbol: exactWorld.symbol, code: exactWorld.code };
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

/** Returns true if birthday (YYYY-MM-DD) is at least 15 full years ago today. */
export function isAtLeast15(birthday: string): boolean {
  if (!birthday) return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthday.trim());
  const dob = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : new Date(birthday);
  if (Number.isNaN(dob.getTime())) return false;
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  const monthDiff = now.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < dob.getDate())) {
    age -= 1;
  }
  return age >= 15;
}

export const DEFAULT_GUIDELINES: AccountGuidelines = {
  spamFakeEngagement: 'none',
  maliciousHarmfulLinks: 'none',
  copiedCopyrightedApps: 'none',
  safetyPolicyViolations: 'none',
  communityConduct: 'none',
  ageEligibility: 'none',
};

/** Returns true if channel is underage (<15) or Guideline #6 is manually flagged/warned. */
export function getEffectiveChannelAgeViolation(
  channel?: Pick<Channel, 'isOfficial' | 'name' | 'handle' | 'birthday' | 'guidelines'> | null
): boolean {
  if (!channel || channel.isOfficial || isOfficialCompanyDtcChannel(channel)) return false;
  if (channel.birthday && !isAtLeast15(channel.birthday)) return true;
  return (channel.guidelines?.ageEligibility || 'none') !== 'none';
}

export function getEffectiveGuidelineState(
  channel: Pick<Channel, 'isOfficial' | 'name' | 'handle' | 'birthday' | 'guidelines'>,
  key: GuidelineKey
): GuidelineState {
  if (channel.isOfficial || isOfficialCompanyDtcChannel(channel)) return 'none';
  if (key === 'ageEligibility' && channel.birthday && !isAtLeast15(channel.birthday)) {
    return 'flag';
  }
  return channel.guidelines?.[key] || 'none';
}

export function areAllGuidelinesClean(
  g: AccountGuidelines,
  channel?: Pick<Channel, 'isOfficial' | 'name' | 'handle' | 'birthday' | 'guidelines'> | null
): boolean {
  if (channel && getEffectiveChannelAgeViolation(channel)) return false;
  return (
    (g.spamFakeEngagement || 'none') === 'none' &&
    (g.maliciousHarmfulLinks || 'none') === 'none' &&
    (g.copiedCopyrightedApps || 'none') === 'none' &&
    (g.safetyPolicyViolations || 'none') === 'none' &&
    (g.communityConduct || 'none') === 'none' &&
    (g.ageEligibility || 'none') === 'none'
  );
}

export function areAllGuidelinesViolated(
  g: AccountGuidelines,
  channel?: Pick<Channel, 'isOfficial' | 'name' | 'handle' | 'birthday' | 'guidelines'> | null
): boolean {
  const ageViolated = channel
    ? getEffectiveChannelAgeViolation(channel)
    : (g.ageEligibility || 'none') !== 'none';
  return (
    (g.spamFakeEngagement || 'none') !== 'none' &&
    (g.maliciousHarmfulLinks || 'none') !== 'none' &&
    (g.copiedCopyrightedApps || 'none') !== 'none' &&
    (g.safetyPolicyViolations || 'none') !== 'none' &&
    (g.communityConduct || 'none') !== 'none' &&
    ageViolated
  );
}

export function getChannelDobLockState(
  channel?: Pick<Channel, 'birthday' | 'birthdayUpdatedAt' | 'dobSetAt' | 'dobEditCount' | 'dobLocked' | 'joinDate'> | null,
  isOwner = false
): { canEdit: boolean; editUsed: boolean; expired24h: boolean; isLocked: boolean } {
  if (isOwner) {
    return { canEdit: true, editUsed: false, expired24h: false, isLocked: false };
  }
  if (!channel || !channel.birthday) {
    return { canEdit: true, editUsed: false, expired24h: false, isLocked: false };
  }
  const editUsed = (channel.dobEditCount ?? 0) >= 1;
  const anchorRaw = channel.dobSetAt || channel.birthdayUpdatedAt || channel.joinDate || '';
  const anchorMs = Date.parse(anchorRaw);
  const expired24h = Number.isFinite(anchorMs)
    ? Date.now() - anchorMs >= 24 * 60 * 60 * 1000
    : true;
  const isLocked = Boolean(channel.dobLocked) || editUsed || expired24h;
  return {
    canEdit: !isLocked,
    editUsed,
    expired24h,
    isLocked,
  };
}

export function getChannelBalanceINR(
  channel?: Pick<Channel, 'balanceINR' | 'estimatedEarnings'> | null
): number {
  if (!channel) return 0;
  const raw = channel.balanceINR ?? channel.estimatedEarnings ?? 0;
  return Number.isFinite(Number(raw)) ? Number(raw) : 0;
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
  "This name contains a reserved official brand or founder name ('Novexa' / 'Abul Hasan') and cannot be used. Please choose another name.";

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
  'novixa',
  'novika',
  'noviksa',
  'novex',
  'novksa',
  'novx',
  'novexaa',
  'novexxa',
  'abulhasan',
  'abuhasan',
  'abulhassan',
  'aboolhasan',
  'abulhossain',
  'abulhasn',
];

const RESERVED_BENGALI_VARIANTS = [
  'নোভেক্সা',
  'নভেক্সা',
  'নভিক্সা',
  'নোভিক্সা',
  'নোভিক্স',
  'নোবিক্সা',
  'নোবক্সা',
  'নোভেক্স',
  'নোবিক্স',
  'আবুলহাসান',
  'আবুলহাসন',
  'আবুলহোসেন',
  'অবুলহাসান',
];

const SEPARATOR_REGEX =
  /[\s\u200B-\u200D\uFEFF\u00A0._\-/\\|,;:!?()[\]{}'"+*~`^#%&=<>\u2010-\u2015]+/g;

function mapLookalikes(text: string, oneAs: 'i' | 'l' = 'i'): string {
  return text
    .toLowerCase()
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/0/g, 'o')
    .replace(/1/g, oneAs)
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
 * Checks if an input contains reserved "Novexa" / "Abul Hasan" official brand or founder terms,
 * including case variations, trailing/embedded numbers, separators, lookalikes, and Bengali forms.
 */
export function checkReservedBrandName(input: string): boolean {
  if (!input) return false;

  // 1. Bengali variant check (ignore spaces, zero-width chars, separators, and Bengali/Latin digits)
  const strippedRaw = input.replace(SEPARATOR_REGEX, '');
  const strippedRawNoDigits = strippedRaw.replace(/[0-9০-৯]/g, '');
  if (
    RESERVED_BENGALI_VARIANTS.some(
      (term) => strippedRaw.includes(term) || strippedRawNoDigits.includes(term)
    )
  ) {
    return true;
  }

  // 2. English normalization: lookalike mapping (1->i and 1->l) + strip separators + letters-only check
  const mappedI = mapLookalikes(input, 'i');
  const mappedL = mapLookalikes(input, 'l');
  const collapsedI = mappedI.replace(SEPARATOR_REGEX, '');
  const collapsedL = mappedL.replace(SEPARATOR_REGEX, '');
  const lettersOnly = input.toLowerCase().replace(/[^a-z]/g, '');

  if (
    RESERVED_ENGLISH_VARIANTS.some(
      (term) =>
        collapsedI.includes(term) ||
        collapsedL.includes(term) ||
        lettersOnly.includes(term)
    )
  ) {
    return true;
  }

  // 3. Simple typo check: close typos of 'novexa' or 'abulhasan'
  const tokens = mappedI.split(SEPARATOR_REGEX).filter(Boolean);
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
  if (
    lettersOnly.length >= 8 &&
    lettersOnly.length <= 10 &&
    (lettersOnly.startsWith('abul') || lettersOnly.startsWith('abu')) &&
    editDistance(lettersOnly, 'abulhasan') <= 1
  ) {
    return true;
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
