import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import Header from '../components/Header';
import LangToggle from '../components/LangToggle';
import { get, post, fileToDataUrl } from '../lib/api';
import { useAuth } from '../store/auth';
import { useT, tierKey } from '../lib/i18n';

export default function Profile() {
  const { username } = useParams();
  const t = useT();
  const { user, logout, updateProfile } = useAuth();
  const nav = useNavigate();
  const isSelfRoute = !username || username === user?.username;

  const [profile, setProfile] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [rel, setRel] = useState<any>({});
  const [editing, setEditing] = useState(false);
  const [bio, setBio] = useState('');

  async function load() {
    const uname = username || user!.username;
    const d = await get(`/users/${uname}`);
    setProfile(d.profile);
    setPosts(d.posts);
    setRel(d.relationship);
    setBio(d.profile.bio || '');
  }
  useEffect(() => {
    load();
  }, [username]);

  async function follow() {
    if (rel.isFollowing) await post(`/users/${profile.id}/unfollow`);
    else await post(`/users/${profile.id}/follow`);
    await load();
  }

  async function togglePrivate() {
    await updateProfile({ isPrivate: !user!.isPrivate });
  }

  async function onAvatar(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) await updateProfile({ avatar: await fileToDataUrl(f) });
    await load();
  }

  if (!profile) return <div className="p-8 text-center">{t('loading')}</div>;

  return (
    <div>
      <Header title={t('profile')} />
      <div className="p-4">
        <div className="mb-4 flex justify-end">
          <LangToggle />
        </div>

        <div className="flex items-center gap-4">
          <label className={isSelfRoute ? 'cursor-pointer' : ''}>
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-grove-500 text-2xl font-bold text-white">
              {profile.avatar ? <img src={profile.avatar} className="h-20 w-20 rounded-full object-cover" /> : profile.username[0].toUpperCase()}
            </div>
            {isSelfRoute && <input type="file" accept="image/*" className="hidden" onChange={onAvatar} />}
          </label>
          <div className="flex-1">
            <h2 className="text-xl font-bold">{profile.username} {profile.isPrivate && '🔒'}</h2>
            <p className="text-xs text-slate-500">{t(tierKey(profile.tier))}</p>
            {profile.phone && <p className="text-xs text-slate-400">📞 {profile.phone}</p>}
          </div>
        </div>

        {editing ? (
          <div className="mt-3">
            <textarea className="w-full rounded-xl border px-3 py-2 text-sm" rows={2} value={bio} onChange={(e) => setBio(e.target.value)} />
            <button
              onClick={async () => { await updateProfile({ bio }); setEditing(false); await load(); }}
              className="mt-2 rounded-xl bg-grove-500 px-4 py-1.5 text-sm font-bold text-white"
            >
              {t('save')}
            </button>
          </div>
        ) : (
          profile.bio && <p className="mt-3 text-sm">{profile.bio}</p>
        )}

        <div className="mt-4 grid grid-cols-4 gap-2 rounded-2xl border bg-white p-3 text-center">
          <Stat label={t('s_points')} value={`⭐ ${profile.points}`} />
          <Stat label={t('s_tasks')} value={profile.tasksCompleted} />
          <Stat label={t('s_solved')} value={profile.problemsSolved} />
          <Stat label={t('s_followers')} value={profile.followerCount} />
        </div>

        <div className="mt-3 flex gap-2">
          {rel.isSelf ? (
            <>
              <button onClick={() => setEditing((v) => !v)} className="flex-1 rounded-xl border py-2 text-sm font-semibold">
                {t('editProfile')}
              </button>
              <button onClick={togglePrivate} className="flex-1 rounded-xl border py-2 text-sm font-semibold">
                {user?.isPrivate ? t('private') : t('public')}
              </button>
            </>
          ) : (
            <button
              onClick={follow}
              className={`flex-1 rounded-xl py-2 text-sm font-bold ${rel.isFollowing ? 'border text-slate-600' : 'bg-grove-500 text-white'}`}
            >
              {rel.isFollowing ? t('unfollow') : rel.requested ? t('requested') : t('follow')}
            </button>
          )}
        </div>

        {rel.isSelf && (
          <div className="mt-2 flex gap-2">
            <Link to="/search" className="flex-1 rounded-xl border py-2 text-center text-sm font-semibold">🔍 {t('search')}</Link>
            <button onClick={() => { logout(); nav('/'); }} className="flex-1 rounded-xl border py-2 text-sm font-semibold text-red-500">
              {t('logout')}
            </button>
          </div>
        )}

        <h3 className="mb-2 mt-6 text-sm font-bold text-slate-600">{t('posts')}</h3>
        {!profile.canSee ? (
          <p className="rounded-xl bg-slate-50 py-8 text-center text-sm text-slate-400">{t('accountPrivate')}</p>
        ) : posts.length === 0 ? (
          <p className="text-center text-sm text-slate-400">{t('noPosts')}</p>
        ) : (
          <div className="space-y-3">
            {posts.map((p) => (
              <div key={p._id} className="rounded-2xl border bg-white p-3">
                {p.text && <p className="text-sm">{p.text}</p>}
                {p.image && <img src={p.image} className="mt-2 max-h-60 w-full rounded-xl object-cover" />}
                <p className="mt-1 text-[10px] text-slate-400">🍃 {p.leaves?.length ?? 0} · 💬 {p.comments?.length ?? 0}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: any }) {
  return (
    <div>
      <p className="text-sm font-bold">{value}</p>
      <p className="text-[10px] text-slate-400">{label}</p>
    </div>
  );
}
