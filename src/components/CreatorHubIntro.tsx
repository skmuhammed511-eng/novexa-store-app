import {
  ArrowLeft,
  ChevronRight,
  Link2,
  PlusCircle,
  ShieldCheck,
  Store,
  UserCheck,
} from 'lucide-react';

interface CreatorHubIntroProps {
  onBack: () => void;
  onStartCreateChannel: () => void;
}

export function CreatorHubIntro({ onBack, onStartCreateChannel }: CreatorHubIntroProps) {
  return (
    <div className="max-w-lg mx-auto space-y-5 pb-6">
      {/* Compact Safe Top Row */}
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to Profile"
          className="p-2 -ml-1.5 text-[#0f172a] hover:bg-slate-100 rounded-lg active:scale-95 transition-all inline-flex items-center justify-center cursor-pointer"
        >
          <ArrowLeft className="h-5 w-5" strokeWidth={2.2} />
        </button>
        <div>
          <h1 className="text-xl font-bold text-[#0f172a] leading-tight">Creator Hub</h1>
          <p className="text-xs font-medium text-slate-500">
            Set up your profile to publish apps
          </p>
        </div>
      </div>

      {/* Hero Card */}
      <section className="rounded-2xl bg-gradient-to-br from-sky-600 via-[#0266b8] to-indigo-700 text-white p-5 sm:p-6 shadow-md space-y-3">
        <div className="h-12 w-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center">
          <Store className="h-6 w-6 text-white" />
        </div>
        <div className="space-y-1">
          <h2 className="text-lg sm:text-xl font-bold leading-snug">
            Launch Your Creator Channel on Novexa Store
          </h2>
          <p className="text-xs sm:text-sm text-sky-50/90 leading-relaxed">
            Publish your web apps and games, grow real supporters, unlock milestone badges, and
            track usage from one dedicated studio.
          </p>
        </div>
      </section>

      {/* Summary Requirement Cards */}
      <section className="space-y-3">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 px-1">
          Before You Begin
        </p>

        <div className="surface-card rounded-2xl p-4 flex items-start gap-3.5">
          <span className="h-10 w-10 rounded-xl bg-sky-50 border border-sky-200/80 text-[#0266b8] flex items-center justify-center shrink-0">
            <UserCheck className="h-5 w-5" />
          </span>
          <div className="min-w-0 space-y-0.5">
            <h3 className="text-sm font-bold text-[#0f172a]">Complete Your Channel Profile</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Choose a unique channel name, mixed-case studio handle, category, and clear logo.
              Each device can create and manage one personal creator channel.
            </p>
          </div>
        </div>

        <div className="surface-card rounded-2xl p-4 flex items-start gap-3.5">
          <span className="h-10 w-10 rounded-xl bg-indigo-50 border border-indigo-200/80 text-indigo-600 flex items-center justify-center shrink-0">
            <Link2 className="h-5 w-5" />
          </span>
          <div className="min-w-0 space-y-0.5">
            <h3 className="text-sm font-bold text-[#0f172a]">Verified HTTPS Web App Links</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              All submitted apps and games must use a live, secure <span className="font-semibold">https://</span> link with an accurate title, icon, and description.
            </p>
          </div>
        </div>

        <div className="surface-card rounded-2xl p-4 flex items-start gap-3.5">
          <span className="h-10 w-10 rounded-xl bg-emerald-50 border border-emerald-200/80 text-emerald-600 flex items-center justify-center shrink-0">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div className="min-w-0 space-y-0.5">
            <h3 className="text-sm font-bold text-[#0f172a]">Safety &amp; Community Rules</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Avoid misleading names, impersonation, or unsafe links. New submissions are reviewed
              before going live on the Store.
            </p>
          </div>
        </div>
      </section>

      {/* Primary Action */}
      <button
        type="button"
        onClick={onStartCreateChannel}
        className="install-btn w-full h-[52px] px-6 rounded-full text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
      >
        <PlusCircle className="h-4 w-4 shrink-0" />
        <span>Create a Channel</span>
        <ChevronRight className="h-4 w-4 shrink-0 opacity-85" />
      </button>
    </div>
  );
}
