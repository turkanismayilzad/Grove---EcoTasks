import { useState } from 'react';
import { useAuth } from '../store/auth';
import { useT } from '../lib/i18n';
import LangToggle from '../components/LangToggle';

export default function Login() {
  const t = useT();
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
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
      else await register(username, password, phone);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="app-shell px-6">
      <div className="flex justify-end pt-4">
        <LangToggle />
      </div>
      <div className="flex flex-1 flex-col justify-center">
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
          <input
            className="w-full rounded-xl border px-4 py-3 outline-none focus:border-grove-500"
            placeholder={t('password')}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {mode === 'register' && (
            <input
              className="w-full rounded-xl border px-4 py-3 outline-none focus:border-grove-500"
              placeholder={t('phoneOptional')}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          )}
          {error && <p className="text-sm text-red-500">{error}</p>}
          <button
            disabled={busy}
            className="w-full rounded-xl bg-grove-500 py-3 font-bold text-white active:bg-grove-600 disabled:opacity-60"
          >
            {busy ? '...' : mode === 'login' ? t('login') : t('register')}
          </button>
        </form>

        <button
          onClick={() => {
            setMode(mode === 'login' ? 'register' : 'login');
            setError('');
          }}
          className="mt-4 w-full text-center text-sm text-grove-600"
        >
          {mode === 'login' ? t('noAccount') : t('haveAccount')}
        </button>

        <p className="mt-6 text-center text-xs text-slate-400">{t('demoHint')}</p>
      </div>
    </div>
  );
}
