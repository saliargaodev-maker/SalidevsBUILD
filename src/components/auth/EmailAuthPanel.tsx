import { FormEvent, useState } from 'react';
import { Eye, EyeOff, MailCheck, RefreshCw, X } from 'lucide-react';
import { AuthMode, useApp } from '../../context/AppContext';

interface EmailAuthPanelProps {
  initialMode?: AuthMode;
  title?: string;
  subtitle?: string;
  onSuccess?: () => void;
}

export function EmailAuthPanel({
  initialMode = 'signin',
  title,
  subtitle,
  onSuccess,
}: EmailAuthPanelProps) {
  const { signInWithEmail, signUpWithEmail, sendPasswordReset, signingIn } = useApp();

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function switchMode(next: AuthMode) {
    setMode(next);
    setError(null);
    setNotice(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    try {
      if (mode === 'signin') {
        await signInWithEmail(email, password);
        onSuccess?.();
      } else if (mode === 'signup') {
        if (password.length < 6) {
          setError('Password must be at least 6 characters long.');
          return;
        }
        await signUpWithEmail(displayName, email, password);
        onSuccess?.();
      } else {
        await sendPasswordReset(email);
        setNotice('Password reset link sent! Check your email inbox and spam folder.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete request.');
    }
  }

  const heading =
    title ||
    (mode === 'signin'
      ? 'Sign In'
      : mode === 'signup'
      ? 'Create Account'
      : 'Reset Password');

  const description =
    subtitle ||
    (mode === 'signin'
      ? 'Enter your email address (such as Gmail) and password to access your account.'
      : mode === 'signup'
      ? 'Register with your email and a password. We will send a verification link to your inbox.'
      : 'Enter your account email and we will send you a link to reset your password.');

  return (
    <div className="w-full text-left">
      <div className="text-center mb-6">
        <h2 className="font-display text-2xl font-bold text-[#0A0D10]">{heading}</h2>
        <p className="mt-2 text-sm text-[#55616D] leading-relaxed">{description}</p>
      </div>

      {mode !== 'reset' && (
        <div className="grid grid-cols-2 border border-[#DDD5C7] mb-5">
          <button
            type="button"
            onClick={() => switchMode('signin')}
            className={`py-2.5 text-xs font-semibold transition-colors ${
              mode === 'signin'
                ? 'bg-[#0A0D10] text-white'
                : 'bg-[#F5F2EC] text-[#39424B] hover:bg-[#E9E3D7]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => switchMode('signup')}
            className={`py-2.5 text-xs font-semibold transition-colors ${
              mode === 'signup'
                ? 'bg-[#0A0D10] text-white'
                : 'bg-[#F5F2EC] text-[#39424B] hover:bg-[#E9E3D7]'
            }`}
          >
            Create Account
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-4 px-3.5 py-2.5 bg-red-50 border border-red-200 text-xs text-red-900 leading-relaxed"
        >
          {error}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="mb-4 px-3.5 py-2.5 bg-[#EBF4F8] border border-[#B8D8E6] text-xs text-[#0E5A7A] leading-relaxed"
        >
          {notice}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === 'signup' && (
          <div>
            <label className="block text-xs font-semibold text-[#14191F] mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              required
              autoComplete="name"
              maxLength={120}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Juan Dela Cruz"
              className="w-full px-3.5 py-2.5 border border-[#DDD5C7] text-sm focus:outline-none focus:border-[#0E5A7A]"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-[#14191F] mb-1.5">
            Email Address
          </label>
          <input
            type="email"
            required
            autoComplete="email"
            maxLength={160}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@gmail.com"
            className="w-full px-3.5 py-2.5 border border-[#DDD5C7] text-sm focus:outline-none focus:border-[#0E5A7A]"
          />
        </div>

        {mode !== 'reset' && (
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-[#14191F]">Password</label>
              {mode === 'signin' && (
                <button
                  type="button"
                  onClick={() => switchMode('reset')}
                  className="text-[11px] font-semibold text-[#0E5A7A] hover:underline"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={mode === 'signup' ? 6 : 1}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'signup' ? 'At least 6 characters' : 'Enter password'}
                className="w-full pl-3.5 pr-10 py-2.5 border border-[#DDD5C7] text-sm focus:outline-none focus:border-[#0E5A7A]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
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
        )}

        <button
          type="submit"
          disabled={signingIn}
          className="w-full py-3 bg-[#0A0D10] hover:bg-[#0E5A7A] text-white text-sm font-semibold transition-colors disabled:opacity-60"
        >
          {signingIn
            ? 'Please wait...'
            : mode === 'signin'
            ? 'Sign In'
            : mode === 'signup'
            ? 'Create Account'
            : 'Send Reset Link'}
        </button>
      </form>

      {mode === 'reset' && (
        <button
          type="button"
          onClick={() => switchMode('signin')}
          className="mt-4 w-full text-center text-xs font-semibold text-[#0E5A7A] hover:underline"
        >
          Back to Sign In
        </button>
      )}
    </div>
  );
}

export function VerificationBanner() {
  const { user, resendVerificationEmail, reloadCurrentUser } = useApp();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!user || user.emailVerified) return null;

  async function handleResend() {
    setBusy(true);
    setError(null);
    try {
      await resendVerificationEmail();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not resend email.');
    } finally {
      setBusy(false);
    }
  }

  async function handleCheck() {
    setBusy(true);
    setError(null);
    try {
      await reloadCurrentUser();
    } catch {
      setError('Could not refresh verification status. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="bg-amber-50 border border-amber-200 text-amber-950 p-5 text-sm space-y-3">
      <div className="flex items-start gap-3">
        <MailCheck className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <p className="font-semibold">Verify your email address</p>
          <p className="text-xs text-amber-900 mt-1 leading-relaxed">
            We sent a verification link to <strong>{user.email}</strong>. Click the link in your
            inbox (or spam folder), then refresh below to unlock Messenger, inquiries, and account
            features.
          </p>
        </div>
      </div>
      {error && <p className="text-xs text-red-800">{error}</p>}
      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          disabled={busy}
          onClick={() => void handleCheck()}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0A0D10] hover:bg-[#0E5A7A] text-white text-xs font-semibold disabled:opacity-60"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>I&apos;ve Verified — Check Status</span>
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => void handleResend()}
          className="px-4 py-2 bg-white border border-amber-300 hover:border-amber-500 text-amber-950 text-xs font-semibold disabled:opacity-60"
        >
          Resend Verification Email
        </button>
      </div>
    </div>
  );
}

export function AuthModal() {
  const { authModalOpen, authModalMode, closeAuthModal } = useApp();
  if (!authModalOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
      onClick={closeAuthModal}
    >
      <div
        className="relative w-full max-w-md bg-white border border-[#DDD5C7] p-7 sm:p-8 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={closeAuthModal}
          aria-label="Close sign in dialog"
          className="absolute right-4 top-4 p-1.5 text-[#55616D] hover:text-[#0A0D10]"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
        <EmailAuthPanel initialMode={authModalMode} onSuccess={closeAuthModal} />
      </div>
    </div>
  );
}
