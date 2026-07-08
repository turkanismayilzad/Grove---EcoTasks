import { useState } from 'react';
import { Link } from 'react-router-dom';
import Header from '../components/Header';
import { get } from '../lib/api';
import { useT, tierKey } from '../lib/i18n';

interface U { id: string; username: string; avatar?: string; points: number; tier: string; isPrivate: boolean }

export default function Search() {
  const t = useT();
  const [q, setQ] = useState('');
  const [users, setUsers] = useState<U[]>([]);

  async function run(value: string) {
    setQ(value);
    if (!value.trim()) return setUsers([]);
    const { users } = await get(`/users/search?q=${encodeURIComponent(value)}`);
    setUsers(users);
  }

  return (
    <div>
      <Header title={t('search')} />
      <div className="p-4">
        <input
          autoFocus
          className="w-full rounded-xl border px-4 py-3 outline-none focus:border-grove-500"
          placeholder={t('searchPlaceholder')}
          value={q}
          onChange={(e) => run(e.target.value)}
        />
        <div className="mt-4 space-y-2">
          {users.map((u) => (
            <Link to={`/u/${u.username}`} key={u.id} className="flex items-center gap-3 rounded-xl border bg-white px-3 py-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-grove-500 text-sm font-bold text-white">
                {u.avatar ? <img src={u.avatar} className="h-9 w-9 rounded-full object-cover" /> : u.username[0].toUpperCase()}
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold">{u.username} {u.isPrivate && '🔒'}</p>
                <p className="text-[10px] text-slate-400">{t(tierKey(u.tier))} · ⭐ {u.points}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
