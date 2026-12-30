import { ChangeEvent, FormEvent, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Globe,
  ImagePlus,
  ShieldAlert,
  Sparkles,
  User,
} from 'lucide-react';
import {
  isValidMixedCaseHandle,
  novexStoreService,
  suggestMixedCaseHandle,
} from '../services/novexStoreService';
import {
  CHANNEL_CATEGORIES,
  Channel,
  checkReservedBrandName,
  DEFAULT_GUIDELINES,
  isAtLeast15,
  LanguageCode,
  NovexaAccount,
  RESERVED_BRAND_ERROR,
  WORLD_COUNTRIES,
} from '../types/store';
import {
  AppDatePickerModal,
  AppSelectModal,
  formatReadableDate,
  SelectFieldTrigger,
} from './AppPickers';
import { ConfettiBurst } from './ConfettiBurst';
import { ImageCropperModal } from './ImageCropperModal';

const BIRTHDAY_NOTICE: Record<LanguageCode, string> = {
  en: 'Please enter your real and accurate date of birth. Providing a false age may trigger an account guideline notice later.',
  bn: 'অনুগ্রহ করে আপনার সঠিক ও আসল জন্মতারিখ দিন। ভুল বয়স দিলে পরবর্তীতে চ্যানেলের গাইডলাইনে সমস্যা দেখা দিতে পারে।',
  hi: 'कृपया अपनी सही और वास्तविक जन्मतिथि दर्ज करें। गलत उम्र देने से बाद में चैनल गाइडलाइन में सूचना आ सकती है।',
  ta: 'தயவுசெய்து உங்கள் சரியான பிறந்த தேதியை உள்ளிடவும். தவறான வயதை வழங்கினால் பின்னர் சேனல் விதிமுறைகளில் சிக்கல் ஏற்படலாம்.',
  te: 'దయచేసి మీ అసలు మరియు సరైన పుట్టిన తేదీని నమోదు చేయండి. తప్పుడు వయస్సు ఇస్తే తర్వాత గైడ్‌లైన్ సమస్య రావచ్చు.',
  mr: 'कृपया तुमची खरी व अचूक जन्मतारीख द्या. चुकीचे वय दिल्यास नंतर चॅनेल मार्गदर्शक तत्त्वांमध्ये अडचण येऊ शकते.',
  gu: 'કૃપા કરીને તમારી સાચી અને વાસ્તવિક જન્મતારીખ દાખલ કરો. ખોટી ઉંમર આપવાથી પછીથી ગાઇડલાઇન સમસ્યા આવી શકે છે.',
  kn: 'ದಯವಿಟ್ಟು ನಿಮ್ಮ ನಿಜವಾದ ಮತ್ತು ಸರಿಯಾದ ಜನ್ಮ ದಿನಾಂಕವನ್ನು ನಮೂದಿಸಿ. ತಪ್ಪಾದ ವಯಸ್ಸು ನೀಡಿದರೆ ನಂತರ ಮಾರ್ಗಸೂಚಿ ಸೂಚನೆ ಬರಬಹುದು.',
  ml: 'ദയവായി നിങ്ങളുടെ യഥാർത്ഥ ജനനത്തീയതി നൽകുക. തെറ്റായ പ്രായം നൽകുന്നത് പിന്നീട് മാർഗ്ഗനിർദ്ദേശ പ്രശ്നമുണ്ടാക്കാം.',
  es: 'Por favor, introduce tu fecha de nacimiento real y exacta. Dar una edad falsa puede generar un aviso en las normas del canal.',
  fr: 'Veuillez saisir votre vraie date de naissance exacte. Indiquer un faux âge peut entraîner un avertissement sur la chaîne.',
};

const GENDER_OPTIONS = [
  { value: 'Male', label: 'Male' },
  { value: 'Female', label: 'Female' },
  { value: 'Other', label: 'Other' },
  { value: 'Prefer not to say', label: 'Prefer not to say' },
];

interface CreateChannelFlowProps {
  language?: LanguageCode;
  activeAccount: NovexaAccount | null;
  hasDeviceChannel: boolean;
  isOwnerAuthenticated?: boolean;
  onBack: () => void;
  onCreated: (channel: Channel, linkedAccount: NovexaAccount) => Promise<void>;
  onOpenChannel: (channelId: string) => void;
  onOpenStudio: () => void;
}

export function CreateChannelFlow({
  language = 'en',
  activeAccount,
  hasDeviceChannel,
  isOwnerAuthenticated = false,
  onBack,
  onCreated,
  onOpenChannel,
  onOpenStudio,
}: CreateChannelFlowProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [category, setCategory] = useState<string>(CHANNEL_CATEGORIES[0]);

  const [logoUrl, setLogoUrl] = useState(activeAccount?.avatarUrl || '');
  const [channelName, setChannelName] = useState('');
  const [handle, setHandle] = useState('');
  const [handleEdited, setHandleEdited] = useState(false);

  const [description, setDescription] = useState('');
  const [birthday, setBirthday] = useState(activeAccount?.birthday || '');
  const [dobConfirmed, setDobConfirmed] = useState(false);
  const [gender, setGender] = useState(activeAccount?.gender || '');
  const [country, setCountry] = useState(activeAccount?.country || '');

  const [birthdayPickerOpen, setBirthdayPickerOpen] = useState(false);
  const [genderPickerOpen, setGenderPickerOpen] = useState(false);
  const [countryPickerOpen, setCountryPickerOpen] = useState(false);

  const [cropFile, setCropFile] = useState<File | null>(null);
  const [stepError, setStepError] = useState('');
  const [creating, setCreating] = useState(false);
  const [createdChannel, setCreatedChannel] = useState<Channel | null>(null);

  if (hasDeviceChannel && step !== 4) {
    return (
      <div className="max-w-lg mx-auto space-y-5">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to Store"
          className="p-2 text-[#0f172a] hover:bg-slate-100 rounded-lg active:scale-95 transition-all inline-flex items-center justify-center cursor-pointer"
        >
          <ArrowLeft className="h-5 w-5" strokeWidth={2.2} />
        </button>

        <div className="surface-card rounded-2xl p-6 text-center space-y-4">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <div className="space-y-1">
            <h1 className="text-xl font-bold text-[#0f172a]">1 Channel Per Device Limit</h1>
            <p className="text-sm text-slate-600">
              A channel already exists on this device. Each device can manage only one creator
              channel.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenStudio}
            className="autoplay-btn min-h-[50px] px-6 rounded-full font-semibold text-sm shadow-sm cursor-pointer"
          >
            View My Channel
          </button>
        </div>
      </div>
    );
  }

  const handleChannelNameChange = (value: string) => {
    setChannelName(value);
    if (!handleEdited) {
      setHandle(suggestMixedCaseHandle(value));
    }
  };

  const handleLogoFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !file.type.startsWith('image/')) return;
    setCropFile(file);
  };

  const handleStep2Continue = (e: FormEvent) => {
    e.preventDefault();
    setStepError('');
    if (!channelName.trim()) {
      setStepError('Channel Name is required.');
      return;
    }
    const rawHandle = handle.trim().replace(/^@/, '');
    if (!isValidMixedCaseHandle(rawHandle)) {
      setStepError(
        'Studio Handle must be 3–24 characters with MIXED uppercase & lowercase letters (e.g. @CreatorHub).'
      );
      return;
    }
    if (
      !isOwnerAuthenticated &&
      (checkReservedBrandName(channelName) || checkReservedBrandName(rawHandle))
    ) {
      setStepError(RESERVED_BRAND_ERROR);
      return;
    }
    setStep(3);
  };

  const handleCreateSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setStepError('');
    if (!birthday) {
      setStepError('Please select your date of birth.');
      return;
    }
    if (!isAtLeast15(birthday)) {
      setStepError('Creator must be at least 15 years old to create a channel.');
      return;
    }
    if (!dobConfirmed) {
      setStepError('Please confirm the date of birth declaration before creating your channel.');
      return;
    }
    if (!gender.trim()) {
      setStepError('Please select your gender.');
      return;
    }
    if (!country.trim()) {
      setStepError('Please select your country.');
      return;
    }
    if (
      !isOwnerAuthenticated &&
      (checkReservedBrandName(channelName) || checkReservedBrandName(handle))
    ) {
      setStepError(RESERVED_BRAND_ERROR);
      return;
    }

    setCreating(true);
    const nowIso = new Date().toISOString();
    const deviceId = novexStoreService.getOrCreateDeviceId();
    const rawHandle = handle.trim().replace(/^@/, '');
    const ownerUserId =
      activeAccount?.id || `NVX${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
    const ownerEmail = activeAccount?.email || `${ownerUserId}@novexa.mail`;

    const eligibleAge = isAtLeast15(birthday);

    const newChannel: Channel = {
      id: `ch-${Date.now().toString(36)}`,
      ownerUserId,
      ownerEmail,
      deviceId,
      name: channelName.trim(),
      handle: `@${rawHandle}`,
      category,
      logoUrl,
      logoGradient: 'from-sky-600 to-indigo-700',
      description:
        description.trim() || `${channelName.trim()} — ${category} studio on Novexa Store.`,
      country: country.trim(),
      gender,
      birthday,
      dobSetAt: nowIso,
      dobEditCount: 0,
      dobLocked: false,
      joinDate: nowIso,
      supporters: 0,
      supportedBy: [],
      totalViews: 0,
      totalAutoPlays: 0,
      totalUsageSeconds: 0,
      guidelines: {
        ...DEFAULT_GUIDELINES,
        ageEligibility: eligibleAge ? 'none' : 'flag',
      },
      monetized: false,
      balanceINR: 0,
      pendingINR: 0,
      lifetimeEarningsINR: 0,
      payoutHistory: [],
      suspended: false,
      isOfficial: false,
      showPublicCounts: false,
    };

    const linkedAccount: NovexaAccount = activeAccount
      ? {
          ...activeAccount,
          avatarUrl: activeAccount.avatarUrl || logoUrl,
          birthday,
          dobSetAt: activeAccount.dobSetAt || nowIso,
          dobEditCount: activeAccount.dobEditCount ?? 0,
          dobLocked: Boolean(activeAccount.dobLocked),
          gender,
          country: country.trim(),
        }
      : {
          id: ownerUserId,
          name: channelName.trim(),
          handle: `@${rawHandle}`,
          email: ownerEmail,
          authMethod: 'novexa-account',
          avatarUrl: logoUrl,
          avatarGradient: 'from-sky-600 to-indigo-700',
          birthday,
          dobSetAt: nowIso,
          dobEditCount: 0,
          dobLocked: false,
          gender,
          country: country.trim(),
        };

    try {
      await onCreated(newChannel, linkedAccount);
      setCreatedChannel(newChannel);
      setStep(4);
    } catch {
      setStepError('Could not save channel to Firestore. Please try again.');
    } finally {
      setCreating(false);
    }
  };

  if (step === 4 && createdChannel) {
    return (
      <div className="max-w-lg mx-auto pt-4">
        <ConfettiBurst />
        <div className="surface-card rounded-2xl p-7 text-center space-y-5 animate-slide-up">
          <div className="mx-auto h-20 w-20 rounded-full bg-emerald-600 text-white flex items-center justify-center">
            <CheckCircle2 className="h-11 w-11 stroke-[2.5]" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-3xl font-bold text-[#0f172a]">Successful!</h1>
            <p className="text-sm text-slate-700">
              Your studio <strong>{createdChannel.name}</strong> ({createdChannel.handle}) is live on
              Novexa Store.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              onClick={() => onOpenChannel(createdChannel.id)}
              className="min-h-[50px] px-5 rounded-full secondary-btn font-semibold text-sm cursor-pointer"
            >
              View Public Page
            </button>
            <button
              type="button"
              onClick={onOpenStudio}
              className="autoplay-btn min-h-[50px] px-5 rounded-full font-semibold text-sm shadow-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
              Open Creator Studio
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto space-y-5">
      <ImageCropperModal
        open={Boolean(cropFile)}
        file={cropFile}
        title="Crop & Resize Channel Logo"
        onCancel={() => setCropFile(null)}
        onConfirm={(dataUrl) => {
          setCropFile(null);
          setLogoUrl(dataUrl);
        }}
      />

      {/* Native-App-Style Picker Popups */}
      <AppDatePickerModal
        open={birthdayPickerOpen}
        title="Select Date of Birth"
        subtitle={BIRTHDAY_NOTICE[language] || BIRTHDAY_NOTICE.en}
        value={birthday}
        onConfirm={(iso) => {
          setBirthday(iso);
          if (stepError) setStepError('');
        }}
        onClose={() => setBirthdayPickerOpen(false)}
      />

      <AppSelectModal
        open={genderPickerOpen}
        title="Select Gender"
        value={gender}
        options={GENDER_OPTIONS}
        onSelect={(val) => {
          setGender(val);
          if (stepError) setStepError('');
        }}
        onClose={() => setGenderPickerOpen(false)}
      />

      <AppSelectModal
        open={countryPickerOpen}
        title="Select Country"
        subtitle="India & neighboring countries shown first"
        value={country}
        searchable
        searchPlaceholder="Search country..."
        options={WORLD_COUNTRIES.map((c) => ({
          value: c.country,
          label: c.country,
          badge: `${c.code} · ${c.symbol.trim()}`,
        }))}
        onSelect={(val) => {
          setCountry(val);
          if (stepError) setStepError('');
        }}
        onClose={() => setCountryPickerOpen(false)}
      />

      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => (step === 1 ? onBack() : setStep((s) => (s - 1) as 1 | 2))}
          aria-label="Go back"
          className="p-2 shrink-0 text-[#0f172a] hover:bg-slate-100 rounded-lg active:scale-95 transition-all inline-flex items-center justify-center cursor-pointer"
        >
          <ArrowLeft className="h-5 w-5" strokeWidth={2.2} />
        </button>
        <div>
          <h1 className="text-xl font-bold text-[#0f172a] leading-snug">Create a Channel</h1>
          <p className="text-xs text-[#0266b8] font-semibold">
            Step {step} of 3 · 1 Channel Per Device
          </p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className={`h-1.5 rounded-full ${step >= n ? 'bg-[#0284c7]' : 'bg-slate-200'}`}
          />
        ))}
      </div>

      <div className="surface-card rounded-2xl p-5 sm:p-6 space-y-5">
        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-[#0f172a]">1. Select Channel Category</h2>
            <div className="grid grid-cols-1 gap-2.5">
              {CHANNEL_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`min-h-[52px] px-5 rounded-full text-sm font-bold text-left flex items-center justify-between cursor-pointer ${
                    category === cat ? 'autoplay-btn' : 'secondary-btn'
                  }`}
                >
                  <span>{cat}</span>
                  {category === cat && <CheckCircle2 className="h-5 w-5 shrink-0" />}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setStep(2)}
              className="autoplay-btn w-full min-h-[52px] rounded-full font-bold text-sm cursor-pointer"
            >
              Continue
            </button>
          </div>
        )}

        {step === 2 && (
          <form onSubmit={handleStep2Continue} className="space-y-4">
            <h2 className="text-lg font-bold text-[#0f172a]">2. Channel Name, Logo & Handle</h2>

            <div className="flex items-center gap-3.5">
              <div className="h-14 w-14 rounded-full overflow-hidden bg-[#0266b8] text-white flex items-center justify-center font-bold text-xl border border-slate-300 shrink-0">
                {logoUrl ? (
                  <img
                    src={logoUrl}
                    alt="Channel logo preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  (channelName.trim().slice(0, 1) || 'N').toUpperCase()
                )}
              </div>
              <label className="flex-1 min-h-[48px] px-4 py-2 rounded-full secondary-btn flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold cursor-pointer leading-tight">
                <ImagePlus className="h-4 w-4 text-[#0284c7] shrink-0" />
                <span>Upload Logo & Crop</span>
                <input type="file" accept="image/*" onChange={handleLogoFile} className="sr-only" />
              </label>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">Channel Name *</label>
              <input
                type="text"
                required
                value={channelName}
                onChange={(e) => handleChannelNameChange(e.target.value)}
                placeholder="e.g. Bright Labs"
                className="w-full min-h-[48px] px-4 rounded-xl border border-slate-300 bg-white text-sm text-[#0f172a]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">
                Studio Handle (Mixed-case · LCC Tag) *
              </label>
              <div className="flex items-center rounded-xl overflow-hidden border border-slate-300 bg-white">
                <span className="pl-4 font-sans font-semibold text-sm text-[#0284c7]">@</span>
                <input
                  type="text"
                  required
                  value={handle}
                  onChange={(e) => {
                    setHandleEdited(true);
                    setHandle(e.target.value.replace(/[^A-Za-z0-9_]/g, '').slice(0, 24));
                  }}
                  placeholder="BrightLabs"
                  className="flex-1 min-h-[48px] px-1.5 bg-transparent font-sans text-sm text-[#0f172a] focus:outline-none"
                />
              </div>
              <p className="text-xs font-sans text-slate-500">
                License Tag: LCC: @{handle || 'YourHandle'} · ?channel=@{handle || 'YourHandle'}
              </p>
            </div>

            {stepError && <p className="text-xs font-semibold text-rose-600">{stepError}</p>}

            <button
              type="submit"
              className="autoplay-btn w-full min-h-[52px] rounded-full font-semibold text-sm shadow-sm cursor-pointer"
            >
              Continue
            </button>
          </form>
        )}

        {step === 3 && (
          <form onSubmit={handleCreateSubmit} className="space-y-4">
            <h2 className="text-lg font-bold text-[#0f172a]">3. Creator Details</h2>

            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short channel bio (optional)"
              className="w-full p-3.5 rounded-xl border border-slate-300 bg-white text-sm text-[#0f172a] resize-none"
            />

            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600">Date of Birth (15+ required) *</label>
                <SelectFieldTrigger
                  valueLabel={formatReadableDate(birthday)}
                  placeholder="Select date of birth"
                  icon={<Calendar className="h-4.5 w-4.5" />}
                  onClick={() => setBirthdayPickerOpen(true)}
                />
                <div className="rounded-xl bg-amber-50 border border-amber-200/90 px-3 py-2 flex items-start gap-2 text-[11px] text-amber-900 leading-snug">
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
                  <span>{BIRTHDAY_NOTICE[language] || BIRTHDAY_NOTICE.en}</span>
                </div>
                <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={dobConfirmed}
                    onChange={(e) => {
                      setDobConfirmed(e.target.checked);
                      if (stepError) setStepError('');
                    }}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#0266b8] focus:ring-[#0266b8] shrink-0"
                  />
                  <span className="text-[11px] text-slate-700 leading-snug">
                    I confirm my date of birth is accurate. False age information may lead to loss
                    of monetization or channel removal.
                  </span>
                </label>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600">Gender *</label>
                <SelectFieldTrigger
                  valueLabel={gender}
                  placeholder="Select gender"
                  icon={<User className="h-4.5 w-4.5" />}
                  onClick={() => setGenderPickerOpen(true)}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600">Country *</label>
                <SelectFieldTrigger
                  valueLabel={country}
                  placeholder="Search & select country"
                  icon={<Globe className="h-4.5 w-4.5" />}
                  onClick={() => setCountryPickerOpen(true)}
                />
              </div>
            </div>

            {stepError && <p className="text-xs font-semibold text-rose-600">{stepError}</p>}

            <button
              type="submit"
              disabled={creating}
              className="install-btn w-full min-h-[52px] rounded-full font-semibold text-sm cursor-pointer disabled:opacity-60"
            >
              {creating ? 'Creating Channel...' : 'Create Channel'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
