import {
  AtSign,
  BadgeCheck,
  Code2,
  Compass,
  ExternalLink,
  Globe,
  Link2,
  MessageCircle,
  PlaySquare,
  Send,
  Share2,
  Smartphone,
  Users,
  X,
} from 'lucide-react';
import { OFFICIAL_LINK_TYPES, OfficialLink, OfficialLinkType } from '../types/store';

export function getOfficialLinkMeta(type: OfficialLinkType) {
  const found = OFFICIAL_LINK_TYPES.find((t) => t.id === type);
  return found || OFFICIAL_LINK_TYPES[OFFICIAL_LINK_TYPES.length - 1];
}

export function OfficialLinkIcon({
  type,
  className = 'h-5 w-5',
}: {
  type: OfficialLinkType;
  className?: string;
}) {
  switch (type) {
    case 'app':
      return <Smartphone className={className} />;
    case 'channel':
      return <BadgeCheck className={className} />;
    case 'youtube':
      return <PlaySquare className={className} />;
    case 'facebook':
      return <Users className={className} />;
    case 'instagram':
      return <Share2 className={className} />;
    case 'telegram':
      return <Send className={className} />;
    case 'whatsapp':
      return <MessageCircle className={className} />;
    case 'twitter':
      return <AtSign className={className} />;
    case 'discord':
      return <MessageCircle className={className} />;
    case 'github':
      return <Code2 className={className} />;
    case 'website':
      return <Globe className={className} />;
    default:
      return <Link2 className={className} />;
  }
}

export function getOfficialLinkStyle(type: OfficialLinkType): {
  iconBg: string;
  btnClass: string;
} {
  switch (type) {
    case 'app':
      return {
        iconBg: 'bg-emerald-50 border-emerald-200 text-emerald-700',
        btnClass: 'emerald-btn',
      };
    case 'channel':
      return {
        iconBg: 'bg-indigo-50 border-indigo-200 text-indigo-700',
        btnClass: 'install-btn',
      };
    case 'youtube':
      return {
        iconBg: 'bg-red-50 border-red-200 text-red-600',
        btnClass: 'bg-red-600 hover:bg-red-700 text-white border border-red-700/60',
      };
    case 'facebook':
      return {
        iconBg: 'bg-blue-50 border-blue-200 text-[#1877f2]',
        btnClass: 'bg-[#1877f2] hover:bg-[#1465d0] text-white border border-blue-800/40',
      };
    case 'instagram':
      return {
        iconBg: 'bg-rose-50 border-rose-200 text-rose-600',
        btnClass:
          'bg-gradient-to-r from-pink-500 to-rose-600 hover:brightness-105 text-white border border-rose-700/40',
      };
    case 'telegram':
      return {
        iconBg: 'bg-sky-50 border-sky-200 text-sky-600',
        btnClass: 'bg-sky-500 hover:bg-sky-600 text-white border border-sky-700/40',
      };
    case 'whatsapp':
      return {
        iconBg: 'bg-emerald-50 border-emerald-200 text-emerald-600',
        btnClass: 'bg-emerald-600 hover:bg-emerald-700 text-white border border-emerald-700/50',
      };
    case 'twitter':
      return {
        iconBg: 'bg-slate-100 border-slate-300 text-slate-900',
        btnClass: 'bg-slate-900 hover:bg-slate-800 text-white border border-slate-950',
      };
    case 'discord':
      return {
        iconBg: 'bg-indigo-50 border-indigo-200 text-indigo-600',
        btnClass: 'bg-indigo-600 hover:bg-indigo-700 text-white border border-indigo-700/50',
      };
    case 'github':
      return {
        iconBg: 'bg-slate-100 border-slate-300 text-slate-800',
        btnClass: 'bg-slate-800 hover:bg-slate-900 text-white border border-slate-950',
      };
    case 'website':
      return {
        iconBg: 'bg-sky-50 border-sky-200 text-[#0266b8]',
        btnClass: 'autoplay-btn',
      };
    default:
      return {
        iconBg: 'bg-slate-50 border-slate-200 text-slate-700',
        btnClass: 'install-btn',
      };
  }
}

interface ExploreLinksSheetProps {
  open: boolean;
  links: OfficialLink[];
  onClose: () => void;
}

/**
 * Full-height left-side Explore Links drawer triggered by the Compass icon left of "All".
 * Displays Owner-published Apps, Official Channels, Websites, YouTube, Facebook, etc.
 * with optional custom logo, name, description, and custom Open / Download button.
 */
export function ExploreLinksSheet({ open, links, onClose }: ExploreLinksSheetProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[75] flex justify-start bg-black/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Explore menu"
      onClick={onClose}
    >
      <aside
        className="w-[86vw] max-w-sm h-[100dvh] flex flex-col bg-slate-50 border-r border-slate-200 shadow-2xl overflow-x-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Fixed Safe-Area Drawer Header matching SideDrawer */}
        <div
          className="flex items-center justify-between gap-3 px-4 pb-3.5 bg-white border-b border-slate-200 shrink-0"
          style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 16px)' }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="h-10 w-10 rounded-xl bg-slate-100 border border-slate-200 text-[#0f172a] flex items-center justify-center shrink-0">
              <Compass className="h-5 w-5" strokeWidth={2.2} />
            </span>
            <div className="min-w-0">
              <h2 className="font-bold text-base text-[#0f172a] leading-snug truncate">
                Explore &amp; Links
              </h2>
              <p className="text-[11px] text-slate-500 truncate">
                Apps, official channels &amp; links
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close explore menu"
            className="h-9 w-9 rounded-full text-[#0f172a] hover:bg-slate-100 inline-flex items-center justify-center cursor-pointer shrink-0 active:scale-95 transition-all"
          >
            <X className="h-5 w-5" strokeWidth={2.2} />
          </button>
        </div>

        {/* Smoothly Scrollable Menu Body */}
        <div
          className="flex-1 overflow-y-auto thin-scrollbar p-3.5 space-y-3"
          style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 18px)' }}
        >
          {links.length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center space-y-2 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="mx-auto h-12 w-12 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-400">
                <Compass className="h-6 w-6" />
              </div>
              <p className="font-bold text-sm text-[#0f172a]">No links published yet</p>
              <p className="text-xs text-slate-500 max-w-xs mx-auto leading-relaxed">
                Official apps, channels, websites, YouTube, Facebook pages, and download links will
                appear here once published.
              </p>
            </div>
          ) : (
            links.map((link) => {
              const meta = getOfficialLinkMeta(link.type);
              const style = getOfficialLinkStyle(link.type);
              const btnLabel = link.buttonLabel?.trim() || meta.defaultButton || 'Open';
              return (
                <div
                  key={link.id}
                  className="rounded-2xl bg-white border border-slate-200 p-3.5 space-y-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {link.logoUrl ? (
                      <img
                        src={link.logoUrl}
                        alt={link.title}
                        className="h-12 w-12 rounded-2xl object-cover border border-slate-200 bg-white shrink-0"
                      />
                    ) : (
                      <span
                        className={`h-12 w-12 rounded-2xl border flex items-center justify-center shrink-0 ${style.iconBg}`}
                      >
                        <OfficialLinkIcon type={link.type} className="h-5 w-5" />
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <h3 className="font-bold text-sm text-[#0f172a] leading-snug truncate">
                        {link.title}
                      </h3>
                      <p className="text-[11px] font-semibold text-slate-500 truncate mt-0.5">
                        {meta.label}
                      </p>
                      {link.description && (
                        <p className="text-xs text-slate-600 line-clamp-2 mt-0.5 leading-snug">
                          {link.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`w-full min-h-[42px] px-4 rounded-full text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-xs active:scale-[0.98] transition-all ${style.btnClass}`}
                  >
                    <span>{btnLabel}</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </a>
                </div>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
}
