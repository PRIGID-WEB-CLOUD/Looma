import { useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { ThemeMode, UserProfile } from '../types/social';
import {
  hasRequiredAccountConsent,
  validateAccountCreationConsent,
  type AccountConsentState,
  type ConsentAuthMethod,
  type LegalDocId,
} from '../utils/legalLogic';
import { validatePasswordResetEmail } from '../utils/socialLogic';
import { Avatar } from './Avatar';
import { LoomaLogoMark } from './LoomaLogo';

export type AuthMode = 'signin' | 'signup';

interface AuthViewProps {
  initialMode?: AuthMode;
  mode?: AuthMode;
  onModeChange?: (mode: AuthMode) => void;
  consent?: AccountConsentState;
  onConsentChange?: (next: AccountConsentState) => void;
  onOpenLegal?: (docId: LegalDocId) => void;
  profile: UserProfile;
  firebaseUser: User | null;
  authLoading: boolean;
  authError: string | null;
  theme?: ThemeMode;
  onSetTheme?: (theme: ThemeMode) => void;
  onLoginGoogle: (options?: {
    isSignup?: boolean;
    consent?: AccountConsentState;
  }) => Promise<void>;
  onLoginApple: (options?: {
    isSignup?: boolean;
    consent?: AccountConsentState;
  }) => Promise<void>;
  onLoginEmail: (email: string, pass: string) => Promise<void>;
  onSignupEmail: (
    email: string,
    pass: string,
    name: string,
    consent?: AccountConsentState
  ) => Promise<void>;
  onResendVerification?: () => Promise<void>;
  onCheckVerified?: () => Promise<boolean>;
  onSendPasswordReset?: (email: string) => Promise<void>;
  onLogout: () => Promise<void>;
  onContinueAuthenticated: () => void;
  protectedRedirectNotice?: string | null;
  registrationsOpen?: boolean;
  maintenanceMode?: boolean;
}

function GoogleMark() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

function AppleMark() {
  return (
    <svg className="w-4 h-4 shrink-0 fill-current" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 5.15c.57-.69 0.96-1.65.86-2.61-.84.04-1.85.56-2.45 1.25-.53.6-1 1.58-.87 2.54.94.07 1.89-.48 2.46-1.18z" />
    </svg>
  );
}

export function AuthView({
  initialMode = 'signin',
  mode: controlledMode,
  onModeChange,
  consent: controlledConsent,
  onConsentChange,
  onOpenLegal,
  profile,
  firebaseUser,
  authLoading,
  authError,
  onLoginGoogle,
  onLoginApple,
  onLoginEmail,
  onSignupEmail,
  onResendVerification,
  onCheckVerified,
  onSendPasswordReset,
  onLogout,
  onContinueAuthenticated,
  protectedRedirectNotice = null,
  registrationsOpen = true,
  maintenanceMode = false,
}: AuthViewProps) {
  const [internalMode, setInternalMode] = useState<AuthMode>(initialMode);
  const [useEmailForm, setUseEmailForm] = useState(false);
  const [showPasswordReset, setShowPasswordReset] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSending, setResetSending] = useState(false);
  const [resetNotice, setResetNotice] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [internalConsent, setInternalConsent] = useState<AccountConsentState>({
    termsAccepted: false,
    privacyAccepted: false,
  });
  const [consentErrorHighlight, setConsentErrorHighlight] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [verificationNotice, setVerificationNotice] = useState<string | null>(null);

  const termsCheckboxRef = useRef<HTMLInputElement | null>(null);
  const privacyCheckboxRef = useRef<HTMLInputElement | null>(null);

  const mode = controlledMode ?? internalMode;
  const activeConsent = controlledConsent ?? internalConsent;
  const isConsentReady = hasRequiredAccountConsent(activeConsent);

  const setConsentState = (next: AccountConsentState) => {
    if (onConsentChange) {
      onConsentChange(next);
    } else {
      setInternalConsent(next);
    }
    if (hasRequiredAccountConsent(next)) {
      setConsentErrorHighlight(false);
      setLocalError(null);
    }
  };

  const switchMode = (nextMode: AuthMode) => {
    if (onModeChange) {
      onModeChange(nextMode);
    } else {
      setInternalMode(nextMode);
    }
    setLocalError(null);
    setConsentErrorHighlight(false);
    setVerificationNotice(null);
    setShowPasswordReset(false);
    setResetNotice(null);
  };

  const openLegal = (docId: LegalDocId) => {
    if (onOpenLegal) {
      onOpenLegal(docId);
      return;
    }
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', `/${docId}`);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  };

  const isSignIn = mode === 'signin';
  const displayError = localError || authError;

  const ensureConsentBeforeAuth = (authMethod: ConsentAuthMethod): boolean => {
    const check = validateAccountCreationConsent({
      mode,
      authMethod,
      consent: activeConsent,
    });
    if (!check.allowed) {
      setConsentErrorHighlight(true);
      setLocalError(
        check.error ||
          'Please accept the Terms & Conditions and Privacy Policy before creating your account.'
      );
      if (!activeConsent.termsAccepted) {
        termsCheckboxRef.current?.focus();
      } else if (!activeConsent.privacyAccepted) {
        privacyCheckboxRef.current?.focus();
      }
      return false;
    }
    setConsentErrorHighlight(false);
    return true;
  };

  const handleGoogleAction = async () => {
    setLocalError(null);
    if (!isSignIn && !registrationsOpen) {
      setLocalError('New registrations are currently paused by administrators.');
      return;
    }
    if (!ensureConsentBeforeAuth('google')) return;
    try {
      await onLoginGoogle({
        isSignup: !isSignIn,
        consent: activeConsent,
      });
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : 'Google authentication failed.'
      );
    }
  };

  const handleAppleAction = async () => {
    setLocalError(null);
    if (!isSignIn && !registrationsOpen) {
      setLocalError('New registrations are currently paused by administrators.');
      return;
    }
    if (!ensureConsentBeforeAuth('apple')) return;
    try {
      await onLoginApple({
        isSignup: !isSignIn,
        consent: activeConsent,
      });
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : 'Apple authentication failed.'
      );
    }
  };

  const handleEmailSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    if (!isSignIn && !registrationsOpen) {
      setLocalError('New registrations are currently paused by administrators.');
      return;
    }
    const cleanEmail = email.trim();
    if (!isSignIn && !displayName.trim()) {
      setLocalError('Enter your display name to sign up.');
      return;
    }
    if (!cleanEmail || !password) {
      setLocalError('Enter both email and password.');
      return;
    }
    if (!isSignIn && password.length < 6) {
      setLocalError('Password must be at least 6 characters.');
      return;
    }
    if (!ensureConsentBeforeAuth('email')) return;

    try {
      if (isSignIn) {
        await onLoginEmail(cleanEmail, password);
      } else {
        await onSignupEmail(
          cleanEmail,
          password,
          displayName.trim(),
          activeConsent
        );
      }
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Authentication failed.');
    }
  };

  const handlePasswordResetSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setResetNotice(null);
    const check = validatePasswordResetEmail(resetEmail || email);
    if (!check.valid || !check.email) {
      setLocalError(check.error || 'Enter a valid email address.');
      return;
    }
    if (!onSendPasswordReset) {
      setLocalError('Password reset is unavailable right now.');
      return;
    }
    setResetSending(true);
    try {
      await onSendPasswordReset(check.email);
      setResetNotice(
        `If an account matches ${check.email}, a password reset link has been sent. Check your inbox and spam folder.`
      );
    } catch (err) {
      setLocalError(
        err instanceof Error
          ? err.message
          : 'Unable to send password reset email.'
      );
    } finally {
      setResetSending(false);
    }
  };

  const renderSignupConsentFieldset = (scopeId: 'oauth' | 'email') => {
    if (isSignIn) return null;
    const hasUncheckedError = consentErrorHighlight && !isConsentReady;
    return (
      <fieldset
        data-testid={`signup-legal-consent-${scopeId}`}
        className={`rounded-2xl border p-3.5 sm:p-4 space-y-2 transition-colors ${
          hasUncheckedError
            ? 'border-red-400 dark:border-red-700 bg-red-50/70 dark:bg-red-950/30'
            : isConsentReady
              ? 'border-emerald-300 dark:border-emerald-800/70 bg-emerald-50/40 dark:bg-emerald-950/20'
              : 'border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/80'
        }`}
      >
        <legend className="px-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
          <ShieldCheck
            className={`w-3.5 h-3.5 ${
              isConsentReady
                ? 'text-emerald-600 dark:text-emerald-400'
                : hasUncheckedError
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-blue-600 dark:text-blue-400'
            }`}
            aria-hidden="true"
          />
          <span>Required Agreement for Email &amp; OAuth Sign-Up</span>
        </legend>

        <label
          htmlFor={`auth-consent-terms-${scopeId}`}
          className="min-h-[44px] flex items-start gap-3 py-1.5 px-1 rounded-xl hover:bg-white/70 dark:hover:bg-slate-900/60 cursor-pointer"
        >
          <input
            ref={termsCheckboxRef}
            id={`auth-consent-terms-${scopeId}`}
            type="checkbox"
            checked={activeConsent.termsAccepted}
            aria-required="true"
            aria-invalid={hasUncheckedError && !activeConsent.termsAccepted}
            onChange={(e) =>
              setConsentState({
                ...activeConsent,
                termsAccepted: e.target.checked,
              })
            }
            className="mt-0.5 h-4 w-4 rounded border-slate-300 dark:border-slate-600 accent-blue-600 shrink-0 cursor-pointer"
          />
          <span className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
            I have read and accept Looma&apos;s{' '}
            <a
              href="/terms"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                openLegal('terms');
              }}
              className="font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >
              Terms &amp; Conditions
            </a>
            <span className="text-red-600 dark:text-red-400 ml-1" aria-hidden="true">
              *
            </span>
          </span>
        </label>

        <label
          htmlFor={`auth-consent-privacy-${scopeId}`}
          className="min-h-[44px] flex items-start gap-3 py-1.5 px-1 rounded-xl hover:bg-white/70 dark:hover:bg-slate-900/60 cursor-pointer"
        >
          <input
            ref={privacyCheckboxRef}
            id={`auth-consent-privacy-${scopeId}`}
            type="checkbox"
            checked={activeConsent.privacyAccepted}
            aria-required="true"
            aria-invalid={hasUncheckedError && !activeConsent.privacyAccepted}
            onChange={(e) =>
              setConsentState({
                ...activeConsent,
                privacyAccepted: e.target.checked,
              })
            }
            className="mt-0.5 h-4 w-4 rounded border-slate-300 dark:border-slate-600 accent-blue-600 shrink-0 cursor-pointer"
          />
          <span className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
            I acknowledge the{' '}
            <a
              href="/privacy"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                openLegal('privacy');
              }}
              className="font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >
              Privacy Policy
            </a>{' '}
            and{' '}
            <a
              href="/guidelines"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                openLegal('guidelines');
              }}
              className="font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >
              Community Guidelines
            </a>
            <span className="text-red-600 dark:text-red-400 ml-1" aria-hidden="true">
              *
            </span>
          </span>
        </label>

        {!isConsentReady && (
          <p className="text-[11px] text-slate-500 dark:text-slate-400 pl-1">
            Tick both required boxes above before creating an account with Google, Apple, or Email.
          </p>
        )}
      </fieldset>
    );
  };

  return (
    <div className="min-h-[100dvh] w-full bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 grid grid-cols-1 lg:grid-cols-12 transition-colors">
      {/* Desktop Full-Height Editorial Brand Panel */}
      <aside
        data-testid="auth-hero-logo-panel"
        aria-label="Looma community highlights"
        className="hidden lg:flex lg:col-span-5 min-h-[100dvh] bg-slate-950 dark:bg-slate-900 text-white border-r border-slate-200 dark:border-slate-800 px-12 xl:px-16 py-10 flex-col justify-between relative overflow-hidden"
      >
        <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-blue-600/15 blur-[110px]" />
        <div className="pointer-events-none absolute -bottom-24 -right-24 w-80 h-80 rounded-full bg-sky-500/10 blur-[100px]" />

        {/* Top Brand Wordmark */}
        <div className="relative z-10 flex items-center gap-3">
          <LoomaLogoMark size="md" />
          <span className="font-display text-xl font-bold tracking-tight text-white">
            Looma
          </span>
        </div>

        {/* Center Editorial Statement & Highlights */}
        <div className="relative z-10 my-auto py-12 space-y-10 max-w-md">
          <div className="space-y-3">
            <p className="text-xs font-medium text-sky-400 tracking-wide">
              Community &amp; Creator Network
            </p>
            <h2 className="font-display text-3xl xl:text-[2.25rem] font-bold text-white tracking-tight leading-[1.15] text-balance">
              {isSignIn
                ? 'Pick up right where your conversations left off.'
                : 'Publish notes, connect in chat, and follow studios.'}
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              One account for your feed, real-time messaging, creator profiles, and marketplace storefronts.
            </p>
          </div>

          <ol className="space-y-6 border-t border-white/10 pt-8">
            <li className="flex items-start gap-4">
              <span className="font-mono text-xs font-semibold text-sky-400 tabular-nums pt-0.5 shrink-0">
                01.
              </span>
              <div>
                <p className="text-sm font-semibold text-white">Live Social Feed</p>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Share photography, studio updates, comments, and stories with instant media optimization.
                </p>
              </div>
            </li>
            <li className="flex items-start gap-4">
              <span className="font-mono text-xs font-semibold text-sky-400 tabular-nums pt-0.5 shrink-0">
                02.
              </span>
              <div>
                <p className="text-sm font-semibold text-white">Direct &amp; Group Messaging</p>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Message creators 1-on-1 or collaborate in studio channels with real-time notifications.
                </p>
              </div>
            </li>
            <li className="flex items-start gap-4">
              <span className="font-mono text-xs font-semibold text-sky-400 tabular-nums pt-0.5 shrink-0">
                03.
              </span>
              <div>
                <p className="text-sm font-semibold text-white">Seamless Sign-In</p>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Continue with Google, Apple ID, or email and password across every device.
                </p>
              </div>
            </li>
          </ol>
        </div>

        {/* Quiet Editorial Footer */}
        <div className="relative z-10 pt-6 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
          <span>&copy; {new Date().getFullYear()} Looma</span>
          <div className="flex items-center gap-2">
            <a
              href="/terms"
              onClick={(e) => {
                e.preventDefault();
                openLegal('terms');
              }}
              className="hover:text-white transition-colors"
            >
              Terms
            </a>
            <span aria-hidden="true">&middot;</span>
            <a
              href="/privacy"
              onClick={(e) => {
                e.preventDefault();
                openLegal('privacy');
              }}
              className="hover:text-white transition-colors"
            >
              Privacy
            </a>
            <span aria-hidden="true">&middot;</span>
            <a
              href="/guidelines"
              onClick={(e) => {
                e.preventDefault();
                openLegal('guidelines');
              }}
              className="hover:text-white transition-colors"
            >
              Guidelines
            </a>
          </div>
        </div>
      </aside>

      {/* Full-Screen Auth Form Surface (Mobile 100vw x 100dvh, Desktop Full-Height Right Pane) */}
      <main
        aria-label={isSignIn ? 'Sign in form' : 'Create account form'}
        className="col-span-1 lg:col-span-7 min-h-[100dvh] w-full flex flex-col justify-between bg-white dark:bg-slate-950"
      >
        {/* Top Bar: Brand on Mobile, Subtle Mode Link on Desktop */}
        <header className="w-full px-5 sm:px-10 lg:px-14 xl:px-20 pt-5 sm:pt-7 pb-2 flex items-center justify-between gap-4">
          <div className="flex lg:hidden items-center gap-2.5">
            <LoomaLogoMark size="md" />
            <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              Looma
            </span>
          </div>
          <div className="hidden lg:block" aria-hidden="true" />
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="hidden sm:inline">
              {isSignIn ? 'New to Looma?' : 'Already have an account?'}
            </span>
            <button
              type="button"
              onClick={() => switchMode(isSignIn ? 'signup' : 'signin')}
              className="min-h-[40px] px-2.5 font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              {isSignIn ? 'Create an account' : 'Sign in instead'}
            </button>
          </div>
        </header>

        {/* Centered Full-Screen Form Content */}
        <div className="flex-1 flex flex-col justify-center w-full px-5 sm:px-10 lg:px-14 xl:px-20 py-6 sm:py-10">
          <div className="w-full max-w-lg mx-auto space-y-6">
            {/* Mode Switcher */}
            <div
              role="group"
              aria-label="Authentication mode"
              className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 w-full"
            >
              <button
                type="button"
                aria-pressed={isSignIn}
                onClick={() => switchMode('signin')}
                className={`min-h-[44px] px-4 rounded-lg text-xs sm:text-sm font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                  isSignIn
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                aria-pressed={!isSignIn}
                onClick={() => switchMode('signup')}
                className={`min-h-[44px] px-4 rounded-lg text-xs sm:text-sm font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                  !isSignIn
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Create Account
              </button>
            </div>

            {/* Heading */}
            <div>
              <h1 className="font-display text-2xl sm:text-3xl lg:text-[2rem] font-bold tracking-tight text-slate-900 dark:text-white text-balance">
                {isSignIn ? 'Welcome back to Looma' : 'Create your Looma account'}
              </h1>
              <p className="text-sm sm:text-[15px] text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                {isSignIn
                  ? 'Sign in with Google, Apple, or Email to access your feed, messages, and profile.'
                  : 'Create your Looma member profile to get started.'}
              </p>
            </div>

            {maintenanceMode && (
              <div
                role="status"
                data-testid="auth-maintenance-banner"
                className="p-3.5 rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/80 dark:bg-amber-950/30 text-xs sm:text-sm text-amber-900 dark:text-amber-200 flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span>Looma is undergoing scheduled maintenance. Some actions may be temporarily paused.</span>
              </div>
            )}

            {!isSignIn && !registrationsOpen && (
              <div
                role="status"
                data-testid="registrations-paused-banner"
                className="p-3.5 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-xs sm:text-sm text-amber-900 dark:text-amber-200 flex items-start gap-2.5"
              >
                <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span>New registrations are currently paused by administrators. You can still sign in to an existing account.</span>
              </div>
            )}

            {protectedRedirectNotice && !displayError && (
              <div
                role="status"
                data-testid="protected-workspace-redirect-banner"
                className="p-3.5 rounded-xl border border-blue-200 dark:border-blue-900/70 bg-blue-50/80 dark:bg-blue-950/40 text-xs sm:text-sm text-blue-900 dark:text-blue-200 flex items-start gap-2.5"
              >
                <Lock className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{protectedRedirectNotice}</span>
              </div>
            )}

            {displayError && (
              <div
                role="alert"
                className="p-3.5 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 text-xs sm:text-sm text-red-700 dark:text-red-300"
              >
                {displayError}
              </div>
            )}

            {/* Authenticated User Card, Verification Gate, or OAuth & Email CTAs */}
            {firebaseUser ? (
              !firebaseUser.emailVerified ? (
                <div
                  data-testid="email-verification-gate"
                  className="p-4 sm:p-5 rounded-2xl border border-amber-300 dark:border-amber-800/70 bg-amber-50/80 dark:bg-amber-950/30 space-y-4"
                >
                  <div className="flex items-start gap-3">
                    <AlertCircle
                      className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        Email Verification Required
                      </p>
                      <p className="text-xs text-slate-700 dark:text-slate-300 mt-1 leading-relaxed">
                        We sent a verification link to{' '}
                        <span className="font-semibold">{firebaseUser.email || 'your email'}</span>.
                        Verify your inbox before accessing posts, chat, or uploads.
                      </p>
                    </div>
                  </div>

                  {verificationNotice && (
                    <p
                      role="status"
                      className="text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-xl px-3 py-2"
                    >
                      {verificationNotice}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2.5">
                    {onCheckVerified && (
                      <button
                        type="button"
                        disabled={authLoading}
                        onClick={async () => {
                          setLocalError(null);
                          setVerificationNotice(null);
                          const ok = await onCheckVerified();
                          if (ok) onContinueAuthenticated();
                        }}
                        className="flex-1 min-h-[44px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 whitespace-nowrap"
                      >
                        <RefreshCw className={`w-4 h-4 ${authLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
                        <span>I&apos;ve Verified — Continue</span>
                      </button>
                    )}

                    {onResendVerification && (
                      <button
                        type="button"
                        disabled={authLoading}
                        onClick={async () => {
                          setLocalError(null);
                          setVerificationNotice(null);
                          try {
                            await onResendVerification();
                            setVerificationNotice(
                              `Verification email resent to ${firebaseUser.email || 'your address'}.`
                            );
                          } catch {
                            // authError is already updated in store
                          }
                        }}
                        className="min-h-[44px] px-4 rounded-xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 text-xs font-semibold text-amber-800 dark:text-amber-200 hover:bg-amber-50 dark:hover:bg-amber-950/60 cursor-pointer disabled:opacity-60 whitespace-nowrap"
                      >
                        Resend Verification Email
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={onLogout}
                      className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <LogOut className="w-4 h-4" aria-hidden="true" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-4 sm:p-5 rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar
                        src={profile.avatarUrl || firebaseUser.photoURL || ''}
                        name={profile.displayName || firebaseUser.displayName || 'Looma Member'}
                        size="md"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {profile.displayName || firebaseUser.displayName}
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                          {firebaseUser.email}
                        </p>
                      </div>
                    </div>
                    <Check
                      className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0"
                      aria-hidden="true"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={onContinueAuthenticated}
                      className="flex-1 min-h-[48px] px-5 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                    >
                      <span>Continue to Looma</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={onLogout}
                      className="min-h-[48px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <LogOut className="w-4 h-4" aria-hidden="true" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )
            ) : (
              <div className="space-y-4">
                {!useEmailForm ? (
                  <>
                    {renderSignupConsentFieldset('oauth')}

                    <button
                      type="button"
                      disabled={authLoading || (!isSignIn && !registrationsOpen)}
                      onClick={handleGoogleAction}
                      className="w-full min-h-[50px] px-5 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white font-semibold text-sm flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed whitespace-nowrap"
                    >
                      <span className="w-6 h-6 rounded-full bg-white flex items-center justify-center shrink-0">
                        <GoogleMark />
                      </span>
                      <span>
                        {authLoading
                          ? 'Connecting...'
                          : isSignIn
                            ? 'Continue with Google'
                            : 'Sign up with Google'}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={authLoading || (!isSignIn && !registrationsOpen)}
                      onClick={handleAppleAction}
                      className="w-full min-h-[50px] px-5 rounded-xl bg-slate-950 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 dark:text-slate-950 text-white font-semibold text-sm flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed whitespace-nowrap"
                    >
                      <AppleMark />
                      <span>
                        {authLoading
                          ? 'Connecting...'
                          : isSignIn
                            ? 'Continue with Apple'
                            : 'Sign up with Apple'}
                      </span>
                    </button>

                    <div className="relative py-1 flex items-center gap-3" aria-hidden="true">
                      <div className="flex-1 h-px bg-slate-200 dark:bg-slate-800" />
                      <span className="text-xs text-slate-400 dark:text-slate-500 font-medium">or</span>
                      <div className="flex-1 h-px bg-slate-200 dark:bg-slate-800" />
                    </div>

                    <button
                      type="button"
                      disabled={authLoading || (!isSignIn && !registrationsOpen)}
                      onClick={() => {
                        setLocalError(null);
                        setConsentErrorHighlight(false);
                        setUseEmailForm(true);
                      }}
                      className="w-full min-h-[50px] px-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold text-sm flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed whitespace-nowrap"
                    >
                      <Mail className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" aria-hidden="true" />
                      <span>
                        {isSignIn
                          ? 'Continue with Email & Password'
                          : 'Sign up with Email & Password'}
                      </span>
                    </button>
                  </>
                ) : isSignIn && showPasswordReset ? (
                  <form
                    onSubmit={handlePasswordResetSubmit}
                    noValidate
                    data-testid="password-reset-form"
                    className="space-y-4 pt-1"
                  >
                    <div className="flex items-start gap-2.5 pb-1">
                      <KeyRound className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                          Reset your password
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          Enter the email associated with your Looma account to receive a reset link.
                        </p>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="auth-reset-email"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                      >
                        Account Email
                      </label>
                      <input
                        id="auth-reset-email"
                        type="email"
                        value={resetEmail}
                        onChange={(e) => setResetEmail(e.target.value)}
                        placeholder="you@example.com"
                        required
                        className="w-full min-h-[48px] px-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                      />
                    </div>

                    {resetNotice && (
                      <p
                        role="status"
                        className="text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-xl px-3.5 py-2.5"
                      >
                        {resetNotice}
                      </p>
                    )}

                    <div className="flex items-center gap-3 pt-1">
                      <button
                        type="submit"
                        disabled={resetSending}
                        className="flex-1 min-h-[48px] px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 whitespace-nowrap"
                      >
                        <span>{resetSending ? 'Sending link...' : 'Send Reset Link'}</span>
                        <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setLocalError(null);
                          setResetNotice(null);
                          setShowPasswordReset(false);
                        }}
                        className="min-h-[48px] px-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                      >
                        Back to Sign In
                      </button>
                    </div>
                  </form>
                ) : (
                  <form onSubmit={handleEmailSubmit} noValidate className="space-y-4">
                    {!isSignIn && (
                      <div>
                        <label
                          htmlFor="auth-display-name"
                          className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                        >
                          Display Name
                        </label>
                        <input
                          id="auth-display-name"
                          type="text"
                          value={displayName}
                          onChange={(e) => setDisplayName(e.target.value)}
                          placeholder="e.g. Maya Lin"
                          required
                          className="w-full min-h-[48px] px-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                        />
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor="auth-email"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                      >
                        Email Address
                      </label>
                      <input
                        id="auth-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        required
                        className="w-full min-h-[48px] px-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <label
                          htmlFor="auth-password"
                          className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                        >
                          Password
                        </label>
                        {isSignIn && onSendPasswordReset && (
                          <button
                            type="button"
                            onClick={() => {
                              setLocalError(null);
                              setResetNotice(null);
                              setResetEmail(email);
                              setShowPasswordReset(true);
                            }}
                            className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                          >
                            Forgot password?
                          </button>
                        )}
                      </div>
                      <input
                        id="auth-password"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        required
                        minLength={6}
                        className="w-full min-h-[48px] px-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                      />
                    </div>

                    {renderSignupConsentFieldset('email')}

                    <div className="flex items-center gap-3 pt-1">
                      <button
                        type="submit"
                        disabled={authLoading || (!isSignIn && !registrationsOpen)}
                        className="flex-1 min-h-[50px] px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed whitespace-nowrap"
                      >
                        <span>{authLoading ? 'Please wait...' : isSignIn ? 'Sign In' : 'Create Account'}</span>
                        <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setLocalError(null);
                          setConsentErrorHighlight(false);
                          setShowPasswordReset(false);
                          setUseEmailForm(false);
                        }}
                        className="min-h-[50px] px-5 rounded-xl border border-slate-200 dark:border-slate-800 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900 cursor-pointer whitespace-nowrap"
                      >
                        Back
                      </button>
                    </div>
                  </form>
                )}

                {isSignIn && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    By signing in, you agree to Looma&apos;s{' '}
                    <a
                      href="/terms"
                      onClick={(e) => {
                        e.preventDefault();
                        openLegal('terms');
                      }}
                      className="font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      Terms &amp; Conditions
                    </a>{' '}
                    and{' '}
                    <a
                      href="/privacy"
                      onClick={(e) => {
                        e.preventDefault();
                        openLegal('privacy');
                      }}
                      className="font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      Privacy Policy
                    </a>
                    .
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Bottom Footer: Legal & Switch Mode */}
        <footer className="w-full px-5 sm:px-10 lg:px-14 xl:px-20 py-5 border-t border-slate-100 dark:border-slate-900 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <span>
            {isSignIn ? 'New to Looma?' : 'Already have an account?'}{' '}
            <button
              type="button"
              onClick={() => switchMode(isSignIn ? 'signup' : 'signin')}
              className="font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              {isSignIn ? 'Create an account' : 'Sign in instead'}
            </button>
          </span>
          <div className="flex lg:hidden items-center gap-2">
            <a
              href="/terms"
              onClick={(e) => {
                e.preventDefault();
                openLegal('terms');
              }}
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              Terms
            </a>
            <span aria-hidden="true">&middot;</span>
            <a
              href="/privacy"
              onClick={(e) => {
                e.preventDefault();
                openLegal('privacy');
              }}
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              Privacy
            </a>
            <span aria-hidden="true">&middot;</span>
            <a
              href="/guidelines"
              onClick={(e) => {
                e.preventDefault();
                openLegal('guidelines');
              }}
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              Guidelines
            </a>
          </div>
        </footer>
      </main>
    </div>
  );
}
