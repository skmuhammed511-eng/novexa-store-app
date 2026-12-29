import { ChangeEvent, useState } from 'react';
import {
  Bookmark,
  Camera,
  ChevronRight,
  LayoutDashboard,
  LogIn,
  LogOut,
  MessageSquarePlus,
  ShieldCheck,
  Star,
  Store,
} from 'lucide-react';
import { Translations } from '../i18n/translations';
import { Channel, NovexaAccount, StoreApp } from '../types/store';
import { AppCard } from './AppCard';
import { ImageCropperModal } from './ImageCropperModal';
import { LogoZoomTarget } from './LogoZoomModal';

interface ProfileViewProps {
  t: Translations;
  activeAccount: NovexaAccount | null;
  savedApps: StoreApp[];
  channels: Channel[];
  savedAppIds: string[];
  onOpenAuth: () => void;
  onSignOut: () => void;
  onUpdateAvatar: (croppedDataUrl: string) => void;
  onOpenSupport: () => void;
  onAutoPlay: (app: StoreApp) => void;
  onToggleSave: (appId: string) => void;
  onShare: (app: StoreApp) => void;
  onReport: (app: StoreApp) => void;
  onOpenChannel: (channelId: string) => void;
  onOpenAppDetail?: (app: StoreApp) => void;
  onOpenLccPopup?: (channel: Channel) => void;
  onZoomLogo: (target: LogoZoomTarget) => void;
  isOwnerAuthenticated?: boolean;
  onOpenOwnerStudio?: () => void;
  hasDeviceChannel?: boolean;
  userChannel?: Channel | null;
  onViewChannel?: () => void;
  onOpenCreatorHub?: () => void;
}

export function ProfileView({
  t,
  activeAccount,
  savedApps,
  channels,
  savedAppIds,
  onOpenAuth,
  onSignOut,
  onUpdateAvatar,
  onOpenSupport,
  onAutoPlay,
  onToggleSave,
  onShare,
  onReport,
  onOpenChannel,
  onOpenAppDetail,
  onOpenLccPopup,
  onZoomLogo,
  isOwnerAuthenticated = false,
  onOpenOwnerStudio,
  hasDeviceChannel = false,
  userChannel = null,
  onViewChannel,
  onOpenCreatorHub,
}: ProfileViewProps) {
  const [cropFile, setCropFile] = useState<File | null>(null);

  const handleAvatarFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !file.type.startsWith('image/')) return;
    setCropFile(file);
  };

  return (
    <div className="space-y-6">
      <ImageCropperModal
        open={Boolean(cropFile)}
        file={cropFile}
        title="Crop & Resize Profile Avatar"
        onCancel={() => setCropFile(null)}
        onConfirm={(dataUrl) => {
          setCropFile(null);
          onUpdateAvatar(dataUrl);
        }}
      />

      {/* User Sign-In Hub */}
      <section className="surface-card rounded-2xl p-5 sm:p-6">
        {activeAccount ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    onZoomLogo({
                      name: activeAccount.name,
                      logoUrl: activeAccount.avatarUrl,
                      logoGradient: activeAccount.avatarGradient,
                      subtitle: `ID: ${activeAccount.id}`,
                      shape: 'circle',
                    })
                  }
                  className={`h-16 w-16 rounded-full overflow-hidden bg-gradient-to-br ${activeAccount.avatarGradient} text-white font-bold text-2xl flex items-center justify-center border border-slate-200 cursor-zoom-in`}
                >
                  {activeAccount.avatarUrl ? (
                    <img
                      src={activeAccount.avatarUrl}
                      alt={activeAccount.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    activeAccount.name.slice(0, 1).toUpperCase()
                  )}
                </button>
                <label
                  title="Upload & Crop Avatar"
                  className="absolute -bottom-1.5 -right-1.5 h-8 w-8 rounded-full bg-[#4f46e5] text-white border-2 border-white flex items-center justify-center shadow cursor-pointer"
                >
                  <Camera className="h-3.5 w-3.5" />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarFile}
                    className="sr-only"
                  />
                </label>
              </div>
              <div className="min-w-0">
                <h1 className="text-xl font-bold text-[#0f172a] truncate">{activeAccount.name}</h1>
                <p className="font-sans text-xs font-medium text-[#0284c7] truncate mt-0.5 tabular-nums">
                  ID: {activeAccount.id} · {activeAccount.email}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={onOpenAuth}
                className="dark-btn h-[44px] px-5 text-sm inline-flex items-center justify-center cursor-pointer whitespace-nowrap"
              >
                {t.switchAccount}
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="danger-btn h-[44px] px-5 text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <LogOut className="h-4 w-4 shrink-0" />
                {t.signOut}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-xl font-bold text-[#0f172a]">{t.accountHubTitle}</h1>
              <p className="text-sm text-slate-600 mt-1">{t.accountHubSubtitle}</p>
            </div>
            <button
              type="button"
              onClick={onOpenAuth}
              className="autoplay-btn h-[46px] px-6 text-sm inline-flex items-center justify-center gap-2 cursor-pointer shrink-0 whitespace-nowrap"
            >
              <LogIn className="h-4 w-4 shrink-0" />
              {t.signIn}
            </button>
          </div>
        )}
      </section>

      {/* Owner Studio Entry — ONLY shown when authenticated with official Owner email & password */}
      {isOwnerAuthenticated && onOpenOwnerStudio && (
        <button
          type="button"
          onClick={onOpenOwnerStudio}
          className="install-btn w-full h-[50px] px-5 flex items-center justify-between text-left cursor-pointer"
        >
          <span className="inline-flex items-center gap-2.5 min-w-0">
            <ShieldCheck className="h-4 w-4 text-white shrink-0" />
            <span className="font-semibold text-sm truncate">Owner Studio</span>
          </span>
          <ChevronRight className="h-4 w-4 text-indigo-100 shrink-0" />
        </button>
      )}

      {/* Channel Action: Direct "View Channel" if user has a channel; otherwise two-step "Creator Hub" */}
      {hasDeviceChannel && userChannel && onViewChannel ? (
        <button
          type="button"
          onClick={onViewChannel}
          className="autoplay-btn w-full min-h-[54px] px-5 py-2.5 rounded-2xl flex items-center justify-between text-left cursor-pointer"
        >
          <span className="inline-flex items-center gap-3 min-w-0">
            <span className="h-8 w-8 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
              <LayoutDashboard className="h-4 w-4 text-white" />
            </span>
            <span className="min-w-0">
              <span className="block font-bold text-sm text-white truncate">View Channel</span>
              <span className="block text-[11px] text-sky-100 truncate font-sans">
                {userChannel.name} · {userChannel.handle}
              </span>
            </span>
          </span>
          <ChevronRight className="h-4 w-4 text-sky-100 shrink-0" />
        </button>
      ) : (
        onOpenCreatorHub && (
          <button
            type="button"
            onClick={onOpenCreatorHub}
            className="surface-card w-full min-h-[60px] px-4 py-3 rounded-2xl flex items-center justify-between gap-3 text-left hover:bg-slate-50 active:bg-slate-100 transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-3 min-w-0">
              <span className="h-10 w-10 rounded-xl bg-sky-50 border border-sky-200/80 text-[#0266b8] flex items-center justify-center shrink-0">
                <Store className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="block font-bold text-sm text-[#0f172a] truncate">
                  Creator Hub
                </span>
                <span className="block text-xs font-medium text-slate-500 truncate mt-0.5">
                  Set up your profile to publish apps
                </span>
              </span>
            </span>
            <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
          </button>
        )
      )}

      {/* Quick In-App Support Button — Emerald Gradient Pill */}
      <button
        type="button"
        onClick={onOpenSupport}
        className="emerald-btn w-full h-[50px] px-5 flex items-center justify-between text-left cursor-pointer"
      >
        <span className="inline-flex items-center gap-2.5 min-w-0">
          <MessageSquarePlus className="h-4 w-4 text-white shrink-0" />
          <span className="font-semibold text-sm truncate">{t.inAppSupport}</span>
        </span>
        <ChevronRight className="h-4 w-4 text-emerald-100 shrink-0" />
      </button>

      {/* Saved & Starred Apps */}
      <section className="space-y-3">
        <div className="flex items-center gap-2 px-1">
          <span className="relative inline-flex items-center justify-center text-amber-600">
            <Bookmark className="h-5 w-5 fill-current opacity-25" />
            <Star className="h-2.5 w-2.5 absolute fill-current" />
          </span>
          <h2 className="text-lg font-bold text-[#0f172a]">{t.savedApps}</h2>
          <span className="text-xs font-sans font-semibold text-slate-500 tabular-nums">
            ({savedApps.length})
          </span>
        </div>

        {savedApps.length === 0 ? (
          <div className="surface-card rounded-2xl p-8 text-center space-y-1">
            <p className="font-semibold text-[#0f172a]">{t.noSavedYetTitle}</p>
            <p className="text-sm text-slate-600">{t.noSavedYetSubtitle}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {savedApps.map((app) => (
              <AppCard
                key={app.id}
                app={app}
                channel={channels.find((c) => c.id === app.channelId)}
                isSaved={savedAppIds.includes(app.id)}
                autoPlayLabel={t.autoPlay}
                onAutoPlay={onAutoPlay}
                onToggleSave={onToggleSave}
                onShare={onShare}
                onReport={onReport}
                onOpenChannel={onOpenChannel}
                onOpenAppDetail={onOpenAppDetail}
                onOpenLccPopup={onOpenLccPopup}
                onZoomLogo={onZoomLogo}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
