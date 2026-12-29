export type AppCategory = 'Tools' | 'Utility' | 'Productivity' | 'Games';
export type AppStatus = 'pending' | 'approved' | 'rejected';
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
  pinned?: boolean;
  views: number;
  autoPlays: number;
  uniqueAutoPlayUsers: string[];
  usageSeconds: number;
  createdAt: string;
  updatedAt: string;
  rejectionReason?: string;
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
  totalViews: number;
  totalAutoPlays: number;
  totalUsageSeconds: number;
  guidelines: AccountGuidelines;
  monetized: boolean;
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
  channelId: string;
  channelName: string;
  channelHandle: string;
}

export const CHANNEL_CATEGORIES = [
  'Personal Creator',
  'Digital Creator',
  'Business Creator',
] as const;

export const APP_CATEGORIES: AppCategory[] = [
  'Tools',
  'Utility',
  'Productivity',
  'Games',
];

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
 * Strictly matches ONLY the official company DTC channel (Novexar DTC / Novixia DTC).
 * Requires channel.isOfficial === true AND name/handle containing novexar or novixia.
 */
export function isOfficialCompanyDtcChannel(
  channel?: Pick<Channel, 'isOfficial' | 'name' | 'handle'> | null
): boolean {
  if (!channel || !channel.isOfficial) return false;
  const hay = `${channel.name || ''} ${channel.handle || ''}`.toLowerCase();
  return hay.includes('novexar') || hay.includes('novixia');
}

export const RESERVED_BRAND_ERROR =
  'Reserved name not allowed — you cannot use "Novexar" or "Novexa" in a channel name, handle, description, or password.';

export function containsReservedBrandTerm(value: string): boolean {
  if (!value) return false;
  const normalized = value.toLowerCase().replace(/[^a-z0-9]/g, '');
  return (
    normalized.includes('novexar') ||
    normalized.includes('novexa') ||
    normalized.includes('novixia') ||
    normalized.includes('novexatbc') ||
    normalized.includes('novexadtc') ||
    normalized.includes('novexamarket')
  );
}
