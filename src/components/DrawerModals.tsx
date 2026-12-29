import { Bookmark, Clock, Info, Play, ShieldCheck, Trash2, X } from 'lucide-react';
import { Channel, StoreApp } from '../types/store';
import { AppLogo } from './AppLogo';

interface QuickLibraryModalProps {
  mode: 'saved' | 'recent' | null;
  apps: StoreApp[];
  channels?: Channel[];
  onClose: () => void;
  onAutoPlay: (app: StoreApp) => void;
  onToggleSave?: (appId: string) => void;
  onOpenChannel: (channelId: string) => void;
  onOpenLccPopup?: (channel: Channel) => void;
}

export function QuickLibraryModal({
  mode,
  apps,
  channels = [],
  onClose,
  onAutoPlay,
  onToggleSave,
  onOpenChannel,
  onOpenLccPopup,
}: QuickLibraryModalProps) {
  if (!mode) return null;

  const isSaved = mode === 'saved';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isSaved ? 'Saved / Favorite Apps' : 'Recently Opened'}
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[85dvh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 px-4 py-3.5 border-b border-slate-200 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
                isSaved
                  ? 'bg-amber-50 border border-amber-200 text-amber-600'
                  : 'bg-sky-50 border border-sky-200 text-[#0266b8]'
              }`}
            >
              {isSaved ? <Bookmark className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
            </span>
            <h2 className="font-bold text-base text-[#0f172a] truncate">
              {isSaved ? 'Saved / Favorite Apps' : 'Recently Opened'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="h-9 w-9 rounded-lg text-[#0f172a] hover:bg-slate-100 inline-flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="h-5 w-5" strokeWidth={2.2} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto thin-scrollbar p-4 space-y-2.5 pb-safe">
          {apps.length === 0 ? (
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-8 text-center space-y-2">
              <div className="mx-auto h-12 w-12 rounded-2xl bg-white border border-slate-200 flex items-center justify-center text-slate-400">
                {isSaved ? <Bookmark className="h-5 w-5" /> : <Clock className="h-5 w-5" />}
              </div>
              <p className="font-bold text-sm text-[#0f172a]">
                {isSaved ? 'No saved apps yet' : 'No recently opened apps yet'}
              </p>
              <p className="text-xs text-slate-600 max-w-xs mx-auto">
                {isSaved
                  ? 'Tap the star-bookmark icon on any app card to save it here for quick access.'
                  : 'Launch any app or game with Auto Play and it will show up here automatically.'}
              </p>
            </div>
          ) : (
            apps.map((app) => (
              <div
                key={app.id}
                className="rounded-2xl bg-white border border-slate-200 p-3 flex items-center gap-3"
              >
                <AppLogo
                  name={app.name}
                  logoUrl={app.logoUrl}
                  logoGradient={app.logoGradient}
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-sm text-[#0f172a] truncate">{app.name}</p>
                  <button
                    type="button"
                    onClick={() => {
                      const targetCh = channels.find((c) => c.id === app.channelId);
                      if (targetCh && onOpenLccPopup) {
                        onOpenLccPopup(targetCh);
                      } else {
                        onClose();
                        onOpenChannel(app.channelId);
                      }
                    }}
                    className="font-sans text-xs font-medium text-[#0266b8] hover:underline truncate max-w-full cursor-pointer"
                  >
                    {app.channelHandle} · {app.category}
                  </button>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {isSaved && onToggleSave && (
                    <button
                      type="button"
                      onClick={() => onToggleSave(app.id)}
                      aria-label={`Remove ${app.name} from saved`}
                      className="h-9 w-9 rounded-full secondary-btn text-slate-600 hover:text-red-600 inline-flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onAutoPlay(app);
                    }}
                    aria-label={`Play ${app.name}`}
                    className="autoplay-btn h-9 px-3.5 rounded-full text-xs inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    Play
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

interface TrustInfoModalProps {
  section: 'safety' | 'privacy' | null;
  onClose: () => void;
}

export function TrustInfoModal({ section, onClose }: TrustInfoModalProps) {
  if (!section) return null;

  const isSafety = section === 'safety';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isSafety ? 'Safety & Guidelines' : 'Privacy & Terms'}
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 px-5 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="h-9 w-9 rounded-xl bg-sky-50 border border-sky-200 text-[#0266b8] flex items-center justify-center shrink-0">
              {isSafety ? <ShieldCheck className="h-4 w-4" /> : <Info className="h-4 w-4" />}
            </span>
            <h2 className="font-bold text-base text-[#0f172a] truncate">
              {isSafety ? 'Safety & Guidelines' : 'Privacy & Terms'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="h-9 w-9 rounded-lg text-[#0f172a] hover:bg-slate-100 inline-flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="h-5 w-5" strokeWidth={2.2} />
          </button>
        </div>

        <div className="p-5 space-y-3 text-sm text-slate-700 leading-relaxed">
          {isSafety ? (
            <>
              <p>
                <strong>Novexa Store</strong> lists reviewed{' '}
                <strong>HTTPS web app and game links</strong> inside the Novexa Ecosystem. We do{' '}
                <strong>not</strong> host or distribute raw third-party APK files.
              </p>
              <p>
                Creator submissions stay in review until verified against our 5 community safety
                guidelines. Users can report third-party listings anytime from the card menu.
              </p>
            </>
          ) : (
            <>
              <p>
                Novexa Store acts as an instant discovery hub for reviewed web apps and browser
                games. External apps open in a sandboxed Auto Play viewer or your browser.
              </p>
              <p>
                Preferences like language, saved bookmarks, and recently opened items are stored
                locally on your device. No raw third-party APK hosting is permitted on Novexa
                Store.
              </p>
            </>
          )}
          <p className="text-xs font-medium text-slate-500 pt-1">
            Novexa Store • v1.0 • Novexa Ecosystem
          </p>
        </div>

        <div className="px-5 pb-5">
          <button
            type="button"
            onClick={onClose}
            className="autoplay-btn w-full h-[46px] rounded-full text-sm font-semibold cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
