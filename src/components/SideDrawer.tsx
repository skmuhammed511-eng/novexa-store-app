import {
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  Download,
  Globe,
  Info,
  LayoutDashboard,
  Mail,
  MessageSquarePlus,
  PlusCircle,
  RefreshCw,
  Share2,
  ShieldCheck,
  UploadCloud,
  X,
} from 'lucide-react';
import { LANGUAGE_OPTIONS, Translations } from '../i18n/translations';
import { APPEALS_EMAIL, SUPPORT_GMAIL } from '../lib/firebase';
import { Channel, LanguageCode } from '../types/store';

interface SideDrawerProps {
  open: boolean;
  onClose: () => void;
  t: Translations;
  language: LanguageCode;
  onChangeLanguage: (lang: LanguageCode) => void;
  hasDeviceChannel: boolean;
  userChannel: Channel | null;
  savedCount: number;
  recentCount: number;
  isInstalled: boolean;
  checkingUpdate?: boolean;
  onOpenSaved: () => void;
  onOpenRecent: () => void;
  onSubmitApp: () => void;
  onShareStore: () => void;
  onInstallApp: () => void;
  onCheckUpdates: () => void;
  onOpenInfoModal: (section: 'safety' | 'privacy') => void;
  onCreateChannel: () => void;
  onViewChannel: () => void;
  onOpenSupport: () => void;
  onCopyText: (text: string, label: string) => void;
}

export function SideDrawer({
  open,
  onClose,
  t,
  language,
  onChangeLanguage,
  hasDeviceChannel,
  userChannel,
  savedCount,
  recentCount,
  isInstalled,
  checkingUpdate = false,
  onOpenSaved,
  onOpenRecent,
  onSubmitApp,
  onShareStore,
  onInstallApp,
  onCheckUpdates,
  onOpenInfoModal,
  onCreateChannel,
  onViewChannel,
  onOpenSupport,
  onCopyText,
}: SideDrawerProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50"
      role="dialog"
      aria-modal="true"
      aria-label="Menu drawer"
      onClick={onClose}
    >
      <aside
        className="w-[88vw] max-w-sm h-[100dvh] flex flex-col bg-slate-50 border-l border-slate-200 shadow-2xl overflow-x-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Fixed Drawer Header with comfortable safe-area top spacing & 42x42 logo */}
        <div className="pt-drawer-safe px-4 bg-white border-b border-slate-200 flex items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="h-[42px] w-[42px] rounded-[11px] relative inline-block shrink-0 overflow-hidden shadow-sm bg-slate-900 select-none"
              style={{ contain: 'layout size' }}
            >
              <img
                src="/assets/aistudio/file_0000000067c89211b53e26bd34f00833_1378d7d6.png"
                alt="Novexa Store"
                width={42}
                height={42}
                loading="eager"
                decoding="sync"
                draggable={false}
                className="h-full w-full block object-cover"
              />
            </span>
            <div className="min-w-0">
              <p className="font-extrabold text-[17px] tracking-[-0.02em] text-red-600 leading-tight whitespace-nowrap">
                Novexa Store
              </p>
              <p className="text-[11px] font-medium text-slate-600 leading-tight mt-0.5">
                Novexa Ecosystem
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="h-9 w-9 shrink-0 text-[#0f172a] hover:bg-slate-100 rounded-lg active:scale-95 transition-all inline-flex items-center justify-center cursor-pointer"
          >
            <X className="h-5 w-5" strokeWidth={2.2} />
          </button>
        </div>

        {/* Scrollable Middle Area */}
        <div className="flex-1 overflow-y-auto thin-scrollbar p-3.5 space-y-3.5">
          {/* 1. Quick Library Card */}
          <section className="space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 px-1.5">
              Quick Library
            </p>
            <div className="rounded-2xl bg-white border border-slate-200/90 shadow-[0_1px_4px_rgba(15,23,42,0.04)] overflow-hidden divide-y divide-slate-100">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenSaved();
                }}
                className="w-full min-h-[48px] px-3.5 py-2.5 flex items-center justify-between gap-2.5 text-left hover:bg-slate-50 active:bg-slate-100 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="h-8 w-8 rounded-xl bg-amber-50 border border-amber-200/80 text-amber-600 flex items-center justify-center shrink-0">
                    <Bookmark className="h-4 w-4" />
                  </span>
                  <span className="text-sm font-semibold text-[#0f172a] truncate">
                    Saved / Favorite Apps
                  </span>
                </span>
                <span className="flex items-center gap-1.5 shrink-0">
                  {savedCount > 0 && (
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 tabular-nums">
                      {savedCount}
                    </span>
                  )}
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenRecent();
                }}
                className="w-full min-h-[48px] px-3.5 py-2.5 flex items-center justify-between gap-2.5 text-left hover:bg-slate-50 active:bg-slate-100 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="h-8 w-8 rounded-xl bg-sky-50 border border-sky-200/80 text-[#0266b8] flex items-center justify-center shrink-0">
                    <Clock className="h-4 w-4" />
                  </span>
                  <span className="text-sm font-semibold text-[#0f172a] truncate">
                    Recently Opened
                  </span>
                </span>
                <span className="flex items-center gap-1.5 shrink-0">
                  {recentCount > 0 && (
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-sky-100 text-[#0266b8] tabular-nums">
                      {recentCount}
                    </span>
                  )}
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSubmitApp();
                }}
                className="w-full min-h-[48px] px-3.5 py-2.5 flex items-center justify-between gap-2.5 text-left hover:bg-slate-50 active:bg-slate-100 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="h-8 w-8 rounded-xl bg-indigo-50 border border-indigo-200/80 text-indigo-600 flex items-center justify-center shrink-0">
                    <UploadCloud className="h-4 w-4" />
                  </span>
                  <span className="text-sm font-semibold text-[#0f172a] truncate">
                    Submit / Publish App
                  </span>
                </span>
                <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
              </button>
            </div>
          </section>

          {/* 2. Store & Ecosystem Card */}
          <section className="space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 px-1.5">
              Store &amp; Ecosystem
            </p>
            <div className="rounded-2xl bg-white border border-slate-200/90 shadow-[0_1px_4px_rgba(15,23,42,0.04)] overflow-hidden divide-y divide-slate-100">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onShareStore();
                }}
                className="w-full min-h-[48px] px-3.5 py-2.5 flex items-center justify-between gap-2.5 text-left hover:bg-slate-50 active:bg-slate-100 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="h-8 w-8 rounded-xl bg-emerald-50 border border-emerald-200/80 text-emerald-600 flex items-center justify-center shrink-0">
                    <Share2 className="h-4 w-4" />
                  </span>
                  <span className="text-sm font-semibold text-[#0f172a] truncate">
                    Share Novexa Store
                  </span>
                </span>
                <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
              </button>

              {isInstalled ? (
                <div className="w-full min-h-[48px] px-3.5 py-2.5 flex items-center justify-between gap-2.5">
                  <span className="flex items-center gap-3 min-w-0">
                    <span className="h-8 w-8 rounded-xl bg-emerald-50 border border-emerald-200/80 text-emerald-600 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="h-4 w-4" />
                    </span>
                    <span className="text-sm font-semibold text-[#0f172a] truncate">
                      Install App
                    </span>
                  </span>
                  <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 shrink-0 whitespace-nowrap">
                    App Installed ✓
                  </span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onInstallApp();
                  }}
                  className="w-full min-h-[48px] px-3.5 py-2.5 flex items-center justify-between gap-2.5 text-left hover:bg-slate-50 active:bg-slate-100 transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span className="h-8 w-8 rounded-xl bg-indigo-50 border border-indigo-200/80 text-indigo-600 flex items-center justify-center shrink-0">
                      <Download className="h-4 w-4" />
                    </span>
                    <span className="text-sm font-semibold text-[#0f172a] truncate">
                      Install App
                    </span>
                  </span>
                  <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
                </button>
              )}

              <button
                type="button"
                disabled={checkingUpdate}
                onClick={onCheckUpdates}
                className="w-full min-h-[48px] px-3.5 py-2.5 flex items-center justify-between gap-2.5 text-left hover:bg-slate-50 active:bg-slate-100 transition-colors cursor-pointer disabled:opacity-60"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="h-8 w-8 rounded-xl bg-slate-100 border border-slate-200/80 text-slate-700 flex items-center justify-center shrink-0">
                    <RefreshCw className={`h-4 w-4 ${checkingUpdate ? 'animate-spin' : ''}`} />
                  </span>
                  <span className="text-sm font-semibold text-[#0f172a] truncate">
                    {checkingUpdate ? 'Checking Updates...' : 'Check for Updates'}
                  </span>
                </span>
                <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
              </button>
            </div>
          </section>

          {/* 3. Preferences Card (App Language) */}
          <section className="space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 px-1.5">
              Preferences
            </p>
            <div className="rounded-2xl bg-white border border-slate-200/90 shadow-[0_1px_4px_rgba(15,23,42,0.04)] p-3 space-y-2">
              <label
                htmlFor="global-lang-select"
                className="flex items-center gap-1.5 text-xs font-bold text-slate-700 px-0.5"
              >
                <Globe className="h-3.5 w-3.5 text-[#0266b8]" />
                {t.language}
              </label>
              <div className="relative">
                <select
                  id="global-lang-select"
                  value={language}
                  onChange={(e) => onChangeLanguage(e.target.value as LanguageCode)}
                  className="w-full h-[44px] appearance-none pl-3.5 pr-10 rounded-xl bg-slate-50 border border-slate-300 text-sm font-semibold text-[#0f172a] cursor-pointer focus:outline-none focus:border-[#0266b8]"
                >
                  {LANGUAGE_OPTIONS.map((opt) => (
                    <option key={opt.code} value={opt.code}>
                      {opt.displayLabel}
                    </option>
                  ))}
                </select>
                <ChevronDown className="h-4 w-4 text-slate-700 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
              </div>
            </div>
          </section>

          {/* 4. Official Support & Contact (KEEP EXISTING EXACTLY) */}
          <section className="space-y-1.5">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 px-1.5">
              <Mail className="h-3.5 w-3.5 text-[#0266b8]" />
              {t.officialSupport}
            </p>
            <div className="rounded-2xl bg-white border border-slate-200/90 shadow-[0_1px_4px_rgba(15,23,42,0.04)] p-3 space-y-2.5">
              {[SUPPORT_GMAIL, APPEALS_EMAIL].map((mail) => (
                <button
                  key={mail}
                  type="button"
                  onClick={() => onCopyText(mail, 'Link Copied!')}
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-full secondary-btn flex items-center justify-between gap-2 text-left cursor-pointer"
                >
                  <span className="font-sans text-xs font-semibold text-[#0f172a] break-all">
                    {mail}
                  </span>
                  <Copy className="h-3.5 w-3.5 text-slate-700 shrink-0" />
                </button>
              ))}

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenSupport();
                }}
                className="emerald-btn w-full h-[44px] px-4 text-xs sm:text-sm inline-flex items-center justify-center gap-2 text-center leading-snug cursor-pointer"
              >
                <MessageSquarePlus className="h-4 w-4 shrink-0" />
                <span className="truncate">{t.inAppSupport}</span>
              </button>
            </div>
          </section>

          {/* 5. Trust & Info Footer */}
          <footer className="pt-1 pb-2 text-center space-y-2">
            <div className="flex items-center justify-center gap-3 text-xs font-semibold text-[#0266b8]">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenInfoModal('safety');
                }}
                className="inline-flex items-center gap-1 hover:underline cursor-pointer"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Safety &amp; Guidelines
              </button>
              <span className="text-slate-300" aria-hidden="true">
                •
              </span>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenInfoModal('privacy');
                }}
                className="inline-flex items-center gap-1 hover:underline cursor-pointer"
              >
                <Info className="h-3.5 w-3.5" />
                Privacy &amp; Terms
              </button>
            </div>
            <p className="text-[11px] font-medium text-slate-400">
              Novexa Store • v1.0 • Novexa Ecosystem
            </p>
          </footer>
        </div>

        {/* 6. Pinned Bottom Button with safe-area bottom padding */}
        <div className="px-4 pt-3 pb-drawer-safe bg-white border-t border-slate-200 shrink-0">
          {hasDeviceChannel ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onViewChannel();
              }}
              className="autoplay-btn w-full h-[48px] px-5 text-sm inline-flex items-center justify-center gap-2 text-center leading-snug cursor-pointer"
            >
              <LayoutDashboard className="h-4 w-4 shrink-0" />
              <span className="truncate">
                {t.viewChannel}
                {userChannel ? ` (${userChannel.handle})` : ''}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onClose();
                onCreateChannel();
              }}
              className="install-btn w-full h-[48px] px-5 text-sm inline-flex items-center justify-center gap-2 text-center leading-snug cursor-pointer"
            >
              <PlusCircle className="h-4 w-4 shrink-0" />
              <span className="truncate">{t.createChannel}</span>
            </button>
          )}
        </div>
      </aside>
    </div>
  );
}
