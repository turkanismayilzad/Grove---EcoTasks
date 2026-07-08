import { useNavigate } from 'react-router-dom';
import { useAuth } from '../store/auth';

export default function Header({ title }: { title: string }) {
  const { user } = useAuth();
  const nav = useNavigate();
  return (
    <header className="sticky top-0 z-10 flex items-center justify-between border-b bg-white/90 px-4 py-3 backdrop-blur">
      <h1 className="text-lg font-bold text-grove-700">{title}</h1>
      <div className="flex items-center gap-3">
        <span className="rounded-full bg-grove-100 px-2 py-0.5 text-sm font-semibold text-grove-700">
          ⭐ {user?.points ?? 0}
        </span>
        <button onClick={() => nav('/profile')} className="flex h-8 w-8 items-center justify-center rounded-full bg-grove-500 text-sm font-bold text-white">
          {user?.avatar ? (
            <img src={user.avatar} alt="me" className="h-8 w-8 rounded-full object-cover" />
          ) : (
            user?.username?.[0]?.toUpperCase()
          )}
        </button>
      </div>
    </header>
  );
}
