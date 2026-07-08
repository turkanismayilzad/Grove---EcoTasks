import { NavLink } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { get } from '../lib/api';
import { useT } from '../lib/i18n';

export default function NavBar() {
  const t = useT();
  const items = [
    { to: '/', icon: '🌿', label: t('navTasks') },
    { to: '/map', icon: '🗺️', label: t('navMap') },
    { to: '/feed', icon: '🍃', label: t('navFeed') },
    { to: '/wheel', icon: '🎡', label: t('navWheel') },
    { to: '/leaderboard', icon: '🏆', label: t('navRank') },
  ];
  const [unread, setUnread] = useState(0);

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
    <nav className="fixed bottom-0 left-1/2 z-10 flex w-full max-w-md -translate-x-1/2 items-stretch justify-around border-t bg-white">
      {items.map((it) => (
        <NavLink
          key={it.to}
          to={it.to}
          className={({ isActive }) =>
            `flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] ${isActive ? 'text-grove-600' : 'text-slate-400'}`
          }
        >
          <span className="text-xl">{it.icon}</span>
          {it.label}
        </NavLink>
      ))}
      <NavLink
        to="/notifications"
        className={({ isActive }) =>
          `relative flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] ${isActive ? 'text-grove-600' : 'text-slate-400'}`
        }
      >
        <span className="text-xl">🔔</span>
        {unread > 0 && (
          <span className="absolute right-3 top-1 rounded-full bg-red-500 px-1 text-[9px] font-bold text-white">
            {unread}
          </span>
        )}
        {t('navNotif')}
      </NavLink>
    </nav>
  );
}
