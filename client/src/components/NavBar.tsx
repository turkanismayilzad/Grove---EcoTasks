import { NavLink } from 'react-router-dom';
import { useT } from '../lib/i18n';

export default function NavBar() {
  const t = useT();
  // Icon-only bottom bar. Profile lives here now; notifications moved to the header.
  const items = [
    { to: '/', icon: '🌿', label: t('navTasks') },
    { to: '/map', icon: '🗺️', label: t('navMap') },
    { to: '/feed', icon: '🍃', label: t('navFeed') },
    { to: '/wheel', icon: '🎡', label: t('navWheel') },
    { to: '/leaderboard', icon: '🏆', label: t('navRank') },
    { to: '/profile', icon: '👤', label: t('profile') },
  ];

  return (
    <nav className="fixed bottom-0 left-1/2 z-10 flex w-full max-w-md -translate-x-1/2 items-stretch justify-around border-t bg-white">
      {items.map((it) => (
        <NavLink
          key={it.to}
          to={it.to}
          end={it.to === '/'}
          aria-label={it.label}
          title={it.label}
          className={({ isActive }) =>
            `flex flex-1 flex-col items-center justify-center py-3 ${isActive ? 'text-grove-600' : 'text-slate-400'}`
          }
        >
          <span className="text-2xl">{it.icon}</span>
        </NavLink>
      ))}
    </nav>
  );
}
