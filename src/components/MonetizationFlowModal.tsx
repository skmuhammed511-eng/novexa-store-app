import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import {
  areAllGuidelinesViolated,
  Channel,
  getEffectiveChannelAgeViolation,
  getEffectiveGuidelineState,
  GUIDELINE_LABELS,
} from '../types/store';
import { MonetizedBadge } from './BadgeSvg';
import { ConfettiBurst } from './ConfettiBurst';

interface MonetizationFlowModalProps {
  open: boolean;
  channel: Channel;
  allCriteriaMet: boolean;
  isCompanyDtc: boolean;
  onClose: () => void;
  onConfirmJoin: (channelId: string) => Promise<void>;
  onBackToChannel: (channelId: string) => void;
}

type FlowStep = 1 | 2 | 'success';

function playPartnerSuccessChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
    const start = ctx.currentTime + 0.04;

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start + idx * 0.09);

      gain.gain.setValueAtTime(0.0001, start + idx * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.14, start + idx * 0.09 + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + idx * 0.09 + 0.42);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start + idx * 0.09);
      osc.stop(start + idx * 0.09 + 0.45);
    });

    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 1200);
  } catch {
    // Gracefully ignore blocked/unsupported Web Audio
  }
}

export function MonetizationFlowModal({
  open,
  channel,
  allCriteriaMet,
  isCompanyDtc,
  onClose,
  onConfirmJoin,
  onBackToChannel,
}: MonetizationFlowModalProps) {
  const [step, setStep] = useState<FlowStep>(1);
  const [secondsLeft, setSecondsLeft] = useState(6);
  const [scrolledToBottom, setScrolledToBottom] = useState(false);
  const [joining, setJoining] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setStep(1);
    setSecondsLeft(6);
    setScrolledToBottom(false);
    setJoining(false);
    setErrorMsg('');
  }, [open, channel.id]);

  useEffect(() => {
    if (!open || step !== 1 || secondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [open, step, secondsLeft]);

  if (!open) return null;

  const canContinueStep1 = secondsLeft === 0 || scrolledToBottom;
  const sixViolated = !isCompanyDtc && areAllGuidelinesViolated(channel.guidelines, channel);
  const underageBlocked = !isCompanyDtc && getEffectiveChannelAgeViolation(channel);
  const canJoinPartner = allCriteriaMet && !sixViolated && !underageBlocked;

  const handleStep1Scroll = () => {
    const el = scrollContainerRef.current;
    if (!el || scrolledToBottom) return;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 24) {
      setScrolledToBottom(true);
    }
  };

  const handleJoinPartnerProgram = async () => {
    setErrorMsg('');
    if (!canJoinPartner) {
      setErrorMsg(
        sixViolated
          ? 'Monetization is blocked because all 6 Community Guidelines are violated.'
          : underageBlocked
            ? 'Monetization is blocked: Minimum Age Requirement (15+) is not met.'
            : 'Complete all eligibility requirements before joining.'
      );
      return;
    }
    setJoining(true);
    try {
      await onConfirmJoin(channel.id);
      setStep('success');
      playPartnerSuccessChime();
    } catch {
      setErrorMsg('Could not activate Partner Program right now. Please try again.');
    } finally {
      setJoining(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[75] flex flex-col bg-slate-50 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Partner Program Onboarding"
    >
      {step === 'success' && <ConfettiBurst />}

      {/* Header (Steps 1 & 2) */}
      {step !== 'success' && (
        <header className="pt-header-safe pb-3 px-4 bg-white border-b border-slate-200 shrink-0">
          <div className="max-w-lg mx-auto flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => (step === 2 ? setStep(1) : onClose())}
              aria-label="Go back"
              className="h-9 w-9 -ml-1.5 rounded-lg text-[#0f172a] hover:bg-slate-100 active:scale-95 transition-all inline-flex items-center justify-center shrink-0 cursor-pointer"
            >
              <ArrowLeft className="h-5 w-5" strokeWidth={2.2} />
            </button>
            <div className="min-w-0">
              <h2 className="font-bold text-base sm:text-lg text-[#0f172a] leading-tight truncate">
                {step === 1 ? 'Claim Badge & Earning Opportunity' : 'Join Partner Program'}
              </h2>
              <p className="text-[11px] font-semibold text-[#0266b8]">
                Step {step} of 2 · {channel.name}
              </p>
            </div>
          </div>
          <div className="max-w-lg mx-auto grid grid-cols-2 gap-2 mt-3">
            <div className="h-1.5 rounded-full bg-[#0266b8]" />
            <div className={`h-1.5 rounded-full ${step === 2 ? 'bg-[#0266b8]' : 'bg-slate-200'}`} />
          </div>
        </header>
      )}

      {/* Scrollable Body */}
      {step === 1 && (
        <>
          <div
            ref={scrollContainerRef}
            onScroll={handleStep1Scroll}
            className="flex-1 overflow-y-auto thin-scrollbar px-4 py-5"
          >
            <div className="max-w-lg mx-auto space-y-5 pb-6">
              {/* Hero Monetization Badge Preview */}
              <div className="rounded-2xl bg-gradient-to-br from-emerald-600 via-teal-600 to-emerald-800 text-white p-6 text-center shadow-md space-y-3">
                <div className="mx-auto h-24 w-24 rounded-full bg-white/15 ring-4 ring-amber-300/70 flex items-center justify-center shadow-lg">
                  <MonetizedBadge size={76} />
                </div>
                <div className="space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-100">
                    Official Partner Recognition
                  </p>
                  <h3 className="text-xl font-bold text-white leading-snug">
                    Claim Badge &amp; Earning Opportunity
                  </h3>
                  <p className="text-xs sm:text-sm text-emerald-50/90 leading-relaxed">
                    Review the benefits and responsibilities below before joining the Partner
                    Program for <strong>{channel.name}</strong>.
                  </p>
                </div>
              </div>

              {/* 4 Benefit & Compliance Cards */}
              <div className="space-y-3">
                <div className="surface-card rounded-2xl p-4 flex items-start gap-3.5">
                  <span className="h-10 w-10 rounded-xl bg-amber-50 border border-amber-200/80 text-amber-600 flex items-center justify-center shrink-0">
                    <BadgeCheck className="h-5 w-5" />
                  </span>
                  <div className="space-y-0.5 min-w-0">
                    <h4 className="text-sm font-bold text-[#0f172a]">
                      Verified Monetization Badge on Your Header
                    </h4>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Display the exclusive gold-crowned <strong>M</strong> badge beside your
                      channel name across Store cards, search results, and your channel header.
                    </p>
                  </div>
                </div>

                <div className="surface-card rounded-2xl p-4 flex items-start gap-3.5">
                  <span className="h-10 w-10 rounded-xl bg-emerald-50 border border-emerald-200/80 text-emerald-600 flex items-center justify-center shrink-0">
                    <Wallet className="h-5 w-5" />
                  </span>
                  <div className="space-y-0.5 min-w-0">
                    <h4 className="text-sm font-bold text-[#0f172a]">
                      Earning Opportunities &amp; Partner Eligibility
                    </h4>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Unlock Partner Program status to qualify for future creator earnings, featured
                      visibility, and supporter perks as your web apps grow.
                    </p>
                  </div>
                </div>

                <div className="surface-card rounded-2xl p-4 flex items-start gap-3.5">
                  <span className="h-10 w-10 rounded-xl bg-sky-50 border border-sky-200/80 text-[#0266b8] flex items-center justify-center shrink-0">
                    <Users className="h-5 w-5" />
                  </span>
                  <div className="space-y-0.5 min-w-0">
                    <h4 className="text-sm font-bold text-[#0f172a]">
                      Unlock the Join Button &amp; Joiners Community Tab
                    </h4>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Viewers visiting your channel can tap <strong>Join</strong> to appear inside
                      your dedicated <strong>Joiners</strong> tab alongside your regular support
                      button.
                    </p>
                  </div>
                </div>

                <div className="surface-card rounded-2xl p-4 flex items-start gap-3.5">
                  <span className="h-10 w-10 rounded-xl bg-indigo-50 border border-indigo-200/80 text-indigo-600 flex items-center justify-center shrink-0">
                    <ShieldCheck className="h-5 w-5" />
                  </span>
                  <div className="space-y-0.5 min-w-0">
                    <h4 className="text-sm font-bold text-[#0f172a]">
                      Ongoing Compliance with 6 Community Guidelines
                    </h4>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Keep your channel free from spam, malicious links, copied apps, and safety or
                      age violations. Severe 6/6 guideline violations block eligibility and trigger
                      review.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Step 1 Sticky Footer with Read/Wait Gate */}
          <div className="px-4 pt-3 pb-drawer-safe bg-white border-t border-slate-200 shrink-0">
            <div className="max-w-lg mx-auto space-y-2">
              <p className="text-center text-xs font-semibold text-slate-500 tabular-nums">
                {canContinueStep1
                  ? 'Ready to continue'
                  : `Read above to continue (${secondsLeft}s)...`}
              </p>
              <button
                type="button"
                disabled={!canContinueStep1}
                onClick={() => setStep(2)}
                className={`install-btn w-full h-[50px] px-6 rounded-full text-sm font-semibold inline-flex items-center justify-center transition-all ${
                  canContinueStep1
                    ? 'opacity-100 cursor-pointer'
                    : 'opacity-45 cursor-not-allowed'
                }`}
              >
                Continue
              </button>
            </div>
          </div>
        </>
      )}

      {step === 2 && (
        <>
          <div className="flex-1 overflow-y-auto thin-scrollbar px-4 py-5">
            <div className="max-w-lg mx-auto space-y-4 pb-6">
              <div className="surface-card rounded-2xl p-5 space-y-4">
                <div className="flex items-center gap-3">
                  <MonetizedBadge size={44} />
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-[#0f172a] leading-snug">
                      Eligibility &amp; Guidelines Summary
                    </h3>
                    <p className="text-xs text-slate-600">
                      All requirements verified for <strong>{channel.name}</strong>
                    </p>
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-100">
                  {[
                    '300+ channel supporters goal fulfilled',
                    '1,000 unique or 3,000 total Auto Plays fulfilled',
                    '20 hours (1,200 min) usage time fulfilled',
                  ].map((label) => (
                    <div
                      key={label}
                      className="flex items-center gap-2.5 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200/80"
                    >
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      <span className="text-xs font-semibold text-emerald-950">{label}</span>
                    </div>
                  ))}
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    6 Community Guidelines
                  </p>
                  {GUIDELINE_LABELS.map((item) => {
                    const violated = !isCompanyDtc && getEffectiveGuidelineState(channel, item.key) !== 'none';
                    return (
                      <div
                        key={item.key}
                        className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs font-semibold ${
                          violated
                            ? 'bg-rose-50 border-rose-200 text-rose-800'
                            : 'bg-slate-50 border-slate-200 text-[#0f172a]'
                        }`}
                      >
                        <span className="truncate">{item.label}</span>
                        <span
                          className={`inline-flex items-center gap-1 shrink-0 ${
                            violated ? 'text-rose-600' : 'text-emerald-600'
                          }`}
                        >
                          <Check className="h-3.5 w-3.5 stroke-[2.6]" />
                          {violated ? 'Flagged' : 'Clean'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl bg-sky-50 border border-sky-200/80 p-4 text-xs text-slate-700 leading-relaxed space-y-1">
                <p className="font-bold text-[#0f172a] flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-[#0266b8]" />
                  Partner Program Agreement
                </p>
                <p>
                  By joining the Partner Program, you agree to keep published apps safe, original,
                  and aligned with all 6 Community Guidelines. Your monetization badge,{' '}
                  <strong>Join</strong> button, and <strong>Joiners</strong> tab will activate right
                  away.
                </p>
              </div>

              {errorMsg && (
                <p className="text-xs font-semibold text-rose-600 text-center px-2">{errorMsg}</p>
              )}
            </div>
          </div>

          <div className="px-4 pt-3 pb-drawer-safe bg-white border-t border-slate-200 shrink-0">
            <div className="max-w-lg mx-auto">
              <button
                type="button"
                disabled={joining || !canJoinPartner}
                onClick={() => void handleJoinPartnerProgram()}
                className={`emerald-btn w-full h-[52px] px-6 rounded-full text-sm font-semibold inline-flex items-center justify-center gap-2 ${
                  joining || !canJoinPartner
                    ? 'opacity-50 cursor-not-allowed'
                    : 'cursor-pointer'
                }`}
              >
                <Sparkles className="h-4 w-4 shrink-0" />
                {joining ? 'Activating Partner Program...' : 'Join Partner Program'}
              </button>
            </div>
          </div>
        </>
      )}

      {step === 'success' && (
        <div className="flex-1 flex flex-col items-center justify-center px-6 py-10 pb-drawer-safe pt-header-safe text-center bg-gradient-to-b from-emerald-50 via-white to-sky-50">
          <div className="max-w-sm w-full space-y-6">
            <div className="relative mx-auto h-28 w-28 flex items-center justify-center">
              <div className="absolute inset-0 rounded-full bg-emerald-200/60 animate-ping" />
              <div className="relative h-24 w-24 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-xl flex items-center justify-center animate-pop-check ring-4 ring-white">
                <Check className="h-12 w-12 stroke-[3.2]" />
              </div>
            </div>

            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-emerald-200 shadow-sm">
                <MonetizedBadge size={24} />
                <span className="text-xs font-bold text-emerald-700">Partner Badge Unlocked</span>
              </div>
              <h2 className="text-2xl font-bold text-[#0f172a] leading-snug pt-1">
                Congratulations!
              </h2>
              <p className="text-sm text-slate-700 leading-relaxed">
                Congratulations! Your channel has joined the Partner Program. Your{' '}
                <strong>M</strong> badge, <strong>Join</strong> button, and{' '}
                <strong>Joiners</strong> tab are now live on <strong>{channel.name}</strong>.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onBackToChannel(channel.id)}
              className="autoplay-btn w-full h-[52px] px-6 rounded-full text-sm font-semibold inline-flex items-center justify-center cursor-pointer"
            >
              Back to Channel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
