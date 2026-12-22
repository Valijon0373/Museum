import { FormEvent, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { useTranslation } from 'react-i18next';
import {
  Eye,
  EyeOff,
  Landmark,
  Lock,
  LogIn,
  Phone,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';
import { ApiError } from '@/lib/api';

function MuseumCrest({ dark = false }: { dark?: boolean }) {
  return (
    <div
      className={`mx-auto flex h-16 w-16 flex-col items-center justify-center rounded-full border-2 shadow-md ${
        dark
          ? 'border-goldAccent-400/80 bg-sand-50 text-emeraldHeritage-800'
          : 'border-goldAccent-500/70 bg-emeraldHeritage-900 text-goldAccent-300'
      }`}
    >
      <Landmark className="h-6 w-6" />
      <span className="mt-0.5 text-[7px] font-bold uppercase tracking-[0.16em]">
        LAZGI
      </span>
    </div>
  );
}

export function AuthModal({
  open,
  onOpenChange,
  initialMode = 'login',
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialMode?: 'login' | 'register';
}) {
  const { t } = useTranslation('common');
  const { login, register } = useAuth();

  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Login form state
  const [identifier, setIdentifier] = useState('+998');
  const [loginPassword, setLoginPassword] = useState('');

  // Register form state
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [regPhone, setRegPhone] = useState('+998');
  const [regPassword, setRegPassword] = useState('');

  const isRegister = mode === 'register';

  const switchMode = (next: 'login' | 'register') => {
    setErrorMsg('');
    setMode(next);
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (identifier.trim().length < 3) {
      setErrorMsg(t('authModal.phoneError'));
      return;
    }
    if (loginPassword.length < 6) {
      setErrorMsg(t('authModal.passwordLengthError'));
      return;
    }
    setLoading(true);
    try {
      await login(identifier.trim(), loginPassword);
      toast.success(t('authModal.loginSuccess'));
      setLoginPassword('');
      onOpenChange(false);
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : t('authModal.loginError'));
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (firstName.trim().length < 2 || lastName.trim().length < 2) {
      setErrorMsg(t('authModal.nameError'));
      return;
    }
    if (regPhone.replace(/\D/g, '').length < 9) {
      setErrorMsg(t('authModal.phoneError'));
      return;
    }
    if (regPassword.length < 6) {
      setErrorMsg(t('authModal.passwordLengthError'));
      return;
    }
    setLoading(true);
    try {
      await register({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: regPhone.trim(),
        password: regPassword,
      });
      toast.success(t('authModal.registerSuccess'));
      setFirstName('');
      setLastName('');
      setRegPassword('');
      onOpenChange(false);
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : t('authModal.registerError'));
    } finally {
      setLoading(false);
    }
  };

  const inputWrap =
    'flex h-11 items-center gap-2.5 rounded-xl border border-sand-200 bg-sand-50/90 px-3.5 transition-colors focus-within:border-emeraldHeritage-600 focus-within:bg-white focus-within:ring-2 focus-within:ring-emeraldHeritage-600/15';
  const inputClass =
    'w-full bg-transparent text-sm text-ink placeholder:text-ink-subtle focus:outline-none';

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) setErrorMsg('');
        onOpenChange(next);
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-emeraldHeritage-900/60 backdrop-blur-sm" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[94vw] max-w-[880px] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[28px] border border-goldAccent-400/25 bg-white shadow-2xl focus:outline-none">
          <Dialog.Title className="sr-only">
            {isRegister ? t('authModal.registerTitle') : t('authModal.loginTitle')}
          </Dialog.Title>
          <Dialog.Description className="sr-only">
            {isRegister ? t('authModal.registerSubtitle') : t('authModal.loginSubtitle')}
          </Dialog.Description>

          {/* Close button */}
          <Dialog.Close asChild>
            <button
              type="button"
              aria-label="Close"
              className={`absolute right-4 top-4 z-30 inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-goldAccent-400 ${
                isRegister
                  ? 'border-sand-300 bg-sand-50 text-ink-muted hover:bg-sand-100 hover:text-ink'
                  : 'border-sand-300 bg-white/90 text-ink-muted hover:bg-sand-100 md:border-goldAccent-400/30 md:bg-emeraldHeritage-800/40 md:text-sand-100 md:hover:bg-emeraldHeritage-800/70'
              }`}
            >
              <X className="h-4 w-4" />
            </button>
          </Dialog.Close>

          <div className="relative grid min-h-[520px] grid-cols-1 md:grid-cols-2">
            {/* LEFT HALF: Login Form */}
            <div
              className={`flex flex-col items-center justify-center px-7 py-10 sm:px-10 transition-opacity duration-300 ${
                isRegister ? 'hidden md:flex md:opacity-0 md:pointer-events-none' : 'flex opacity-100'
              }`}
            >
              <div className="w-full max-w-[330px] text-center">
                <MuseumCrest />
                <h2 className="mt-4 font-serif text-3xl font-bold text-emeraldHeritage-900">
                  {t('authModal.loginTitle')}
                </h2>
                <p className="mt-1.5 text-xs text-ink-subtle">
                  {t('authModal.loginSubtitle')}
                </p>

                {!isRegister && errorMsg && (
                  <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    {errorMsg}
                  </div>
                )}

                <form onSubmit={handleLogin} className="mt-6 space-y-3.5 text-left">
                  <div className={inputWrap}>
                    <Phone className="h-4 w-4 shrink-0 text-emeraldHeritage-600/80" />
                    <input
                      type="text"
                      required
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder={t('authModal.phonePlaceholder')}
                      className={inputClass}
                      autoComplete="username"
                    />
                  </div>

                  <div className={inputWrap}>
                    <Lock className="h-4 w-4 shrink-0 text-emeraldHeritage-600/80" />
                    <input
                      type={showLoginPassword ? 'text' : 'password'}
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder={t('authModal.passwordPlaceholder')}
                      className={inputClass}
                      autoComplete="current-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPassword((v) => !v)}
                      aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                      className="text-ink-subtle hover:text-emeraldHeritage-800"
                    >
                      {showLoginPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>

                  <div className="pt-2 text-center">
                    <button
                      type="submit"
                      disabled={loading}
                      className="inline-flex h-11 min-w-[170px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emeraldHeritage-700 to-emeraldHeritage-900 px-6 text-xs font-bold uppercase tracking-wider text-sand-50 shadow-heritage transition-all hover:from-emeraldHeritage-600 hover:to-emeraldHeritage-800 disabled:opacity-60"
                    >
                      <LogIn className="h-4 w-4 text-goldAccent-300" />
                      {loading ? t('authModal.loggingIn') : t('authModal.loginButton')}
                    </button>
                  </div>
                </form>

                {/* Mobile toggle */}
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className="mt-6 text-xs font-semibold text-emeraldHeritage-700 hover:underline md:hidden"
                >
                  {t('authModal.registerTitle')} →
                </button>
              </div>
            </div>

            {/* RIGHT HALF: Register Form */}
            <div
              className={`flex flex-col items-center justify-center px-7 py-10 sm:px-10 transition-opacity duration-300 ${
                !isRegister ? 'hidden md:flex md:opacity-0 md:pointer-events-none' : 'flex opacity-100'
              }`}
            >
              <div className="w-full max-w-[340px] text-center">
                <MuseumCrest />
                <h2 className="mt-4 font-serif text-3xl font-bold text-emeraldHeritage-900">
                  {t('authModal.registerTitle')}
                </h2>
                <p className="mt-1.5 text-xs text-ink-subtle">
                  {t('authModal.registerSubtitle')}
                </p>

                {isRegister && errorMsg && (
                  <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    {errorMsg}
                  </div>
                )}

                <form onSubmit={handleRegister} className="mt-6 space-y-3 text-left">
                  <div className="grid grid-cols-2 gap-3">
                    <div className={inputWrap}>
                      <User className="h-4 w-4 shrink-0 text-emeraldHeritage-600/80" />
                      <input
                        type="text"
                        required
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder={t('authModal.firstNamePlaceholder')}
                        className={inputClass}
                        autoComplete="given-name"
                      />
                    </div>
                    <div className={inputWrap}>
                      <User className="h-4 w-4 shrink-0 text-emeraldHeritage-600/80" />
                      <input
                        type="text"
                        required
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        placeholder={t('authModal.lastNamePlaceholder')}
                        className={inputClass}
                        autoComplete="family-name"
                      />
                    </div>
                  </div>

                  <div className={inputWrap}>
                    <Phone className="h-4 w-4 shrink-0 text-emeraldHeritage-600/80" />
                    <input
                      type="tel"
                      required
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      placeholder={t('authModal.phonePlaceholder')}
                      className={inputClass}
                      autoComplete="tel"
                    />
                  </div>

                  <div className={inputWrap}>
                    <Lock className="h-4 w-4 shrink-0 text-emeraldHeritage-600/80" />
                    <input
                      type={showRegPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder={t('authModal.passwordHintPlaceholder')}
                      className={inputClass}
                      autoComplete="new-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegPassword((v) => !v)}
                      aria-label={showRegPassword ? 'Hide password' : 'Show password'}
                      className="text-ink-subtle hover:text-emeraldHeritage-800"
                    >
                      {showRegPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>

                  <div className="pt-2 text-center">
                    <button
                      type="submit"
                      disabled={loading}
                      className="inline-flex h-11 min-w-[200px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emeraldHeritage-700 to-emeraldHeritage-900 px-6 text-xs font-bold uppercase tracking-wider text-sand-50 shadow-heritage transition-all hover:from-emeraldHeritage-600 hover:to-emeraldHeritage-800 disabled:opacity-60"
                    >
                      <UserPlus className="h-4 w-4 text-goldAccent-300" />
                      {loading ? t('authModal.registering') : t('authModal.registerButton')}
                    </button>
                  </div>
                </form>

                {/* Mobile toggle */}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="mt-6 text-xs font-semibold text-emeraldHeritage-700 hover:underline md:hidden"
                >
                  ← {t('authModal.loginTitle')}
                </button>
              </div>
            </div>

            {/* DESKTOP SLIDING CURVED OVERLAY PANEL */}
            <div
              className={`pointer-events-auto absolute inset-y-0 left-1/2 z-20 hidden w-1/2 flex-col items-center justify-center bg-gradient-to-br from-emeraldHeritage-700 via-emeraldHeritage-800 to-emeraldHeritage-900 px-10 text-center text-sand-50 transition-all duration-500 ease-in-out md:flex ${
                isRegister
                  ? '-translate-x-full rounded-r-[128px] border-r-2 border-goldAccent-400/35'
                  : 'translate-x-0 rounded-l-[128px] border-l-2 border-goldAccent-400/35'
              }`}
            >
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_25%_20%,rgba(212,175,55,0.16),transparent_55%)]" />
              <div className="relative z-10 max-w-[300px]">
                <MuseumCrest dark />
                <h3 className="mt-5 font-serif text-3xl font-bold text-sand-50">
                  {isRegister
                    ? t('authModal.promoLoginTitle')
                    : t('authModal.promoRegisterTitle')}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-sand-200/90">
                  {isRegister
                    ? t('authModal.promoLoginDesc')
                    : t('authModal.promoRegisterDesc')}
                </p>
                <button
                  type="button"
                  onClick={() => switchMode(isRegister ? 'login' : 'register')}
                  className="mt-7 inline-flex h-11 min-w-[180px] items-center justify-center rounded-xl border border-goldAccent-300/70 bg-transparent px-6 text-xs font-bold uppercase tracking-wider text-sand-50 transition-colors hover:bg-goldAccent-500 hover:text-emeraldHeritage-900"
                >
                  {isRegister ? t('authModal.loginButton') : t('authModal.registerButton')}
                </button>
              </div>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
