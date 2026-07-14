import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { get } from '../lib/api';
import { useAuth } from '../store/auth';

export default function Header({ title }: { title: string }) {
  const { user } = useAuth();
  const nav = useNavigate();
  const [unread, setUnread] = useState(0);

  // Unread notifications badge — bell now lives in the header (swapped with profile).
  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const { unread } = await get('/notifications');
        if (alive) setUnread(unread);
      } catch {}
    };
    load();
    const id = setInterval(load, 20000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  return (
    <header className="sticky top-0 z-10 flex items-center justify-between border-b bg-white/90 px-4 py-3 backdrop-blur">
      <h1 className="text-lg font-bold text-grove-700">{title}</h1>
      <div className="flex items-center gap-3">
        <span className="rounded-full bg-grove-100 px-2 py-0.5 text-sm font-semibold text-grove-700">
          ⭐ {user?.points ?? 0}
        </span>
        <button
          onClick={() => nav('/notifications')}
          aria-label="Notifications"
          className="relative flex h-8 w-8 items-center justify-center rounded-full bg-grove-100 text-lg"
        >
          🔔
          {unread > 0 && (
            <span className="absolute -right-1 -top-1 rounded-full bg-red-500 px-1 text-[9px] font-bold text-white">
              {unread}
            </span>
          )}
        </button>
      </div>
    </header>
  );
}
