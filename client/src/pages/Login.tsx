import { useState } from 'react';
import { useAuth } from '../store/auth';
import { useT } from '../lib/i18n';
import LangToggle from '../components/LangToggle';

type Mode = 'login' | 'register' | 'forgot';

// Keep only digits, allowing a single leading + for the country code.
function sanitizePhone(v: string) {
  const plus = v.trimStart().startsWith('+') ? '+' : '';
  return plus + v.replace(/[^0-9]/g, '');
}

export default function Login() {
  const t = useT();
  const { login, register, requestOtp, resetPassword } = useAuth();
  const [mode, setMode] = useState<Mode>('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [info, setInfo] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setInfo('');
    setBusy(true);
    try {
      if (mode === 'login') {
        await login(username, password);
      } else if (mode === 'register') {
        await register(username, email, password, phone);
      } else if (!otpSent) {
        // forgot, step 1: request the OTP email
        await requestOtp(email);
        setOtpSent(true);
        setInfo(t('otpSentInfo'));
      } else {
        // forgot, step 2: verify OTP and set the new password
        await resetPassword(email, otp, password);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    setError('');
    setBusy(true);
    try {
      await requestOtp(email);
      setInfo(t('otpSentInfo'));
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function switchMode(m: Mode) {
    setMode(m);
    setError('');
    setInfo('');
    setPassword('');
    setOtp('');
    setOtpSent(false);
  }

  const submitLabel =
    mode === 'login' ? t('login')
    : mode === 'register' ? t('register')
    : otpSent ? t('resetPassword') : t('sendCode');

  return (
    <div className="app-shell overflow-y-auto px-6">
      <div className="flex justify-end pt-4">
        <LangToggle />
      </div>
      <div className="flex flex-1 flex-col justify-center py-6">
        <div className="mb-8 text-center">
          <div className="text-6xl">🌿</div>
          <h1 className="mt-2 text-3xl font-extrabold text-grove-700">Grove</h1>
          <p className="mt-1 text-sm text-slate-500">{t('tagline')}</p>
        </div>

        <form onSubmit={submit} className="space-y-3">
          {mode !== 'forgot' && (
            <input
              className="w-full rounded-xl border px-4 py-3 outline-none focus:border-grove-500"
              placeholder={t('username')}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoCapitalize="none"
            />
          )}

          {(mode === 'register' || mode === 'forgot') && (
            <input
              className="w-full rounded-xl border px-4 py-3 outline-none focus:border-grove-500 disabled:bg-slate-50 disabled:text-slate-400"
              placeholder={t('email')}
              type="email"
              inputMode="email"
              autoCapitalize="none"
              value={email}
              disabled={mode === 'forgot' && otpSent}
              onChange={(e) => setEmail(e.target.value)}
            />
          )}

          {mode === 'forgot' && otpSent && (
            <input
              className="w-full rounded-xl border px-4 py-3 text-center text-lg tracking-[0.5em] outline-none focus:border-grove-500"
              placeholder={t('otpCode')}
              inputMode="numeric"
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/[^0-9]/g, ''))}
            />
          )}

          {(mode === 'login' || mode === 'register' || (mode === 'forgot' && otpSent)) && (
            <input
              className="w-full rounded-xl border px-4 py-3 outline-none focus:border-grove-500"
              placeholder={mode === 'forgot' ? t('newPassword') : t('password')}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          )}

          {mode === 'register' && (
            <input
              className="w-full rounded-xl border px-4 py-3 outline-none focus:border-grove-500"
              placeholder={t('phoneOptional')}
              type="tel"
              inputMode="tel"
              value={phone}
              onChange={(e) => setPhone(sanitizePhone(e.target.value))}
            />
          )}

          {(mode === 'register' || (mode === 'forgot' && otpSent)) && (
            <p className="px-1 text-xs text-slate-400">{t('passwordRule')}</p>
          )}

          {info && <p className="text-sm text-grove-600">{info}</p>}
          {error && <p className="text-sm text-red-500">{error}</p>}
          <button
            disabled={busy}
            className="w-full rounded-xl bg-grove-500 py-3 font-bold text-white active:bg-grove-600 disabled:opacity-60"
          >
            {busy ? '...' : submitLabel}
          </button>
        </form>

        {mode === 'forgot' && otpSent && (
          <button onClick={resend} disabled={busy} className="mt-3 w-full text-center text-sm text-slate-500">
            {t('resendCode')}
          </button>
        )}

        {mode === 'login' && (
          <button onClick={() => switchMode('forgot')} className="mt-3 w-full text-center text-sm text-slate-500">
            {t('forgotPassword')}
          </button>
        )}

        {mode === 'forgot' ? (
          <button onClick={() => switchMode('login')} className="mt-4 w-full text-center text-sm text-grove-600">
            {t('backToLogin')}
          </button>
        ) : (
          <button
            onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}
            className="mt-4 w-full text-center text-sm text-grove-600"
          >
            {mode === 'login' ? t('noAccount') : t('haveAccount')}
          </button>
        )}

        <div className="mt-6 rounded-2xl border bg-white p-4">
          <h2 className="text-sm font-bold text-grove-700">{t('aboutTitle')}</h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">{t('aboutBody')}</p>
        </div>

        <p className="mt-6 text-center text-xs text-slate-400">{t('demoHint')}</p>
      </div>
    </div>
  );
}
