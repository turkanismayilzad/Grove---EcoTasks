import { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './store/auth';
import NavBar from './components/NavBar';
import Login from './pages/Login';
import Tasks from './pages/Tasks';
import MapPage from './pages/MapPage';
import Feed from './pages/Feed';
import Wheel from './pages/Wheel';
import Leaderboard from './pages/Leaderboard';
import Search from './pages/Search';
import Profile from './pages/Profile';
import Notifications from './pages/Notifications';
import ChatWidget from './components/ChatWidget';

export default function App() {
  const { user, loading, init } = useAuth();

  useEffect(() => {
    init();
  }, [init]);

  if (loading) {
    return <div className="flex h-full items-center justify-center text-4xl">🌿</div>;
  }

  if (!user) return <Login />;

  return (
    <div className="app-shell">
      <main className="flex-1 overflow-y-auto pb-16">
        <Routes>
          <Route path="/" element={<Tasks />} />
          <Route path="/map" element={<MapPage />} />
          <Route path="/feed" element={<Feed />} />
          <Route path="/wheel" element={<Wheel />} />
          <Route path="/leaderboard" element={<Leaderboard />} />
          <Route path="/search" element={<Search />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/u/:username" element={<Profile />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <NavBar />
      <ChatWidget />
    </div>
  );
}
