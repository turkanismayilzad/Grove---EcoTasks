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
  const { login, register, resetPassword } = useAuth();
  const [mode, setMode] = useState<Mode>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'login') await login(username, password);
      else if (mode === 'register') await register(username, password, phone);
      else await resetPassword(username, phone, password);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function switchMode(m: Mode) {
    setMode(m);
    setError('');
    setPassword('');
  }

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
          <input
            className="w-full rounded-xl border px-4 py-3 outline-none focus:border-grove-500"
            placeholder={t('username')}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoCapitalize="none"
          />

          {mode !== 'forgot' && (
            <input
              className="w-full rounded-xl border px-4 py-3 outline-none focus:border-grove-500"
              placeholder={t('password')}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          )}

          {(mode === 'register' || mode === 'forgot') && (
            <input
              className="w-full rounded-xl border px-4 py-3 outline-none focus:border-grove-500"
              placeholder={mode === 'forgot' ? t('phone') : t('phoneOptional')}
              type="tel"
              inputMode="tel"
              value={phone}
              onChange={(e) => setPhone(sanitizePhone(e.target.value))}
            />
          )}

          {mode === 'forgot' && (
            <input
              className="w-full rounded-xl border px-4 py-3 outline-none focus:border-grove-500"
              placeholder={t('newPassword')}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          )}

          {(mode === 'register' || mode === 'forgot') && (
            <p className="px-1 text-xs text-slate-400">{t('passwordRule')}</p>
          )}

          {error && <p className="text-sm text-red-500">{error}</p>}
          <button
            disabled={busy}
            className="w-full rounded-xl bg-grove-500 py-3 font-bold text-white active:bg-grove-600 disabled:opacity-60"
          >
            {busy ? '...' : mode === 'login' ? t('login') : mode === 'register' ? t('register') : t('resetPassword')}
          </button>
        </form>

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
