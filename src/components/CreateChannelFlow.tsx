import { ChangeEvent, FormEvent, useState } from 'react';
import { ArrowLeft, CheckCircle2, ImagePlus, ShieldAlert, Sparkles } from 'lucide-react';
import {
  isAtLeast13,
  isValidMixedCaseHandle,
  novexStoreService,
  suggestMixedCaseHandle,
} from '../services/novexStoreService';
import {
  CHANNEL_CATEGORIES,
  Channel,
  checkReservedBrandName,
  DEFAULT_GUIDELINES,
  NovexaAccount,
  RESERVED_BRAND_ERROR,
} from '../types/store';
import { ConfettiBurst } from './ConfettiBurst';
import { ImageCropperModal } from './ImageCropperModal';

interface CreateChannelFlowProps {
  activeAccount: NovexaAccount | null;
  hasDeviceChannel: boolean;
  isOwnerAuthenticated?: boolean;
  onBack: () => void;
  onCreated: (channel: Channel, linkedAccount: NovexaAccount) => Promise<void>;
  onOpenChannel: (channelId: string) => void;
  onOpenStudio: () => void;
}

export function CreateChannelFlow({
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
  const [gender, setGender] = useState(activeAccount?.gender || '');
  const [country, setCountry] = useState(activeAccount?.country || '');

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
              A channel already exists on this device. Each device can manage only one creator channel.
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
    if (!isAtLeast13(birthday)) {
      setStepError('Creator must be at least 13 years old.');
      return;
    }
    if (!gender.trim()) {
      setStepError('Please select your gender.');
      return;
    }
    if (!country.trim()) {
      setStepError('Country is required.');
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
    const deviceId = novexStoreService.getOrCreateDeviceId();
    const rawHandle = handle.trim().replace(/^@/, '');
    const ownerUserId =
      activeAccount?.id || `NVX${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
    const ownerEmail = activeAccount?.email || `${ownerUserId}@novexa.mail`;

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
      joinDate: new Date().toISOString(),
      supporters: 0,
      supportedBy: [],
      totalViews: 0,
      totalAutoPlays: 0,
      totalUsageSeconds: 0,
      guidelines: { ...DEFAULT_GUIDELINES },
      monetized: false,
      suspended: false,
      isOfficial: false,
      showPublicCounts: false,
    };

    const linkedAccount: NovexaAccount = activeAccount
      ? {
          ...activeAccount,
          avatarUrl: activeAccount.avatarUrl || logoUrl,
          birthday,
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
                  <img src={logoUrl} alt="Channel logo preview" className="h-full w-full object-cover" />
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
            <h2 className="text-lg font-bold text-[#0f172a]">3. Creator Details (13+ Required)</h2>

            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short channel bio (optional)"
              className="w-full p-3.5 rounded-xl border border-slate-300 bg-white text-sm text-[#0f172a] resize-none"
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600">Birthday *</label>
                <input
                  type="date"
                  required
                  value={birthday}
                  onChange={(e) => setBirthday(e.target.value)}
                  className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 bg-white text-xs text-[#0f172a]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600">Gender *</label>
                <select
                  required
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 bg-white text-xs text-[#0f172a]"
                >
                  <option value="">Select</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                  <option value="Prefer not to say">Prefer not to say</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600">Country *</label>
                <input
                  type="text"
                  required
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  placeholder="Bangladesh"
                  className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 bg-white text-xs text-[#0f172a]"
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
