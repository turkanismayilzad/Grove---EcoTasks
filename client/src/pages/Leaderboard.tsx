import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Header from '../components/Header';
import { RowSkeleton, Skeleton } from '../components/Skeleton';
import { get } from '../lib/api';
import { useAuth } from '../store/auth';
import { useT, tierKey } from '../lib/i18n';

interface Row {
  rank: number;
  id: string;
  username: string;
  avatar?: string;
  points: number;
  tier: string;
}

export default function Leaderboard() {
  const t = useT();
  const { user } = useAuth();
  const [rows, setRows] = useState<Row[]>([]);
  const [me, setMe] = useState<{ rank: number | null; points: number; pointsBehind: number } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    get('/leaderboard')
      .then((d) => {
        setRows(d.leaderboard);
        setMe(d.me);
      })
      .finally(() => setLoading(false));
  }, []);

  const podium = rows.slice(0, 3);
  const rest = rows.slice(3);
  const podiumOrder = [podium[1], podium[0], podium[2]].filter(Boolean);
  const heights = ['h-20', 'h-28', 'h-16'];

  return (
    <div>
      <Header title={t('leaderboard')} />
      <div className="p-4">
        {loading && (
          <div>
            <div className="mb-4 flex items-end justify-center gap-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex flex-col items-center gap-2">
                  <Skeleton className="h-12 w-12 rounded-full" />
                  <Skeleton className="h-16 w-16 rounded-t-lg" />
                </div>
              ))}
            </div>
            <div className="space-y-2">
              {[0, 1, 2, 3, 4].map((i) => <RowSkeleton key={i} />)}
            </div>
          </div>
        )}
        <div className="mb-4 flex items-end justify-center gap-2">
          {podiumOrder.map((r, i) => (
            <Link to={`/u/${r.username}`} key={r.id} className="flex flex-col items-center">
              <div className="mb-1 flex h-12 w-12 items-center justify-center rounded-full bg-grove-500 text-lg font-bold text-white">
                {r.avatar ? <img src={r.avatar} className="h-12 w-12 rounded-full object-cover" /> : r.username[0].toUpperCase()}
              </div>
              <span className="text-xs font-semibold">{r.username}</span>
              <span className="text-[10px] text-slate-500">⭐ {r.points}</span>
              <div className={`mt-1 flex w-16 items-start justify-center rounded-t-lg bg-grove-400 pt-1 text-white ${heights[i]}`}>
                {['🥈', '🥇', '🥉'][i]}
              </div>
            </Link>
          ))}
        </div>

        {me && (
          <div className="mb-4 rounded-2xl bg-grove-500 p-3 text-white">
            <div className="flex items-center justify-between">
              <span className="font-bold">{t('yourRank')}: #{me.rank ?? '-'}</span>
              <span>⭐ {me.points}</span>
            </div>
            {me.pointsBehind > 0 && (
              <p className="mt-1 text-xs opacity-90">{t('pointsToNext')} {me.pointsBehind} {t('pointsLeft')}</p>
            )}
          </div>
        )}

        <div className="space-y-1">
          {rest.map((r) => (
            <Link
              to={`/u/${r.username}`}
              key={r.id}
              className={`flex items-center gap-3 rounded-xl px-3 py-2 ${r.id === user?.id ? 'bg-grove-100' : 'bg-white'}`}
            >
              <span className="w-6 text-center font-bold text-slate-400">{r.rank}</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-grove-500 text-xs font-bold text-white">
                {r.avatar ? <img src={r.avatar} className="h-8 w-8 rounded-full object-cover" /> : r.username[0].toUpperCase()}
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold">{r.username}</p>
                <p className="text-[10px] text-slate-400">{t(tierKey(r.tier))}</p>
              </div>
              <span className="text-sm font-bold text-grove-600">⭐ {r.points}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
