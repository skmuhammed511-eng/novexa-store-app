import { FormEvent, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  KeyRound,
  Mail,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { OWNER_EMAIL, SUPPORT_GMAIL } from '../lib/firebase';
import { novexStoreService, QUICK_SYSTEM_AVATARS } from '../services/novexStoreService';
import {
  checkReservedBrandName,
  NovexaAccount,
  RESERVED_BRAND_ERROR,
  RESERVED_BRAND_PASSWORD_WARNING,
} from '../types/store';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  savedAccounts: NovexaAccount[];
  isOwnerAuthenticated?: boolean;
  onAuthenticated: (account: NovexaAccount, openOwnerStudio?: boolean) => void;
  onToast: (msg: string) => void;
}

type AuthOption = 'menu' | 'account' | 'mail' | 'key';

function generateSecretKey(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const arr = new Uint32Array(20);
  crypto.getRandomValues(arr);
  const raw = Array.from(arr, (n) => chars[n % chars.length]).join('');
  return `${raw.slice(0, 5)}-${raw.slice(5, 10)}-${raw.slice(10, 15)}-${raw.slice(15, 20)}`;
}

function isOfficialNovexatbcIdentifier(raw: string): boolean {
  const clean = raw.trim().toLowerCase();
  return (
    clean === 'novexatbc' ||
    clean === OWNER_EMAIL.toLowerCase() ||
    clean === SUPPORT_GMAIL.toLowerCase()
  );
}

export function AuthModal({
  open,
  onClose,
  savedAccounts,
  isOwnerAuthenticated = false,
  onAuthenticated,
  onToast,
}: AuthModalProps) {
  const [mode, setMode] = useState<AuthOption>('menu');

  const [mailId, setMailId] = useState('');
  const [mailPassword, setMailPassword] = useState('');
  const [mailStp, setMailStp] = useState('');
  const [mailError, setMailError] = useState('');
  const [mailSubmitting, setMailSubmitting] = useState(false);

  const [keyStep, setKeyStep] = useState<1 | 2 | 3>(1);
  const [keyHandle, setKeyHandle] = useState('');
  const [keySixId, setKeySixId] = useState('');
  const [keyError, setKeyError] = useState('');
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [keyStp, setKeyStp] = useState('');

  const secretKey = useMemo(() => generateSecretKey(), [mode, keyHandle, keySixId]);
  const isOfficialAccount = useMemo(() => isOfficialNovexatbcIdentifier(mailId), [mailId]);

  if (!open) return null;

  const resetAndClose = () => {
    setMode('menu');
    setKeyStep(1);
    setMailError('');
    setMailPassword('');
    setMailStp('');
    setKeyError('');
    setCopiedSecret(false);
    setKeyStp('');
    onClose();
  };

  const handleMailSignIn = async (e: FormEvent) => {
    e.preventDefault();
    setMailError('');
    const rawId = mailId.trim();
    if (!rawId) {
      setMailError('Enter your ID / Email.');
      return;
    }

    // Official novexatbc account: verify password via Firebase Auth & skip STP Code completely
    if (isOfficialNovexatbcIdentifier(rawId)) {
      if (!mailPassword) {
        setMailError('Password is required.');
        return;
      }
      setMailSubmitting(true);
      try {
        const verifiedEmail = await novexStoreService.signInOfficialAccountWithFirebaseAuth(
          rawId,
          mailPassword
        );
        const account: NovexaAccount = {
          id: 'NOVEXATBC',
          name: 'Novexa Official',
          handle: '@NovexaTBC',
          email: verifiedEmail,
          authMethod: 'novexa-mail',
          avatarUrl: '',
          avatarGradient: 'from-indigo-600 to-blue-700',
          country: 'Global',
        };
        onAuthenticated(account, true);
        onToast('Owner Studio unlocked!');
        resetAndClose();
      } catch {
        setMailError('Incorrect email or password.');
      } finally {
        setMailSubmitting(false);
      }
      return;
    }

    // All other accounts: require valid ID / Email, Password, and STP Code
    const isFullEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawId);
    const idClean = rawId.toUpperCase();
    const isEightCharId = /^[A-Z0-9]{8}$/.test(idClean);

    if (!isFullEmail && !isEightCharId) {
      setMailError('Enter a valid email or 8-character ID.');
      return;
    }
    if (mailPassword.trim().length < 4) {
      setMailError('Password is required.');
      return;
    }
    if (mailStp.trim().length < 4) {
      setMailError('STP Code is required for login.');
      return;
    }

    const finalEmail = isFullEmail ? rawId.toLowerCase() : `${idClean}@novexa.mail`;
    const accountId = isFullEmail
      ? rawId.split('@')[0].toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || 'NVXUSER1'
      : idClean;

    const account: NovexaAccount = {
      id: accountId,
      name: `Novexa ${accountId.slice(0, 4)}`,
      handle: `@Novexa${accountId.slice(0, 4)}`,
      email: finalEmail,
      authMethod: 'novexa-mail',
      avatarUrl: '',
      avatarGradient: 'from-sky-600 to-indigo-700',
      country: 'Bangladesh',
    };
    onAuthenticated(account);
    onToast(`Signed in as ${account.email}`);
    resetAndClose();
  };

  const handleKeyStep1 = (e: FormEvent) => {
    e.preventDefault();
    setKeyError('');
    const cleanHandle = keyHandle.trim();
    if (!cleanHandle || /\s/.test(cleanHandle)) {
      setKeyError('Handle cannot be empty or contain spaces.');
      return;
    }
    if (!isOwnerAuthenticated && checkReservedBrandName(cleanHandle)) {
      setKeyError(RESERVED_BRAND_ERROR);
      return;
    }
    const cleanId = keySixId.trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(cleanId)) {
      setKeyError('Enter a valid 6-character alphanumeric ID.');
      return;
    }
    setKeyStep(2);
  };

  const handleCopySecret = async () => {
    try {
      await navigator.clipboard.writeText(secretKey);
    } catch {
      // silent
    }
    setCopiedSecret(true);
    onToast('Link Copied!');
  };

  const handleKeyStep3 = (e: FormEvent) => {
    e.preventDefault();
    setKeyError('');
    if (!/^\d{6}$/.test(keyStp.trim())) {
      setKeyError('Enter the exact 6-digit STP Code.');
      return;
    }
    const cleanHandle = keyHandle.trim();
    const account: NovexaAccount = {
      id: keySixId.trim().toUpperCase(),
      name: cleanHandle,
      handle: `@${cleanHandle}`,
      email: `${cleanHandle}@novexa.key`,
      authMethod: 'novexa-key',
      avatarUrl: '',
      avatarGradient: 'from-amber-500 to-orange-600',
      country: 'Bangladesh',
    };
    onAuthenticated(account);
    onToast(`Signed in as ${account.email}`);
    resetAndClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Novexa Sign In"
      onClick={resetAndClose}
    >
      <div
        className="w-full sm:max-w-md max-h-[90dvh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 px-4 py-3.5 border-b border-slate-200">
          <div className="flex items-center gap-2 min-w-0">
            {mode !== 'menu' && (
              <button
                type="button"
                onClick={() => {
                  setMailError('');
                  setKeyError('');
                  if (mode === 'key' && keyStep > 1) setKeyStep((s) => (s - 1) as 1 | 2);
                  else setMode('menu');
                }}
                aria-label="Go back"
                className="p-2 shrink-0 text-[#0f172a] hover:bg-slate-100 rounded-lg active:scale-95 transition-all inline-flex items-center justify-center cursor-pointer"
              >
                <ArrowLeft className="h-5 w-5" strokeWidth={2.2} />
              </button>
            )}
            <h2 className="font-bold text-base sm:text-lg text-[#0f172a] leading-snug">
              {mode === 'menu' && 'Sign in to Novexa Store'}
              {mode === 'account' && 'Novexa Account Switcher'}
              {mode === 'mail' && 'Sign in with Novexa Mail'}
              {mode === 'key' && `Novexa Key — Step ${keyStep} of 3`}
            </h2>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close sign in"
            className="p-2 shrink-0 text-[#0f172a] hover:bg-slate-100 rounded-lg active:scale-95 transition-all inline-flex items-center justify-center cursor-pointer"
          >
            <X className="h-5 w-5" strokeWidth={2.2} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4 pb-safe">
          {mode === 'menu' && (
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => setMode('account')}
                className="w-full min-h-[68px] p-4 rounded-2xl secondary-btn border-[#0284c7]/45 flex items-center gap-3.5 text-left cursor-pointer"
              >
                <div className="h-11 w-11 rounded-full bg-[#0266b8] text-white flex items-center justify-center shrink-0">
                  <UserCheck className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-sm text-[#0f172a]">
                    Sign in with Novexa Account
                  </p>
                  <p className="text-xs text-slate-600">
                    1-Tap Switcher or quick guest/system avatar
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setMode('mail')}
                className="w-full min-h-[68px] p-4 rounded-2xl secondary-btn flex items-center gap-3.5 text-left cursor-pointer"
              >
                <div className="h-11 w-11 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0">
                  <Mail className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-sm text-[#0f172a]">Sign in with Novexa Mail</p>
                  <p className="text-xs text-slate-600">
                    ID / Email · Password + STP Code
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setKeyStep(1);
                  setMode('key');
                }}
                className="w-full min-h-[68px] p-4 rounded-2xl secondary-btn flex items-center gap-3.5 text-left cursor-pointer"
              >
                <div className="h-11 w-11 rounded-full bg-amber-500 text-white flex items-center justify-center shrink-0">
                  <KeyRound className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-sm text-[#0f172a]">Sign in with Novexa Key</p>
                  <p className="text-xs text-slate-600">
                    3-Step Flow · Secret Key + STP Code
                  </p>
                </div>
              </button>
            </div>
          )}

          {mode === 'account' && (
            <div className="space-y-4">
              {savedAccounts.filter((acc) => acc.id !== 'NOVEXATBC' || isOwnerAuthenticated).length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-500">Saved Accounts (1-Tap)</p>
                  {savedAccounts
                    .filter((acc) => acc.id !== 'NOVEXATBC' || isOwnerAuthenticated)
                    .map((acc) => (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => {
                        onAuthenticated(acc);
                        onToast(`Signed in as ${acc.name}`);
                        resetAndClose();
                      }}
                      className="w-full min-h-[64px] p-3.5 rounded-2xl secondary-btn flex items-center justify-between gap-3 text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`h-11 w-11 rounded-full overflow-hidden bg-gradient-to-br ${acc.avatarGradient} text-white font-bold text-base flex items-center justify-center shrink-0`}
                        >
                          {acc.avatarUrl ? (
                            <img src={acc.avatarUrl} alt={acc.name} className="h-full w-full object-cover" />
                          ) : (
                            acc.name.slice(0, 1).toUpperCase()
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-[#0f172a] truncate">{acc.name}</p>
                          <p className="font-sans text-xs text-slate-500 truncate tabular-nums">
                            {acc.id} · {acc.email}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-[#0284c7]">Tap</span>
                    </button>
                  ))}
                </div>
              )}

              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-500">
                  Quick Guest / System Avatar (No account yet)
                </p>
                {QUICK_SYSTEM_AVATARS.map((acc) => (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => {
                      onAuthenticated(acc);
                      onToast(`Signed in as ${acc.name}`);
                      resetAndClose();
                    }}
                    className="w-full min-h-[60px] p-3.5 rounded-2xl secondary-btn flex items-center justify-between gap-3 text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`h-10 w-10 rounded-full bg-gradient-to-br ${acc.avatarGradient} text-white font-bold text-base flex items-center justify-center shrink-0`}
                      >
                        {acc.name.slice(0, 1).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-[#0f172a] truncate">{acc.name}</p>
                        <p className="font-sans text-xs text-slate-500 truncate tabular-nums">
                          ID: {acc.id}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-emerald-700">Use</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {mode === 'mail' && (
            <form onSubmit={(e) => void handleMailSignIn(e)} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="auth-id-email" className="text-xs font-semibold text-[#0f172a]">
                  ID / Email
                </label>
                <input
                  id="auth-id-email"
                  type="text"
                  required
                  value={mailId}
                  onChange={(e) => setMailId(e.target.value)}
                  placeholder="AB12CD34 or name@novexa.mail"
                  className="w-full min-h-[50px] px-4 rounded-xl border border-slate-300 bg-white font-sans text-sm text-[#0f172a] focus:outline-none focus:border-[#0284c7]"
                />
                {!mailId.includes('@') && !isOfficialAccount && (
                  <p className="text-[11px] text-slate-500">
                    8-character ID automatically signs in as @novexa.mail.
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="auth-password" className="text-xs font-semibold text-[#0f172a]">
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  value={mailPassword}
                  onChange={(e) => setMailPassword(e.target.value)}
                  placeholder="Enter password *"
                  className="w-full min-h-[50px] px-4 rounded-xl border border-slate-300 bg-white font-sans text-sm text-[#0f172a] focus:outline-none focus:border-[#0284c7]"
                />
                {!isOfficialAccount && mailPassword.length > 0 && checkReservedBrandName(mailPassword) && (
                  <p className="text-[11px] font-medium text-amber-700 leading-snug pt-0.5">
                    {RESERVED_BRAND_PASSWORD_WARNING}
                  </p>
                )}
              </div>

              {!isOfficialAccount && (
                <div className="space-y-1.5">
                  <label htmlFor="auth-stp-code" className="text-xs font-semibold text-[#0f172a]">
                    STP Code
                  </label>
                  <input
                    id="auth-stp-code"
                    type="text"
                    required
                    value={mailStp}
                    onChange={(e) => setMailStp(e.target.value.trim())}
                    placeholder="Enter STP Code *"
                    className="w-full min-h-[50px] px-4 rounded-xl border border-slate-300 bg-white font-sans text-sm text-[#0f172a] tabular-nums focus:outline-none focus:border-[#0284c7]"
                  />
                </div>
              )}

              {mailError && <p className="text-xs font-semibold text-red-600">{mailError}</p>}

              <button
                type="submit"
                disabled={mailSubmitting}
                className="autoplay-btn w-full min-h-[52px] rounded-full font-semibold text-sm shadow-sm cursor-pointer disabled:opacity-60"
              >
                {mailSubmitting ? 'Verifying...' : 'Sign in with Novexa Mail'}
              </button>
            </form>
          )}

          {mode === 'key' && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-2">
                {[1, 2, 3].map((step) => (
                  <div
                    key={step}
                    className={`h-1.5 rounded-full ${keyStep >= step ? 'bg-amber-500' : 'bg-slate-200'}`}
                  />
                ))}
              </div>

              {keyStep === 1 && (
                <form onSubmit={handleKeyStep1} className="space-y-4">
                  <div className="flex items-center rounded-xl overflow-hidden border border-slate-300 bg-white">
                    <input
                      type="text"
                      required
                      value={keyHandle}
                      onChange={(e) => setKeyHandle(e.target.value.replace(/\s/g, ''))}
                      placeholder="handle"
                      className="flex-1 min-h-[50px] px-4 bg-transparent font-sans text-sm text-[#0f172a] focus:outline-none"
                    />
                    <span className="px-3.5 text-xs font-sans font-semibold text-amber-800 bg-amber-50 border-l border-slate-200 min-h-[50px] flex items-center shrink-0">
                      @novexa.key
                    </span>
                  </div>

                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={keySixId}
                    onChange={(e) =>
                      setKeySixId(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))
                    }
                    placeholder="6-Character ID"
                    className="w-full min-h-[50px] px-4 rounded-xl border border-slate-300 bg-white font-sans text-sm tracking-wider text-[#0f172a] tabular-nums"
                  />

                  {keyError && <p className="text-xs font-semibold text-red-600">{keyError}</p>}

                  <button
                    type="submit"
                    className="w-full min-h-[52px] rounded-full bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-105 border border-amber-600/60 text-white font-semibold text-sm shadow-md transition-all active:scale-95 cursor-pointer"
                  >
                    Generate Secret Key
                  </button>
                </form>
              )}

              {keyStep === 2 && (
                <div className="space-y-4">
                  <p className="text-sm text-slate-700">Copy this Secret Key to use inside Novexa Key:</p>
                  <div className="p-4 rounded-xl bg-slate-900 border border-amber-400 text-center">
                    <p className="font-sans text-base font-bold text-amber-300 tracking-wide break-all select-all tabular-nums">
                      {secretKey}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopySecret()}
                    className="dark-btn w-full min-h-[48px] rounded-full font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {copiedSecret ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    {copiedSecret ? 'Copied!' : 'Copy Secret Key'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setKeyStep(3)}
                    className="w-full min-h-[52px] rounded-full bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-105 border border-amber-600/60 text-white font-semibold text-sm shadow-md transition-all active:scale-95 cursor-pointer"
                  >
                    Continue to STP Code
                  </button>
                </div>
              )}

              {keyStep === 3 && (
                <form onSubmit={handleKeyStep3} className="space-y-4">
                  <p className="flex items-center gap-2 text-xs text-slate-700">
                    <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                    Enter the 6-digit STP Code to finish sign-in.
                  </p>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={keyStp}
                    onChange={(e) => setKeyStp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="STP Code (6 digits)"
                    className="w-full min-h-[54px] text-center font-sans font-semibold text-xl tracking-[0.25em] rounded-xl border border-slate-300 bg-white text-[#0f172a] tabular-nums"
                  />
                  {keyError && <p className="text-xs font-semibold text-red-600">{keyError}</p>}
                  <button
                    type="submit"
                    className="emerald-btn w-full min-h-[52px] rounded-full font-semibold text-sm cursor-pointer"
                  >
                    Verify STP & Sign In
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
