import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import Header from '../components/Header';
import LangToggle from '../components/LangToggle';
import { ProfileSkeleton } from '../components/Skeleton';
import { get, post, patch, del, fileToDataUrl, ACCEPT_IMAGE, isAllowedImage } from '../lib/api';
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
  const [editUsername, setEditUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [editPostId, setEditPostId] = useState<string | null>(null);
  const [editPostText, setEditPostText] = useState('');
  const [editPostImage, setEditPostImage] = useState('');
  const [imgError, setImgError] = useState('');

  function rejectImage() {
    setImgError(t('invalidImageType'));
    setTimeout(() => setImgError(''), 2500);
  }

  async function load() {
    const uname = username || user!.username;
    const d = await get(`/users/${uname}`);
    setProfile(d.profile);
    setPosts(d.posts);
    setRel(d.relationship);
    setBio(d.profile.bio || '');
    setEditUsername(d.profile.username || '');
  }
  useEffect(() => {
    setProfile(null); // show the skeleton while switching between profiles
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
    e.target.value = '';
    if (!f) return;
    if (!isAllowedImage(f)) return rejectImage();
    await updateProfile({ avatar: await fileToDataUrl(f) });
    await load();
  }

  async function saveProfile() {
    setError('');
    const body: any = { bio };
    if (editUsername && editUsername.toLowerCase() !== profile.username) body.username = editUsername;
    if (newPassword) body.password = newPassword;
    try {
      await updateProfile(body);
      setEditing(false);
      setNewPassword('');
      // Username may have changed — navigate to the canonical self route.
      if (body.username) nav('/profile', { replace: true });
      else await load();
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function removePost(id: string) {
    await del(`/posts/${id}`);
    setPosts((ps) => ps.filter((p) => p._id !== id));
  }

  async function savePost(id: string) {
    const { post: updated } = await patch(`/posts/${id}`, { text: editPostText, image: editPostImage });
    setPosts((ps) => ps.map((p) => (p._id === id ? { ...p, text: updated.text, image: updated.image } : p)));
    setEditPostId(null);
  }

  if (!profile) {
    return (
      <div>
        <Header title={t('profile')} />
        <ProfileSkeleton />
      </div>
    );
  }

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
            {isSelfRoute && <input type="file" accept={ACCEPT_IMAGE} className="hidden" onChange={onAvatar} />}
          </label>
          <div className="flex-1">
            <h2 className="text-xl font-bold">{profile.username} {profile.isPrivate && '🔒'}</h2>
            <p className="text-xs text-slate-500">{t(tierKey(profile.tier))}</p>
            {/* Phone is private — the server only returns it to the account owner. */}
            {profile.phone && <p className="text-xs text-slate-400">📞 {profile.phone}</p>}
          </div>
        </div>

        {editing ? (
          <div className="mt-3 space-y-2">
            <div>
              <label className="text-xs text-slate-500">{t('changeUsername')}</label>
              <input
                className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
                value={editUsername}
                autoCapitalize="none"
                onChange={(e) => setEditUsername(e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs text-slate-500">{t('changePassword')}</label>
              <input
                className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs text-slate-500">{t('bioLabel')}</label>
              <textarea className="mt-1 w-full rounded-xl border px-3 py-2 text-sm" rows={2} value={bio} onChange={(e) => setBio(e.target.value)} />
            </div>
            {error && <p className="text-sm text-red-500">{error}</p>}
            <div className="flex gap-2">
              <button onClick={saveProfile} className="rounded-xl bg-grove-500 px-4 py-1.5 text-sm font-bold text-white">
                {t('save')}
              </button>
              <button onClick={() => { setEditing(false); setError(''); }} className="rounded-xl border px-4 py-1.5 text-sm font-semibold">
                {t('cancel')}
              </button>
            </div>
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
                {rel.isSelf && (
                  <div className="mb-1 flex justify-end gap-2">
                    <button onClick={() => { setEditPostId(p._id); setEditPostText(p.text || ''); setEditPostImage(p.image || ''); }} className="text-xs text-slate-400">{t('edit')}</button>
                    <button onClick={() => removePost(p._id)} className="text-xs text-red-400">{t('delete')}</button>
                  </div>
                )}
                {editPostId === p._id ? (
                  <div>
                    <textarea className="w-full resize-none rounded-lg border px-2 py-1 text-sm" rows={2} value={editPostText} onChange={(e) => setEditPostText(e.target.value)} />
                    {editPostImage ? (
                      <div className="relative mt-2">
                        <img src={editPostImage} className="max-h-60 w-full rounded-xl object-cover" />
                        <button
                          onClick={() => setEditPostImage('')}
                          className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-sm font-bold text-white"
                          aria-label={t('removeImage')}
                        >
                          ✕
                        </button>
                      </div>
                    ) : (
                      <label className="mt-2 flex cursor-pointer items-center justify-center gap-1 rounded-xl border-2 border-dashed border-grove-300 py-4 text-sm text-grove-600">
                        📷 {t('addImage')}
                        <input
                          type="file"
                          accept={ACCEPT_IMAGE}
                          className="hidden"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            e.target.value = '';
                            if (!f) return;
                            if (!isAllowedImage(f)) return rejectImage();
                            setEditPostImage(await fileToDataUrl(f));
                          }}
                        />
                      </label>
                    )}
                    <div className="mt-1 flex gap-2">
                      <button onClick={() => savePost(p._id)} className="rounded-lg bg-grove-500 px-3 py-1 text-xs font-bold text-white">{t('save')}</button>
                      <button onClick={() => setEditPostId(null)} className="rounded-lg border px-3 py-1 text-xs">{t('cancel')}</button>
                    </div>
                  </div>
                ) : (
                  p.text && <p className="text-sm">{p.text}</p>
                )}
                {editPostId !== p._id && p.image && <img src={p.image} className="mt-2 max-h-60 w-full rounded-xl object-cover" />}
                <p className="mt-1 text-[10px] text-slate-400">🍃 {p.leaves?.length ?? 0} · 💬 {p.comments?.length ?? 0}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {imgError && (
        <div className="fixed bottom-20 left-1/2 z-20 -translate-x-1/2 rounded-full bg-red-600 px-5 py-2 text-sm font-bold text-white shadow-lg">
          {imgError}
        </div>
      )}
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
