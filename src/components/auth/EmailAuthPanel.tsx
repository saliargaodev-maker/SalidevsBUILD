import { FormEvent, useState } from 'react';
import { ExternalLink, Eye, EyeOff, Facebook, MessageCircle, X } from 'lucide-react';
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
  const { signInWithUsername, signUpWithUsername, signingIn, settings } = useApp();

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function switchMode(next: AuthMode) {
    setMode(next);
    setError(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    try {
      if (mode === 'signin') {
        await signInWithUsername(username, password);
        onSuccess?.();
      } else {
        if (password.length < 6) {
          setError('Password must be at least 6 characters long.');
          return;
        }
        await signUpWithUsername(displayName, username, password);
        onSuccess?.();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete request.');
    }
  }

  const heading = title || (mode === 'signin' ? 'Sign In' : 'Create Account');
  const description =
    subtitle ||
    (mode === 'signin'
      ? 'Sign in using your username and password.'
      : 'Create your account with a unique username and password.');

  return (
    <div className="w-full text-left">
      <div className="text-center mb-6">
        <h2 className="font-display text-2xl font-bold text-[#0A0D10]">{heading}</h2>
        <p className="mt-2 text-sm text-[#55616D] leading-relaxed">{description}</p>
      </div>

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

      {error && (
        <div
          role="alert"
          className="mb-4 px-3.5 py-2.5 bg-red-50 border border-red-200 text-xs text-red-900 leading-relaxed"
        >
          {error}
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
            Username
          </label>
          <input
            type="text"
            required
            autoComplete="username"
            maxLength={30}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder={mode === 'signup' ? 'juancruz_sabai (3–30 chars)' : 'Enter your username'}
            className="w-full px-3.5 py-2.5 border border-[#DDD5C7] text-sm focus:outline-none focus:border-[#0E5A7A]"
          />
          {mode === 'signup' && (
            <p className="mt-1 text-[11px] text-[#7A848E]">
              Letters, numbers, underscores (_), or dots (.) only.
            </p>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#14191F] mb-1.5">Password</label>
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

        <button
          type="submit"
          disabled={signingIn}
          className="w-full py-3 bg-[#0A0D10] hover:bg-[#0E5A7A] text-white text-sm font-semibold transition-colors disabled:opacity-60"
        >
          {signingIn
            ? 'Please wait...'
            : mode === 'signin'
            ? 'Sign In'
            : 'Create Account'}
        </button>
      </form>

      <div className="mt-5 p-4 bg-[#F5F2EC] border border-[#DDD5C7] space-y-3">
        <p className="text-xs text-[#39424B] leading-relaxed">
          <strong className="text-[#0A0D10]">Forgot your password?</strong> Message our official
          Facebook Page to request a new password reset from our team.
        </p>
        <div className="flex flex-col sm:flex-row gap-2">
          <a
            href={settings.messengerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-[#0E5A7A] hover:bg-[#09435C] text-white text-xs font-semibold transition-colors"
          >
            <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Message on Messenger</span>
            <ExternalLink className="w-3 h-3" aria-hidden="true" />
          </a>
          <a
            href={settings.facebookUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-white border border-[#DDD5C7] hover:border-[#0A0D10] text-[#0A0D10] text-xs font-semibold transition-colors"
          >
            <Facebook className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Facebook Page</span>
            <ExternalLink className="w-3 h-3" aria-hidden="true" />
          </a>
        </div>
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
