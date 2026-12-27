import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  applyActionCode,
  confirmPasswordReset,
  verifyPasswordResetCode,
} from 'firebase/auth';
import { CheckCircle2, Eye, EyeOff, KeyRound, MailCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { auth } from '../lib/firebase';
import { usePageMeta } from '../lib/format';

type ActionMode = 'resetPassword' | 'verifyEmail';

function parseActionInput(raw: string): { mode: ActionMode | null; oobCode: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { mode: null, oobCode: '' };

  if (trimmed.includes('://') || trimmed.includes('oobCode=')) {
    try {
      const normalized = trimmed.includes('://')
        ? trimmed
        : `https://example.local/?${trimmed.replace(/^\?/, '')}`;
      const url = new URL(normalized);
      const code = url.searchParams.get('oobCode') || '';
      const rawMode = url.searchParams.get('mode');
      const mode: ActionMode | null =
        rawMode === 'resetPassword' || rawMode === 'verifyEmail' ? rawMode : null;
      return { mode, oobCode: code.trim() };
    } catch {
      const match = trimmed.match(/oobCode=([^&\s]+)/);
      const modeMatch = trimmed.match(/mode=(resetPassword|verifyEmail)/);
      return {
        mode: (modeMatch?.[1] as ActionMode | undefined) || null,
        oobCode: match?.[1] ? decodeURIComponent(match[1]) : '',
      };
    }
  }

  return { mode: 'resetPassword', oobCode: trimmed };
}

function generateStrongPassword(length = 14): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*';
  const bytes = new Uint32Array(length);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

function mapActionError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  switch (code) {
    case 'auth/expired-action-code':
      return 'This link or code has expired. Request a new email and use only the newest message.';
    case 'auth/invalid-action-code':
      return 'This link or code is invalid or was already used. Request a new email and try again.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/user-disabled':
      return 'This account has been disabled.';
    default:
      return 'Could not verify this link or code. Please request a new email and try again.';
  }
}

export function AuthActionPage() {
  usePageMeta(
    'Account Action',
    'Reset your SABAI password or verify your Gmail address directly inside the site.'
  );

  const [searchParams] = useSearchParams();
  const { openAuthModal, reloadCurrentUser, user, showToast } = useApp();

  const [mode, setMode] = useState<ActionMode>('resetPassword');
  const [oobCode, setOobCode] = useState('');
  const [verifiedEmail, setVerifiedEmail] = useState('');
  const [stage, setStage] = useState<'input' | 'checking' | 'reset-form' | 'done'>('input');
  const [doneKind, setDoneKind] = useState<ActionMode>('resetPassword');
  const [pasteValue, setPasteValue] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const processedCodeRef = useRef<string | null>(null);

  const processAction = useCallback(
    async (actionMode: ActionMode | null, code: string) => {
      if (!code) {
        setError('Please paste the full link or code from your Gmail message.');
        setStage('input');
        return;
      }

      setError(null);
      setStage('checking');
      setOobCode(code);

      if (actionMode === 'verifyEmail') {
        setMode('verifyEmail');
        try {
          await applyActionCode(auth, code);
          if (auth.currentUser) {
            try {
              await reloadCurrentUser();
            } catch {
              // Non-blocking if signed out on this browser
            }
          }
          setDoneKind('verifyEmail');
          setStage('done');
          showToast('Gmail address verified!');
        } catch (err) {
          setError(mapActionError(err));
          setStage('input');
        }
        return;
      }

      setMode('resetPassword');
      try {
        const email = await verifyPasswordResetCode(auth, code);
        setVerifiedEmail(email);
        setStage('reset-form');
      } catch (err) {
        setError(mapActionError(err));
        setStage('input');
      }
    },
    [reloadCurrentUser, showToast]
  );

  useEffect(() => {
    const paramCode = searchParams.get('oobCode');
    const paramMode = searchParams.get('mode');
    if (paramCode && processedCodeRef.current !== paramCode) {
      processedCodeRef.current = paramCode;
      const parsedMode: ActionMode | null =
        paramMode === 'verifyEmail'
          ? 'verifyEmail'
          : paramMode === 'resetPassword'
          ? 'resetPassword'
          : null;
      void processAction(parsedMode, paramCode);
    }
  }, [searchParams, processAction]);

  async function handlePasteSubmit(e: FormEvent) {
    e.preventDefault();
    const parsed = parseActionInput(pasteValue);
    await processAction(parsed.mode, parsed.oobCode);
  }

  async function handlePasswordResetSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match. Please type the same password twice.');
      return;
    }
    setBusy(true);
    try {
      await confirmPasswordReset(auth, oobCode, newPassword);
      setDoneKind('resetPassword');
      setStage('done');
      showToast('Password updated! You can now sign in.');
    } catch (err) {
      setError(mapActionError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="pt-16">
      <section className="py-20 bg-[#F5F2EC] min-h-[75vh] flex items-center px-5">
        <div className="max-w-md mx-auto w-full bg-white border border-[#DDD5C7] p-8 sm:p-10">
          {stage === 'checking' ? (
            <div className="text-center py-6 space-y-3">
              <p className="text-sm font-semibold text-[#0A0D10]">
                {mode === 'verifyEmail'
                  ? 'Verifying your Gmail address...'
                  : 'Checking your reset link...'}
              </p>
              <p className="text-xs text-[#55616D]">Please wait a moment.</p>
            </div>
          ) : stage === 'done' ? (
            <div className="text-center space-y-4">
              {doneKind === 'verifyEmail' ? (
                <MailCheck className="w-11 h-11 text-[#15803D] mx-auto" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="w-11 h-11 text-[#15803D] mx-auto" aria-hidden="true" />
              )}
              <h1 className="font-display text-2xl font-bold text-[#0A0D10]">
                {doneKind === 'verifyEmail' ? 'Gmail Verified' : 'Password Updated'}
              </h1>
              <p className="text-sm text-[#55616D] leading-relaxed">
                {doneKind === 'verifyEmail'
                  ? 'Your Gmail address is now verified. You have full access to your account.'
                  : 'Your new password has been saved. You can sign in right away.'}
              </p>
              <div className="pt-2 flex flex-col gap-2.5">
                {user ? (
                  <Link
                    to="/account"
                    className="w-full py-3 bg-[#0A0D10] hover:bg-[#0E5A7A] text-white text-sm font-semibold text-center"
                  >
                    Go to My Account
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => openAuthModal('signin')}
                    className="w-full py-3 bg-[#0A0D10] hover:bg-[#0E5A7A] text-white text-sm font-semibold"
                  >
                    Sign In Now
                  </button>
                )}
              </div>
            </div>
          ) : stage === 'reset-form' ? (
            <div className="space-y-5">
              <div className="text-center">
                <KeyRound className="w-9 h-9 text-[#0E5A7A] mx-auto mb-3" aria-hidden="true" />
                <h1 className="font-display text-2xl font-bold text-[#0A0D10]">
                  Choose New Password
                </h1>
                <p className="mt-1.5 text-xs text-[#55616D]">
                  Resetting password for <strong className="text-[#0A0D10]">{verifiedEmail}</strong>
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="px-3.5 py-2.5 bg-red-50 border border-red-200 text-xs text-red-900"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handlePasswordResetSubmit} className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-[#14191F]">
                      New Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const pw = generateStrongPassword();
                        setNewPassword(pw);
                        setConfirmPassword(pw);
                        setShowPassword(true);
                      }}
                      className="text-[11px] font-semibold text-[#0E5A7A] hover:underline"
                    >
                      Generate strong password
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      className="w-full pl-3.5 pr-10 py-2.5 border border-[#DDD5C7] text-sm focus:outline-none focus:border-[#0E5A7A]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((p) => !p)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#55616D] hover:text-[#0A0D10]"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Eye className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#14191F] mb-1.5">
                    Confirm New Password
                  </label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="w-full px-3.5 py-2.5 border border-[#DDD5C7] text-sm focus:outline-none focus:border-[#0E5A7A]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-3 bg-[#0A0D10] hover:bg-[#0E5A7A] text-white text-sm font-semibold disabled:opacity-60"
                >
                  {busy ? 'Saving...' : 'Save New Password'}
                </button>
              </form>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="text-center">
                <KeyRound className="w-9 h-9 text-[#0E5A7A] mx-auto mb-3" aria-hidden="true" />
                <h1 className="font-display text-2xl font-bold text-[#0A0D10]">
                  Reset Password or Verify Gmail
                </h1>
                <p className="mt-2 text-xs text-[#55616D] leading-relaxed">
                  Paste the full link or code from your newest Gmail message to reset your password
                  or verify your Gmail address right here.
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="px-3.5 py-2.5 bg-red-50 border border-red-200 text-xs text-red-900"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handlePasteSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#14191F] mb-1.5">
                    Paste Gmail Link or Code
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={pasteValue}
                    onChange={(e) => setPasteValue(e.target.value)}
                    placeholder="Paste the full link from your email here..."
                    className="w-full px-3.5 py-2.5 border border-[#DDD5C7] text-xs font-mono focus:outline-none focus:border-[#0E5A7A]"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-3 bg-[#0A0D10] hover:bg-[#0E5A7A] text-white text-sm font-semibold"
                >
                  Continue
                </button>
              </form>

              <div className="text-center pt-1">
                <Link to="/account" className="text-xs font-semibold text-[#0E5A7A] hover:underline">
                  Back to My Account
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
