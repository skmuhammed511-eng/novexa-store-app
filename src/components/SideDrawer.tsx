import {
  ChevronDown,
  Copy,
  Globe,
  LayoutDashboard,
  Mail,
  MessageSquarePlus,
  PlusCircle,
  X,
} from 'lucide-react';
import { LANGUAGE_OPTIONS, Translations } from '../i18n/translations';
import { APPEALS_EMAIL, SUPPORT_GMAIL } from '../lib/firebase';
import { Channel, LanguageCode } from '../types/store';
import { NovexBrandLogo } from './AppLogo';

interface SideDrawerProps {
  open: boolean;
  onClose: () => void;
  t: Translations;
  language: LanguageCode;
  onChangeLanguage: (lang: LanguageCode) => void;
  hasDeviceChannel: boolean;
  userChannel: Channel | null;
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
        className="w-[86vw] max-w-sm h-full flex flex-col bg-white border-l border-slate-300 shadow-2xl overflow-x-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header — Fixed "Novexa Store" in English, compact close icon */}
        <div className="pt-safe flex items-center justify-between gap-2.5 px-4 py-3.5 border-b border-slate-200 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <NovexBrandLogo size="sm" />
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
            className="p-2 shrink-0 text-[#0f172a] hover:bg-slate-100 rounded-lg active:scale-95 transition-all cursor-pointer"
          >
            <X className="h-5 w-5" strokeWidth={2.2} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {/* Global Language Dropdown */}
          <section className="space-y-2">
            <label
              htmlFor="global-lang-select"
              className="flex items-center gap-1.5 text-xs font-bold text-slate-700 px-1"
            >
              <Globe className="h-3.5 w-3.5 text-[#0266b8]" />
              {t.language}
            </label>
            <div className="relative">
              <select
                id="global-lang-select"
                value={language}
                onChange={(e) => onChangeLanguage(e.target.value as LanguageCode)}
                className="w-full h-[46px] appearance-none pl-4 pr-10 rounded-full bg-slate-50 border border-slate-300 text-sm font-semibold text-[#0f172a] shadow-sm cursor-pointer focus:outline-none focus:border-[#0266b8]"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.displayLabel}
                  </option>
                ))}
              </select>
              <ChevronDown className="h-4 w-4 text-slate-700 pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
            </div>
          </section>

          {/* Official Support & Contact */}
          <section className="space-y-2">
            <p className="flex items-center gap-1.5 text-xs font-bold text-slate-700 px-1">
              <Mail className="h-3.5 w-3.5 text-[#0266b8]" />
              {t.officialSupport}
            </p>
            <div className="surface-card rounded-2xl p-3 space-y-2.5">
              {[SUPPORT_GMAIL, APPEALS_EMAIL].map((mail) => (
                <button
                  key={mail}
                  type="button"
                  onClick={() => onCopyText(mail, 'Link Copied!')}
                  className="w-full min-h-[44px] px-4 py-2 rounded-full secondary-btn flex items-center justify-between gap-2 text-left cursor-pointer"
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
                className="emerald-btn w-full h-[46px] px-4 text-xs sm:text-sm inline-flex items-center justify-center gap-2 text-center leading-snug cursor-pointer"
              >
                <MessageSquarePlus className="h-4 w-4 shrink-0" />
                <span className="truncate">{t.inAppSupport}</span>
              </button>
            </div>
          </section>
        </div>

        {/* Dynamic Channel Button — ONLY shown here at the very bottom */}
        <div className="p-4 border-t border-slate-200 shrink-0 pb-safe">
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
