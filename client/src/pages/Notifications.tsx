import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Header from '../components/Header';
import { RowSkeleton } from '../components/Skeleton';
import { get, post } from '../lib/api';
import { useAuth } from '../store/auth';
import { useT, useTimeAgo } from '../lib/i18n';

interface Notif {
  _id: string;
  type: string;
  message: string;
  read: boolean;
  from?: { _id: string; username: string };
  relatedId?: string;
  createdAt: string;
}

export default function Notifications() {
  const t = useT();
  const timeAgo = useTimeAgo();
  const { refresh } = useAuth();
  const [items, setItems] = useState<Notif[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    try {
      const { notifications } = await get('/notifications');
      setItems(notifications);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load().then(() => post('/notifications/read'));
  }, []);

  async function respond(requesterId: string, action: 'accept' | 'reject') {
    await post(`/users/requests/${requesterId}/${action}`);
    await refresh();
    await load();
  }

  const icon: Record<string, string> = {
    follow_request: '🙋',
    new_follower: '👤',
    problem_claimed: '🟡',
    problem_resolved: '🟢',
    leaf: '🍃',
    comment: '💬',
  };

  return (
    <div>
      <Header title={t('notifications')} />
      <div className="p-4">
        {loading && (
          <div className="space-y-2">
            {[0, 1, 2, 3].map((i) => <RowSkeleton key={i} />)}
          </div>
        )}
        {!loading && items.length === 0 && <p className="text-center text-sm text-slate-400">{t('noNotifications')}</p>}
        <div className="space-y-2">
          {items.map((n) => {
            // Notifications that reference another user open that user's profile.
            const link = n.from?.username ? `/u/${n.from.username}` : null;
            const body = (
              <>
                <span className="text-xl">{icon[n.type] || '🔔'}</span>
                <div className="flex-1">
                  <p className="text-sm">{n.message}</p>
                  <p className="text-[10px] text-slate-400">{timeAgo(n.createdAt)}</p>
                </div>
              </>
            );
            return (
              <div key={n._id} className={`flex items-center gap-3 rounded-xl border p-3 ${n.read ? 'bg-white' : 'bg-grove-50'}`}>
                {link ? (
                  <Link to={link} className="flex flex-1 items-center gap-3">{body}</Link>
                ) : (
                  <div className="flex flex-1 items-center gap-3">{body}</div>
                )}
                {n.type === 'follow_request' && n.from && (
                  <div className="flex gap-1">
                    <button onClick={() => respond(n.from!._id, 'accept')} className="rounded-lg bg-grove-500 px-2 py-1 text-xs font-bold text-white">
                      {t('accept')}
                    </button>
                    <button onClick={() => respond(n.from!._id, 'reject')} className="rounded-lg border px-2 py-1 text-xs">
                      {t('reject')}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
