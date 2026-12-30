import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Check,
  Flag,
  MessageSquarePlus,
  Play,
  Search,
  Send,
  X,
} from 'lucide-react';
import { getHighestBadge } from '../data/badges';
import { APPEALS_EMAIL, SUPPORT_GMAIL } from '../lib/firebase';
import {
  AppReport,
  Channel,
  isAppVisibleToViewer,
  isOfficialCompanyDtcChannel,
  NovexaAccount,
  StoreApp,
  StoreNotification,
  SupportTicket,
} from '../types/store';
import { AppLogo } from './AppLogo';
import { ChannelBadges } from './BadgeSvg';

/* =================== Instant Search Overlay =================== */
export function SearchOverlay({
  open,
  onClose,
  apps,
  channels,
  onAutoPlay,
  onOpenChannel,
  onOpenAppDetail,
  onOpenLccPopup,
  viewerUserId = '',
  viewerChannelId = null,
  isOwnerUnlocked = false,
  placeholder,
}: {
  open: boolean;
  onClose: () => void;
  apps: StoreApp[];
  channels: Channel[];
  onAutoPlay: (app: StoreApp) => void;
  onOpenChannel: (channelId: string) => void;
  onOpenAppDetail?: (app: StoreApp) => void;
  onOpenLccPopup?: (channel: Channel) => void;
  viewerUserId?: string;
  viewerChannelId?: string | null;
  isOwnerUnlocked?: boolean;
  placeholder: string;
}) {
  const [query, setQuery] = useState('');

  const suspendedIds = useMemo(
    () => new Set(channels.filter((c) => c.suspended).map((c) => c.id)),
    [channels]
  );

  const approvedApps = useMemo(
    () =>
      apps.filter((a) => {
        if (a.status !== 'approved' || suspendedIds.has(a.channelId)) return false;
        const ch = channels.find((c) => c.id === a.channelId);
        return isAppVisibleToViewer(a, ch, viewerUserId, viewerChannelId, isOwnerUnlocked);
      }),
    [apps, channels, suspendedIds, viewerUserId, viewerChannelId, isOwnerUnlocked]
  );

  const visibleChannels = useMemo(() => channels.filter((c) => !c.suspended), [channels]);

  const matchedApps = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return approvedApps;
    return approvedApps.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q) ||
        a.channelName.toLowerCase().includes(q) ||
        a.channelHandle.toLowerCase().includes(q)
    );
  }, [approvedApps, query]);

  const matchedChannels = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return visibleChannels;
    return visibleChannels.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.handle.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
    );
  }, [visibleChannels, query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 flex items-start justify-center p-3 sm:p-6 pt-safe"
      role="dialog"
      aria-modal="true"
      aria-label="Instant search"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[85dvh] mt-4 flex flex-col rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 p-3 border-b border-slate-200">
          <Search className="h-5 w-5 text-[#0284c7] ml-2 shrink-0" />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={placeholder}
            className="flex-1 min-h-[48px] bg-transparent text-sm sm:text-base text-[#0f172a] placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="p-2 text-[#0f172a] hover:bg-slate-100 rounded-lg active:scale-95 transition-all cursor-pointer shrink-0"
          >
            <X className="h-5 w-5" strokeWidth={2.2} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {matchedChannels.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-500 px-1">
                Channels ({matchedChannels.length})
              </p>
              <div className="space-y-2">
                {matchedChannels.map((ch) => {
                  const badge = getHighestBadge(ch.supporters);
                  const isMonetized = Boolean(ch.monetized);
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenChannel(ch.id);
                      }}
                      className="w-full min-h-[56px] p-3 rounded-full secondary-btn flex items-center justify-between gap-3 text-left cursor-pointer active:scale-[0.98] transition-all"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <AppLogo
                          name={ch.name}
                          logoUrl={ch.logoUrl}
                          logoGradient={ch.logoGradient}
                          size="sm"
                          shape="circle"
                        />
                        <div className="min-w-0">
                          <div className="inline-flex items-center gap-[0.35em] text-sm font-semibold text-[#0f172a] max-w-full">
                            <span className="truncate">{ch.name}</span>
                            <ChannelBadges
                              badge={badge}
                              monetized={isMonetized}
                              officialDtc={isOfficialCompanyDtcChannel(ch)}
                            />
                          </div>
                          <p className="font-sans text-xs text-slate-500 truncate">{ch.handle}</p>
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-[#0284c7] shrink-0 pr-1">Open</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-500 px-1">
              Apps & Games ({matchedApps.length})
            </p>
            {matchedApps.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-6">
                {query.trim() ? `No apps or games matched “${query}”.` : 'No apps published yet.'}
              </p>
            ) : (
              <div className="space-y-2">
                {matchedApps.map((app) => (
                  <div
                    key={app.id}
                    className="p-3 rounded-xl border border-slate-200 bg-white flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <AppLogo
                        name={app.name}
                        logoUrl={app.logoUrl}
                        logoGradient={app.logoGradient}
                        size="sm"
                      />
                      <div className="min-w-0">
                        {onOpenAppDetail ? (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onOpenAppDetail(app);
                            }}
                            className="font-semibold text-sm text-[#0f172a] hover:text-[#0266b8] hover:underline truncate block text-left max-w-full cursor-pointer"
                          >
                            {app.name}
                          </button>
                        ) : (
                          <p className="font-semibold text-sm text-[#0f172a] truncate">{app.name}</p>
                        )}
                        <div className="flex items-center gap-1 text-xs text-slate-500 truncate">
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
                            className="font-sans font-semibold text-[#0266b8] hover:underline truncate cursor-pointer"
                          >
                            LCC: {app.channelHandle}
                          </button>
                          <span aria-hidden="true">·</span>
                          <span className="shrink-0">{app.category}</span>
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onAutoPlay(app);
                      }}
                      className="autoplay-btn min-h-[44px] px-4 rounded-full text-xs font-semibold shadow-sm flex items-center gap-1.5 cursor-pointer shrink-0"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      Play
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* =================== Notifications Panel =================== */
export function NotificationsModal({
  open,
  onClose,
  notifications,
  userId,
  onMarkAllRead,
}: {
  open: boolean;
  onClose: () => void;
  notifications: StoreNotification[];
  userId: string;
  onMarkAllRead: () => void;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Notifications"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[82dvh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 p-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <div className="h-10 w-10 rounded-xl bg-sky-50 border border-sky-200 text-[#0284c7] flex items-center justify-center">
              <Bell className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-bold text-lg text-[#0f172a]">Notifications</h2>
              <p className="text-xs text-slate-500">Approvals, badges, warnings & account status</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notifications"
            className="p-2 shrink-0 text-[#0f172a] hover:bg-slate-100 rounded-lg active:scale-95 transition-all cursor-pointer"
          >
            <X className="h-5 w-5" strokeWidth={2.2} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-200">
          {notifications.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-10">No notifications yet.</p>
          ) : (
            notifications.map((n) => {
              const unread = !n.readBy?.includes(userId);
              return (
                <div key={n.id} className={`p-4 space-y-1 ${unread ? 'bg-sky-50/70' : 'bg-white'}`}>
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-sm text-[#0f172a]">{n.title}</p>
                    <span className="text-[11px] font-semibold text-[#0284c7] capitalize">
                      {n.type}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">{n.message}</p>
                  <p className="text-[11px] text-slate-500 tabular-nums">
                    {new Date(n.createdAt).toLocaleDateString()}
                  </p>
                </div>
              );
            })
          )}
        </div>

        <div className="p-3.5 border-t border-slate-200 pb-safe">
          <button
            type="button"
            onClick={onMarkAllRead}
            className="w-full min-h-[48px] rounded-full autoplay-btn font-semibold text-sm shadow-sm cursor-pointer"
          >
            Mark all as read
          </button>
        </div>
      </div>
    </div>
  );
}

/* =================== Built-in In-App Support / Appeal Chat =================== */
export function SupportModal({
  open,
  onClose,
  activeAccount,
  onSubmitTicket,
  tickets,
  prefill,
}: {
  open: boolean;
  onClose: () => void;
  activeAccount: NovexaAccount | null;
  onSubmitTicket: (input: Omit<SupportTicket, 'id' | 'status' | 'createdAt'>) => Promise<void>;
  tickets: SupportTicket[];
  prefill?: {
    category?: SupportTicket['category'];
    subject?: string;
    message?: string;
  } | null;
}) {
  const [category, setCategory] = useState<SupportTicket['category']>('Feedback');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState(activeAccount?.email || '');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSent(false);
    setEmail(activeAccount?.email || '');
    if (prefill) {
      if (prefill.category) setCategory(prefill.category);
      if (prefill.subject !== undefined) setSubject(prefill.subject);
      if (prefill.message !== undefined) setMessage(prefill.message);
    } else {
      setCategory('Feedback');
      setSubject('');
      setMessage('');
    }
  }, [open, prefill, activeAccount?.email]);

  if (!open) return null;

  const myTickets = tickets
    .filter((t) =>
      activeAccount ? t.userId === activeAccount.id || t.userEmail === activeAccount.email : false
    )
    .slice(0, 5);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    setSending(true);
    try {
      await onSubmitTicket({
        userId: activeAccount?.id || 'guest',
        userName: activeAccount?.name || 'Novexa Visitor',
        userEmail: email.trim() || activeAccount?.email || 'visitor@novexa.mail',
        subject: subject.trim(),
        message: message.trim(),
        category,
      });
      setSent(true);
      setSubject('');
      setMessage('');
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-white overflow-x-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="In-App Support and Appeal Chat"
    >
      {/* Full-Screen Header with Safe Area — compact arrow icon so title fits with zero ellipsis */}
      <header className="pt-safe shrink-0 bg-white border-b border-slate-200 px-3 sm:px-5 py-3">
        <div className="max-w-2xl w-full mx-auto flex items-center gap-2.5">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back"
            className="p-2 text-[#0f172a] hover:bg-slate-100 rounded-lg active:scale-95 transition-all inline-flex items-center justify-center cursor-pointer shrink-0"
          >
            <ArrowLeft className="h-5 w-5" strokeWidth={2.2} />
          </button>
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div className="h-9 w-9 rounded-full bg-emerald-700 text-white flex items-center justify-center shrink-0 shadow-sm">
              <MessageSquarePlus className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-bold text-[15px] sm:text-lg text-[#0f172a] leading-snug">
                In-App Support / Appeal Chat
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-600 leading-tight">
                Saved directly to Novexa Store Support
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Full-Screen Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-4 py-5 pb-safe">
        <div className="max-w-2xl w-full mx-auto space-y-6">
          {sent ? (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-300 p-6 text-center space-y-3">
              <div className="mx-auto h-12 w-12 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-sm">
                <Check className="h-6 w-6" />
              </div>
              <h3 className="font-bold text-lg text-[#0f172a]">Message Sent!</h3>
              <p className="text-sm text-slate-700 leading-relaxed">
                Your message was saved into Support Tickets. Replies appear below automatically.
              </p>
              <button
                type="button"
                onClick={() => setSent(false)}
                className="emerald-btn min-h-[48px] px-6 rounded-full font-semibold text-sm mt-1 cursor-pointer"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="surface-card rounded-2xl p-4 sm:p-6 space-y-4">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-slate-600">Select Topic</p>
                <div className="flex flex-wrap gap-2">
                  {(['Feedback', 'Bug', 'Policy', 'Channel', 'Account', 'Appeal'] as const).map(
                    (cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategory(cat)}
                        className={`min-h-[42px] px-4 rounded-full text-xs font-bold cursor-pointer ${
                          category === cat ? 'emerald-btn' : 'secondary-btn'
                        }`}
                      >
                        {cat}
                      </button>
                    )
                  )}
                </div>
              </div>

              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Your Novexa Mail or email"
                className="w-full min-h-[50px] px-4 rounded-xl bg-white border border-slate-300 font-sans text-sm text-[#0f172a] focus:outline-none focus:border-emerald-600"
              />

              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Subject *"
                className="w-full min-h-[50px] px-4 rounded-xl bg-white border border-slate-300 text-sm text-[#0f172a] focus:outline-none focus:border-emerald-600"
              />

              <textarea
                required
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Describe your issue, appeal, or suggestion..."
                className="w-full p-4 rounded-xl bg-white border border-slate-300 text-sm text-[#0f172a] resize-none focus:outline-none focus:border-emerald-600"
              />

              <button
                type="submit"
                disabled={sending}
                className="emerald-btn w-full min-h-[52px] rounded-full font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Send className="h-4 w-4 shrink-0" />
                {sending ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          )}

          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 text-xs text-slate-800 space-y-1.5">
            <p className="font-bold text-sm text-[#0f172a]">Official Contact & Appeals</p>
            <p className="font-sans break-all font-medium">{SUPPORT_GMAIL}</p>
            <p className="font-sans break-all font-medium">{APPEALS_EMAIL}</p>
          </div>

          {myTickets.length > 0 && (
            <div className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-600 px-1">
                Your Support & Appeal Thread
              </p>
              {myTickets.map((t) => (
                <div
                  key={t.id}
                  className="p-4 rounded-2xl border border-slate-300 bg-white shadow-sm space-y-2"
                >
                  <div className="flex items-start justify-between gap-2 text-xs">
                    <span className="font-bold text-sm text-[#0f172a]">{t.subject}</span>
                    <span
                      className={`shrink-0 px-2.5 py-1 rounded-full font-semibold capitalize ${
                        t.status === 'replied'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-amber-500 text-white'
                      }`}
                    >
                      {t.status}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">{t.message}</p>
                  {t.reply && (
                    <p className="text-xs sm:text-sm text-emerald-900 bg-emerald-50 border border-emerald-300 rounded-xl p-3">
                      <strong>Reply:</strong> {t.reply}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* =================== Report Broken / Malicious App Modal =================== */
export function ReportAppModal({
  app,
  activeAccount,
  onClose,
  onSubmitReport,
}: {
  app: StoreApp | null;
  activeAccount: NovexaAccount | null;
  onClose: () => void;
  onSubmitReport: (input: Omit<AppReport, 'id' | 'status' | 'createdAt'>) => Promise<void>;
}) {
  const [reason, setReason] = useState<AppReport['reason']>('Broken Link');
  const [details, setDetails] = useState('');
  const [sending, setSending] = useState(false);

  if (!app) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      await onSubmitReport({
        appId: app.id,
        appName: app.name,
        channelId: app.channelId,
        channelHandle: app.channelHandle,
        reporterId: activeAccount?.id || 'guest',
        reporterEmail: activeAccount?.email || 'visitor@novexa.mail',
        reason,
        details: details.trim() || reason,
      });
      setDetails('');
      onClose();
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/45 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Report App"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 p-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-10 w-10 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
              <Flag className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-bold text-[15px] text-[#0f172a] leading-snug">Report {app.name}</h2>
              <p className="font-sans text-xs text-slate-600 leading-tight">LCC: {app.channelHandle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close report"
            className="p-2 shrink-0 text-[#0f172a] hover:bg-slate-100 rounded-lg active:scale-95 transition-all cursor-pointer"
          >
            <X className="h-5 w-5" strokeWidth={2.2} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4 pb-safe">
          <div className="flex flex-wrap gap-2">
            {(
              ['Broken Link', 'Malicious / Phishing', 'Copied / Copyright', 'Spam', 'Other'] as const
            ).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setReason(item)}
                className={`min-h-[40px] px-3.5 rounded-full text-xs font-semibold cursor-pointer ${
                  reason === item ? 'danger-btn' : 'secondary-btn'
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          <textarea
            rows={3}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Describe what is broken or unsafe..."
            className="w-full p-3.5 rounded-xl bg-white border border-slate-300 text-sm text-[#0f172a] resize-none"
          />

          <button
            type="submit"
            disabled={sending}
            className="danger-btn w-full min-h-[50px] rounded-full font-semibold text-sm cursor-pointer disabled:opacity-60"
          >
            {sending ? 'Submitting Report...' : 'Submit Report to Owner'}
          </button>
        </form>
      </div>
    </div>
  );
}
