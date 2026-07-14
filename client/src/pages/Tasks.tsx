import { useEffect, useRef, useState } from 'react';
import Header from '../components/Header';
import { TaskSkeleton, Skeleton } from '../components/Skeleton';
import { get, post, fileToDataUrl, ACCEPT_IMAGE, isAllowedImage } from '../lib/api';
import { useAuth } from '../store/auth';
import { useT, useI18n } from '../lib/i18n';

interface Task {
  id: string;
  title: string;
  category: string;
  icon: string;
  points: number;
  coins: number;
  completed: boolean;
}

export default function Tasks() {
  const t = useT();
  const lang = useI18n((s) => s.lang);
  const { setBalance, refresh } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [days, setDays] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const pendingRef = useRef<string | null>(null);

  async function load() {
    try {
      const [today, cal] = await Promise.all([get('/tasks/today'), get('/tasks/calendar')]);
      setTasks(today.tasks);
      setDays(cal.days);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, []);

  function start(taskId: string) {
    pendingRef.current = taskId;
    fileRef.current?.click();
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    const taskId = pendingRef.current;
    e.target.value = '';
    if (!file || !taskId) return;
    if (!isAllowedImage(file)) {
      setToast(t('invalidImageType'));
      setTimeout(() => setToast(''), 2500);
      return;
    }
    setBusyId(taskId);
    try {
      const photo = await fileToDataUrl(file);
      const r = await post(`/tasks/${taskId}/complete`, { photo });
      setBalance(r.points, r.coins);
      setToast(`+${r.earned.points} ⭐  +${r.earned.coins} 🪙`);
      await load();
      await refresh();
      setTimeout(() => setToast(''), 2500);
    } catch (err: any) {
      setToast(err.message);
      setTimeout(() => setToast(''), 2500);
    } finally {
      setBusyId(null);
    }
  }

  const doneCount = tasks.filter((t) => t.completed).length;
  const now = new Date();
  const monthDays = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const monthPrefix = now.toISOString().slice(0, 7); // YYYY-MM, matches server day keys
  const todayNum = now.getDate();
  const monthLabel = now.toLocaleDateString(lang === 'az' ? 'az-AZ' : 'en-US', { month: 'long', year: 'numeric' });

  return (
    <div>
      <Header title={t('dailyTasks')} />
      <input ref={fileRef} type="file" accept={ACCEPT_IMAGE} capture="environment" className="hidden" onChange={onFile} />

      <div className="p-4">
        <div className="mb-4 rounded-2xl bg-grove-500 p-4 text-white">
          <p className="text-sm opacity-90">{t('todayProgress')}</p>
          <p className="text-2xl font-bold">{doneCount} / {tasks.length} {t('completed')}</p>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/30">
            <div className="h-full bg-white transition-all" style={{ width: `${(doneCount / (tasks.length || 1)) * 100}%` }} />
          </div>
        </div>

        <div className="space-y-3">
          {loading && [0, 1, 2, 3, 4].map((i) => <TaskSkeleton key={i} />)}
          {tasks.map((task) => (
            <div key={task.id} className={`flex items-center gap-3 rounded-2xl border p-3 ${task.completed ? 'bg-grove-50 opacity-70' : 'bg-white'}`}>
              <div className="text-3xl">{task.icon}</div>
              <div className="flex-1">
                <p className="font-semibold leading-tight">{task.title}</p>
                <p className="text-xs text-slate-500">
                  {t(`cat_${task.category}`)} · +{task.points} ⭐ · +{task.coins} 🪙
                </p>
              </div>
              {task.completed ? (
                <span className="text-2xl">✅</span>
              ) : (
                <button
                  onClick={() => start(task.id)}
                  disabled={busyId === task.id}
                  className="rounded-xl bg-grove-500 px-3 py-2 text-xs font-bold text-white active:bg-grove-600 disabled:opacity-50"
                >
                  {busyId === task.id ? '...' : `📷 ${t('photo')}`}
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="mb-2 mt-6 flex items-baseline justify-between">
          <h2 className="text-sm font-bold text-slate-600">{t('monthlyStreak')}</h2>
          <span className="text-xs font-medium capitalize text-slate-400">{monthLabel}</span>
        </div>
        <div className="grid grid-cols-7 gap-1">
          {loading && Array.from({ length: monthDays }, (_, i) => <Skeleton key={i} className="aspect-square" />)}
          {!loading && Array.from({ length: monthDays }, (_, i) => {
            const d = String(i + 1).padStart(2, '0');
            const dayStr = `${monthPrefix}-${d}`;
            const active = days.includes(dayStr);
            const isToday = i + 1 === todayNum;
            return (
              <div
                key={i}
                className={`flex aspect-square items-center justify-center rounded-lg text-xs ${active ? 'bg-grove-500 font-bold text-white' : 'bg-slate-100 text-slate-400'} ${isToday ? 'ring-2 ring-grove-600 ring-offset-1' : ''}`}
              >
                {i + 1}
              </div>
            );
          })}
        </div>
      </div>

      {toast && (
        <div className="fixed bottom-20 left-1/2 z-20 -translate-x-1/2 rounded-full bg-slate-900 px-5 py-2 text-sm font-bold text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
